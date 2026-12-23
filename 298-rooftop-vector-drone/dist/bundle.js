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

  // ../tmp/pf-build-phaser-shim-4o1CVC/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-4o1CVC/phaser-global-shim.cjs"(exports, module) {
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
  var BATTERY_TIER_RANGES = [14, 18, 23, 28];
  var MISSIONS = [
    {
      id: 1,
      code: "MED-01",
      title: "St. Jude Rooftop Run",
      brief: "Deliver plasma units across Quadrant I.",
      start: { x: 1, y: 1 },
      target: { x: 4, y: 5 },
      isExactInteger: true,
      difficulty: "CADET"
    },
    {
      id: 2,
      code: "MED-02",
      title: "Harbor Bridge Crossing",
      brief: "Chart a direct vector across the axes.",
      start: { x: -3, y: 2 },
      target: { x: 3, y: -6 },
      isExactInteger: true,
      difficulty: "CADET"
    },
    {
      id: 3,
      code: "MED-03",
      title: "Midtown Express",
      brief: "Classic long horizontal span \u2014 mind the signs.",
      start: { x: -6, y: -2 },
      target: { x: 6, y: 3 },
      isExactInteger: true,
      difficulty: "CADET"
    },
    {
      id: 4,
      code: "MED-04",
      title: "Southside Insulin Drop",
      brief: "First non-integer diagonal \u2014 round to 1 decimal.",
      start: { x: -5, y: 3 },
      target: { x: -1, y: -1 },
      isExactInteger: false,
      difficulty: "DISPATCH"
    },
    {
      id: 5,
      code: "MED-05",
      title: "East Tower Defib",
      brief: "Short diagonal hop in Quadrant IV.",
      start: { x: 2, y: -5 },
      target: { x: 8, y: -2 },
      isExactInteger: false,
      difficulty: "DISPATCH"
    },
    {
      id: 6,
      code: "MED-06",
      title: "Uptown Trauma Airlift",
      brief: "Cross the Y-axis with precision.",
      start: { x: -6, y: 5 },
      target: { x: 3, y: 1 },
      isExactInteger: false,
      difficulty: "DISPATCH"
    },
    {
      id: 7,
      code: "MED-07",
      title: "Westgate Antivenom",
      brief: "Exact diagonal across three quadrants.",
      start: { x: -4, y: -5 },
      target: { x: 4, y: 1 },
      isExactInteger: true,
      difficulty: "DISPATCH"
    },
    {
      id: 8,
      code: "MED-08",
      title: "Cross-Town Organ Relay",
      brief: "Long-range 8-15-17 vector \u2014 check battery cap.",
      start: { x: -8, y: -4 },
      target: { x: 7, y: 4 },
      isExactInteger: true,
      difficulty: "VETERAN"
    },
    {
      id: 9,
      code: "MED-09",
      title: "Civic Center Triage",
      brief: "Steep diagonal across the origin.",
      start: { x: -7, y: 6 },
      target: { x: 2, y: -5 },
      isExactInteger: false,
      difficulty: "VETERAN"
    },
    {
      id: 10,
      code: "MED-10",
      title: "Skyline Clinic Supply",
      brief: "Exact 9-12-15 high-altitude vector.",
      start: { x: -9, y: -6 },
      target: { x: 3, y: 3 },
      isExactInteger: true,
      difficulty: "VETERAN"
    },
    {
      id: 11,
      code: "MED-11",
      title: "Stormfront Evac Beacon",
      brief: "Calculate exact range to 0.1 km.",
      start: { x: -8, y: 7 },
      target: { x: 5, y: -4 },
      isExactInteger: false,
      difficulty: "VETERAN"
    },
    {
      id: 12,
      code: "MED-12",
      title: "Metro-Wide Emergency",
      brief: "Full-grid diagonal dispatch \u2014 maximum precision.",
      start: { x: -9, y: -7 },
      target: { x: 9, y: 7 },
      isExactInteger: false,
      difficulty: "VETERAN"
    }
  ];
  function computeDistance(a, b) {
    const dx = Math.abs(b.x - a.x);
    const dy = Math.abs(b.y - a.y);
    return Math.hypot(dx, dy);
  }
  function round1(val) {
    return Math.round(val * 10) / 10;
  }
  function generateEndlessMission(index, maxRange) {
    const limit = Math.min(24, Math.max(10, maxRange - 1.5));
    let x1 = 0;
    let y1 = 0;
    let x2 = 3;
    let y2 = 4;
    for (let attempt = 0; attempt < 40; attempt++) {
      x1 = Math.floor(Math.random() * 19) - 9;
      y1 = Math.floor(Math.random() * 17) - 8;
      x2 = Math.floor(Math.random() * 19) - 9;
      y2 = Math.floor(Math.random() * 17) - 8;
      const dx = Math.abs(x2 - x1);
      const dy = Math.abs(y2 - y1);
      const d2 = Math.hypot(dx, dy);
      if (dx >= 2 && dy >= 2 && d2 >= 4.5 && d2 <= limit) {
        break;
      }
    }
    const d = Math.hypot(x2 - x1, y2 - y1);
    const isInt = Math.abs(d - Math.round(d)) < 1e-3;
    return {
      id: index + 1,
      code: `END-${String(index - MISSIONS.length + 1).padStart(2, "0")}`,
      title: "Endless Night Dispatch",
      brief: "Priority rooftop vector \u2014 maintain your precision streak.",
      start: { x: x1, y: y1 },
      target: { x: x2, y: y2 },
      isExactInteger: isInt,
      difficulty: "ENDLESS"
    };
  }

  // src/scenes/RadarScene.ts
  var RadarScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    saveData;
    onSaveRequest;
    // Game state
    screenState = "title";
    missionIndex = 0;
    currentMission = MISSIONS[0];
    phase = "planning";
    score = 0;
    streak = 0;
    exactVectorsRun = 0;
    attemptsOnMission = 0;
    hintUsedOnMission = false;
    legsPlaced = false;
    cornerChoice = 0;
    // 0 = (x2, y1), 1 = (x1, y2)
    hoveredCorner = -1;
    // Flight animation state
    allocatedCharge = 0;
    scanElapsed = 0;
    scanDuration = 0.55;
    flightProgress = 0;
    // 0..1 of actual travel
    targetProgress = 1;
    // 1 if reaches pad, <1 if short
    flightDuration = 1.4;
    flightElapsed = 0;
    droneGridPos = { x: 1, y: 1 };
    lastShortCharge = null;
    sweepAngle = 0;
    pulseClock = 0;
    ripples = [];
    trailDots = [];
    trailAccum = 0;
    pendingResult = null;
    isPaused = false;
    // Layout geometry for coordinate plane
    gridCenterX = 400;
    gridCenterY = 360;
    gridHalfSize = 260;
    cellSize = 26;
    gridExtent = 10;
    // -10 to +10
    // Phaser Display Objects (recreated in create())
    bgImage;
    bgOverlay;
    gridGfx;
    dynamicGfx;
    startPad;
    targetPad;
    droneSprite;
    axisLabels = [];
    padALabel;
    padBLabel;
    legDxLabel;
    legDyLabel;
    vectorBanner;
    constructor() {
      super({ key: "RadarScene" });
    }
    configure(audio, saveData, onSaveRequest) {
      this.audio = audio;
      this.saveData = saveData;
      this.onSaveRequest = onSaveRequest;
    }
    init() {
      this.ripples = [];
      this.trailDots = [];
      this.axisLabels = [];
      this.pendingResult = null;
      this.isPaused = false;
    }
    preload() {
      this.load.image("night_city_bg", "assets/backgrounds/night_city_bg.png");
      this.load.image("med_drone", "assets/sprites/med_drone.png");
      this.load.image("helipad_start", "assets/sprites/helipad_start.png");
      this.load.image("helipad_target", "assets/sprites/helipad_target.png");
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgImage = this.add.image(w * 0.5, h * 0.5, "night_city_bg");
      this.bgImage.setDepth(0).setAlpha(0.55).setTint(8169176);
      this.bgOverlay = this.add.rectangle(w * 0.5, h * 0.5, w, h, 330776, 0.58);
      this.bgOverlay.setDepth(1);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.dynamicGfx = this.add.graphics().setDepth(5);
      this.startPad = this.add.image(0, 0, "helipad_start").setDepth(6);
      this.targetPad = this.add.image(0, 0, "helipad_target").setDepth(6);
      this.droneSprite = this.add.image(0, 0, "med_drone").setDepth(10);
      const badgeStyle = {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#e8faff",
        backgroundColor: "#071426d9",
        padding: { x: 6, y: 3 }
      };
      this.padALabel = this.add.text(0, 0, "", { ...badgeStyle, color: "#5cf0ff" }).setOrigin(0.5, 1).setDepth(12);
      this.padBLabel = this.add.text(0, 0, "", { ...badgeStyle, color: "#ffc86b" }).setOrigin(0.5, 1).setDepth(12);
      this.legDxLabel = this.add.text(0, 0, "", { ...badgeStyle, color: "#38e8ff" }).setOrigin(0.5, 0.5).setDepth(11).setVisible(false);
      this.legDyLabel = this.add.text(0, 0, "", { ...badgeStyle, color: "#ffb84d" }).setOrigin(0.5, 0.5).setDepth(11).setVisible(false);
      this.vectorBanner = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#22f59a",
        backgroundColor: "#061926e6",
        padding: { x: 12, y: 6 }
      }).setOrigin(0.5, 0.5).setDepth(15).setVisible(false);
      this.createAxisLabels();
      this.loadMission(0, false);
      this.handleResize(this.scale.gameSize);
      this.input.on("pointermove", (pointer) => {
        if (this.screenState !== "playing" || this.phase !== "planning") {
          this.hoveredCorner = -1;
          return;
        }
        this.hoveredCorner = this.detectCornerHit(pointer.x, pointer.y);
      });
      this.input.on("pointerdown", (pointer) => {
        this.audio?.unlockAndStartBgm();
        if (this.screenState !== "playing") return;
        if (this.phase === "planning" || this.phase === "hovering") {
          const hit = this.detectCornerHit(pointer.x, pointer.y);
          if (hit !== -1) {
            this.cornerChoice = hit;
            this.snapLegsInternal(true);
          }
        }
      });
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.emitState();
    }
    createAxisLabels() {
      this.axisLabels.forEach((t) => t.destroy());
      this.axisLabels = [];
      const style = {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        color: "#8ab4d8"
      };
      for (let v = -this.gridExtent; v <= this.gridExtent; v += 2) {
        if (v === 0) continue;
        const xt = this.add.text(0, 0, String(v), style).setOrigin(0.5, 0).setDepth(4);
        xt.setData("kind", "x");
        xt.setData("val", v);
        this.axisLabels.push(xt);
        const yt = this.add.text(0, 0, String(v), style).setOrigin(1, 0.5).setDepth(4);
        yt.setData("kind", "y");
        yt.setData("val", v);
        this.axisLabels.push(yt);
      }
      const originLbl = this.add.text(0, 0, "(0,0)", { ...style, color: "#a8d6ff" }).setOrigin(1, 0).setDepth(4);
      originLbl.setData("kind", "origin");
      this.axisLabels.push(originLbl);
      const xAxisTitle = this.add.text(0, 0, "X", { ...style, fontSize: "13px", fontStyle: "bold", color: "#5cf0ff" }).setOrigin(0, 0.5).setDepth(4);
      xAxisTitle.setData("kind", "xTitle");
      this.axisLabels.push(xAxisTitle);
      const yAxisTitle = this.add.text(0, 0, "Y", { ...style, fontSize: "13px", fontStyle: "bold", color: "#5cf0ff" }).setOrigin(0.5, 1).setDepth(4);
      yAxisTitle.setData("kind", "yTitle");
      this.axisLabels.push(yAxisTitle);
      const quads = [
        { label: "Q-I (+,+)", gx: 7.4, gy: 8.6 },
        { label: "Q-II (\u2212,+)", gx: -7.4, gy: 8.6 },
        { label: "Q-III (\u2212,\u2212)", gx: -7.4, gy: -8.6 },
        { label: "Q-IV (+,\u2212)", gx: 7.4, gy: -8.6 }
      ];
      for (const q of quads) {
        const qt = this.add.text(0, 0, q.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "11px",
          fontStyle: "bold",
          color: "#3c6287"
        }).setOrigin(0.5, 0.5).setDepth(3);
        qt.setData("kind", "quad");
        qt.setData("gx", q.gx);
        qt.setData("gy", q.gy);
        this.axisLabels.push(qt);
      }
    }
    handleResize(gameSize) {
      const w = Math.max(320, gameSize.width);
      const h = Math.max(320, gameSize.height);
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        this.bgImage.setScale(scale);
      }
      if (this.bgOverlay) {
        this.bgOverlay.setPosition(w * 0.5, h * 0.5).setSize(w, h);
      }
      const isWide = w >= 680 && w >= h * 1.05;
      const topBarReserve = 66;
      const margin = isWide ? 24 : 14;
      if (isWide) {
        const hudWidth = Math.min(395, Math.max(305, Math.round(w * 0.34)));
        const availW = Math.max(240, w - hudWidth - margin * 2);
        const availH = Math.max(240, h - topBarReserve - margin * 1.5);
        const boardSize = Math.min(availW, availH);
        this.gridHalfSize = Math.floor(boardSize * 0.48);
        this.cellSize = this.gridHalfSize / this.gridExtent;
        this.gridCenterX = Math.round(margin + availW * 0.5);
        this.gridCenterY = Math.round(topBarReserve + availH * 0.5);
      } else {
        const availW = Math.max(240, w - margin * 2);
        const availH = Math.max(200, h * 0.48 - topBarReserve);
        const boardSize = Math.min(availW, availH);
        this.gridHalfSize = Math.floor(boardSize * 0.47);
        this.cellSize = this.gridHalfSize / this.gridExtent;
        this.gridCenterX = Math.round(w * 0.5);
        this.gridCenterY = Math.round(topBarReserve + availH * 0.52);
      }
      this.drawStaticGrid();
      this.repositionEntities();
    }
    gridToScreen(gx, gy) {
      return {
        x: this.gridCenterX + gx * this.cellSize,
        y: this.gridCenterY - gy * this.cellSize
      };
    }
    getCornerPoints() {
      const { start, target } = this.currentMission;
      return [
        { x: target.x, y: start.y },
        { x: start.x, y: target.y }
      ];
    }
    detectCornerHit(px, py) {
      const corners = this.getCornerPoints();
      const hitRadius = Math.max(28, this.cellSize * 1.45);
      for (let i = 0; i < 2; i++) {
        const s = this.gridToScreen(corners[i].x, corners[i].y);
        if (import_phaser.default.Math.Distance.Between(px, py, s.x, s.y) <= hitRadius) {
          return i;
        }
      }
      return -1;
    }
    drawStaticGrid() {
      if (!this.gridGfx) return;
      const g = this.gridGfx;
      g.clear();
      const left = this.gridCenterX - this.gridHalfSize;
      const right = this.gridCenterX + this.gridHalfSize;
      const top = this.gridCenterY - this.gridHalfSize;
      const bottom = this.gridCenterY + this.gridHalfSize;
      g.fillStyle(397343, 0.72);
      g.fillRoundedRect(left - 14, top - 14, this.gridHalfSize * 2 + 28, this.gridHalfSize * 2 + 28, 12);
      g.lineStyle(1.5, 1852782, 0.9);
      g.strokeRoundedRect(left - 14, top - 14, this.gridHalfSize * 2 + 28, this.gridHalfSize * 2 + 28, 12);
      for (let i = -this.gridExtent; i <= this.gridExtent; i++) {
        if (i === 0) continue;
        const isMajor = i % 5 === 0;
        g.lineStyle(isMajor ? 1.15 : 0.75, isMajor ? 2051448 : 1190986, isMajor ? 0.78 : 0.55);
        const vx = this.gridCenterX + i * this.cellSize;
        g.lineBetween(vx, top, vx, bottom);
        const hy = this.gridCenterY - i * this.cellSize;
        g.lineBetween(left, hy, right, hy);
      }
      g.lineStyle(2.2, 3718648, 0.92);
      g.lineBetween(left - 4, this.gridCenterY, right + 6, this.gridCenterY);
      g.lineBetween(this.gridCenterX, bottom + 4, this.gridCenterX, top - 6);
      g.fillStyle(6091007, 0.95);
      g.fillTriangle(right + 10, this.gridCenterY, right + 2, this.gridCenterY - 4, right + 2, this.gridCenterY + 4);
      g.fillTriangle(this.gridCenterX, top - 10, this.gridCenterX - 4, top - 2, this.gridCenterX + 4, top - 2);
      const compact = this.cellSize < 20;
      for (const lbl of this.axisLabels) {
        const kind = lbl.getData("kind");
        if (kind === "x") {
          const v = lbl.getData("val");
          const show = !compact || v % 4 === 0;
          lbl.setVisible(show);
          if (show) {
            lbl.setPosition(this.gridCenterX + v * this.cellSize, this.gridCenterY + 6);
          }
        } else if (kind === "y") {
          const v = lbl.getData("val");
          const show = !compact || v % 4 === 0;
          lbl.setVisible(show);
          if (show) {
            lbl.setPosition(this.gridCenterX - 6, this.gridCenterY - v * this.cellSize);
          }
        } else if (kind === "origin") {
          lbl.setPosition(this.gridCenterX - 5, this.gridCenterY + 5);
        } else if (kind === "xTitle") {
          lbl.setPosition(right + 12, this.gridCenterY);
        } else if (kind === "yTitle") {
          lbl.setOrigin(0, 0.5).setPosition(this.gridCenterX + 10, top - 2);
        } else if (kind === "quad") {
          const gx = lbl.getData("gx");
          const gy = lbl.getData("gy");
          const p = this.gridToScreen(gx, gy);
          lbl.setPosition(p.x, p.y);
        }
      }
    }
    repositionEntities() {
      if (!this.startPad || !this.targetPad || !this.droneSprite) return;
      const padDisplayPx = import_phaser.default.Math.Clamp(this.cellSize * 1.65, 28, 52);
      const droneDisplayPx = import_phaser.default.Math.Clamp(this.cellSize * 1.55, 28, 48);
      const pA = this.gridToScreen(this.currentMission.start.x, this.currentMission.start.y);
      const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
      const pD = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
      this.startPad.setPosition(pA.x, pA.y).setDisplaySize(padDisplayPx, padDisplayPx);
      this.targetPad.setPosition(pB.x, pB.y).setDisplaySize(padDisplayPx, padDisplayPx);
      this.droneSprite.setPosition(pD.x, pD.y).setDisplaySize(droneDisplayPx, droneDisplayPx);
      const aOffset = this.currentMission.start.y >= 8 ? 26 : -padDisplayPx * 0.58;
      const bOffset = this.currentMission.target.y >= 8 ? 26 : -padDisplayPx * 0.58;
      this.padALabel.setText(`A (${this.currentMission.start.x}, ${this.currentMission.start.y})`).setOrigin(0.5, aOffset > 0 ? 0 : 1).setPosition(pA.x, pA.y + aOffset);
      this.padBLabel.setText(`B (${this.currentMission.target.x}, ${this.currentMission.target.y})`).setOrigin(0.5, bOffset > 0 ? 0 : 1).setPosition(pB.x, pB.y + bOffset);
      this.vectorBanner.setPosition(this.gridCenterX, this.gridCenterY - this.gridHalfSize + 24);
    }
    getMaxBattery() {
      const tier = Math.min(BATTERY_TIER_RANGES.length - 1, this.saveData?.upgrades?.batteryTier ?? 0);
      const trueDist = computeDistance(this.currentMission.start, this.currentMission.target);
      return Math.max(BATTERY_TIER_RANGES[tier], Math.ceil(trueDist + 1));
    }
    startGame() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playClick();
      this.screenState = "playing";
      this.score = 0;
      this.streak = 0;
      this.exactVectorsRun = 0;
      this.loadMission(0, true);
      this.emitState();
    }
    loadMission(index, emit = true) {
      this.missionIndex = index;
      if (index < MISSIONS.length) {
        this.currentMission = MISSIONS[index];
      } else {
        this.currentMission = generateEndlessMission(index, this.getMaxBattery());
      }
      this.phase = "planning";
      this.attemptsOnMission = 0;
      this.hintUsedOnMission = false;
      this.legsPlaced = false;
      this.cornerChoice = 0;
      this.lastShortCharge = null;
      this.allocatedCharge = 0;
      this.flightProgress = 0;
      this.targetProgress = 1;
      this.trailDots = [];
      this.ripples = [];
      this.pendingResult = null;
      this.droneGridPos = { ...this.currentMission.start };
      if (this.droneSprite) {
        this.droneSprite.setRotation(0);
      }
      if (this.targetPad) {
        this.targetPad.clearTint();
      }
      if (this.vectorBanner) {
        this.vectorBanner.setVisible(false);
      }
      if (this.legDxLabel) this.legDxLabel.setVisible(false);
      if (this.legDyLabel) this.legDyLabel.setVisible(false);
      this.repositionEntities();
      if (emit) this.emitState();
    }
    markHintUsed() {
      this.hintUsedOnMission = true;
    }
    snapLegs(corner) {
      if (corner !== void 0) {
        this.cornerChoice = corner;
      } else if (this.legsPlaced) {
        this.cornerChoice = this.cornerChoice === 0 ? 1 : 0;
      }
      this.snapLegsInternal(true);
    }
    snapLegsInternal(playSound) {
      const dx = Math.abs(this.currentMission.target.x - this.currentMission.start.x);
      const dy = Math.abs(this.currentMission.target.y - this.currentMission.start.y);
      const wasPlaced = this.legsPlaced;
      this.legsPlaced = true;
      if (playSound) {
        this.audio?.playLegSnap();
      }
      if (!wasPlaced) {
        const corner = this.getCornerPoints()[this.cornerChoice];
        const sc = this.gridToScreen(corner.x, corner.y);
        this.ripples.push({
          x: sc.x,
          y: sc.y,
          radius: 6,
          maxRadius: this.cellSize * 2.4,
          alpha: 0.9,
          color: 3729663
        });
      }
      this.bus.emit("legsSnapped", dx, dy);
      this.emitState();
    }
    launchDrone(chargeKm) {
      if (this.screenState !== "playing") return;
      if (this.phase !== "planning" && this.phase !== "hovering") return;
      this.audio?.unlockAndStartBgm();
      const maxBat = this.getMaxBattery();
      const clampedCharge = Math.max(0.5, Math.min(maxBat, round1(chargeKm)));
      this.allocatedCharge = clampedCharge;
      this.attemptsOnMission += 1;
      if (!this.legsPlaced) {
        this.legsPlaced = true;
      }
      const trueDist = computeDistance(this.currentMission.start, this.currentMission.target);
      const roundedTrue = round1(trueDist);
      const reached = clampedCharge >= trueDist - 0.08 || clampedCharge >= roundedTrue;
      const exact = Math.abs(clampedCharge - trueDist) <= 0.14 || Math.abs(clampedCharge - roundedTrue) <= 0.1;
      const overcharged = reached && !exact;
      const shortfall = reached ? 0 : Math.max(0.1, round1(trueDist - clampedCharge));
      const firstTry = this.attemptsOnMission === 1 && !this.hintUsedOnMission;
      let pointsEarned = 0;
      let upgradeUnlocked = null;
      if (reached) {
        pointsEarned = exact ? 250 : 160;
        if (firstTry) pointsEarned += 100;
        pointsEarned += this.streak * 35;
      }
      this.pendingResult = {
        success: reached,
        exact,
        firstTry,
        overcharged,
        allocatedCharge: clampedCharge,
        trueDistance: trueDist,
        shortfall,
        pointsEarned,
        upgradeUnlocked
      };
      this.targetProgress = reached ? 1 : import_phaser.default.Math.Clamp(clampedCharge / trueDist, 0.08, 0.96);
      this.flightProgress = 0;
      this.flightElapsed = 0;
      const speedMult = 1 + (this.saveData?.upgrades?.rotorTier ?? 0) * 0.22;
      this.flightDuration = import_phaser.default.Math.Clamp((0.85 + trueDist * 0.055) / speedMult, 0.75, 1.85);
      this.scanElapsed = 0;
      this.droneGridPos = { ...this.currentMission.start };
      this.trailDots = [];
      this.phase = "scanning";
      if (this.vectorBanner) this.vectorBanner.setVisible(false);
      const pA = this.gridToScreen(this.currentMission.start.x, this.currentMission.start.y);
      const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
      const angleRad = Math.atan2(pB.y - pA.y, pB.x - pA.x) + Math.PI / 2;
      this.droneSprite.setRotation(angleRad);
      this.audio?.playLaunch();
      this.emitState();
    }
    resetToPlanning() {
      if (this.phase === "hovering") {
        this.phase = "planning";
        this.droneGridPos = { ...this.currentMission.start };
        this.droneSprite.setRotation(0);
        this.trailDots = [];
        this.vectorBanner.setVisible(false);
        this.repositionEntities();
        this.emitState();
      }
    }
    advanceMission() {
      this.audio?.playClick();
      if (this.missionIndex === MISSIONS.length - 1) {
        this.screenState = "gameover";
        this.bus.emit("campaignComplete", this.score, this.exactVectorsRun);
        this.emitState();
        return;
      }
      this.loadMission(this.missionIndex + 1, true);
    }
    startEndlessMode() {
      this.audio?.playClick();
      this.screenState = "playing";
      this.loadMission(MISSIONS.length, true);
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    update(_time, delta) {
      if (this.isPaused) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.pulseClock += dt;
      this.sweepAngle = (this.sweepAngle + dt * 0.65) % (Math.PI * 2);
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += dt * Math.max(95, this.cellSize * 5.2);
        r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
        if (r.radius >= r.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }
      for (let i = this.trailDots.length - 1; i >= 0; i--) {
        this.trailDots[i].alpha -= dt * 0.55;
        if (this.trailDots[i].alpha <= 0) {
          this.trailDots.splice(i, 1);
        }
      }
      if (this.phase === "scanning") {
        this.scanElapsed += dt;
        if (this.scanElapsed >= this.scanDuration) {
          this.phase = "flying";
          this.emitState();
        }
      } else if (this.phase === "flying") {
        this.flightElapsed += dt;
        const rawT = Math.min(1, this.flightElapsed / this.flightDuration);
        const eased = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
        this.flightProgress = eased * this.targetProgress;
        const { start, target } = this.currentMission;
        this.droneGridPos = {
          x: start.x + (target.x - start.x) * this.flightProgress,
          y: start.y + (target.y - start.y) * this.flightProgress
        };
        this.trailAccum += dt;
        if (this.trailAccum >= 0.03) {
          this.trailAccum = 0;
          const p = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
          this.trailDots.push({
            x: p.x,
            y: p.y,
            alpha: 0.9,
            color: this.pendingResult?.success ? 2291098 : 16758861
          });
        }
        if (rawT >= 1) {
          this.resolveFlight();
        }
      }
      this.repositionEntities();
      this.drawDynamicOverlay();
    }
    resolveFlight() {
      const res = this.pendingResult;
      if (!res) return;
      if (res.success) {
        this.phase = "docked";
        this.lastShortCharge = null;
        this.score += res.pointsEarned;
        this.streak += 1;
        if (res.exact && res.firstTry) {
          this.exactVectorsRun += 1;
          this.saveData.exactVectorsTotal += 1;
          res.upgradeUnlocked = this.checkUpgradeUnlock();
        }
        this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
        this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.streak);
        this.saveData.highestMissionIndex = Math.max(this.saveData.highestMissionIndex, this.missionIndex + 1);
        this.onSaveRequest?.(this.saveData);
        const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
        const ringCount = 3 + (this.saveData?.upgrades?.radarTier ?? 0);
        for (let i = 0; i < ringCount; i++) {
          this.ripples.push({
            x: pB.x,
            y: pB.y,
            radius: 8 + i * 18,
            maxRadius: this.gridHalfSize * (0.9 + i * 0.2),
            alpha: 0.95,
            color: 2291098
          });
        }
        this.targetPad.setTint(5636024);
        this.vectorBanner.setText(res.exact ? "DOCKED \u2022 EXACT VECTOR!" : "DOCKED \u2022 PAD REACHED").setColor("#22f59a").setVisible(true);
        this.audio?.playDockChime();
        if (res.upgradeUnlocked) {
          this.time.delayedCall(450, () => this.audio?.playUpgrade());
        }
      } else {
        this.phase = "hovering";
        this.lastShortCharge = res.allocatedCharge;
        this.streak = 0;
        const pHover = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
        this.ripples.push({
          x: pHover.x,
          y: pHover.y,
          radius: 6,
          maxRadius: this.cellSize * 3.5,
          alpha: 0.9,
          color: 16758861
        });
        this.vectorBanner.setText(`SAFE HOVER \u2022 SHORT BY ${res.shortfall.toFixed(1)} km`).setColor("#ffb84d").setVisible(true);
        this.audio?.playHoverWarn();
      }
      this.bus.emit("flightCompleted", res, this.currentMission);
      this.emitState();
    }
    checkUpgradeUnlock() {
      const total = this.saveData.exactVectorsTotal;
      const u = this.saveData.upgrades;
      if (total >= 1 && u.batteryTier < 1) {
        u.batteryTier = 1;
        return "Battery Pack Mk II (18 km)";
      }
      if (total >= 2 && u.rotorTier < 1) {
        u.rotorTier = 1;
        return "Turbo Rotors Mk II (+22% Speed)";
      }
      if (total >= 4 && u.batteryTier < 2) {
        u.batteryTier = 2;
        return "Battery Pack Mk III (23 km)";
      }
      if (total >= 6 && u.radarTier < 1) {
        u.radarTier = 1;
        return "Precision Radar Pulse Mk II";
      }
      if (total >= 8 && u.batteryTier < 3) {
        u.batteryTier = 3;
        return "Quantum Cell Pack Mk IV (28 km)";
      }
      if (total >= 10 && u.rotorTier < 2) {
        u.rotorTier = 2;
        return "Hyper-Carbon Rotors Mk III";
      }
      return null;
    }
    drawDynamicOverlay() {
      if (!this.dynamicGfx) return;
      const g = this.dynamicGfx;
      g.clear();
      const pA = this.gridToScreen(this.currentMission.start.x, this.currentMission.start.y);
      const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
      const corners = this.getCornerPoints();
      const corner = corners[this.cornerChoice];
      const pC = this.gridToScreen(corner.x, corner.y);
      const sweepR = this.gridHalfSize * 0.98;
      g.fillStyle(2282478, 0.045);
      g.slice(this.gridCenterX, this.gridCenterY, sweepR, this.sweepAngle - 0.32, this.sweepAngle, false);
      g.fillPath();
      g.lineStyle(1.2, 3729663, 0.16);
      g.lineBetween(
        this.gridCenterX,
        this.gridCenterY,
        this.gridCenterX + Math.cos(this.sweepAngle) * sweepR,
        this.gridCenterY + Math.sin(this.sweepAngle) * sweepR
      );
      const maxBatPx = this.getMaxBattery() * this.cellSize;
      this.drawDashedCircle(g, pA.x, pA.y, maxBatPx, 3718648, 0.22, 1.2, 48);
      let activeRingKm = 0;
      let ringColor = 3729663;
      if (this.phase === "scanning") {
        const t = import_phaser.default.Math.Clamp(this.scanElapsed / this.scanDuration, 0, 1);
        activeRingKm = this.allocatedCharge * (1 - Math.pow(1 - t, 3));
      } else if (this.phase === "flying") {
        activeRingKm = this.allocatedCharge;
        ringColor = 3729663;
      } else if (this.phase === "docked") {
        activeRingKm = this.allocatedCharge;
        ringColor = 2291098;
      } else if (this.phase === "hovering" || this.lastShortCharge !== null) {
        activeRingKm = this.lastShortCharge ?? this.allocatedCharge;
        ringColor = 16758861;
      }
      if (activeRingKm > 0) {
        const rPx = activeRingKm * this.cellSize;
        g.fillStyle(ringColor, 0.06);
        g.fillCircle(pA.x, pA.y, rPx);
        g.lineStyle(2, ringColor, 0.78);
        g.strokeCircle(pA.x, pA.y, rPx);
      }
      if (this.screenState === "playing" && !this.legsPlaced && this.phase === "planning") {
        const pulse = 0.55 + 0.45 * Math.sin(this.pulseClock * 4.5);
        for (let i = 0; i < 2; i++) {
          const sc = this.gridToScreen(corners[i].x, corners[i].y);
          const isHover = this.hoveredCorner === i;
          g.lineStyle(2, isHover ? 2291098 : 3729663, isHover ? 0.95 : 0.45 + pulse * 0.35);
          g.strokeCircle(sc.x, sc.y, isHover ? 14 : 9 + pulse * 3);
          g.fillStyle(isHover ? 2291098 : 3729663, isHover ? 0.45 : 0.22);
          g.fillCircle(sc.x, sc.y, isHover ? 7 : 4.5);
        }
      }
      if (this.legsPlaced) {
        const dx = Math.abs(this.currentMission.target.x - this.currentMission.start.x);
        const dy = Math.abs(this.currentMission.target.y - this.currentMission.start.y);
        const hStart = this.cornerChoice === 0 ? pA : pB;
        const vStart = this.cornerChoice === 0 ? pB : pA;
        this.drawDashedLine(g, hStart.x, hStart.y, pC.x, pC.y, 3729663, 0.92, 2.5, 9, 6);
        this.drawDashedLine(g, vStart.x, vStart.y, pC.x, pC.y, 16758861, 0.92, 2.5, 9, 6);
        const sq = Math.min(14, this.cellSize * 0.55);
        const dirX = Math.sign(hStart.x - pC.x) || 1;
        const dirY = Math.sign(vStart.y - pC.y) || 1;
        g.lineStyle(2, 15268607, 0.85);
        g.beginPath();
        g.moveTo(pC.x + dirX * sq, pC.y);
        g.lineTo(pC.x + dirX * sq, pC.y + dirY * sq);
        g.lineTo(pC.x, pC.y + dirY * sq);
        g.strokePath();
        g.fillStyle(15268607, 0.95);
        g.fillCircle(pC.x, pC.y, 4);
        const midHX = (hStart.x + pC.x) * 0.5;
        const midHY = pC.y + (dirY > 0 ? -16 : 16);
        this.legDxLabel.setText(`dx = ${dx}`).setPosition(midHX, midHY).setVisible(true);
        const midVX = pC.x + (dirX > 0 ? -36 : 36);
        const midVY = (vStart.y + pC.y) * 0.5;
        this.legDyLabel.setText(`dy = ${dy}`).setPosition(midVX, midVY).setVisible(true);
        this.drawDashedLine(g, pA.x, pA.y, pB.x, pB.y, 2291098, 0.38, 1.8, 6, 8);
      } else {
        this.legDxLabel.setVisible(false);
        this.legDyLabel.setVisible(false);
      }
      const pD = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
      if (this.phase === "flying" || this.phase === "docked" || this.phase === "hovering") {
        g.lineStyle(3, this.phase === "hovering" ? 16758861 : 2291098, 0.88);
        g.lineBetween(pA.x, pA.y, pD.x, pD.y);
      }
      if (this.phase === "hovering") {
        this.drawDashedLine(g, pD.x, pD.y, pB.x, pB.y, 16736109, 0.85, 2.2, 6, 5);
        const hPulse = 14 + 6 * Math.sin(this.pulseClock * 5.5);
        g.lineStyle(2.2, 16758861, 0.9);
        g.strokeCircle(pD.x, pD.y, hPulse);
      }
      for (const dot of this.trailDots) {
        g.fillStyle(dot.color, dot.alpha * 0.7);
        g.fillCircle(dot.x, dot.y, 3.2);
      }
      for (const r of this.ripples) {
        g.lineStyle(3, r.color, r.alpha);
        g.strokeCircle(r.x, r.y, r.radius);
        g.lineStyle(1, 16777215, r.alpha * 0.45);
        g.strokeCircle(r.x, r.y, Math.max(2, r.radius - 3));
      }
      const bPulse = 0.5 + 0.5 * Math.sin(this.pulseClock * 3.4);
      g.lineStyle(1.6, 3729663, 0.35 + bPulse * 0.35);
      g.strokeCircle(pA.x, pA.y, this.cellSize * (0.95 + bPulse * 0.25));
      const bColor = this.phase === "docked" ? 2291098 : 16758861;
      g.lineStyle(1.8, bColor, 0.4 + bPulse * 0.4);
      g.strokeCircle(pB.x, pB.y, this.cellSize * (0.95 + bPulse * 0.28));
    }
    drawDashedLine(g, x1, y1, x2, y2, color, alpha, width, dashLen, gapLen) {
      const dist = import_phaser.default.Math.Distance.Between(x1, y1, x2, y2);
      if (dist < 1) return;
      const ux = (x2 - x1) / dist;
      const uy = (y2 - y1) / dist;
      g.lineStyle(width, color, alpha);
      let d = 0;
      while (d < dist) {
        const end = Math.min(dist, d + dashLen);
        g.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * end, y1 + uy * end);
        d += dashLen + gapLen;
      }
    }
    drawDashedCircle(g, cx, cy, radius, color, alpha, width, segments) {
      g.lineStyle(width, color, alpha);
      const step = Math.PI * 2 / segments;
      for (let i = 0; i < segments; i += 2) {
        const a0 = i * step;
        const a1 = (i + 1) * step;
        g.beginPath();
        g.arc(cx, cy, radius, a0, a1, false);
        g.strokePath();
      }
    }
    getSnapshot() {
      const dx = Math.abs(this.currentMission.target.x - this.currentMission.start.x);
      const dy = Math.abs(this.currentMission.target.y - this.currentMission.start.y);
      const screenPos = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
      return {
        screen: this.screenState,
        score: this.score,
        lives: 3,
        streak: this.streak,
        missionIndex: this.missionIndex,
        missionCode: this.currentMission.code,
        phase: this.phase,
        start: { ...this.currentMission.start },
        target: { ...this.currentMission.target },
        dx,
        dy,
        legsPlaced: this.legsPlaced,
        trueDistance: round1(computeDistance(this.currentMission.start, this.currentMission.target)),
        maxBattery: this.getMaxBattery(),
        exactVectors: this.exactVectorsRun,
        player: {
          x: Math.round(screenPos.x),
          y: Math.round(screenPos.y),
          gridX: round1(this.droneGridPos.x),
          gridY: round1(this.droneGridPos.y)
        }
      };
    }
    emitState() {
      this.bus.emit(
        "stateChanged",
        this.getSnapshot(),
        this.currentMission,
        this.saveData?.upgrades ?? { batteryTier: 0, rotorTier: 0, radarTier: 0 }
      );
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
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "rooftop_vector_drone_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/bgm_radar.mp3",
          click: "assets/audio/sfx_click.wav",
          leg_snap: "assets/audio/sfx_leg_snap.wav",
          launch: "assets/audio/sfx_launch.wav",
          dock_chime: "assets/audio/sfx_dock_chime.wav",
          hover_warn: "assets/audio/sfx_hover_warn.wav",
          upgrade: "assets/audio/sfx_upgrade.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playLegSnap() {
      this.manager.playSfx("leg_snap", { volume: 0.75, jitter: 0.03 });
    }
    playLaunch() {
      this.manager.playSfx("launch", { volume: 0.7 });
    }
    playDockChime() {
      this.manager.playSfx("dock_chime", { volume: 0.85 });
    }
    playHoverWarn() {
      this.manager.playSfx("hover_warn", { volume: 0.75 });
    }
    playUpgrade() {
      this.manager.playSfx("upgrade", { volume: 0.8 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "rooftop_vector_drone_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    highestMissionIndex: 0,
    exactVectorsTotal: 0,
    upgrades: {
      batteryTier: 0,
      rotorTier: 0,
      radarTier: 0
    }
  };
  async function loadProgress() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const u = raw.upgrades && typeof raw.upgrades === "object" ? raw.upgrades : DEFAULT_SAVE.upgrades;
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
      highestMissionIndex: Number.isFinite(raw.highestMissionIndex) ? Math.max(0, Math.floor(Number(raw.highestMissionIndex))) : 0,
      exactVectorsTotal: Number.isFinite(raw.exactVectorsTotal) ? Math.max(0, Math.floor(Number(raw.exactVectorsTotal))) : 0,
      upgrades: {
        batteryTier: Number.isFinite(u.batteryTier) ? Math.min(3, Math.max(0, Math.floor(u.batteryTier))) : 0,
        rotorTier: Number.isFinite(u.rotorTier) ? Math.min(2, Math.max(0, Math.floor(u.rotorTier))) : 0,
        radarTier: Number.isFinite(u.radarTier) ? Math.min(2, Math.max(0, Math.floor(u.radarTier))) : 0
      }
    };
  }
  async function saveProgress(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), { intervalMs: 12e3, key: SAVE_KEY });
  }

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    audio;
    // Overlay containers
    titleOverlay = document.getElementById("title-overlay");
    hudRoot = document.getElementById("hud-root");
    victoryOverlay = document.getElementById("victory-overlay");
    // Top bar elements
    missionBadge = document.getElementById("hud-mission-code");
    missionTitle = document.getElementById("hud-mission-title");
    scoreVal = document.getElementById("hud-score");
    streakVal = document.getElementById("hud-streak");
    batteryCapVal = document.getElementById("hud-battery-cap");
    muteBtn = document.getElementById("btn-mute");
    // Flight computer panel elements
    coordAText = document.getElementById("coord-a");
    coordBText = document.getElementById("coord-b");
    missionBriefText = document.getElementById("mission-brief");
    gridPromptText = document.getElementById("grid-prompt");
    btnSnapLegs = document.getElementById("btn-snap-legs");
    inputDx = document.getElementById("input-dx");
    inputDy = document.getElementById("input-dy");
    legsStatus = document.getElementById("legs-status");
    formulaLine = document.getElementById("formula-line");
    hintOutput = document.getElementById("hint-output");
    btnHint = document.getElementById("btn-hint");
    inputCharge = document.getElementById("input-charge");
    btnLaunch = document.getElementById("btn-launch");
    btnNext = document.getElementById("btn-next");
    feedbackBox = document.getElementById("feedback-box");
    upgradeBadges = document.getElementById("upgrade-badges");
    // Title & Victory controls
    btnStart = document.getElementById("btn-start");
    btnEndless = document.getElementById("btn-endless");
    btnReplay = document.getElementById("btn-replay");
    victoryScore = document.getElementById("victory-score");
    victoryExact = document.getElementById("victory-exact");
    currentSnap = null;
    currentMission = MISSIONS[0];
    hintLevel = 0;
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.bindDomEvents();
      this.bindSceneEvents();
      this.updatePointerCopy();
    }
    updatePointerCopy() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      this.gridPromptText.textContent = isTouch ? "Tap a pulsing corner on the grid or enter |dx| & |dy|" : "Click a pulsing corner on the grid or enter |dx| & |dy|";
    }
    bindDomEvents() {
      const startAction = () => {
        this.scene.startGame();
      };
      this.btnStart.addEventListener("click", startAction);
      this.muteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
        this.muteBtn.setAttribute("aria-pressed", String(muted));
      });
      this.btnSnapLegs.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.scene.snapLegs();
      });
      document.querySelectorAll("[data-step-target]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          const targetId = btn.dataset.stepTarget;
          const delta = parseFloat(btn.dataset.stepDelta || "1");
          const input = document.getElementById(targetId);
          if (!input) return;
          const curr = parseFloat(input.value) || 0;
          const next = Math.max(0, Math.round((curr + delta) * 10) / 10);
          input.value = targetId === "input-charge" ? next.toFixed(1) : String(Math.round(next));
          input.dispatchEvent(new Event("input"));
        });
      });
      const onLegInput = () => {
        if (!this.currentSnap) return;
        const enteredDx = Math.round(Math.abs(parseFloat(this.inputDx.value) || 0));
        const enteredDy = Math.round(Math.abs(parseFloat(this.inputDy.value) || 0));
        this.updateFormulaPreview(enteredDx, enteredDy);
        if (enteredDx === this.currentSnap.dx && enteredDy === this.currentSnap.dy && !this.currentSnap.legsPlaced) {
          this.scene.snapLegs();
        }
      };
      this.inputDx.addEventListener("input", onLegInput);
      this.inputDy.addEventListener("input", onLegInput);
      this.inputCharge.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.handleLaunchClick();
        }
      });
      this.btnHint.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.showNextHint();
      });
      this.btnLaunch.addEventListener("click", () => {
        this.handleLaunchClick();
      });
      this.btnNext.addEventListener("click", () => {
        this.scene.advanceMission();
      });
      this.btnEndless.addEventListener("click", () => {
        this.victoryOverlay.classList.add("hidden");
        this.scene.startEndlessMode();
      });
      this.btnReplay.addEventListener("click", () => {
        this.victoryOverlay.classList.add("hidden");
        this.scene.startGame();
      });
    }
    bindSceneEvents() {
      this.scene.bus.on("stateChanged", (snap, mission, upgrades) => {
        const missionChanged = this.currentMission.id !== mission.id || this.currentMission.code !== mission.code;
        this.currentSnap = snap;
        this.currentMission = mission;
        this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
        this.hudRoot.classList.toggle("hidden", snap.screen !== "playing");
        this.victoryOverlay.classList.toggle("hidden", snap.screen !== "gameover");
        this.missionBadge.textContent = `${mission.code} \u2022 ${mission.difficulty}`;
        this.missionTitle.textContent = mission.title;
        this.scoreVal.textContent = String(snap.score);
        this.streakVal.textContent = `${snap.streak}x`;
        this.batteryCapVal.textContent = `${snap.maxBattery} km`;
        this.coordAText.textContent = `(${mission.start.x}, ${mission.start.y})`;
        this.coordBText.textContent = `(${mission.target.x}, ${mission.target.y})`;
        this.missionBriefText.textContent = mission.brief;
        if (missionChanged) {
          this.inputDx.value = "";
          this.inputDy.value = "";
          this.inputCharge.value = "";
          this.hintLevel = 0;
          this.hintOutput.textContent = "";
          this.hintOutput.classList.add("hidden");
          this.feedbackBox.classList.add("hidden");
          this.feedbackBox.className = "feedback-box hidden";
          this.updateFormulaPreview(null, null);
        }
        if (snap.legsPlaced) {
          this.legsStatus.textContent = `LOCKED: dx=${snap.dx}, dy=${snap.dy}`;
          this.legsStatus.className = "status-pill ok";
          this.btnSnapLegs.textContent = "FLIP TRIANGLE";
        } else {
          this.legsStatus.textContent = "DROP LEGS";
          this.legsStatus.className = "status-pill pending";
          this.btnSnapLegs.textContent = "PLOT LEGS";
        }
        const busy = snap.phase === "scanning" || snap.phase === "flying";
        const docked = snap.phase === "docked";
        this.btnLaunch.disabled = busy || docked;
        this.btnLaunch.classList.toggle("hidden", docked);
        this.btnNext.classList.toggle("hidden", !docked);
        this.btnNext.textContent = snap.missionIndex === MISSIONS.length - 1 ? "COMPLETE SHIFT" : "NEXT MISSION \u2192";
        if (snap.phase === "hovering") {
          this.btnLaunch.textContent = "RELAUNCH DRONE";
        } else if (busy) {
          this.btnLaunch.textContent = "IN FLIGHT...";
        } else {
          this.btnLaunch.textContent = "LAUNCH DRONE";
        }
        this.renderUpgrades(upgrades);
      });
      this.scene.bus.on("legsSnapped", (dx, dy) => {
        this.inputDx.value = String(dx);
        this.inputDy.value = String(dy);
        this.updateFormulaPreview(dx, dy);
      });
      this.scene.bus.on("flightCompleted", (res, mission) => {
        this.showFlightFeedback(res, mission);
      });
      this.scene.bus.on("campaignComplete", (score, exactVectors) => {
        this.victoryScore.textContent = String(score);
        this.victoryExact.textContent = `${exactVectors} / ${MISSIONS.length}`;
      });
    }
    updateFormulaPreview(dx, dy) {
      if (dx !== null && dy !== null && dx > 0 && dy > 0) {
        this.formulaLine.innerHTML = `d = &radic;(<span class="c-cyan">${dx}</span>&sup2; + <span class="c-amber">${dy}</span>&sup2;)`;
      } else {
        this.formulaLine.innerHTML = `d = &radic;(<span class="c-cyan">dx</span>&sup2; + <span class="c-amber">dy</span>&sup2;)`;
      }
    }
    showNextHint() {
      if (!this.currentSnap) return;
      this.scene.markHintUsed();
      const { start, target, dx, dy } = this.currentSnap;
      const sumSq = dx * dx + dy * dy;
      this.hintLevel = Math.min(2, this.hintLevel + 1);
      if (this.hintLevel === 1) {
        this.hintOutput.textContent = `dx = |${target.x} \u2212 (${start.x})| = ${dx},  dy = |${target.y} \u2212 (${start.y})| = ${dy}`;
      } else {
        this.hintOutput.textContent = `d = \u221A(${dx}\xB2 + ${dy}\xB2) = \u221A(${dx * dx} + ${dy * dy}) = \u221A${sumSq}`;
      }
      this.hintOutput.classList.remove("hidden");
    }
    handleLaunchClick() {
      if (!this.currentSnap) return;
      const raw = parseFloat(this.inputCharge.value);
      if (!Number.isFinite(raw) || raw <= 0) {
        this.feedbackBox.textContent = "Enter a positive battery charge (km) before launching.";
        this.feedbackBox.className = "feedback-box warn";
        this.inputCharge.focus();
        return;
      }
      if (raw > this.currentSnap.maxBattery) {
        this.feedbackBox.textContent = `Exceeds max battery capacity (${this.currentSnap.maxBattery} km). Recheck \u221A(dx\xB2 + dy\xB2).`;
        this.feedbackBox.className = "feedback-box warn";
        return;
      }
      this.feedbackBox.className = "feedback-box hidden";
      if (this.currentSnap.phase === "hovering") {
        this.scene.resetToPlanning();
      }
      this.scene.launchDrone(raw);
    }
    showFlightFeedback(res, mission) {
      const trueStr = mission.isExactInteger ? String(Math.round(res.trueDistance)) : res.trueDistance.toFixed(1);
      if (res.success) {
        let msg = res.exact ? `EXACT VECTOR! d = ${trueStr} km (+${res.pointsEarned} pts)` : `DOCKED! True d = ${trueStr} km (overcharged by ${(res.allocatedCharge - res.trueDistance).toFixed(1)} km, +${res.pointsEarned} pts)`;
        if (res.upgradeUnlocked) {
          msg += ` \u2022 UPGRADE: ${res.upgradeUnlocked}!`;
        }
        this.feedbackBox.textContent = msg;
        this.feedbackBox.className = "feedback-box success";
      } else {
        this.feedbackBox.textContent = `SAFE HOVER at ${res.allocatedCharge.toFixed(1)} km \u2014 short by ${res.shortfall.toFixed(1)} km. Adjust charge & relaunch!`;
        this.feedbackBox.className = "feedback-box warn";
      }
    }
    renderUpgrades(u) {
      const items = [
        { label: `CELL Mk${u.batteryTier + 1}`, active: u.batteryTier > 0 },
        { label: `ROTOR Mk${u.rotorTier + 1}`, active: u.rotorTier > 0 },
        { label: `RADAR Mk${u.radarTier + 1}`, active: u.radarTier > 0 }
      ];
      this.upgradeBadges.innerHTML = items.map((it) => `<span class="upg-chip ${it.active ? "active" : ""}">${it.label}</span>`).join("");
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new GameAudio();
    const [saveData] = await Promise.all([loadProgress(), audio.init()]);
    const radarScene = new RadarScene();
    radarScene.configure(audio, saveData, (updated) => {
      void saveProgress(updated);
    });
    bindAutoSave(() => saveData);
    const hud = new HudController(radarScene, audio);
    void hud;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#050c18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        pixelArt: false
      },
      scene: [radarScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.style.touchAction = "none";
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        return radarScene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          radarScene.stepSimulation(dt);
        }
      },
      pause() {
        radarScene.setPaused(true);
      },
      resume() {
        radarScene.setPaused(false);
      },
      startGame() {
        radarScene.startGame();
      },
      snapLegs() {
        radarScene.snapLegs();
      },
      launch(charge) {
        radarScene.launchDrone(charge);
      },
      nextMission() {
        radarScene.advanceMission();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTRvMUNWQy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL1JhZGFyU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvbWlzc2lvbnMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgUmFkYXJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1JhZGFyU2NlbmUnO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBiaW5kQXV0b1NhdmUsIGxvYWRQcm9ncmVzcywgc2F2ZVByb2dyZXNzIH0gZnJvbSAnLi9zdG9yYWdlJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBFbnN1cmUgb2ZmbGluZSBAZm9udC1mYWNlIHR5cG9ncmFwaHkgaXMgbG9hZGVkIGJlZm9yZSByZW5kZXJpbmcgQ2FudmFzL1dlYkdMIHRleHRcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBjbGVhbmx5IGlmIEZvbnQgTG9hZGluZyBBUEkgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICBjb25zdCBbc2F2ZURhdGFdID0gYXdhaXQgUHJvbWlzZS5hbGwoW2xvYWRQcm9ncmVzcygpLCBhdWRpby5pbml0KCldKTtcblxuICBjb25zdCByYWRhclNjZW5lID0gbmV3IFJhZGFyU2NlbmUoKTtcbiAgcmFkYXJTY2VuZS5jb25maWd1cmUoYXVkaW8sIHNhdmVEYXRhLCAodXBkYXRlZCkgPT4ge1xuICAgIHZvaWQgc2F2ZVByb2dyZXNzKHVwZGF0ZWQpO1xuICB9KTtcblxuICBiaW5kQXV0b1NhdmUoKCkgPT4gc2F2ZURhdGEpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHJhZGFyU2NlbmUsIGF1ZGlvKTtcbiAgdm9pZCBodWQ7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDUwYzE4JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHBpeGVsQXJ0OiBmYWxzZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbcmFkYXJTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKFBoYXNlci5Db3JlLkV2ZW50cy5SRUFEWSwgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5zdHlsZS50b3VjaEFjdGlvbiA9ICdub25lJztcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHJhZGFyU2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgcmFkYXJTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHJhZGFyU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgcmFkYXJTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgcmFkYXJTY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNuYXBMZWdzKCkge1xuICAgICAgcmFkYXJTY2VuZS5zbmFwTGVncygpO1xuICAgIH0sXG4gICAgbGF1bmNoKGNoYXJnZTogbnVtYmVyKSB7XG4gICAgICByYWRhclNjZW5lLmxhdW5jaERyb25lKGNoYXJnZSk7XG4gICAgfSxcbiAgICBuZXh0TWlzc2lvbigpIHtcbiAgICAgIHJhZGFyU2NlbmUuYWR2YW5jZU1pc3Npb24oKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgQkFUVEVSWV9USUVSX1JBTkdFUyxcbiAgTUlTU0lPTlMsXG4gIGNvbXB1dGVEaXN0YW5jZSxcbiAgZ2VuZXJhdGVFbmRsZXNzTWlzc2lvbixcbiAgcm91bmQxLFxufSBmcm9tICcuLi9taXNzaW9ucyc7XG5pbXBvcnQgdHlwZSB7XG4gIERyb25lVXBncmFkZXMsXG4gIEZsaWdodFBoYXNlLFxuICBGbGlnaHRSZXN1bHQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBNaXNzaW9uRGVmLFxuICBQb2ludDJELFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lRXZlbnRzIHtcbiAgc3RhdGVDaGFuZ2VkOiBbc25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90LCBtaXNzaW9uOiBNaXNzaW9uRGVmLCB1cGdyYWRlczogRHJvbmVVcGdyYWRlc107XG4gIGxlZ3NTbmFwcGVkOiBbZHg6IG51bWJlciwgZHk6IG51bWJlcl07XG4gIGZsaWdodENvbXBsZXRlZDogW3Jlc3VsdDogRmxpZ2h0UmVzdWx0LCBtaXNzaW9uOiBNaXNzaW9uRGVmXTtcbiAgY2FtcGFpZ25Db21wbGV0ZTogW3Njb3JlOiBudW1iZXIsIGV4YWN0VmVjdG9yczogbnVtYmVyXTtcbn1cblxuaW50ZXJmYWNlIFJpcHBsZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVHJhaWxEb3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFJhZGFyU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzID0gbmV3IEV2ZW50RW1pdHRlcjxTY2VuZUV2ZW50cz4oKTtcblxuICBwcml2YXRlIGF1ZGlvITogR2FtZUF1ZGlvO1xuICBwcml2YXRlIHNhdmVEYXRhITogU2F2ZURhdGE7XG4gIHByaXZhdGUgb25TYXZlUmVxdWVzdD86IChkYXRhOiBTYXZlRGF0YSkgPT4gdm9pZDtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuU3RhdGU6IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtaXNzaW9uSW5kZXggPSAwO1xuICBwcml2YXRlIGN1cnJlbnRNaXNzaW9uOiBNaXNzaW9uRGVmID0gTUlTU0lPTlNbMF07XG4gIHByaXZhdGUgcGhhc2U6IEZsaWdodFBoYXNlID0gJ3BsYW5uaW5nJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBleGFjdFZlY3RvcnNSdW4gPSAwO1xuICBwcml2YXRlIGF0dGVtcHRzT25NaXNzaW9uID0gMDtcbiAgcHJpdmF0ZSBoaW50VXNlZE9uTWlzc2lvbiA9IGZhbHNlO1xuICBwcml2YXRlIGxlZ3NQbGFjZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjb3JuZXJDaG9pY2U6IDAgfCAxID0gMDsgLy8gMCA9ICh4MiwgeTEpLCAxID0gKHgxLCB5MilcbiAgcHJpdmF0ZSBob3ZlcmVkQ29ybmVyOiAwIHwgMSB8IC0xID0gLTE7XG5cbiAgLy8gRmxpZ2h0IGFuaW1hdGlvbiBzdGF0ZVxuICBwcml2YXRlIGFsbG9jYXRlZENoYXJnZSA9IDA7XG4gIHByaXZhdGUgc2NhbkVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNjYW5EdXJhdGlvbiA9IDAuNTU7XG4gIHByaXZhdGUgZmxpZ2h0UHJvZ3Jlc3MgPSAwOyAvLyAwLi4xIG9mIGFjdHVhbCB0cmF2ZWxcbiAgcHJpdmF0ZSB0YXJnZXRQcm9ncmVzcyA9IDE7IC8vIDEgaWYgcmVhY2hlcyBwYWQsIDwxIGlmIHNob3J0XG4gIHByaXZhdGUgZmxpZ2h0RHVyYXRpb24gPSAxLjQ7XG4gIHByaXZhdGUgZmxpZ2h0RWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgZHJvbmVHcmlkUG9zOiBQb2ludDJEID0geyB4OiAxLCB5OiAxIH07XG4gIHByaXZhdGUgbGFzdFNob3J0Q2hhcmdlOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzd2VlcEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBwdWxzZUNsb2NrID0gMDtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVSaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSB0cmFpbERvdHM6IFRyYWlsRG90W10gPSBbXTtcbiAgcHJpdmF0ZSB0cmFpbEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBwZW5kaW5nUmVzdWx0OiBGbGlnaHRSZXN1bHQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIExheW91dCBnZW9tZXRyeSBmb3IgY29vcmRpbmF0ZSBwbGFuZVxuICBwcml2YXRlIGdyaWRDZW50ZXJYID0gNDAwO1xuICBwcml2YXRlIGdyaWRDZW50ZXJZID0gMzYwO1xuICBwcml2YXRlIGdyaWRIYWxmU2l6ZSA9IDI2MDtcbiAgcHJpdmF0ZSBjZWxsU2l6ZSA9IDI2O1xuICBwcml2YXRlIHJlYWRvbmx5IGdyaWRFeHRlbnQgPSAxMDsgLy8gLTEwIHRvICsxMFxuXG4gIC8vIFBoYXNlciBEaXNwbGF5IE9iamVjdHMgKHJlY3JlYXRlZCBpbiBjcmVhdGUoKSlcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJnT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgZ3JpZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkeW5hbWljR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0YXJ0UGFkITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRhcmdldFBhZCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkcm9uZVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBheGlzTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgcGFkQUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcGFkQkxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGVnRHhMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxlZ0R5TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB2ZWN0b3JCYW5uZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1JhZGFyU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShcbiAgICBhdWRpbzogR2FtZUF1ZGlvLFxuICAgIHNhdmVEYXRhOiBTYXZlRGF0YSxcbiAgICBvblNhdmVSZXF1ZXN0OiAoZGF0YTogU2F2ZURhdGEpID0+IHZvaWQsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLnNhdmVEYXRhID0gc2F2ZURhdGE7XG4gICAgdGhpcy5vblNhdmVSZXF1ZXN0ID0gb25TYXZlUmVxdWVzdDtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMudHJhaWxEb3RzID0gW107XG4gICAgdGhpcy5heGlzTGFiZWxzID0gW107XG4gICAgdGhpcy5wZW5kaW5nUmVzdWx0ID0gbnVsbDtcbiAgICB0aGlzLmlzUGF1c2VkID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25pZ2h0X2NpdHlfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL25pZ2h0X2NpdHlfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtZWRfZHJvbmUnLCAnYXNzZXRzL3Nwcml0ZXMvbWVkX2Ryb25lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaGVsaXBhZF9zdGFydCcsICdhc3NldHMvc3ByaXRlcy9oZWxpcGFkX3N0YXJ0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaGVsaXBhZF90YXJnZXQnLCAnYXNzZXRzL3Nwcml0ZXMvaGVsaXBhZF90YXJnZXQucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKHcgKiAwLjUsIGggKiAwLjUsICduaWdodF9jaXR5X2JnJyk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERlcHRoKDApLnNldEFscGhhKDAuNTUpLnNldFRpbnQoMHg3Y2E2ZDgpO1xuXG4gICAgdGhpcy5iZ092ZXJsYXkgPSB0aGlzLmFkZC5yZWN0YW5nbGUodyAqIDAuNSwgaCAqIDAuNSwgdywgaCwgMHgwNTBjMTgsIDAuNTgpO1xuICAgIHRoaXMuYmdPdmVybGF5LnNldERlcHRoKDEpO1xuXG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmR5bmFtaWNHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuXG4gICAgdGhpcy5zdGFydFBhZCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdoZWxpcGFkX3N0YXJ0Jykuc2V0RGVwdGgoNik7XG4gICAgdGhpcy50YXJnZXRQYWQgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaGVsaXBhZF90YXJnZXQnKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmRyb25lU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ21lZF9kcm9uZScpLnNldERlcHRoKDEwKTtcblxuICAgIGNvbnN0IGJhZGdlU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2U4ZmFmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcxNDI2ZDknLFxuICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAzIH0sXG4gICAgfTtcblxuICAgIHRoaXMucGFkQUxhYmVsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnJywgeyAuLi5iYWRnZVN0eWxlLCBjb2xvcjogJyM1Y2YwZmYnIH0pLnNldE9yaWdpbigwLjUsIDEpLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLnBhZEJMYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIHsgLi4uYmFkZ2VTdHlsZSwgY29sb3I6ICcjZmZjODZiJyB9KS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5sZWdEeExhYmVsID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnJywgeyAuLi5iYWRnZVN0eWxlLCBjb2xvcjogJyMzOGU4ZmYnIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTEpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMubGVnRHlMYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIHsgLi4uYmFkZ2VTdHlsZSwgY29sb3I6ICcjZmZiODRkJyB9KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDExKS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnZlY3RvckJhbm5lciA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMyMmY1OWEnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDYxOTI2ZTYnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDEyLCB5OiA2IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuY3JlYXRlQXhpc0xhYmVscygpO1xuICAgIHRoaXMubG9hZE1pc3Npb24oMCwgZmFsc2UpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKHRoaXMuc2NhbGUuZ2FtZVNpemUpO1xuXG4gICAgLy8gSW50ZXJhY3RpdmUgZ3JpZCBwb2ludGVyIGV2ZW50cyBmb3IgZHJvcHBpbmcvc25hcHBpbmcgcmlnaHQtdHJpYW5nbGUgbGVnc1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdwbGFubmluZycpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkQ29ybmVyID0gLTE7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuaG92ZXJlZENvcm5lciA9IHRoaXMuZGV0ZWN0Q29ybmVySGl0KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdwbGFubmluZycgfHwgdGhpcy5waGFzZSA9PT0gJ2hvdmVyaW5nJykge1xuICAgICAgICBjb25zdCBoaXQgPSB0aGlzLmRldGVjdENvcm5lckhpdChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICAgIGlmIChoaXQgIT09IC0xKSB7XG4gICAgICAgICAgdGhpcy5jb3JuZXJDaG9pY2UgPSBoaXQ7XG4gICAgICAgICAgdGhpcy5zbmFwTGVnc0ludGVybmFsKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQXhpc0xhYmVscygpOiB2b2lkIHtcbiAgICB0aGlzLmF4aXNMYWJlbHMuZm9yRWFjaCgodCkgPT4gdC5kZXN0cm95KCkpO1xuICAgIHRoaXMuYXhpc0xhYmVscyA9IFtdO1xuXG4gICAgY29uc3Qgc3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICBjb2xvcjogJyM4YWI0ZDgnLFxuICAgIH07XG5cbiAgICAvLyBYIHRpY2tzICgtMTAuLjEwLCBza2lwIDApICsgWSB0aWNrcyAoLTEwLi4xMCwgc2tpcCAwKSArIG9yaWdpbiArIGF4aXMgdGl0bGVzICsgcXVhZHJhbnQgdGFnc1xuICAgIGZvciAobGV0IHYgPSAtdGhpcy5ncmlkRXh0ZW50OyB2IDw9IHRoaXMuZ3JpZEV4dGVudDsgdiArPSAyKSB7XG4gICAgICBpZiAodiA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCB4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgU3RyaW5nKHYpLCBzdHlsZSkuc2V0T3JpZ2luKDAuNSwgMCkuc2V0RGVwdGgoNCk7XG4gICAgICB4dC5zZXREYXRhKCdraW5kJywgJ3gnKTtcbiAgICAgIHh0LnNldERhdGEoJ3ZhbCcsIHYpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2goeHQpO1xuXG4gICAgICBjb25zdCB5dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgU3RyaW5nKHYpLCBzdHlsZSkuc2V0T3JpZ2luKDEsIDAuNSkuc2V0RGVwdGgoNCk7XG4gICAgICB5dC5zZXREYXRhKCdraW5kJywgJ3knKTtcbiAgICAgIHl0LnNldERhdGEoJ3ZhbCcsIHYpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2goeXQpO1xuICAgIH1cblxuICAgIGNvbnN0IG9yaWdpbkxibCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJygwLDApJywgeyAuLi5zdHlsZSwgY29sb3I6ICcjYThkNmZmJyB9KS5zZXRPcmlnaW4oMSwgMCkuc2V0RGVwdGgoNCk7XG4gICAgb3JpZ2luTGJsLnNldERhdGEoJ2tpbmQnLCAnb3JpZ2luJyk7XG4gICAgdGhpcy5heGlzTGFiZWxzLnB1c2gob3JpZ2luTGJsKTtcblxuICAgIGNvbnN0IHhBeGlzVGl0bGUgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdYJywgeyAuLi5zdHlsZSwgZm9udFNpemU6ICcxM3B4JywgZm9udFN0eWxlOiAnYm9sZCcsIGNvbG9yOiAnIzVjZjBmZicgfSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0RGVwdGgoNCk7XG4gICAgeEF4aXNUaXRsZS5zZXREYXRhKCdraW5kJywgJ3hUaXRsZScpO1xuICAgIHRoaXMuYXhpc0xhYmVscy5wdXNoKHhBeGlzVGl0bGUpO1xuXG4gICAgY29uc3QgeUF4aXNUaXRsZSA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1knLCB7IC4uLnN0eWxlLCBmb250U2l6ZTogJzEzcHgnLCBmb250U3R5bGU6ICdib2xkJywgY29sb3I6ICcjNWNmMGZmJyB9KS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg0KTtcbiAgICB5QXhpc1RpdGxlLnNldERhdGEoJ2tpbmQnLCAneVRpdGxlJyk7XG4gICAgdGhpcy5heGlzTGFiZWxzLnB1c2goeUF4aXNUaXRsZSk7XG5cbiAgICBjb25zdCBxdWFkczogQXJyYXk8eyBsYWJlbDogc3RyaW5nOyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0+ID0gW1xuICAgICAgeyBsYWJlbDogJ1EtSSAoKywrKScsIGd4OiA3LjQsIGd5OiA4LjYgfSxcbiAgICAgIHsgbGFiZWw6ICdRLUlJIChcdTIyMTIsKyknLCBneDogLTcuNCwgZ3k6IDguNiB9LFxuICAgICAgeyBsYWJlbDogJ1EtSUlJIChcdTIyMTIsXHUyMjEyKScsIGd4OiAtNy40LCBneTogLTguNiB9LFxuICAgICAgeyBsYWJlbDogJ1EtSVYgKCssXHUyMjEyKScsIGd4OiA3LjQsIGd5OiAtOC42IH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IHEgb2YgcXVhZHMpIHtcbiAgICAgIGNvbnN0IHF0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgcS5sYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnIzNjNjI4NycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgzKTtcbiAgICAgIHF0LnNldERhdGEoJ2tpbmQnLCAncXVhZCcpO1xuICAgICAgcXQuc2V0RGF0YSgnZ3gnLCBxLmd4KTtcbiAgICAgIHF0LnNldERhdGEoJ2d5JywgcS5neSk7XG4gICAgICB0aGlzLmF4aXNMYWJlbHMucHVzaChxdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCBnYW1lU2l6ZS53aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDMyMCwgZ2FtZVNpemUuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KTtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmdJbWFnZS53aWR0aCwgaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYmdPdmVybGF5KSB7XG4gICAgICB0aGlzLmJnT3ZlcmxheS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTaXplKHcsIGgpO1xuICAgIH1cblxuICAgIGNvbnN0IGlzV2lkZSA9IHcgPj0gNjgwICYmIHcgPj0gaCAqIDEuMDU7XG4gICAgY29uc3QgdG9wQmFyUmVzZXJ2ZSA9IDY2O1xuICAgIGNvbnN0IG1hcmdpbiA9IGlzV2lkZSA/IDI0IDogMTQ7XG5cbiAgICBpZiAoaXNXaWRlKSB7XG4gICAgICBjb25zdCBodWRXaWR0aCA9IE1hdGgubWluKDM5NSwgTWF0aC5tYXgoMzA1LCBNYXRoLnJvdW5kKHcgKiAwLjM0KSkpO1xuICAgICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjQwLCB3IC0gaHVkV2lkdGggLSBtYXJnaW4gKiAyKTtcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDI0MCwgaCAtIHRvcEJhclJlc2VydmUgLSBtYXJnaW4gKiAxLjUpO1xuICAgICAgY29uc3QgYm9hcmRTaXplID0gTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgpO1xuICAgICAgdGhpcy5ncmlkSGFsZlNpemUgPSBNYXRoLmZsb29yKGJvYXJkU2l6ZSAqIDAuNDgpO1xuICAgICAgdGhpcy5jZWxsU2l6ZSA9IHRoaXMuZ3JpZEhhbGZTaXplIC8gdGhpcy5ncmlkRXh0ZW50O1xuICAgICAgdGhpcy5ncmlkQ2VudGVyWCA9IE1hdGgucm91bmQobWFyZ2luICsgYXZhaWxXICogMC41KTtcbiAgICAgIHRoaXMuZ3JpZENlbnRlclkgPSBNYXRoLnJvdW5kKHRvcEJhclJlc2VydmUgKyBhdmFpbEggKiAwLjUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHcgLSBtYXJnaW4gKiAyKTtcbiAgICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIwMCwgaCAqIDAuNDggLSB0b3BCYXJSZXNlcnZlKTtcbiAgICAgIGNvbnN0IGJvYXJkU2l6ZSA9IE1hdGgubWluKGF2YWlsVywgYXZhaWxIKTtcbiAgICAgIHRoaXMuZ3JpZEhhbGZTaXplID0gTWF0aC5mbG9vcihib2FyZFNpemUgKiAwLjQ3KTtcbiAgICAgIHRoaXMuY2VsbFNpemUgPSB0aGlzLmdyaWRIYWxmU2l6ZSAvIHRoaXMuZ3JpZEV4dGVudDtcbiAgICAgIHRoaXMuZ3JpZENlbnRlclggPSBNYXRoLnJvdW5kKHcgKiAwLjUpO1xuICAgICAgdGhpcy5ncmlkQ2VudGVyWSA9IE1hdGgucm91bmQodG9wQmFyUmVzZXJ2ZSArIGF2YWlsSCAqIDAuNTIpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd1N0YXRpY0dyaWQoKTtcbiAgICB0aGlzLnJlcG9zaXRpb25FbnRpdGllcygpO1xuICB9XG5cbiAgcHVibGljIGdyaWRUb1NjcmVlbihneDogbnVtYmVyLCBneTogbnVtYmVyKTogUG9pbnQyRCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuZ3JpZENlbnRlclggKyBneCAqIHRoaXMuY2VsbFNpemUsXG4gICAgICB5OiB0aGlzLmdyaWRDZW50ZXJZIC0gZ3kgKiB0aGlzLmNlbGxTaXplLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGdldENvcm5lclBvaW50cygpOiBbUG9pbnQyRCwgUG9pbnQyRF0ge1xuICAgIGNvbnN0IHsgc3RhcnQsIHRhcmdldCB9ID0gdGhpcy5jdXJyZW50TWlzc2lvbjtcbiAgICByZXR1cm4gW1xuICAgICAgeyB4OiB0YXJnZXQueCwgeTogc3RhcnQueSB9LFxuICAgICAgeyB4OiBzdGFydC54LCB5OiB0YXJnZXQueSB9LFxuICAgIF07XG4gIH1cblxuICBwcml2YXRlIGRldGVjdENvcm5lckhpdChweDogbnVtYmVyLCBweTogbnVtYmVyKTogMCB8IDEgfCAtMSB7XG4gICAgY29uc3QgY29ybmVycyA9IHRoaXMuZ2V0Q29ybmVyUG9pbnRzKCk7XG4gICAgY29uc3QgaGl0UmFkaXVzID0gTWF0aC5tYXgoMjgsIHRoaXMuY2VsbFNpemUgKiAxLjQ1KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgY29uc3QgcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGNvcm5lcnNbaV0ueCwgY29ybmVyc1tpXS55KTtcbiAgICAgIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHB4LCBweSwgcy54LCBzLnkpIDw9IGhpdFJhZGl1cykge1xuICAgICAgICByZXR1cm4gaSBhcyAwIHwgMTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIC0xO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGljR3JpZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZ3JpZEdmeCkgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgbGVmdCA9IHRoaXMuZ3JpZENlbnRlclggLSB0aGlzLmdyaWRIYWxmU2l6ZTtcbiAgICBjb25zdCByaWdodCA9IHRoaXMuZ3JpZENlbnRlclggKyB0aGlzLmdyaWRIYWxmU2l6ZTtcbiAgICBjb25zdCB0b3AgPSB0aGlzLmdyaWRDZW50ZXJZIC0gdGhpcy5ncmlkSGFsZlNpemU7XG4gICAgY29uc3QgYm90dG9tID0gdGhpcy5ncmlkQ2VudGVyWSArIHRoaXMuZ3JpZEhhbGZTaXplO1xuXG4gICAgLy8gU3VidGxlIHJhZGFyIGJhY2tpbmcgcGxhdGUgYmVoaW5kIGdyaWRcbiAgICBnLmZpbGxTdHlsZSgweDA2MTAxZiwgMC43Mik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QobGVmdCAtIDE0LCB0b3AgLSAxNCwgdGhpcy5ncmlkSGFsZlNpemUgKiAyICsgMjgsIHRoaXMuZ3JpZEhhbGZTaXplICogMiArIDI4LCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDFjNDU2ZSwgMC45KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnQgLSAxNCwgdG9wIC0gMTQsIHRoaXMuZ3JpZEhhbGZTaXplICogMiArIDI4LCB0aGlzLmdyaWRIYWxmU2l6ZSAqIDIgKyAyOCwgMTIpO1xuXG4gICAgLy8gTWlub3IgYW5kIG1ham9yIGdyaWQgbGluZXNcbiAgICBmb3IgKGxldCBpID0gLXRoaXMuZ3JpZEV4dGVudDsgaSA8PSB0aGlzLmdyaWRFeHRlbnQ7IGkrKykge1xuICAgICAgaWYgKGkgPT09IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaXNNYWpvciA9IGkgJSA1ID09PSAwO1xuICAgICAgZy5saW5lU3R5bGUoaXNNYWpvciA/IDEuMTUgOiAwLjc1LCBpc01ham9yID8gMHgxZjRkNzggOiAweDEyMmM0YSwgaXNNYWpvciA/IDAuNzggOiAwLjU1KTtcblxuICAgICAgY29uc3QgdnggPSB0aGlzLmdyaWRDZW50ZXJYICsgaSAqIHRoaXMuY2VsbFNpemU7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHZ4LCB0b3AsIHZ4LCBib3R0b20pO1xuXG4gICAgICBjb25zdCBoeSA9IHRoaXMuZ3JpZENlbnRlclkgLSBpICogdGhpcy5jZWxsU2l6ZTtcbiAgICAgIGcubGluZUJldHdlZW4obGVmdCwgaHksIHJpZ2h0LCBoeSk7XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBYIGFuZCBZIGF4ZXNcbiAgICBnLmxpbmVTdHlsZSgyLjIsIDB4MzhiZGY4LCAwLjkyKTtcbiAgICBnLmxpbmVCZXR3ZWVuKGxlZnQgLSA0LCB0aGlzLmdyaWRDZW50ZXJZLCByaWdodCArIDYsIHRoaXMuZ3JpZENlbnRlclkpO1xuICAgIGcubGluZUJldHdlZW4odGhpcy5ncmlkQ2VudGVyWCwgYm90dG9tICsgNCwgdGhpcy5ncmlkQ2VudGVyWCwgdG9wIC0gNik7XG5cbiAgICAvLyBBeGlzIGFycm93aGVhZHNcbiAgICBnLmZpbGxTdHlsZSgweDVjZjBmZiwgMC45NSk7XG4gICAgZy5maWxsVHJpYW5nbGUocmlnaHQgKyAxMCwgdGhpcy5ncmlkQ2VudGVyWSwgcmlnaHQgKyAyLCB0aGlzLmdyaWRDZW50ZXJZIC0gNCwgcmlnaHQgKyAyLCB0aGlzLmdyaWRDZW50ZXJZICsgNCk7XG4gICAgZy5maWxsVHJpYW5nbGUodGhpcy5ncmlkQ2VudGVyWCwgdG9wIC0gMTAsIHRoaXMuZ3JpZENlbnRlclggLSA0LCB0b3AgLSAyLCB0aGlzLmdyaWRDZW50ZXJYICsgNCwgdG9wIC0gMik7XG5cbiAgICAvLyBQb3NpdGlvbiBheGlzIGxhYmVsc1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmNlbGxTaXplIDwgMjA7XG4gICAgZm9yIChjb25zdCBsYmwgb2YgdGhpcy5heGlzTGFiZWxzKSB7XG4gICAgICBjb25zdCBraW5kID0gbGJsLmdldERhdGEoJ2tpbmQnKTtcbiAgICAgIGlmIChraW5kID09PSAneCcpIHtcbiAgICAgICAgY29uc3QgdiA9IGxibC5nZXREYXRhKCd2YWwnKSBhcyBudW1iZXI7XG4gICAgICAgIGNvbnN0IHNob3cgPSAhY29tcGFjdCB8fCB2ICUgNCA9PT0gMDtcbiAgICAgICAgbGJsLnNldFZpc2libGUoc2hvdyk7XG4gICAgICAgIGlmIChzaG93KSB7XG4gICAgICAgICAgbGJsLnNldFBvc2l0aW9uKHRoaXMuZ3JpZENlbnRlclggKyB2ICogdGhpcy5jZWxsU2l6ZSwgdGhpcy5ncmlkQ2VudGVyWSArIDYpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICd5Jykge1xuICAgICAgICBjb25zdCB2ID0gbGJsLmdldERhdGEoJ3ZhbCcpIGFzIG51bWJlcjtcbiAgICAgICAgY29uc3Qgc2hvdyA9ICFjb21wYWN0IHx8IHYgJSA0ID09PSAwO1xuICAgICAgICBsYmwuc2V0VmlzaWJsZShzaG93KTtcbiAgICAgICAgaWYgKHNob3cpIHtcbiAgICAgICAgICBsYmwuc2V0UG9zaXRpb24odGhpcy5ncmlkQ2VudGVyWCAtIDYsIHRoaXMuZ3JpZENlbnRlclkgLSB2ICogdGhpcy5jZWxsU2l6ZSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ29yaWdpbicpIHtcbiAgICAgICAgbGJsLnNldFBvc2l0aW9uKHRoaXMuZ3JpZENlbnRlclggLSA1LCB0aGlzLmdyaWRDZW50ZXJZICsgNSk7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICd4VGl0bGUnKSB7XG4gICAgICAgIGxibC5zZXRQb3NpdGlvbihyaWdodCArIDEyLCB0aGlzLmdyaWRDZW50ZXJZKTtcbiAgICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3lUaXRsZScpIHtcbiAgICAgICAgbGJsLnNldE9yaWdpbigwLCAwLjUpLnNldFBvc2l0aW9uKHRoaXMuZ3JpZENlbnRlclggKyAxMCwgdG9wIC0gMik7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdxdWFkJykge1xuICAgICAgICBjb25zdCBneCA9IGxibC5nZXREYXRhKCdneCcpIGFzIG51bWJlcjtcbiAgICAgICAgY29uc3QgZ3kgPSBsYmwuZ2V0RGF0YSgnZ3knKSBhcyBudW1iZXI7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmdyaWRUb1NjcmVlbihneCwgZ3kpO1xuICAgICAgICBsYmwuc2V0UG9zaXRpb24ocC54LCBwLnkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVwb3NpdGlvbkVudGl0aWVzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGFydFBhZCB8fCAhdGhpcy50YXJnZXRQYWQgfHwgIXRoaXMuZHJvbmVTcHJpdGUpIHJldHVybjtcblxuICAgIGNvbnN0IHBhZERpc3BsYXlQeCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuY2VsbFNpemUgKiAxLjY1LCAyOCwgNTIpO1xuICAgIGNvbnN0IGRyb25lRGlzcGxheVB4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jZWxsU2l6ZSAqIDEuNTUsIDI4LCA0OCk7XG5cbiAgICBjb25zdCBwQSA9IHRoaXMuZ3JpZFRvU2NyZWVuKHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnQueCwgdGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydC55KTtcbiAgICBjb25zdCBwQiA9IHRoaXMuZ3JpZFRvU2NyZWVuKHRoaXMuY3VycmVudE1pc3Npb24udGFyZ2V0LngsIHRoaXMuY3VycmVudE1pc3Npb24udGFyZ2V0LnkpO1xuICAgIGNvbnN0IHBEID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5kcm9uZUdyaWRQb3MueCwgdGhpcy5kcm9uZUdyaWRQb3MueSk7XG5cbiAgICB0aGlzLnN0YXJ0UGFkLnNldFBvc2l0aW9uKHBBLngsIHBBLnkpLnNldERpc3BsYXlTaXplKHBhZERpc3BsYXlQeCwgcGFkRGlzcGxheVB4KTtcbiAgICB0aGlzLnRhcmdldFBhZC5zZXRQb3NpdGlvbihwQi54LCBwQi55KS5zZXREaXNwbGF5U2l6ZShwYWREaXNwbGF5UHgsIHBhZERpc3BsYXlQeCk7XG4gICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRQb3NpdGlvbihwRC54LCBwRC55KS5zZXREaXNwbGF5U2l6ZShkcm9uZURpc3BsYXlQeCwgZHJvbmVEaXNwbGF5UHgpO1xuXG4gICAgY29uc3QgYU9mZnNldCA9IHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnQueSA+PSA4ID8gMjYgOiAtcGFkRGlzcGxheVB4ICogMC41ODtcbiAgICBjb25zdCBiT2Zmc2V0ID0gdGhpcy5jdXJyZW50TWlzc2lvbi50YXJnZXQueSA+PSA4ID8gMjYgOiAtcGFkRGlzcGxheVB4ICogMC41ODtcblxuICAgIHRoaXMucGFkQUxhYmVsXG4gICAgICAuc2V0VGV4dChgQSAoJHt0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0Lnh9LCAke3RoaXMuY3VycmVudE1pc3Npb24uc3RhcnQueX0pYClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCBhT2Zmc2V0ID4gMCA/IDAgOiAxKVxuICAgICAgLnNldFBvc2l0aW9uKHBBLngsIHBBLnkgKyBhT2Zmc2V0KTtcblxuICAgIHRoaXMucGFkQkxhYmVsXG4gICAgICAuc2V0VGV4dChgQiAoJHt0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC54fSwgJHt0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC55fSlgKVxuICAgICAgLnNldE9yaWdpbigwLjUsIGJPZmZzZXQgPiAwID8gMCA6IDEpXG4gICAgICAuc2V0UG9zaXRpb24ocEIueCwgcEIueSArIGJPZmZzZXQpO1xuXG4gICAgdGhpcy52ZWN0b3JCYW5uZXIuc2V0UG9zaXRpb24odGhpcy5ncmlkQ2VudGVyWCwgdGhpcy5ncmlkQ2VudGVyWSAtIHRoaXMuZ3JpZEhhbGZTaXplICsgMjQpO1xuICB9XG5cbiAgcHVibGljIGdldE1heEJhdHRlcnkoKTogbnVtYmVyIHtcbiAgICBjb25zdCB0aWVyID0gTWF0aC5taW4oQkFUVEVSWV9USUVSX1JBTkdFUy5sZW5ndGggLSAxLCB0aGlzLnNhdmVEYXRhPy51cGdyYWRlcz8uYmF0dGVyeVRpZXIgPz8gMCk7XG4gICAgLy8gR3VhcmFudGVlIHRoZSBwbGF5ZXIgYWx3YXlzIGhhcyBlbm91Z2ggbWF4IGJhdHRlcnkgZm9yIHRoZSBjdXJyZW50IG1pc3Npb24gb25jZSB1bmxvY2tlZFxuICAgIGNvbnN0IHRydWVEaXN0ID0gY29tcHV0ZURpc3RhbmNlKHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnQsIHRoaXMuY3VycmVudE1pc3Npb24udGFyZ2V0KTtcbiAgICByZXR1cm4gTWF0aC5tYXgoQkFUVEVSWV9USUVSX1JBTkdFU1t0aWVyXSwgTWF0aC5jZWlsKHRydWVEaXN0ICsgMSkpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuZXhhY3RWZWN0b3JzUnVuID0gMDtcbiAgICB0aGlzLmxvYWRNaXNzaW9uKDAsIHRydWUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZE1pc3Npb24oaW5kZXg6IG51bWJlciwgZW1pdCA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLm1pc3Npb25JbmRleCA9IGluZGV4O1xuICAgIGlmIChpbmRleCA8IE1JU1NJT05TLmxlbmd0aCkge1xuICAgICAgdGhpcy5jdXJyZW50TWlzc2lvbiA9IE1JU1NJT05TW2luZGV4XTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jdXJyZW50TWlzc2lvbiA9IGdlbmVyYXRlRW5kbGVzc01pc3Npb24oaW5kZXgsIHRoaXMuZ2V0TWF4QmF0dGVyeSgpKTtcbiAgICB9XG5cbiAgICB0aGlzLnBoYXNlID0gJ3BsYW5uaW5nJztcbiAgICB0aGlzLmF0dGVtcHRzT25NaXNzaW9uID0gMDtcbiAgICB0aGlzLmhpbnRVc2VkT25NaXNzaW9uID0gZmFsc2U7XG4gICAgdGhpcy5sZWdzUGxhY2VkID0gZmFsc2U7XG4gICAgdGhpcy5jb3JuZXJDaG9pY2UgPSAwO1xuICAgIHRoaXMubGFzdFNob3J0Q2hhcmdlID0gbnVsbDtcbiAgICB0aGlzLmFsbG9jYXRlZENoYXJnZSA9IDA7XG4gICAgdGhpcy5mbGlnaHRQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy50YXJnZXRQcm9ncmVzcyA9IDE7XG4gICAgdGhpcy50cmFpbERvdHMgPSBbXTtcbiAgICB0aGlzLnJpcHBsZXMgPSBbXTtcbiAgICB0aGlzLnBlbmRpbmdSZXN1bHQgPSBudWxsO1xuICAgIHRoaXMuZHJvbmVHcmlkUG9zID0geyAuLi50aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0IH07XG5cbiAgICBpZiAodGhpcy5kcm9uZVNwcml0ZSkge1xuICAgICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRSb3RhdGlvbigwKTtcbiAgICB9XG4gICAgaWYgKHRoaXMudGFyZ2V0UGFkKSB7XG4gICAgICB0aGlzLnRhcmdldFBhZC5jbGVhclRpbnQoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMudmVjdG9yQmFubmVyKSB7XG4gICAgICB0aGlzLnZlY3RvckJhbm5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gICAgaWYgKHRoaXMubGVnRHhMYWJlbCkgdGhpcy5sZWdEeExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIGlmICh0aGlzLmxlZ0R5TGFiZWwpIHRoaXMubGVnRHlMYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMucmVwb3NpdGlvbkVudGl0aWVzKCk7XG4gICAgaWYgKGVtaXQpIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgbWFya0hpbnRVc2VkKCk6IHZvaWQge1xuICAgIHRoaXMuaGludFVzZWRPbk1pc3Npb24gPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNuYXBMZWdzKGNvcm5lcj86IDAgfCAxKTogdm9pZCB7XG4gICAgaWYgKGNvcm5lciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLmNvcm5lckNob2ljZSA9IGNvcm5lcjtcbiAgICB9IGVsc2UgaWYgKHRoaXMubGVnc1BsYWNlZCkge1xuICAgICAgdGhpcy5jb3JuZXJDaG9pY2UgPSB0aGlzLmNvcm5lckNob2ljZSA9PT0gMCA/IDEgOiAwO1xuICAgIH1cbiAgICB0aGlzLnNuYXBMZWdzSW50ZXJuYWwodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHNuYXBMZWdzSW50ZXJuYWwocGxheVNvdW5kOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgZHggPSBNYXRoLmFicyh0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC54IC0gdGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydC54KTtcbiAgICBjb25zdCBkeSA9IE1hdGguYWJzKHRoaXMuY3VycmVudE1pc3Npb24udGFyZ2V0LnkgLSB0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0LnkpO1xuICAgIGNvbnN0IHdhc1BsYWNlZCA9IHRoaXMubGVnc1BsYWNlZDtcbiAgICB0aGlzLmxlZ3NQbGFjZWQgPSB0cnVlO1xuICAgIGlmIChwbGF5U291bmQpIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlMZWdTbmFwKCk7XG4gICAgfVxuICAgIGlmICghd2FzUGxhY2VkKSB7XG4gICAgICBjb25zdCBjb3JuZXIgPSB0aGlzLmdldENvcm5lclBvaW50cygpW3RoaXMuY29ybmVyQ2hvaWNlXTtcbiAgICAgIGNvbnN0IHNjID0gdGhpcy5ncmlkVG9TY3JlZW4oY29ybmVyLngsIGNvcm5lci55KTtcbiAgICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgICAgeDogc2MueCxcbiAgICAgICAgeTogc2MueSxcbiAgICAgICAgcmFkaXVzOiA2LFxuICAgICAgICBtYXhSYWRpdXM6IHRoaXMuY2VsbFNpemUgKiAyLjQsXG4gICAgICAgIGFscGhhOiAwLjksXG4gICAgICAgIGNvbG9yOiAweDM4ZThmZixcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLmJ1cy5lbWl0KCdsZWdzU25hcHBlZCcsIGR4LCBkeSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hEcm9uZShjaGFyZ2VLbTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncGxhbm5pbmcnICYmIHRoaXMucGhhc2UgIT09ICdob3ZlcmluZycpIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCBtYXhCYXQgPSB0aGlzLmdldE1heEJhdHRlcnkoKTtcbiAgICBjb25zdCBjbGFtcGVkQ2hhcmdlID0gTWF0aC5tYXgoMC41LCBNYXRoLm1pbihtYXhCYXQsIHJvdW5kMShjaGFyZ2VLbSkpKTtcbiAgICB0aGlzLmFsbG9jYXRlZENoYXJnZSA9IGNsYW1wZWRDaGFyZ2U7XG4gICAgdGhpcy5hdHRlbXB0c09uTWlzc2lvbiArPSAxO1xuXG4gICAgLy8gRW5zdXJlIGxlZ3MgYXJlIHNob3duIGR1cmluZyBmbGlnaHQgZm9yIGNsZWFyIHZpc3VhbCB2ZXJpZmljYXRpb25cbiAgICBpZiAoIXRoaXMubGVnc1BsYWNlZCkge1xuICAgICAgdGhpcy5sZWdzUGxhY2VkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCB0cnVlRGlzdCA9IGNvbXB1dGVEaXN0YW5jZSh0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0LCB0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldCk7XG4gICAgY29uc3Qgcm91bmRlZFRydWUgPSByb3VuZDEodHJ1ZURpc3QpO1xuXG4gICAgLy8gRm9yZ2l2aW5nIHRvbGVyYW5jZSBmb3IgMS1kZWNpbWFsIHJvdW5kaW5nOiB3aXRoaW4gMC4wOCBvZiB0cnVlRGlzdCBvciBleGFjdCBtYXRjaCB0byByb3VuZGVkIDEtZGVjaW1hbFxuICAgIGNvbnN0IHJlYWNoZWQgPSBjbGFtcGVkQ2hhcmdlID49IHRydWVEaXN0IC0gMC4wOCB8fCBjbGFtcGVkQ2hhcmdlID49IHJvdW5kZWRUcnVlO1xuICAgIGNvbnN0IGV4YWN0ID0gTWF0aC5hYnMoY2xhbXBlZENoYXJnZSAtIHRydWVEaXN0KSA8PSAwLjE0IHx8IE1hdGguYWJzKGNsYW1wZWRDaGFyZ2UgLSByb3VuZGVkVHJ1ZSkgPD0gMC4xO1xuICAgIGNvbnN0IG92ZXJjaGFyZ2VkID0gcmVhY2hlZCAmJiAhZXhhY3Q7XG4gICAgY29uc3Qgc2hvcnRmYWxsID0gcmVhY2hlZCA/IDAgOiBNYXRoLm1heCgwLjEsIHJvdW5kMSh0cnVlRGlzdCAtIGNsYW1wZWRDaGFyZ2UpKTtcblxuICAgIGNvbnN0IGZpcnN0VHJ5ID0gdGhpcy5hdHRlbXB0c09uTWlzc2lvbiA9PT0gMSAmJiAhdGhpcy5oaW50VXNlZE9uTWlzc2lvbjtcbiAgICBsZXQgcG9pbnRzRWFybmVkID0gMDtcbiAgICBsZXQgdXBncmFkZVVubG9ja2VkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAgIGlmIChyZWFjaGVkKSB7XG4gICAgICBwb2ludHNFYXJuZWQgPSBleGFjdCA/IDI1MCA6IDE2MDtcbiAgICAgIGlmIChmaXJzdFRyeSkgcG9pbnRzRWFybmVkICs9IDEwMDtcbiAgICAgIHBvaW50c0Vhcm5lZCArPSB0aGlzLnN0cmVhayAqIDM1O1xuICAgIH1cblxuICAgIHRoaXMucGVuZGluZ1Jlc3VsdCA9IHtcbiAgICAgIHN1Y2Nlc3M6IHJlYWNoZWQsXG4gICAgICBleGFjdCxcbiAgICAgIGZpcnN0VHJ5LFxuICAgICAgb3ZlcmNoYXJnZWQsXG4gICAgICBhbGxvY2F0ZWRDaGFyZ2U6IGNsYW1wZWRDaGFyZ2UsXG4gICAgICB0cnVlRGlzdGFuY2U6IHRydWVEaXN0LFxuICAgICAgc2hvcnRmYWxsLFxuICAgICAgcG9pbnRzRWFybmVkLFxuICAgICAgdXBncmFkZVVubG9ja2VkLFxuICAgIH07XG5cbiAgICB0aGlzLnRhcmdldFByb2dyZXNzID0gcmVhY2hlZCA/IDEgOiBQaGFzZXIuTWF0aC5DbGFtcChjbGFtcGVkQ2hhcmdlIC8gdHJ1ZURpc3QsIDAuMDgsIDAuOTYpO1xuICAgIHRoaXMuZmxpZ2h0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuZmxpZ2h0RWxhcHNlZCA9IDA7XG4gICAgY29uc3Qgc3BlZWRNdWx0ID0gMSArICh0aGlzLnNhdmVEYXRhPy51cGdyYWRlcz8ucm90b3JUaWVyID8/IDApICogMC4yMjtcbiAgICB0aGlzLmZsaWdodER1cmF0aW9uID0gUGhhc2VyLk1hdGguQ2xhbXAoKDAuODUgKyB0cnVlRGlzdCAqIDAuMDU1KSAvIHNwZWVkTXVsdCwgMC43NSwgMS44NSk7XG4gICAgdGhpcy5zY2FuRWxhcHNlZCA9IDA7XG4gICAgdGhpcy5kcm9uZUdyaWRQb3MgPSB7IC4uLnRoaXMuY3VycmVudE1pc3Npb24uc3RhcnQgfTtcbiAgICB0aGlzLnRyYWlsRG90cyA9IFtdO1xuICAgIHRoaXMucGhhc2UgPSAnc2Nhbm5pbmcnO1xuXG4gICAgaWYgKHRoaXMudmVjdG9yQmFubmVyKSB0aGlzLnZlY3RvckJhbm5lci5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIE9yaWVudCBkcm9uZSBhbG9uZyB0aGUgZGlhZ29uYWwgdmVjdG9yIEEgLT4gQlxuICAgIGNvbnN0IHBBID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydC54LCB0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0LnkpO1xuICAgIGNvbnN0IHBCID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5jdXJyZW50TWlzc2lvbi50YXJnZXQueCwgdGhpcy5jdXJyZW50TWlzc2lvbi50YXJnZXQueSk7XG4gICAgY29uc3QgYW5nbGVSYWQgPSBNYXRoLmF0YW4yKHBCLnkgLSBwQS55LCBwQi54IC0gcEEueCkgKyBNYXRoLlBJIC8gMjtcbiAgICB0aGlzLmRyb25lU3ByaXRlLnNldFJvdGF0aW9uKGFuZ2xlUmFkKTtcblxuICAgIHRoaXMuYXVkaW8/LnBsYXlMYXVuY2goKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0VG9QbGFubmluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2hvdmVyaW5nJykge1xuICAgICAgdGhpcy5waGFzZSA9ICdwbGFubmluZyc7XG4gICAgICB0aGlzLmRyb25lR3JpZFBvcyA9IHsgLi4udGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydCB9O1xuICAgICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRSb3RhdGlvbigwKTtcbiAgICAgIHRoaXMudHJhaWxEb3RzID0gW107XG4gICAgICB0aGlzLnZlY3RvckJhbm5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMucmVwb3NpdGlvbkVudGl0aWVzKCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlTWlzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5Q2xpY2soKTtcbiAgICBpZiAodGhpcy5taXNzaW9uSW5kZXggPT09IE1JU1NJT05TLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5idXMuZW1pdCgnY2FtcGFpZ25Db21wbGV0ZScsIHRoaXMuc2NvcmUsIHRoaXMuZXhhY3RWZWN0b3JzUnVuKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMubG9hZE1pc3Npb24odGhpcy5taXNzaW9uSW5kZXggKyAxLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEVuZGxlc3NNb2RlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkTWlzc2lvbihNSVNTSU9OUy5sZW5ndGgsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGF1c2VkID0gcGF1c2VkO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNQYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHVsc2VDbG9jayArPSBkdDtcbiAgICB0aGlzLnN3ZWVwQW5nbGUgPSAodGhpcy5zd2VlcEFuZ2xlICsgZHQgKiAwLjY1KSAlIChNYXRoLlBJICogMik7XG5cbiAgICAvLyBVcGRhdGUgcmlwcGxlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpcHBsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpcHBsZXNbaV07XG4gICAgICByLnJhZGl1cyArPSBkdCAqIE1hdGgubWF4KDk1LCB0aGlzLmNlbGxTaXplICogNS4yKTtcbiAgICAgIHIuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gci5yYWRpdXMgLyByLm1heFJhZGl1cyk7XG4gICAgICBpZiAoci5yYWRpdXMgPj0gci5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdHJhaWwgZG90c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnRyYWlsRG90cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy50cmFpbERvdHNbaV0uYWxwaGEgLT0gZHQgKiAwLjU1O1xuICAgICAgaWYgKHRoaXMudHJhaWxEb3RzW2ldLmFscGhhIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmFpbERvdHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc2Nhbm5pbmcnKSB7XG4gICAgICB0aGlzLnNjYW5FbGFwc2VkICs9IGR0O1xuICAgICAgaWYgKHRoaXMuc2NhbkVsYXBzZWQgPj0gdGhpcy5zY2FuRHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICdmbHlpbmcnO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2ZseWluZycpIHtcbiAgICAgIHRoaXMuZmxpZ2h0RWxhcHNlZCArPSBkdDtcbiAgICAgIGNvbnN0IHJhd1QgPSBNYXRoLm1pbigxLCB0aGlzLmZsaWdodEVsYXBzZWQgLyB0aGlzLmZsaWdodER1cmF0aW9uKTtcbiAgICAgIC8vIFNtb290aCBlYXNlLWluLW91dFxuICAgICAgY29uc3QgZWFzZWQgPSByYXdUIDwgMC41ID8gMiAqIHJhd1QgKiByYXdUIDogMSAtIE1hdGgucG93KC0yICogcmF3VCArIDIsIDIpIC8gMjtcbiAgICAgIHRoaXMuZmxpZ2h0UHJvZ3Jlc3MgPSBlYXNlZCAqIHRoaXMudGFyZ2V0UHJvZ3Jlc3M7XG5cbiAgICAgIGNvbnN0IHsgc3RhcnQsIHRhcmdldCB9ID0gdGhpcy5jdXJyZW50TWlzc2lvbjtcbiAgICAgIHRoaXMuZHJvbmVHcmlkUG9zID0ge1xuICAgICAgICB4OiBzdGFydC54ICsgKHRhcmdldC54IC0gc3RhcnQueCkgKiB0aGlzLmZsaWdodFByb2dyZXNzLFxuICAgICAgICB5OiBzdGFydC55ICsgKHRhcmdldC55IC0gc3RhcnQueSkgKiB0aGlzLmZsaWdodFByb2dyZXNzLFxuICAgICAgfTtcblxuICAgICAgdGhpcy50cmFpbEFjY3VtICs9IGR0O1xuICAgICAgaWYgKHRoaXMudHJhaWxBY2N1bSA+PSAwLjAzKSB7XG4gICAgICAgIHRoaXMudHJhaWxBY2N1bSA9IDA7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLmRyb25lR3JpZFBvcy54LCB0aGlzLmRyb25lR3JpZFBvcy55KTtcbiAgICAgICAgdGhpcy50cmFpbERvdHMucHVzaCh7XG4gICAgICAgICAgeDogcC54LFxuICAgICAgICAgIHk6IHAueSxcbiAgICAgICAgICBhbHBoYTogMC45LFxuICAgICAgICAgIGNvbG9yOiB0aGlzLnBlbmRpbmdSZXN1bHQ/LnN1Y2Nlc3MgPyAweDIyZjU5YSA6IDB4ZmZiODRkLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHJhd1QgPj0gMSkge1xuICAgICAgICB0aGlzLnJlc29sdmVGbGlnaHQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlcG9zaXRpb25FbnRpdGllcygpO1xuICAgIHRoaXMuZHJhd0R5bmFtaWNPdmVybGF5KCk7XG4gIH1cblxuICBwcml2YXRlIHJlc29sdmVGbGlnaHQoKTogdm9pZCB7XG4gICAgY29uc3QgcmVzID0gdGhpcy5wZW5kaW5nUmVzdWx0O1xuICAgIGlmICghcmVzKSByZXR1cm47XG5cbiAgICBpZiAocmVzLnN1Y2Nlc3MpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnZG9ja2VkJztcbiAgICAgIHRoaXMubGFzdFNob3J0Q2hhcmdlID0gbnVsbDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcmVzLnBvaW50c0Vhcm5lZDtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG5cbiAgICAgIGlmIChyZXMuZXhhY3QgJiYgcmVzLmZpcnN0VHJ5KSB7XG4gICAgICAgIHRoaXMuZXhhY3RWZWN0b3JzUnVuICs9IDE7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEuZXhhY3RWZWN0b3JzVG90YWwgKz0gMTtcbiAgICAgICAgcmVzLnVwZ3JhZGVVbmxvY2tlZCA9IHRoaXMuY2hlY2tVcGdyYWRlVW5sb2NrKCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICB0aGlzLnNhdmVEYXRhLmhpZ2hlc3RNaXNzaW9uSW5kZXggPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hlc3RNaXNzaW9uSW5kZXgsIHRoaXMubWlzc2lvbkluZGV4ICsgMSk7XG4gICAgICB0aGlzLm9uU2F2ZVJlcXVlc3Q/Lih0aGlzLnNhdmVEYXRhKTtcblxuICAgICAgLy8gR3JlZW4gcHVsc2UgcmlwcGxlIHJhZGFyIHBpbmdzIGZyb20gZGVzdGluYXRpb24gcGFkIVxuICAgICAgY29uc3QgcEIgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC54LCB0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC55KTtcbiAgICAgIGNvbnN0IHJpbmdDb3VudCA9IDMgKyAodGhpcy5zYXZlRGF0YT8udXBncmFkZXM/LnJhZGFyVGllciA/PyAwKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmluZ0NvdW50OyBpKyspIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnB1c2goe1xuICAgICAgICAgIHg6IHBCLngsXG4gICAgICAgICAgeTogcEIueSxcbiAgICAgICAgICByYWRpdXM6IDggKyBpICogMTgsXG4gICAgICAgICAgbWF4UmFkaXVzOiB0aGlzLmdyaWRIYWxmU2l6ZSAqICgwLjkgKyBpICogMC4yKSxcbiAgICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgICAgICBjb2xvcjogMHgyMmY1OWEsXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnRhcmdldFBhZC5zZXRUaW50KDB4NTVmZmI4KTtcbiAgICAgIHRoaXMudmVjdG9yQmFubmVyXG4gICAgICAgIC5zZXRUZXh0KHJlcy5leGFjdCA/ICdET0NLRUQgXHUyMDIyIEVYQUNUIFZFQ1RPUiEnIDogJ0RPQ0tFRCBcdTIwMjIgUEFEIFJFQUNIRUQnKVxuICAgICAgICAuc2V0Q29sb3IoJyMyMmY1OWEnKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgICAgdGhpcy5hdWRpbz8ucGxheURvY2tDaGltZSgpO1xuICAgICAgaWYgKHJlcy51cGdyYWRlVW5sb2NrZWQpIHtcbiAgICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDQ1MCwgKCkgPT4gdGhpcy5hdWRpbz8ucGxheVVwZ3JhZGUoKSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnaG92ZXJpbmcnO1xuICAgICAgdGhpcy5sYXN0U2hvcnRDaGFyZ2UgPSByZXMuYWxsb2NhdGVkQ2hhcmdlO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuXG4gICAgICBjb25zdCBwSG92ZXIgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLmRyb25lR3JpZFBvcy54LCB0aGlzLmRyb25lR3JpZFBvcy55KTtcbiAgICAgIHRoaXMucmlwcGxlcy5wdXNoKHtcbiAgICAgICAgeDogcEhvdmVyLngsXG4gICAgICAgIHk6IHBIb3Zlci55LFxuICAgICAgICByYWRpdXM6IDYsXG4gICAgICAgIG1heFJhZGl1czogdGhpcy5jZWxsU2l6ZSAqIDMuNSxcbiAgICAgICAgYWxwaGE6IDAuOSxcbiAgICAgICAgY29sb3I6IDB4ZmZiODRkLFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMudmVjdG9yQmFubmVyXG4gICAgICAgIC5zZXRUZXh0KGBTQUZFIEhPVkVSIFx1MjAyMiBTSE9SVCBCWSAke3Jlcy5zaG9ydGZhbGwudG9GaXhlZCgxKX0ga21gKVxuICAgICAgICAuc2V0Q29sb3IoJyNmZmI4NGQnKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgICAgdGhpcy5hdWRpbz8ucGxheUhvdmVyV2FybigpO1xuICAgIH1cblxuICAgIHRoaXMuYnVzLmVtaXQoJ2ZsaWdodENvbXBsZXRlZCcsIHJlcywgdGhpcy5jdXJyZW50TWlzc2lvbik7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tVcGdyYWRlVW5sb2NrKCk6IHN0cmluZyB8IG51bGwge1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5zYXZlRGF0YS5leGFjdFZlY3RvcnNUb3RhbDtcbiAgICBjb25zdCB1ID0gdGhpcy5zYXZlRGF0YS51cGdyYWRlcztcbiAgICBpZiAodG90YWwgPj0gMSAmJiB1LmJhdHRlcnlUaWVyIDwgMSkge1xuICAgICAgdS5iYXR0ZXJ5VGllciA9IDE7XG4gICAgICByZXR1cm4gJ0JhdHRlcnkgUGFjayBNayBJSSAoMTgga20pJztcbiAgICB9XG4gICAgaWYgKHRvdGFsID49IDIgJiYgdS5yb3RvclRpZXIgPCAxKSB7XG4gICAgICB1LnJvdG9yVGllciA9IDE7XG4gICAgICByZXR1cm4gJ1R1cmJvIFJvdG9ycyBNayBJSSAoKzIyJSBTcGVlZCknO1xuICAgIH1cbiAgICBpZiAodG90YWwgPj0gNCAmJiB1LmJhdHRlcnlUaWVyIDwgMikge1xuICAgICAgdS5iYXR0ZXJ5VGllciA9IDI7XG4gICAgICByZXR1cm4gJ0JhdHRlcnkgUGFjayBNayBJSUkgKDIzIGttKSc7XG4gICAgfVxuICAgIGlmICh0b3RhbCA+PSA2ICYmIHUucmFkYXJUaWVyIDwgMSkge1xuICAgICAgdS5yYWRhclRpZXIgPSAxO1xuICAgICAgcmV0dXJuICdQcmVjaXNpb24gUmFkYXIgUHVsc2UgTWsgSUknO1xuICAgIH1cbiAgICBpZiAodG90YWwgPj0gOCAmJiB1LmJhdHRlcnlUaWVyIDwgMykge1xuICAgICAgdS5iYXR0ZXJ5VGllciA9IDM7XG4gICAgICByZXR1cm4gJ1F1YW50dW0gQ2VsbCBQYWNrIE1rIElWICgyOCBrbSknO1xuICAgIH1cbiAgICBpZiAodG90YWwgPj0gMTAgJiYgdS5yb3RvclRpZXIgPCAyKSB7XG4gICAgICB1LnJvdG9yVGllciA9IDI7XG4gICAgICByZXR1cm4gJ0h5cGVyLUNhcmJvbiBSb3RvcnMgTWsgSUlJJztcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEeW5hbWljT3ZlcmxheSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZHluYW1pY0dmeCkgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLmR5bmFtaWNHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcEEgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0LngsIHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnQueSk7XG4gICAgY29uc3QgcEIgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC54LCB0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC55KTtcbiAgICBjb25zdCBjb3JuZXJzID0gdGhpcy5nZXRDb3JuZXJQb2ludHMoKTtcbiAgICBjb25zdCBjb3JuZXIgPSBjb3JuZXJzW3RoaXMuY29ybmVyQ2hvaWNlXTtcbiAgICBjb25zdCBwQyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGNvcm5lci54LCBjb3JuZXIueSk7XG5cbiAgICAvLyAxLiBTdWJ0bGUgcm90YXRpbmcgcmFkYXIgc3dlZXAgd2VkZ2UgYXJvdW5kIG9yaWdpblxuICAgIGNvbnN0IHN3ZWVwUiA9IHRoaXMuZ3JpZEhhbGZTaXplICogMC45ODtcbiAgICBnLmZpbGxTdHlsZSgweDIyZDNlZSwgMC4wNDUpO1xuICAgIGcuc2xpY2UodGhpcy5ncmlkQ2VudGVyWCwgdGhpcy5ncmlkQ2VudGVyWSwgc3dlZXBSLCB0aGlzLnN3ZWVwQW5nbGUgLSAwLjMyLCB0aGlzLnN3ZWVwQW5nbGUsIGZhbHNlKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5saW5lU3R5bGUoMS4yLCAweDM4ZThmZiwgMC4xNik7XG4gICAgZy5saW5lQmV0d2VlbihcbiAgICAgIHRoaXMuZ3JpZENlbnRlclgsXG4gICAgICB0aGlzLmdyaWRDZW50ZXJZLFxuICAgICAgdGhpcy5ncmlkQ2VudGVyWCArIE1hdGguY29zKHRoaXMuc3dlZXBBbmdsZSkgKiBzd2VlcFIsXG4gICAgICB0aGlzLmdyaWRDZW50ZXJZICsgTWF0aC5zaW4odGhpcy5zd2VlcEFuZ2xlKSAqIHN3ZWVwUixcbiAgICApO1xuXG4gICAgLy8gMi4gRmFpbnQgb3V0ZXIgTWF4IEJhdHRlcnkgQ2FwYWNpdHkgUmluZyBhcm91bmQgU3RhcnQgUGFkIEFcbiAgICBjb25zdCBtYXhCYXRQeCA9IHRoaXMuZ2V0TWF4QmF0dGVyeSgpICogdGhpcy5jZWxsU2l6ZTtcbiAgICB0aGlzLmRyYXdEYXNoZWRDaXJjbGUoZywgcEEueCwgcEEueSwgbWF4QmF0UHgsIDB4MzhiZGY4LCAwLjIyLCAxLjIsIDQ4KTtcblxuICAgIC8vIDMuIEFsbG9jYXRlZCBCYXR0ZXJ5IFJhbmdlIFJpbmcgKGR1cmluZyBzY2FuLCBmbGlnaHQsIGRvY2ssIG9yIGxpbmdlcmluZyBmcm9tIHNob3J0IGhvdmVyKVxuICAgIGxldCBhY3RpdmVSaW5nS20gPSAwO1xuICAgIGxldCByaW5nQ29sb3IgPSAweDM4ZThmZjtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NjYW5uaW5nJykge1xuICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuc2NhbkVsYXBzZWQgLyB0aGlzLnNjYW5EdXJhdGlvbiwgMCwgMSk7XG4gICAgICBhY3RpdmVSaW5nS20gPSB0aGlzLmFsbG9jYXRlZENoYXJnZSAqICgxIC0gTWF0aC5wb3coMSAtIHQsIDMpKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdmbHlpbmcnKSB7XG4gICAgICBhY3RpdmVSaW5nS20gPSB0aGlzLmFsbG9jYXRlZENoYXJnZTtcbiAgICAgIHJpbmdDb2xvciA9IDB4MzhlOGZmO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2RvY2tlZCcpIHtcbiAgICAgIGFjdGl2ZVJpbmdLbSA9IHRoaXMuYWxsb2NhdGVkQ2hhcmdlO1xuICAgICAgcmluZ0NvbG9yID0gMHgyMmY1OWE7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnaG92ZXJpbmcnIHx8IHRoaXMubGFzdFNob3J0Q2hhcmdlICE9PSBudWxsKSB7XG4gICAgICBhY3RpdmVSaW5nS20gPSB0aGlzLmxhc3RTaG9ydENoYXJnZSA/PyB0aGlzLmFsbG9jYXRlZENoYXJnZTtcbiAgICAgIHJpbmdDb2xvciA9IDB4ZmZiODRkO1xuICAgIH1cblxuICAgIGlmIChhY3RpdmVSaW5nS20gPiAwKSB7XG4gICAgICBjb25zdCByUHggPSBhY3RpdmVSaW5nS20gKiB0aGlzLmNlbGxTaXplO1xuICAgICAgZy5maWxsU3R5bGUocmluZ0NvbG9yLCAwLjA2KTtcbiAgICAgIGcuZmlsbENpcmNsZShwQS54LCBwQS55LCByUHgpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgcmluZ0NvbG9yLCAwLjc4KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHBBLngsIHBBLnksIHJQeCk7XG4gICAgfVxuXG4gICAgLy8gNC4gSW50ZXJhY3RpdmUgY29ybmVyIHZlcnRleCBoaW50cyAod2hlbiBwbGFubmluZyBhbmQgbGVncyBub3QgcGxhY2VkKVxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycgJiYgIXRoaXMubGVnc1BsYWNlZCAmJiB0aGlzLnBoYXNlID09PSAncGxhbm5pbmcnKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogNC41KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHNjID0gdGhpcy5ncmlkVG9TY3JlZW4oY29ybmVyc1tpXS54LCBjb3JuZXJzW2ldLnkpO1xuICAgICAgICBjb25zdCBpc0hvdmVyID0gdGhpcy5ob3ZlcmVkQ29ybmVyID09PSBpO1xuICAgICAgICBnLmxpbmVTdHlsZSgyLCBpc0hvdmVyID8gMHgyMmY1OWEgOiAweDM4ZThmZiwgaXNIb3ZlciA/IDAuOTUgOiAwLjQ1ICsgcHVsc2UgKiAwLjM1KTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUoc2MueCwgc2MueSwgaXNIb3ZlciA/IDE0IDogOSArIHB1bHNlICogMyk7XG4gICAgICAgIGcuZmlsbFN0eWxlKGlzSG92ZXIgPyAweDIyZjU5YSA6IDB4MzhlOGZmLCBpc0hvdmVyID8gMC40NSA6IDAuMjIpO1xuICAgICAgICBnLmZpbGxDaXJjbGUoc2MueCwgc2MueSwgaXNIb3ZlciA/IDcgOiA0LjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIERhc2hlZCByaWdodC10cmlhbmdsZSBoZWxwZXIgbGVncyAoZHggaW4gY3lhbiwgZHkgaW4gYW1iZXIpICsgcmlnaHQgYW5nbGUgc3F1YXJlXG4gICAgaWYgKHRoaXMubGVnc1BsYWNlZCkge1xuICAgICAgY29uc3QgZHggPSBNYXRoLmFicyh0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC54IC0gdGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydC54KTtcbiAgICAgIGNvbnN0IGR5ID0gTWF0aC5hYnModGhpcy5jdXJyZW50TWlzc2lvbi50YXJnZXQueSAtIHRoaXMuY3VycmVudE1pc3Npb24uc3RhcnQueSk7XG5cbiAgICAgIGNvbnN0IGhTdGFydCA9IHRoaXMuY29ybmVyQ2hvaWNlID09PSAwID8gcEEgOiBwQjtcbiAgICAgIGNvbnN0IHZTdGFydCA9IHRoaXMuY29ybmVyQ2hvaWNlID09PSAwID8gcEIgOiBwQTtcblxuICAgICAgLy8gSG9yaXpvbnRhbCBsZWcgKGR4KVxuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBoU3RhcnQueCwgaFN0YXJ0LnksIHBDLngsIHBDLnksIDB4MzhlOGZmLCAwLjkyLCAyLjUsIDksIDYpO1xuICAgICAgLy8gVmVydGljYWwgbGVnIChkeSlcbiAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgdlN0YXJ0LngsIHZTdGFydC55LCBwQy54LCBwQy55LCAweGZmYjg0ZCwgMC45MiwgMi41LCA5LCA2KTtcblxuICAgICAgLy8gUmlnaHQtYW5nbGUgc3F1YXJlIG1hcmtlciBhdCBwQ1xuICAgICAgY29uc3Qgc3EgPSBNYXRoLm1pbigxNCwgdGhpcy5jZWxsU2l6ZSAqIDAuNTUpO1xuICAgICAgY29uc3QgZGlyWCA9IE1hdGguc2lnbihoU3RhcnQueCAtIHBDLngpIHx8IDE7XG4gICAgICBjb25zdCBkaXJZID0gTWF0aC5zaWduKHZTdGFydC55IC0gcEMueSkgfHwgMTtcbiAgICAgIGcubGluZVN0eWxlKDIsIDB4ZThmYWZmLCAwLjg1KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhwQy54ICsgZGlyWCAqIHNxLCBwQy55KTtcbiAgICAgIGcubGluZVRvKHBDLnggKyBkaXJYICogc3EsIHBDLnkgKyBkaXJZICogc3EpO1xuICAgICAgZy5saW5lVG8ocEMueCwgcEMueSArIGRpclkgKiBzcSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQ29ybmVyIGRvdFxuICAgICAgZy5maWxsU3R5bGUoMHhlOGZhZmYsIDAuOTUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHBDLngsIHBDLnksIDQpO1xuXG4gICAgICAvLyBMZWcgbWVhc3VyZW1lbnQgYmFkZ2VzXG4gICAgICBjb25zdCBtaWRIWCA9IChoU3RhcnQueCArIHBDLngpICogMC41O1xuICAgICAgY29uc3QgbWlkSFkgPSBwQy55ICsgKGRpclkgPiAwID8gLTE2IDogMTYpO1xuICAgICAgdGhpcy5sZWdEeExhYmVsLnNldFRleHQoYGR4ID0gJHtkeH1gKS5zZXRQb3NpdGlvbihtaWRIWCwgbWlkSFkpLnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICAgIGNvbnN0IG1pZFZYID0gcEMueCArIChkaXJYID4gMCA/IC0zNiA6IDM2KTtcbiAgICAgIGNvbnN0IG1pZFZZID0gKHZTdGFydC55ICsgcEMueSkgKiAwLjU7XG4gICAgICB0aGlzLmxlZ0R5TGFiZWwuc2V0VGV4dChgZHkgPSAke2R5fWApLnNldFBvc2l0aW9uKG1pZFZYLCBtaWRWWSkuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgICAgLy8gRmFpbnQgcHJldmlldyBvZiBkaXJlY3QgZGlhZ29uYWwgaHlwb3RlbnVzZVxuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBwQS54LCBwQS55LCBwQi54LCBwQi55LCAweDIyZjU5YSwgMC4zOCwgMS44LCA2LCA4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sZWdEeExhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5sZWdEeUxhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIDYuIEFjdGl2ZSBmbGlnaHQgdmVjdG9yIHRyYWlsICYgc2hvcnRmYWxsIGluZGljYXRvclxuICAgIGNvbnN0IHBEID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5kcm9uZUdyaWRQb3MueCwgdGhpcy5kcm9uZUdyaWRQb3MueSk7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdmbHlpbmcnIHx8IHRoaXMucGhhc2UgPT09ICdkb2NrZWQnIHx8IHRoaXMucGhhc2UgPT09ICdob3ZlcmluZycpIHtcbiAgICAgIGcubGluZVN0eWxlKDMsIHRoaXMucGhhc2UgPT09ICdob3ZlcmluZycgPyAweGZmYjg0ZCA6IDB4MjJmNTlhLCAwLjg4KTtcbiAgICAgIGcubGluZUJldHdlZW4ocEEueCwgcEEueSwgcEQueCwgcEQueSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaG92ZXJpbmcnKSB7XG4gICAgICAvLyBTaG93IHJlbWFpbmluZyBnYXAgdG8gcGFkIEJcbiAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgcEQueCwgcEQueSwgcEIueCwgcEIueSwgMHhmZjVmNmQsIDAuODUsIDIuMiwgNiwgNSk7XG4gICAgICAvLyBTYWZlIGhvdmVyIHB1bHNpbmcgYW1iZXIgcmluZ1xuICAgICAgY29uc3QgaFB1bHNlID0gMTQgKyA2ICogTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogNS41KTtcbiAgICAgIGcubGluZVN0eWxlKDIuMiwgMHhmZmI4NGQsIDAuOSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShwRC54LCBwRC55LCBoUHVsc2UpO1xuICAgIH1cblxuICAgIC8vIDcuIFRyYWlsIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgZG90IG9mIHRoaXMudHJhaWxEb3RzKSB7XG4gICAgICBnLmZpbGxTdHlsZShkb3QuY29sb3IsIGRvdC5hbHBoYSAqIDAuNyk7XG4gICAgICBnLmZpbGxDaXJjbGUoZG90LngsIGRvdC55LCAzLjIpO1xuICAgIH1cblxuICAgIC8vIDguIEV4cGFuZGluZyByYWRhciByaXBwbGUgcmluZ3MgKGdyZWVuIGRvY2tpbmcgcGluZyAvIGhvdmVyIGFsZXJ0IC8gbGVnIHNuYXApXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmlwcGxlcykge1xuICAgICAgZy5saW5lU3R5bGUoMywgci5jb2xvciwgci5hbHBoYSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yYWRpdXMpO1xuICAgICAgZy5saW5lU3R5bGUoMSwgMHhmZmZmZmYsIHIuYWxwaGEgKiAwLjQ1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHIueCwgci55LCBNYXRoLm1heCgyLCByLnJhZGl1cyAtIDMpKTtcbiAgICB9XG5cbiAgICAvLyA5LiBQdWxzaW5nIGJlYWNvbiBoYWxvcyBvbiBBIGFuZCBCXG4gICAgY29uc3QgYlB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogMy40KTtcbiAgICBnLmxpbmVTdHlsZSgxLjYsIDB4MzhlOGZmLCAwLjM1ICsgYlB1bHNlICogMC4zNSk7XG4gICAgZy5zdHJva2VDaXJjbGUocEEueCwgcEEueSwgdGhpcy5jZWxsU2l6ZSAqICgwLjk1ICsgYlB1bHNlICogMC4yNSkpO1xuXG4gICAgY29uc3QgYkNvbG9yID0gdGhpcy5waGFzZSA9PT0gJ2RvY2tlZCcgPyAweDIyZjU5YSA6IDB4ZmZiODRkO1xuICAgIGcubGluZVN0eWxlKDEuOCwgYkNvbG9yLCAwLjQgKyBiUHVsc2UgKiAwLjQpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKHBCLngsIHBCLnksIHRoaXMuY2VsbFNpemUgKiAoMC45NSArIGJQdWxzZSAqIDAuMjgpKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Rhc2hlZExpbmUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgZGFzaExlbjogbnVtYmVyLFxuICAgIGdhcExlbjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4MSwgeTEsIHgyLCB5Mik7XG4gICAgaWYgKGRpc3QgPCAxKSByZXR1cm47XG4gICAgY29uc3QgdXggPSAoeDIgLSB4MSkgLyBkaXN0O1xuICAgIGNvbnN0IHV5ID0gKHkyIC0geTEpIC8gZGlzdDtcbiAgICBnLmxpbmVTdHlsZSh3aWR0aCwgY29sb3IsIGFscGhhKTtcbiAgICBsZXQgZCA9IDA7XG4gICAgd2hpbGUgKGQgPCBkaXN0KSB7XG4gICAgICBjb25zdCBlbmQgPSBNYXRoLm1pbihkaXN0LCBkICsgZGFzaExlbik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHgxICsgdXggKiBkLCB5MSArIHV5ICogZCwgeDEgKyB1eCAqIGVuZCwgeTEgKyB1eSAqIGVuZCk7XG4gICAgICBkICs9IGRhc2hMZW4gKyBnYXBMZW47XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGFzaGVkQ2lyY2xlKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgc2VnbWVudHM6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgZy5saW5lU3R5bGUod2lkdGgsIGNvbG9yLCBhbHBoYSk7XG4gICAgY29uc3Qgc3RlcCA9IChNYXRoLlBJICogMikgLyBzZWdtZW50cztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ21lbnRzOyBpICs9IDIpIHtcbiAgICAgIGNvbnN0IGEwID0gaSAqIHN0ZXA7XG4gICAgICBjb25zdCBhMSA9IChpICsgMSkgKiBzdGVwO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcuYXJjKGN4LCBjeSwgcmFkaXVzLCBhMCwgYTEsIGZhbHNlKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZHggPSBNYXRoLmFicyh0aGlzLmN1cnJlbnRNaXNzaW9uLnRhcmdldC54IC0gdGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydC54KTtcbiAgICBjb25zdCBkeSA9IE1hdGguYWJzKHRoaXMuY3VycmVudE1pc3Npb24udGFyZ2V0LnkgLSB0aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0LnkpO1xuICAgIGNvbnN0IHNjcmVlblBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKHRoaXMuZHJvbmVHcmlkUG9zLngsIHRoaXMuZHJvbmVHcmlkUG9zLnkpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuU3RhdGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIG1pc3Npb25JbmRleDogdGhpcy5taXNzaW9uSW5kZXgsXG4gICAgICBtaXNzaW9uQ29kZTogdGhpcy5jdXJyZW50TWlzc2lvbi5jb2RlLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzdGFydDogeyAuLi50aGlzLmN1cnJlbnRNaXNzaW9uLnN0YXJ0IH0sXG4gICAgICB0YXJnZXQ6IHsgLi4udGhpcy5jdXJyZW50TWlzc2lvbi50YXJnZXQgfSxcbiAgICAgIGR4LFxuICAgICAgZHksXG4gICAgICBsZWdzUGxhY2VkOiB0aGlzLmxlZ3NQbGFjZWQsXG4gICAgICB0cnVlRGlzdGFuY2U6IHJvdW5kMShjb21wdXRlRGlzdGFuY2UodGhpcy5jdXJyZW50TWlzc2lvbi5zdGFydCwgdGhpcy5jdXJyZW50TWlzc2lvbi50YXJnZXQpKSxcbiAgICAgIG1heEJhdHRlcnk6IHRoaXMuZ2V0TWF4QmF0dGVyeSgpLFxuICAgICAgZXhhY3RWZWN0b3JzOiB0aGlzLmV4YWN0VmVjdG9yc1J1bixcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHNjcmVlblBvcy54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZChzY3JlZW5Qb3MueSksXG4gICAgICAgIGdyaWRYOiByb3VuZDEodGhpcy5kcm9uZUdyaWRQb3MueCksXG4gICAgICAgIGdyaWRZOiByb3VuZDEodGhpcy5kcm9uZUdyaWRQb3MueSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5lbWl0KFxuICAgICAgJ3N0YXRlQ2hhbmdlZCcsXG4gICAgICB0aGlzLmdldFNuYXBzaG90KCksXG4gICAgICB0aGlzLmN1cnJlbnRNaXNzaW9uLFxuICAgICAgdGhpcy5zYXZlRGF0YT8udXBncmFkZXMgPz8geyBiYXR0ZXJ5VGllcjogMCwgcm90b3JUaWVyOiAwLCByYWRhclRpZXI6IDAgfSxcbiAgICApO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBNaXNzaW9uRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBCQVRURVJZX1RJRVJfUkFOR0VTID0gWzE0LCAxOCwgMjMsIDI4XSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBjb2RlOiAnTUVELTAxJyxcbiAgICB0aXRsZTogJ1N0LiBKdWRlIFJvb2Z0b3AgUnVuJyxcbiAgICBicmllZjogJ0RlbGl2ZXIgcGxhc21hIHVuaXRzIGFjcm9zcyBRdWFkcmFudCBJLicsXG4gICAgc3RhcnQ6IHsgeDogMSwgeTogMSB9LFxuICAgIHRhcmdldDogeyB4OiA0LCB5OiA1IH0sXG4gICAgaXNFeGFjdEludGVnZXI6IHRydWUsXG4gICAgZGlmZmljdWx0eTogJ0NBREVUJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdNRUQtMDInLFxuICAgIHRpdGxlOiAnSGFyYm9yIEJyaWRnZSBDcm9zc2luZycsXG4gICAgYnJpZWY6ICdDaGFydCBhIGRpcmVjdCB2ZWN0b3IgYWNyb3NzIHRoZSBheGVzLicsXG4gICAgc3RhcnQ6IHsgeDogLTMsIHk6IDIgfSxcbiAgICB0YXJnZXQ6IHsgeDogMywgeTogLTYgfSxcbiAgICBpc0V4YWN0SW50ZWdlcjogdHJ1ZSxcbiAgICBkaWZmaWN1bHR5OiAnQ0FERVQnLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgY29kZTogJ01FRC0wMycsXG4gICAgdGl0bGU6ICdNaWR0b3duIEV4cHJlc3MnLFxuICAgIGJyaWVmOiAnQ2xhc3NpYyBsb25nIGhvcml6b250YWwgc3BhbiBcdTIwMTQgbWluZCB0aGUgc2lnbnMuJyxcbiAgICBzdGFydDogeyB4OiAtNiwgeTogLTIgfSxcbiAgICB0YXJnZXQ6IHsgeDogNiwgeTogMyB9LFxuICAgIGlzRXhhY3RJbnRlZ2VyOiB0cnVlLFxuICAgIGRpZmZpY3VsdHk6ICdDQURFVCcsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBjb2RlOiAnTUVELTA0JyxcbiAgICB0aXRsZTogJ1NvdXRoc2lkZSBJbnN1bGluIERyb3AnLFxuICAgIGJyaWVmOiAnRmlyc3Qgbm9uLWludGVnZXIgZGlhZ29uYWwgXHUyMDE0IHJvdW5kIHRvIDEgZGVjaW1hbC4nLFxuICAgIHN0YXJ0OiB7IHg6IC01LCB5OiAzIH0sXG4gICAgdGFyZ2V0OiB7IHg6IC0xLCB5OiAtMSB9LFxuICAgIGlzRXhhY3RJbnRlZ2VyOiBmYWxzZSxcbiAgICBkaWZmaWN1bHR5OiAnRElTUEFUQ0gnLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgY29kZTogJ01FRC0wNScsXG4gICAgdGl0bGU6ICdFYXN0IFRvd2VyIERlZmliJyxcbiAgICBicmllZjogJ1Nob3J0IGRpYWdvbmFsIGhvcCBpbiBRdWFkcmFudCBJVi4nLFxuICAgIHN0YXJ0OiB7IHg6IDIsIHk6IC01IH0sXG4gICAgdGFyZ2V0OiB7IHg6IDgsIHk6IC0yIH0sXG4gICAgaXNFeGFjdEludGVnZXI6IGZhbHNlLFxuICAgIGRpZmZpY3VsdHk6ICdESVNQQVRDSCcsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBjb2RlOiAnTUVELTA2JyxcbiAgICB0aXRsZTogJ1VwdG93biBUcmF1bWEgQWlybGlmdCcsXG4gICAgYnJpZWY6ICdDcm9zcyB0aGUgWS1heGlzIHdpdGggcHJlY2lzaW9uLicsXG4gICAgc3RhcnQ6IHsgeDogLTYsIHk6IDUgfSxcbiAgICB0YXJnZXQ6IHsgeDogMywgeTogMSB9LFxuICAgIGlzRXhhY3RJbnRlZ2VyOiBmYWxzZSxcbiAgICBkaWZmaWN1bHR5OiAnRElTUEFUQ0gnLFxuICB9LFxuICB7XG4gICAgaWQ6IDcsXG4gICAgY29kZTogJ01FRC0wNycsXG4gICAgdGl0bGU6ICdXZXN0Z2F0ZSBBbnRpdmVub20nLFxuICAgIGJyaWVmOiAnRXhhY3QgZGlhZ29uYWwgYWNyb3NzIHRocmVlIHF1YWRyYW50cy4nLFxuICAgIHN0YXJ0OiB7IHg6IC00LCB5OiAtNSB9LFxuICAgIHRhcmdldDogeyB4OiA0LCB5OiAxIH0sXG4gICAgaXNFeGFjdEludGVnZXI6IHRydWUsXG4gICAgZGlmZmljdWx0eTogJ0RJU1BBVENIJyxcbiAgfSxcbiAge1xuICAgIGlkOiA4LFxuICAgIGNvZGU6ICdNRUQtMDgnLFxuICAgIHRpdGxlOiAnQ3Jvc3MtVG93biBPcmdhbiBSZWxheScsXG4gICAgYnJpZWY6ICdMb25nLXJhbmdlIDgtMTUtMTcgdmVjdG9yIFx1MjAxNCBjaGVjayBiYXR0ZXJ5IGNhcC4nLFxuICAgIHN0YXJ0OiB7IHg6IC04LCB5OiAtNCB9LFxuICAgIHRhcmdldDogeyB4OiA3LCB5OiA0IH0sXG4gICAgaXNFeGFjdEludGVnZXI6IHRydWUsXG4gICAgZGlmZmljdWx0eTogJ1ZFVEVSQU4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDksXG4gICAgY29kZTogJ01FRC0wOScsXG4gICAgdGl0bGU6ICdDaXZpYyBDZW50ZXIgVHJpYWdlJyxcbiAgICBicmllZjogJ1N0ZWVwIGRpYWdvbmFsIGFjcm9zcyB0aGUgb3JpZ2luLicsXG4gICAgc3RhcnQ6IHsgeDogLTcsIHk6IDYgfSxcbiAgICB0YXJnZXQ6IHsgeDogMiwgeTogLTUgfSxcbiAgICBpc0V4YWN0SW50ZWdlcjogZmFsc2UsXG4gICAgZGlmZmljdWx0eTogJ1ZFVEVSQU4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEwLFxuICAgIGNvZGU6ICdNRUQtMTAnLFxuICAgIHRpdGxlOiAnU2t5bGluZSBDbGluaWMgU3VwcGx5JyxcbiAgICBicmllZjogJ0V4YWN0IDktMTItMTUgaGlnaC1hbHRpdHVkZSB2ZWN0b3IuJyxcbiAgICBzdGFydDogeyB4OiAtOSwgeTogLTYgfSxcbiAgICB0YXJnZXQ6IHsgeDogMywgeTogMyB9LFxuICAgIGlzRXhhY3RJbnRlZ2VyOiB0cnVlLFxuICAgIGRpZmZpY3VsdHk6ICdWRVRFUkFOJyxcbiAgfSxcbiAge1xuICAgIGlkOiAxMSxcbiAgICBjb2RlOiAnTUVELTExJyxcbiAgICB0aXRsZTogJ1N0b3JtZnJvbnQgRXZhYyBCZWFjb24nLFxuICAgIGJyaWVmOiAnQ2FsY3VsYXRlIGV4YWN0IHJhbmdlIHRvIDAuMSBrbS4nLFxuICAgIHN0YXJ0OiB7IHg6IC04LCB5OiA3IH0sXG4gICAgdGFyZ2V0OiB7IHg6IDUsIHk6IC00IH0sXG4gICAgaXNFeGFjdEludGVnZXI6IGZhbHNlLFxuICAgIGRpZmZpY3VsdHk6ICdWRVRFUkFOJyxcbiAgfSxcbiAge1xuICAgIGlkOiAxMixcbiAgICBjb2RlOiAnTUVELTEyJyxcbiAgICB0aXRsZTogJ01ldHJvLVdpZGUgRW1lcmdlbmN5JyxcbiAgICBicmllZjogJ0Z1bGwtZ3JpZCBkaWFnb25hbCBkaXNwYXRjaCBcdTIwMTQgbWF4aW11bSBwcmVjaXNpb24uJyxcbiAgICBzdGFydDogeyB4OiAtOSwgeTogLTcgfSxcbiAgICB0YXJnZXQ6IHsgeDogOSwgeTogNyB9LFxuICAgIGlzRXhhY3RJbnRlZ2VyOiBmYWxzZSxcbiAgICBkaWZmaWN1bHR5OiAnVkVURVJBTicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZURpc3RhbmNlKGE6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSwgYjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9KTogbnVtYmVyIHtcbiAgY29uc3QgZHggPSBNYXRoLmFicyhiLnggLSBhLngpO1xuICBjb25zdCBkeSA9IE1hdGguYWJzKGIueSAtIGEueSk7XG4gIHJldHVybiBNYXRoLmh5cG90KGR4LCBkeSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByb3VuZDEodmFsOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5yb3VuZCh2YWwgKiAxMCkgLyAxMDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlRW5kbGVzc01pc3Npb24oaW5kZXg6IG51bWJlciwgbWF4UmFuZ2U6IG51bWJlcik6IE1pc3Npb25EZWYge1xuICBjb25zdCBsaW1pdCA9IE1hdGgubWluKDI0LCBNYXRoLm1heCgxMCwgbWF4UmFuZ2UgLSAxLjUpKTtcbiAgbGV0IHgxID0gMDtcbiAgbGV0IHkxID0gMDtcbiAgbGV0IHgyID0gMztcbiAgbGV0IHkyID0gNDtcblxuICBmb3IgKGxldCBhdHRlbXB0ID0gMDsgYXR0ZW1wdCA8IDQwOyBhdHRlbXB0KyspIHtcbiAgICB4MSA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDE5KSAtIDk7XG4gICAgeTEgPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAxNykgLSA4O1xuICAgIHgyID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMTkpIC0gOTtcbiAgICB5MiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDE3KSAtIDg7XG4gICAgY29uc3QgZHggPSBNYXRoLmFicyh4MiAtIHgxKTtcbiAgICBjb25zdCBkeSA9IE1hdGguYWJzKHkyIC0geTEpO1xuICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKGR4ID49IDIgJiYgZHkgPj0gMiAmJiBkID49IDQuNSAmJiBkIDw9IGxpbWl0KSB7XG4gICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBjb25zdCBkID0gTWF0aC5oeXBvdCh4MiAtIHgxLCB5MiAtIHkxKTtcbiAgY29uc3QgaXNJbnQgPSBNYXRoLmFicyhkIC0gTWF0aC5yb3VuZChkKSkgPCAwLjAwMTtcbiAgcmV0dXJuIHtcbiAgICBpZDogaW5kZXggKyAxLFxuICAgIGNvZGU6IGBFTkQtJHtTdHJpbmcoaW5kZXggLSBNSVNTSU9OUy5sZW5ndGggKyAxKS5wYWRTdGFydCgyLCAnMCcpfWAsXG4gICAgdGl0bGU6ICdFbmRsZXNzIE5pZ2h0IERpc3BhdGNoJyxcbiAgICBicmllZjogJ1ByaW9yaXR5IHJvb2Z0b3AgdmVjdG9yIFx1MjAxNCBtYWludGFpbiB5b3VyIHByZWNpc2lvbiBzdHJlYWsuJyxcbiAgICBzdGFydDogeyB4OiB4MSwgeTogeTEgfSxcbiAgICB0YXJnZXQ6IHsgeDogeDIsIHk6IHkyIH0sXG4gICAgaXNFeGFjdEludGVnZXI6IGlzSW50LFxuICAgIGRpZmZpY3VsdHk6ICdFTkRMRVNTJyxcbiAgfTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdyb29mdG9wX3ZlY3Rvcl9kcm9uZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9yYWRhci5tcDMnLFxuICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgbGVnX3NuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X2xlZ19zbmFwLndhdicsXG4gICAgICAgIGxhdW5jaDogJ2Fzc2V0cy9hdWRpby9zZnhfbGF1bmNoLndhdicsXG4gICAgICAgIGRvY2tfY2hpbWU6ICdhc3NldHMvYXVkaW8vc2Z4X2RvY2tfY2hpbWUud2F2JyxcbiAgICAgICAgaG92ZXJfd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfaG92ZXJfd2Fybi53YXYnLFxuICAgICAgICB1cGdyYWRlOiAnYXNzZXRzL2F1ZGlvL3NmeF91cGdyYWRlLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGlzIG9wdGlvbmFsIGluIGhlYWRsZXNzIG9yIHJlc3RyaWN0ZWQgY29udGV4dHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUxlZ1NuYXAoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2xlZ19zbmFwJywgeyB2b2x1bWU6IDAuNzUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHBsYXlMYXVuY2goKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2xhdW5jaCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gIH1cblxuICBwbGF5RG9ja0NoaW1lKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdkb2NrX2NoaW1lJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5SG92ZXJXYXJuKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdob3Zlcl93YXJuJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwbGF5VXBncmFkZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndXBncmFkZScsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3Jvb2Z0b3BfdmVjdG9yX2Ryb25lX3NhdmVfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxuICBoaWdoZXN0TWlzc2lvbkluZGV4OiAwLFxuICBleGFjdFZlY3RvcnNUb3RhbDogMCxcbiAgdXBncmFkZXM6IHtcbiAgICBiYXR0ZXJ5VGllcjogMCxcbiAgICByb3RvclRpZXI6IDAsXG4gICAgcmFkYXJUaWVyOiAwLFxuICB9LFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9ncmVzcygpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbiAgY29uc3QgdSA9IHJhdy51cGdyYWRlcyAmJiB0eXBlb2YgcmF3LnVwZ3JhZGVzID09PSAnb2JqZWN0JyA/IHJhdy51cGdyYWRlcyA6IERFRkFVTFRfU0FWRS51cGdyYWRlcztcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgYmVzdFN0cmVhazogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U3RyZWFrKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuYmVzdFN0cmVhaykpIDogMCxcbiAgICBoaWdoZXN0TWlzc2lvbkluZGV4OiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hlc3RNaXNzaW9uSW5kZXgpXG4gICAgICA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoTnVtYmVyKHJhdy5oaWdoZXN0TWlzc2lvbkluZGV4KSkpXG4gICAgICA6IDAsXG4gICAgZXhhY3RWZWN0b3JzVG90YWw6IE51bWJlci5pc0Zpbml0ZShyYXcuZXhhY3RWZWN0b3JzVG90YWwpXG4gICAgICA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoTnVtYmVyKHJhdy5leGFjdFZlY3RvcnNUb3RhbCkpKVxuICAgICAgOiAwLFxuICAgIHVwZ3JhZGVzOiB7XG4gICAgICBiYXR0ZXJ5VGllcjogTnVtYmVyLmlzRmluaXRlKHUuYmF0dGVyeVRpZXIpID8gTWF0aC5taW4oMywgTWF0aC5tYXgoMCwgTWF0aC5mbG9vcih1LmJhdHRlcnlUaWVyKSkpIDogMCxcbiAgICAgIHJvdG9yVGllcjogTnVtYmVyLmlzRmluaXRlKHUucm90b3JUaWVyKSA/IE1hdGgubWluKDIsIE1hdGgubWF4KDAsIE1hdGguZmxvb3IodS5yb3RvclRpZXIpKSkgOiAwLFxuICAgICAgcmFkYXJUaWVyOiBOdW1iZXIuaXNGaW5pdGUodS5yYWRhclRpZXIpID8gTWF0aC5taW4oMiwgTWF0aC5tYXgoMCwgTWF0aC5mbG9vcih1LnJhZGFyVGllcikpKSA6IDAsXG4gICAgfSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9ncmVzcyhkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIE5vbi1mYXRhbCBpbiBzYW5kYm94ZWQgY29udGV4dHNcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZEF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiBnZXRTbmFwc2hvdCgpLCB7IGludGVydmFsTXM6IDEyMDAwLCBrZXk6IFNBVkVfS0VZIH0pO1xufVxuIiwgImltcG9ydCB0eXBlIHsgUmFkYXJTY2VuZSB9IGZyb20gJy4uL3NjZW5lcy9SYWRhclNjZW5lJztcbmltcG9ydCB0eXBlIHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBEcm9uZVVwZ3JhZGVzLCBGbGlnaHRSZXN1bHQsIEdhbWVTdGF0ZVNuYXBzaG90LCBNaXNzaW9uRGVmIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgTUlTU0lPTlMgfSBmcm9tICcuLi9taXNzaW9ucyc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBzY2VuZTogUmFkYXJTY2VuZTtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbzogR2FtZUF1ZGlvO1xuXG4gIC8vIE92ZXJsYXkgY29udGFpbmVyc1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm9vdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHZpY3RvcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuXG4gIC8vIFRvcCBiYXIgZWxlbWVudHNcbiAgcHJpdmF0ZSByZWFkb25seSBtaXNzaW9uQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1pc3Npb24tY29kZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG1pc3Npb25UaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWlzc2lvbi10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNjb3JlVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0cmVha1ZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmF0dGVyeUNhcFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmF0dGVyeS1jYXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gRmxpZ2h0IGNvbXB1dGVyIHBhbmVsIGVsZW1lbnRzXG4gIHByaXZhdGUgcmVhZG9ubHkgY29vcmRBVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb29yZC1hJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY29vcmRCVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb29yZC1iJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWlzc2lvbkJyaWVmVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWJyaWVmJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ3JpZFByb21wdFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JpZC1wcm9tcHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5TbmFwTGVncyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc25hcC1sZWdzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBpbnB1dER4ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2lucHV0LWR4JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBpbnB1dER5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2lucHV0LWR5JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBsZWdzU3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlZ3Mtc3RhdHVzJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBmb3JtdWxhTGluZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmb3JtdWxhLWxpbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBoaW50T3V0cHV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtb3V0cHV0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgaW5wdXRDaGFyZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5wdXQtY2hhcmdlJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5MYXVuY2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxhdW5jaCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBmZWVkYmFja0JveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1ib3gnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB1cGdyYWRlQmFkZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VwZ3JhZGUtYmFkZ2VzJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgLy8gVGl0bGUgJiBWaWN0b3J5IGNvbnRyb2xzXG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuRW5kbGVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZW5kbGVzcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdmljdG9yeVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB2aWN0b3J5RXhhY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1leGFjdCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgY3VycmVudFNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudE1pc3Npb246IE1pc3Npb25EZWYgPSBNSVNTSU9OU1swXTtcbiAgcHJpdmF0ZSBoaW50TGV2ZWwgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBSYWRhclNjZW5lLCBhdWRpbzogR2FtZUF1ZGlvKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcblxuICAgIHRoaXMuYmluZERvbUV2ZW50cygpO1xuICAgIHRoaXMuYmluZFNjZW5lRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVQb2ludGVyQ29weSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQb2ludGVyQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIHRoaXMuZ3JpZFByb21wdFRleHQudGV4dENvbnRlbnQgPSBpc1RvdWNoXG4gICAgICA/ICdUYXAgYSBwdWxzaW5nIGNvcm5lciBvbiB0aGUgZ3JpZCBvciBlbnRlciB8ZHh8ICYgfGR5fCdcbiAgICAgIDogJ0NsaWNrIGEgcHVsc2luZyBjb3JuZXIgb24gdGhlIGdyaWQgb3IgZW50ZXIgfGR4fCAmIHxkeXwnO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRG9tRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0QWN0aW9uID0gKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9O1xuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0QWN0aW9uKTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTyBPRkYnIDogJ0FVRElPIE9OJztcbiAgICAgIHRoaXMubXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TbmFwTGVncy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2NlbmUuc25hcExlZ3MoKTtcbiAgICB9KTtcblxuICAgIC8vIFN0ZXBwZXIgYnV0dG9ucyBmb3IgZHgsIGR5LCBhbmQgY2hhcmdlXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXN0ZXAtdGFyZ2V0XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIGNvbnN0IHRhcmdldElkID0gYnRuLmRhdGFzZXQuc3RlcFRhcmdldCE7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gcGFyc2VGbG9hdChidG4uZGF0YXNldC5zdGVwRGVsdGEgfHwgJzEnKTtcbiAgICAgICAgY29uc3QgaW5wdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCh0YXJnZXRJZCkgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gICAgICAgIGlmICghaW5wdXQpIHJldHVybjtcbiAgICAgICAgY29uc3QgY3VyciA9IHBhcnNlRmxvYXQoaW5wdXQudmFsdWUpIHx8IDA7XG4gICAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKChjdXJyICsgZGVsdGEpICogMTApIC8gMTApO1xuICAgICAgICBpbnB1dC52YWx1ZSA9IHRhcmdldElkID09PSAnaW5wdXQtY2hhcmdlJyA/IG5leHQudG9GaXhlZCgxKSA6IFN0cmluZyhNYXRoLnJvdW5kKG5leHQpKTtcbiAgICAgICAgaW5wdXQuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoJ2lucHV0JykpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBvbkxlZ0lucHV0ID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmN1cnJlbnRTbmFwKSByZXR1cm47XG4gICAgICBjb25zdCBlbnRlcmVkRHggPSBNYXRoLnJvdW5kKE1hdGguYWJzKHBhcnNlRmxvYXQodGhpcy5pbnB1dER4LnZhbHVlKSB8fCAwKSk7XG4gICAgICBjb25zdCBlbnRlcmVkRHkgPSBNYXRoLnJvdW5kKE1hdGguYWJzKHBhcnNlRmxvYXQodGhpcy5pbnB1dER5LnZhbHVlKSB8fCAwKSk7XG4gICAgICB0aGlzLnVwZGF0ZUZvcm11bGFQcmV2aWV3KGVudGVyZWREeCwgZW50ZXJlZER5KTtcblxuICAgICAgaWYgKGVudGVyZWREeCA9PT0gdGhpcy5jdXJyZW50U25hcC5keCAmJiBlbnRlcmVkRHkgPT09IHRoaXMuY3VycmVudFNuYXAuZHkgJiYgIXRoaXMuY3VycmVudFNuYXAubGVnc1BsYWNlZCkge1xuICAgICAgICB0aGlzLnNjZW5lLnNuYXBMZWdzKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIHRoaXMuaW5wdXREeC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIG9uTGVnSW5wdXQpO1xuICAgIHRoaXMuaW5wdXREeS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIG9uTGVnSW5wdXQpO1xuXG4gICAgdGhpcy5pbnB1dENoYXJnZS5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlTGF1bmNoQ2xpY2soKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3dOZXh0SGludCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5MYXVuY2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZUxhdW5jaENsaWNrKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLmFkdmFuY2VNaXNzaW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkVuZGxlc3MuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnZpY3RvcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5zdGFydEVuZGxlc3NNb2RlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMudmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU2NlbmVFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3N0YXRlQ2hhbmdlZCcsIChzbmFwLCBtaXNzaW9uLCB1cGdyYWRlcykgPT4ge1xuICAgICAgY29uc3QgbWlzc2lvbkNoYW5nZWQgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLmlkICE9PSBtaXNzaW9uLmlkIHx8IHRoaXMuY3VycmVudE1pc3Npb24uY29kZSAhPT0gbWlzc2lvbi5jb2RlO1xuICAgICAgdGhpcy5jdXJyZW50U25hcCA9IHNuYXA7XG4gICAgICB0aGlzLmN1cnJlbnRNaXNzaW9uID0gbWlzc2lvbjtcblxuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgICAgdGhpcy52aWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG5cbiAgICAgIC8vIFRvcCBiYXJcbiAgICAgIHRoaXMubWlzc2lvbkJhZGdlLnRleHRDb250ZW50ID0gYCR7bWlzc2lvbi5jb2RlfSBcdTIwMjIgJHttaXNzaW9uLmRpZmZpY3VsdHl9YDtcbiAgICAgIHRoaXMubWlzc2lvblRpdGxlLnRleHRDb250ZW50ID0gbWlzc2lvbi50aXRsZTtcbiAgICAgIHRoaXMuc2NvcmVWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICB0aGlzLnN0cmVha1ZhbC50ZXh0Q29udGVudCA9IGAke3NuYXAuc3RyZWFrfXhgO1xuICAgICAgdGhpcy5iYXR0ZXJ5Q2FwVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5tYXhCYXR0ZXJ5fSBrbWA7XG5cbiAgICAgIC8vIE1pc3Npb24gY29vcmRpbmF0ZXNcbiAgICAgIHRoaXMuY29vcmRBVGV4dC50ZXh0Q29udGVudCA9IGAoJHttaXNzaW9uLnN0YXJ0Lnh9LCAke21pc3Npb24uc3RhcnQueX0pYDtcbiAgICAgIHRoaXMuY29vcmRCVGV4dC50ZXh0Q29udGVudCA9IGAoJHttaXNzaW9uLnRhcmdldC54fSwgJHttaXNzaW9uLnRhcmdldC55fSlgO1xuICAgICAgdGhpcy5taXNzaW9uQnJpZWZUZXh0LnRleHRDb250ZW50ID0gbWlzc2lvbi5icmllZjtcblxuICAgICAgaWYgKG1pc3Npb25DaGFuZ2VkKSB7XG4gICAgICAgIHRoaXMuaW5wdXREeC52YWx1ZSA9ICcnO1xuICAgICAgICB0aGlzLmlucHV0RHkudmFsdWUgPSAnJztcbiAgICAgICAgdGhpcy5pbnB1dENoYXJnZS52YWx1ZSA9ICcnO1xuICAgICAgICB0aGlzLmhpbnRMZXZlbCA9IDA7XG4gICAgICAgIHRoaXMuaGludE91dHB1dC50ZXh0Q29udGVudCA9ICcnO1xuICAgICAgICB0aGlzLmhpbnRPdXRwdXQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tCb3guY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJveCBoaWRkZW4nO1xuICAgICAgICB0aGlzLnVwZGF0ZUZvcm11bGFQcmV2aWV3KG51bGwsIG51bGwpO1xuICAgICAgfVxuXG4gICAgICAvLyBMZWdzIHN0YXR1c1xuICAgICAgaWYgKHNuYXAubGVnc1BsYWNlZCkge1xuICAgICAgICB0aGlzLmxlZ3NTdGF0dXMudGV4dENvbnRlbnQgPSBgTE9DS0VEOiBkeD0ke3NuYXAuZHh9LCBkeT0ke3NuYXAuZHl9YDtcbiAgICAgICAgdGhpcy5sZWdzU3RhdHVzLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBvayc7XG4gICAgICAgIHRoaXMuYnRuU25hcExlZ3MudGV4dENvbnRlbnQgPSAnRkxJUCBUUklBTkdMRSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxlZ3NTdGF0dXMudGV4dENvbnRlbnQgPSAnRFJPUCBMRUdTJztcbiAgICAgICAgdGhpcy5sZWdzU3RhdHVzLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBwZW5kaW5nJztcbiAgICAgICAgdGhpcy5idG5TbmFwTGVncy50ZXh0Q29udGVudCA9ICdQTE9UIExFR1MnO1xuICAgICAgfVxuXG4gICAgICAvLyBCdXR0b24gc3RhdGVzIGJhc2VkIG9uIHBoYXNlXG4gICAgICBjb25zdCBidXN5ID0gc25hcC5waGFzZSA9PT0gJ3NjYW5uaW5nJyB8fCBzbmFwLnBoYXNlID09PSAnZmx5aW5nJztcbiAgICAgIGNvbnN0IGRvY2tlZCA9IHNuYXAucGhhc2UgPT09ICdkb2NrZWQnO1xuXG4gICAgICB0aGlzLmJ0bkxhdW5jaC5kaXNhYmxlZCA9IGJ1c3kgfHwgZG9ja2VkO1xuICAgICAgdGhpcy5idG5MYXVuY2guY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgZG9ja2VkKTtcbiAgICAgIHRoaXMuYnRuTmV4dC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhZG9ja2VkKTtcbiAgICAgIHRoaXMuYnRuTmV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgIHNuYXAubWlzc2lvbkluZGV4ID09PSBNSVNTSU9OUy5sZW5ndGggLSAxID8gJ0NPTVBMRVRFIFNISUZUJyA6ICdORVhUIE1JU1NJT04gXHUyMTkyJztcblxuICAgICAgaWYgKHNuYXAucGhhc2UgPT09ICdob3ZlcmluZycpIHtcbiAgICAgICAgdGhpcy5idG5MYXVuY2gudGV4dENvbnRlbnQgPSAnUkVMQVVOQ0ggRFJPTkUnO1xuICAgICAgfSBlbHNlIGlmIChidXN5KSB7XG4gICAgICAgIHRoaXMuYnRuTGF1bmNoLnRleHRDb250ZW50ID0gJ0lOIEZMSUdIVC4uLic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmJ0bkxhdW5jaC50ZXh0Q29udGVudCA9ICdMQVVOQ0ggRFJPTkUnO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnJlbmRlclVwZ3JhZGVzKHVwZ3JhZGVzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdsZWdzU25hcHBlZCcsIChkeCwgZHkpID0+IHtcbiAgICAgIHRoaXMuaW5wdXREeC52YWx1ZSA9IFN0cmluZyhkeCk7XG4gICAgICB0aGlzLmlucHV0RHkudmFsdWUgPSBTdHJpbmcoZHkpO1xuICAgICAgdGhpcy51cGRhdGVGb3JtdWxhUHJldmlldyhkeCwgZHkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ2ZsaWdodENvbXBsZXRlZCcsIChyZXMsIG1pc3Npb24pID0+IHtcbiAgICAgIHRoaXMuc2hvd0ZsaWdodEZlZWRiYWNrKHJlcywgbWlzc2lvbik7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbignY2FtcGFpZ25Db21wbGV0ZScsIChzY29yZSwgZXhhY3RWZWN0b3JzKSA9PiB7XG4gICAgICB0aGlzLnZpY3RvcnlTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gICAgICB0aGlzLnZpY3RvcnlFeGFjdC50ZXh0Q29udGVudCA9IGAke2V4YWN0VmVjdG9yc30gLyAke01JU1NJT05TLmxlbmd0aH1gO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVGb3JtdWxhUHJldmlldyhkeDogbnVtYmVyIHwgbnVsbCwgZHk6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoZHggIT09IG51bGwgJiYgZHkgIT09IG51bGwgJiYgZHggPiAwICYmIGR5ID4gMCkge1xuICAgICAgdGhpcy5mb3JtdWxhTGluZS5pbm5lckhUTUwgPSBgZCA9ICZyYWRpYzsoPHNwYW4gY2xhc3M9XCJjLWN5YW5cIj4ke2R4fTwvc3Bhbj4mc3VwMjsgKyA8c3BhbiBjbGFzcz1cImMtYW1iZXJcIj4ke2R5fTwvc3Bhbj4mc3VwMjspYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mb3JtdWxhTGluZS5pbm5lckhUTUwgPSBgZCA9ICZyYWRpYzsoPHNwYW4gY2xhc3M9XCJjLWN5YW5cIj5keDwvc3Bhbj4mc3VwMjsgKyA8c3BhbiBjbGFzcz1cImMtYW1iZXJcIj5keTwvc3Bhbj4mc3VwMjspYDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dOZXh0SGludCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFNuYXApIHJldHVybjtcbiAgICB0aGlzLnNjZW5lLm1hcmtIaW50VXNlZCgpO1xuICAgIGNvbnN0IHsgc3RhcnQsIHRhcmdldCwgZHgsIGR5IH0gPSB0aGlzLmN1cnJlbnRTbmFwO1xuICAgIGNvbnN0IHN1bVNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgdGhpcy5oaW50TGV2ZWwgPSBNYXRoLm1pbigyLCB0aGlzLmhpbnRMZXZlbCArIDEpO1xuXG4gICAgaWYgKHRoaXMuaGludExldmVsID09PSAxKSB7XG4gICAgICB0aGlzLmhpbnRPdXRwdXQudGV4dENvbnRlbnQgPSBgZHggPSB8JHt0YXJnZXQueH0gXHUyMjEyICgke3N0YXJ0Lnh9KXwgPSAke2R4fSwgIGR5ID0gfCR7dGFyZ2V0Lnl9IFx1MjIxMiAoJHtzdGFydC55fSl8ID0gJHtkeX1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhpbnRPdXRwdXQudGV4dENvbnRlbnQgPSBgZCA9IFx1MjIxQSgke2R4fVx1MDBCMiArICR7ZHl9XHUwMEIyKSA9IFx1MjIxQSgke2R4ICogZHh9ICsgJHtkeSAqIGR5fSkgPSBcdTIyMUEke3N1bVNxfWA7XG4gICAgfVxuICAgIHRoaXMuaGludE91dHB1dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTGF1bmNoQ2xpY2soKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRTbmFwKSByZXR1cm47XG4gICAgY29uc3QgcmF3ID0gcGFyc2VGbG9hdCh0aGlzLmlucHV0Q2hhcmdlLnZhbHVlKTtcbiAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShyYXcpIHx8IHJhdyA8PSAwKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQm94LnRleHRDb250ZW50ID0gJ0VudGVyIGEgcG9zaXRpdmUgYmF0dGVyeSBjaGFyZ2UgKGttKSBiZWZvcmUgbGF1bmNoaW5nLic7XG4gICAgICB0aGlzLmZlZWRiYWNrQm94LmNsYXNzTmFtZSA9ICdmZWVkYmFjay1ib3ggd2Fybic7XG4gICAgICB0aGlzLmlucHV0Q2hhcmdlLmZvY3VzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHJhdyA+IHRoaXMuY3VycmVudFNuYXAubWF4QmF0dGVyeSkge1xuICAgICAgdGhpcy5mZWVkYmFja0JveC50ZXh0Q29udGVudCA9IGBFeGNlZWRzIG1heCBiYXR0ZXJ5IGNhcGFjaXR5ICgke3RoaXMuY3VycmVudFNuYXAubWF4QmF0dGVyeX0ga20pLiBSZWNoZWNrIFx1MjIxQShkeFx1MDBCMiArIGR5XHUwMEIyKS5gO1xuICAgICAgdGhpcy5mZWVkYmFja0JveC5jbGFzc05hbWUgPSAnZmVlZGJhY2stYm94IHdhcm4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZmVlZGJhY2tCb3guY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJveCBoaWRkZW4nO1xuICAgIGlmICh0aGlzLmN1cnJlbnRTbmFwLnBoYXNlID09PSAnaG92ZXJpbmcnKSB7XG4gICAgICB0aGlzLnNjZW5lLnJlc2V0VG9QbGFubmluZygpO1xuICAgIH1cbiAgICB0aGlzLnNjZW5lLmxhdW5jaERyb25lKHJhdyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dGbGlnaHRGZWVkYmFjayhyZXM6IEZsaWdodFJlc3VsdCwgbWlzc2lvbjogTWlzc2lvbkRlZik6IHZvaWQge1xuICAgIGNvbnN0IHRydWVTdHIgPSBtaXNzaW9uLmlzRXhhY3RJbnRlZ2VyID8gU3RyaW5nKE1hdGgucm91bmQocmVzLnRydWVEaXN0YW5jZSkpIDogcmVzLnRydWVEaXN0YW5jZS50b0ZpeGVkKDEpO1xuICAgIGlmIChyZXMuc3VjY2Vzcykge1xuICAgICAgbGV0IG1zZyA9IHJlcy5leGFjdFxuICAgICAgICA/IGBFWEFDVCBWRUNUT1IhIGQgPSAke3RydWVTdHJ9IGttICgrJHtyZXMucG9pbnRzRWFybmVkfSBwdHMpYFxuICAgICAgICA6IGBET0NLRUQhIFRydWUgZCA9ICR7dHJ1ZVN0cn0ga20gKG92ZXJjaGFyZ2VkIGJ5ICR7KHJlcy5hbGxvY2F0ZWRDaGFyZ2UgLSByZXMudHJ1ZURpc3RhbmNlKS50b0ZpeGVkKDEpfSBrbSwgKyR7cmVzLnBvaW50c0Vhcm5lZH0gcHRzKWA7XG4gICAgICBpZiAocmVzLnVwZ3JhZGVVbmxvY2tlZCkge1xuICAgICAgICBtc2cgKz0gYCBcdTIwMjIgVVBHUkFERTogJHtyZXMudXBncmFkZVVubG9ja2VkfSFgO1xuICAgICAgfVxuICAgICAgdGhpcy5mZWVkYmFja0JveC50ZXh0Q29udGVudCA9IG1zZztcbiAgICAgIHRoaXMuZmVlZGJhY2tCb3guY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJveCBzdWNjZXNzJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mZWVkYmFja0JveC50ZXh0Q29udGVudCA9IGBTQUZFIEhPVkVSIGF0ICR7cmVzLmFsbG9jYXRlZENoYXJnZS50b0ZpeGVkKDEpfSBrbSBcdTIwMTQgc2hvcnQgYnkgJHtyZXMuc2hvcnRmYWxsLnRvRml4ZWQoMSl9IGttLiBBZGp1c3QgY2hhcmdlICYgcmVsYXVuY2ghYDtcbiAgICAgIHRoaXMuZmVlZGJhY2tCb3guY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJveCB3YXJuJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclVwZ3JhZGVzKHU6IERyb25lVXBncmFkZXMpOiB2b2lkIHtcbiAgICBjb25zdCBpdGVtcyA9IFtcbiAgICAgIHsgbGFiZWw6IGBDRUxMIE1rJHt1LmJhdHRlcnlUaWVyICsgMX1gLCBhY3RpdmU6IHUuYmF0dGVyeVRpZXIgPiAwIH0sXG4gICAgICB7IGxhYmVsOiBgUk9UT1IgTWske3Uucm90b3JUaWVyICsgMX1gLCBhY3RpdmU6IHUucm90b3JUaWVyID4gMCB9LFxuICAgICAgeyBsYWJlbDogYFJBREFSIE1rJHt1LnJhZGFyVGllciArIDF9YCwgYWN0aXZlOiB1LnJhZGFyVGllciA+IDAgfSxcbiAgICBdO1xuICAgIHRoaXMudXBncmFkZUJhZGdlcy5pbm5lckhUTUwgPSBpdGVtc1xuICAgICAgLm1hcCgoaXQpID0+IGA8c3BhbiBjbGFzcz1cInVwZy1jaGlwICR7aXQuYWN0aXZlID8gJ2FjdGl2ZScgOiAnJ31cIj4ke2l0LmxhYmVsfTwvc3Bhbj5gKVxuICAgICAgLmpvaW4oJycpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlCQUMzRCxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUUsR0FBSSxTQUFRLFFBQVEsR0FBRyxFQUFFLEtBQUssUUFBUTtBQUFBLFlBQ2hFLFNBQVEsUUFBUSxHQUFHLElBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxHQUFHLFFBQVE7QUFFM0QsZUFBTztBQUFBLE1BQ1Q7QUFTQSxlQUFTLFdBQVcsU0FBUyxLQUFLO0FBQ2hDLFlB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TUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ3RCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDckIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsRUFBRTtBQUFBLE1BQ3JCLFFBQVEsRUFBRSxHQUFHLElBQUksR0FBRyxHQUFHO0FBQUEsTUFDdkIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRztBQUFBLE1BQ3JCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHO0FBQUEsTUFDdEIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsRUFBRTtBQUFBLE1BQ3JCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDckIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ3RCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDckIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ3RCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDckIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsRUFBRTtBQUFBLE1BQ3JCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHO0FBQUEsTUFDdEIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ3RCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDckIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsRUFBRTtBQUFBLE1BQ3JCLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHO0FBQUEsTUFDdEIsZ0JBQWdCO0FBQUEsTUFDaEIsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ3RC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SyxPQUFPLE9BQU8sTUFBTTtBQUMvQyxZQUFNLFNBQVMsS0FBSztBQUNwQixVQUFJLFFBQVE7QUFDVixlQUFPLE1BQU0sY0FBYztBQUMzQixlQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxPQUFPO0FBQ2xELGFBQUcsZUFBZTtBQUFBLFFBQ3BCLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLFdBQVcsWUFBWTtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxFQUFFLENBQUM7QUFDakQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHFCQUFXLGVBQWUsRUFBRTtBQUFBLFFBQzlCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLG1CQUFXLFVBQVUsSUFBSTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsbUJBQVcsVUFBVSxLQUFLO0FBQUEsTUFDNUI7QUFBQSxNQUNBLFlBQVk7QUFDVixtQkFBVyxVQUFVO0FBQUEsTUFDdkI7QUFBQSxNQUNBLFdBQVc7QUFDVCxtQkFBVyxTQUFTO0FBQUEsTUFDdEI7QUFBQSxNQUNBLE9BQU8sUUFBZ0I7QUFDckIsbUJBQVcsWUFBWSxNQUFNO0FBQUEsTUFDL0I7QUFBQSxNQUNBLGNBQWM7QUFDWixtQkFBVyxlQUFlO0FBQUEsTUFDNUI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgImQiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
