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

  // ../tmp/pf-build-phaser-shim-fagrKv/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-fagrKv/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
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

  // src/data/missions.ts
  var MISSIONS = [
    {
      id: "take1_camera",
      category: "storyboard",
      takeLabel: "Take 1",
      title: "Camera Test",
      objective: "Steady \u2192 Pause \u2192 Sprint \u2192 Steady",
      directorTip: "A steeper line means faster speed. A flat horizontal line means 0 m/s (stopped!).",
      slotCount: 4,
      slotDuration: 2,
      initialDistance: 0,
      targetSegments: ["steady", "pause", "sprint", "steady"],
      checkpoints: [
        { time: 2, distance: 20, tolerance: 7, label: "Mark A" },
        { time: 4, distance: 20, tolerance: 7, requireStopped: true, label: "Hold Still" },
        { time: 6, distance: 60, tolerance: 8, label: "Sprint Mark" },
        { time: 8, distance: 80, tolerance: 8, label: "Finish" }
      ],
      starterSegments: ["steady"]
    },
    {
      id: "take2_pause_reverse",
      category: "storyboard",
      takeLabel: "Take 2",
      title: "Pause & Reverse",
      objective: "Hit 40m, Pause 2s, Reverse to 10m",
      directorTip: "Negative slope moves the rover backward toward 0m. Flat slope keeps it parked.",
      slotCount: 4,
      slotDuration: 2,
      initialDistance: 0,
      targetSegments: ["sprint", "pause", "reverse", "steady"],
      checkpoints: [
        { time: 2, distance: 40, tolerance: 7, label: "Close-Up Prop" },
        { time: 4, distance: 40, tolerance: 7, requireStopped: true, label: "Hold 2s" },
        { time: 6, distance: 10, tolerance: 8, label: "Backup Mark" },
        { time: 8, distance: 30, tolerance: 8, label: "Final Frame" }
      ]
    },
    {
      id: "take3_accel",
      category: "storyboard",
      takeLabel: "Take 3",
      title: "Smooth Acceleration",
      objective: "Accel \u2191 \u2192 Sprint \u2192 Decel \u21B7 to 100m",
      directorTip: "Curving upward = accelerating (speed rises). Flattening out = decelerating to a stop.",
      slotCount: 4,
      slotDuration: 2,
      initialDistance: 0,
      targetSegments: ["accel", "sprint", "decel", "pause"],
      checkpoints: [
        { time: 2, distance: 30, tolerance: 8, label: "Launch" },
        { time: 4, distance: 70, tolerance: 8, label: "Peak Speed" },
        { time: 6, distance: 100, tolerance: 8, label: "Soft Landing" },
        { time: 8, distance: 100, tolerance: 8, requireStopped: true, label: "Park" }
      ]
    },
    {
      id: "take4_drone_sync",
      category: "storyboard",
      takeLabel: "Take 4",
      title: "Drone Spotlight Sync",
      objective: "Stay in the Drone spotlight (5 beats)",
      directorTip: "Compare linear vs. nonlinear segments \u2014 toggle Speed\u2013Time to inspect the drone speed.",
      slotCount: 5,
      slotDuration: 2,
      initialDistance: 10,
      targetSegments: ["accel", "pause", "steady", "decel", "reverse"],
      droneFollowsTarget: true,
      checkpoints: [
        { time: 2, distance: 40, tolerance: 9, label: "Beat 1" },
        { time: 4, distance: 40, tolerance: 9, requireStopped: true, label: "Beat 2" },
        { time: 6, distance: 60, tolerance: 9, label: "Beat 3" },
        { time: 8, distance: 90, tolerance: 9, label: "Beat 4" },
        { time: 10, distance: 60, tolerance: 10, label: "Wrap" }
      ]
    },
    {
      id: "stunt1_loop",
      category: "stunt",
      takeLabel: "Stunt 1",
      title: "Gravity Loop-de-Loop",
      objective: "Enter Loop \u2265 22 m/s, land at 85m+",
      directorTip: "Quadratic Accel reaches 30 m/s! Entering the loop below 22 m/s causes gravity stall.",
      slotCount: 4,
      slotDuration: 2,
      initialDistance: 10,
      stuntLoop: {
        startDist: 40,
        endDist: 65,
        minEntrySpeed: 22
      },
      checkpoints: [
        { time: 6, distance: 85, tolerance: 15, label: "Exit Ramp" },
        { time: 8, distance: 95, tolerance: 15, label: "Stunt Finish" }
      ]
    },
    {
      id: "stunt2_headwind",
      category: "stunt",
      takeLabel: "Stunt 2",
      title: "Headwind Canyon",
      objective: "Beat -10 m/s wind & reach 80m+",
      directorTip: 'Watch the dashed coral "Actual Motion" curve bend under the wind \u2014 use Sprint & Accel!',
      slotCount: 4,
      slotDuration: 2,
      initialDistance: 0,
      headwind: {
        startTime: 2,
        endTime: 6,
        startDist: 15,
        endDist: 80,
        dragSpeed: 10
      },
      checkpoints: [
        { time: 6, distance: 55, tolerance: 16, label: "Wind Gate" },
        { time: 8, distance: 85, tolerance: 15, label: "Finish Gate" }
      ]
    },
    {
      id: "sandbox_studio",
      category: "sandbox",
      takeLabel: "Sandbox",
      title: "Free Studio",
      objective: "Mix slopes & curves freely!",
      directorTip: "Click any slot, sketch directly on the graph, or drag the red playhead to inspect slopes.",
      slotCount: 5,
      slotDuration: 2,
      initialDistance: 0,
      checkpoints: []
    }
  ];
  function getMissionById(id) {
    return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
  }

  // src/math/motionModel.ts
  var STAGE_MIN_DIST = 0;
  var STAGE_MAX_DIST = 100;
  var SEGMENT_CATALOG = {
    steady: {
      type: "steady",
      label: "Steady Speed",
      shortLabel: "Steady",
      kind: "Linear",
      cardClass: "linear",
      color: "#249689",
      deltaDist: 20,
      slopeHint: "+10 m/s",
      description: "Constant positive slope \u2014 smooth steady forward cruise."
    },
    sprint: {
      type: "sprint",
      label: "Fast Sprint",
      shortLabel: "Sprint",
      kind: "Linear",
      cardClass: "linear",
      color: "#1b7a70",
      deltaDist: 40,
      slopeHint: "+20 m/s",
      description: "Steep linear slope \u2014 high constant forward speed."
    },
    pause: {
      type: "pause",
      label: "Stationary Pause",
      shortLabel: "Pause",
      kind: "Stop",
      cardClass: "stop",
      color: "#6b7688",
      deltaDist: 0,
      slopeHint: "0 m/s",
      description: "Flat horizontal line \u2014 rover stops completely!"
    },
    reverse: {
      type: "reverse",
      label: "Return Slope",
      shortLabel: "Reverse",
      kind: "Linear",
      cardClass: "reverse",
      color: "#e55944",
      deltaDist: -30,
      slopeHint: "-15 m/s",
      description: "Negative linear slope \u2014 rover reverses back toward start."
    },
    accel: {
      type: "accel",
      label: "Quadratic Accel",
      shortLabel: "Accel \u2191",
      kind: "Nonlinear",
      cardClass: "nonlinear",
      color: "#e29d22",
      deltaDist: 30,
      slopeHint: "0 \u2192 30 m/s",
      description: "Upward parabola \u2014 speed increases smoothly every second."
    },
    decel: {
      type: "decel",
      label: "Decel Curve",
      shortLabel: "Decel \u21B7",
      kind: "Nonlinear",
      cardClass: "nonlinear",
      color: "#d97706",
      deltaDist: 30,
      slopeHint: "30 \u2192 0 m/s",
      description: "Flattening curve \u2014 starts fast and glides gently to a stop."
    }
  };
  var SEGMENT_ORDER = [
    "steady",
    "sprint",
    "pause",
    "reverse",
    "accel",
    "decel"
  ];
  function evalLocalSegment(type, u, D) {
    const frac = Math.max(0, Math.min(1, u / D));
    switch (type) {
      case "steady": {
        const v = 20 / D;
        return { dd: v * u, v, a: 0 };
      }
      case "sprint": {
        const v = 40 / D;
        return { dd: v * u, v, a: 0 };
      }
      case "pause": {
        return { dd: 0, v: 0, a: 0 };
      }
      case "reverse": {
        const v = -30 / D;
        return { dd: v * u, v, a: 0 };
      }
      case "accel": {
        const dd = 30 * frac * frac;
        const v = 60 * frac / D;
        const a = 60 / (D * D);
        return { dd, v, a };
      }
      case "decel": {
        const rem = 1 - frac;
        const dd = 30 * (1 - rem * rem);
        const v = 60 * rem / D;
        const a = -60 / (D * D);
        return { dd, v, a };
      }
    }
  }
  function evalPlannedAt(segments, initialDist, slotDuration, t) {
    const clampedT = Math.max(0, t);
    let baseDist = initialDist;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const startT = i * slotDuration;
      const endT = startT + slotDuration;
      if (clampedT < endT || i === segments.length - 1) {
        const u = Math.max(0, Math.min(slotDuration, clampedT - startT));
        if (!seg) {
          return { dist: baseDist, speed: 0, accel: 0, slotIndex: i, seg: null };
        }
        const { dd, v, a } = evalLocalSegment(seg, u, slotDuration);
        const rawDist = baseDist + dd;
        const clampedDist = Math.max(STAGE_MIN_DIST, Math.min(STAGE_MAX_DIST, rawDist));
        const hitWall = rawDist < STAGE_MIN_DIST || rawDist > STAGE_MAX_DIST;
        return {
          dist: clampedDist,
          speed: hitWall ? 0 : v,
          accel: hitWall ? 0 : a,
          slotIndex: i,
          seg
        };
      }
      if (seg) {
        const { dd } = evalLocalSegment(seg, slotDuration, slotDuration);
        baseDist = Math.max(STAGE_MIN_DIST, Math.min(STAGE_MAX_DIST, baseDist + dd));
      }
    }
    return {
      dist: baseDist,
      speed: 0,
      accel: 0,
      slotIndex: Math.max(0, segments.length - 1),
      seg: segments[segments.length - 1] ?? null
    };
  }
  function simulateTimeline(mission, segments) {
    const dt = 0.02;
    const totalDuration = mission.slotCount * mission.slotDuration;
    const steps = Math.round(totalDuration / dt);
    const samples = [];
    let actualDist = mission.initialDistance;
    let loopEntered = false;
    let loopCleared = false;
    let loopStalled = false;
    let maxLoopEntrySpeed = 0;
    let recentPeakSpeed = 0;
    let stallPeakDist = mission.stuntLoop ? mission.stuntLoop.startDist : 0;
    for (let s = 0; s <= steps; s++) {
      const t = Math.min(totalDuration, Number((s * dt).toFixed(4)));
      const planned = evalPlannedAt(segments, mission.initialDistance, mission.slotDuration, t);
      let actualSpeed = planned.speed;
      let inWind = false;
      let inLoop = false;
      let loopProgress = 0;
      if (mission.headwind) {
        const hw = mission.headwind;
        if (t >= hw.startTime && t <= hw.endTime && actualDist >= hw.startDist && actualDist <= hw.endDist) {
          inWind = true;
          if (actualSpeed > 0) {
            actualSpeed = Math.max(-2, actualSpeed - hw.dragSpeed);
          } else if (actualSpeed === 0) {
            actualSpeed = -1.5;
          } else {
            actualSpeed = actualSpeed - hw.dragSpeed * 0.4;
          }
        }
      }
      recentPeakSpeed = Math.max(actualSpeed, recentPeakSpeed * 0.96);
      if (mission.stuntLoop) {
        const lp = mission.stuntLoop;
        const loopSpan = lp.endDist - lp.startDist;
        if (!loopCleared && !loopStalled && actualDist >= lp.startDist && actualSpeed > 0) {
          if (!loopEntered) {
            loopEntered = true;
            const entrySpeed = Math.max(actualSpeed, recentPeakSpeed);
            maxLoopEntrySpeed = Math.max(maxLoopEntrySpeed, entrySpeed);
            if (entrySpeed < lp.minEntrySpeed) {
              loopStalled = true;
              stallPeakDist = lp.startDist + loopSpan * 0.36;
            }
          }
        }
        if (loopStalled) {
          if (actualDist > lp.startDist - 4) {
            const pull = actualDist >= stallPeakDist ? -14 : -9;
            actualSpeed = Math.min(actualSpeed * 0.25, pull);
          } else {
            actualSpeed = 0;
          }
          if (actualDist >= lp.startDist && actualDist <= lp.endDist) {
            inLoop = true;
            loopProgress = Math.max(0, Math.min(0.38, (actualDist - lp.startDist) / loopSpan));
          }
        } else if (loopEntered && !loopCleared) {
          if (actualDist >= lp.startDist && actualDist <= lp.endDist) {
            inLoop = true;
            loopProgress = Math.max(0, Math.min(1, (actualDist - lp.startDist) / loopSpan));
          } else if (actualDist > lp.endDist) {
            loopCleared = true;
          }
        }
      }
      let statusTag = "READY";
      if (loopStalled) {
        statusTag = "STALLED! NEED MORE SPEED";
      } else if (inLoop) {
        statusTag = "LOOP-DE-LOOP!";
      } else if (inWind) {
        statusTag = `HEADWIND -${mission.headwind.dragSpeed} m/s`;
      } else if (!planned.seg) {
        statusTag = "EMPTY SLOT";
      } else if (Math.abs(actualSpeed) < 0.25) {
        statusTag = "STOPPED \u2022 SLOPE = 0";
      } else if (planned.seg === "accel") {
        statusTag = "ACCELERATING (CURVE \u2191)";
      } else if (planned.seg === "decel") {
        statusTag = "DECELERATING (CURVE \u21B7)";
      } else if (actualSpeed < 0) {
        statusTag = "REVERSING (NEG SLOPE)";
      } else if (planned.seg === "sprint") {
        statusTag = "STEEP SLOPE \u2022 FAST";
      } else {
        statusTag = "STEADY LINEAR SLOPE";
      }
      samples.push({
        t,
        plannedDist: planned.dist,
        actualDist,
        plannedSpeed: planned.speed,
        actualSpeed,
        accel: planned.accel,
        activeSlotIndex: planned.slotIndex,
        activeSegment: planned.seg,
        inLoop,
        loopProgress,
        loopStalled,
        loopCleared,
        inWind,
        statusTag
      });
      if (s < steps) {
        actualDist = Math.max(
          STAGE_MIN_DIST,
          Math.min(STAGE_MAX_DIST, actualDist + actualSpeed * dt)
        );
      }
    }
    return {
      dt,
      totalDuration,
      samples,
      loopCleared,
      loopStalled,
      maxLoopEntrySpeed
    };
  }
  function sampleAtTime(sim, t) {
    if (sim.samples.length === 0) {
      return {
        t: 0,
        plannedDist: 0,
        actualDist: 0,
        plannedSpeed: 0,
        actualSpeed: 0,
        accel: 0,
        activeSlotIndex: 0,
        activeSegment: null,
        inLoop: false,
        loopProgress: 0,
        loopStalled: false,
        loopCleared: false,
        inWind: false,
        statusTag: "READY"
      };
    }
    const idx = Math.max(
      0,
      Math.min(sim.samples.length - 1, Math.round(t / sim.dt))
    );
    return sim.samples[idx];
  }
  function evaluateMission(mission, sim, segments) {
    if (mission.category === "sandbox") {
      return {
        passed: true,
        stars: 3,
        accuracy: 100,
        headline: "SANDBOX PLAYBACK COMPLETE",
        feedback: "Try toggling Distance\u2013Time and Speed\u2013Time to compare slopes and curves!",
        checkpointHits: []
      };
    }
    const checkpointHits = [];
    let totalError = 0;
    let failedReason = "";
    if (mission.stuntLoop && !sim.loopCleared) {
      if (sim.loopStalled) {
        return {
          passed: false,
          stars: 0,
          accuracy: 35,
          headline: "CUT! LOOP STALLED",
          feedback: `Entry speed was ${Math.round(sim.maxLoopEntrySpeed)} m/s, but the gravity loop needs \u2265 ${mission.stuntLoop.minEntrySpeed} m/s. Try Quadratic Accel or Sprint leading into 40m!`,
          checkpointHits: mission.checkpoints.map(() => false)
        };
      }
      return {
        passed: false,
        stars: 0,
        accuracy: 25,
        headline: "CUT! DID NOT REACH LOOP",
        feedback: `Steepen your slopes so the rover enters the 40m\u201365m loop at \u2265 ${mission.stuntLoop.minEntrySpeed} m/s!`,
        checkpointHits: mission.checkpoints.map(() => false)
      };
    }
    for (const cp of mission.checkpoints) {
      const sample = sampleAtTime(sim, cp.time);
      const prevSample = sampleAtTime(sim, Math.max(0, cp.time - 0.1));
      const err = Math.abs(sample.actualDist - cp.distance);
      const minSpeedAtMark = Math.min(
        Math.abs(sample.actualSpeed),
        Math.abs(prevSample.actualSpeed)
      );
      const stoppedOk = !cp.requireStopped || minSpeedAtMark < 1.2;
      const hit = err <= cp.tolerance && stoppedOk;
      checkpointHits.push(hit);
      totalError += err;
      if (!hit && !failedReason) {
        if (cp.requireStopped && !stoppedOk) {
          failedReason = `At t=${cp.time}s (${cp.label}), the rover was still moving (${Math.round(prevSample.actualSpeed)} m/s)! Use a flat Stationary Pause (slope = 0) to stop.`;
        } else {
          const dir = sample.actualDist < cp.distance ? "short of" : "past";
          failedReason = `At t=${cp.time}s (${cp.label}), rover was at ${Math.round(sample.actualDist)}m (${dir} the ${cp.distance}m mark). Adjust your slopes!`;
        }
      }
    }
    const allHit = checkpointHits.every(Boolean);
    const avgErr = mission.checkpoints.length > 0 ? totalError / mission.checkpoints.length : 0;
    const accuracy = Math.max(0, Math.min(100, Math.round(100 - avgErr * 2.5)));
    if (!allHit) {
      if (mission.headwind) {
        failedReason += " Watch the dashed coral line \u2014 headwind saps -10 m/s!";
      }
      return {
        passed: false,
        stars: 0,
        accuracy,
        headline: "CUT! RETAKE NEEDED",
        feedback: failedReason || "Missed a cue mark. Adjust your graph segments and try again!",
        checkpointHits
      };
    }
    const usedNonlinear = segments.some((s) => s === "accel" || s === "decel");
    let stars = 3;
    if (avgErr > 6) stars = 2;
    if (avgErr > 11) stars = 1;
    let praise = "Every mark hit right on cue!";
    if (mission.id === "take1_camera") {
      praise = "Spot on! You paired steady linear slope, a flat zero-slope stop, and a steep sprint.";
    } else if (mission.id === "take2_pause_reverse") {
      praise = "Brilliant directing! Flat line paused cleanly at 40m, then negative slope reversed smoothly.";
    } else if (mission.id === "take3_accel") {
      praise = usedNonlinear ? "Silky smooth! Your quadratic acceleration and deceleration curves nailed the soft stop." : "You hit the marks! Try Quadratic Accel + Decel Curve to see how nonlinear curves change speed.";
    } else if (mission.id === "stunt1_loop") {
      praise = `Cleared the 360\xB0 Gravity Loop at ${Math.round(sim.maxLoopEntrySpeed)} m/s and stuck the landing!`;
    } else if (mission.id === "stunt2_headwind") {
      praise = "Awesome adaptation! Your steeper speed slopes powered right through the -10 m/s headwind!";
    }
    return {
      passed: true,
      stars,
      accuracy,
      headline: `THAT'S A WRAP! ${"\u2605".repeat(stars)}${"\u2606".repeat(3 - stars)}`,
      feedback: praise,
      checkpointHits
    };
  }
  function classifySketchDrag(dyMeters, midOffsetMeters) {
    if (Math.abs(dyMeters) < 7) return "pause";
    if (dyMeters < -7) return "reverse";
    if (dyMeters >= 20 && dyMeters <= 36) {
      if (midOffsetMeters < -3.5) return "accel";
      if (midOffsetMeters > 3.5) return "decel";
    }
    if (dyMeters >= 31) return "sprint";
    return "steady";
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

  // src/audio/studioAudio.ts
  var StudioAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    // Procedural speed-mapped rover electric motor whirr (on audio.context -> audio.sfxGain)
    motorOsc = null;
    motorSubOsc = null;
    motorGain = null;
    motorFilter = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.72,
        muteStorageKey: "kinetic_storyboard_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/studio_bgm.mp3",
        snap: "assets/audio/snap.wav",
        clapper: "assets/audio/clapper.wav",
        success: "assets/audio/success.wav",
        retake: "assets/audio/retake.wav",
        tick: "assets/audio/tick.wav",
        erase: "assets/audio/erase.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
      this.ensureMotorNodes();
    }
    ensureMotorNodes() {
      if (this.motorOsc || !this.audio.context || !this.audio.sfxGain) return;
      try {
        const ctx = this.audio.context;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 420;
        filter.Q.value = 1.4;
        const gain = ctx.createGain();
        gain.gain.value = 1e-4;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = 95;
        const sub = ctx.createOscillator();
        sub.type = "sine";
        sub.frequency.value = 48;
        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(this.audio.sfxGain);
        osc.start();
        sub.start();
        this.motorOsc = osc;
        this.motorSubOsc = sub;
        this.motorFilter = filter;
        this.motorGain = gain;
      } catch {
      }
    }
    /**
     * Maps live rover speed (m/s) to a subtle electric motor pitch & volume.
     * Goes completely silent when speed == 0 (Stationary Pause) or not playing!
     */
    updateMotor(speedMps, isPlaying) {
      if (!this.motorOsc || !this.motorSubOsc || !this.motorGain || !this.motorFilter || !this.audio.context) {
        return;
      }
      const ctx = this.audio.context;
      const now = ctx.currentTime;
      const absV = Math.abs(speedMps);
      if (!isPlaying || absV < 0.35 || this.audio.isMuted()) {
        this.motorGain.gain.setTargetAtTime(1e-4, now, 0.04);
        return;
      }
      const norm = Math.min(1, absV / 30);
      const freq = 95 + norm * 210 + (speedMps < 0 ? 35 : 0);
      this.motorOsc.frequency.setTargetAtTime(freq, now, 0.05);
      this.motorSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
      this.motorFilter.frequency.setTargetAtTime(280 + norm * 650, now, 0.05);
      this.motorGain.gain.setTargetAtTime(0.04 + norm * 0.075, now, 0.05);
    }
    playSnap(pitchRate = 1) {
      this.audio.playSfx("snap", { volume: 0.75, rate: pitchRate, jitter: 0.04 });
    }
    playClapper() {
      this.audio.playSfx("clapper", { volume: 0.9, rate: 1 });
    }
    playSuccess() {
      this.audio.playSfx("success", { volume: 0.85 });
    }
    playRetake() {
      this.audio.playSfx("retake", { volume: 0.75 });
    }
    playTick() {
      this.audio.playSfx("tick", { volume: 0.45, jitter: 0.03 });
    }
    playErase() {
      this.audio.playSfx("erase", { volume: 0.65 });
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      if (next) {
        this.updateMotor(0, false);
      }
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      try {
        this.motorOsc?.stop();
        this.motorSubOsc?.stop();
      } catch {
      }
      this.audio.dispose();
    }
  };

  // src/scenes/StageScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var StageScene = class extends import_phaser.default.Scene {
    bg;
    trackGfx;
    fxGfx;
    rulerLabels = [];
    rover;
    drone;
    stuntLoopSprite;
    windFanSprite;
    loopBadge;
    windBadge;
    statusBg;
    statusText;
    checkpoints = [];
    dustPuffs = [];
    windStreaks = [];
    // Layout geometry computed on create() and scale 'resize'
    trackLeft = 64;
    trackRight = 900;
    trackY = 240;
    roverScale = 0.24;
    loopCenterX = 500;
    loopCenterY = 170;
    loopRadius = 64;
    // Live state synced from main controller
    mission = null;
    sample = null;
    targetDroneDist = null;
    isDemoMode = true;
    isCreated = false;
    demoPhase = 0;
    bobTimer = 0;
    onReadyCb;
    constructor() {
      super("StageScene");
    }
    setReadyCallback(cb) {
      this.onReadyCb = cb;
    }
    preload() {
      this.load.image("studio_stage", "assets/backgrounds/studio_stage.png");
      this.load.image("rover", "assets/sprites/rover.png");
      this.load.image("drone", "assets/sprites/drone.png");
      this.load.image("clapper_checkpoint", "assets/sprites/clapper_checkpoint.png");
      this.load.image("wind_fan", "assets/sprites/wind_fan.png");
      this.load.image("stunt_loop", "assets/sprites/stunt_loop.png");
    }
    create() {
      this.isCreated = true;
      this.rulerLabels = [];
      this.checkpoints = [];
      this.dustPuffs = [];
      this.windStreaks = [];
      this.bg = this.add.image(0, 0, "studio_stage").setOrigin(0.5, 0.5).setDepth(0);
      this.trackGfx = this.add.graphics().setDepth(2);
      this.fxGfx = this.add.graphics().setDepth(11);
      this.drone = this.add.image(160, 80, "drone").setOrigin(0.5, 0.5).setDepth(12);
      this.rover = this.add.image(100, 200, "rover").setOrigin(0.5, 0.88).setDepth(14);
      this.statusBg = this.add.graphics().setDepth(20);
      this.statusText = this.add.text(100, 140, "READY", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#f6f0e4",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5).setDepth(21);
      for (let m = 0; m <= STAGE_MAX_DIST; m += 10) {
        const lbl = this.add.text(0, 0, `${m}m`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#dce4ee"
        }).setOrigin(0.5, 0).setDepth(5);
        this.rulerLabels.push(lbl);
      }
      for (let i = 0; i < 18; i++) {
        this.windStreaks.push({
          x: Math.random(),
          y: Math.random(),
          len: 26 + Math.random() * 38,
          speed: 220 + Math.random() * 190,
          alpha: 0.25 + Math.random() * 0.45
        });
      }
      const onResize = () => this.relayout();
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.isCreated = false;
        this.scale.off("resize", onResize);
      });
      this.relayout();
      if (this.mission) {
        this.rebuildMissionProps();
      }
      this.onReadyCb?.();
    }
    setDemoMode(demo) {
      this.isDemoMode = demo;
    }
    setMission(mission) {
      this.mission = mission;
      if (this.isCreated) {
        this.rebuildMissionProps();
        this.relayout();
      }
    }
    updateSample(sample, targetDroneDist) {
      this.sample = sample;
      this.targetDroneDist = targetDroneDist;
    }
    distToX(dist) {
      const frac = Math.max(0, Math.min(1, dist / STAGE_MAX_DIST));
      return this.trackLeft + frac * (this.trackRight - this.trackLeft);
    }
    rebuildMissionProps() {
      for (const cp of this.checkpoints) {
        cp.sprite.destroy();
        cp.label.destroy();
        cp.ring.destroy();
      }
      this.checkpoints = [];
      this.stuntLoopSprite?.destroy();
      this.stuntLoopSprite = void 0;
      this.loopBadge?.destroy();
      this.loopBadge = void 0;
      this.windFanSprite?.destroy();
      this.windFanSprite = void 0;
      this.windBadge?.destroy();
      this.windBadge = void 0;
      if (!this.mission) return;
      const grouped = /* @__PURE__ */ new Map();
      for (const cp of this.mission.checkpoints) {
        const existing = grouped.get(cp.distance);
        if (existing) {
          existing.times.push(cp.time);
          if (cp.requireStopped) existing.stopped = true;
        } else {
          grouped.set(cp.distance, { times: [cp.time], stopped: Boolean(cp.requireStopped) });
        }
      }
      for (const [dist, info] of grouped.entries()) {
        const sprite = this.add.image(0, 0, "clapper_checkpoint").setOrigin(0.5, 1).setDepth(6);
        const ring = this.add.circle(0, 0, 7, 14851362, 0.25).setStrokeStyle(2, 14851362, 0.9).setDepth(5);
        const timeStr = info.times.length > 1 ? `${Math.min(...info.times)}\u2013${Math.max(...info.times)}s` : `${info.times[0]}s`;
        const text = `${dist}m @ ${timeStr}${info.stopped ? " \u23F8" : ""}`;
        const label = this.add.text(0, 0, text, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "10px",
          color: "#1e2631",
          backgroundColor: "#f6f0e4",
          padding: { x: 4, y: 2 }
        }).setOrigin(0.5, 1).setDepth(8);
        this.checkpoints.push({ sprite, label, ring, dist, time: info.times[0] });
      }
      if (this.mission.stuntLoop) {
        this.stuntLoopSprite = this.add.image(0, 0, "stunt_loop").setOrigin(0.5, 0.96).setDepth(7);
        this.loopBadge = this.add.text(0, 0, `LOOP \u2265 ${this.mission.stuntLoop.minEntrySpeed} m/s`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "11px",
          color: "#1e2631",
          backgroundColor: "#f6d27a",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5, 1).setDepth(9);
      }
      if (this.mission.headwind) {
        this.windFanSprite = this.add.image(0, 0, "wind_fan").setOrigin(0.5, 0.96).setDepth(9);
        this.windBadge = this.add.text(
          0,
          0,
          `WIND -${this.mission.headwind.dragSpeed} m/s (${this.mission.headwind.startTime}\u2013${this.mission.headwind.endTime}s)`,
          {
            fontFamily: "SpaceMono, monospace",
            fontSize: "10px",
            color: "#f6f0e4",
            backgroundColor: "#249689",
            padding: { x: 5, y: 2 }
          }
        ).setOrigin(0.5, 1).setDepth(10);
      }
    }
    relayout() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (w <= 0 || h <= 0 || !this.bg) return;
      const scaleBg = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(scaleBg);
      const padX = Math.max(44, Math.min(76, w * 0.06));
      this.trackLeft = padX;
      this.trackRight = w - padX;
      this.trackY = Math.round(h * 0.83);
      const unitScale = Math.max(0.14, Math.min(0.28, h / 940));
      this.roverScale = unitScale * 0.95;
      this.rover.setScale(this.roverScale);
      this.drone.setScale(unitScale * 0.72);
      this.trackGfx.clear();
      this.trackGfx.fillStyle(2041392, 0.92);
      this.trackGfx.fillRect(0, this.trackY, w, h - this.trackY);
      this.trackGfx.lineStyle(3, 16183524, 0.95);
      this.trackGfx.lineBetween(this.trackLeft, this.trackY, this.trackRight, this.trackY);
      for (let m = 0; m <= STAGE_MAX_DIST; m += 5) {
        const x = this.distToX(m);
        const isMajor = m % 10 === 0;
        this.trackGfx.lineStyle(isMajor ? 2 : 1, 10135480, isMajor ? 0.95 : 0.45);
        this.trackGfx.lineBetween(x, this.trackY, x, this.trackY + (isMajor ? 10 : 5));
      }
      const compact = w < 640;
      this.rulerLabels.forEach((lbl, idx) => {
        const m = idx * 10;
        lbl.setPosition(this.distToX(m), this.trackY + 12);
        lbl.setVisible(!compact || m % 20 === 0);
      });
      const propScale = Math.max(0.14, Math.min(0.25, h / 1080));
      for (const cp of this.checkpoints) {
        const cx = this.distToX(cp.dist);
        cp.sprite.setPosition(cx, this.trackY + 2).setScale(propScale);
        cp.ring.setPosition(cx, this.trackY);
        cp.label.setPosition(cx, this.trackY - 276 * propScale - 8);
      }
      if (this.mission?.stuntLoop && this.stuntLoopSprite) {
        const midDist = (this.mission.stuntLoop.startDist + this.mission.stuntLoop.endDist) * 0.5;
        const lx = this.distToX(midDist);
        const loopDisplayH = Math.max(105, Math.min(h * 0.62, 185));
        const loopScale = loopDisplayH / 334;
        this.stuntLoopSprite.setPosition(lx, this.trackY + 4).setScale(loopScale);
        this.loopCenterX = lx;
        this.loopRadius = loopDisplayH * 0.37;
        this.loopCenterY = this.trackY - this.loopRadius - 10;
        this.loopBadge?.setPosition(lx, this.loopCenterY - this.loopRadius - 14);
      }
      if (this.mission?.headwind && this.windFanSprite) {
        const fx = this.distToX(Math.min(96, this.mission.headwind.endDist + 6));
        const fanScale = Math.max(0.16, Math.min(0.28, h / 1e3));
        this.windFanSprite.setPosition(fx, this.trackY + 2).setScale(fanScale);
        this.windBadge?.setPosition(
          this.distToX((this.mission.headwind.startDist + this.mission.headwind.endDist) * 0.5),
          Math.max(26, this.trackY - 280 * fanScale - 16)
        );
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.bobTimer += dt;
      this.fxGfx.clear();
      let dist = 12;
      let speed = 10;
      let inLoop = false;
      let loopProgress = 0;
      let inWind = false;
      let statusTag = "READY";
      if (this.isDemoMode) {
        this.demoPhase += dt * 0.7;
        dist = 50 + Math.sin(this.demoPhase) * 34;
        speed = Math.cos(this.demoPhase) * 24;
        statusTag = "STUDIO PREVIEW";
      } else if (this.sample) {
        dist = this.sample.actualDist;
        speed = this.sample.actualSpeed;
        inLoop = this.sample.inLoop;
        loopProgress = this.sample.loopProgress;
        inWind = this.sample.inWind;
        statusTag = this.sample.statusTag;
      }
      let rx = this.distToX(dist);
      let ry = this.trackY;
      let rAngle = 0;
      if (inLoop && this.mission?.stuntLoop) {
        const theta = Math.PI * 0.5 - loopProgress * Math.PI * 2;
        rx = this.loopCenterX + Math.cos(theta) * this.loopRadius;
        ry = this.loopCenterY + Math.sin(theta) * this.loopRadius;
        rAngle = -loopProgress * 360;
      } else {
        const speedAbs = Math.abs(speed);
        const bounce = speedAbs > 0.5 ? Math.sin(this.bobTimer * (10 + speedAbs * 0.4)) * 1.4 : 0;
        ry = this.trackY + bounce;
        const accel = this.sample?.accel ?? 0;
        if (accel > 2) rAngle = -5;
        else if (accel < -2) rAngle = 4;
        else rAngle = 0;
      }
      this.rover.setPosition(rx, ry);
      this.rover.setAngle(rAngle);
      this.rover.setFlipX(speed < -0.5);
      if (!inLoop && Math.abs(speed) > 4 && Math.random() < Math.min(0.65, Math.abs(speed) / 35)) {
        const dir = speed >= 0 ? -1 : 1;
        this.dustPuffs.push({
          x: rx + dir * 24,
          y: this.trackY - 4,
          vx: dir * (18 + Math.random() * 25),
          vy: -12 - Math.random() * 18,
          r: 3 + Math.random() * 4,
          alpha: 0.55,
          color: this.sample?.activeSegment === "accel" ? 16096779 : 14076856
        });
      }
      for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
        const p = this.dustPuffs[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 5 * dt;
        p.alpha -= 1.25 * dt;
        if (p.alpha <= 0) {
          this.dustPuffs.splice(i, 1);
          continue;
        }
        this.fxGfx.fillStyle(p.color, p.alpha);
        this.fxGfx.fillCircle(p.x, p.y, p.r);
      }
      const droneDist = this.targetDroneDist !== null ? this.targetDroneDist : dist;
      const droneX = this.distToX(droneDist);
      const droneY = Math.max(36, this.trackY * 0.34) + Math.sin(this.bobTimer * 3.2) * 4;
      this.drone.setPosition(droneX, droneY);
      this.drone.setAngle(0);
      this.drone.setFlipX(speed < -0.5);
      const coneHalfW = this.mission?.droneFollowsTarget ? 38 : 26;
      const inSpotlight = Math.abs(rx - droneX) <= coneHalfW + 14;
      this.fxGfx.fillStyle(inSpotlight ? 16707722 : 15680580, this.mission?.droneFollowsTarget ? 0.16 : 0.08);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(droneX, droneY + 12);
      this.fxGfx.lineTo(droneX - coneHalfW, this.trackY);
      this.fxGfx.lineTo(droneX + coneHalfW, this.trackY);
      this.fxGfx.closePath();
      this.fxGfx.fillPath();
      if (this.mission?.headwind) {
        const hw = this.mission.headwind;
        const x1 = this.distToX(hw.startDist);
        const x2 = this.distToX(hw.endDist);
        const activeTime = !this.isDemoMode && this.sample !== null && this.sample.t >= hw.startTime && this.sample.t <= hw.endTime;
        this.fxGfx.fillStyle(2397833, activeTime ? 0.14 : 0.05);
        this.fxGfx.fillRect(x1, this.trackY - 120, x2 - x1, 120);
        if (activeTime || inWind) {
          this.fxGfx.lineStyle(2, 6220500, 0.72);
          for (const ws of this.windStreaks) {
            ws.x -= ws.speed * dt / Math.max(80, x2 - x1);
            if (ws.x < 0) {
              ws.x = 1;
              ws.y = Math.random();
            }
            const sx = x1 + ws.x * (x2 - x1);
            const sy = this.trackY - 14 - ws.y * 96;
            this.fxGfx.lineBetween(sx, sy, Math.max(x1, sx - ws.len), sy);
          }
        }
      }
      if (!this.isDemoMode && !inLoop && Math.abs(speed) >= 0.8) {
        const arrowLen = import_phaser.default.Math.Clamp(speed * 2.1, -68, 68);
        const ax0 = rx;
        const ay0 = ry - this.rover.displayHeight * 0.55;
        const ax1 = ax0 + arrowLen;
        const arrowColor = speed > 0 ? 3003583 : 15030596;
        this.fxGfx.lineStyle(3, arrowColor, 0.95);
        this.fxGfx.lineBetween(ax0, ay0, ax1, ay0);
        const dir = Math.sign(arrowLen);
        this.fxGfx.fillStyle(arrowColor, 0.95);
        this.fxGfx.fillTriangle(
          ax1 + dir * 7,
          ay0,
          ax1 - dir * 3,
          ay0 - 5,
          ax1 - dir * 3,
          ay0 + 5
        );
      }
      this.statusBg.clear();
      if (!this.isDemoMode) {
        const badgeX = import_phaser.default.Math.Clamp(rx, 88, this.scale.width - 88);
        const badgeY = Math.max(24, ry - this.rover.displayHeight - 18);
        this.statusText.setText(statusTag).setPosition(badgeX, badgeY).setVisible(true);
        const bw = this.statusText.width + 14;
        const bh = 20;
        const pillColor = statusTag.includes("STOPPED") ? 4674921 : statusTag.includes("STALLED") || statusTag.includes("REVERSING") ? 12131356 : statusTag.includes("WIND") ? 1013358 : statusTag.includes("ACCEL") || statusTag.includes("LOOP") ? 11817737 : 1975857;
        this.statusBg.fillStyle(pillColor, 0.9);
        this.statusBg.fillRoundedRect(badgeX - bw * 0.5, badgeY - bh * 0.5, bw, bh, 5);
      } else {
        this.statusText.setVisible(false);
      }
    }
  };

  // src/ui/GraphTimeline.ts
  var GraphTimeline = class {
    canvas;
    ctx;
    callbacks;
    mission;
    segments = [];
    sim;
    mode = "distance";
    currentTime = 0;
    selectedSlot = 0;
    // Plot geometry in CSS pixels
    width = 600;
    height = 220;
    padLeft = 56;
    padRight = 22;
    padTop = 22;
    padBottom = 32;
    // Pointer interaction state
    dragMode = "none";
    sketchSlot = 0;
    sketchStartT = 0;
    sketchStartY = 0;
    sketchPoints = [];
    resizeObserver;
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable for GraphTimeline");
      this.ctx = ctx;
      this.callbacks = callbacks;
      this.resizeObserver = new ResizeObserver(() => this.resize());
      if (canvas.parentElement) {
        this.resizeObserver.observe(canvas.parentElement);
      }
      this.bindPointerEvents();
      this.resize();
    }
    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(240, rect.width);
      this.height = Math.max(120, rect.height);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.mission && this.sim) {
        this.render();
      }
    }
    setData(mission, segments, sim, mode, currentTime, selectedSlot) {
      this.mission = mission;
      this.segments = segments;
      this.sim = sim;
      this.mode = mode;
      this.currentTime = currentTime;
      this.selectedSlot = selectedSlot;
      this.render();
    }
    get plotW() {
      return Math.max(80, this.width - this.padLeft - this.padRight);
    }
    get plotH() {
      return Math.max(60, this.height - this.padTop - this.padBottom);
    }
    timeToX(t) {
      const total = this.mission.slotCount * this.mission.slotDuration;
      return this.padLeft + t / total * this.plotW;
    }
    xToTime(x) {
      const total = this.mission.slotCount * this.mission.slotDuration;
      const frac = Math.max(0, Math.min(1, (x - this.padLeft) / this.plotW));
      return frac * total;
    }
    valToY(val) {
      if (this.mode === "distance") {
        const frac = Math.max(0, Math.min(1, val / STAGE_MAX_DIST));
        return this.padTop + (1 - frac) * this.plotH;
      } else {
        const minV = -20;
        const maxV = 35;
        const frac = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)));
        return this.padTop + (1 - frac) * this.plotH;
      }
    }
    yToDist(y) {
      const frac = 1 - (y - this.padTop) / this.plotH;
      return Math.max(0, Math.min(STAGE_MAX_DIST, frac * STAGE_MAX_DIST));
    }
    bindPointerEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (!this.mission) return;
        this.canvas.setPointerCapture(e.pointerId);
        const { x, y } = getPos(e);
        const playheadX = this.timeToX(this.currentTime);
        if (Math.abs(x - playheadX) < 16 || y < this.padTop + 14) {
          this.dragMode = "scrub";
          this.callbacks.onScrubTime(this.xToTime(x));
          return;
        }
        const t = this.xToTime(x);
        const slot = Math.min(
          this.mission.slotCount - 1,
          Math.max(0, Math.floor(t / this.mission.slotDuration))
        );
        this.callbacks.onSelectSlot(slot);
        this.dragMode = "sketch";
        this.sketchSlot = slot;
        this.sketchStartT = t;
        this.sketchStartY = y;
        this.sketchPoints = [{ x, y }];
        this.render();
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.dragMode === "none") return;
        const { x, y } = getPos(e);
        if (this.dragMode === "scrub") {
          this.callbacks.onScrubTime(this.xToTime(x));
        } else if (this.dragMode === "sketch") {
          this.sketchPoints.push({ x, y });
          this.render();
        }
      });
      const finishDrag = (e) => {
        if (this.dragMode === "none") return;
        if (this.dragMode === "sketch" && this.sketchPoints.length >= 2) {
          const first = this.sketchPoints[0];
          const last = this.sketchPoints[this.sketchPoints.length - 1];
          const dragDistPx = Math.hypot(last.x - first.x, last.y - first.y);
          if (dragDistPx > 22 && this.mode === "distance") {
            const d0 = this.yToDist(first.y);
            const d1 = this.yToDist(last.y);
            const midPt = this.sketchPoints[Math.floor(this.sketchPoints.length / 2)];
            const dMid = this.yToDist(midPt.y);
            const linearMid = (d0 + d1) * 0.5;
            const segType = classifySketchDrag(d1 - d0, dMid - linearMid);
            this.callbacks.onSketchSegment(this.sketchSlot, segType);
          } else if (dragDistPx <= 10) {
            void this.sketchStartT;
            void this.sketchStartY;
          }
        }
        this.dragMode = "none";
        this.sketchPoints = [];
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
        }
        this.render();
      };
      this.canvas.addEventListener("pointerup", finishDrag);
      this.canvas.addEventListener("pointercancel", finishDrag);
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const totalT = this.mission.slotCount * this.mission.slotDuration;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f6f0e4";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < this.mission.slotCount; i++) {
        const x0 = this.timeToX(i * this.mission.slotDuration);
        const x1 = this.timeToX((i + 1) * this.mission.slotDuration);
        if (i === this.selectedSlot) {
          ctx.fillStyle = "rgba(226, 157, 34, 0.14)";
          ctx.fillRect(x0, this.padTop, x1 - x0, this.plotH);
        } else if (i % 2 === 1) {
          ctx.fillStyle = "rgba(30, 38, 49, 0.03)";
          ctx.fillRect(x0, this.padTop, x1 - x0, this.plotH);
        }
      }
      if (this.mission.headwind) {
        const hw = this.mission.headwind;
        const hx0 = this.timeToX(hw.startTime);
        const hx1 = this.timeToX(hw.endTime);
        ctx.fillStyle = "rgba(36, 150, 137, 0.14)";
        ctx.fillRect(hx0, this.padTop, hx1 - hx0, this.plotH);
        ctx.fillStyle = "#0f766e";
        ctx.font = "bold 10px SpaceMono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`HEADWIND -${hw.dragSpeed} m/s`, (hx0 + hx1) * 0.5, this.padTop + 12);
      }
      if (this.mission.stuntLoop) {
        const lp = this.mission.stuntLoop;
        if (this.mode === "distance") {
          const yTop = this.valToY(lp.endDist);
          const yBot = this.valToY(lp.startDist);
          ctx.fillStyle = "rgba(226, 157, 34, 0.14)";
          ctx.fillRect(this.padLeft, yTop, this.plotW, yBot - yTop);
          ctx.fillStyle = "#b45309";
          ctx.font = "bold 10px SpaceMono, monospace";
          ctx.textAlign = "right";
          ctx.fillText(`LOOP ZONE (${lp.startDist}\u2013${lp.endDist}m)`, this.padLeft + this.plotW - 6, yTop + 12);
        } else {
          const yMin = this.valToY(lp.minEntrySpeed);
          ctx.save();
          ctx.strokeStyle = "#b45309";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(this.padLeft, yMin);
          ctx.lineTo(this.padLeft + this.plotW, yMin);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = "#b45309";
          ctx.font = "bold 10px SpaceMono, monospace";
          ctx.textAlign = "right";
          ctx.fillText(`MIN LOOP SPEED ${lp.minEntrySpeed} m/s`, this.padLeft + this.plotW - 6, yMin - 4);
        }
      }
      ctx.strokeStyle = "rgba(30, 38, 49, 0.12)";
      ctx.lineWidth = 1;
      const yTicks = this.mode === "distance" ? [0, 20, 40, 60, 80, 100] : [-20, -10, 0, 10, 20, 30];
      ctx.font = "10px SpaceMono, monospace";
      ctx.fillStyle = "#475569";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const val of yTicks) {
        const y = this.valToY(val);
        ctx.beginPath();
        ctx.moveTo(this.padLeft, y);
        ctx.lineTo(this.padLeft + this.plotW, y);
        ctx.stroke();
        ctx.fillText(`${val}`, this.padLeft - 7, y);
      }
      if (this.mode === "speed") {
        const y0 = this.valToY(0);
        ctx.strokeStyle = "rgba(30, 38, 49, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.padLeft, y0);
        ctx.lineTo(this.padLeft + this.plotW, y0);
        ctx.stroke();
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let t = 0; t <= totalT; t += 1) {
        const x = this.timeToX(t);
        const isSlot = t % this.mission.slotDuration === 0;
        ctx.strokeStyle = isSlot ? "rgba(30, 38, 49, 0.22)" : "rgba(30, 38, 49, 0.08)";
        ctx.lineWidth = isSlot ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, this.padTop);
        ctx.lineTo(x, this.padTop + this.plotH);
        ctx.stroke();
        if (isSlot) {
          ctx.fillStyle = "#334155";
          ctx.fillText(`${t}s`, x, this.padTop + this.plotH + 6);
        }
      }
      ctx.strokeStyle = "#1e2631";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.padLeft, this.padTop);
      ctx.lineTo(this.padLeft, this.padTop + this.plotH);
      ctx.lineTo(this.padLeft + this.plotW, this.padTop + this.plotH);
      ctx.stroke();
      ctx.save();
      ctx.fillStyle = "#1e2631";
      ctx.font = "bold 11px ChakraPetch, sans-serif";
      ctx.textAlign = "center";
      ctx.translate(14, this.padTop + this.plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(this.mode === "distance" ? "DISTANCE (m)" : "SPEED (m/s)", 0, 0);
      ctx.restore();
      ctx.fillStyle = "#1e2631";
      ctx.font = "bold 11px ChakraPetch, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText("TIME (s)", this.padLeft + this.plotW, h - 3);
      if (this.mission.targetSegments) {
        ctx.save();
        ctx.strokeStyle = "rgba(82, 98, 184, 0.45)";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        const steps = 120;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps * totalT;
          const p = evalPlannedAt(
            this.mission.targetSegments,
            this.mission.initialDistance,
            this.mission.slotDuration,
            t
          );
          const px2 = this.timeToX(t);
          const py2 = this.valToY(this.mode === "distance" ? p.dist : p.speed);
          if (i === 0) ctx.moveTo(px2, py2);
          else ctx.lineTo(px2, py2);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (this.mode === "distance") {
        for (const cp of this.mission.checkpoints) {
          const cx = this.timeToX(cp.time);
          const cy = this.valToY(cp.distance);
          ctx.fillStyle = "#f6f0e4";
          ctx.strokeStyle = "#5262b8";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      for (let i = 0; i < this.mission.slotCount; i++) {
        const seg = this.segments[i];
        const t0 = i * this.mission.slotDuration;
        const t1 = (i + 1) * this.mission.slotDuration;
        if (!seg) {
          const midX2 = this.timeToX(t0 + this.mission.slotDuration * 0.5);
          ctx.fillStyle = i === this.selectedSlot ? "#b45309" : "rgba(71, 85, 105, 0.5)";
          ctx.font = "bold 11px ChakraPetch, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`Slot ${i + 1}`, midX2, this.padTop + this.plotH * 0.5);
          continue;
        }
        const meta = SEGMENT_CATALOG[seg];
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        const subSteps = 24;
        for (let s = 0; s <= subSteps; s++) {
          const frac = s / subSteps;
          const t = t0 + Math.min(this.mission.slotDuration - 1e-3, Math.max(1e-3, frac * this.mission.slotDuration));
          const p = evalPlannedAt(
            this.segments,
            this.mission.initialDistance,
            this.mission.slotDuration,
            t
          );
          const px2 = this.timeToX(t0 + frac * this.mission.slotDuration);
          const py2 = this.valToY(this.mode === "distance" ? p.dist : p.speed);
          if (s === 0) ctx.moveTo(px2, py2);
          else ctx.lineTo(px2, py2);
        }
        ctx.stroke();
        const midX = this.timeToX((t0 + t1) * 0.5);
        ctx.fillStyle = meta.color;
        ctx.font = "bold 10px SpaceMono, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(meta.shortLabel, midX, this.padTop + 4);
      }
      if (this.mission.headwind || this.sim.loopStalled) {
        ctx.save();
        ctx.strokeStyle = "#e55944";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        this.sim.samples.forEach((smp, idx) => {
          if (idx % 2 !== 0 && idx !== this.sim.samples.length - 1) return;
          const px2 = this.timeToX(smp.t);
          const py2 = this.valToY(this.mode === "distance" ? smp.actualDist : smp.actualSpeed);
          if (idx === 0) ctx.moveTo(px2, py2);
          else ctx.lineTo(px2, py2);
        });
        ctx.stroke();
        ctx.restore();
      }
      if (this.dragMode === "sketch" && this.sketchPoints.length > 1) {
        ctx.save();
        ctx.strokeStyle = "#e55944";
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        this.sketchPoints.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }
      const active = sampleAtTime(this.sim, this.currentTime);
      const px = this.timeToX(this.currentTime);
      const py = this.valToY(this.mode === "distance" ? active.actualDist : active.actualSpeed);
      ctx.strokeStyle = "#e55944";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, this.padTop - 4);
      ctx.lineTo(px, this.padTop + this.plotH);
      ctx.stroke();
      ctx.fillStyle = "#e55944";
      ctx.beginPath();
      ctx.moveTo(px - 8, this.padTop - 10);
      ctx.lineTo(px + 8, this.padTop - 10);
      ctx.lineTo(px + 8, this.padTop - 2);
      ctx.lineTo(px, this.padTop + 5);
      ctx.lineTo(px - 8, this.padTop - 2);
      ctx.closePath();
      ctx.fill();
      if (this.mode === "distance") {
        const dtSpan = 0.55;
        const tA = Math.max(0, this.currentTime - dtSpan);
        const tB = Math.min(totalT, this.currentTime + dtSpan);
        const dA = active.actualDist + active.actualSpeed * (tA - this.currentTime);
        const dB = active.actualDist + active.actualSpeed * (tB - this.currentTime);
        ctx.save();
        ctx.strokeStyle = "#5262b8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(this.timeToX(tA), this.valToY(dA));
        ctx.lineTo(this.timeToX(tB), this.valToY(dB));
        ctx.stroke();
        ctx.restore();
        const slopeLabel = `slope = ${active.actualSpeed >= 0 ? "+" : ""}${active.actualSpeed.toFixed(1)} m/s`;
        const chipX = px + 95 > this.width - 10 ? px - 120 : px + 10;
        const chipY = Math.max(this.padTop + 18, Math.min(this.padTop + this.plotH - 22, py - 18));
        ctx.fillStyle = "rgba(30, 38, 49, 0.9)";
        ctx.fillRect(chipX, chipY, 114, 18);
        ctx.fillStyle = "#f6f0e4";
        ctx.font = "bold 10px SpaceMono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(slopeLabel, chipX + 5, chipY + 9);
      }
      ctx.fillStyle = "#e55944";
      ctx.strokeStyle = "#f6f0e4";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    destroy() {
      this.resizeObserver.disconnect();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedIds: [],
    bestStars: {},
    lastMissionId: MISSIONS[0].id
  };
  function segmentMiniSvg(type, color) {
    let path = "M 3 16 L 31 4";
    switch (type) {
      case "steady":
        path = "M 3 15 L 31 6";
        break;
      case "sprint":
        path = "M 6 17 L 28 3";
        break;
      case "pause":
        path = "M 3 10 L 31 10";
        break;
      case "reverse":
        path = "M 3 4 L 31 16";
        break;
      case "accel":
        path = "M 3 17 Q 20 17 31 3";
        break;
      case "decel":
        path = "M 3 17 Q 14 3 31 3";
        break;
    }
    return `<svg class="seg-svg" viewBox="0 0 34 20" aria-hidden="true">
    <line x1="2" y1="18" x2="32" y2="18" stroke="#cfc2ab" stroke-width="1"/>
    <path d="${path}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
  }
  var KineticStoryboardApp = class {
    audio = new StudioAudio();
    stageScene = new StageScene();
    phaserGame;
    graph;
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    mission = MISSIONS[0];
    segments = [];
    sim;
    graphMode = "distance";
    selectedSlot = 0;
    currentTime = 0;
    isPlaying = false;
    isPaused = false;
    lastRafMs = 0;
    rafId = 0;
    gamepadPrevButtons = [];
    // DOM references
    titleOverlay = document.getElementById("title-overlay");
    startCta = document.getElementById("start-cta");
    missionSelect = document.getElementById("mission-select");
    objectivePill = document.getElementById("objective-pill");
    hudTime = document.getElementById("hud-time");
    hudDist = document.getElementById("hud-dist");
    hudSpeed = document.getElementById("hud-speed");
    muteBtn = document.getElementById("mute-btn");
    modeDistBtn = document.getElementById("mode-distance");
    modeSpeedBtn = document.getElementById("mode-speed");
    playBtn = document.getElementById("btn-play");
    rewindBtn = document.getElementById("btn-rewind");
    undoBtn = document.getElementById("btn-undo");
    clearBtn = document.getElementById("btn-clear");
    slotIndicator = document.getElementById("slot-indicator");
    segmentGrid = document.getElementById("segment-grid");
    resultBanner = document.getElementById("result-banner");
    resultTitle = document.getElementById("result-title");
    resultDesc = document.getElementById("result-desc");
    resultRetry = document.getElementById("result-retry");
    resultNext = document.getElementById("result-next");
    async init() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const rawSave = await loadState("kinetic_storyboard_save", DEFAULT_SAVE);
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        ...rawSave,
        completedIds: Array.isArray(rawSave?.completedIds) ? rawSave.completedIds : [],
        bestStars: rawSave?.bestStars && typeof rawSave.bestStars === "object" ? rawSave.bestStars : {}
      };
      registerAutoSave(() => this.save, {
        intervalMs: 12e3,
        key: "kinetic_storyboard_save"
      });
      void this.audio.preload();
      this.buildMissionDropdown();
      this.buildSegmentPalette();
      this.bindUiEvents();
      const graphCanvas = document.getElementById("graph-canvas");
      this.graph = new GraphTimeline(graphCanvas, {
        onSelectSlot: (slot) => {
          this.audio.unlockAndStartBgm();
          this.selectedSlot = slot;
          this.audio.playTick();
          this.syncAllViews();
        },
        onScrubTime: (t) => {
          this.audio.unlockAndStartBgm();
          this.isPlaying = false;
          this.currentTime = Math.max(0, Math.min(this.totalDuration, t));
          this.hideResult();
          this.syncAllViews();
        },
        onSketchSegment: (slot, type) => {
          this.audio.unlockAndStartBgm();
          this.placeSegmentAt(slot, type);
        }
      });
      this.loadMission(MISSIONS[0].id);
      const stageContainer = document.getElementById("stage-container");
      this.stageScene.setReadyCallback(() => {
        this.stageScene.setMission(this.mission);
        this.stageScene.setDemoMode(this.screen === "title");
        this.syncAllViews();
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: stageContainer,
        width: stageContainer.clientWidth || 960,
        height: stageContainer.clientHeight || 300,
        backgroundColor: "#222933",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.stageScene]
      });
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.registerWindowHandle();
      this.lastRafMs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastRafMs) / 1e3));
        this.lastRafMs = now;
        if (!this.isPaused) {
          this.step(dt);
          this.pollGamepad();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    get totalDuration() {
      return this.mission.slotCount * this.mission.slotDuration;
    }
    buildMissionDropdown() {
      this.missionSelect.innerHTML = "";
      for (const m of MISSIONS) {
        const opt = document.createElement("option");
        opt.value = m.id;
        const stars = this.save.bestStars[m.id] ?? 0;
        const starMark = stars > 0 ? ` ${"\u2605".repeat(stars)}` : "";
        opt.textContent = `${m.takeLabel}: ${m.title}${starMark}`;
        this.missionSelect.appendChild(opt);
      }
      this.missionSelect.value = this.mission.id;
    }
    buildSegmentPalette() {
      this.segmentGrid.innerHTML = "";
      for (const type of SEGMENT_ORDER) {
        const meta = SEGMENT_CATALOG[type];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `seg-card ${meta.cardClass}`;
        btn.title = meta.description;
        btn.innerHTML = `
        <div class="seg-top">
          <span class="seg-name">${meta.label}</span>
          <span class="seg-tag">${meta.kind}</span>
        </div>
        <div class="seg-meta">
          <span class="seg-slope">${meta.slopeHint}</span>
          ${segmentMiniSvg(type, meta.color)}
        </div>
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.placeSegmentAt(this.selectedSlot, type);
        });
        this.segmentGrid.appendChild(btn);
      }
    }
    bindUiEvents() {
      const startNow = () => {
        if (this.screen !== "title") return;
        this.audio.unlockAndStartBgm();
        this.audio.playClapper();
        this.startGame();
      };
      this.startCta.addEventListener("click", startNow);
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) startNow();
      });
      this.missionSelect.addEventListener("change", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        this.loadMission(this.missionSelect.value);
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "MUTED" : "SFX ON";
      });
      this.modeDistBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        this.setGraphMode("distance");
      });
      this.modeSpeedBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        this.setGraphMode("speed");
      });
      this.playBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.isPlaying) {
          this.isPlaying = false;
          this.audio.updateMotor(0, false);
          this.syncAllViews();
        } else {
          this.playTimeline();
        }
      });
      this.rewindBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        this.rewindTimeline();
      });
      this.undoBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playErase();
        for (let i = this.segments.length - 1; i >= 0; i--) {
          if (this.segments[i] !== null) {
            this.segments[i] = null;
            this.selectedSlot = i;
            break;
          }
        }
        this.recomputeSim();
      });
      this.clearBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playErase();
        this.segments = Array(this.mission.slotCount).fill(null);
        this.selectedSlot = 0;
        this.currentTime = 0;
        this.isPlaying = false;
        this.hideResult();
        this.recomputeSim();
      });
      this.resultRetry.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        this.rewindTimeline();
      });
      this.resultNext.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playTick();
        const idx = MISSIONS.findIndex((m) => m.id === this.mission.id);
        const next = MISSIONS[(idx + 1) % MISSIONS.length];
        this.loadMission(next.id);
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          startNow();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.target instanceof HTMLSelectElement) return;
        if (e.code === "Space") {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          if (this.isPlaying) {
            this.isPlaying = false;
            this.audio.updateMotor(0, false);
            this.syncAllViews();
          } else {
            this.playTimeline();
          }
        } else if (e.code === "KeyR") {
          this.rewindTimeline();
        } else if (e.code === "Tab") {
          e.preventDefault();
          this.setGraphMode(this.graphMode === "distance" ? "speed" : "distance");
        } else if (e.code === "ArrowLeft") {
          this.selectedSlot = Math.max(0, this.selectedSlot - 1);
          this.syncAllViews();
        } else if (e.code === "ArrowRight") {
          this.selectedSlot = Math.min(this.mission.slotCount - 1, this.selectedSlot + 1);
          this.syncAllViews();
        } else if (e.key >= "1" && e.key <= "6") {
          const seg = SEGMENT_ORDER[Number(e.key) - 1];
          if (seg) this.placeSegmentAt(this.selectedSlot, seg);
        }
      });
    }
    pollGamepad() {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx) => pressed(idx) && !this.gamepadPrevButtons[idx];
      if (this.screen === "title") {
        if (justPressed(0) || justPressed(9)) {
          this.audio.unlockAndStartBgm();
          this.startGame();
        }
      } else if (this.screen === "playing") {
        if (justPressed(14)) {
          this.selectedSlot = Math.max(0, this.selectedSlot - 1);
          this.syncAllViews();
        }
        if (justPressed(15)) {
          this.selectedSlot = Math.min(this.mission.slotCount - 1, this.selectedSlot + 1);
          this.syncAllViews();
        }
        if (justPressed(0) || justPressed(9)) {
          if (this.isPlaying) {
            this.isPlaying = false;
          } else {
            this.playTimeline();
          }
          this.syncAllViews();
        }
        if (justPressed(1)) {
          this.rewindTimeline();
        }
        if (justPressed(3)) {
          this.setGraphMode(this.graphMode === "distance" ? "speed" : "distance");
        }
      }
      this.gamepadPrevButtons = pad.buttons.map((b) => b.pressed);
    }
    startGame() {
      this.screen = "playing";
      document.body.classList.remove("on-title");
      this.titleOverlay.classList.add("hidden");
      this.stageScene.setDemoMode(false);
      this.syncAllViews();
    }
    loadMission(id) {
      this.mission = getMissionById(id);
      this.missionSelect.value = this.mission.id;
      this.objectivePill.textContent = this.mission.objective;
      this.objectivePill.title = this.mission.directorTip;
      this.segments = Array(this.mission.slotCount).fill(null);
      if (this.mission.starterSegments) {
        this.mission.starterSegments.forEach((s, idx) => {
          if (idx < this.segments.length) this.segments[idx] = s;
        });
      }
      const firstEmpty = this.segments.findIndex((s) => s === null);
      this.selectedSlot = firstEmpty >= 0 ? firstEmpty : 0;
      this.currentTime = 0;
      this.isPlaying = false;
      this.hideResult();
      this.stageScene.setMission(this.mission);
      this.recomputeSim();
    }
    setGraphMode(mode) {
      this.graphMode = mode;
      this.modeDistBtn.classList.toggle("active", mode === "distance");
      this.modeSpeedBtn.classList.toggle("active", mode === "speed");
      this.modeDistBtn.setAttribute("aria-selected", String(mode === "distance"));
      this.modeSpeedBtn.setAttribute("aria-selected", String(mode === "speed"));
      this.syncAllViews();
    }
    placeSegmentAt(slot, type) {
      if (slot < 0 || slot >= this.mission.slotCount) return;
      this.segments[slot] = type;
      this.audio.playSnap(0.92 + slot * 0.05);
      this.hideResult();
      this.isPlaying = false;
      const nextEmpty = this.segments.findIndex((s, i) => i > slot && s === null);
      if (nextEmpty >= 0) {
        this.selectedSlot = nextEmpty;
      } else if (slot < this.mission.slotCount - 1) {
        this.selectedSlot = slot + 1;
      }
      this.recomputeSim();
    }
    playTimeline() {
      this.hideResult();
      if (this.currentTime >= this.totalDuration - 0.05) {
        this.currentTime = 0;
      }
      this.isPlaying = true;
      this.audio.playClapper();
      this.syncAllViews();
    }
    rewindTimeline() {
      this.isPlaying = false;
      this.currentTime = 0;
      this.audio.updateMotor(0, false);
      this.hideResult();
      this.syncAllViews();
    }
    recomputeSim() {
      this.sim = simulateTimeline(this.mission, this.segments);
      this.syncAllViews();
    }
    step(dt) {
      if (!this.isPlaying) {
        this.audio.updateMotor(0, false);
        return;
      }
      this.currentTime += dt;
      if (this.currentTime >= this.totalDuration) {
        this.currentTime = this.totalDuration;
        this.isPlaying = false;
        this.audio.updateMotor(0, false);
        this.syncAllViews();
        this.onPlaybackFinished();
        return;
      }
      const active = sampleAtTime(this.sim, this.currentTime);
      this.audio.updateMotor(active.actualSpeed, true);
      this.syncAllViews();
    }
    onPlaybackFinished() {
      const res = evaluateMission(this.mission, this.sim, this.segments);
      this.resultBanner.classList.remove("pass", "fail");
      this.resultBanner.classList.add("visible", res.passed ? "pass" : "fail");
      this.resultTitle.textContent = res.headline;
      this.resultDesc.textContent = res.feedback;
      const isLast = MISSIONS[MISSIONS.length - 1].id === this.mission.id;
      this.resultNext.style.display = res.passed && !isLast ? "inline-flex" : "none";
      if (res.passed) {
        this.audio.playSuccess();
        if (this.mission.category !== "sandbox") {
          if (!this.save.completedIds.includes(this.mission.id)) {
            this.save.completedIds.push(this.mission.id);
          }
          const prev = this.save.bestStars[this.mission.id] ?? 0;
          this.save.bestStars[this.mission.id] = Math.max(prev, res.stars);
          this.save.lastMissionId = this.mission.id;
          void saveState("kinetic_storyboard_save", this.save);
          this.buildMissionDropdown();
        }
      } else {
        this.audio.playRetake();
      }
    }
    hideResult() {
      this.resultBanner.classList.remove("visible", "pass", "fail");
    }
    syncAllViews() {
      const active = sampleAtTime(this.sim, this.currentTime);
      this.hudTime.textContent = `${this.currentTime.toFixed(1)}s`;
      this.hudDist.textContent = `${Math.round(active.actualDist)}m`;
      const vSign = active.actualSpeed > 0.1 ? "+" : "";
      this.hudSpeed.textContent = `${vSign}${active.actualSpeed.toFixed(0)} m/s`;
      this.playBtn.textContent = this.isPlaying ? "\u23F8 PAUSE" : "\u25B6 ACTION";
      this.playBtn.classList.toggle("playing", this.isPlaying);
      this.slotIndicator.textContent = `Slot ${this.selectedSlot + 1} / ${this.mission.slotCount}`;
      let targetDroneDist = null;
      if (this.mission.droneFollowsTarget && this.mission.targetSegments) {
        targetDroneDist = evalPlannedAt(
          this.mission.targetSegments,
          this.mission.initialDistance,
          this.mission.slotDuration,
          this.currentTime
        ).dist;
      }
      this.stageScene.updateSample(active, targetDroneDist);
      this.graph.setData(
        this.mission,
        this.segments,
        this.sim,
        this.graphMode,
        this.currentTime,
        this.selectedSlot
      );
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          const active = sampleAtTime(self.sim, self.currentTime);
          const totalStars = Object.values(self.save.bestStars).reduce((a, b) => a + b, 0);
          return {
            screen: self.screen,
            score: totalStars * 100 + self.save.completedIds.length * 50,
            lives: 3,
            missionId: self.mission.id,
            graphMode: self.graphMode,
            isPlaying: self.isPlaying,
            currentTime: Number(self.currentTime.toFixed(2)),
            totalDuration: self.totalDuration,
            segments: [...self.segments],
            selectedSlot: self.selectedSlot,
            completedCount: self.save.completedIds.length,
            player: {
              distance: Number(active.actualDist.toFixed(2)),
              speed: Number(active.actualSpeed.toFixed(2)),
              inLoop: active.inLoop,
              loopStalled: active.loopStalled,
              inWind: active.inWind
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds / 0.02));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.isPaused = true;
        },
        resume() {
          self.isPaused = false;
        },
        startGame() {
          self.startGame();
        },
        loadMission(id) {
          self.loadMission(id);
        },
        setSegments(segs) {
          self.segments = Array(self.mission.slotCount).fill(null).map((_, i) => segs[i] ?? null);
          self.recomputeSim();
        },
        setGraphMode(mode) {
          self.setGraphMode(mode);
        },
        playTimeline() {
          self.playTimeline();
        },
        rewindTimeline() {
          self.rewindTimeline();
        }
      };
      window.game = handle;
    }
    destroy() {
      cancelAnimationFrame(this.rafId);
      this.graph.destroy();
      this.audio.dispose();
      this.phaserGame.destroy(true);
    }
  };
  var app = new KineticStoryboardApp();
  void app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWZhZ3JLdi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvbWlzc2lvbnMudHMiLCAiLi4vc3JjL21hdGgvbW90aW9uTW9kZWwudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc3R1ZGlvQXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9TdGFnZVNjZW5lLnRzIiwgIi4uL3NyYy91aS9HcmFwaFRpbWVsaW5lLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBHYW1lSGFuZGxlLFxuICBHcmFwaE1vZGUsXG4gIE1pc3Npb25EZWYsXG4gIFNhdmVEYXRhLFxuICBTZWdtZW50VHlwZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBNSVNTSU9OUywgZ2V0TWlzc2lvbkJ5SWQgfSBmcm9tICcuL2RhdGEvbWlzc2lvbnMnO1xuaW1wb3J0IHtcbiAgU0VHTUVOVF9DQVRBTE9HLFxuICBTRUdNRU5UX09SREVSLFxuICBUaW1lbGluZVNpbXVsYXRpb24sXG4gIGV2YWxQbGFubmVkQXQsXG4gIGV2YWx1YXRlTWlzc2lvbixcbiAgc2FtcGxlQXRUaW1lLFxuICBzaW11bGF0ZVRpbWVsaW5lLFxufSBmcm9tICcuL21hdGgvbW90aW9uTW9kZWwnO1xuaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvL3N0dWRpb0F1ZGlvJztcbmltcG9ydCB7IFN0YWdlU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9TdGFnZVNjZW5lJztcbmltcG9ydCB7IEdyYXBoVGltZWxpbmUgfSBmcm9tICcuL3VpL0dyYXBoVGltZWxpbmUnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRJZHM6IFtdLFxuICBiZXN0U3RhcnM6IHt9LFxuICBsYXN0TWlzc2lvbklkOiBNSVNTSU9OU1swXS5pZCxcbn07XG5cbmZ1bmN0aW9uIHNlZ21lbnRNaW5pU3ZnKHR5cGU6IFNlZ21lbnRUeXBlLCBjb2xvcjogc3RyaW5nKTogc3RyaW5nIHtcbiAgbGV0IHBhdGggPSAnTSAzIDE2IEwgMzEgNCc7XG4gIHN3aXRjaCAodHlwZSkge1xuICAgIGNhc2UgJ3N0ZWFkeSc6XG4gICAgICBwYXRoID0gJ00gMyAxNSBMIDMxIDYnO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSAnc3ByaW50JzpcbiAgICAgIHBhdGggPSAnTSA2IDE3IEwgMjggMyc7XG4gICAgICBicmVhaztcbiAgICBjYXNlICdwYXVzZSc6XG4gICAgICBwYXRoID0gJ00gMyAxMCBMIDMxIDEwJztcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgJ3JldmVyc2UnOlxuICAgICAgcGF0aCA9ICdNIDMgNCBMIDMxIDE2JztcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgJ2FjY2VsJzpcbiAgICAgIHBhdGggPSAnTSAzIDE3IFEgMjAgMTcgMzEgMyc7XG4gICAgICBicmVhaztcbiAgICBjYXNlICdkZWNlbCc6XG4gICAgICBwYXRoID0gJ00gMyAxNyBRIDE0IDMgMzEgMyc7XG4gICAgICBicmVhaztcbiAgfVxuICByZXR1cm4gYDxzdmcgY2xhc3M9XCJzZWctc3ZnXCIgdmlld0JveD1cIjAgMCAzNCAyMFwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgIDxsaW5lIHgxPVwiMlwiIHkxPVwiMThcIiB4Mj1cIjMyXCIgeTI9XCIxOFwiIHN0cm9rZT1cIiNjZmMyYWJcIiBzdHJva2Utd2lkdGg9XCIxXCIvPlxuICAgIDxwYXRoIGQ9XCIke3BhdGh9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIke2NvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjIuNlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+XG4gIDwvc3ZnPmA7XG59XG5cbmNsYXNzIEtpbmV0aWNTdG9yeWJvYXJkQXBwIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBTdHVkaW9BdWRpbygpO1xuICBwcml2YXRlIHN0YWdlU2NlbmUgPSBuZXcgU3RhZ2VTY2VuZSgpO1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBncmFwaCE6IEdyYXBoVGltZWxpbmU7XG5cbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIG1pc3Npb246IE1pc3Npb25EZWYgPSBNSVNTSU9OU1swXTtcbiAgcHJpdmF0ZSBzZWdtZW50czogKFNlZ21lbnRUeXBlIHwgbnVsbClbXSA9IFtdO1xuICBwcml2YXRlIHNpbSE6IFRpbWVsaW5lU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBncmFwaE1vZGU6IEdyYXBoTW9kZSA9ICdkaXN0YW5jZSc7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZFNsb3QgPSAwO1xuICBwcml2YXRlIGN1cnJlbnRUaW1lID0gMDtcbiAgcHJpdmF0ZSBpc1BsYXlpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RSYWZNcyA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGdhbWVwYWRQcmV2QnV0dG9uczogYm9vbGVhbltdID0gW107XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0Q3RhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWN0YScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25TZWxlY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1zZWxlY3QnKSBhcyBIVE1MU2VsZWN0RWxlbWVudDtcbiAgcHJpdmF0ZSBvYmplY3RpdmVQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29iamVjdGl2ZS1waWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGltZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZERpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRpc3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTcGVlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BlZWQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kZURpc3RCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kZS1kaXN0YW5jZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG1vZGVTcGVlZEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RlLXNwZWVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcGxheUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJld2luZEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmV3aW5kJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdW5kb0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdW5kbycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNsZWFyQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNsb3RJbmRpY2F0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xvdC1pbmRpY2F0b3InKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzZWdtZW50R3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZWdtZW50LWdyaWQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN1bHRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWJhbm5lcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWRlc2MnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN1bHRSZXRyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtcmV0cnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN1bHROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyBXYWl0IGZvciBvZmZsaW5lIHN0dWRpbyBmb250cyBzbyBjYW52YXMvUGhhc2VyIHRleHQgcmVuZGVycyBjcmlzcGx5XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlXG4gICAgfVxuXG4gICAgLy8gTG9hZCBzYXZlZCBwcm9ncmVzcyB2aWEgQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybVxuICAgIGNvbnN0IHJhd1NhdmUgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdraW5ldGljX3N0b3J5Ym9hcmRfc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gICAgdGhpcy5zYXZlID0ge1xuICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAuLi5yYXdTYXZlLFxuICAgICAgY29tcGxldGVkSWRzOiBBcnJheS5pc0FycmF5KHJhd1NhdmU/LmNvbXBsZXRlZElkcykgPyByYXdTYXZlLmNvbXBsZXRlZElkcyA6IFtdLFxuICAgICAgYmVzdFN0YXJzOlxuICAgICAgICByYXdTYXZlPy5iZXN0U3RhcnMgJiYgdHlwZW9mIHJhd1NhdmUuYmVzdFN0YXJzID09PSAnb2JqZWN0JyA/IHJhd1NhdmUuYmVzdFN0YXJzIDoge30sXG4gICAgfTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gdGhpcy5zYXZlLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICAgIGtleTogJ2tpbmV0aWNfc3Rvcnlib2FyZF9zYXZlJyxcbiAgICB9KTtcblxuICAgIC8vIFN0YXJ0IHByZWxvYWRpbmcgYXVkaW8gaW4gYmFja2dyb3VuZFxuICAgIHZvaWQgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICAvLyBCdWlsZCBVSSBjb250cm9sc1xuICAgIHRoaXMuYnVpbGRNaXNzaW9uRHJvcGRvd24oKTtcbiAgICB0aGlzLmJ1aWxkU2VnbWVudFBhbGV0dGUoKTtcbiAgICB0aGlzLmJpbmRVaUV2ZW50cygpO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBHcmFwaFRpbWVsaW5lXG4gICAgY29uc3QgZ3JhcGhDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JhcGgtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5ncmFwaCA9IG5ldyBHcmFwaFRpbWVsaW5lKGdyYXBoQ2FudmFzLCB7XG4gICAgICBvblNlbGVjdFNsb3Q6IChzbG90KSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFNsb3QgPSBzbG90O1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICB9LFxuICAgICAgb25TY3J1YlRpbWU6ICh0KSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5pc1BsYXlpbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jdXJyZW50VGltZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKHRoaXMudG90YWxEdXJhdGlvbiwgdCkpO1xuICAgICAgICB0aGlzLmhpZGVSZXN1bHQoKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgICAgIH0sXG4gICAgICBvblNrZXRjaFNlZ21lbnQ6IChzbG90LCB0eXBlKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5wbGFjZVNlZ21lbnRBdChzbG90LCB0eXBlKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICAvLyBMb2FkIGluaXRpYWwgbWlzc2lvbiAmIGNvbXB1dGUgc2ltdWxhdGlvbiBiZWZvcmUgUGhhc2VyIGJvb3RzXG4gICAgdGhpcy5sb2FkTWlzc2lvbihNSVNTSU9OU1swXS5pZCk7XG5cbiAgICAvLyBCb290IFBoYXNlciA0IExpdmUgTW90aW9uIFN0YWdlIGluc2lkZSAjc3RhZ2UtY29udGFpbmVyXG4gICAgY29uc3Qgc3RhZ2VDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtY29udGFpbmVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5zdGFnZVNjZW5lLnNldFJlYWR5Q2FsbGJhY2soKCkgPT4ge1xuICAgICAgdGhpcy5zdGFnZVNjZW5lLnNldE1pc3Npb24odGhpcy5taXNzaW9uKTtcbiAgICAgIHRoaXMuc3RhZ2VTY2VuZS5zZXREZW1vTW9kZSh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgICB0aGlzLnN5bmNBbGxWaWV3cygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiBzdGFnZUNvbnRhaW5lcixcbiAgICAgIHdpZHRoOiBzdGFnZUNvbnRhaW5lci5jbGllbnRXaWR0aCB8fCA5NjAsXG4gICAgICBoZWlnaHQ6IHN0YWdlQ29udGFpbmVyLmNsaWVudEhlaWdodCB8fCAzMDAsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMjIyOTMzJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zdGFnZVNjZW5lXSxcbiAgICB9KTtcblxuICAgIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICAgIHRoaXMucGhhc2VyR2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgLy8gU3RhcnQgbWFpbiBwbGF5YmFjayAvIGdhbWVwYWQgbG9vcFxuICAgIHRoaXMubGFzdFJhZk1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMCkpO1xuICAgICAgdGhpcy5sYXN0UmFmTXMgPSBub3c7XG4gICAgICBpZiAoIXRoaXMuaXNQYXVzZWQpIHtcbiAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgICAgfVxuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIGdldCB0b3RhbER1cmF0aW9uKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMubWlzc2lvbi5zbG90Q291bnQgKiB0aGlzLm1pc3Npb24uc2xvdER1cmF0aW9uO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZE1pc3Npb25Ecm9wZG93bigpOiB2b2lkIHtcbiAgICB0aGlzLm1pc3Npb25TZWxlY3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBtIG9mIE1JU1NJT05TKSB7XG4gICAgICBjb25zdCBvcHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdvcHRpb24nKTtcbiAgICAgIG9wdC52YWx1ZSA9IG0uaWQ7XG4gICAgICBjb25zdCBzdGFycyA9IHRoaXMuc2F2ZS5iZXN0U3RhcnNbbS5pZF0gPz8gMDtcbiAgICAgIGNvbnN0IHN0YXJNYXJrID0gc3RhcnMgPiAwID8gYCAkeydcdTI2MDUnLnJlcGVhdChzdGFycyl9YCA6ICcnO1xuICAgICAgb3B0LnRleHRDb250ZW50ID0gYCR7bS50YWtlTGFiZWx9OiAke20udGl0bGV9JHtzdGFyTWFya31gO1xuICAgICAgdGhpcy5taXNzaW9uU2VsZWN0LmFwcGVuZENoaWxkKG9wdCk7XG4gICAgfVxuICAgIHRoaXMubWlzc2lvblNlbGVjdC52YWx1ZSA9IHRoaXMubWlzc2lvbi5pZDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTZWdtZW50UGFsZXR0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNlZ21lbnRHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgdHlwZSBvZiBTRUdNRU5UX09SREVSKSB7XG4gICAgICBjb25zdCBtZXRhID0gU0VHTUVOVF9DQVRBTE9HW3R5cGVdO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBzZWctY2FyZCAke21ldGEuY2FyZENsYXNzfWA7XG4gICAgICBidG4udGl0bGUgPSBtZXRhLmRlc2NyaXB0aW9uO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInNlZy10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNlZy1uYW1lXCI+JHttZXRhLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNlZy10YWdcIj4ke21ldGEua2luZH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2VnLW1ldGFcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNlZy1zbG9wZVwiPiR7bWV0YS5zbG9wZUhpbnR9PC9zcGFuPlxuICAgICAgICAgICR7c2VnbWVudE1pbmlTdmcodHlwZSwgbWV0YS5jb2xvcil9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnBsYWNlU2VnbWVudEF0KHRoaXMuc2VsZWN0ZWRTbG90LCB0eXBlKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zZWdtZW50R3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFVpRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0Tm93ID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAndGl0bGUnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGFwcGVyKCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgIH07XG5cbiAgICB0aGlzLnN0YXJ0Q3RhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnROb3cpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy50aXRsZU92ZXJsYXkpIHN0YXJ0Tm93KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1pc3Npb25TZWxlY3QuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgdGhpcy5sb2FkTWlzc2lvbih0aGlzLm1pc3Npb25TZWxlY3QudmFsdWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RlRGlzdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2soKTtcbiAgICAgIHRoaXMuc2V0R3JhcGhNb2RlKCdkaXN0YW5jZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RlU3BlZWRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICB0aGlzLnNldEdyYXBoTW9kZSgnc3BlZWQnKTtcbiAgICB9KTtcblxuICAgIHRoaXMucGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLmlzUGxheWluZykge1xuICAgICAgICB0aGlzLmlzUGxheWluZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLmF1ZGlvLnVwZGF0ZU1vdG9yKDAsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucGxheVRpbWVsaW5lKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnJld2luZEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2soKTtcbiAgICAgIHRoaXMucmV3aW5kVGltZWxpbmUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudW5kb0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUVyYXNlKCk7XG4gICAgICBmb3IgKGxldCBpID0gdGhpcy5zZWdtZW50cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBpZiAodGhpcy5zZWdtZW50c1tpXSAhPT0gbnVsbCkge1xuICAgICAgICAgIHRoaXMuc2VnbWVudHNbaV0gPSBudWxsO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gaTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5yZWNvbXB1dGVTaW0oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2xlYXJCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcmFzZSgpO1xuICAgICAgdGhpcy5zZWdtZW50cyA9IEFycmF5KHRoaXMubWlzc2lvbi5zbG90Q291bnQpLmZpbGwobnVsbCk7XG4gICAgICB0aGlzLnNlbGVjdGVkU2xvdCA9IDA7XG4gICAgICB0aGlzLmN1cnJlbnRUaW1lID0gMDtcbiAgICAgIHRoaXMuaXNQbGF5aW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmhpZGVSZXN1bHQoKTtcbiAgICAgIHRoaXMucmVjb21wdXRlU2ltKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlc3VsdFJldHJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgdGhpcy5yZXdpbmRUaW1lbGluZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXN1bHROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgY29uc3QgaWR4ID0gTUlTU0lPTlMuZmluZEluZGV4KChtKSA9PiBtLmlkID09PSB0aGlzLm1pc3Npb24uaWQpO1xuICAgICAgY29uc3QgbmV4dCA9IE1JU1NJT05TWyhpZHggKyAxKSAlIE1JU1NJT05TLmxlbmd0aF07XG4gICAgICB0aGlzLmxvYWRNaXNzaW9uKG5leHQuaWQpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHN0YXJ0Tm93KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS50YXJnZXQgaW5zdGFuY2VvZiBIVE1MU2VsZWN0RWxlbWVudCkgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBpZiAodGhpcy5pc1BsYXlpbmcpIHtcbiAgICAgICAgICB0aGlzLmlzUGxheWluZyA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuYXVkaW8udXBkYXRlTW90b3IoMCwgZmFsc2UpO1xuICAgICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5wbGF5VGltZWxpbmUoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlSJykge1xuICAgICAgICB0aGlzLnJld2luZFRpbWVsaW5lKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ1RhYicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldEdyYXBoTW9kZSh0aGlzLmdyYXBoTW9kZSA9PT0gJ2Rpc3RhbmNlJyA/ICdzcGVlZCcgOiAnZGlzdGFuY2UnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICB0aGlzLnNlbGVjdGVkU2xvdCA9IE1hdGgubWF4KDAsIHRoaXMuc2VsZWN0ZWRTbG90IC0gMSk7XG4gICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gTWF0aC5taW4odGhpcy5taXNzaW9uLnNsb3RDb3VudCAtIDEsIHRoaXMuc2VsZWN0ZWRTbG90ICsgMSk7XG4gICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNicpIHtcbiAgICAgICAgY29uc3Qgc2VnID0gU0VHTUVOVF9PUkRFUltOdW1iZXIoZS5rZXkpIC0gMV07XG4gICAgICAgIGlmIChzZWcpIHRoaXMucGxhY2VTZWdtZW50QXQodGhpcy5zZWxlY3RlZFNsb3QsIHNlZyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICghbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gcHJlc3NlZChpZHgpICYmICF0aGlzLmdhbWVwYWRQcmV2QnV0dG9uc1tpZHhdO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDE0KSkge1xuICAgICAgICB0aGlzLnNlbGVjdGVkU2xvdCA9IE1hdGgubWF4KDAsIHRoaXMuc2VsZWN0ZWRTbG90IC0gMSk7XG4gICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICB9XG4gICAgICBpZiAoanVzdFByZXNzZWQoMTUpKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gTWF0aC5taW4odGhpcy5taXNzaW9uLnNsb3RDb3VudCAtIDEsIHRoaXMuc2VsZWN0ZWRTbG90ICsgMSk7XG4gICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICB9XG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNQbGF5aW5nKSB7XG4gICAgICAgICAgdGhpcy5pc1BsYXlpbmcgPSBmYWxzZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnBsYXlUaW1lbGluZSgpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gICAgICB9XG4gICAgICBpZiAoanVzdFByZXNzZWQoMSkpIHtcbiAgICAgICAgdGhpcy5yZXdpbmRUaW1lbGluZSgpO1xuICAgICAgfVxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDMpKSB7XG4gICAgICAgIHRoaXMuc2V0R3JhcGhNb2RlKHRoaXMuZ3JhcGhNb2RlID09PSAnZGlzdGFuY2UnID8gJ3NwZWVkJyA6ICdkaXN0YW5jZScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZ2FtZXBhZFByZXZCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YWdlU2NlbmUuc2V0RGVtb01vZGUoZmFsc2UpO1xuICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gIH1cblxuICBsb2FkTWlzc2lvbihpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uID0gZ2V0TWlzc2lvbkJ5SWQoaWQpO1xuICAgIHRoaXMubWlzc2lvblNlbGVjdC52YWx1ZSA9IHRoaXMubWlzc2lvbi5pZDtcbiAgICB0aGlzLm9iamVjdGl2ZVBpbGwudGV4dENvbnRlbnQgPSB0aGlzLm1pc3Npb24ub2JqZWN0aXZlO1xuICAgIHRoaXMub2JqZWN0aXZlUGlsbC50aXRsZSA9IHRoaXMubWlzc2lvbi5kaXJlY3RvclRpcDtcblxuICAgIHRoaXMuc2VnbWVudHMgPSBBcnJheSh0aGlzLm1pc3Npb24uc2xvdENvdW50KS5maWxsKG51bGwpO1xuICAgIGlmICh0aGlzLm1pc3Npb24uc3RhcnRlclNlZ21lbnRzKSB7XG4gICAgICB0aGlzLm1pc3Npb24uc3RhcnRlclNlZ21lbnRzLmZvckVhY2goKHMsIGlkeCkgPT4ge1xuICAgICAgICBpZiAoaWR4IDwgdGhpcy5zZWdtZW50cy5sZW5ndGgpIHRoaXMuc2VnbWVudHNbaWR4XSA9IHM7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTZWxlY3QgZmlyc3QgZW1wdHkgc2xvdFxuICAgIGNvbnN0IGZpcnN0RW1wdHkgPSB0aGlzLnNlZ21lbnRzLmZpbmRJbmRleCgocykgPT4gcyA9PT0gbnVsbCk7XG4gICAgdGhpcy5zZWxlY3RlZFNsb3QgPSBmaXJzdEVtcHR5ID49IDAgPyBmaXJzdEVtcHR5IDogMDtcbiAgICB0aGlzLmN1cnJlbnRUaW1lID0gMDtcbiAgICB0aGlzLmlzUGxheWluZyA9IGZhbHNlO1xuICAgIHRoaXMuaGlkZVJlc3VsdCgpO1xuICAgIHRoaXMuc3RhZ2VTY2VuZS5zZXRNaXNzaW9uKHRoaXMubWlzc2lvbik7XG4gICAgdGhpcy5yZWNvbXB1dGVTaW0oKTtcbiAgfVxuXG4gIHNldEdyYXBoTW9kZShtb2RlOiBHcmFwaE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmdyYXBoTW9kZSA9IG1vZGU7XG4gICAgdGhpcy5tb2RlRGlzdEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtb2RlID09PSAnZGlzdGFuY2UnKTtcbiAgICB0aGlzLm1vZGVTcGVlZEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtb2RlID09PSAnc3BlZWQnKTtcbiAgICB0aGlzLm1vZGVEaXN0QnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1zZWxlY3RlZCcsIFN0cmluZyhtb2RlID09PSAnZGlzdGFuY2UnKSk7XG4gICAgdGhpcy5tb2RlU3BlZWRCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJywgU3RyaW5nKG1vZGUgPT09ICdzcGVlZCcpKTtcbiAgICB0aGlzLnN5bmNBbGxWaWV3cygpO1xuICB9XG5cbiAgcGxhY2VTZWdtZW50QXQoc2xvdDogbnVtYmVyLCB0eXBlOiBTZWdtZW50VHlwZSk6IHZvaWQge1xuICAgIGlmIChzbG90IDwgMCB8fCBzbG90ID49IHRoaXMubWlzc2lvbi5zbG90Q291bnQpIHJldHVybjtcbiAgICB0aGlzLnNlZ21lbnRzW3Nsb3RdID0gdHlwZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTbmFwKDAuOTIgKyBzbG90ICogMC4wNSk7XG4gICAgdGhpcy5oaWRlUmVzdWx0KCk7XG4gICAgdGhpcy5pc1BsYXlpbmcgPSBmYWxzZTtcblxuICAgIC8vIEFkdmFuY2Ugc2VsZWN0aW9uIHRvIG5leHQgZW1wdHkgc2xvdCAob3IgbmV4dCBzbG90KVxuICAgIGNvbnN0IG5leHRFbXB0eSA9IHRoaXMuc2VnbWVudHMuZmluZEluZGV4KChzLCBpKSA9PiBpID4gc2xvdCAmJiBzID09PSBudWxsKTtcbiAgICBpZiAobmV4dEVtcHR5ID49IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gbmV4dEVtcHR5O1xuICAgIH0gZWxzZSBpZiAoc2xvdCA8IHRoaXMubWlzc2lvbi5zbG90Q291bnQgLSAxKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkU2xvdCA9IHNsb3QgKyAxO1xuICAgIH1cblxuICAgIHRoaXMucmVjb21wdXRlU2ltKCk7XG4gIH1cblxuICBwbGF5VGltZWxpbmUoKTogdm9pZCB7XG4gICAgdGhpcy5oaWRlUmVzdWx0KCk7XG4gICAgaWYgKHRoaXMuY3VycmVudFRpbWUgPj0gdGhpcy50b3RhbER1cmF0aW9uIC0gMC4wNSkge1xuICAgICAgdGhpcy5jdXJyZW50VGltZSA9IDA7XG4gICAgfVxuICAgIHRoaXMuaXNQbGF5aW5nID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGFwcGVyKCk7XG4gICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgfVxuXG4gIHJld2luZFRpbWVsaW5lKCk6IHZvaWQge1xuICAgIHRoaXMuaXNQbGF5aW5nID0gZmFsc2U7XG4gICAgdGhpcy5jdXJyZW50VGltZSA9IDA7XG4gICAgdGhpcy5hdWRpby51cGRhdGVNb3RvcigwLCBmYWxzZSk7XG4gICAgdGhpcy5oaWRlUmVzdWx0KCk7XG4gICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlU2ltKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltdWxhdGVUaW1lbGluZSh0aGlzLm1pc3Npb24sIHRoaXMuc2VnbWVudHMpO1xuICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc1BsYXlpbmcpIHtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlTW90b3IoMCwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuY3VycmVudFRpbWUgKz0gZHQ7XG4gICAgaWYgKHRoaXMuY3VycmVudFRpbWUgPj0gdGhpcy50b3RhbER1cmF0aW9uKSB7XG4gICAgICB0aGlzLmN1cnJlbnRUaW1lID0gdGhpcy50b3RhbER1cmF0aW9uO1xuICAgICAgdGhpcy5pc1BsYXlpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlTW90b3IoMCwgZmFsc2UpO1xuICAgICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgICAgIHRoaXMub25QbGF5YmFja0ZpbmlzaGVkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlID0gc2FtcGxlQXRUaW1lKHRoaXMuc2ltLCB0aGlzLmN1cnJlbnRUaW1lKTtcbiAgICB0aGlzLmF1ZGlvLnVwZGF0ZU1vdG9yKGFjdGl2ZS5hY3R1YWxTcGVlZCwgdHJ1ZSk7XG4gICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgb25QbGF5YmFja0ZpbmlzaGVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlcyA9IGV2YWx1YXRlTWlzc2lvbih0aGlzLm1pc3Npb24sIHRoaXMuc2ltLCB0aGlzLnNlZ21lbnRzKTtcbiAgICB0aGlzLnJlc3VsdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdwYXNzJywgJ2ZhaWwnKTtcbiAgICB0aGlzLnJlc3VsdEJhbm5lci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJywgcmVzLnBhc3NlZCA/ICdwYXNzJyA6ICdmYWlsJyk7XG4gICAgdGhpcy5yZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9IHJlcy5oZWFkbGluZTtcbiAgICB0aGlzLnJlc3VsdERlc2MudGV4dENvbnRlbnQgPSByZXMuZmVlZGJhY2s7XG5cbiAgICBjb25zdCBpc0xhc3QgPSBNSVNTSU9OU1tNSVNTSU9OUy5sZW5ndGggLSAxXS5pZCA9PT0gdGhpcy5taXNzaW9uLmlkO1xuICAgIHRoaXMucmVzdWx0TmV4dC5zdHlsZS5kaXNwbGF5ID0gcmVzLnBhc3NlZCAmJiAhaXNMYXN0ID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcblxuICAgIGlmIChyZXMucGFzc2VkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgICBpZiAodGhpcy5taXNzaW9uLmNhdGVnb3J5ICE9PSAnc2FuZGJveCcpIHtcbiAgICAgICAgaWYgKCF0aGlzLnNhdmUuY29tcGxldGVkSWRzLmluY2x1ZGVzKHRoaXMubWlzc2lvbi5pZCkpIHtcbiAgICAgICAgICB0aGlzLnNhdmUuY29tcGxldGVkSWRzLnB1c2godGhpcy5taXNzaW9uLmlkKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwcmV2ID0gdGhpcy5zYXZlLmJlc3RTdGFyc1t0aGlzLm1pc3Npb24uaWRdID8/IDA7XG4gICAgICAgIHRoaXMuc2F2ZS5iZXN0U3RhcnNbdGhpcy5taXNzaW9uLmlkXSA9IE1hdGgubWF4KHByZXYsIHJlcy5zdGFycyk7XG4gICAgICAgIHRoaXMuc2F2ZS5sYXN0TWlzc2lvbklkID0gdGhpcy5taXNzaW9uLmlkO1xuICAgICAgICB2b2lkIHNhdmVTdGF0ZSgna2luZXRpY19zdG9yeWJvYXJkX3NhdmUnLCB0aGlzLnNhdmUpO1xuICAgICAgICB0aGlzLmJ1aWxkTWlzc2lvbkRyb3Bkb3duKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJldGFrZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGlkZVJlc3VsdCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc3VsdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJywgJ3Bhc3MnLCAnZmFpbCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQWxsVmlld3MoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlID0gc2FtcGxlQXRUaW1lKHRoaXMuc2ltLCB0aGlzLmN1cnJlbnRUaW1lKTtcblxuICAgIC8vIFVwZGF0ZSB0b3AgdGVsZW1ldHJ5IEhVRFxuICAgIHRoaXMuaHVkVGltZS50ZXh0Q29udGVudCA9IGAke3RoaXMuY3VycmVudFRpbWUudG9GaXhlZCgxKX1zYDtcbiAgICB0aGlzLmh1ZERpc3QudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKGFjdGl2ZS5hY3R1YWxEaXN0KX1tYDtcbiAgICBjb25zdCB2U2lnbiA9IGFjdGl2ZS5hY3R1YWxTcGVlZCA+IDAuMSA/ICcrJyA6ICcnO1xuICAgIHRoaXMuaHVkU3BlZWQudGV4dENvbnRlbnQgPSBgJHt2U2lnbn0ke2FjdGl2ZS5hY3R1YWxTcGVlZC50b0ZpeGVkKDApfSBtL3NgO1xuXG4gICAgLy8gVXBkYXRlIFBsYXkgYnV0dG9uIHN0YXRlXG4gICAgdGhpcy5wbGF5QnRuLnRleHRDb250ZW50ID0gdGhpcy5pc1BsYXlpbmcgPyAnXHUyM0Y4IFBBVVNFJyA6ICdcdTI1QjYgQUNUSU9OJztcbiAgICB0aGlzLnBsYXlCdG4uY2xhc3NMaXN0LnRvZ2dsZSgncGxheWluZycsIHRoaXMuaXNQbGF5aW5nKTtcblxuICAgIC8vIFVwZGF0ZSBTbG90IGluZGljYXRvclxuICAgIHRoaXMuc2xvdEluZGljYXRvci50ZXh0Q29udGVudCA9IGBTbG90ICR7dGhpcy5zZWxlY3RlZFNsb3QgKyAxfSAvICR7dGhpcy5taXNzaW9uLnNsb3RDb3VudH1gO1xuXG4gICAgLy8gVGFyZ2V0IGRyb25lIGRpc3RhbmNlIGlmIERyb25lIFN5bmMgbWlzc2lvblxuICAgIGxldCB0YXJnZXREcm9uZURpc3Q6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICAgIGlmICh0aGlzLm1pc3Npb24uZHJvbmVGb2xsb3dzVGFyZ2V0ICYmIHRoaXMubWlzc2lvbi50YXJnZXRTZWdtZW50cykge1xuICAgICAgdGFyZ2V0RHJvbmVEaXN0ID0gZXZhbFBsYW5uZWRBdChcbiAgICAgICAgdGhpcy5taXNzaW9uLnRhcmdldFNlZ21lbnRzLFxuICAgICAgICB0aGlzLm1pc3Npb24uaW5pdGlhbERpc3RhbmNlLFxuICAgICAgICB0aGlzLm1pc3Npb24uc2xvdER1cmF0aW9uLFxuICAgICAgICB0aGlzLmN1cnJlbnRUaW1lXG4gICAgICApLmRpc3Q7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIFN0YWdlU2NlbmUgJiBHcmFwaFRpbWVsaW5lXG4gICAgdGhpcy5zdGFnZVNjZW5lLnVwZGF0ZVNhbXBsZShhY3RpdmUsIHRhcmdldERyb25lRGlzdCk7XG4gICAgdGhpcy5ncmFwaC5zZXREYXRhKFxuICAgICAgdGhpcy5taXNzaW9uLFxuICAgICAgdGhpcy5zZWdtZW50cyxcbiAgICAgIHRoaXMuc2ltLFxuICAgICAgdGhpcy5ncmFwaE1vZGUsXG4gICAgICB0aGlzLmN1cnJlbnRUaW1lLFxuICAgICAgdGhpcy5zZWxlY3RlZFNsb3RcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IGFjdGl2ZSA9IHNhbXBsZUF0VGltZShzZWxmLnNpbSwgc2VsZi5jdXJyZW50VGltZSk7XG4gICAgICAgIGNvbnN0IHRvdGFsU3RhcnMgPSBPYmplY3QudmFsdWVzKHNlbGYuc2F2ZS5iZXN0U3RhcnMpLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHRvdGFsU3RhcnMgKiAxMDAgKyBzZWxmLnNhdmUuY29tcGxldGVkSWRzLmxlbmd0aCAqIDUwLFxuICAgICAgICAgIGxpdmVzOiAzLFxuICAgICAgICAgIG1pc3Npb25JZDogc2VsZi5taXNzaW9uLmlkLFxuICAgICAgICAgIGdyYXBoTW9kZTogc2VsZi5ncmFwaE1vZGUsXG4gICAgICAgICAgaXNQbGF5aW5nOiBzZWxmLmlzUGxheWluZyxcbiAgICAgICAgICBjdXJyZW50VGltZTogTnVtYmVyKHNlbGYuY3VycmVudFRpbWUudG9GaXhlZCgyKSksXG4gICAgICAgICAgdG90YWxEdXJhdGlvbjogc2VsZi50b3RhbER1cmF0aW9uLFxuICAgICAgICAgIHNlZ21lbnRzOiBbLi4uc2VsZi5zZWdtZW50c10sXG4gICAgICAgICAgc2VsZWN0ZWRTbG90OiBzZWxmLnNlbGVjdGVkU2xvdCxcbiAgICAgICAgICBjb21wbGV0ZWRDb3VudDogc2VsZi5zYXZlLmNvbXBsZXRlZElkcy5sZW5ndGgsXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICBkaXN0YW5jZTogTnVtYmVyKGFjdGl2ZS5hY3R1YWxEaXN0LnRvRml4ZWQoMikpLFxuICAgICAgICAgICAgc3BlZWQ6IE51bWJlcihhY3RpdmUuYWN0dWFsU3BlZWQudG9GaXhlZCgyKSksXG4gICAgICAgICAgICBpbkxvb3A6IGFjdGl2ZS5pbkxvb3AsXG4gICAgICAgICAgICBsb29wU3RhbGxlZDogYWN0aXZlLmxvb3BTdGFsbGVkLFxuICAgICAgICAgICAgaW5XaW5kOiBhY3RpdmUuaW5XaW5kLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIDAuMDIpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5pc1BhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLmlzUGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKCkge1xuICAgICAgICBzZWxmLnN0YXJ0R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIGxvYWRNaXNzaW9uKGlkOiBzdHJpbmcpIHtcbiAgICAgICAgc2VsZi5sb2FkTWlzc2lvbihpZCk7XG4gICAgICB9LFxuICAgICAgc2V0U2VnbWVudHMoc2VnczogKFNlZ21lbnRUeXBlIHwgbnVsbClbXSkge1xuICAgICAgICBzZWxmLnNlZ21lbnRzID0gQXJyYXkoc2VsZi5taXNzaW9uLnNsb3RDb3VudClcbiAgICAgICAgICAuZmlsbChudWxsKVxuICAgICAgICAgIC5tYXAoKF8sIGkpID0+IHNlZ3NbaV0gPz8gbnVsbCk7XG4gICAgICAgIHNlbGYucmVjb21wdXRlU2ltKCk7XG4gICAgICB9LFxuICAgICAgc2V0R3JhcGhNb2RlKG1vZGU6IEdyYXBoTW9kZSkge1xuICAgICAgICBzZWxmLnNldEdyYXBoTW9kZShtb2RlKTtcbiAgICAgIH0sXG4gICAgICBwbGF5VGltZWxpbmUoKSB7XG4gICAgICAgIHNlbGYucGxheVRpbWVsaW5lKCk7XG4gICAgICB9LFxuICAgICAgcmV3aW5kVGltZWxpbmUoKSB7XG4gICAgICAgIHNlbGYucmV3aW5kVGltZWxpbmUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy5ncmFwaC5kZXN0cm95KCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gICAgdGhpcy5waGFzZXJHYW1lLmRlc3Ryb3kodHJ1ZSk7XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IEtpbmV0aWNTdG9yeWJvYXJkQXBwKCk7XG52b2lkIGFwcC5pbml0KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHsgTWlzc2lvbkRlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3Rha2UxX2NhbWVyYScsXG4gICAgY2F0ZWdvcnk6ICdzdG9yeWJvYXJkJyxcbiAgICB0YWtlTGFiZWw6ICdUYWtlIDEnLFxuICAgIHRpdGxlOiAnQ2FtZXJhIFRlc3QnLFxuICAgIG9iamVjdGl2ZTogJ1N0ZWFkeSBcdTIxOTIgUGF1c2UgXHUyMTkyIFNwcmludCBcdTIxOTIgU3RlYWR5JyxcbiAgICBkaXJlY3RvclRpcDogJ0Egc3RlZXBlciBsaW5lIG1lYW5zIGZhc3RlciBzcGVlZC4gQSBmbGF0IGhvcml6b250YWwgbGluZSBtZWFucyAwIG0vcyAoc3RvcHBlZCEpLicsXG4gICAgc2xvdENvdW50OiA0LFxuICAgIHNsb3REdXJhdGlvbjogMixcbiAgICBpbml0aWFsRGlzdGFuY2U6IDAsXG4gICAgdGFyZ2V0U2VnbWVudHM6IFsnc3RlYWR5JywgJ3BhdXNlJywgJ3NwcmludCcsICdzdGVhZHknXSxcbiAgICBjaGVja3BvaW50czogW1xuICAgICAgeyB0aW1lOiAyLCBkaXN0YW5jZTogMjAsIHRvbGVyYW5jZTogNywgbGFiZWw6ICdNYXJrIEEnIH0sXG4gICAgICB7IHRpbWU6IDQsIGRpc3RhbmNlOiAyMCwgdG9sZXJhbmNlOiA3LCByZXF1aXJlU3RvcHBlZDogdHJ1ZSwgbGFiZWw6ICdIb2xkIFN0aWxsJyB9LFxuICAgICAgeyB0aW1lOiA2LCBkaXN0YW5jZTogNjAsIHRvbGVyYW5jZTogOCwgbGFiZWw6ICdTcHJpbnQgTWFyaycgfSxcbiAgICAgIHsgdGltZTogOCwgZGlzdGFuY2U6IDgwLCB0b2xlcmFuY2U6IDgsIGxhYmVsOiAnRmluaXNoJyB9LFxuICAgIF0sXG4gICAgc3RhcnRlclNlZ21lbnRzOiBbJ3N0ZWFkeSddLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0YWtlMl9wYXVzZV9yZXZlcnNlJyxcbiAgICBjYXRlZ29yeTogJ3N0b3J5Ym9hcmQnLFxuICAgIHRha2VMYWJlbDogJ1Rha2UgMicsXG4gICAgdGl0bGU6ICdQYXVzZSAmIFJldmVyc2UnLFxuICAgIG9iamVjdGl2ZTogJ0hpdCA0MG0sIFBhdXNlIDJzLCBSZXZlcnNlIHRvIDEwbScsXG4gICAgZGlyZWN0b3JUaXA6ICdOZWdhdGl2ZSBzbG9wZSBtb3ZlcyB0aGUgcm92ZXIgYmFja3dhcmQgdG93YXJkIDBtLiBGbGF0IHNsb3BlIGtlZXBzIGl0IHBhcmtlZC4nLFxuICAgIHNsb3RDb3VudDogNCxcbiAgICBzbG90RHVyYXRpb246IDIsXG4gICAgaW5pdGlhbERpc3RhbmNlOiAwLFxuICAgIHRhcmdldFNlZ21lbnRzOiBbJ3NwcmludCcsICdwYXVzZScsICdyZXZlcnNlJywgJ3N0ZWFkeSddLFxuICAgIGNoZWNrcG9pbnRzOiBbXG4gICAgICB7IHRpbWU6IDIsIGRpc3RhbmNlOiA0MCwgdG9sZXJhbmNlOiA3LCBsYWJlbDogJ0Nsb3NlLVVwIFByb3AnIH0sXG4gICAgICB7IHRpbWU6IDQsIGRpc3RhbmNlOiA0MCwgdG9sZXJhbmNlOiA3LCByZXF1aXJlU3RvcHBlZDogdHJ1ZSwgbGFiZWw6ICdIb2xkIDJzJyB9LFxuICAgICAgeyB0aW1lOiA2LCBkaXN0YW5jZTogMTAsIHRvbGVyYW5jZTogOCwgbGFiZWw6ICdCYWNrdXAgTWFyaycgfSxcbiAgICAgIHsgdGltZTogOCwgZGlzdGFuY2U6IDMwLCB0b2xlcmFuY2U6IDgsIGxhYmVsOiAnRmluYWwgRnJhbWUnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGFrZTNfYWNjZWwnLFxuICAgIGNhdGVnb3J5OiAnc3Rvcnlib2FyZCcsXG4gICAgdGFrZUxhYmVsOiAnVGFrZSAzJyxcbiAgICB0aXRsZTogJ1Ntb290aCBBY2NlbGVyYXRpb24nLFxuICAgIG9iamVjdGl2ZTogJ0FjY2VsIFx1MjE5MSBcdTIxOTIgU3ByaW50IFx1MjE5MiBEZWNlbCBcdTIxQjcgdG8gMTAwbScsXG4gICAgZGlyZWN0b3JUaXA6ICdDdXJ2aW5nIHVwd2FyZCA9IGFjY2VsZXJhdGluZyAoc3BlZWQgcmlzZXMpLiBGbGF0dGVuaW5nIG91dCA9IGRlY2VsZXJhdGluZyB0byBhIHN0b3AuJyxcbiAgICBzbG90Q291bnQ6IDQsXG4gICAgc2xvdER1cmF0aW9uOiAyLFxuICAgIGluaXRpYWxEaXN0YW5jZTogMCxcbiAgICB0YXJnZXRTZWdtZW50czogWydhY2NlbCcsICdzcHJpbnQnLCAnZGVjZWwnLCAncGF1c2UnXSxcbiAgICBjaGVja3BvaW50czogW1xuICAgICAgeyB0aW1lOiAyLCBkaXN0YW5jZTogMzAsIHRvbGVyYW5jZTogOCwgbGFiZWw6ICdMYXVuY2gnIH0sXG4gICAgICB7IHRpbWU6IDQsIGRpc3RhbmNlOiA3MCwgdG9sZXJhbmNlOiA4LCBsYWJlbDogJ1BlYWsgU3BlZWQnIH0sXG4gICAgICB7IHRpbWU6IDYsIGRpc3RhbmNlOiAxMDAsIHRvbGVyYW5jZTogOCwgbGFiZWw6ICdTb2Z0IExhbmRpbmcnIH0sXG4gICAgICB7IHRpbWU6IDgsIGRpc3RhbmNlOiAxMDAsIHRvbGVyYW5jZTogOCwgcmVxdWlyZVN0b3BwZWQ6IHRydWUsIGxhYmVsOiAnUGFyaycgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0YWtlNF9kcm9uZV9zeW5jJyxcbiAgICBjYXRlZ29yeTogJ3N0b3J5Ym9hcmQnLFxuICAgIHRha2VMYWJlbDogJ1Rha2UgNCcsXG4gICAgdGl0bGU6ICdEcm9uZSBTcG90bGlnaHQgU3luYycsXG4gICAgb2JqZWN0aXZlOiAnU3RheSBpbiB0aGUgRHJvbmUgc3BvdGxpZ2h0ICg1IGJlYXRzKScsXG4gICAgZGlyZWN0b3JUaXA6ICdDb21wYXJlIGxpbmVhciB2cy4gbm9ubGluZWFyIHNlZ21lbnRzIFx1MjAxNCB0b2dnbGUgU3BlZWRcdTIwMTNUaW1lIHRvIGluc3BlY3QgdGhlIGRyb25lIHNwZWVkLicsXG4gICAgc2xvdENvdW50OiA1LFxuICAgIHNsb3REdXJhdGlvbjogMixcbiAgICBpbml0aWFsRGlzdGFuY2U6IDEwLFxuICAgIHRhcmdldFNlZ21lbnRzOiBbJ2FjY2VsJywgJ3BhdXNlJywgJ3N0ZWFkeScsICdkZWNlbCcsICdyZXZlcnNlJ10sXG4gICAgZHJvbmVGb2xsb3dzVGFyZ2V0OiB0cnVlLFxuICAgIGNoZWNrcG9pbnRzOiBbXG4gICAgICB7IHRpbWU6IDIsIGRpc3RhbmNlOiA0MCwgdG9sZXJhbmNlOiA5LCBsYWJlbDogJ0JlYXQgMScgfSxcbiAgICAgIHsgdGltZTogNCwgZGlzdGFuY2U6IDQwLCB0b2xlcmFuY2U6IDksIHJlcXVpcmVTdG9wcGVkOiB0cnVlLCBsYWJlbDogJ0JlYXQgMicgfSxcbiAgICAgIHsgdGltZTogNiwgZGlzdGFuY2U6IDYwLCB0b2xlcmFuY2U6IDksIGxhYmVsOiAnQmVhdCAzJyB9LFxuICAgICAgeyB0aW1lOiA4LCBkaXN0YW5jZTogOTAsIHRvbGVyYW5jZTogOSwgbGFiZWw6ICdCZWF0IDQnIH0sXG4gICAgICB7IHRpbWU6IDEwLCBkaXN0YW5jZTogNjAsIHRvbGVyYW5jZTogMTAsIGxhYmVsOiAnV3JhcCcgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdHVudDFfbG9vcCcsXG4gICAgY2F0ZWdvcnk6ICdzdHVudCcsXG4gICAgdGFrZUxhYmVsOiAnU3R1bnQgMScsXG4gICAgdGl0bGU6ICdHcmF2aXR5IExvb3AtZGUtTG9vcCcsXG4gICAgb2JqZWN0aXZlOiAnRW50ZXIgTG9vcCBcdTIyNjUgMjIgbS9zLCBsYW5kIGF0IDg1bSsnLFxuICAgIGRpcmVjdG9yVGlwOiAnUXVhZHJhdGljIEFjY2VsIHJlYWNoZXMgMzAgbS9zISBFbnRlcmluZyB0aGUgbG9vcCBiZWxvdyAyMiBtL3MgY2F1c2VzIGdyYXZpdHkgc3RhbGwuJyxcbiAgICBzbG90Q291bnQ6IDQsXG4gICAgc2xvdER1cmF0aW9uOiAyLFxuICAgIGluaXRpYWxEaXN0YW5jZTogMTAsXG4gICAgc3R1bnRMb29wOiB7XG4gICAgICBzdGFydERpc3Q6IDQwLFxuICAgICAgZW5kRGlzdDogNjUsXG4gICAgICBtaW5FbnRyeVNwZWVkOiAyMixcbiAgICB9LFxuICAgIGNoZWNrcG9pbnRzOiBbXG4gICAgICB7IHRpbWU6IDYsIGRpc3RhbmNlOiA4NSwgdG9sZXJhbmNlOiAxNSwgbGFiZWw6ICdFeGl0IFJhbXAnIH0sXG4gICAgICB7IHRpbWU6IDgsIGRpc3RhbmNlOiA5NSwgdG9sZXJhbmNlOiAxNSwgbGFiZWw6ICdTdHVudCBGaW5pc2gnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3R1bnQyX2hlYWR3aW5kJyxcbiAgICBjYXRlZ29yeTogJ3N0dW50JyxcbiAgICB0YWtlTGFiZWw6ICdTdHVudCAyJyxcbiAgICB0aXRsZTogJ0hlYWR3aW5kIENhbnlvbicsXG4gICAgb2JqZWN0aXZlOiAnQmVhdCAtMTAgbS9zIHdpbmQgJiByZWFjaCA4MG0rJyxcbiAgICBkaXJlY3RvclRpcDogJ1dhdGNoIHRoZSBkYXNoZWQgY29yYWwgXCJBY3R1YWwgTW90aW9uXCIgY3VydmUgYmVuZCB1bmRlciB0aGUgd2luZCBcdTIwMTQgdXNlIFNwcmludCAmIEFjY2VsIScsXG4gICAgc2xvdENvdW50OiA0LFxuICAgIHNsb3REdXJhdGlvbjogMixcbiAgICBpbml0aWFsRGlzdGFuY2U6IDAsXG4gICAgaGVhZHdpbmQ6IHtcbiAgICAgIHN0YXJ0VGltZTogMixcbiAgICAgIGVuZFRpbWU6IDYsXG4gICAgICBzdGFydERpc3Q6IDE1LFxuICAgICAgZW5kRGlzdDogODAsXG4gICAgICBkcmFnU3BlZWQ6IDEwLFxuICAgIH0sXG4gICAgY2hlY2twb2ludHM6IFtcbiAgICAgIHsgdGltZTogNiwgZGlzdGFuY2U6IDU1LCB0b2xlcmFuY2U6IDE2LCBsYWJlbDogJ1dpbmQgR2F0ZScgfSxcbiAgICAgIHsgdGltZTogOCwgZGlzdGFuY2U6IDg1LCB0b2xlcmFuY2U6IDE1LCBsYWJlbDogJ0ZpbmlzaCBHYXRlJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhbmRib3hfc3R1ZGlvJyxcbiAgICBjYXRlZ29yeTogJ3NhbmRib3gnLFxuICAgIHRha2VMYWJlbDogJ1NhbmRib3gnLFxuICAgIHRpdGxlOiAnRnJlZSBTdHVkaW8nLFxuICAgIG9iamVjdGl2ZTogJ01peCBzbG9wZXMgJiBjdXJ2ZXMgZnJlZWx5IScsXG4gICAgZGlyZWN0b3JUaXA6ICdDbGljayBhbnkgc2xvdCwgc2tldGNoIGRpcmVjdGx5IG9uIHRoZSBncmFwaCwgb3IgZHJhZyB0aGUgcmVkIHBsYXloZWFkIHRvIGluc3BlY3Qgc2xvcGVzLicsXG4gICAgc2xvdENvdW50OiA1LFxuICAgIHNsb3REdXJhdGlvbjogMixcbiAgICBpbml0aWFsRGlzdGFuY2U6IDAsXG4gICAgY2hlY2twb2ludHM6IFtdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldE1pc3Npb25CeUlkKGlkOiBzdHJpbmcpOiBNaXNzaW9uRGVmIHtcbiAgcmV0dXJuIE1JU1NJT05TLmZpbmQoKG0pID0+IG0uaWQgPT09IGlkKSA/PyBNSVNTSU9OU1swXTtcbn1cbiIsICJpbXBvcnQge1xuICBFdmFsUmVzdWx0LFxuICBNaXNzaW9uRGVmLFxuICBTZWdtZW50TWV0YSxcbiAgU2VnbWVudFR5cGUsXG4gIFNpbVNhbXBsZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU1RBR0VfTUlOX0RJU1QgPSAwO1xuZXhwb3J0IGNvbnN0IFNUQUdFX01BWF9ESVNUID0gMTAwO1xuXG5leHBvcnQgY29uc3QgU0VHTUVOVF9DQVRBTE9HOiBSZWNvcmQ8U2VnbWVudFR5cGUsIFNlZ21lbnRNZXRhPiA9IHtcbiAgc3RlYWR5OiB7XG4gICAgdHlwZTogJ3N0ZWFkeScsXG4gICAgbGFiZWw6ICdTdGVhZHkgU3BlZWQnLFxuICAgIHNob3J0TGFiZWw6ICdTdGVhZHknLFxuICAgIGtpbmQ6ICdMaW5lYXInLFxuICAgIGNhcmRDbGFzczogJ2xpbmVhcicsXG4gICAgY29sb3I6ICcjMjQ5Njg5JyxcbiAgICBkZWx0YURpc3Q6IDIwLFxuICAgIHNsb3BlSGludDogJysxMCBtL3MnLFxuICAgIGRlc2NyaXB0aW9uOiAnQ29uc3RhbnQgcG9zaXRpdmUgc2xvcGUgXHUyMDE0IHNtb290aCBzdGVhZHkgZm9yd2FyZCBjcnVpc2UuJyxcbiAgfSxcbiAgc3ByaW50OiB7XG4gICAgdHlwZTogJ3NwcmludCcsXG4gICAgbGFiZWw6ICdGYXN0IFNwcmludCcsXG4gICAgc2hvcnRMYWJlbDogJ1NwcmludCcsXG4gICAga2luZDogJ0xpbmVhcicsXG4gICAgY2FyZENsYXNzOiAnbGluZWFyJyxcbiAgICBjb2xvcjogJyMxYjdhNzAnLFxuICAgIGRlbHRhRGlzdDogNDAsXG4gICAgc2xvcGVIaW50OiAnKzIwIG0vcycsXG4gICAgZGVzY3JpcHRpb246ICdTdGVlcCBsaW5lYXIgc2xvcGUgXHUyMDE0IGhpZ2ggY29uc3RhbnQgZm9yd2FyZCBzcGVlZC4nLFxuICB9LFxuICBwYXVzZToge1xuICAgIHR5cGU6ICdwYXVzZScsXG4gICAgbGFiZWw6ICdTdGF0aW9uYXJ5IFBhdXNlJyxcbiAgICBzaG9ydExhYmVsOiAnUGF1c2UnLFxuICAgIGtpbmQ6ICdTdG9wJyxcbiAgICBjYXJkQ2xhc3M6ICdzdG9wJyxcbiAgICBjb2xvcjogJyM2Yjc2ODgnLFxuICAgIGRlbHRhRGlzdDogMCxcbiAgICBzbG9wZUhpbnQ6ICcwIG0vcycsXG4gICAgZGVzY3JpcHRpb246ICdGbGF0IGhvcml6b250YWwgbGluZSBcdTIwMTQgcm92ZXIgc3RvcHMgY29tcGxldGVseSEnLFxuICB9LFxuICByZXZlcnNlOiB7XG4gICAgdHlwZTogJ3JldmVyc2UnLFxuICAgIGxhYmVsOiAnUmV0dXJuIFNsb3BlJyxcbiAgICBzaG9ydExhYmVsOiAnUmV2ZXJzZScsXG4gICAga2luZDogJ0xpbmVhcicsXG4gICAgY2FyZENsYXNzOiAncmV2ZXJzZScsXG4gICAgY29sb3I6ICcjZTU1OTQ0JyxcbiAgICBkZWx0YURpc3Q6IC0zMCxcbiAgICBzbG9wZUhpbnQ6ICctMTUgbS9zJyxcbiAgICBkZXNjcmlwdGlvbjogJ05lZ2F0aXZlIGxpbmVhciBzbG9wZSBcdTIwMTQgcm92ZXIgcmV2ZXJzZXMgYmFjayB0b3dhcmQgc3RhcnQuJyxcbiAgfSxcbiAgYWNjZWw6IHtcbiAgICB0eXBlOiAnYWNjZWwnLFxuICAgIGxhYmVsOiAnUXVhZHJhdGljIEFjY2VsJyxcbiAgICBzaG9ydExhYmVsOiAnQWNjZWwgXHUyMTkxJyxcbiAgICBraW5kOiAnTm9ubGluZWFyJyxcbiAgICBjYXJkQ2xhc3M6ICdub25saW5lYXInLFxuICAgIGNvbG9yOiAnI2UyOWQyMicsXG4gICAgZGVsdGFEaXN0OiAzMCxcbiAgICBzbG9wZUhpbnQ6ICcwIFx1MjE5MiAzMCBtL3MnLFxuICAgIGRlc2NyaXB0aW9uOiAnVXB3YXJkIHBhcmFib2xhIFx1MjAxNCBzcGVlZCBpbmNyZWFzZXMgc21vb3RobHkgZXZlcnkgc2Vjb25kLicsXG4gIH0sXG4gIGRlY2VsOiB7XG4gICAgdHlwZTogJ2RlY2VsJyxcbiAgICBsYWJlbDogJ0RlY2VsIEN1cnZlJyxcbiAgICBzaG9ydExhYmVsOiAnRGVjZWwgXHUyMUI3JyxcbiAgICBraW5kOiAnTm9ubGluZWFyJyxcbiAgICBjYXJkQ2xhc3M6ICdub25saW5lYXInLFxuICAgIGNvbG9yOiAnI2Q5NzcwNicsXG4gICAgZGVsdGFEaXN0OiAzMCxcbiAgICBzbG9wZUhpbnQ6ICczMCBcdTIxOTIgMCBtL3MnLFxuICAgIGRlc2NyaXB0aW9uOiAnRmxhdHRlbmluZyBjdXJ2ZSBcdTIwMTQgc3RhcnRzIGZhc3QgYW5kIGdsaWRlcyBnZW50bHkgdG8gYSBzdG9wLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgU0VHTUVOVF9PUkRFUjogU2VnbWVudFR5cGVbXSA9IFtcbiAgJ3N0ZWFkeScsXG4gICdzcHJpbnQnLFxuICAncGF1c2UnLFxuICAncmV2ZXJzZScsXG4gICdhY2NlbCcsXG4gICdkZWNlbCcsXG5dO1xuXG4vKipcbiAqIEV2YWx1YXRlcyBsb2NhbCBkaXNwbGFjZW1lbnQgXHUwMzk0ZCh1KSwgaW5zdGFudGFuZW91cyB2ZWxvY2l0eSB2KHUpLCBhbmQgYWNjZWxlcmF0aW9uIGEodSlcbiAqIGZvciBhIHNpbmdsZSBzZWdtZW50IG9mIGR1cmF0aW9uIEQgYXQgbG9jYWwgdGltZSB1IFx1MjIwOCBbMCwgRF0uXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsTG9jYWxTZWdtZW50KFxuICB0eXBlOiBTZWdtZW50VHlwZSxcbiAgdTogbnVtYmVyLFxuICBEOiBudW1iZXJcbik6IHsgZGQ6IG51bWJlcjsgdjogbnVtYmVyOyBhOiBudW1iZXIgfSB7XG4gIGNvbnN0IGZyYWMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB1IC8gRCkpO1xuICBzd2l0Y2ggKHR5cGUpIHtcbiAgICBjYXNlICdzdGVhZHknOiB7XG4gICAgICBjb25zdCB2ID0gMjAgLyBEOyAvLyArMTAgbS9zIGZvciBEPTJcbiAgICAgIHJldHVybiB7IGRkOiB2ICogdSwgdiwgYTogMCB9O1xuICAgIH1cbiAgICBjYXNlICdzcHJpbnQnOiB7XG4gICAgICBjb25zdCB2ID0gNDAgLyBEOyAvLyArMjAgbS9zIGZvciBEPTJcbiAgICAgIHJldHVybiB7IGRkOiB2ICogdSwgdiwgYTogMCB9O1xuICAgIH1cbiAgICBjYXNlICdwYXVzZSc6IHtcbiAgICAgIHJldHVybiB7IGRkOiAwLCB2OiAwLCBhOiAwIH07XG4gICAgfVxuICAgIGNhc2UgJ3JldmVyc2UnOiB7XG4gICAgICBjb25zdCB2ID0gLTMwIC8gRDsgLy8gLTE1IG0vcyBmb3IgRD0yXG4gICAgICByZXR1cm4geyBkZDogdiAqIHUsIHYsIGE6IDAgfTtcbiAgICB9XG4gICAgY2FzZSAnYWNjZWwnOiB7XG4gICAgICAvLyBkKHUpID0gMzAgKiAodS9EKV4yID0+IHYodSkgPSA2MCp1IC8gRF4yICgwIC0+IDMwIG0vcyksIGEgPSA2MC9EXjIgPSArMTUgbS9zXjJcbiAgICAgIGNvbnN0IGRkID0gMzAgKiBmcmFjICogZnJhYztcbiAgICAgIGNvbnN0IHYgPSAoNjAgKiBmcmFjKSAvIEQ7XG4gICAgICBjb25zdCBhID0gNjAgLyAoRCAqIEQpO1xuICAgICAgcmV0dXJuIHsgZGQsIHYsIGEgfTtcbiAgICB9XG4gICAgY2FzZSAnZGVjZWwnOiB7XG4gICAgICAvLyBkKHUpID0gMzAgKiAoMSAtICgxIC0gdS9EKV4yKSA9PiB2KHUpID0gNjAqKDEgLSB1L0QpL0QgKDMwIC0+IDAgbS9zKSwgYSA9IC0xNSBtL3NeMlxuICAgICAgY29uc3QgcmVtID0gMSAtIGZyYWM7XG4gICAgICBjb25zdCBkZCA9IDMwICogKDEgLSByZW0gKiByZW0pO1xuICAgICAgY29uc3QgdiA9ICg2MCAqIHJlbSkgLyBEO1xuICAgICAgY29uc3QgYSA9IC02MCAvIChEICogRCk7XG4gICAgICByZXR1cm4geyBkZCwgdiwgYSB9O1xuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgaW50ZXJmYWNlIFRpbWVsaW5lU2ltdWxhdGlvbiB7XG4gIGR0OiBudW1iZXI7XG4gIHRvdGFsRHVyYXRpb246IG51bWJlcjtcbiAgc2FtcGxlczogU2ltU2FtcGxlW107XG4gIGxvb3BDbGVhcmVkOiBib29sZWFuO1xuICBsb29wU3RhbGxlZDogYm9vbGVhbjtcbiAgbWF4TG9vcEVudHJ5U3BlZWQ6IG51bWJlcjtcbn1cblxuLyoqXG4gKiBFdmFsdWF0ZXMgYSBwdXJlbHkga2luZW1hdGljIHBsYW5uZWQgY3VydmUgKHVzZWQgZm9yIGdob3N0IHRhcmdldHMgYW5kIGJhc2VsaW5lIHBsYW5uZWQgY3VydmUpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbFBsYW5uZWRBdChcbiAgc2VnbWVudHM6IChTZWdtZW50VHlwZSB8IG51bGwpW10sXG4gIGluaXRpYWxEaXN0OiBudW1iZXIsXG4gIHNsb3REdXJhdGlvbjogbnVtYmVyLFxuICB0OiBudW1iZXJcbik6IHsgZGlzdDogbnVtYmVyOyBzcGVlZDogbnVtYmVyOyBhY2NlbDogbnVtYmVyOyBzbG90SW5kZXg6IG51bWJlcjsgc2VnOiBTZWdtZW50VHlwZSB8IG51bGwgfSB7XG4gIGNvbnN0IGNsYW1wZWRUID0gTWF0aC5tYXgoMCwgdCk7XG4gIGxldCBiYXNlRGlzdCA9IGluaXRpYWxEaXN0O1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ21lbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3Qgc2VnID0gc2VnbWVudHNbaV07XG4gICAgY29uc3Qgc3RhcnRUID0gaSAqIHNsb3REdXJhdGlvbjtcbiAgICBjb25zdCBlbmRUID0gc3RhcnRUICsgc2xvdER1cmF0aW9uO1xuICAgIGlmIChjbGFtcGVkVCA8IGVuZFQgfHwgaSA9PT0gc2VnbWVudHMubGVuZ3RoIC0gMSkge1xuICAgICAgY29uc3QgdSA9IE1hdGgubWF4KDAsIE1hdGgubWluKHNsb3REdXJhdGlvbiwgY2xhbXBlZFQgLSBzdGFydFQpKTtcbiAgICAgIGlmICghc2VnKSB7XG4gICAgICAgIHJldHVybiB7IGRpc3Q6IGJhc2VEaXN0LCBzcGVlZDogMCwgYWNjZWw6IDAsIHNsb3RJbmRleDogaSwgc2VnOiBudWxsIH07XG4gICAgICB9XG4gICAgICBjb25zdCB7IGRkLCB2LCBhIH0gPSBldmFsTG9jYWxTZWdtZW50KHNlZywgdSwgc2xvdER1cmF0aW9uKTtcbiAgICAgIGNvbnN0IHJhd0Rpc3QgPSBiYXNlRGlzdCArIGRkO1xuICAgICAgY29uc3QgY2xhbXBlZERpc3QgPSBNYXRoLm1heChTVEFHRV9NSU5fRElTVCwgTWF0aC5taW4oU1RBR0VfTUFYX0RJU1QsIHJhd0Rpc3QpKTtcbiAgICAgIGNvbnN0IGhpdFdhbGwgPSByYXdEaXN0IDwgU1RBR0VfTUlOX0RJU1QgfHwgcmF3RGlzdCA+IFNUQUdFX01BWF9ESVNUO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgZGlzdDogY2xhbXBlZERpc3QsXG4gICAgICAgIHNwZWVkOiBoaXRXYWxsID8gMCA6IHYsXG4gICAgICAgIGFjY2VsOiBoaXRXYWxsID8gMCA6IGEsXG4gICAgICAgIHNsb3RJbmRleDogaSxcbiAgICAgICAgc2VnLFxuICAgICAgfTtcbiAgICB9XG4gICAgaWYgKHNlZykge1xuICAgICAgY29uc3QgeyBkZCB9ID0gZXZhbExvY2FsU2VnbWVudChzZWcsIHNsb3REdXJhdGlvbiwgc2xvdER1cmF0aW9uKTtcbiAgICAgIGJhc2VEaXN0ID0gTWF0aC5tYXgoU1RBR0VfTUlOX0RJU1QsIE1hdGgubWluKFNUQUdFX01BWF9ESVNULCBiYXNlRGlzdCArIGRkKSk7XG4gICAgfVxuICB9XG4gIHJldHVybiB7XG4gICAgZGlzdDogYmFzZURpc3QsXG4gICAgc3BlZWQ6IDAsXG4gICAgYWNjZWw6IDAsXG4gICAgc2xvdEluZGV4OiBNYXRoLm1heCgwLCBzZWdtZW50cy5sZW5ndGggLSAxKSxcbiAgICBzZWc6IHNlZ21lbnRzW3NlZ21lbnRzLmxlbmd0aCAtIDFdID8/IG51bGwsXG4gIH07XG59XG5cbi8qKlxuICogUHJlLXNpbXVsYXRlcyB0aGUgZW50aXJlIHRpbWVsaW5lIGF0IDUwIEh6IChkdCA9IDAuMDJzKSBpbmNsdWRpbmcgU3R1bnQgRGlyZWN0b3JcbiAqIHBoeXNpY3MgKGhlYWR3aW5kIG1vbWVudHVtIGRyYWcgJiBsb29wLWRlLWxvb3AgZ3Jhdml0eSB3ZWxsKS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNpbXVsYXRlVGltZWxpbmUoXG4gIG1pc3Npb246IE1pc3Npb25EZWYsXG4gIHNlZ21lbnRzOiAoU2VnbWVudFR5cGUgfCBudWxsKVtdXG4pOiBUaW1lbGluZVNpbXVsYXRpb24ge1xuICBjb25zdCBkdCA9IDAuMDI7XG4gIGNvbnN0IHRvdGFsRHVyYXRpb24gPSBtaXNzaW9uLnNsb3RDb3VudCAqIG1pc3Npb24uc2xvdER1cmF0aW9uO1xuICBjb25zdCBzdGVwcyA9IE1hdGgucm91bmQodG90YWxEdXJhdGlvbiAvIGR0KTtcbiAgY29uc3Qgc2FtcGxlczogU2ltU2FtcGxlW10gPSBbXTtcblxuICBsZXQgYWN0dWFsRGlzdCA9IG1pc3Npb24uaW5pdGlhbERpc3RhbmNlO1xuICBsZXQgbG9vcEVudGVyZWQgPSBmYWxzZTtcbiAgbGV0IGxvb3BDbGVhcmVkID0gZmFsc2U7XG4gIGxldCBsb29wU3RhbGxlZCA9IGZhbHNlO1xuICBsZXQgbWF4TG9vcEVudHJ5U3BlZWQgPSAwO1xuICBsZXQgcmVjZW50UGVha1NwZWVkID0gMDtcbiAgbGV0IHN0YWxsUGVha0Rpc3QgPSBtaXNzaW9uLnN0dW50TG9vcCA/IG1pc3Npb24uc3R1bnRMb29wLnN0YXJ0RGlzdCA6IDA7XG5cbiAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc3RlcHM7IHMrKykge1xuICAgIGNvbnN0IHQgPSBNYXRoLm1pbih0b3RhbER1cmF0aW9uLCBOdW1iZXIoKHMgKiBkdCkudG9GaXhlZCg0KSkpO1xuICAgIGNvbnN0IHBsYW5uZWQgPSBldmFsUGxhbm5lZEF0KHNlZ21lbnRzLCBtaXNzaW9uLmluaXRpYWxEaXN0YW5jZSwgbWlzc2lvbi5zbG90RHVyYXRpb24sIHQpO1xuXG4gICAgbGV0IGFjdHVhbFNwZWVkID0gcGxhbm5lZC5zcGVlZDtcbiAgICBsZXQgaW5XaW5kID0gZmFsc2U7XG4gICAgbGV0IGluTG9vcCA9IGZhbHNlO1xuICAgIGxldCBsb29wUHJvZ3Jlc3MgPSAwO1xuXG4gICAgLy8gMS4gSGVhZHdpbmQgR3VzdCBab25lOiBzYXBzIHZlbG9jaXR5IHdoaWxlIGluc2lkZSB3aW5kIHpvbmVcbiAgICBpZiAobWlzc2lvbi5oZWFkd2luZCkge1xuICAgICAgY29uc3QgaHcgPSBtaXNzaW9uLmhlYWR3aW5kO1xuICAgICAgaWYgKFxuICAgICAgICB0ID49IGh3LnN0YXJ0VGltZSAmJlxuICAgICAgICB0IDw9IGh3LmVuZFRpbWUgJiZcbiAgICAgICAgYWN0dWFsRGlzdCA+PSBody5zdGFydERpc3QgJiZcbiAgICAgICAgYWN0dWFsRGlzdCA8PSBody5lbmREaXN0XG4gICAgICApIHtcbiAgICAgICAgaW5XaW5kID0gdHJ1ZTtcbiAgICAgICAgaWYgKGFjdHVhbFNwZWVkID4gMCkge1xuICAgICAgICAgIGFjdHVhbFNwZWVkID0gTWF0aC5tYXgoLTIsIGFjdHVhbFNwZWVkIC0gaHcuZHJhZ1NwZWVkKTtcbiAgICAgICAgfSBlbHNlIGlmIChhY3R1YWxTcGVlZCA9PT0gMCkge1xuICAgICAgICAgIGFjdHVhbFNwZWVkID0gLTEuNTsgLy8gZ2VudGxlIHdpbmQgcHVzaGJhY2sgaWYgcGFya2VkIGluIGdhbGVcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBhY3R1YWxTcGVlZCA9IGFjdHVhbFNwZWVkIC0gaHcuZHJhZ1NwZWVkICogMC40O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVHJhY2sgcm9sbGluZyBlbnRyeSBzcGVlZCBvdmVyIHRoZSBhcHByb2FjaCB3aW5kb3cgKH4wLjE0cykgc28gYm91bmRhcnkgdHJhbnNpdGlvbnNcbiAgICAvLyByaWdodCBhdCB0aGUgbG9vcCBlbnRyYW5jZSAoZS5nLiBBY2NlbCBlbmRpbmcgYXQgNDBtIC0+IFNwcmludCkgcHJlc2VydmUgZW50cnkgbW9tZW50dW0uXG4gICAgcmVjZW50UGVha1NwZWVkID0gTWF0aC5tYXgoYWN0dWFsU3BlZWQsIHJlY2VudFBlYWtTcGVlZCAqIDAuOTYpO1xuXG4gICAgLy8gMi4gTG9vcC1kZS1Mb29wIEdyYXZpdHkgV2VsbFxuICAgIGlmIChtaXNzaW9uLnN0dW50TG9vcCkge1xuICAgICAgY29uc3QgbHAgPSBtaXNzaW9uLnN0dW50TG9vcDtcbiAgICAgIGNvbnN0IGxvb3BTcGFuID0gbHAuZW5kRGlzdCAtIGxwLnN0YXJ0RGlzdDtcbiAgICAgIGlmICghbG9vcENsZWFyZWQgJiYgIWxvb3BTdGFsbGVkICYmIGFjdHVhbERpc3QgPj0gbHAuc3RhcnREaXN0ICYmIGFjdHVhbFNwZWVkID4gMCkge1xuICAgICAgICBpZiAoIWxvb3BFbnRlcmVkKSB7XG4gICAgICAgICAgbG9vcEVudGVyZWQgPSB0cnVlO1xuICAgICAgICAgIGNvbnN0IGVudHJ5U3BlZWQgPSBNYXRoLm1heChhY3R1YWxTcGVlZCwgcmVjZW50UGVha1NwZWVkKTtcbiAgICAgICAgICBtYXhMb29wRW50cnlTcGVlZCA9IE1hdGgubWF4KG1heExvb3BFbnRyeVNwZWVkLCBlbnRyeVNwZWVkKTtcbiAgICAgICAgICBpZiAoZW50cnlTcGVlZCA8IGxwLm1pbkVudHJ5U3BlZWQpIHtcbiAgICAgICAgICAgIC8vIE5vdCBlbm91Z2ggZW50cnkgbW9tZW50dW06IHdpbGwgc3RhbGwgcGFydHdheSB1cCFcbiAgICAgICAgICAgIGxvb3BTdGFsbGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHN0YWxsUGVha0Rpc3QgPSBscC5zdGFydERpc3QgKyBsb29wU3BhbiAqIDAuMzY7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChsb29wU3RhbGxlZCkge1xuICAgICAgICBpZiAoYWN0dWFsRGlzdCA+IGxwLnN0YXJ0RGlzdCAtIDQpIHtcbiAgICAgICAgICAvLyBHcmF2aXR5IHB1bGxzIHJvdmVyIGJhY2sgb3V0IG9mIGxvb3BcbiAgICAgICAgICBjb25zdCBwdWxsID0gYWN0dWFsRGlzdCA+PSBzdGFsbFBlYWtEaXN0ID8gLTE0IDogLTk7XG4gICAgICAgICAgYWN0dWFsU3BlZWQgPSBNYXRoLm1pbihhY3R1YWxTcGVlZCAqIDAuMjUsIHB1bGwpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGFjdHVhbFNwZWVkID0gMDtcbiAgICAgICAgfVxuICAgICAgICBpZiAoYWN0dWFsRGlzdCA+PSBscC5zdGFydERpc3QgJiYgYWN0dWFsRGlzdCA8PSBscC5lbmREaXN0KSB7XG4gICAgICAgICAgaW5Mb29wID0gdHJ1ZTtcbiAgICAgICAgICBsb29wUHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigwLjM4LCAoYWN0dWFsRGlzdCAtIGxwLnN0YXJ0RGlzdCkgLyBsb29wU3BhbikpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGxvb3BFbnRlcmVkICYmICFsb29wQ2xlYXJlZCkge1xuICAgICAgICBpZiAoYWN0dWFsRGlzdCA+PSBscC5zdGFydERpc3QgJiYgYWN0dWFsRGlzdCA8PSBscC5lbmREaXN0KSB7XG4gICAgICAgICAgaW5Mb29wID0gdHJ1ZTtcbiAgICAgICAgICBsb29wUHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAoYWN0dWFsRGlzdCAtIGxwLnN0YXJ0RGlzdCkgLyBsb29wU3BhbikpO1xuICAgICAgICB9IGVsc2UgaWYgKGFjdHVhbERpc3QgPiBscC5lbmREaXN0KSB7XG4gICAgICAgICAgbG9vcENsZWFyZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RhdHVzIHRhZyBmb3IgbGl2ZSBzdGFnZSBjYWxsb3V0XG4gICAgbGV0IHN0YXR1c1RhZyA9ICdSRUFEWSc7XG4gICAgaWYgKGxvb3BTdGFsbGVkKSB7XG4gICAgICBzdGF0dXNUYWcgPSAnU1RBTExFRCEgTkVFRCBNT1JFIFNQRUVEJztcbiAgICB9IGVsc2UgaWYgKGluTG9vcCkge1xuICAgICAgc3RhdHVzVGFnID0gJ0xPT1AtREUtTE9PUCEnO1xuICAgIH0gZWxzZSBpZiAoaW5XaW5kKSB7XG4gICAgICBzdGF0dXNUYWcgPSBgSEVBRFdJTkQgLSR7bWlzc2lvbi5oZWFkd2luZCEuZHJhZ1NwZWVkfSBtL3NgO1xuICAgIH0gZWxzZSBpZiAoIXBsYW5uZWQuc2VnKSB7XG4gICAgICBzdGF0dXNUYWcgPSAnRU1QVFkgU0xPVCc7XG4gICAgfSBlbHNlIGlmIChNYXRoLmFicyhhY3R1YWxTcGVlZCkgPCAwLjI1KSB7XG4gICAgICBzdGF0dXNUYWcgPSAnU1RPUFBFRCBcdTIwMjIgU0xPUEUgPSAwJztcbiAgICB9IGVsc2UgaWYgKHBsYW5uZWQuc2VnID09PSAnYWNjZWwnKSB7XG4gICAgICBzdGF0dXNUYWcgPSAnQUNDRUxFUkFUSU5HIChDVVJWRSBcdTIxOTEpJztcbiAgICB9IGVsc2UgaWYgKHBsYW5uZWQuc2VnID09PSAnZGVjZWwnKSB7XG4gICAgICBzdGF0dXNUYWcgPSAnREVDRUxFUkFUSU5HIChDVVJWRSBcdTIxQjcpJztcbiAgICB9IGVsc2UgaWYgKGFjdHVhbFNwZWVkIDwgMCkge1xuICAgICAgc3RhdHVzVGFnID0gJ1JFVkVSU0lORyAoTkVHIFNMT1BFKSc7XG4gICAgfSBlbHNlIGlmIChwbGFubmVkLnNlZyA9PT0gJ3NwcmludCcpIHtcbiAgICAgIHN0YXR1c1RhZyA9ICdTVEVFUCBTTE9QRSBcdTIwMjIgRkFTVCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHN0YXR1c1RhZyA9ICdTVEVBRFkgTElORUFSIFNMT1BFJztcbiAgICB9XG5cbiAgICBzYW1wbGVzLnB1c2goe1xuICAgICAgdCxcbiAgICAgIHBsYW5uZWREaXN0OiBwbGFubmVkLmRpc3QsXG4gICAgICBhY3R1YWxEaXN0LFxuICAgICAgcGxhbm5lZFNwZWVkOiBwbGFubmVkLnNwZWVkLFxuICAgICAgYWN0dWFsU3BlZWQsXG4gICAgICBhY2NlbDogcGxhbm5lZC5hY2NlbCxcbiAgICAgIGFjdGl2ZVNsb3RJbmRleDogcGxhbm5lZC5zbG90SW5kZXgsXG4gICAgICBhY3RpdmVTZWdtZW50OiBwbGFubmVkLnNlZyxcbiAgICAgIGluTG9vcCxcbiAgICAgIGxvb3BQcm9ncmVzcyxcbiAgICAgIGxvb3BTdGFsbGVkLFxuICAgICAgbG9vcENsZWFyZWQsXG4gICAgICBpbldpbmQsXG4gICAgICBzdGF0dXNUYWcsXG4gICAgfSk7XG5cbiAgICAvLyBBZHZhbmNlIGFjdHVhbERpc3QgZm9yIG5leHQgc3RlcFxuICAgIGlmIChzIDwgc3RlcHMpIHtcbiAgICAgIGFjdHVhbERpc3QgPSBNYXRoLm1heChcbiAgICAgICAgU1RBR0VfTUlOX0RJU1QsXG4gICAgICAgIE1hdGgubWluKFNUQUdFX01BWF9ESVNULCBhY3R1YWxEaXN0ICsgYWN0dWFsU3BlZWQgKiBkdClcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBkdCxcbiAgICB0b3RhbER1cmF0aW9uLFxuICAgIHNhbXBsZXMsXG4gICAgbG9vcENsZWFyZWQsXG4gICAgbG9vcFN0YWxsZWQsXG4gICAgbWF4TG9vcEVudHJ5U3BlZWQsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVBdFRpbWUoc2ltOiBUaW1lbGluZVNpbXVsYXRpb24sIHQ6IG51bWJlcik6IFNpbVNhbXBsZSB7XG4gIGlmIChzaW0uc2FtcGxlcy5sZW5ndGggPT09IDApIHtcbiAgICByZXR1cm4ge1xuICAgICAgdDogMCxcbiAgICAgIHBsYW5uZWREaXN0OiAwLFxuICAgICAgYWN0dWFsRGlzdDogMCxcbiAgICAgIHBsYW5uZWRTcGVlZDogMCxcbiAgICAgIGFjdHVhbFNwZWVkOiAwLFxuICAgICAgYWNjZWw6IDAsXG4gICAgICBhY3RpdmVTbG90SW5kZXg6IDAsXG4gICAgICBhY3RpdmVTZWdtZW50OiBudWxsLFxuICAgICAgaW5Mb29wOiBmYWxzZSxcbiAgICAgIGxvb3BQcm9ncmVzczogMCxcbiAgICAgIGxvb3BTdGFsbGVkOiBmYWxzZSxcbiAgICAgIGxvb3BDbGVhcmVkOiBmYWxzZSxcbiAgICAgIGluV2luZDogZmFsc2UsXG4gICAgICBzdGF0dXNUYWc6ICdSRUFEWScsXG4gICAgfTtcbiAgfVxuICBjb25zdCBpZHggPSBNYXRoLm1heChcbiAgICAwLFxuICAgIE1hdGgubWluKHNpbS5zYW1wbGVzLmxlbmd0aCAtIDEsIE1hdGgucm91bmQodCAvIHNpbS5kdCkpXG4gICk7XG4gIHJldHVybiBzaW0uc2FtcGxlc1tpZHhdO1xufVxuXG4vKipcbiAqIEV2YWx1YXRlcyB3aGV0aGVyIHRoZSBwbGF5ZXIncyBzdG9yeWJvYXJkIHBhc3NlcyB0aGUgbWlzc2lvbidzIGNoZWNrcG9pbnRzICYgc3R1bnQgY3JpdGVyaWEuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU1pc3Npb24oXG4gIG1pc3Npb246IE1pc3Npb25EZWYsXG4gIHNpbTogVGltZWxpbmVTaW11bGF0aW9uLFxuICBzZWdtZW50czogKFNlZ21lbnRUeXBlIHwgbnVsbClbXVxuKTogRXZhbFJlc3VsdCB7XG4gIGlmIChtaXNzaW9uLmNhdGVnb3J5ID09PSAnc2FuZGJveCcpIHtcbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkOiB0cnVlLFxuICAgICAgc3RhcnM6IDMsXG4gICAgICBhY2N1cmFjeTogMTAwLFxuICAgICAgaGVhZGxpbmU6ICdTQU5EQk9YIFBMQVlCQUNLIENPTVBMRVRFJyxcbiAgICAgIGZlZWRiYWNrOiAnVHJ5IHRvZ2dsaW5nIERpc3RhbmNlXHUyMDEzVGltZSBhbmQgU3BlZWRcdTIwMTNUaW1lIHRvIGNvbXBhcmUgc2xvcGVzIGFuZCBjdXJ2ZXMhJyxcbiAgICAgIGNoZWNrcG9pbnRIaXRzOiBbXSxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgY2hlY2twb2ludEhpdHM6IGJvb2xlYW5bXSA9IFtdO1xuICBsZXQgdG90YWxFcnJvciA9IDA7XG4gIGxldCBmYWlsZWRSZWFzb24gPSAnJztcblxuICAvLyBDaGVjayBzdHVudCBsb29wIGZpcnN0IGlmIHByZXNlbnRcbiAgaWYgKG1pc3Npb24uc3R1bnRMb29wICYmICFzaW0ubG9vcENsZWFyZWQpIHtcbiAgICBpZiAoc2ltLmxvb3BTdGFsbGVkKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgICBzdGFyczogMCxcbiAgICAgICAgYWNjdXJhY3k6IDM1LFxuICAgICAgICBoZWFkbGluZTogJ0NVVCEgTE9PUCBTVEFMTEVEJyxcbiAgICAgICAgZmVlZGJhY2s6IGBFbnRyeSBzcGVlZCB3YXMgJHtNYXRoLnJvdW5kKHNpbS5tYXhMb29wRW50cnlTcGVlZCl9IG0vcywgYnV0IHRoZSBncmF2aXR5IGxvb3AgbmVlZHMgXHUyMjY1ICR7bWlzc2lvbi5zdHVudExvb3AubWluRW50cnlTcGVlZH0gbS9zLiBUcnkgUXVhZHJhdGljIEFjY2VsIG9yIFNwcmludCBsZWFkaW5nIGludG8gNDBtIWAsXG4gICAgICAgIGNoZWNrcG9pbnRIaXRzOiBtaXNzaW9uLmNoZWNrcG9pbnRzLm1hcCgoKSA9PiBmYWxzZSksXG4gICAgICB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgcGFzc2VkOiBmYWxzZSxcbiAgICAgIHN0YXJzOiAwLFxuICAgICAgYWNjdXJhY3k6IDI1LFxuICAgICAgaGVhZGxpbmU6ICdDVVQhIERJRCBOT1QgUkVBQ0ggTE9PUCcsXG4gICAgICBmZWVkYmFjazogYFN0ZWVwZW4geW91ciBzbG9wZXMgc28gdGhlIHJvdmVyIGVudGVycyB0aGUgNDBtXHUyMDEzNjVtIGxvb3AgYXQgXHUyMjY1ICR7bWlzc2lvbi5zdHVudExvb3AubWluRW50cnlTcGVlZH0gbS9zIWAsXG4gICAgICBjaGVja3BvaW50SGl0czogbWlzc2lvbi5jaGVja3BvaW50cy5tYXAoKCkgPT4gZmFsc2UpLFxuICAgIH07XG4gIH1cblxuICBmb3IgKGNvbnN0IGNwIG9mIG1pc3Npb24uY2hlY2twb2ludHMpIHtcbiAgICBjb25zdCBzYW1wbGUgPSBzYW1wbGVBdFRpbWUoc2ltLCBjcC50aW1lKTtcbiAgICBjb25zdCBwcmV2U2FtcGxlID0gc2FtcGxlQXRUaW1lKHNpbSwgTWF0aC5tYXgoMCwgY3AudGltZSAtIDAuMSkpO1xuICAgIGNvbnN0IGVyciA9IE1hdGguYWJzKHNhbXBsZS5hY3R1YWxEaXN0IC0gY3AuZGlzdGFuY2UpO1xuICAgIGNvbnN0IG1pblNwZWVkQXRNYXJrID0gTWF0aC5taW4oXG4gICAgICBNYXRoLmFicyhzYW1wbGUuYWN0dWFsU3BlZWQpLFxuICAgICAgTWF0aC5hYnMocHJldlNhbXBsZS5hY3R1YWxTcGVlZClcbiAgICApO1xuICAgIGNvbnN0IHN0b3BwZWRPayA9ICFjcC5yZXF1aXJlU3RvcHBlZCB8fCBtaW5TcGVlZEF0TWFyayA8IDEuMjtcbiAgICBjb25zdCBoaXQgPSBlcnIgPD0gY3AudG9sZXJhbmNlICYmIHN0b3BwZWRPaztcbiAgICBjaGVja3BvaW50SGl0cy5wdXNoKGhpdCk7XG4gICAgdG90YWxFcnJvciArPSBlcnI7XG5cbiAgICBpZiAoIWhpdCAmJiAhZmFpbGVkUmVhc29uKSB7XG4gICAgICBpZiAoY3AucmVxdWlyZVN0b3BwZWQgJiYgIXN0b3BwZWRPaykge1xuICAgICAgICBmYWlsZWRSZWFzb24gPSBgQXQgdD0ke2NwLnRpbWV9cyAoJHtjcC5sYWJlbH0pLCB0aGUgcm92ZXIgd2FzIHN0aWxsIG1vdmluZyAoJHtNYXRoLnJvdW5kKHByZXZTYW1wbGUuYWN0dWFsU3BlZWQpfSBtL3MpISBVc2UgYSBmbGF0IFN0YXRpb25hcnkgUGF1c2UgKHNsb3BlID0gMCkgdG8gc3RvcC5gO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgZGlyID0gc2FtcGxlLmFjdHVhbERpc3QgPCBjcC5kaXN0YW5jZSA/ICdzaG9ydCBvZicgOiAncGFzdCc7XG4gICAgICAgIGZhaWxlZFJlYXNvbiA9IGBBdCB0PSR7Y3AudGltZX1zICgke2NwLmxhYmVsfSksIHJvdmVyIHdhcyBhdCAke01hdGgucm91bmQoc2FtcGxlLmFjdHVhbERpc3QpfW0gKCR7ZGlyfSB0aGUgJHtjcC5kaXN0YW5jZX1tIG1hcmspLiBBZGp1c3QgeW91ciBzbG9wZXMhYDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhbGxIaXQgPSBjaGVja3BvaW50SGl0cy5ldmVyeShCb29sZWFuKTtcbiAgY29uc3QgYXZnRXJyID1cbiAgICBtaXNzaW9uLmNoZWNrcG9pbnRzLmxlbmd0aCA+IDAgPyB0b3RhbEVycm9yIC8gbWlzc2lvbi5jaGVja3BvaW50cy5sZW5ndGggOiAwO1xuICBjb25zdCBhY2N1cmFjeSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgxMDAgLSBhdmdFcnIgKiAyLjUpKSk7XG5cbiAgaWYgKCFhbGxIaXQpIHtcbiAgICBpZiAobWlzc2lvbi5oZWFkd2luZCkge1xuICAgICAgZmFpbGVkUmVhc29uICs9ICcgV2F0Y2ggdGhlIGRhc2hlZCBjb3JhbCBsaW5lIFx1MjAxNCBoZWFkd2luZCBzYXBzIC0xMCBtL3MhJztcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICBzdGFyczogMCxcbiAgICAgIGFjY3VyYWN5LFxuICAgICAgaGVhZGxpbmU6ICdDVVQhIFJFVEFLRSBORUVERUQnLFxuICAgICAgZmVlZGJhY2s6IGZhaWxlZFJlYXNvbiB8fCAnTWlzc2VkIGEgY3VlIG1hcmsuIEFkanVzdCB5b3VyIGdyYXBoIHNlZ21lbnRzIGFuZCB0cnkgYWdhaW4hJyxcbiAgICAgIGNoZWNrcG9pbnRIaXRzLFxuICAgIH07XG4gIH1cblxuICAvLyBDaGVjayBpZiBwbGF5ZXIgdXNlZCBub25saW5lYXIgY3VydmVzIHdoZW4gbWlzc2lvbiBoaWdobGlnaHRzIHRoZW1cbiAgY29uc3QgdXNlZE5vbmxpbmVhciA9IHNlZ21lbnRzLnNvbWUoKHMpID0+IHMgPT09ICdhY2NlbCcgfHwgcyA9PT0gJ2RlY2VsJyk7XG4gIGxldCBzdGFycyA9IDM7XG4gIGlmIChhdmdFcnIgPiA2KSBzdGFycyA9IDI7XG4gIGlmIChhdmdFcnIgPiAxMSkgc3RhcnMgPSAxO1xuXG4gIGxldCBwcmFpc2UgPSAnRXZlcnkgbWFyayBoaXQgcmlnaHQgb24gY3VlISc7XG4gIGlmIChtaXNzaW9uLmlkID09PSAndGFrZTFfY2FtZXJhJykge1xuICAgIHByYWlzZSA9ICdTcG90IG9uISBZb3UgcGFpcmVkIHN0ZWFkeSBsaW5lYXIgc2xvcGUsIGEgZmxhdCB6ZXJvLXNsb3BlIHN0b3AsIGFuZCBhIHN0ZWVwIHNwcmludC4nO1xuICB9IGVsc2UgaWYgKG1pc3Npb24uaWQgPT09ICd0YWtlMl9wYXVzZV9yZXZlcnNlJykge1xuICAgIHByYWlzZSA9ICdCcmlsbGlhbnQgZGlyZWN0aW5nISBGbGF0IGxpbmUgcGF1c2VkIGNsZWFubHkgYXQgNDBtLCB0aGVuIG5lZ2F0aXZlIHNsb3BlIHJldmVyc2VkIHNtb290aGx5Lic7XG4gIH0gZWxzZSBpZiAobWlzc2lvbi5pZCA9PT0gJ3Rha2UzX2FjY2VsJykge1xuICAgIHByYWlzZSA9IHVzZWROb25saW5lYXJcbiAgICAgID8gJ1NpbGt5IHNtb290aCEgWW91ciBxdWFkcmF0aWMgYWNjZWxlcmF0aW9uIGFuZCBkZWNlbGVyYXRpb24gY3VydmVzIG5haWxlZCB0aGUgc29mdCBzdG9wLidcbiAgICAgIDogJ1lvdSBoaXQgdGhlIG1hcmtzISBUcnkgUXVhZHJhdGljIEFjY2VsICsgRGVjZWwgQ3VydmUgdG8gc2VlIGhvdyBub25saW5lYXIgY3VydmVzIGNoYW5nZSBzcGVlZC4nO1xuICB9IGVsc2UgaWYgKG1pc3Npb24uaWQgPT09ICdzdHVudDFfbG9vcCcpIHtcbiAgICBwcmFpc2UgPSBgQ2xlYXJlZCB0aGUgMzYwXHUwMEIwIEdyYXZpdHkgTG9vcCBhdCAke01hdGgucm91bmQoc2ltLm1heExvb3BFbnRyeVNwZWVkKX0gbS9zIGFuZCBzdHVjayB0aGUgbGFuZGluZyFgO1xuICB9IGVsc2UgaWYgKG1pc3Npb24uaWQgPT09ICdzdHVudDJfaGVhZHdpbmQnKSB7XG4gICAgcHJhaXNlID0gJ0F3ZXNvbWUgYWRhcHRhdGlvbiEgWW91ciBzdGVlcGVyIHNwZWVkIHNsb3BlcyBwb3dlcmVkIHJpZ2h0IHRocm91Z2ggdGhlIC0xMCBtL3MgaGVhZHdpbmQhJztcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgcGFzc2VkOiB0cnVlLFxuICAgIHN0YXJzLFxuICAgIGFjY3VyYWN5LFxuICAgIGhlYWRsaW5lOiBgVEhBVCdTIEEgV1JBUCEgJHsnXHUyNjA1Jy5yZXBlYXQoc3RhcnMpfSR7J1x1MjYwNicucmVwZWF0KDMgLSBzdGFycyl9YCxcbiAgICBmZWVkYmFjazogcHJhaXNlLFxuICAgIGNoZWNrcG9pbnRIaXRzLFxuICB9O1xufVxuXG4vKipcbiAqIENsYXNzaWZpZXMgYSB1c2VyJ3MgZnJlZWhhbmQgZHJhZyB2ZWN0b3IgKGR4X3NlY29uZHMsIGR5X21ldGVycykgYW5kIGN1cnZhdHVyZVxuICogaW50byB0aGUgY2xvc2VzdCBwaWVjZXdpc2Ugc2VnbWVudCB0eXBlIHNvIHNrZXRjaGluZyBvbiB0aGUgZ3JhcGggZmVlbHMgZWZmb3J0bGVzcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNsYXNzaWZ5U2tldGNoRHJhZyhcbiAgZHlNZXRlcnM6IG51bWJlcixcbiAgbWlkT2Zmc2V0TWV0ZXJzOiBudW1iZXJcbik6IFNlZ21lbnRUeXBlIHtcbiAgaWYgKE1hdGguYWJzKGR5TWV0ZXJzKSA8IDcpIHJldHVybiAncGF1c2UnO1xuICBpZiAoZHlNZXRlcnMgPCAtNykgcmV0dXJuICdyZXZlcnNlJztcbiAgLy8gUG9zaXRpdmUgY2xpbWI6IGNoZWNrIGN1cnZhdHVyZSB2cyBsaW5lYXIgc3RlZXBuZXNzXG4gIGlmIChkeU1ldGVycyA+PSAyMCAmJiBkeU1ldGVycyA8PSAzNikge1xuICAgIGlmIChtaWRPZmZzZXRNZXRlcnMgPCAtMy41KSByZXR1cm4gJ2FjY2VsJzsgLy8gYm93ZWQgZG93bndhcmQgLT4gY29udmV4IGFjY2VsZXJhdGluZyBjdXJ2ZVxuICAgIGlmIChtaWRPZmZzZXRNZXRlcnMgPiAzLjUpIHJldHVybiAnZGVjZWwnOyAvLyBib3dlZCB1cHdhcmQgLT4gY29uY2F2ZSBkZWNlbGVyYXRpbmcgY3VydmVcbiAgfVxuICBpZiAoZHlNZXRlcnMgPj0gMzEpIHJldHVybiAnc3ByaW50JztcbiAgcmV0dXJuICdzdGVhZHknO1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFN0dWRpb0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICAvLyBQcm9jZWR1cmFsIHNwZWVkLW1hcHBlZCByb3ZlciBlbGVjdHJpYyBtb3RvciB3aGlyciAob24gYXVkaW8uY29udGV4dCAtPiBhdWRpby5zZnhHYWluKVxuICBwcml2YXRlIG1vdG9yT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG1vdG9yU3ViT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG1vdG9yR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtb3RvckZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2tpbmV0aWNfc3Rvcnlib2FyZF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9zdHVkaW9fYmdtLm1wMycsXG4gICAgICBzbmFwOiAnYXNzZXRzL2F1ZGlvL3NuYXAud2F2JyxcbiAgICAgIGNsYXBwZXI6ICdhc3NldHMvYXVkaW8vY2xhcHBlci53YXYnLFxuICAgICAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zdWNjZXNzLndhdicsXG4gICAgICByZXRha2U6ICdhc3NldHMvYXVkaW8vcmV0YWtlLndhdicsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3RpY2sud2F2JyxcbiAgICAgIGVyYXNlOiAnYXNzZXRzL2F1ZGlvL2VyYXNlLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICAgIHRoaXMuZW5zdXJlTW90b3JOb2RlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVNb3Rvck5vZGVzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vdG9yT3NjIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQgfHwgIXRoaXMuYXVkaW8uc2Z4R2FpbikgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSA0MjA7XG4gICAgICBmaWx0ZXIuUS52YWx1ZSA9IDEuNDtcblxuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBnYWluLmdhaW4udmFsdWUgPSAwLjAwMDE7XG5cbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnZhbHVlID0gOTU7XG5cbiAgICAgIGNvbnN0IHN1YiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBzdWIudHlwZSA9ICdzaW5lJztcbiAgICAgIHN1Yi5mcmVxdWVuY3kudmFsdWUgPSA0ODtcblxuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIHN1Yi5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdCh0aGlzLmF1ZGlvLnNmeEdhaW4pO1xuXG4gICAgICBvc2Muc3RhcnQoKTtcbiAgICAgIHN1Yi5zdGFydCgpO1xuXG4gICAgICB0aGlzLm1vdG9yT3NjID0gb3NjO1xuICAgICAgdGhpcy5tb3RvclN1Yk9zYyA9IHN1YjtcbiAgICAgIHRoaXMubW90b3JGaWx0ZXIgPSBmaWx0ZXI7XG4gICAgICB0aGlzLm1vdG9yR2FpbiA9IGdhaW47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgaWYgY29udGV4dCBpcyBzdXNwZW5kZWQvdW5hdmFpbGFibGVcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogTWFwcyBsaXZlIHJvdmVyIHNwZWVkIChtL3MpIHRvIGEgc3VidGxlIGVsZWN0cmljIG1vdG9yIHBpdGNoICYgdm9sdW1lLlxuICAgKiBHb2VzIGNvbXBsZXRlbHkgc2lsZW50IHdoZW4gc3BlZWQgPT0gMCAoU3RhdGlvbmFyeSBQYXVzZSkgb3Igbm90IHBsYXlpbmchXG4gICAqL1xuICB1cGRhdGVNb3RvcihzcGVlZE1wczogbnVtYmVyLCBpc1BsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubW90b3JPc2MgfHwgIXRoaXMubW90b3JTdWJPc2MgfHwgIXRoaXMubW90b3JHYWluIHx8ICF0aGlzLm1vdG9yRmlsdGVyIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBhYnNWID0gTWF0aC5hYnMoc3BlZWRNcHMpO1xuXG4gICAgaWYgKCFpc1BsYXlpbmcgfHwgYWJzViA8IDAuMzUgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMubW90b3JHYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKDAuMDAwMSwgbm93LCAwLjA0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBub3JtID0gTWF0aC5taW4oMSwgYWJzViAvIDMwKTtcbiAgICBjb25zdCBmcmVxID0gOTUgKyBub3JtICogMjEwICsgKHNwZWVkTXBzIDwgMCA/IDM1IDogMCk7XG4gICAgdGhpcy5tb3Rvck9zYy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGZyZXEsIG5vdywgMC4wNSk7XG4gICAgdGhpcy5tb3RvclN1Yk9zYy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGZyZXEgKiAwLjUsIG5vdywgMC4wNSk7XG4gICAgdGhpcy5tb3RvckZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKDI4MCArIG5vcm0gKiA2NTAsIG5vdywgMC4wNSk7XG4gICAgdGhpcy5tb3RvckdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoMC4wNCArIG5vcm0gKiAwLjA3NSwgbm93LCAwLjA1KTtcbiAgfVxuXG4gIHBsYXlTbmFwKHBpdGNoUmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc25hcCcsIHsgdm9sdW1lOiAwLjc1LCByYXRlOiBwaXRjaFJhdGUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlDbGFwcGVyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xhcHBlcicsIHsgdm9sdW1lOiAwLjksIHJhdGU6IDEuMCB9KTtcbiAgfVxuXG4gIHBsYXlTdWNjZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3VjY2VzcycsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcGxheVJldGFrZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JldGFrZScsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcGxheVRpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHBsYXlFcmFzZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2VyYXNlJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5hdWRpby5zZXRNdXRlZChuZXh0KTtcbiAgICBpZiAobmV4dCkge1xuICAgICAgdGhpcy51cGRhdGVNb3RvcigwLCBmYWxzZSk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1vdG9yT3NjPy5zdG9wKCk7XG4gICAgICB0aGlzLm1vdG9yU3ViT3NjPy5zdG9wKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBNaXNzaW9uRGVmLCBTaW1TYW1wbGUgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBTVEFHRV9NQVhfRElTVCB9IGZyb20gJy4uL21hdGgvbW90aW9uTW9kZWwnO1xuXG5pbnRlcmZhY2UgQ2hlY2twb2ludFZpc3VhbCB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGRpc3Q6IG51bWJlcjtcbiAgdGltZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdFB1ZmYge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgV2luZFN0cmVhayB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBsZW46IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFN0YWdlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRyYWNrR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJ1bGVyTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgcHJpdmF0ZSByb3ZlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkcm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdHVudExvb3BTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgd2luZEZhblNwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsb29wQmFkZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB3aW5kQmFkZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHN0YXR1c0JnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0YXR1c1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIGNoZWNrcG9pbnRzOiBDaGVja3BvaW50VmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0UHVmZnM6IER1c3RQdWZmW10gPSBbXTtcbiAgcHJpdmF0ZSB3aW5kU3RyZWFrczogV2luZFN0cmVha1tdID0gW107XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5IGNvbXB1dGVkIG9uIGNyZWF0ZSgpIGFuZCBzY2FsZSAncmVzaXplJ1xuICBwcml2YXRlIHRyYWNrTGVmdCA9IDY0O1xuICBwcml2YXRlIHRyYWNrUmlnaHQgPSA5MDA7XG4gIHByaXZhdGUgdHJhY2tZID0gMjQwO1xuICBwcml2YXRlIHJvdmVyU2NhbGUgPSAwLjI0O1xuICBwcml2YXRlIGxvb3BDZW50ZXJYID0gNTAwO1xuICBwcml2YXRlIGxvb3BDZW50ZXJZID0gMTcwO1xuICBwcml2YXRlIGxvb3BSYWRpdXMgPSA2NDtcblxuICAvLyBMaXZlIHN0YXRlIHN5bmNlZCBmcm9tIG1haW4gY29udHJvbGxlclxuICBwcml2YXRlIG1pc3Npb246IE1pc3Npb25EZWYgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzYW1wbGU6IFNpbVNhbXBsZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRhcmdldERyb25lRGlzdDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNEZW1vTW9kZSA9IHRydWU7XG4gIHByaXZhdGUgaXNDcmVhdGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGVtb1BoYXNlID0gMDtcbiAgcHJpdmF0ZSBib2JUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSBvblJlYWR5Q2I/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdTdGFnZVNjZW5lJyk7XG4gIH1cblxuICBzZXRSZWFkeUNhbGxiYWNrKGNiOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5vblJlYWR5Q2IgPSBjYjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdHVkaW9fc3RhZ2UnLCAnYXNzZXRzL2JhY2tncm91bmRzL3N0dWRpb19zdGFnZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JvdmVyJywgJ2Fzc2V0cy9zcHJpdGVzL3JvdmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZHJvbmUnLCAnYXNzZXRzL3Nwcml0ZXMvZHJvbmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjbGFwcGVyX2NoZWNrcG9pbnQnLCAnYXNzZXRzL3Nwcml0ZXMvY2xhcHBlcl9jaGVja3BvaW50LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2luZF9mYW4nLCAnYXNzZXRzL3Nwcml0ZXMvd2luZF9mYW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdHVudF9sb29wJywgJ2Fzc2V0cy9zcHJpdGVzL3N0dW50X2xvb3AucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5pc0NyZWF0ZWQgPSB0cnVlO1xuICAgIHRoaXMucnVsZXJMYWJlbHMgPSBbXTtcbiAgICB0aGlzLmNoZWNrcG9pbnRzID0gW107XG4gICAgdGhpcy5kdXN0UHVmZnMgPSBbXTtcbiAgICB0aGlzLndpbmRTdHJlYWtzID0gW107XG5cbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0dWRpb19zdGFnZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy50cmFja0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTEpO1xuXG4gICAgdGhpcy5kcm9uZSA9IHRoaXMuYWRkLmltYWdlKDE2MCwgODAsICdkcm9uZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMucm92ZXIgPSB0aGlzLmFkZC5pbWFnZSgxMDAsIDIwMCwgJ3JvdmVyJykuc2V0T3JpZ2luKDAuNSwgMC44OCkuc2V0RGVwdGgoMTQpO1xuXG4gICAgdGhpcy5zdGF0dXNCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuICAgIHRoaXMuc3RhdHVzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgxMDAsIDE0MCwgJ1JFQURZJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNmNmYwZTQnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIxKTtcblxuICAgIC8vIENyZWF0ZSAxMSBkaXN0YW5jZSBydWxlciBsYWJlbHMgKDBtLi4xMDBtIHN0ZXAgMTApXG4gICAgZm9yIChsZXQgbSA9IDA7IG0gPD0gU1RBR0VfTUFYX0RJU1Q7IG0gKz0gMTApIHtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGAke219bWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6ICcjZGNlNGVlJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAgIC5zZXREZXB0aCg1KTtcbiAgICAgIHRoaXMucnVsZXJMYWJlbHMucHVzaChsYmwpO1xuICAgIH1cblxuICAgIC8vIEluaXRpYWxpemUgd2luZCBzdHJlYWtzIHBvb2xcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIHRoaXMud2luZFN0cmVha3MucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIGxlbjogMjYgKyBNYXRoLnJhbmRvbSgpICogMzgsXG4gICAgICAgIHNwZWVkOiAyMjAgKyBNYXRoLnJhbmRvbSgpICogMTkwLFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiB0aGlzLnJlbGF5b3V0KCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0NyZWF0ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlbGF5b3V0KCk7XG4gICAgaWYgKHRoaXMubWlzc2lvbikge1xuICAgICAgdGhpcy5yZWJ1aWxkTWlzc2lvblByb3BzKCk7XG4gICAgfVxuICAgIHRoaXMub25SZWFkeUNiPy4oKTtcbiAgfVxuXG4gIHNldERlbW9Nb2RlKGRlbW86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzRGVtb01vZGUgPSBkZW1vO1xuICB9XG5cbiAgc2V0TWlzc2lvbihtaXNzaW9uOiBNaXNzaW9uRGVmKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uID0gbWlzc2lvbjtcbiAgICBpZiAodGhpcy5pc0NyZWF0ZWQpIHtcbiAgICAgIHRoaXMucmVidWlsZE1pc3Npb25Qcm9wcygpO1xuICAgICAgdGhpcy5yZWxheW91dCgpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVNhbXBsZShzYW1wbGU6IFNpbVNhbXBsZSwgdGFyZ2V0RHJvbmVEaXN0OiBudW1iZXIgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zYW1wbGUgPSBzYW1wbGU7XG4gICAgdGhpcy50YXJnZXREcm9uZURpc3QgPSB0YXJnZXREcm9uZURpc3Q7XG4gIH1cblxuICBwcml2YXRlIGRpc3RUb1goZGlzdDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBmcmFjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgZGlzdCAvIFNUQUdFX01BWF9ESVNUKSk7XG4gICAgcmV0dXJuIHRoaXMudHJhY2tMZWZ0ICsgZnJhYyAqICh0aGlzLnRyYWNrUmlnaHQgLSB0aGlzLnRyYWNrTGVmdCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRNaXNzaW9uUHJvcHMoKTogdm9pZCB7XG4gICAgLy8gQ2xlYW4gdXAgb2xkIG1pc3Npb24gcHJvcHNcbiAgICBmb3IgKGNvbnN0IGNwIG9mIHRoaXMuY2hlY2twb2ludHMpIHtcbiAgICAgIGNwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBjcC5sYWJlbC5kZXN0cm95KCk7XG4gICAgICBjcC5yaW5nLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5jaGVja3BvaW50cyA9IFtdO1xuXG4gICAgdGhpcy5zdHVudExvb3BTcHJpdGU/LmRlc3Ryb3koKTtcbiAgICB0aGlzLnN0dW50TG9vcFNwcml0ZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLmxvb3BCYWRnZT8uZGVzdHJveSgpO1xuICAgIHRoaXMubG9vcEJhZGdlID0gdW5kZWZpbmVkO1xuXG4gICAgdGhpcy53aW5kRmFuU3ByaXRlPy5kZXN0cm95KCk7XG4gICAgdGhpcy53aW5kRmFuU3ByaXRlID0gdW5kZWZpbmVkO1xuICAgIHRoaXMud2luZEJhZGdlPy5kZXN0cm95KCk7XG4gICAgdGhpcy53aW5kQmFkZ2UgPSB1bmRlZmluZWQ7XG5cbiAgICBpZiAoIXRoaXMubWlzc2lvbikgcmV0dXJuO1xuXG4gICAgLy8gQ2xhcHBlcmJvYXJkIGNoZWNrcG9pbnRzIChjb21iaW5lIGNvLWxvY2F0ZWQgZGlzdGFuY2VzIHNvIGxhYmVscyBuZXZlciBvdmVybGFwKVxuICAgIGNvbnN0IGdyb3VwZWQgPSBuZXcgTWFwPG51bWJlciwgeyB0aW1lczogbnVtYmVyW107IHN0b3BwZWQ6IGJvb2xlYW4gfT4oKTtcbiAgICBmb3IgKGNvbnN0IGNwIG9mIHRoaXMubWlzc2lvbi5jaGVja3BvaW50cykge1xuICAgICAgY29uc3QgZXhpc3RpbmcgPSBncm91cGVkLmdldChjcC5kaXN0YW5jZSk7XG4gICAgICBpZiAoZXhpc3RpbmcpIHtcbiAgICAgICAgZXhpc3RpbmcudGltZXMucHVzaChjcC50aW1lKTtcbiAgICAgICAgaWYgKGNwLnJlcXVpcmVTdG9wcGVkKSBleGlzdGluZy5zdG9wcGVkID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdyb3VwZWQuc2V0KGNwLmRpc3RhbmNlLCB7IHRpbWVzOiBbY3AudGltZV0sIHN0b3BwZWQ6IEJvb2xlYW4oY3AucmVxdWlyZVN0b3BwZWQpIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2Rpc3QsIGluZm9dIG9mIGdyb3VwZWQuZW50cmllcygpKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgJ2NsYXBwZXJfY2hlY2twb2ludCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSgwLCAwLCA3LCAweGUyOWQyMiwgMC4yNSlcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDIsIDB4ZTI5ZDIyLCAwLjkpXG4gICAgICAgIC5zZXREZXB0aCg1KTtcbiAgICAgIGNvbnN0IHRpbWVTdHIgPVxuICAgICAgICBpbmZvLnRpbWVzLmxlbmd0aCA+IDFcbiAgICAgICAgICA/IGAke01hdGgubWluKC4uLmluZm8udGltZXMpfVx1MjAxMyR7TWF0aC5tYXgoLi4uaW5mby50aW1lcyl9c2BcbiAgICAgICAgICA6IGAke2luZm8udGltZXNbMF19c2A7XG4gICAgICBjb25zdCB0ZXh0ID0gYCR7ZGlzdH1tIEAgJHt0aW1lU3RyfSR7aW5mby5zdG9wcGVkID8gJyBcdTIzRjgnIDogJyd9YDtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgdGV4dCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgICBjb2xvcjogJyMxZTI2MzEnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmNmYwZTQnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNCwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldERlcHRoKDgpO1xuICAgICAgdGhpcy5jaGVja3BvaW50cy5wdXNoKHsgc3ByaXRlLCBsYWJlbCwgcmluZywgZGlzdCwgdGltZTogaW5mby50aW1lc1swXSB9KTtcbiAgICB9XG5cbiAgICAvLyBTdHVudCBMb29wLWRlLUxvb3AgcHJvcFxuICAgIGlmICh0aGlzLm1pc3Npb24uc3R1bnRMb29wKSB7XG4gICAgICB0aGlzLnN0dW50TG9vcFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCAnc3R1bnRfbG9vcCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjk2KVxuICAgICAgICAuc2V0RGVwdGgoNyk7XG4gICAgICB0aGlzLmxvb3BCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGBMT09QIFx1MjI2NSAke3RoaXMubWlzc2lvbi5zdHVudExvb3AubWluRW50cnlTcGVlZH0gbS9zYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyMxZTI2MzEnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmNmQyN2EnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldERlcHRoKDkpO1xuICAgIH1cblxuICAgIC8vIFN0dWRpbyBXaW5kIEZhbiBwcm9wXG4gICAgaWYgKHRoaXMubWlzc2lvbi5oZWFkd2luZCkge1xuICAgICAgdGhpcy53aW5kRmFuU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICd3aW5kX2ZhbicpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjk2KVxuICAgICAgICAuc2V0RGVwdGgoOSk7XG4gICAgICB0aGlzLndpbmRCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KFxuICAgICAgICAgIDAsXG4gICAgICAgICAgMCxcbiAgICAgICAgICBgV0lORCAtJHt0aGlzLm1pc3Npb24uaGVhZHdpbmQuZHJhZ1NwZWVkfSBtL3MgKCR7dGhpcy5taXNzaW9uLmhlYWR3aW5kLnN0YXJ0VGltZX1cdTIwMTMke3RoaXMubWlzc2lvbi5oZWFkd2luZC5lbmRUaW1lfXMpYCxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2Y2ZjBlNCcsXG4gICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMjQ5Njg5JyxcbiAgICAgICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgICAgIH1cbiAgICAgICAgKVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldERlcHRoKDEwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBpZiAodyA8PSAwIHx8IGggPD0gMCB8fCAhdGhpcy5iZykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXIgc3RhZ2UgY2xlYW5seSB3aXRoIHN0dWRpb19zdGFnZS5wbmcgKDIwNDh4MTAyNClcbiAgICBjb25zdCBzY2FsZUJnID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKHNjYWxlQmcpO1xuXG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDQ0LCBNYXRoLm1pbig3NiwgdyAqIDAuMDYpKTtcbiAgICB0aGlzLnRyYWNrTGVmdCA9IHBhZFg7XG4gICAgdGhpcy50cmFja1JpZ2h0ID0gdyAtIHBhZFg7XG4gICAgdGhpcy50cmFja1kgPSBNYXRoLnJvdW5kKGggKiAwLjgzKTtcblxuICAgIC8vIFNjYWxlIHNwcml0ZXMgcHJvcG9ydGlvbmFsbHkgdG8gc3RhZ2UgaGVpZ2h0XG4gICAgY29uc3QgdW5pdFNjYWxlID0gTWF0aC5tYXgoMC4xNCwgTWF0aC5taW4oMC4yOCwgaCAvIDk0MCkpO1xuICAgIHRoaXMucm92ZXJTY2FsZSA9IHVuaXRTY2FsZSAqIDAuOTU7XG4gICAgdGhpcy5yb3Zlci5zZXRTY2FsZSh0aGlzLnJvdmVyU2NhbGUpO1xuICAgIHRoaXMuZHJvbmUuc2V0U2NhbGUodW5pdFNjYWxlICogMC43Mik7XG5cbiAgICAvLyBEcmF3IHN0dWRpbyBmbG9vciB0cmFjayAmIGRpc3RhbmNlIHJ1bGVyXG4gICAgdGhpcy50cmFja0dmeC5jbGVhcigpO1xuICAgIC8vIERhcmsgc2xhdGUgdHJhY2sgc3RyaXBcbiAgICB0aGlzLnRyYWNrR2Z4LmZpbGxTdHlsZSgweDFmMjYzMCwgMC45Mik7XG4gICAgdGhpcy50cmFja0dmeC5maWxsUmVjdCgwLCB0aGlzLnRyYWNrWSwgdywgaCAtIHRoaXMudHJhY2tZKTtcblxuICAgIC8vIENyaXNwIGNyZWFtIHRvcCB0cmFjayByYWlsXG4gICAgdGhpcy50cmFja0dmeC5saW5lU3R5bGUoMywgMHhmNmYwZTQsIDAuOTUpO1xuICAgIHRoaXMudHJhY2tHZngubGluZUJldHdlZW4odGhpcy50cmFja0xlZnQsIHRoaXMudHJhY2tZLCB0aGlzLnRyYWNrUmlnaHQsIHRoaXMudHJhY2tZKTtcblxuICAgIC8vIERpc3RhbmNlIHRpY2tzXG4gICAgZm9yIChsZXQgbSA9IDA7IG0gPD0gU1RBR0VfTUFYX0RJU1Q7IG0gKz0gNSkge1xuICAgICAgY29uc3QgeCA9IHRoaXMuZGlzdFRvWChtKTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBtICUgMTAgPT09IDA7XG4gICAgICB0aGlzLnRyYWNrR2Z4LmxpbmVTdHlsZShpc01ham9yID8gMiA6IDEsIDB4OWFhN2I4LCBpc01ham9yID8gMC45NSA6IDAuNDUpO1xuICAgICAgdGhpcy50cmFja0dmeC5saW5lQmV0d2Vlbih4LCB0aGlzLnRyYWNrWSwgeCwgdGhpcy50cmFja1kgKyAoaXNNYWpvciA/IDEwIDogNSkpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIHJ1bGVyIGxhYmVsc1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgNjQwO1xuICAgIHRoaXMucnVsZXJMYWJlbHMuZm9yRWFjaCgobGJsLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG0gPSBpZHggKiAxMDtcbiAgICAgIGxibC5zZXRQb3NpdGlvbih0aGlzLmRpc3RUb1gobSksIHRoaXMudHJhY2tZICsgMTIpO1xuICAgICAgbGJsLnNldFZpc2libGUoIWNvbXBhY3QgfHwgbSAlIDIwID09PSAwKTtcbiAgICB9KTtcblxuICAgIC8vIFBvc2l0aW9uIG1pc3Npb24gY2hlY2twb2ludHMgKG9wYXF1ZSBjbGFwcGVyYm9hcmQgaGVpZ2h0IGlzIDI3NnB4IGluc2lkZSA1MTJweCBjYW52YXMpXG4gICAgY29uc3QgcHJvcFNjYWxlID0gTWF0aC5tYXgoMC4xNCwgTWF0aC5taW4oMC4yNSwgaCAvIDEwODApKTtcbiAgICBmb3IgKGNvbnN0IGNwIG9mIHRoaXMuY2hlY2twb2ludHMpIHtcbiAgICAgIGNvbnN0IGN4ID0gdGhpcy5kaXN0VG9YKGNwLmRpc3QpO1xuICAgICAgY3Auc3ByaXRlLnNldFBvc2l0aW9uKGN4LCB0aGlzLnRyYWNrWSArIDIpLnNldFNjYWxlKHByb3BTY2FsZSk7XG4gICAgICBjcC5yaW5nLnNldFBvc2l0aW9uKGN4LCB0aGlzLnRyYWNrWSk7XG4gICAgICBjcC5sYWJlbC5zZXRQb3NpdGlvbihjeCwgdGhpcy50cmFja1kgLSAyNzYgKiBwcm9wU2NhbGUgLSA4KTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBTdHVudCBMb29wXG4gICAgaWYgKHRoaXMubWlzc2lvbj8uc3R1bnRMb29wICYmIHRoaXMuc3R1bnRMb29wU3ByaXRlKSB7XG4gICAgICBjb25zdCBtaWREaXN0ID0gKHRoaXMubWlzc2lvbi5zdHVudExvb3Auc3RhcnREaXN0ICsgdGhpcy5taXNzaW9uLnN0dW50TG9vcC5lbmREaXN0KSAqIDAuNTtcbiAgICAgIGNvbnN0IGx4ID0gdGhpcy5kaXN0VG9YKG1pZERpc3QpO1xuICAgICAgY29uc3QgbG9vcERpc3BsYXlIID0gTWF0aC5tYXgoMTA1LCBNYXRoLm1pbihoICogMC42MiwgMTg1KSk7XG4gICAgICBjb25zdCBsb29wU2NhbGUgPSBsb29wRGlzcGxheUggLyAzMzQ7IC8vIG9wYXF1ZSBib2R5IGhlaWdodCBmcm9tIHBhcnRzIG1ldGFkYXRhXG4gICAgICB0aGlzLnN0dW50TG9vcFNwcml0ZS5zZXRQb3NpdGlvbihseCwgdGhpcy50cmFja1kgKyA0KS5zZXRTY2FsZShsb29wU2NhbGUpO1xuICAgICAgdGhpcy5sb29wQ2VudGVyWCA9IGx4O1xuICAgICAgdGhpcy5sb29wUmFkaXVzID0gbG9vcERpc3BsYXlIICogMC4zNztcbiAgICAgIHRoaXMubG9vcENlbnRlclkgPSB0aGlzLnRyYWNrWSAtIHRoaXMubG9vcFJhZGl1cyAtIDEwO1xuICAgICAgdGhpcy5sb29wQmFkZ2U/LnNldFBvc2l0aW9uKGx4LCB0aGlzLmxvb3BDZW50ZXJZIC0gdGhpcy5sb29wUmFkaXVzIC0gMTQpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIFdpbmQgRmFuIChvcGFxdWUgaGVpZ2h0IH4yODBweCBpbnNpZGUgNTEycHggY2FudmFzKVxuICAgIGlmICh0aGlzLm1pc3Npb24/LmhlYWR3aW5kICYmIHRoaXMud2luZEZhblNwcml0ZSkge1xuICAgICAgY29uc3QgZnggPSB0aGlzLmRpc3RUb1goTWF0aC5taW4oOTYsIHRoaXMubWlzc2lvbi5oZWFkd2luZC5lbmREaXN0ICsgNikpO1xuICAgICAgY29uc3QgZmFuU2NhbGUgPSBNYXRoLm1heCgwLjE2LCBNYXRoLm1pbigwLjI4LCBoIC8gMTAwMCkpO1xuICAgICAgdGhpcy53aW5kRmFuU3ByaXRlLnNldFBvc2l0aW9uKGZ4LCB0aGlzLnRyYWNrWSArIDIpLnNldFNjYWxlKGZhblNjYWxlKTtcbiAgICAgIHRoaXMud2luZEJhZGdlPy5zZXRQb3NpdGlvbihcbiAgICAgICAgdGhpcy5kaXN0VG9YKCh0aGlzLm1pc3Npb24uaGVhZHdpbmQuc3RhcnREaXN0ICsgdGhpcy5taXNzaW9uLmhlYWR3aW5kLmVuZERpc3QpICogMC41KSxcbiAgICAgICAgTWF0aC5tYXgoMjYsIHRoaXMudHJhY2tZIC0gMjgwICogZmFuU2NhbGUgLSAxNilcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5ib2JUaW1lciArPSBkdDtcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG5cbiAgICBsZXQgZGlzdCA9IDEyO1xuICAgIGxldCBzcGVlZCA9IDEwO1xuICAgIGxldCBpbkxvb3AgPSBmYWxzZTtcbiAgICBsZXQgbG9vcFByb2dyZXNzID0gMDtcbiAgICBsZXQgaW5XaW5kID0gZmFsc2U7XG4gICAgbGV0IHN0YXR1c1RhZyA9ICdSRUFEWSc7XG5cbiAgICBpZiAodGhpcy5pc0RlbW9Nb2RlKSB7XG4gICAgICAvLyBHZW50bGUgc3R1ZGlvIGRlbW8gbG9vcCBiZWhpbmQgdGhlIHRpdGxlIG92ZXJsYXlcbiAgICAgIHRoaXMuZGVtb1BoYXNlICs9IGR0ICogMC43O1xuICAgICAgZGlzdCA9IDUwICsgTWF0aC5zaW4odGhpcy5kZW1vUGhhc2UpICogMzQ7XG4gICAgICBzcGVlZCA9IE1hdGguY29zKHRoaXMuZGVtb1BoYXNlKSAqIDI0O1xuICAgICAgc3RhdHVzVGFnID0gJ1NUVURJTyBQUkVWSUVXJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2FtcGxlKSB7XG4gICAgICBkaXN0ID0gdGhpcy5zYW1wbGUuYWN0dWFsRGlzdDtcbiAgICAgIHNwZWVkID0gdGhpcy5zYW1wbGUuYWN0dWFsU3BlZWQ7XG4gICAgICBpbkxvb3AgPSB0aGlzLnNhbXBsZS5pbkxvb3A7XG4gICAgICBsb29wUHJvZ3Jlc3MgPSB0aGlzLnNhbXBsZS5sb29wUHJvZ3Jlc3M7XG4gICAgICBpbldpbmQgPSB0aGlzLnNhbXBsZS5pbldpbmQ7XG4gICAgICBzdGF0dXNUYWcgPSB0aGlzLnNhbXBsZS5zdGF0dXNUYWc7XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSByb3ZlciBwb3NpdGlvbiAmIGFuZ2xlXG4gICAgbGV0IHJ4ID0gdGhpcy5kaXN0VG9YKGRpc3QpO1xuICAgIGxldCByeSA9IHRoaXMudHJhY2tZO1xuICAgIGxldCByQW5nbGUgPSAwO1xuXG4gICAgaWYgKGluTG9vcCAmJiB0aGlzLm1pc3Npb24/LnN0dW50TG9vcCkge1xuICAgICAgLy8gVHJhdmVyc2UgMzYwIGRlZ3JlZXMgY291bnRlci1jbG9ja3dpc2Ugc3RhcnRpbmcgZnJvbSBib3R0b20gKE1hdGguUEkgLyAyKVxuICAgICAgY29uc3QgdGhldGEgPSBNYXRoLlBJICogMC41IC0gbG9vcFByb2dyZXNzICogTWF0aC5QSSAqIDI7XG4gICAgICByeCA9IHRoaXMubG9vcENlbnRlclggKyBNYXRoLmNvcyh0aGV0YSkgKiB0aGlzLmxvb3BSYWRpdXM7XG4gICAgICByeSA9IHRoaXMubG9vcENlbnRlclkgKyBNYXRoLnNpbih0aGV0YSkgKiB0aGlzLmxvb3BSYWRpdXM7XG4gICAgICByQW5nbGUgPSAtbG9vcFByb2dyZXNzICogMzYwO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTdWJ0bGUgc3VzcGVuc2lvbiBib3VuY2Ugd2hlbiBtb3ZpbmdcbiAgICAgIGNvbnN0IHNwZWVkQWJzID0gTWF0aC5hYnMoc3BlZWQpO1xuICAgICAgY29uc3QgYm91bmNlID0gc3BlZWRBYnMgPiAwLjUgPyBNYXRoLnNpbih0aGlzLmJvYlRpbWVyICogKDEwICsgc3BlZWRBYnMgKiAwLjQpKSAqIDEuNCA6IDA7XG4gICAgICByeSA9IHRoaXMudHJhY2tZICsgYm91bmNlO1xuICAgICAgLy8gRHluYW1pYyBwaXRjaCB0aWx0IGJhc2VkIG9uIGFjY2VsZXJhdGlvbiAvIGRpcmVjdGlvblxuICAgICAgY29uc3QgYWNjZWwgPSB0aGlzLnNhbXBsZT8uYWNjZWwgPz8gMDtcbiAgICAgIGlmIChhY2NlbCA+IDIpIHJBbmdsZSA9IC01OyAvLyBub3NlIHVwIG9uIGFjY2VsZXJhdGlvblxuICAgICAgZWxzZSBpZiAoYWNjZWwgPCAtMikgckFuZ2xlID0gNDsgLy8gbm9zZSBkaXAgb24gYnJha2luZ1xuICAgICAgZWxzZSByQW5nbGUgPSAwO1xuICAgIH1cblxuICAgIHRoaXMucm92ZXIuc2V0UG9zaXRpb24ocngsIHJ5KTtcbiAgICB0aGlzLnJvdmVyLnNldEFuZ2xlKHJBbmdsZSk7XG4gICAgdGhpcy5yb3Zlci5zZXRGbGlwWChzcGVlZCA8IC0wLjUpO1xuXG4gICAgLy8gRW1pdCB0aXJlIGR1c3QgcHVmZnMgd2hlbiBtb3ZpbmcgZmFzdCBvbiBncm91bmRcbiAgICBpZiAoIWluTG9vcCAmJiBNYXRoLmFicyhzcGVlZCkgPiA0ICYmIE1hdGgucmFuZG9tKCkgPCBNYXRoLm1pbigwLjY1LCBNYXRoLmFicyhzcGVlZCkgLyAzNSkpIHtcbiAgICAgIGNvbnN0IGRpciA9IHNwZWVkID49IDAgPyAtMSA6IDE7XG4gICAgICB0aGlzLmR1c3RQdWZmcy5wdXNoKHtcbiAgICAgICAgeDogcnggKyBkaXIgKiAyNCxcbiAgICAgICAgeTogdGhpcy50cmFja1kgLSA0LFxuICAgICAgICB2eDogZGlyICogKDE4ICsgTWF0aC5yYW5kb20oKSAqIDI1KSxcbiAgICAgICAgdnk6IC0xMiAtIE1hdGgucmFuZG9tKCkgKiAxOCxcbiAgICAgICAgcjogMyArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBhbHBoYTogMC41NSxcbiAgICAgICAgY29sb3I6IHRoaXMuc2FtcGxlPy5hY3RpdmVTZWdtZW50ID09PSAnYWNjZWwnID8gMHhmNTllMGIgOiAweGQ2Y2JiOCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSAmIHJlbmRlciBkdXN0IHB1ZmZzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZHVzdFB1ZmZzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5kdXN0UHVmZnNbaV07XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAuciArPSA1ICogZHQ7XG4gICAgICBwLmFscGhhIC09IDEuMjUgKiBkdDtcbiAgICAgIGlmIChwLmFscGhhIDw9IDApIHtcbiAgICAgICAgdGhpcy5kdXN0UHVmZnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKHAuY29sb3IsIHAuYWxwaGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnIpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIENhbWVyYSBEcm9uZSBzbW9vdGhseSBvdmVyaGVhZCAodXByaWdodCArIGNyaXNwKVxuICAgIGNvbnN0IGRyb25lRGlzdCA9IHRoaXMudGFyZ2V0RHJvbmVEaXN0ICE9PSBudWxsID8gdGhpcy50YXJnZXREcm9uZURpc3QgOiBkaXN0O1xuICAgIGNvbnN0IGRyb25lWCA9IHRoaXMuZGlzdFRvWChkcm9uZURpc3QpO1xuICAgIGNvbnN0IGRyb25lWSA9IE1hdGgubWF4KDM2LCB0aGlzLnRyYWNrWSAqIDAuMzQpICsgTWF0aC5zaW4odGhpcy5ib2JUaW1lciAqIDMuMikgKiA0O1xuICAgIHRoaXMuZHJvbmUuc2V0UG9zaXRpb24oZHJvbmVYLCBkcm9uZVkpO1xuICAgIHRoaXMuZHJvbmUuc2V0QW5nbGUoMCk7XG4gICAgdGhpcy5kcm9uZS5zZXRGbGlwWChzcGVlZCA8IC0wLjUpO1xuXG4gICAgLy8gVHJhbnNsdWNlbnQgY2FtZXJhIHNwb3RsaWdodCBjb25lIGZyb20gZHJvbmUgdG8gdHJhY2tcbiAgICBjb25zdCBjb25lSGFsZlcgPSB0aGlzLm1pc3Npb24/LmRyb25lRm9sbG93c1RhcmdldCA/IDM4IDogMjY7XG4gICAgY29uc3QgaW5TcG90bGlnaHQgPSBNYXRoLmFicyhyeCAtIGRyb25lWCkgPD0gY29uZUhhbGZXICsgMTQ7XG4gICAgdGhpcy5meEdmeC5maWxsU3R5bGUoaW5TcG90bGlnaHQgPyAweGZlZjA4YSA6IDB4ZWY0NDQ0LCB0aGlzLm1pc3Npb24/LmRyb25lRm9sbG93c1RhcmdldCA/IDAuMTYgOiAwLjA4KTtcbiAgICB0aGlzLmZ4R2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuZnhHZngubW92ZVRvKGRyb25lWCwgZHJvbmVZICsgMTIpO1xuICAgIHRoaXMuZnhHZngubGluZVRvKGRyb25lWCAtIGNvbmVIYWxmVywgdGhpcy50cmFja1kpO1xuICAgIHRoaXMuZnhHZngubGluZVRvKGRyb25lWCArIGNvbmVIYWxmVywgdGhpcy50cmFja1kpO1xuICAgIHRoaXMuZnhHZnguY2xvc2VQYXRoKCk7XG4gICAgdGhpcy5meEdmeC5maWxsUGF0aCgpO1xuXG4gICAgLy8gRHJhdyBIZWFkd2luZCB6b25lICYgYW5pbWF0ZWQgd2luZCBzdHJlYWtzXG4gICAgaWYgKHRoaXMubWlzc2lvbj8uaGVhZHdpbmQpIHtcbiAgICAgIGNvbnN0IGh3ID0gdGhpcy5taXNzaW9uLmhlYWR3aW5kO1xuICAgICAgY29uc3QgeDEgPSB0aGlzLmRpc3RUb1goaHcuc3RhcnREaXN0KTtcbiAgICAgIGNvbnN0IHgyID0gdGhpcy5kaXN0VG9YKGh3LmVuZERpc3QpO1xuICAgICAgY29uc3QgYWN0aXZlVGltZSA9XG4gICAgICAgICF0aGlzLmlzRGVtb01vZGUgJiZcbiAgICAgICAgdGhpcy5zYW1wbGUgIT09IG51bGwgJiZcbiAgICAgICAgdGhpcy5zYW1wbGUudCA+PSBody5zdGFydFRpbWUgJiZcbiAgICAgICAgdGhpcy5zYW1wbGUudCA8PSBody5lbmRUaW1lO1xuXG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDI0OTY4OSwgYWN0aXZlVGltZSA/IDAuMTQgOiAwLjA1KTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFJlY3QoeDEsIHRoaXMudHJhY2tZIC0gMTIwLCB4MiAtIHgxLCAxMjApO1xuXG4gICAgICBpZiAoYWN0aXZlVGltZSB8fCBpbldpbmQpIHtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMiwgMHg1ZWVhZDQsIDAuNzIpO1xuICAgICAgICBmb3IgKGNvbnN0IHdzIG9mIHRoaXMud2luZFN0cmVha3MpIHtcbiAgICAgICAgICB3cy54IC09ICh3cy5zcGVlZCAqIGR0KSAvIE1hdGgubWF4KDgwLCB4MiAtIHgxKTtcbiAgICAgICAgICBpZiAod3MueCA8IDApIHtcbiAgICAgICAgICAgIHdzLnggPSAxO1xuICAgICAgICAgICAgd3MueSA9IE1hdGgucmFuZG9tKCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IHN4ID0geDEgKyB3cy54ICogKHgyIC0geDEpO1xuICAgICAgICAgIGNvbnN0IHN5ID0gdGhpcy50cmFja1kgLSAxNCAtIHdzLnkgKiA5NjtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHN4LCBzeSwgTWF0aC5tYXgoeDEsIHN4IC0gd3MubGVuKSwgc3kpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBjcmlzcCBzcGVlZCB2ZWN0b3IgYXJyb3cgbmV4dCB0byByb3ZlciB3aGVuIG1vdmluZ1xuICAgIGlmICghdGhpcy5pc0RlbW9Nb2RlICYmICFpbkxvb3AgJiYgTWF0aC5hYnMoc3BlZWQpID49IDAuOCkge1xuICAgICAgY29uc3QgYXJyb3dMZW4gPSBQaGFzZXIuTWF0aC5DbGFtcChzcGVlZCAqIDIuMSwgLTY4LCA2OCk7XG4gICAgICBjb25zdCBheDAgPSByeDtcbiAgICAgIGNvbnN0IGF5MCA9IHJ5IC0gdGhpcy5yb3Zlci5kaXNwbGF5SGVpZ2h0ICogMC41NTtcbiAgICAgIGNvbnN0IGF4MSA9IGF4MCArIGFycm93TGVuO1xuICAgICAgY29uc3QgYXJyb3dDb2xvciA9IHNwZWVkID4gMCA/IDB4MmRkNGJmIDogMHhlNTU5NDQ7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCBhcnJvd0NvbG9yLCAwLjk1KTtcbiAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4oYXgwLCBheTAsIGF4MSwgYXkwKTtcbiAgICAgIGNvbnN0IGRpciA9IE1hdGguc2lnbihhcnJvd0xlbik7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShhcnJvd0NvbG9yLCAwLjk1KTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFRyaWFuZ2xlKFxuICAgICAgICBheDEgKyBkaXIgKiA3LFxuICAgICAgICBheTAsXG4gICAgICAgIGF4MSAtIGRpciAqIDMsXG4gICAgICAgIGF5MCAtIDUsXG4gICAgICAgIGF4MSAtIGRpciAqIDMsXG4gICAgICAgIGF5MCArIDVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgc3RhdHVzIGJhZGdlIGFib3ZlIHJvdmVyXG4gICAgdGhpcy5zdGF0dXNCZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5pc0RlbW9Nb2RlKSB7XG4gICAgICBjb25zdCBiYWRnZVggPSBQaGFzZXIuTWF0aC5DbGFtcChyeCwgODgsIHRoaXMuc2NhbGUud2lkdGggLSA4OCk7XG4gICAgICBjb25zdCBiYWRnZVkgPSBNYXRoLm1heCgyNCwgcnkgLSB0aGlzLnJvdmVyLmRpc3BsYXlIZWlnaHQgLSAxOCk7XG4gICAgICB0aGlzLnN0YXR1c1RleHQuc2V0VGV4dChzdGF0dXNUYWcpLnNldFBvc2l0aW9uKGJhZGdlWCwgYmFkZ2VZKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgY29uc3QgYncgPSB0aGlzLnN0YXR1c1RleHQud2lkdGggKyAxNDtcbiAgICAgIGNvbnN0IGJoID0gMjA7XG4gICAgICBjb25zdCBwaWxsQ29sb3IgPVxuICAgICAgICBzdGF0dXNUYWcuaW5jbHVkZXMoJ1NUT1BQRUQnKVxuICAgICAgICAgID8gMHg0NzU1NjlcbiAgICAgICAgICA6IHN0YXR1c1RhZy5pbmNsdWRlcygnU1RBTExFRCcpIHx8IHN0YXR1c1RhZy5pbmNsdWRlcygnUkVWRVJTSU5HJylcbiAgICAgICAgICAgID8gMHhiOTFjMWNcbiAgICAgICAgICAgIDogc3RhdHVzVGFnLmluY2x1ZGVzKCdXSU5EJylcbiAgICAgICAgICAgICAgPyAweDBmNzY2ZVxuICAgICAgICAgICAgICA6IHN0YXR1c1RhZy5pbmNsdWRlcygnQUNDRUwnKSB8fCBzdGF0dXNUYWcuaW5jbHVkZXMoJ0xPT1AnKVxuICAgICAgICAgICAgICAgID8gMHhiNDUzMDlcbiAgICAgICAgICAgICAgICA6IDB4MWUyNjMxO1xuICAgICAgdGhpcy5zdGF0dXNCZy5maWxsU3R5bGUocGlsbENvbG9yLCAwLjkpO1xuICAgICAgdGhpcy5zdGF0dXNCZy5maWxsUm91bmRlZFJlY3QoYmFkZ2VYIC0gYncgKiAwLjUsIGJhZGdlWSAtIGJoICogMC41LCBidywgYmgsIDUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXR1c1RleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgR3JhcGhNb2RlLCBNaXNzaW9uRGVmLCBTZWdtZW50VHlwZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIFNFR01FTlRfQ0FUQUxPRyxcbiAgU1RBR0VfTUFYX0RJU1QsXG4gIFRpbWVsaW5lU2ltdWxhdGlvbixcbiAgY2xhc3NpZnlTa2V0Y2hEcmFnLFxuICBldmFsUGxhbm5lZEF0LFxuICBzYW1wbGVBdFRpbWUsXG59IGZyb20gJy4uL21hdGgvbW90aW9uTW9kZWwnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdyYXBoVGltZWxpbmVDYWxsYmFja3Mge1xuICBvblNlbGVjdFNsb3Q6IChzbG90SW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TY3J1YlRpbWU6ICh0OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2tldGNoU2VnbWVudDogKHNsb3RJbmRleDogbnVtYmVyLCB0eXBlOiBTZWdtZW50VHlwZSkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdyYXBoVGltZWxpbmUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBHcmFwaFRpbWVsaW5lQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgbWlzc2lvbiE6IE1pc3Npb25EZWY7XG4gIHByaXZhdGUgc2VnbWVudHM6IChTZWdtZW50VHlwZSB8IG51bGwpW10gPSBbXTtcbiAgcHJpdmF0ZSBzaW0hOiBUaW1lbGluZVNpbXVsYXRpb247XG4gIHByaXZhdGUgbW9kZTogR3JhcGhNb2RlID0gJ2Rpc3RhbmNlJztcbiAgcHJpdmF0ZSBjdXJyZW50VGltZSA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWRTbG90ID0gMDtcblxuICAvLyBQbG90IGdlb21ldHJ5IGluIENTUyBwaXhlbHNcbiAgcHJpdmF0ZSB3aWR0aCA9IDYwMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAyMjA7XG4gIHByaXZhdGUgcGFkTGVmdCA9IDU2O1xuICBwcml2YXRlIHBhZFJpZ2h0ID0gMjI7XG4gIHByaXZhdGUgcGFkVG9wID0gMjI7XG4gIHByaXZhdGUgcGFkQm90dG9tID0gMzI7XG5cbiAgLy8gUG9pbnRlciBpbnRlcmFjdGlvbiBzdGF0ZVxuICBwcml2YXRlIGRyYWdNb2RlOiAnbm9uZScgfCAnc2NydWInIHwgJ3NrZXRjaCcgPSAnbm9uZSc7XG4gIHByaXZhdGUgc2tldGNoU2xvdCA9IDA7XG4gIHByaXZhdGUgc2tldGNoU3RhcnRUID0gMDtcbiAgcHJpdmF0ZSBza2V0Y2hTdGFydFkgPSAwO1xuICBwcml2YXRlIHNrZXRjaFBvaW50czogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbXTtcblxuICBwcml2YXRlIHJlc2l6ZU9ic2VydmVyOiBSZXNpemVPYnNlcnZlcjtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBjYWxsYmFja3M6IEdyYXBoVGltZWxpbmVDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlIGZvciBHcmFwaFRpbWVsaW5lJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHRoaXMucmVzaXplKCkpO1xuICAgIGlmIChjYW52YXMucGFyZW50RWxlbWVudCkge1xuICAgICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKGNhbnZhcy5wYXJlbnRFbGVtZW50KTtcbiAgICB9XG5cbiAgICB0aGlzLmJpbmRQb2ludGVyRXZlbnRzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXJlbnQgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50O1xuICAgIGlmICghcGFyZW50KSByZXR1cm47XG4gICAgY29uc3QgcmVjdCA9IHBhcmVudC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMjQwLCByZWN0LndpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDEyMCwgcmVjdC5oZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIGlmICh0aGlzLm1pc3Npb24gJiYgdGhpcy5zaW0pIHtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfVxuICB9XG5cbiAgc2V0RGF0YShcbiAgICBtaXNzaW9uOiBNaXNzaW9uRGVmLFxuICAgIHNlZ21lbnRzOiAoU2VnbWVudFR5cGUgfCBudWxsKVtdLFxuICAgIHNpbTogVGltZWxpbmVTaW11bGF0aW9uLFxuICAgIG1vZGU6IEdyYXBoTW9kZSxcbiAgICBjdXJyZW50VGltZTogbnVtYmVyLFxuICAgIHNlbGVjdGVkU2xvdDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMubWlzc2lvbiA9IG1pc3Npb247XG4gICAgdGhpcy5zZWdtZW50cyA9IHNlZ21lbnRzO1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5jdXJyZW50VGltZSA9IGN1cnJlbnRUaW1lO1xuICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gc2VsZWN0ZWRTbG90O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGdldCBwbG90VygpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLm1heCg4MCwgdGhpcy53aWR0aCAtIHRoaXMucGFkTGVmdCAtIHRoaXMucGFkUmlnaHQpO1xuICB9XG4gIHByaXZhdGUgZ2V0IHBsb3RIKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgubWF4KDYwLCB0aGlzLmhlaWdodCAtIHRoaXMucGFkVG9wIC0gdGhpcy5wYWRCb3R0b20pO1xuICB9XG5cbiAgcHJpdmF0ZSB0aW1lVG9YKHQ6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLm1pc3Npb24uc2xvdENvdW50ICogdGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbjtcbiAgICByZXR1cm4gdGhpcy5wYWRMZWZ0ICsgKHQgLyB0b3RhbCkgKiB0aGlzLnBsb3RXO1xuICB9XG5cbiAgcHJpdmF0ZSB4VG9UaW1lKHg6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLm1pc3Npb24uc2xvdENvdW50ICogdGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbjtcbiAgICBjb25zdCBmcmFjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHggLSB0aGlzLnBhZExlZnQpIC8gdGhpcy5wbG90VykpO1xuICAgIHJldHVybiBmcmFjICogdG90YWw7XG4gIH1cblxuICBwcml2YXRlIHZhbFRvWSh2YWw6IG51bWJlcik6IG51bWJlciB7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2Rpc3RhbmNlJykge1xuICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHZhbCAvIFNUQUdFX01BWF9ESVNUKSk7XG4gICAgICByZXR1cm4gdGhpcy5wYWRUb3AgKyAoMSAtIGZyYWMpICogdGhpcy5wbG90SDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU3BlZWQgcmFuZ2U6IC0yMCBtL3MgdG8gKzM1IG0vc1xuICAgICAgY29uc3QgbWluViA9IC0yMDtcbiAgICAgIGNvbnN0IG1heFYgPSAzNTtcbiAgICAgIGNvbnN0IGZyYWMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAodmFsIC0gbWluVikgLyAobWF4ViAtIG1pblYpKSk7XG4gICAgICByZXR1cm4gdGhpcy5wYWRUb3AgKyAoMSAtIGZyYWMpICogdGhpcy5wbG90SDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHlUb0Rpc3QoeTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBmcmFjID0gMSAtICh5IC0gdGhpcy5wYWRUb3ApIC8gdGhpcy5wbG90SDtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5taW4oU1RBR0VfTUFYX0RJU1QsIGZyYWMgKiBTVEFHRV9NQVhfRElTVCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kUG9pbnRlckV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBnZXRQb3MgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICByZXR1cm4geyB4OiBlLmNsaWVudFggLSByZWN0LmxlZnQsIHk6IGUuY2xpZW50WSAtIHJlY3QudG9wIH07XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5taXNzaW9uKSByZXR1cm47XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICBjb25zdCB7IHgsIHkgfSA9IGdldFBvcyhlKTtcbiAgICAgIGNvbnN0IHBsYXloZWFkWCA9IHRoaXMudGltZVRvWCh0aGlzLmN1cnJlbnRUaW1lKTtcblxuICAgICAgLy8gR3JhYiBwbGF5aGVhZCBpZiBuZWFyIHJlZCBzY3J1YmJlciBiYXIgb3IgdG9wIGhhbmRsZVxuICAgICAgaWYgKE1hdGguYWJzKHggLSBwbGF5aGVhZFgpIDwgMTYgfHwgeSA8IHRoaXMucGFkVG9wICsgMTQpIHtcbiAgICAgICAgdGhpcy5kcmFnTW9kZSA9ICdzY3J1Yic7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2NydWJUaW1lKHRoaXMueFRvVGltZSh4KSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gT3RoZXJ3aXNlIHNlbGVjdCBzbG90ICYgYWxsb3cgc2tldGNoIGRyYWdcbiAgICAgIGNvbnN0IHQgPSB0aGlzLnhUb1RpbWUoeCk7XG4gICAgICBjb25zdCBzbG90ID0gTWF0aC5taW4oXG4gICAgICAgIHRoaXMubWlzc2lvbi5zbG90Q291bnQgLSAxLFxuICAgICAgICBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHQgLyB0aGlzLm1pc3Npb24uc2xvdER1cmF0aW9uKSlcbiAgICAgICk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFNsb3Qoc2xvdCk7XG4gICAgICB0aGlzLmRyYWdNb2RlID0gJ3NrZXRjaCc7XG4gICAgICB0aGlzLnNrZXRjaFNsb3QgPSBzbG90O1xuICAgICAgdGhpcy5za2V0Y2hTdGFydFQgPSB0O1xuICAgICAgdGhpcy5za2V0Y2hTdGFydFkgPSB5O1xuICAgICAgdGhpcy5za2V0Y2hQb2ludHMgPSBbeyB4LCB5IH1dO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLmRyYWdNb2RlID09PSAnbm9uZScpIHJldHVybjtcbiAgICAgIGNvbnN0IHsgeCwgeSB9ID0gZ2V0UG9zKGUpO1xuICAgICAgaWYgKHRoaXMuZHJhZ01vZGUgPT09ICdzY3J1YicpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TY3J1YlRpbWUodGhpcy54VG9UaW1lKHgpKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5kcmFnTW9kZSA9PT0gJ3NrZXRjaCcpIHtcbiAgICAgICAgdGhpcy5za2V0Y2hQb2ludHMucHVzaCh7IHgsIHkgfSk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaW5pc2hEcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ01vZGUgPT09ICdub25lJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMuZHJhZ01vZGUgPT09ICdza2V0Y2gnICYmIHRoaXMuc2tldGNoUG9pbnRzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIGNvbnN0IGZpcnN0ID0gdGhpcy5za2V0Y2hQb2ludHNbMF07XG4gICAgICAgIGNvbnN0IGxhc3QgPSB0aGlzLnNrZXRjaFBvaW50c1t0aGlzLnNrZXRjaFBvaW50cy5sZW5ndGggLSAxXTtcbiAgICAgICAgY29uc3QgZHJhZ0Rpc3RQeCA9IE1hdGguaHlwb3QobGFzdC54IC0gZmlyc3QueCwgbGFzdC55IC0gZmlyc3QueSk7XG4gICAgICAgIGlmIChkcmFnRGlzdFB4ID4gMjIgJiYgdGhpcy5tb2RlID09PSAnZGlzdGFuY2UnKSB7XG4gICAgICAgICAgY29uc3QgZDAgPSB0aGlzLnlUb0Rpc3QoZmlyc3QueSk7XG4gICAgICAgICAgY29uc3QgZDEgPSB0aGlzLnlUb0Rpc3QobGFzdC55KTtcbiAgICAgICAgICBjb25zdCBtaWRQdCA9IHRoaXMuc2tldGNoUG9pbnRzW01hdGguZmxvb3IodGhpcy5za2V0Y2hQb2ludHMubGVuZ3RoIC8gMildO1xuICAgICAgICAgIGNvbnN0IGRNaWQgPSB0aGlzLnlUb0Rpc3QobWlkUHQueSk7XG4gICAgICAgICAgY29uc3QgbGluZWFyTWlkID0gKGQwICsgZDEpICogMC41O1xuICAgICAgICAgIGNvbnN0IHNlZ1R5cGUgPSBjbGFzc2lmeVNrZXRjaERyYWcoZDEgLSBkMCwgZE1pZCAtIGxpbmVhck1pZCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Ta2V0Y2hTZWdtZW50KHRoaXMuc2tldGNoU2xvdCwgc2VnVHlwZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZHJhZ0Rpc3RQeCA8PSAxMCkge1xuICAgICAgICAgIC8vIFNpbXBsZSB0YXAgaW5zaWRlIGdyYXBoIGFsc28gbW92ZXMgcGxheWhlYWQgdG8gdGhhdCBzbG90IHN0YXJ0IGlmIGRvdWJsZS10YXBwZWQsIG9yIHNlbGVjdHMgc2xvdFxuICAgICAgICAgIHZvaWQgdGhpcy5za2V0Y2hTdGFydFQ7XG4gICAgICAgICAgdm9pZCB0aGlzLnNrZXRjaFN0YXJ0WTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5kcmFnTW9kZSA9ICdub25lJztcbiAgICAgIHRoaXMuc2tldGNoUG9pbnRzID0gW107XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLmNhbnZhcy5yZWxlYXNlUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZmluaXNoRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGZpbmlzaERyYWcpO1xuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICBjb25zdCB0b3RhbFQgPSB0aGlzLm1pc3Npb24uc2xvdENvdW50ICogdGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbjtcblxuICAgIC8vIDEuIFdhcm0gc3R1ZGlvIHBhcGVyIGJhY2tncm91bmRcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y2ZjBlNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gMi4gU2xvdCBjb2x1bW4gYmFuZHMgJiBzZWxlY3RlZCBzbG90IGhpZ2hsaWdodFxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5taXNzaW9uLnNsb3RDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB4MCA9IHRoaXMudGltZVRvWChpICogdGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbik7XG4gICAgICBjb25zdCB4MSA9IHRoaXMudGltZVRvWCgoaSArIDEpICogdGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbik7XG4gICAgICBpZiAoaSA9PT0gdGhpcy5zZWxlY3RlZFNsb3QpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIyNiwgMTU3LCAzNCwgMC4xNCknO1xuICAgICAgICBjdHguZmlsbFJlY3QoeDAsIHRoaXMucGFkVG9wLCB4MSAtIHgwLCB0aGlzLnBsb3RIKTtcbiAgICAgIH0gZWxzZSBpZiAoaSAlIDIgPT09IDEpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDMwLCAzOCwgNDksIDAuMDMpJztcbiAgICAgICAgY3R4LmZpbGxSZWN0KHgwLCB0aGlzLnBhZFRvcCwgeDEgLSB4MCwgdGhpcy5wbG90SCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gSGVhZHdpbmQgaGF6YXJkIGJhbmQgKFN0dW50IDIpXG4gICAgaWYgKHRoaXMubWlzc2lvbi5oZWFkd2luZCkge1xuICAgICAgY29uc3QgaHcgPSB0aGlzLm1pc3Npb24uaGVhZHdpbmQ7XG4gICAgICBjb25zdCBoeDAgPSB0aGlzLnRpbWVUb1goaHcuc3RhcnRUaW1lKTtcbiAgICAgIGNvbnN0IGh4MSA9IHRoaXMudGltZVRvWChody5lbmRUaW1lKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgzNiwgMTUwLCAxMzcsIDAuMTQpJztcbiAgICAgIGN0eC5maWxsUmVjdChoeDAsIHRoaXMucGFkVG9wLCBoeDEgLSBoeDAsIHRoaXMucGxvdEgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGY3NjZlJztcbiAgICAgIGN0eC5mb250ID0gJ2JvbGQgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoYEhFQURXSU5EIC0ke2h3LmRyYWdTcGVlZH0gbS9zYCwgKGh4MCArIGh4MSkgKiAwLjUsIHRoaXMucGFkVG9wICsgMTIpO1xuICAgIH1cblxuICAgIC8vIDQuIFN0dW50IExvb3Agem9uZSBiYW5kIG9yIG1pbiBlbnRyeSBzcGVlZCBsaW5lXG4gICAgaWYgKHRoaXMubWlzc2lvbi5zdHVudExvb3ApIHtcbiAgICAgIGNvbnN0IGxwID0gdGhpcy5taXNzaW9uLnN0dW50TG9vcDtcbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdkaXN0YW5jZScpIHtcbiAgICAgICAgY29uc3QgeVRvcCA9IHRoaXMudmFsVG9ZKGxwLmVuZERpc3QpO1xuICAgICAgICBjb25zdCB5Qm90ID0gdGhpcy52YWxUb1kobHAuc3RhcnREaXN0KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIyNiwgMTU3LCAzNCwgMC4xNCknO1xuICAgICAgICBjdHguZmlsbFJlY3QodGhpcy5wYWRMZWZ0LCB5VG9wLCB0aGlzLnBsb3RXLCB5Qm90IC0geVRvcCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2I0NTMwOSc7XG4gICAgICAgIGN0eC5mb250ID0gJ2JvbGQgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHguZmlsbFRleHQoYExPT1AgWk9ORSAoJHtscC5zdGFydERpc3R9XHUyMDEzJHtscC5lbmREaXN0fW0pYCwgdGhpcy5wYWRMZWZ0ICsgdGhpcy5wbG90VyAtIDYsIHlUb3AgKyAxMik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB5TWluID0gdGhpcy52YWxUb1kobHAubWluRW50cnlTcGVlZCk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjYjQ1MzA5JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh0aGlzLnBhZExlZnQsIHlNaW4pO1xuICAgICAgICBjdHgubGluZVRvKHRoaXMucGFkTGVmdCArIHRoaXMucGxvdFcsIHlNaW4pO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2I0NTMwOSc7XG4gICAgICAgIGN0eC5mb250ID0gJ2JvbGQgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHguZmlsbFRleHQoYE1JTiBMT09QIFNQRUVEICR7bHAubWluRW50cnlTcGVlZH0gbS9zYCwgdGhpcy5wYWRMZWZ0ICsgdGhpcy5wbG90VyAtIDYsIHlNaW4gLSA0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBHcmlkIGxpbmVzICYgYXhpcyB0aWNrc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDMwLCAzOCwgNDksIDAuMTIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCB5VGlja3MgPVxuICAgICAgdGhpcy5tb2RlID09PSAnZGlzdGFuY2UnID8gWzAsIDIwLCA0MCwgNjAsIDgwLCAxMDBdIDogWy0yMCwgLTEwLCAwLCAxMCwgMjAsIDMwXTtcblxuICAgIGN0eC5mb250ID0gJzEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzQ3NTU2OSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgZm9yIChjb25zdCB2YWwgb2YgeVRpY2tzKSB7XG4gICAgICBjb25zdCB5ID0gdGhpcy52YWxUb1kodmFsKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odGhpcy5wYWRMZWZ0LCB5KTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy5wYWRMZWZ0ICsgdGhpcy5wbG90VywgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFRleHQoYCR7dmFsfWAsIHRoaXMucGFkTGVmdCAtIDcsIHkpO1xuICAgIH1cblxuICAgIC8vIEJvbGQgemVybyBsaW5lIGluIFNwZWVkLVRpbWUgbW9kZVxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzcGVlZCcpIHtcbiAgICAgIGNvbnN0IHkwID0gdGhpcy52YWxUb1koMCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzMCwgMzgsIDQ5LCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh0aGlzLnBhZExlZnQsIHkwKTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy5wYWRMZWZ0ICsgdGhpcy5wbG90VywgeTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFZlcnRpY2FsIHRpbWUgdGlja3MgKGV2ZXJ5IDFzLCBzbG90IGRpdmlkZXJzIGJvbGQgZXZlcnkgMnMpXG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBmb3IgKGxldCB0ID0gMDsgdCA8PSB0b3RhbFQ7IHQgKz0gMSkge1xuICAgICAgY29uc3QgeCA9IHRoaXMudGltZVRvWCh0KTtcbiAgICAgIGNvbnN0IGlzU2xvdCA9IHQgJSB0aGlzLm1pc3Npb24uc2xvdER1cmF0aW9uID09PSAwO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTbG90ID8gJ3JnYmEoMzAsIDM4LCA0OSwgMC4yMiknIDogJ3JnYmEoMzAsIDM4LCA0OSwgMC4wOCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzU2xvdCA/IDEuMiA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHRoaXMucGFkVG9wKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5wYWRUb3AgKyB0aGlzLnBsb3RIKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGlmIChpc1Nsb3QpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzM0MTU1JztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGAke3R9c2AsIHgsIHRoaXMucGFkVG9wICsgdGhpcy5wbG90SCArIDYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEF4aXMgb3V0ZXIgZnJhbWVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFlMjYzMSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odGhpcy5wYWRMZWZ0LCB0aGlzLnBhZFRvcCk7XG4gICAgY3R4LmxpbmVUbyh0aGlzLnBhZExlZnQsIHRoaXMucGFkVG9wICsgdGhpcy5wbG90SCk7XG4gICAgY3R4LmxpbmVUbyh0aGlzLnBhZExlZnQgKyB0aGlzLnBsb3RXLCB0aGlzLnBhZFRvcCArIHRoaXMucGxvdEgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEF4aXMgdGl0bGVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI2MzEnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTFweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50cmFuc2xhdGUoMTQsIHRoaXMucGFkVG9wICsgdGhpcy5wbG90SCAqIDAuNSk7XG4gICAgY3R4LnJvdGF0ZSgtTWF0aC5QSSAvIDIpO1xuICAgIGN0eC5maWxsVGV4dCh0aGlzLm1vZGUgPT09ICdkaXN0YW5jZScgPyAnRElTVEFOQ0UgKG0pJyA6ICdTUEVFRCAobS9zKScsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI2MzEnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTFweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICAgIGN0eC5maWxsVGV4dCgnVElNRSAocyknLCB0aGlzLnBhZExlZnQgKyB0aGlzLnBsb3RXLCBoIC0gMyk7XG5cbiAgICAvLyA2LiBHaG9zdCBUYXJnZXQgQ3VydmUgKGZvciBTdG9yeWJvYXJkIG1pc3Npb25zKVxuICAgIGlmICh0aGlzLm1pc3Npb24udGFyZ2V0U2VnbWVudHMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg4MiwgOTgsIDE4NCwgMC40NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgICBjdHguc2V0TGluZURhc2goWzcsIDVdKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IHN0ZXBzID0gMTIwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gKGkgLyBzdGVwcykgKiB0b3RhbFQ7XG4gICAgICAgIGNvbnN0IHAgPSBldmFsUGxhbm5lZEF0KFxuICAgICAgICAgIHRoaXMubWlzc2lvbi50YXJnZXRTZWdtZW50cyxcbiAgICAgICAgICB0aGlzLm1pc3Npb24uaW5pdGlhbERpc3RhbmNlLFxuICAgICAgICAgIHRoaXMubWlzc2lvbi5zbG90RHVyYXRpb24sXG4gICAgICAgICAgdFxuICAgICAgICApO1xuICAgICAgICBjb25zdCBweCA9IHRoaXMudGltZVRvWCh0KTtcbiAgICAgICAgY29uc3QgcHkgPSB0aGlzLnZhbFRvWSh0aGlzLm1vZGUgPT09ICdkaXN0YW5jZScgPyBwLmRpc3QgOiBwLnNwZWVkKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIENoZWNrcG9pbnQgdGFyZ2V0IGRvdHMgKERpc3RhbmNlLVRpbWUgbW9kZSlcbiAgICBpZiAodGhpcy5tb2RlID09PSAnZGlzdGFuY2UnKSB7XG4gICAgICBmb3IgKGNvbnN0IGNwIG9mIHRoaXMubWlzc2lvbi5jaGVja3BvaW50cykge1xuICAgICAgICBjb25zdCBjeCA9IHRoaXMudGltZVRvWChjcC50aW1lKTtcbiAgICAgICAgY29uc3QgY3kgPSB0aGlzLnZhbFRvWShjcC5kaXN0YW5jZSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y2ZjBlNCc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNTI2MmI4JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGN4LCBjeSwgNS41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA4LiBQbGF5ZXIncyBQbGFubmVkIFBpZWNld2lzZSBDdXJ2ZSAoY29sb3JlZCBwZXIgc2VnbWVudCEpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLm1pc3Npb24uc2xvdENvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNlZyA9IHRoaXMuc2VnbWVudHNbaV07XG4gICAgICBjb25zdCB0MCA9IGkgKiB0aGlzLm1pc3Npb24uc2xvdER1cmF0aW9uO1xuICAgICAgY29uc3QgdDEgPSAoaSArIDEpICogdGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbjtcblxuICAgICAgaWYgKCFzZWcpIHtcbiAgICAgICAgLy8gRHJhdyBzdWJ0bGUgc2xvdCBwcm9tcHRcbiAgICAgICAgY29uc3QgbWlkWCA9IHRoaXMudGltZVRvWCh0MCArIHRoaXMubWlzc2lvbi5zbG90RHVyYXRpb24gKiAwLjUpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaSA9PT0gdGhpcy5zZWxlY3RlZFNsb3QgPyAnI2I0NTMwOScgOiAncmdiYSg3MSwgODUsIDEwNSwgMC41KSc7XG4gICAgICAgIGN0eC5mb250ID0gJ2JvbGQgMTFweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoYFNsb3QgJHtpICsgMX1gLCBtaWRYLCB0aGlzLnBhZFRvcCArIHRoaXMucGxvdEggKiAwLjUpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbWV0YSA9IFNFR01FTlRfQ0FUQUxPR1tzZWddO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbWV0YS5jb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdWJTdGVwcyA9IDI0O1xuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc3ViU3RlcHM7IHMrKykge1xuICAgICAgICAvLyBTbGlnaHQgZXBzaWxvbiBpbndhcmQgZnJvbSBib3VuZGFyaWVzIHNvIFNwZWVkLVRpbWUgZGlzY29udGludWl0aWVzIHN0YXkgY3Jpc3BcbiAgICAgICAgY29uc3QgZnJhYyA9IHMgLyBzdWJTdGVwcztcbiAgICAgICAgY29uc3QgdCA9IHQwICsgTWF0aC5taW4odGhpcy5taXNzaW9uLnNsb3REdXJhdGlvbiAtIDAuMDAxLCBNYXRoLm1heCgwLjAwMSwgZnJhYyAqIHRoaXMubWlzc2lvbi5zbG90RHVyYXRpb24pKTtcbiAgICAgICAgY29uc3QgcCA9IGV2YWxQbGFubmVkQXQoXG4gICAgICAgICAgdGhpcy5zZWdtZW50cyxcbiAgICAgICAgICB0aGlzLm1pc3Npb24uaW5pdGlhbERpc3RhbmNlLFxuICAgICAgICAgIHRoaXMubWlzc2lvbi5zbG90RHVyYXRpb24sXG4gICAgICAgICAgdFxuICAgICAgICApO1xuICAgICAgICBjb25zdCBweCA9IHRoaXMudGltZVRvWCh0MCArIGZyYWMgKiB0aGlzLm1pc3Npb24uc2xvdER1cmF0aW9uKTtcbiAgICAgICAgY29uc3QgcHkgPSB0aGlzLnZhbFRvWSh0aGlzLm1vZGUgPT09ICdkaXN0YW5jZScgPyBwLmRpc3QgOiBwLnNwZWVkKTtcbiAgICAgICAgaWYgKHMgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFNlZ21lbnQgbWluaS1iYWRnZSBhdCB0b3Agb2Ygc2xvdFxuICAgICAgY29uc3QgbWlkWCA9IHRoaXMudGltZVRvWCgodDAgKyB0MSkgKiAwLjUpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IG1ldGEuY29sb3I7XG4gICAgICBjdHguZm9udCA9ICdib2xkIDEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxUZXh0KG1ldGEuc2hvcnRMYWJlbCwgbWlkWCwgdGhpcy5wYWRUb3AgKyA0KTtcbiAgICB9XG5cbiAgICAvLyA5LiBBY3R1YWwgTW90aW9uIEN1cnZlIChkYXNoZWQgY29yYWwpIHdoZW4gSGVhZHdpbmQgb3IgTG9vcCBTdGFsbCBkaXZlcmdlcyBmcm9tIFBsYW5uZWRcbiAgICBpZiAodGhpcy5taXNzaW9uLmhlYWR3aW5kIHx8IHRoaXMuc2ltLmxvb3BTdGFsbGVkKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlNTU5NDQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgM10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5zaW0uc2FtcGxlcy5mb3JFYWNoKChzbXAsIGlkeCkgPT4ge1xuICAgICAgICBpZiAoaWR4ICUgMiAhPT0gMCAmJiBpZHggIT09IHRoaXMuc2ltLnNhbXBsZXMubGVuZ3RoIC0gMSkgcmV0dXJuO1xuICAgICAgICBjb25zdCBweCA9IHRoaXMudGltZVRvWChzbXAudCk7XG4gICAgICAgIGNvbnN0IHB5ID0gdGhpcy52YWxUb1kodGhpcy5tb2RlID09PSAnZGlzdGFuY2UnID8gc21wLmFjdHVhbERpc3QgOiBzbXAuYWN0dWFsU3BlZWQpO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDEwLiBGcmVlaGFuZCBza2V0Y2ggcHJldmlldyBzdHJva2Ugd2hpbGUgZHJhZ2dpbmdcbiAgICBpZiAodGhpcy5kcmFnTW9kZSA9PT0gJ3NrZXRjaCcgJiYgdGhpcy5za2V0Y2hQb2ludHMubGVuZ3RoID4gMSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZTU1OTQ0JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLnNrZXRjaFBvaW50cy5mb3JFYWNoKChwdCwgaWR4KSA9PiB7XG4gICAgICAgIGlmIChpZHggPT09IDApIGN0eC5tb3ZlVG8ocHQueCwgcHQueSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhwdC54LCBwdC55KTtcbiAgICAgIH0pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAxMS4gTGl2ZSBQbGF5aGVhZCBTY3J1YmJlciArIFRhbmdlbnQgU2xvcGUgVHJpYW5nbGUgKERpc3RhbmNlLVRpbWUgbW9kZSlcbiAgICBjb25zdCBhY3RpdmUgPSBzYW1wbGVBdFRpbWUodGhpcy5zaW0sIHRoaXMuY3VycmVudFRpbWUpO1xuICAgIGNvbnN0IHB4ID0gdGhpcy50aW1lVG9YKHRoaXMuY3VycmVudFRpbWUpO1xuICAgIGNvbnN0IHB5ID0gdGhpcy52YWxUb1kodGhpcy5tb2RlID09PSAnZGlzdGFuY2UnID8gYWN0aXZlLmFjdHVhbERpc3QgOiBhY3RpdmUuYWN0dWFsU3BlZWQpO1xuXG4gICAgLy8gVmVydGljYWwgcmVkIHBsYXloZWFkIGxpbmVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2U1NTk0NCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocHgsIHRoaXMucGFkVG9wIC0gNCk7XG4gICAgY3R4LmxpbmVUbyhweCwgdGhpcy5wYWRUb3AgKyB0aGlzLnBsb3RIKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTY3J1YmJlciBncmFiIHRhYiBhdCB0b3BcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlNTU5NDQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHB4IC0gOCwgdGhpcy5wYWRUb3AgLSAxMCk7XG4gICAgY3R4LmxpbmVUbyhweCArIDgsIHRoaXMucGFkVG9wIC0gMTApO1xuICAgIGN0eC5saW5lVG8ocHggKyA4LCB0aGlzLnBhZFRvcCAtIDIpO1xuICAgIGN0eC5saW5lVG8ocHgsIHRoaXMucGFkVG9wICsgNSk7XG4gICAgY3R4LmxpbmVUbyhweCAtIDgsIHRoaXMucGFkVG9wIC0gMik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBUYW5nZW50IHNsb3BlIGluZGljYXRvciBpbiBEaXN0YW5jZS1UaW1lIG1vZGVcbiAgICBpZiAodGhpcy5tb2RlID09PSAnZGlzdGFuY2UnKSB7XG4gICAgICBjb25zdCBkdFNwYW4gPSAwLjU1O1xuICAgICAgY29uc3QgdEEgPSBNYXRoLm1heCgwLCB0aGlzLmN1cnJlbnRUaW1lIC0gZHRTcGFuKTtcbiAgICAgIGNvbnN0IHRCID0gTWF0aC5taW4odG90YWxULCB0aGlzLmN1cnJlbnRUaW1lICsgZHRTcGFuKTtcbiAgICAgIGNvbnN0IGRBID0gYWN0aXZlLmFjdHVhbERpc3QgKyBhY3RpdmUuYWN0dWFsU3BlZWQgKiAodEEgLSB0aGlzLmN1cnJlbnRUaW1lKTtcbiAgICAgIGNvbnN0IGRCID0gYWN0aXZlLmFjdHVhbERpc3QgKyBhY3RpdmUuYWN0dWFsU3BlZWQgKiAodEIgLSB0aGlzLmN1cnJlbnRUaW1lKTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNTI2MmI4JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHRoaXMudGltZVRvWCh0QSksIHRoaXMudmFsVG9ZKGRBKSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMudGltZVRvWCh0QiksIHRoaXMudmFsVG9ZKGRCKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBTbG9wZSByZWFkb3V0IGNoaXAgbmVhciBwbGF5aGVhZFxuICAgICAgY29uc3Qgc2xvcGVMYWJlbCA9IGBzbG9wZSA9ICR7YWN0aXZlLmFjdHVhbFNwZWVkID49IDAgPyAnKycgOiAnJ30ke2FjdGl2ZS5hY3R1YWxTcGVlZC50b0ZpeGVkKDEpfSBtL3NgO1xuICAgICAgY29uc3QgY2hpcFggPSBweCArIDk1ID4gdGhpcy53aWR0aCAtIDEwID8gcHggLSAxMjAgOiBweCArIDEwO1xuICAgICAgY29uc3QgY2hpcFkgPSBNYXRoLm1heCh0aGlzLnBhZFRvcCArIDE4LCBNYXRoLm1pbih0aGlzLnBhZFRvcCArIHRoaXMucGxvdEggLSAyMiwgcHkgLSAxOCkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDMwLCAzOCwgNDksIDAuOSknO1xuICAgICAgY3R4LmZpbGxSZWN0KGNoaXBYLCBjaGlwWSwgMTE0LCAxOCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmNmYwZTQnO1xuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMHB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoc2xvcGVMYWJlbCwgY2hpcFggKyA1LCBjaGlwWSArIDkpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBwbGF5aGVhZCBkb3RcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlNTU5NDQnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjZmMGU0JztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHB4LCBweSwgNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgZGVzdHJveSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlc2l6ZU9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xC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
