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

  // ../tmp/pf-build-phaser-shim-DEj6Mk/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-DEj6Mk/phaser-global-shim.cjs"(exports, module) {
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

  // src/levels.ts
  var PI_APPROX = 3.14;
  var STAGES = [
    {
      id: 1,
      title: "Clockwork Belt Calibrator",
      shortTitle: "Belt Calibrator",
      kind: "roll_diameter",
      unit: "cm",
      prompt: "Calibrate a brass wheel with <strong>Diameter d = 10 cm</strong>, then roll it along the track to unroll <strong>C = \u03C0d = 31.4 cm</strong>.",
      hint: "Diameter (d) is the full width across the circle. In Diameter (d) mode set 10 cm \u2014 or in Radius (r) mode set half: r = 5 cm. Then drag or press Roll Wheel!",
      summaryFormula: "C = \u03C0 \xD7 d = 3.14 \xD7 10 = 31.4 cm",
      successNote: "One full turn of a 10 cm wheel unrolls exactly 31.4 cm of clockwork belt!",
      targetR: 5,
      targetD: 10,
      targetC: 31.4,
      defaultMode: "d",
      sliderMin: 2,
      sliderMax: 14,
      initialInput: 7
    },
    {
      id: 2,
      title: "Radius Drive Wheel",
      shortTitle: "Radius Drive",
      kind: "roll_radius",
      unit: "cm",
      prompt: "A fountain drive belt needs <strong>C = 37.68 cm</strong>. Set the hub using <strong>Radius (r)</strong> so <strong>2\u03C0r = 37.68 cm</strong>, then roll it!",
      hint: "Since C = \u03C0d = 37.68, the diameter is d = 37.68 \xF7 3.14 = 12 cm. Careful! Radius is HALF the diameter, so set r = 6 cm!",
      summaryFormula: "d = 12 cm \u2192 r = 6 cm  |  C = 2 \xD7 3.14 \xD7 6 = 37.68 cm",
      successNote: "Spot on! Remembering r = d \xF7 2 kept the wheel hub from blowing a steam pipe.",
      targetR: 6,
      targetD: 12,
      targetC: 37.68,
      defaultMode: "r",
      sliderMin: 2,
      sliderMax: 14,
      initialInput: 4
    },
    {
      id: 3,
      title: "Fountain Wedge Slicer",
      shortTitle: "Wedge Slicer",
      kind: "wedge_area",
      unit: "m",
      prompt: "Slice the <strong>r = 4 m</strong> fountain basin into <strong>16 wedges</strong>, unfold them into a <strong>\u03C0r \xD7 r</strong> rectangle, and find <strong>Area A = \u03C0r\xB2</strong>.",
      hint: "When you unfold the wedges, the rectangle has base \u2248 \u03C0r (3.14 \xD7 4 = 12.56 m) and height = r (4 m). Multiply base \xD7 height = 3.14 \xD7 4 \xD7 4 = 50.24 m\xB2!",
      summaryFormula: "A = (\u03C0r) \xD7 r = \u03C0r\xB2 = 3.14 \xD7 4\xB2 = 50.24 m\xB2",
      successNote: "Visual proof complete! Rearranging circular sectors into a \u03C0r-by-r rectangle proves A = \u03C0r\xB2.",
      targetR: 4,
      targetD: 8,
      targetA: 50.24,
      defaultMode: "r",
      sliderMin: 2,
      sliderMax: 10,
      initialInput: 4,
      question1: "Select the fountain Area (A = \u03C0r\xB2):",
      choices1: [
        {
          label: "25.12 m\xB2",
          value: 25.12,
          correct: false,
          errorMsg: "25.12 m is the circumference (2\u03C0r), not area! Square the radius: r\xB2 = 4 \xD7 4 = 16."
        },
        {
          label: "50.24 m\xB2",
          value: 50.24,
          correct: true
        },
        {
          label: "200.96 m\xB2",
          value: 200.96,
          correct: false,
          errorMsg: "Watch out! 200.96 uses Diameter squared (\u03C0d\xB2) instead of Radius squared (\u03C0r\xB2)."
        },
        {
          label: "12.56 m\xB2",
          value: 12.56,
          correct: false,
          errorMsg: "12.56 m is only \u03C0r (the base of the unfolded rectangle). Multiply by height r = 4!"
        }
      ]
    },
    {
      id: 4,
      title: "Semicircle Flowerbed",
      shortTitle: "Semicircle Bed",
      kind: "semicircle",
      unit: "m",
      prompt: "Calibrate a circle with <strong>Diameter d = 10 m</strong>, cut it in half into a <strong>semicircle</strong>, then find its <strong>Perimeter</strong> and <strong>Area</strong>.",
      hint: "Half of a circle has r = 5 m. Semicircle Perimeter = curved arc (\xBD\u03C0d = 15.7 m) + straight diameter (10 m) = 25.7 m. Semicircle Area = \xBD \xD7 3.14 \xD7 5\xB2 = 39.25 m\xB2.",
      summaryFormula: "P = \xBD\u03C0d + d = 15.7 + 10 = 25.7 m  |  A = \xBD\u03C0r\xB2 = 39.25 m\xB2",
      successNote: "Brilliant! You included the straight diameter edge in the perimeter and halved \u03C0r\xB2 for the area.",
      targetR: 5,
      targetD: 10,
      targetPerimeter: 25.7,
      targetA: 39.25,
      defaultMode: "d",
      sliderMin: 2,
      sliderMax: 14,
      initialInput: 8,
      question1: "Perimeter of the semicircle (curved arc + straight edge):",
      choices1: [
        {
          label: "15.7 m",
          value: 15.7,
          correct: false,
          errorMsg: "15.7 m is only the curved arc! Add the straight 10 m diameter edge to close the flowerbed."
        },
        {
          label: "25.7 m",
          value: 25.7,
          correct: true
        },
        {
          label: "31.4 m",
          value: 31.4,
          correct: false,
          errorMsg: "31.4 m is the full circle circumference. Take half (15.7 m) and add the 10 m diameter."
        }
      ],
      question2: "Area of the semicircle flowerbed (\xBD\u03C0r\xB2):",
      choices2: [
        {
          label: "39.25 m\xB2",
          value: 39.25,
          correct: true
        },
        {
          label: "78.5 m\xB2",
          value: 78.5,
          correct: false,
          errorMsg: "78.5 m\xB2 is the FULL circle area (\u03C0 \xD7 5\xB2). Remember to divide by 2 for a semicircle!"
        },
        {
          label: "157.0 m\xB2",
          value: 157,
          correct: false,
          errorMsg: "Careful \u2014 you squared the diameter (10) instead of the radius (5)!"
        }
      ]
    },
    {
      id: 5,
      title: "Arched Courtyard Tile",
      shortTitle: "Composite Tile",
      kind: "composite",
      unit: "m",
      prompt: "Fit a <strong>semicircle arch</strong> onto an <strong>8 m \xD7 6 m</strong> stone patio (arch width d = 6 m), snap it in place, and calculate total <strong>Composite Area</strong>.",
      hint: "The arch spans the 6 m side, so d = 6 m and r = 3 m. Rectangle Area = 8 \xD7 6 = 48 m\xB2. Semicircle Area = \xBD \xD7 3.14 \xD7 3\xB2 = 14.13 m\xB2. Add them: 48 + 14.13 = 62.13 m\xB2!",
      summaryFormula: "A = (8 \xD7 6) + \xBD(3.14 \xD7 3\xB2) = 48 + 14.13 = 62.13 m\xB2",
      successNote: "Custom courtyard tile stamped! Breaking composite shapes into a rectangle + semicircle makes area easy.",
      targetR: 3,
      targetD: 6,
      rectW: 8,
      rectH: 6,
      targetA: 62.13,
      defaultMode: "r",
      sliderMin: 2,
      sliderMax: 10,
      initialInput: 5,
      question1: "Total Composite Area (Rectangle + Semicircle):",
      choices1: [
        {
          label: "48.00 m\xB2",
          value: 48,
          correct: false,
          errorMsg: "48 m\xB2 is just the rectangle! Add the semicircle arch area (\xBD \xD7 3.14 \xD7 3\xB2 = 14.13 m\xB2)."
        },
        {
          label: "62.13 m\xB2",
          value: 62.13,
          correct: true
        },
        {
          label: "76.26 m\xB2",
          value: 76.26,
          correct: false,
          errorMsg: "76.26 m\xB2 adds a FULL circle (28.26 m\xB2). The arch is only a semicircle (half of 28.26 = 14.13 m\xB2)!"
        },
        {
          label: "104.52 m\xB2",
          value: 104.52,
          correct: false,
          errorMsg: "Watch out! That used d = 6 as the radius instead of r = 3."
        }
      ]
    },
    {
      id: 6,
      title: "Dual-Wheel Gear Combo",
      shortTitle: "Dual-Wheel Combo",
      kind: "dual_gear",
      unit: "cm",
      prompt: "Calibrate <strong>Brass Wheel A (r\u2081 = 4 cm)</strong> and <strong>Copper Wheel B</strong> so B turns <strong>1\xD7</strong> for every <strong>2\xD7</strong> turns of A (C\u2082 = 50.24 cm), then run the belt!",
      hint: "Wheel A has r\u2081 = 4 cm (d\u2081 = 8 cm, C\u2081 = 25.12 cm). For Wheel B to have 2\xD7 the circumference (50.24 cm), it needs 2\xD7 the diameter: d\u2082 = 16 cm (r\u2082 = 8 cm)!",
      summaryFormula: "Wheel A: r\u2081 = 4 cm (C\u2081 = 25.12 cm)  \u21C4  Wheel B: r\u2082 = 8 cm (C\u2082 = 50.24 cm)",
      successNote: "Grand Fountain powered! Doubling the radius doubles circumference (2:1 turns) and quadruples area!",
      targetR: 4,
      targetD: 8,
      targetC: 25.12,
      targetR2: 8,
      targetD2: 16,
      defaultMode: "r",
      sliderMin: 2,
      sliderMax: 18,
      initialInput: 6
    }
  ];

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

  // src/sfx.ts
  var audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: "pi-wheel-workshop:muted"
  });
  var bgmLoaded = false;
  var bgmStarted = false;
  async function initAudioAssets() {
    if (bgmLoaded) return;
    bgmLoaded = true;
    await audio.load({ bgm: "assets/audio/workshop_bgm.mp3" });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, fadeMs: 600 });
    }
  }
  function toggleMute() {
    const muted = audio.toggleMute();
    return muted;
  }
  function isMuted() {
    return audio.isMuted();
  }
  function getSynthBus() {
    if (audio.isMuted()) return null;
    const ctx = audio.context;
    const out = audio.sfxGain;
    if (!ctx || !out) return null;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    return { ctx, out };
  }
  function playRatchet(pitchShift = 0) {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(680 + pitchShift * 45, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }
  function playRollTick() {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(310 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.03);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.04);
  }
  function playSlice() {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }
  function playMetalThud() {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.28);
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.32);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.34);
    const clang = ctx.createOscillator();
    const clangGain = ctx.createGain();
    clang.type = "square";
    clang.frequency.setValueAtTime(220, now);
    clang.frequency.exponentialRampToValueAtTime(118, now + 0.18);
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(420, now);
    filt.Q.setValueAtTime(3, now);
    clangGain.gain.setValueAtTime(0.24, now);
    clangGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
    clang.connect(filt);
    filt.connect(clangGain);
    clangGain.connect(out);
    clang.start(now);
    clang.stop(now + 0.24);
  }
  function playSteamHiss() {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const duration = 0.85;
    const length = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + duration);
    filter.Q.setValueAtTime(1.4, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(1e-3, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
  }
  function playStamp() {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }
  function playWaterFountainChimes() {
    const bus = getSynthBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(1e-3, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.45);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.48);
    });
    const dur = 0.65;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin(i / len * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = "highpass";
    filt.frequency.setValueAtTime(1800, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(1e-3, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(out);
    src.start(now);
  }

  // src/WorkshopScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WHEEL_OPAQUE_DIAMETER = 320;
  var WorkshopScene = class extends import_phaser.default.Scene {
    callbacks;
    // Background & Sprites
    bgImage;
    inventorSprite;
    wheelSprite1;
    wheelSprite2;
    // Dynamic Graphics & Canvas Labels
    geoGfx;
    fxGfx;
    stampContainer;
    labelPool = [];
    activeLabelCount = 0;
    // Layout Metrics
    viewW = 1280;
    viewH = 720;
    boardX = 220;
    boardY = 100;
    boardW = 860;
    boardH = 460;
    // Game & Stage State
    screen = "title";
    score = 0;
    lives = 5;
    stageIndex = 0;
    completedStages = 0;
    mistakes = 0;
    phase = "calibrate";
    measureMode = "d";
    inputValue = 7;
    // Dual-wheel state (Stage 6)
    activeWheel = 1;
    wheel1R = 6;
    wheel2R = 5;
    // Animation / Interactive Progress
    rollProgress = 0;
    // 0..1
    autoRolling = false;
    lastRollTickStep = 0;
    wedgeCount = 4;
    unfoldTarget = 0;
    unfoldT = 0;
    semiCutT = 0;
    semiCutTarget = 0;
    archSnapT = 0;
    archSnapTarget = 0;
    crankProgress = 0;
    // 0..1 (2 turns of A, 1 turn of B)
    autoCranking = false;
    // Error visual state
    errorFlashTimer = 0;
    steamBlurTimer = 0;
    mood = "idle";
    moodTimer = 0;
    animTime = 0;
    // Dragging
    isDraggingCanvas = false;
    dragStartX = 0;
    dragStartProgress = 0;
    // Particles
    particles = [];
    // Resize listener cleanup
    resizeHandler;
    constructor() {
      super({ key: "WorkshopScene" });
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      this.load.image("workshop_bg", "assets/backgrounds/workshop_bg.png");
      this.load.image("brass_wheel", "assets/sprites/brass_wheel.png");
      this.load.image("copper_gear", "assets/sprites/copper_gear.png");
      this.load.spritesheet("inventor", "assets/sprites/inventor_sheet.png", {
        frameWidth: 256,
        frameHeight: 512
      });
    }
    create() {
      this.particles = [];
      this.labelPool = [];
      this.activeLabelCount = 0;
      this.errorFlashTimer = 0;
      this.steamBlurTimer = 0;
      this.isDraggingCanvas = false;
      this.viewW = this.scale.width;
      this.viewH = this.scale.height;
      this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, "workshop_bg").setDepth(0);
      this.geoGfx = this.add.graphics().setDepth(10);
      this.wheelSprite1 = this.add.image(this.viewW * 0.5, this.viewH * 0.5, "brass_wheel").setDepth(14).setVisible(false);
      this.wheelSprite2 = this.add.image(this.viewW * 0.65, this.viewH * 0.5, "copper_gear").setDepth(14).setVisible(false);
      this.inventorSprite = this.add.sprite(110, this.viewH - 40, "inventor", 0).setOrigin(0.5, 1).setDepth(18);
      this.fxGfx = this.add.graphics().setDepth(24);
      this.stampContainer = this.createStampContainer();
      this.stampContainer.setDepth(28).setVisible(false);
      this.bindCanvasPointer();
      this.layoutAll(this.viewW, this.viewH);
      this.resizeHandler = (gameSize) => {
        this.layoutAll(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.loadStage(0, false);
      this.screen = "title";
      this.callbacks?.onReady();
      this.emitState();
    }
    createStampContainer() {
      const c = this.add.container(0, 0);
      const ring = this.add.graphics();
      ring.lineStyle(5, 8120478, 0.95);
      ring.fillStyle(1060132, 0.88);
      ring.fillRoundedRect(-130, -34, 260, 68, 12);
      ring.strokeRoundedRect(-130, -34, 260, 68, 12);
      ring.lineStyle(2, 16767357, 0.85);
      ring.strokeRoundedRect(-122, -26, 244, 52, 8);
      const txt = this.add.text(0, 0, "BLUEPRINT VERIFIED", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#7be89e"
      }).setOrigin(0.5);
      c.add([ring, txt]);
      c.setAngle(-8);
      return c;
    }
    layoutAll(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(240, h);
      if (this.bgImage) {
        const scale = Math.max(this.viewW / 2048, this.viewH / 1024);
        this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(scale);
      }
      const compactH = this.viewH < 460;
      const compactW = this.viewW < 860;
      const topSafe = compactH ? 66 : Math.max(130, Math.round(this.viewH * 0.29));
      const bottomSafe = compactH ? 66 : Math.max(104, Math.round(this.viewH * 0.17));
      const leftSafe = compactW ? 128 : Math.max(175, Math.round(this.viewW * 0.15));
      const rightSafe = compactW ? 44 : Math.max(96, Math.round(this.viewW * 0.11));
      this.boardX = leftSafe;
      this.boardY = topSafe;
      this.boardW = Math.max(260, this.viewW - leftSafe - rightSafe);
      this.boardH = Math.max(160, this.viewH - topSafe - bottomSafe);
      if (this.inventorSprite) {
        const invTargetH = Math.min(this.viewH * (compactH ? 0.56 : 0.48), 290);
        const invScale = invTargetH / 410;
        this.inventorSprite.setScale(invScale);
        this.inventorSprite.setPosition(
          Math.max(58, leftSafe * 0.52),
          this.viewH - (compactH ? 18 : 34)
        );
      }
      if (this.stampContainer) {
        this.stampContainer.setPosition(
          this.boardX + this.boardW * 0.72,
          this.boardY + this.boardH * 0.24
        );
      }
    }
    bindCanvasPointer() {
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing") return;
        const stage = this.getStage();
        if ((stage.kind === "roll_diameter" || stage.kind === "roll_radius") && this.phase === "roll") {
          this.isDraggingCanvas = true;
          this.autoRolling = false;
          this.dragStartX = pointer.x;
          this.dragStartProgress = this.rollProgress;
          return;
        }
        if (stage.kind === "wedge_area") {
          const cx = this.boardX + this.boardW * 0.5;
          const cy = this.boardY + this.boardH * 0.5;
          const dist = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, cx, cy);
          if (dist < Math.min(this.boardW, this.boardH) * 0.46) {
            if (this.phase === "slice") {
              this.advanceWedgeSlice();
            } else if (this.phase === "unfold") {
              this.triggerUnfold();
            }
          }
          return;
        }
        if (stage.kind === "semicircle" && this.phase === "slice") {
          this.triggerSemicircleCut();
          return;
        }
        if (stage.kind === "composite" && this.phase === "snap") {
          this.triggerArchSnap();
          return;
        }
        if (stage.kind === "dual_gear") {
          if (this.phase === "calibrate") {
            const midX = this.boardX + this.boardW * 0.5;
            this.selectActiveWheel(pointer.x < midX ? 1 : 2);
          } else if (this.phase === "crank") {
            this.isDraggingCanvas = true;
            this.autoCranking = false;
            this.dragStartX = pointer.x;
            this.dragStartProgress = this.crankProgress;
          }
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.isDraggingCanvas || this.screen !== "playing") return;
        const stage = this.getStage();
        if ((stage.kind === "roll_diameter" || stage.kind === "roll_radius") && this.phase === "roll") {
          const trackW = this.boardW * 0.68;
          const delta = (pointer.x - this.dragStartX) / Math.max(120, trackW);
          this.setRollProgress(import_phaser.default.Math.Clamp(this.dragStartProgress + delta, 0, 1));
        } else if (stage.kind === "dual_gear" && this.phase === "crank") {
          const delta = (pointer.x - this.dragStartX) / Math.max(140, this.boardW * 0.45);
          this.setCrankProgress(import_phaser.default.Math.Clamp(this.dragStartProgress + delta, 0, 1));
        }
      });
      this.input.on("pointerup", () => {
        this.isDraggingCanvas = false;
      });
    }
    // ==================== PUBLIC CONTROLS ====================
    startGame() {
      this.screen = "playing";
      this.score = 0;
      this.lives = 5;
      this.mistakes = 0;
      this.completedStages = 0;
      this.loadStage(0, true);
    }
    getStage() {
      return STAGES[this.stageIndex] ?? STAGES[0];
    }
    loadStage(index, announce = true) {
      this.stageIndex = import_phaser.default.Math.Clamp(index, 0, STAGES.length - 1);
      const stage = this.getStage();
      this.measureMode = stage.defaultMode;
      this.inputValue = stage.initialInput;
      this.rollProgress = 0;
      this.autoRolling = false;
      this.lastRollTickStep = 0;
      this.wedgeCount = 4;
      this.unfoldT = 0;
      this.unfoldTarget = 0;
      this.semiCutT = 0;
      this.semiCutTarget = 0;
      this.archSnapT = 0;
      this.archSnapTarget = 0;
      this.crankProgress = 0;
      this.autoCranking = false;
      this.errorFlashTimer = 0;
      this.stampContainer?.setVisible(false);
      if (stage.kind === "dual_gear") {
        this.activeWheel = 1;
        this.wheel1R = 6;
        this.wheel2R = 5;
        this.measureMode = "r";
        this.inputValue = this.wheel1R;
      }
      if (stage.kind === "wedge_area") {
        this.phase = "slice";
      } else {
        this.phase = "calibrate";
      }
      this.setMood("idle", 0);
      if (announce && this.screen === "playing") {
        this.callbacks?.onToast(`Stage ${stage.id}: ${stage.title}`, "info");
      }
      this.emitState();
    }
    nextStage() {
      if (this.stageIndex + 1 < STAGES.length) {
        this.loadStage(this.stageIndex + 1, true);
      } else {
        this.screen = "playing";
        this.loadStage(0, true);
      }
    }
    setMeasureMode(mode) {
      if (this.measureMode === mode) return;
      this.measureMode = mode;
      playRatchet(mode === "r" ? 2 : -1);
      this.setMood("measure", 1.4);
      this.emitState();
    }
    setInputValue(val) {
      const stage = this.getStage();
      const clamped = import_phaser.default.Math.Clamp(Math.round(val), stage.sliderMin, stage.sliderMax);
      if (clamped === this.inputValue) return;
      this.inputValue = clamped;
      if (stage.kind === "dual_gear") {
        const rVal = this.measureMode === "r" ? clamped : clamped / 2;
        if (this.activeWheel === 1) {
          this.wheel1R = rVal;
        } else {
          this.wheel2R = rVal;
        }
      }
      playRatchet(clamped % 6 - 2);
      this.setMood("measure", 1.1);
      this.emitState();
    }
    selectActiveWheel(which) {
      if (this.getStage().kind !== "dual_gear") return;
      this.activeWheel = which;
      const currentR = which === 1 ? this.wheel1R : this.wheel2R;
      this.inputValue = Math.round(this.measureMode === "r" ? currentR : currentR * 2);
      playRatchet(which === 1 ? 1 : 3);
      this.emitState();
    }
    getCurrentRadius() {
      const stage = this.getStage();
      if (stage.kind === "wedge_area") return stage.targetR;
      if (stage.kind === "dual_gear") {
        return this.activeWheel === 1 ? this.wheel1R : this.wheel2R;
      }
      return this.measureMode === "r" ? this.inputValue : this.inputValue / 2;
    }
    getCurrentDiameter() {
      return this.getCurrentRadius() * 2;
    }
    /** Player clicks "Calibrate Hub" to lock in r/d before rolling/cutting/snapping */
    verifyCalibration() {
      const stage = this.getStage();
      if (stage.kind === "dual_gear") {
        const r1Ok = Math.abs(this.wheel1R - stage.targetR) < 0.01;
        const r2Ok = Math.abs(this.wheel2R - (stage.targetR2 ?? 8)) < 0.01;
        if (!r1Ok || !r2Ok) {
          if (Math.abs(this.wheel1R - stage.targetD) < 0.01) {
            this.triggerSteamMistake(
              `Wheel A hub jammed! You set r\u2081 = ${stage.targetD} cm (that's the diameter!). Radius r\u2081 should be ${stage.targetR} cm.`
            );
          } else if (Math.abs(this.wheel2R - (stage.targetD2 ?? 16)) < 0.01) {
            this.triggerSteamMistake(
              `Wheel B hub jammed! You set r\u2082 = ${stage.targetD2} cm (diameter!). Set r\u2082 = ${stage.targetR2} cm (d\u2082 = ${stage.targetD2} cm).`
            );
          } else if (!r1Ok) {
            this.triggerSteamMistake(
              `Wheel A needs r\u2081 = ${stage.targetR} cm (d\u2081 = ${stage.targetD} cm). Currently r\u2081 = ${this.wheel1R} cm.`
            );
          } else {
            this.triggerSteamMistake(
              `Wheel B needs C\u2082 = 50.24 cm \u2192 d\u2082 = ${stage.targetD2} cm (r\u2082 = ${stage.targetR2} cm). Currently r\u2082 = ${this.wheel2R} cm.`
            );
          }
          return;
        }
        playRatchet(5);
        this.phase = "crank";
        this.callbacks?.onToast(
          "Both hubs locked! Drag either wheel or tap Run Gear Belt to spin the 2:1 assembly!",
          "success"
        );
        this.emitState();
        return;
      }
      const r = this.getCurrentRadius();
      const d = this.getCurrentDiameter();
      if (Math.abs(r - stage.targetR) < 0.01) {
        playRatchet(5);
        if (stage.kind === "roll_diameter" || stage.kind === "roll_radius") {
          this.phase = "roll";
          this.callbacks?.onToast(
            `Hub calibrated (d = ${stage.targetD} ${stage.unit})! Drag the wheel or tap Roll Wheel along the track!`,
            "success"
          );
        } else if (stage.kind === "semicircle") {
          this.phase = "slice";
          this.callbacks?.onToast(
            `Circle calibrated (d = ${stage.targetD} m, r = ${stage.targetR} m)! Tap Cut Semicircle along the diameter!`,
            "success"
          );
        } else if (stage.kind === "composite") {
          this.phase = "snap";
          this.callbacks?.onToast(
            `Arch calibrated (d = ${stage.targetD} m, r = ${stage.targetR} m)! Tap Snap Arch Tile onto the patio!`,
            "success"
          );
        }
        this.emitState();
        return;
      }
      if (this.measureMode === "r" && Math.abs(this.inputValue - stage.targetD) < 0.01) {
        this.triggerSteamMistake(
          `Steam leak! You entered ${this.inputValue} ${stage.unit} in Radius (r) mode \u2014 making Diameter d = ${d} ${stage.unit} (2\xD7 too wide)!`
        );
      } else if (this.measureMode === "d" && Math.abs(this.inputValue - stage.targetR) < 0.01) {
        this.triggerSteamMistake(
          `Steam leak! You entered ${this.inputValue} ${stage.unit} in Diameter (d) mode \u2014 making Radius r = ${r} ${stage.unit} (half too small)!`
        );
      } else {
        this.triggerSteamMistake(
          `Mis-sized hub (r = ${r} ${stage.unit}, d = ${d} ${stage.unit}). Check whether you need Radius (r) or Diameter (d)!`
        );
      }
    }
    triggerAutoRoll() {
      const stage = this.getStage();
      if ((stage.kind === "roll_diameter" || stage.kind === "roll_radius") && this.phase === "roll") {
        this.autoRolling = true;
      }
    }
    triggerAutoCrank() {
      if (this.getStage().kind === "dual_gear" && this.phase === "crank") {
        this.autoCranking = true;
      }
    }
    advanceWedgeSlice() {
      if (this.getStage().kind !== "wedge_area" || this.phase !== "slice") return;
      playSlice();
      if (this.wedgeCount < 8) {
        this.wedgeCount = 8;
        this.callbacks?.onToast("8 wedges sliced! Slice once more to 16 fine wedges!", "info");
      } else {
        this.wedgeCount = 16;
        this.phase = "unfold";
        this.callbacks?.onToast(
          "16 wedges ready! Tap Unfold into Rectangle to see base \u2248 \u03C0r and height = r!",
          "success"
        );
      }
      this.emitState();
    }
    triggerUnfold() {
      if (this.getStage().kind !== "wedge_area" || this.phase !== "unfold") return;
      playRatchet(4);
      this.unfoldTarget = 1;
      this.phase = "answer";
      this.callbacks?.onToast(
        "Look at the unfolded rectangle: base = \u03C0r = 12.56 m, height = r = 4 m. Choose the Area!",
        "info"
      );
      this.emitState();
    }
    triggerSemicircleCut() {
      if (this.getStage().kind !== "semicircle" || this.phase !== "slice") return;
      playSlice();
      this.semiCutTarget = 1;
      this.phase = "answer";
      this.callbacks?.onToast(
        "Semicircle cut! Now verify its Perimeter (curved arc + straight diameter edge)!",
        "info"
      );
      this.emitState();
    }
    triggerArchSnap() {
      if (this.getStage().kind !== "composite" || this.phase !== "snap") return;
      playStamp();
      this.archSnapTarget = 1;
      this.phase = "answer";
      this.callbacks?.onToast(
        "Arch snapped cleanly onto the 8 m \xD7 6 m patio! Calculate the total Composite Area!",
        "info"
      );
      this.emitState();
    }
    submitChoice(choiceIndex) {
      const stage = this.getStage();
      const list = this.phase === "answer2" ? stage.choices2 : stage.choices1;
      if (!list || !list[choiceIndex]) return;
      const choice = list[choiceIndex];
      if (!choice.correct) {
        this.triggerSteamMistake(
          choice.errorMsg ?? "Not quite! Double-check radius vs. diameter and try again."
        );
        return;
      }
      if (this.phase === "answer" && stage.choices2 && stage.choices2.length > 0) {
        playRatchet(6);
        this.score += 100;
        this.phase = "answer2";
        this.callbacks?.onToast(
          "Perimeter verified (25.7 m)! Now find the Area of the semicircle flowerbed!",
          "success"
        );
        this.emitState();
        return;
      }
      this.completeCurrentStage();
    }
    setRollProgress(p) {
      this.rollProgress = p;
      const step = Math.floor(p * 16);
      if (step !== this.lastRollTickStep) {
        this.lastRollTickStep = step;
        playRollTick();
      }
      if (this.rollProgress >= 0.995 && this.phase === "roll") {
        this.rollProgress = 1;
        this.autoRolling = false;
        this.completeCurrentStage();
      }
    }
    setCrankProgress(p) {
      this.crankProgress = p;
      const step = Math.floor(p * 20);
      if (step !== this.lastRollTickStep) {
        this.lastRollTickStep = step;
        playRollTick();
      }
      if (this.crankProgress >= 0.995 && this.phase === "crank") {
        this.crankProgress = 1;
        this.autoCranking = false;
        this.completeCurrentStage();
      }
    }
    triggerSteamMistake(message) {
      this.mistakes += 1;
      this.lives = Math.max(1, this.lives - 1);
      this.errorFlashTimer = 1.4;
      this.steamBlurTimer = 1.55;
      this.setMood("duck", 1.8);
      playMetalThud();
      playSteamHiss();
      this.cameras.main.shake(300, 0.011);
      this.callbacks?.onSteamBlur(true);
      this.callbacks?.onToast(message, "error");
      const burstPoints = [
        { x: this.boardX + this.boardW * 0.2, y: this.boardY - 10 },
        { x: this.boardX + this.boardW * 0.8, y: this.boardY - 10 },
        { x: this.boardX + this.boardW * 0.5, y: this.boardY + this.boardH * 0.5 }
      ];
      for (const pt of burstPoints) {
        for (let i = 0; i < 16; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 40 + Math.random() * 140;
          this.particles.push({
            x: pt.x + (Math.random() - 0.5) * 30,
            y: pt.y + (Math.random() - 0.5) * 20,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 35,
            size: 16 + Math.random() * 26,
            alpha: 0.72,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.7,
            color: 15134708,
            gravity: -25,
            kind: "steam"
          });
        }
      }
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(25);
      }
      this.emitState();
    }
    completeCurrentStage() {
      const stage = this.getStage();
      this.phase = "complete";
      this.score += 250;
      this.completedStages = Math.max(this.completedStages, this.stageIndex + 1);
      this.setMood("cheer", 3.5);
      playStamp();
      playWaterFountainChimes();
      this.stampContainer.setVisible(true).setScale(2.1).setAlpha(0);
      this.tweens.add({
        targets: this.stampContainer,
        scale: 1,
        alpha: 1,
        duration: 280,
        ease: "Back.easeOut"
      });
      const nozzles = [
        this.boardX + this.boardW * 0.25,
        this.boardX + this.boardW * 0.5,
        this.boardX + this.boardW * 0.75
      ];
      const baseY = this.boardY + this.boardH * 0.88;
      for (const nx of nozzles) {
        for (let i = 0; i < 24; i++) {
          const spread = (Math.random() - 0.5) * 180;
          const up = -(260 + Math.random() * 210);
          this.particles.push({
            x: nx + (Math.random() - 0.5) * 12,
            y: baseY,
            vx: spread,
            vy: up,
            size: 4 + Math.random() * 5,
            alpha: 0.95,
            life: 0,
            maxLife: 1.1 + Math.random() * 0.65,
            color: i % 3 === 0 ? 16777215 : 7332863,
            gravity: 480,
            kind: "water"
          });
        }
      }
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        this.particles.push({
          x: this.boardX + this.boardW * 0.5,
          y: this.boardY + this.boardH * 0.45,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 60,
          size: 3 + Math.random() * 4,
          alpha: 1,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.5,
          color: 16767357,
          gravity: 160,
          kind: "sparkle"
        });
      }
      const isFinal = this.stageIndex === STAGES.length - 1;
      this.callbacks?.onToast("Blueprint Verified! Fountain burst activated!", "success");
      this.emitState();
      this.time.delayedCall(950, () => {
        if (this.phase === "complete") {
          this.callbacks?.onStageComplete(stage, isFinal);
        }
      });
    }
    setMood(mood, duration) {
      this.mood = mood;
      this.moodTimer = duration;
      const frameMap = {
        idle: 0,
        measure: 1,
        cheer: 2,
        duck: 3
      };
      this.inventorSprite?.setFrame(frameMap[mood]);
    }
    getPublicState() {
      const stage = this.getStage();
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        stageIndex: this.stageIndex,
        stageId: stage.id,
        stageTitle: stage.title,
        phase: this.phase,
        measureMode: this.measureMode,
        inputValue: this.inputValue,
        currentR: this.getCurrentRadius(),
        currentD: this.getCurrentDiameter(),
        activeWheel: this.activeWheel,
        rollProgress: Number(this.rollProgress.toFixed(3)),
        wedgeCount: this.wedgeCount,
        unfolded: this.unfoldTarget > 0.5,
        mistakes: this.mistakes,
        completedStages: this.completedStages,
        player: {
          mood: this.mood
        }
      };
    }
    emitState() {
      this.callbacks?.onStateChange(this.getPublicState());
    }
    /** Deterministic simulation step for window.game.sim(seconds) */
    stepSimulation(dt) {
      this.animTime += dt;
      if (this.moodTimer > 0) {
        this.moodTimer -= dt;
        if (this.moodTimer <= 0 && this.phase !== "complete") {
          this.setMood("idle", 0);
        }
      }
      if (this.errorFlashTimer > 0) {
        this.errorFlashTimer = Math.max(0, this.errorFlashTimer - dt);
      }
      if (this.steamBlurTimer > 0) {
        this.steamBlurTimer -= dt;
        if (this.steamBlurTimer <= 0) {
          this.steamBlurTimer = 0;
          this.callbacks?.onSteamBlur(false);
        }
      }
      if (this.autoRolling && this.phase === "roll") {
        this.setRollProgress(Math.min(1, this.rollProgress + dt * 0.58));
      }
      if (this.autoCranking && this.phase === "crank") {
        this.setCrankProgress(Math.min(1, this.crankProgress + dt * 0.42));
      }
      this.unfoldT += (this.unfoldTarget - this.unfoldT) * Math.min(1, dt * 6);
      this.semiCutT += (this.semiCutTarget - this.semiCutT) * Math.min(1, dt * 6);
      this.archSnapT += (this.archSnapTarget - this.archSnapT) * Math.min(1, dt * 7);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "steam") {
          p.size += dt * 24;
        }
      }
      if (this.inventorSprite) {
        const baseScale = this.inventorSprite.scaleX;
        const breath = 1 + Math.sin(this.animTime * 2.8) * 0.012;
        this.inventorSprite.setScale(baseScale, baseScale * breath);
      }
      this.renderWorkspace();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    // ==================== CHALKBOARD & GEOMETRY RENDERING ====================
    resetLabels() {
      this.activeLabelCount = 0;
    }
    drawLabel(x, y, text, color = "#f8eed8", size = 15, originX = 0.5, originY = 0.5) {
      let lbl = this.labelPool[this.activeLabelCount];
      if (!lbl) {
        lbl = this.add.text(x, y, text, {
          fontFamily: "SpaceMono, monospace",
          fontSize: `${size}px`,
          fontStyle: "bold",
          color,
          stroke: "#0d1820",
          strokeThickness: 4
        }).setDepth(20);
        this.labelPool.push(lbl);
      } else {
        lbl.setText(text);
        lbl.setColor(color);
        lbl.setFontSize(size);
        lbl.setVisible(true);
      }
      lbl.setPosition(x, y).setOrigin(originX, originY);
      this.activeLabelCount++;
    }
    hideUnusedLabels() {
      for (let i = this.activeLabelCount; i < this.labelPool.length; i++) {
        this.labelPool[i].setVisible(false);
      }
    }
    renderWorkspace() {
      const g = this.geoGfx;
      g.clear();
      this.resetLabels();
      this.wheelSprite1.setVisible(false);
      this.wheelSprite2.setVisible(false);
      this.drawBlueprintGrid(g);
      const stage = this.getStage();
      if (this.screen === "title") {
        this.renderTitleShowcase(g);
      } else {
        switch (stage.kind) {
          case "roll_diameter":
          case "roll_radius":
            this.renderRollingWheelStage(g, stage);
            break;
          case "wedge_area":
            this.renderWedgeSlicerStage(g, stage);
            break;
          case "semicircle":
            this.renderSemicircleStage(g, stage);
            break;
          case "composite":
            this.renderCompositeStage(g, stage);
            break;
          case "dual_gear":
            this.renderDualGearStage(g, stage);
            break;
        }
      }
      this.hideUnusedLabels();
      this.renderParticles();
    }
    drawBlueprintGrid(g) {
      g.lineStyle(1, 9033420, 0.08);
      const step = 36;
      for (let x = this.boardX; x <= this.boardX + this.boardW; x += step) {
        g.lineBetween(x, this.boardY, x, this.boardY + this.boardH);
      }
      for (let y = this.boardY; y <= this.boardY + this.boardH; y += step) {
        g.lineBetween(this.boardX, y, this.boardX + this.boardW, y);
      }
    }
    renderTitleShowcase(g) {
      const cx = this.boardX + this.boardW * 0.36;
      const cy = this.boardY + this.boardH * 0.54;
      const rPx = Math.min(this.boardH * 0.28, 105);
      this.wheelSprite1.setVisible(true).setPosition(cx, cy).setScale(rPx * 2 / WHEEL_OPAQUE_DIAMETER).setRotation(this.animTime * 0.65);
      const cx2 = this.boardX + this.boardW * 0.72;
      const rPx2 = rPx * 0.78;
      this.wheelSprite2.setVisible(true).setPosition(cx2, cy).setScale(rPx2 * 2 / WHEEL_OPAQUE_DIAMETER).setRotation(-this.animTime * 0.85);
      g.lineStyle(2, 16767357, 0.45);
      g.strokeCircle(cx, cy, rPx + 10);
      g.lineStyle(2, 7332820, 0.45);
      g.strokeCircle(cx2, cy, rPx2 + 10);
    }
    renderRollingWheelStage(g, stage) {
      const trackLeft = this.boardX + this.boardW * 0.14;
      const trackRight = this.boardX + this.boardW * 0.88;
      const trackLenPx = trackRight - trackLeft;
      const trackY = this.boardY + this.boardH * 0.78;
      const targetC = stage.targetC ?? stage.targetD * PI_APPROX;
      const maxTrackUnits = targetC * 1.15;
      const pxPerUnit = trackLenPx / maxTrackUnits;
      g.fillStyle(2759694, 0.85);
      g.fillRoundedRect(trackLeft - 14, trackY, trackLenPx + 28, 22, 6);
      g.lineStyle(2, 14988883, 0.9);
      g.strokeRoundedRect(trackLeft - 14, trackY, trackLenPx + 28, 22, 6);
      const tickStep = 5;
      for (let u = 0; u <= Math.floor(maxTrackUnits); u += tickStep) {
        const tx = trackLeft + u * pxPerUnit;
        g.lineStyle(2, 16314072, 0.55);
        g.lineBetween(tx, trackY, tx, trackY + 10);
        this.drawLabel(tx, trackY + 32, `${u}`, "#d5cbb5", 12);
      }
      const targetX = trackLeft + targetC * pxPerUnit;
      g.lineStyle(3, 8120478, 0.95);
      g.lineBetween(targetX, trackY - 18, targetX, trackY + 24);
      g.fillStyle(8120478, 0.95);
      g.fillTriangle(targetX, trackY - 16, targetX - 7, trackY - 28, targetX + 7, trackY - 28);
      this.drawLabel(
        targetX,
        trackY - 40,
        `Target: ${targetC} ${stage.unit}`,
        "#7be89e",
        13
      );
      const curR = this.getCurrentRadius();
      const curD = curR * 2;
      const curC = Number((curD * PI_APPROX).toFixed(2));
      const visualScaleBoost = Math.min(this.boardH * 0.28, 92) / Math.max(stage.targetR, 4);
      const wheelRPx = import_phaser.default.Math.Clamp(curR * visualScaleBoost, 28, this.boardH * 0.41);
      const travelUnits = this.rollProgress * curC;
      const wheelX = trackLeft + travelUnits * pxPerUnit;
      const wheelY = trackY - wheelRPx;
      if (this.rollProgress > 5e-3) {
        g.lineStyle(7, 16767357, 0.95);
        g.lineBetween(trackLeft, trackY - 2, wheelX, trackY - 2);
        this.drawLabel(
          (trackLeft + wheelX) * 0.5,
          trackY - 18,
          `Unrolled: ${travelUnits.toFixed(2)} ${stage.unit}`,
          "#ffd97d",
          14
        );
      }
      const wheelAngle = travelUnits / Math.max(curR, 0.1);
      this.wheelSprite1.setVisible(true).setPosition(wheelX, wheelY).setScale(wheelRPx * 2 / WHEEL_OPAQUE_DIAMETER).setRotation(wheelAngle);
      if (this.errorFlashTimer > 0) {
        g.lineStyle(5, 16739162, Math.min(1, this.errorFlashTimer));
        g.strokeCircle(wheelX, wheelY, wheelRPx + 6);
      }
      g.lineStyle(this.measureMode === "d" ? 4 : 2, 7332820, this.measureMode === "d" ? 0.95 : 0.45);
      g.lineBetween(wheelX - wheelRPx, wheelY, wheelX + wheelRPx, wheelY);
      g.lineStyle(this.measureMode === "r" ? 4 : 2, 16758861, this.measureMode === "r" ? 0.95 : 0.45);
      g.lineBetween(wheelX, wheelY, wheelX, wheelY - wheelRPx);
      g.fillStyle(16773314, 1);
      g.fillCircle(wheelX, wheelY, 5);
      const jawY = wheelY - wheelRPx - 16;
      if (this.measureMode === "d") {
        g.lineStyle(3, 7332820, 0.95);
        g.lineBetween(wheelX - wheelRPx, jawY, wheelX + wheelRPx, jawY);
        g.lineBetween(wheelX - wheelRPx, jawY - 6, wheelX - wheelRPx, jawY + 14);
        g.lineBetween(wheelX + wheelRPx, jawY - 6, wheelX + wheelRPx, jawY + 14);
        this.drawLabel(wheelX, jawY - 14, `d = ${curD} ${stage.unit}`, "#6fe3d4", 15);
      } else {
        g.lineStyle(3, 16758861, 0.95);
        g.lineBetween(wheelX, jawY, wheelX + wheelRPx, jawY);
        g.lineBetween(wheelX, jawY - 6, wheelX, jawY + 14);
        g.lineBetween(wheelX + wheelRPx, jawY - 6, wheelX + wheelRPx, jawY + 14);
        this.drawLabel(wheelX + wheelRPx * 0.5, jawY - 14, `r = ${curR} ${stage.unit}`, "#ffb84d", 15);
      }
      const formulaX = this.boardX + this.boardW * 0.68;
      const formulaY = this.boardY + this.boardH * 0.2;
      this.drawLabel(formulaX, formulaY, `C = \u03C0 \xD7 d = 3.14 \xD7 ${curD}`, "#ffd97d", 15);
      this.drawLabel(
        formulaX,
        formulaY + 24,
        `1 full turn = ${curC} ${stage.unit}`,
        Math.abs(curR - stage.targetR) < 0.01 ? "#7be89e" : "#f8eed8",
        14
      );
      if (this.phase === "roll" && this.rollProgress < 0.15) {
        this.drawLabel(
          wheelX + wheelRPx + 85,
          wheelY,
          "Drag right \u2192",
          "#ffd97d",
          14
        );
      }
    }
    renderWedgeSlicerStage(g, stage) {
      const cx = this.boardX + this.boardW * 0.5;
      const cy = this.boardY + this.boardH * 0.52;
      const rPx = Math.min(this.boardH * 0.34, this.boardW * 0.2, 125);
      const n = this.wedgeCount;
      const dTheta = Math.PI * 2 / n;
      const t = this.unfoldT;
      const chordW = 2 * rPx * Math.sin(dTheta / 2);
      const halfN = n / 2;
      const totalRectW = halfN * chordW;
      const startX = cx - totalRectW / 2;
      const rectCenterY = cy;
      for (let i = 0; i < n; i++) {
        const isTop = i % 2 === 0;
        const circleStartAngle = -Math.PI / 2 + i * dTheta;
        const circleMidAngle = circleStartAngle + dTheta / 2;
        const pairIdx = Math.floor(i / 2);
        const targetTipX = isTop ? startX + (pairIdx + 0.5) * chordW : startX + (pairIdx + 1) * chordW;
        const targetTipY = isTop ? rectCenterY - rPx * 0.5 : rectCenterY + rPx * 0.5;
        const targetMidAngle = isTop ? Math.PI / 2 : -Math.PI / 2;
        const tipX = import_phaser.default.Math.Linear(cx, targetTipX, t);
        const tipY = import_phaser.default.Math.Linear(cy, targetTipY, t);
        const angDiff = import_phaser.default.Math.Angle.Wrap(targetMidAngle - circleMidAngle);
        const curMidAngle = circleMidAngle + angDiff * t;
        const a0 = curMidAngle - dTheta / 2;
        const a1 = curMidAngle + dTheta / 2;
        const fillCol = isTop ? 3710632 : 14262587;
        g.fillStyle(fillCol, 0.88);
        g.beginPath();
        g.moveTo(tipX, tipY);
        const arcSteps = 6;
        for (let s = 0; s <= arcSteps; s++) {
          const a = a0 + (a1 - a0) * (s / arcSteps);
          g.lineTo(tipX + Math.cos(a) * rPx, tipY + Math.sin(a) * rPx);
        }
        g.closePath();
        g.fillPath();
        g.lineStyle(2, 16314072, 0.8);
        g.strokePath();
      }
      if (t < 0.4) {
        g.lineStyle(3, 16758861, 0.95);
        g.lineBetween(cx, cy, cx + rPx, cy);
        g.fillStyle(16773314, 1);
        g.fillCircle(cx, cy, 4);
        this.drawLabel(cx + rPx * 0.5, cy - 16, `r = ${stage.targetR} m`, "#ffb84d", 15);
        this.drawLabel(
          cx,
          cy + rPx + 24,
          `Sectors: ${n} wedges`,
          "#6fe3d4",
          14
        );
      } else {
        const topY = rectCenterY - rPx * 0.5;
        const botY = rectCenterY + rPx * 0.5;
        const rightX = startX + totalRectW + chordW * 0.5;
        g.lineStyle(3, 7332820, 0.95);
        g.lineBetween(startX, botY + 18, rightX, botY + 18);
        g.lineBetween(startX, botY + 10, startX, botY + 24);
        g.lineBetween(rightX, botY + 10, rightX, botY + 24);
        this.drawLabel(
          (startX + rightX) * 0.5,
          botY + 38,
          `base \u2248 \u03C0r = 3.14 \xD7 ${stage.targetR} = ${(PI_APPROX * stage.targetR).toFixed(2)} m`,
          "#6fe3d4",
          14
        );
        g.lineStyle(3, 16758861, 0.95);
        g.lineBetween(startX - 18, topY, startX - 18, botY);
        g.lineBetween(startX - 24, topY, startX - 10, topY);
        g.lineBetween(startX - 24, botY, startX - 10, botY);
        this.drawLabel(startX - 60, rectCenterY, `h = r
= ${stage.targetR} m`, "#ffb84d", 14);
        this.drawLabel(
          cx,
          topY - 26,
          `Area = base \xD7 height = (\u03C0r) \xD7 r = \u03C0r\xB2`,
          "#ffd97d",
          15
        );
      }
    }
    renderSemicircleStage(g, stage) {
      const cx = this.boardX + this.boardW * 0.5;
      const cy = this.boardY + this.boardH * 0.56;
      const curR = this.getCurrentRadius();
      const curD = curR * 2;
      const pxPerUnit = Math.min(this.boardH * 0.32, 110) / stage.targetR;
      const rPx = import_phaser.default.Math.Clamp(curR * pxPerUnit, 35, this.boardH * 0.42);
      const cut = this.semiCutT;
      g.fillStyle(3051390, 0.82);
      g.beginPath();
      g.arc(cx, cy, rPx, Math.PI, 0, false);
      g.closePath();
      g.fillPath();
      g.lineStyle(5, 16767357, 0.95);
      g.beginPath();
      g.arc(cx, cy, rPx, Math.PI, 0, false);
      g.strokePath();
      if (cut < 0.98) {
        const dropY = cy + cut * 95;
        const alpha = 1 - cut;
        g.fillStyle(3051390, 0.42 * alpha);
        g.beginPath();
        g.arc(cx, dropY, rPx, 0, Math.PI, false);
        g.closePath();
        g.fillPath();
        g.lineStyle(2, 16314072, 0.45 * alpha);
        g.strokePath();
      }
      g.lineStyle(5, 7332820, 0.95);
      g.lineBetween(cx - rPx, cy, cx + rPx, cy);
      g.lineStyle(3, 16758861, 0.9);
      g.lineBetween(cx, cy, cx, cy - rPx);
      g.fillStyle(16773314, 1);
      g.fillCircle(cx, cy, 4);
      if (this.errorFlashTimer > 0) {
        g.lineStyle(5, 16739162, Math.min(1, this.errorFlashTimer));
        g.strokeCircle(cx, cy, rPx + 6);
      }
      this.drawLabel(cx + 34, cy - rPx * 0.5, `r = ${curR} m`, "#ffb84d", 14);
      this.drawLabel(cx, cy + 22, `Straight Edge: d = ${curD} m`, "#6fe3d4", 15);
      if (cut > 0.5) {
        const halfArc = (0.5 * PI_APPROX * curD).toFixed(1);
        this.drawLabel(cx, cy - rPx - 20, `Curved Arc = \xBD\u03C0d = ${halfArc} m`, "#ffd97d", 15);
      } else if (this.phase === "slice") {
        this.drawLabel(cx, cy - rPx - 22, "Tap here or Cut Semicircle!", "#7be89e", 15);
      } else {
        this.drawLabel(
          cx,
          cy - rPx - 22,
          `Target: d = ${stage.targetD} m (r = ${stage.targetR} m)`,
          "#f8eed8",
          14
        );
      }
    }
    renderCompositeStage(g, stage) {
      const rectWUnits = stage.rectW ?? 8;
      const rectHUnits = stage.rectH ?? 6;
      const cx = this.boardX + this.boardW * 0.46;
      const cy = this.boardY + this.boardH * 0.58;
      const unitPx = Math.min(this.boardW * 0.34 / rectWUnits, this.boardH * 0.36 / rectHUnits, 28);
      const rw = rectWUnits * unitPx;
      const rh = rectHUnits * unitPx;
      const rx = cx - rw / 2;
      const ry = cy - rh / 2;
      g.fillStyle(3820892, 0.88);
      g.fillRect(rx, ry, rw, rh);
      g.lineStyle(3, 16314072, 0.9);
      g.strokeRect(rx, ry, rw, rh);
      g.lineStyle(1, 16314072, 0.22);
      g.lineBetween(rx + rw * 0.5, ry, rx + rw * 0.5, ry + rh);
      g.lineBetween(rx, ry + rh * 0.5, rx + rw, ry + rh * 0.5);
      const curR = this.getCurrentRadius();
      const archRPx = curR * unitPx;
      const snapGap = (1 - this.archSnapT) * 78;
      const archCenterX = rx + rw + snapGap;
      const archCenterY = ry + rh / 2;
      g.fillStyle(3051390, 0.84);
      g.beginPath();
      g.arc(archCenterX, archCenterY, archRPx, -Math.PI / 2, Math.PI / 2, false);
      g.closePath();
      g.fillPath();
      g.lineStyle(4, 16767357, 0.95);
      g.strokePath();
      g.lineStyle(3, 16758861, 0.95);
      g.lineBetween(archCenterX, archCenterY, archCenterX + archRPx, archCenterY);
      g.fillStyle(16773314, 1);
      g.fillCircle(archCenterX, archCenterY, 4);
      g.lineStyle(3, 7332820, 0.9);
      g.lineBetween(archCenterX, archCenterY - archRPx, archCenterX, archCenterY + archRPx);
      if (this.errorFlashTimer > 0) {
        g.lineStyle(5, 16739162, Math.min(1, this.errorFlashTimer));
        g.strokeCircle(archCenterX, archCenterY, archRPx + 6);
      }
      this.drawLabel(rx + rw * 0.5, ry + rh + 20, `${rectWUnits} m`, "#f8eed8", 15);
      this.drawLabel(rx - 28, ry + rh * 0.5, `${rectHUnits} m`, "#6fe3d4", 15);
      this.drawLabel(rx + rw * 0.5, ry + rh * 0.5, `Rect
${rectWUnits}\xD7${rectHUnits} = 48 m\xB2`, "#f8eed8", 13);
      this.drawLabel(
        archCenterX + archRPx * 0.55,
        archCenterY - 18,
        `r = ${curR} m`,
        "#ffb84d",
        14
      );
      this.drawLabel(
        archCenterX + archRPx * 0.5,
        archCenterY + archRPx + 20,
        `d = ${curR * 2} m`,
        "#6fe3d4",
        14
      );
    }
    renderDualGearStage(g, stage) {
      const cy = this.boardY + this.boardH * 0.54;
      const x1 = this.boardX + this.boardW * 0.28;
      const x2 = this.boardX + this.boardW * 0.72;
      const unitPx = Math.min(this.boardH * 0.34, 115) / (stage.targetR2 ?? 8);
      const r1Px = import_phaser.default.Math.Clamp(this.wheel1R * unitPx, 28, this.boardH * 0.36);
      const r2Px = import_phaser.default.Math.Clamp(this.wheel2R * unitPx, 28, this.boardH * 0.42);
      g.lineStyle(6, 9132587, 0.95);
      g.lineBetween(x1, cy - r1Px, x2, cy - r2Px);
      g.lineBetween(x1, cy + r1Px, x2, cy + r2Px);
      g.lineStyle(2, 16767357, 0.75);
      g.lineBetween(x1, cy - r1Px, x2, cy - r2Px);
      g.lineBetween(x1, cy + r1Px, x2, cy + r2Px);
      const turnsA = this.crankProgress * 2;
      const turnsB = this.crankProgress * 1;
      this.wheelSprite1.setVisible(true).setPosition(x1, cy).setScale(r1Px * 2 / WHEEL_OPAQUE_DIAMETER).setRotation(turnsA * Math.PI * 2);
      this.wheelSprite2.setVisible(true).setPosition(x2, cy).setScale(r2Px * 2 / WHEEL_OPAQUE_DIAMETER).setRotation(turnsB * Math.PI * 2);
      if (this.phase === "calibrate") {
        const selX = this.activeWheel === 1 ? x1 : x2;
        const selR = this.activeWheel === 1 ? r1Px : r2Px;
        g.lineStyle(4, 16767357, 0.9);
        g.strokeCircle(selX, cy, selR + 8);
      }
      if (this.errorFlashTimer > 0) {
        g.lineStyle(5, 16739162, Math.min(1, this.errorFlashTimer));
        g.strokeCircle(x1, cy, r1Px + 6);
        g.strokeCircle(x2, cy, r2Px + 6);
      }
      g.lineStyle(3, 16758861, 0.95);
      g.lineBetween(x1, cy, x1 + r1Px, cy);
      g.lineBetween(x2, cy, x2 + r2Px, cy);
      const c1 = (2 * PI_APPROX * this.wheel1R).toFixed(2);
      const c2 = (2 * PI_APPROX * this.wheel2R).toFixed(2);
      this.drawLabel(x1, cy - r1Px - 24, `Wheel A (Brass)`, "#ffd97d", 14);
      this.drawLabel(x1, cy + r1Px + 22, `r\u2081=${this.wheel1R}  d\u2081=${this.wheel1R * 2}  C\u2081=${c1}`, "#f8eed8", 13);
      this.drawLabel(x2, cy - r2Px - 24, `Wheel B (Copper)`, "#ffb88c", 14);
      this.drawLabel(x2, cy + r2Px + 22, `r\u2082=${this.wheel2R}  d\u2082=${this.wheel2R * 2}  C\u2082=${c2}`, "#f8eed8", 13);
      const ratio = (this.wheel2R / Math.max(0.5, this.wheel1R)).toFixed(2);
      const midX = (x1 + x2) * 0.5;
      this.drawLabel(
        midX,
        this.boardY + 26,
        this.phase === "crank" || this.phase === "complete" ? `Turns \u2014 A: ${turnsA.toFixed(1)}\xD7  |  B: ${turnsB.toFixed(1)}\xD7` : `Gear Ratio C\u2082:C\u2081 = ${ratio} : 1  (Target 2.00 : 1)`,
        Math.abs(Number(ratio) - 2) < 0.01 ? "#7be89e" : "#6fe3d4",
        14
      );
    }
    renderParticles() {
      const fx = this.fxGfx;
      fx.clear();
      for (const p of this.particles) {
        const ratio = 1 - p.life / p.maxLife;
        const a = Math.max(0, p.alpha * ratio);
        fx.fillStyle(p.color, a);
        fx.fillCircle(p.x, p.y, p.size * (p.kind === "water" ? 0.5 + ratio * 0.6 : 1));
      }
    }
  };

  // src/main.ts
  var STORAGE_KEY = "pi-wheel-workshop:progress";
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void initAudioAssets();
    const saved = await loadState(STORAGE_KEY, {
      completedStages: 0,
      bestScore: 0
    });
    const titleOverlay = document.getElementById("title-overlay");
    const btnStart = document.getElementById("btn-start");
    const hudLayer = document.getElementById("hud-layer");
    const hudStagePill = document.getElementById("hud-stage-pill");
    const hudStageTitle = document.getElementById("hud-stage-title");
    const statR = document.getElementById("stat-r");
    const statD = document.getElementById("stat-d");
    const hudPrompt = document.getElementById("hud-prompt");
    const btnHint = document.getElementById("btn-hint");
    const btnMute = document.getElementById("btn-mute");
    const hintBox = document.getElementById("hint-box");
    const hintText = document.getElementById("hint-text");
    const feedbackToast = document.getElementById("feedback-toast");
    const controlDock = document.getElementById("control-dock");
    const steamBlurOverlay = document.getElementById("steam-blur-overlay");
    const completeOverlay = document.getElementById("complete-overlay");
    const completeHeading = document.getElementById("complete-heading");
    const completeBody = document.getElementById("complete-body");
    const completeFormula = document.getElementById("complete-formula");
    const btnNextStage = document.getElementById("btn-next-stage");
    let toastTimer = null;
    let lastDockSignature = "";
    const showToast = (msg, tone) => {
      feedbackToast.textContent = msg;
      feedbackToast.className = `show ${tone}`;
      if (toastTimer !== null) {
        window.clearTimeout(toastTimer);
      }
      toastTimer = window.setTimeout(() => {
        feedbackToast.classList.remove("show");
      }, 3400);
    };
    const syncMuteLabel = () => {
      btnMute.textContent = isMuted() ? "SFX Off" : "SFX On";
    };
    syncMuteLabel();
    const scene = new WorkshopScene();
    const updateDock = (state) => {
      const stage = STAGES[state.stageIndex] ?? STAGES[0];
      const sig = `${stage.id}|${state.phase}|${state.measureMode}|${state.activeWheel}|${state.wedgeCount}`;
      if (sig !== lastDockSignature) {
        lastDockSignature = sig;
        controlDock.innerHTML = "";
        if (state.phase === "calibrate") {
          if (stage.kind === "dual_gear") {
            const wheelGroup = document.createElement("div");
            wheelGroup.className = "mode-group";
            const btnA = document.createElement("button");
            btnA.className = `btn-brass ${state.activeWheel === 1 ? "active-r" : ""}`;
            btnA.textContent = "Wheel A";
            btnA.onclick = () => scene.selectActiveWheel(1);
            const btnB = document.createElement("button");
            btnB.className = `btn-brass ${state.activeWheel === 2 ? "active-mode" : ""}`;
            btnB.textContent = "Wheel B";
            btnB.onclick = () => scene.selectActiveWheel(2);
            wheelGroup.append(btnA, btnB);
            controlDock.append(wheelGroup);
          }
          const modeGroup = document.createElement("div");
          modeGroup.className = "mode-group";
          const btnR = document.createElement("button");
          btnR.className = `btn-brass ${state.measureMode === "r" ? "active-r" : ""}`;
          btnR.textContent = "Radius (r)";
          btnR.onclick = () => scene.setMeasureMode("r");
          const btnD = document.createElement("button");
          btnD.className = `btn-brass ${state.measureMode === "d" ? "active-mode" : ""}`;
          btnD.textContent = "Diameter (d)";
          btnD.onclick = () => scene.setMeasureMode("d");
          modeGroup.append(btnR, btnD);
          controlDock.append(modeGroup);
          const sliderGroup = document.createElement("div");
          sliderGroup.className = "slider-group";
          const lbl = document.createElement("label");
          lbl.id = "caliper-val-lbl";
          lbl.textContent = `${state.measureMode} = ${state.inputValue} ${stage.unit}`;
          const minusBtn = document.createElement("button");
          minusBtn.className = "btn-brass";
          minusBtn.textContent = "\u2212";
          minusBtn.style.padding = "4px 10px";
          minusBtn.onclick = () => scene.setInputValue(scene.getPublicState().inputValue - 1);
          const slider = document.createElement("input");
          slider.id = "caliper-slider";
          slider.type = "range";
          slider.min = String(stage.sliderMin);
          slider.max = String(stage.sliderMax);
          slider.step = "1";
          slider.value = String(state.inputValue);
          slider.oninput = () => scene.setInputValue(Number(slider.value));
          const plusBtn = document.createElement("button");
          plusBtn.className = "btn-brass";
          plusBtn.textContent = "+";
          plusBtn.style.padding = "4px 10px";
          plusBtn.onclick = () => scene.setInputValue(scene.getPublicState().inputValue + 1);
          sliderGroup.append(lbl, minusBtn, slider, plusBtn);
          controlDock.append(sliderGroup);
          const goBtn = document.createElement("button");
          goBtn.className = "btn-brass primary";
          goBtn.textContent = stage.kind === "dual_gear" ? "Lock Both Hubs" : "Calibrate Hub";
          goBtn.onclick = () => scene.verifyCalibration();
          controlDock.append(goBtn);
        } else if (state.phase === "roll") {
          const rollBtn = document.createElement("button");
          rollBtn.className = "btn-brass primary";
          rollBtn.textContent = "Roll Wheel Along Track";
          rollBtn.onclick = () => scene.triggerAutoRoll();
          controlDock.append(rollBtn);
        } else if (state.phase === "slice") {
          const sliceBtn = document.createElement("button");
          sliceBtn.className = "btn-brass primary";
          sliceBtn.textContent = stage.kind === "wedge_area" ? `Slice Wedges (${state.wedgeCount} \u2192 ${state.wedgeCount * 2})` : "Cut Semicircle";
          sliceBtn.onclick = () => stage.kind === "wedge_area" ? scene.advanceWedgeSlice() : scene.triggerSemicircleCut();
          controlDock.append(sliceBtn);
        } else if (state.phase === "unfold") {
          const unfoldBtn = document.createElement("button");
          unfoldBtn.className = "btn-brass primary";
          unfoldBtn.textContent = "Unfold into \u03C0r \xD7 r Rectangle";
          unfoldBtn.onclick = () => scene.triggerUnfold();
          controlDock.append(unfoldBtn);
        } else if (state.phase === "snap") {
          const snapBtn = document.createElement("button");
          snapBtn.className = "btn-brass primary";
          snapBtn.textContent = "Snap Arch Tile";
          snapBtn.onclick = () => scene.triggerArchSnap();
          controlDock.append(snapBtn);
        } else if (state.phase === "crank") {
          const crankBtn = document.createElement("button");
          crankBtn.className = "btn-brass primary";
          crankBtn.textContent = "Run Gear Belt (2:1)";
          crankBtn.onclick = () => scene.triggerAutoCrank();
          controlDock.append(crankBtn);
        } else if (state.phase === "answer" || state.phase === "answer2") {
          const qText = state.phase === "answer2" ? stage.question2 : stage.question1;
          const choices = state.phase === "answer2" ? stage.choices2 : stage.choices1;
          const wrap = document.createElement("div");
          wrap.className = "choice-group";
          if (qText) {
            const ql = document.createElement("span");
            ql.className = "choice-label";
            ql.textContent = qText;
            wrap.append(ql);
          }
          (choices ?? []).forEach((ch, idx) => {
            const b = document.createElement("button");
            b.className = "btn-brass primary";
            b.textContent = ch.label;
            b.onclick = () => scene.submitChoice(idx);
            wrap.append(b);
          });
          controlDock.append(wrap);
        }
      } else if (state.phase === "calibrate") {
        const lbl = document.getElementById("caliper-val-lbl");
        const slider = document.getElementById("caliper-slider");
        if (lbl) lbl.textContent = `${state.measureMode} = ${state.inputValue} ${stage.unit}`;
        if (slider && slider.value !== String(state.inputValue)) {
          slider.value = String(state.inputValue);
        }
      }
    };
    const syncHud = (state) => {
      const stage = STAGES[state.stageIndex] ?? STAGES[0];
      if (state.screen === "playing") {
        titleOverlay.classList.add("hidden");
        hudLayer.classList.remove("hidden");
      } else if (state.screen === "title") {
        titleOverlay.classList.remove("hidden");
        hudLayer.classList.add("hidden");
      }
      hudStagePill.textContent = `${stage.id} / ${STAGES.length}`;
      hudStageTitle.textContent = stage.shortTitle;
      statR.textContent = `r = ${state.currentR} ${stage.unit}`;
      statD.textContent = `d = ${state.currentD} ${stage.unit}`;
      hudPrompt.innerHTML = stage.prompt;
      hintText.textContent = stage.hint;
      updateDock(state);
      if (window.game) {
        window.game.state = state;
      }
    };
    scene.setCallbacks({
      onReady: () => {
        btnStart.disabled = false;
      },
      onStateChange: syncHud,
      onToast: showToast,
      onSteamBlur: (active) => {
        steamBlurOverlay.classList.toggle("active", active);
      },
      onStageComplete: (stage, isFinal) => {
        hintBox.classList.remove("open");
        completeHeading.textContent = isFinal ? "Master Pi-Wheel Inventor!" : `Blueprint ${stage.id} Verified!`;
        completeBody.textContent = stage.successNote;
        completeFormula.textContent = stage.summaryFormula;
        btnNextStage.textContent = isFinal ? "Play Workshop Again" : "Next Blueprint \u2192";
        completeOverlay.classList.remove("hidden");
        const st = scene.getPublicState();
        void saveState(STORAGE_KEY, {
          completedStages: Math.max(saved.completedStages, st.completedStages),
          bestScore: Math.max(saved.bestScore, st.score)
        });
      }
    });
    const handleStart = () => {
      if (btnStart.disabled) return;
      unlockAndStartBgm();
      completeOverlay.classList.add("hidden");
      hintBox.classList.remove("open");
      scene.startGame();
    };
    btnStart.addEventListener("click", handleStart);
    titleOverlay.addEventListener("pointerdown", (e) => {
      if (e.target === titleOverlay) {
        handleStart();
      }
    });
    btnNextStage.addEventListener("click", () => {
      unlockAndStartBgm();
      completeOverlay.classList.add("hidden");
      hintBox.classList.remove("open");
      scene.nextStage();
    });
    btnHint.addEventListener("click", () => {
      unlockAndStartBgm();
      hintBox.classList.toggle("open");
    });
    btnMute.addEventListener("click", () => {
      unlockAndStartBgm();
      toggleMute();
      syncMuteLabel();
    });
    window.addEventListener("keydown", (e) => {
      const st = scene.getPublicState();
      if (st.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (!completeOverlay.classList.contains("hidden") && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        btnNextStage.click();
        return;
      }
      if (st.screen === "playing" && st.phase === "calibrate") {
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          scene.setInputValue(st.inputValue + 1);
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          scene.setInputValue(st.inputValue - 1);
        } else if (e.key === "Enter") {
          scene.verifyCalibration();
        }
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#141c21",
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
    window.game = {
      state: scene.getPublicState(),
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("WorkshopScene");
      },
      resume() {
        game.scene.resume("WorkshopScene");
      },
      startGame() {
        handleStart();
      },
      goToStage(index) {
        unlockAndStartBgm();
        completeOverlay.classList.add("hidden");
        hintBox.classList.remove("open");
        if (scene.getPublicState().screen !== "playing") {
          scene.startGame();
        }
        scene.loadStage(index, true);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLURFajZNay9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zZngudHMiLCAiLi4vc3JjL1dvcmtzaG9wU2NlbmUudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNUQUdFUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IGluaXRBdWRpb0Fzc2V0cywgaXNNdXRlZCwgdG9nZ2xlTXV0ZSwgdW5sb2NrQW5kU3RhcnRCZ20gfSBmcm9tICcuL3NmeCc7XG5pbXBvcnQgdHlwZSB7IFN0YWdlQ29uZmlnLCBXb3Jrc2hvcFB1YmxpY1N0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBXb3Jrc2hvcFNjZW5lIH0gZnJvbSAnLi9Xb3Jrc2hvcFNjZW5lJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAncGktd2hlZWwtd29ya3Nob3A6cHJvZ3Jlc3MnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIGNvbXBsZXRlZFN0YWdlczogbnVtYmVyO1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBvZmZsaW5lIGZvbnRzIHNvIENhbnZhcy9ET00gdHlwb2dyYXBoeSByZW5kZXJzIGNyaXNwbHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgZ3JhY2VmdWxseSBpZiBmb250IGNoZWNrIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICB2b2lkIGluaXRBdWRpb0Fzc2V0cygpO1xuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNUT1JBR0VfS0VZLCB7XG4gICAgY29tcGxldGVkU3RhZ2VzOiAwLFxuICAgIGJlc3RTY29yZTogMCxcbiAgfSk7XG5cbiAgLy8gRE9NIEVsZW1lbnRzXG4gIGNvbnN0IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3QgaHVkU3RhZ2VQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS1waWxsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBjb25zdCBodWRTdGFnZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS10aXRsZScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgY29uc3Qgc3RhdFIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1yJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBjb25zdCBzdGF0RCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWQnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIGNvbnN0IGh1ZFByb21wdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvbXB0JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IGJ0bkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBoaW50Qm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtYm94JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IGhpbnRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtdGV4dCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBmZWVkYmFja1RvYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRvYXN0JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIGNvbnN0IGNvbnRyb2xEb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyb2wtZG9jaycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBzdGVhbUJsdXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZWFtLWJsdXItb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBjb21wbGV0ZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBjb25zdCBjb21wbGV0ZUhlYWRpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtaGVhZGluZycpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgY29uc3QgY29tcGxldGVCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWJvZHknKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgY29uc3QgY29tcGxldGVGb3JtdWxhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWZvcm11bGEnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgY29uc3QgYnRuTmV4dFN0YWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXN0YWdlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgbGV0IHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBsZXQgbGFzdERvY2tTaWduYXR1cmUgPSAnJztcblxuICBjb25zdCBzaG93VG9hc3QgPSAobXNnOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICdlcnJvcicgfCAnc3VjY2VzcycpOiB2b2lkID0+IHtcbiAgICBmZWVkYmFja1RvYXN0LnRleHRDb250ZW50ID0gbXNnO1xuICAgIGZlZWRiYWNrVG9hc3QuY2xhc3NOYW1lID0gYHNob3cgJHt0b25lfWA7XG4gICAgaWYgKHRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBmZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3cnKTtcbiAgICB9LCAzNDAwKTtcbiAgfTtcblxuICBjb25zdCBzeW5jTXV0ZUxhYmVsID0gKCk6IHZvaWQgPT4ge1xuICAgIGJ0bk11dGUudGV4dENvbnRlbnQgPSBpc011dGVkKCkgPyAnU0ZYIE9mZicgOiAnU0ZYIE9uJztcbiAgfTtcbiAgc3luY011dGVMYWJlbCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IFdvcmtzaG9wU2NlbmUoKTtcblxuICBjb25zdCB1cGRhdGVEb2NrID0gKHN0YXRlOiBXb3Jrc2hvcFB1YmxpY1N0YXRlKTogdm9pZCA9PiB7XG4gICAgY29uc3Qgc3RhZ2UgPSBTVEFHRVNbc3RhdGUuc3RhZ2VJbmRleF0gPz8gU1RBR0VTWzBdO1xuICAgIGNvbnN0IHNpZyA9IGAke3N0YWdlLmlkfXwke3N0YXRlLnBoYXNlfXwke3N0YXRlLm1lYXN1cmVNb2RlfXwke3N0YXRlLmFjdGl2ZVdoZWVsfXwke3N0YXRlLndlZGdlQ291bnR9YDtcblxuICAgIGlmIChzaWcgIT09IGxhc3REb2NrU2lnbmF0dXJlKSB7XG4gICAgICBsYXN0RG9ja1NpZ25hdHVyZSA9IHNpZztcbiAgICAgIGNvbnRyb2xEb2NrLmlubmVySFRNTCA9ICcnO1xuXG4gICAgICAvLyAxLiBDYWxpYnJhdGlvbiBwaGFzZSAociAvIGQgdG9nZ2xlICsgY2FsaXBlciBzbGlkZXIgKyBDYWxpYnJhdGUgYnV0dG9uKVxuICAgICAgaWYgKHN0YXRlLnBoYXNlID09PSAnY2FsaWJyYXRlJykge1xuICAgICAgICBpZiAoc3RhZ2Uua2luZCA9PT0gJ2R1YWxfZ2VhcicpIHtcbiAgICAgICAgICBjb25zdCB3aGVlbEdyb3VwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgICAgd2hlZWxHcm91cC5jbGFzc05hbWUgPSAnbW9kZS1ncm91cCc7XG5cbiAgICAgICAgICBjb25zdCBidG5BID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgICAgYnRuQS5jbGFzc05hbWUgPSBgYnRuLWJyYXNzICR7c3RhdGUuYWN0aXZlV2hlZWwgPT09IDEgPyAnYWN0aXZlLXInIDogJyd9YDtcbiAgICAgICAgICBidG5BLnRleHRDb250ZW50ID0gJ1doZWVsIEEnO1xuICAgICAgICAgIGJ0bkEub25jbGljayA9ICgpID0+IHNjZW5lLnNlbGVjdEFjdGl2ZVdoZWVsKDEpO1xuXG4gICAgICAgICAgY29uc3QgYnRuQiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICAgIGJ0bkIuY2xhc3NOYW1lID0gYGJ0bi1icmFzcyAke3N0YXRlLmFjdGl2ZVdoZWVsID09PSAyID8gJ2FjdGl2ZS1tb2RlJyA6ICcnfWA7XG4gICAgICAgICAgYnRuQi50ZXh0Q29udGVudCA9ICdXaGVlbCBCJztcbiAgICAgICAgICBidG5CLm9uY2xpY2sgPSAoKSA9PiBzY2VuZS5zZWxlY3RBY3RpdmVXaGVlbCgyKTtcblxuICAgICAgICAgIHdoZWVsR3JvdXAuYXBwZW5kKGJ0bkEsIGJ0bkIpO1xuICAgICAgICAgIGNvbnRyb2xEb2NrLmFwcGVuZCh3aGVlbEdyb3VwKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG1vZGVHcm91cCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBtb2RlR3JvdXAuY2xhc3NOYW1lID0gJ21vZGUtZ3JvdXAnO1xuXG4gICAgICAgIGNvbnN0IGJ0blIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuUi5jbGFzc05hbWUgPSBgYnRuLWJyYXNzICR7c3RhdGUubWVhc3VyZU1vZGUgPT09ICdyJyA/ICdhY3RpdmUtcicgOiAnJ31gO1xuICAgICAgICBidG5SLnRleHRDb250ZW50ID0gJ1JhZGl1cyAociknO1xuICAgICAgICBidG5SLm9uY2xpY2sgPSAoKSA9PiBzY2VuZS5zZXRNZWFzdXJlTW9kZSgncicpO1xuXG4gICAgICAgIGNvbnN0IGJ0bkQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuRC5jbGFzc05hbWUgPSBgYnRuLWJyYXNzICR7c3RhdGUubWVhc3VyZU1vZGUgPT09ICdkJyA/ICdhY3RpdmUtbW9kZScgOiAnJ31gO1xuICAgICAgICBidG5ELnRleHRDb250ZW50ID0gJ0RpYW1ldGVyIChkKSc7XG4gICAgICAgIGJ0bkQub25jbGljayA9ICgpID0+IHNjZW5lLnNldE1lYXN1cmVNb2RlKCdkJyk7XG5cbiAgICAgICAgbW9kZUdyb3VwLmFwcGVuZChidG5SLCBidG5EKTtcbiAgICAgICAgY29udHJvbERvY2suYXBwZW5kKG1vZGVHcm91cCk7XG5cbiAgICAgICAgY29uc3Qgc2xpZGVyR3JvdXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgc2xpZGVyR3JvdXAuY2xhc3NOYW1lID0gJ3NsaWRlci1ncm91cCc7XG5cbiAgICAgICAgY29uc3QgbGJsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbGFiZWwnKTtcbiAgICAgICAgbGJsLmlkID0gJ2NhbGlwZXItdmFsLWxibCc7XG4gICAgICAgIGxibC50ZXh0Q29udGVudCA9IGAke3N0YXRlLm1lYXN1cmVNb2RlfSA9ICR7c3RhdGUuaW5wdXRWYWx1ZX0gJHtzdGFnZS51bml0fWA7XG5cbiAgICAgICAgY29uc3QgbWludXNCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgbWludXNCdG4uY2xhc3NOYW1lID0gJ2J0bi1icmFzcyc7XG4gICAgICAgIG1pbnVzQnRuLnRleHRDb250ZW50ID0gJ1x1MjIxMic7XG4gICAgICAgIG1pbnVzQnRuLnN0eWxlLnBhZGRpbmcgPSAnNHB4IDEwcHgnO1xuICAgICAgICBtaW51c0J0bi5vbmNsaWNrID0gKCkgPT4gc2NlbmUuc2V0SW5wdXRWYWx1ZShzY2VuZS5nZXRQdWJsaWNTdGF0ZSgpLmlucHV0VmFsdWUgLSAxKTtcblxuICAgICAgICBjb25zdCBzbGlkZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdpbnB1dCcpO1xuICAgICAgICBzbGlkZXIuaWQgPSAnY2FsaXBlci1zbGlkZXInO1xuICAgICAgICBzbGlkZXIudHlwZSA9ICdyYW5nZSc7XG4gICAgICAgIHNsaWRlci5taW4gPSBTdHJpbmcoc3RhZ2Uuc2xpZGVyTWluKTtcbiAgICAgICAgc2xpZGVyLm1heCA9IFN0cmluZyhzdGFnZS5zbGlkZXJNYXgpO1xuICAgICAgICBzbGlkZXIuc3RlcCA9ICcxJztcbiAgICAgICAgc2xpZGVyLnZhbHVlID0gU3RyaW5nKHN0YXRlLmlucHV0VmFsdWUpO1xuICAgICAgICBzbGlkZXIub25pbnB1dCA9ICgpID0+IHNjZW5lLnNldElucHV0VmFsdWUoTnVtYmVyKHNsaWRlci52YWx1ZSkpO1xuXG4gICAgICAgIGNvbnN0IHBsdXNCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgcGx1c0J0bi5jbGFzc05hbWUgPSAnYnRuLWJyYXNzJztcbiAgICAgICAgcGx1c0J0bi50ZXh0Q29udGVudCA9ICcrJztcbiAgICAgICAgcGx1c0J0bi5zdHlsZS5wYWRkaW5nID0gJzRweCAxMHB4JztcbiAgICAgICAgcGx1c0J0bi5vbmNsaWNrID0gKCkgPT4gc2NlbmUuc2V0SW5wdXRWYWx1ZShzY2VuZS5nZXRQdWJsaWNTdGF0ZSgpLmlucHV0VmFsdWUgKyAxKTtcblxuICAgICAgICBzbGlkZXJHcm91cC5hcHBlbmQobGJsLCBtaW51c0J0biwgc2xpZGVyLCBwbHVzQnRuKTtcbiAgICAgICAgY29udHJvbERvY2suYXBwZW5kKHNsaWRlckdyb3VwKTtcblxuICAgICAgICBjb25zdCBnb0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBnb0J0bi5jbGFzc05hbWUgPSAnYnRuLWJyYXNzIHByaW1hcnknO1xuICAgICAgICBnb0J0bi50ZXh0Q29udGVudCA9XG4gICAgICAgICAgc3RhZ2Uua2luZCA9PT0gJ2R1YWxfZ2VhcicgPyAnTG9jayBCb3RoIEh1YnMnIDogJ0NhbGlicmF0ZSBIdWInO1xuICAgICAgICBnb0J0bi5vbmNsaWNrID0gKCkgPT4gc2NlbmUudmVyaWZ5Q2FsaWJyYXRpb24oKTtcbiAgICAgICAgY29udHJvbERvY2suYXBwZW5kKGdvQnRuKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUucGhhc2UgPT09ICdyb2xsJykge1xuICAgICAgICBjb25zdCByb2xsQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIHJvbGxCdG4uY2xhc3NOYW1lID0gJ2J0bi1icmFzcyBwcmltYXJ5JztcbiAgICAgICAgcm9sbEJ0bi50ZXh0Q29udGVudCA9ICdSb2xsIFdoZWVsIEFsb25nIFRyYWNrJztcbiAgICAgICAgcm9sbEJ0bi5vbmNsaWNrID0gKCkgPT4gc2NlbmUudHJpZ2dlckF1dG9Sb2xsKCk7XG4gICAgICAgIGNvbnRyb2xEb2NrLmFwcGVuZChyb2xsQnRuKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUucGhhc2UgPT09ICdzbGljZScpIHtcbiAgICAgICAgY29uc3Qgc2xpY2VCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgc2xpY2VCdG4uY2xhc3NOYW1lID0gJ2J0bi1icmFzcyBwcmltYXJ5JztcbiAgICAgICAgc2xpY2VCdG4udGV4dENvbnRlbnQgPVxuICAgICAgICAgIHN0YWdlLmtpbmQgPT09ICd3ZWRnZV9hcmVhJ1xuICAgICAgICAgICAgPyBgU2xpY2UgV2VkZ2VzICgke3N0YXRlLndlZGdlQ291bnR9IFx1MjE5MiAke3N0YXRlLndlZGdlQ291bnQgKiAyfSlgXG4gICAgICAgICAgICA6ICdDdXQgU2VtaWNpcmNsZSc7XG4gICAgICAgIHNsaWNlQnRuLm9uY2xpY2sgPSAoKSA9PlxuICAgICAgICAgIHN0YWdlLmtpbmQgPT09ICd3ZWRnZV9hcmVhJ1xuICAgICAgICAgICAgPyBzY2VuZS5hZHZhbmNlV2VkZ2VTbGljZSgpXG4gICAgICAgICAgICA6IHNjZW5lLnRyaWdnZXJTZW1pY2lyY2xlQ3V0KCk7XG4gICAgICAgIGNvbnRyb2xEb2NrLmFwcGVuZChzbGljZUJ0bik7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLnBoYXNlID09PSAndW5mb2xkJykge1xuICAgICAgICBjb25zdCB1bmZvbGRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgdW5mb2xkQnRuLmNsYXNzTmFtZSA9ICdidG4tYnJhc3MgcHJpbWFyeSc7XG4gICAgICAgIHVuZm9sZEJ0bi50ZXh0Q29udGVudCA9ICdVbmZvbGQgaW50byBcdTAzQzByIFx1MDBENyByIFJlY3RhbmdsZSc7XG4gICAgICAgIHVuZm9sZEJ0bi5vbmNsaWNrID0gKCkgPT4gc2NlbmUudHJpZ2dlclVuZm9sZCgpO1xuICAgICAgICBjb250cm9sRG9jay5hcHBlbmQodW5mb2xkQnRuKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUucGhhc2UgPT09ICdzbmFwJykge1xuICAgICAgICBjb25zdCBzbmFwQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIHNuYXBCdG4uY2xhc3NOYW1lID0gJ2J0bi1icmFzcyBwcmltYXJ5JztcbiAgICAgICAgc25hcEJ0bi50ZXh0Q29udGVudCA9ICdTbmFwIEFyY2ggVGlsZSc7XG4gICAgICAgIHNuYXBCdG4ub25jbGljayA9ICgpID0+IHNjZW5lLnRyaWdnZXJBcmNoU25hcCgpO1xuICAgICAgICBjb250cm9sRG9jay5hcHBlbmQoc25hcEJ0bik7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLnBoYXNlID09PSAnY3JhbmsnKSB7XG4gICAgICAgIGNvbnN0IGNyYW5rQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGNyYW5rQnRuLmNsYXNzTmFtZSA9ICdidG4tYnJhc3MgcHJpbWFyeSc7XG4gICAgICAgIGNyYW5rQnRuLnRleHRDb250ZW50ID0gJ1J1biBHZWFyIEJlbHQgKDI6MSknO1xuICAgICAgICBjcmFua0J0bi5vbmNsaWNrID0gKCkgPT4gc2NlbmUudHJpZ2dlckF1dG9DcmFuaygpO1xuICAgICAgICBjb250cm9sRG9jay5hcHBlbmQoY3JhbmtCdG4pO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5waGFzZSA9PT0gJ2Fuc3dlcicgfHwgc3RhdGUucGhhc2UgPT09ICdhbnN3ZXIyJykge1xuICAgICAgICBjb25zdCBxVGV4dCA9IHN0YXRlLnBoYXNlID09PSAnYW5zd2VyMicgPyBzdGFnZS5xdWVzdGlvbjIgOiBzdGFnZS5xdWVzdGlvbjE7XG4gICAgICAgIGNvbnN0IGNob2ljZXMgPSBzdGF0ZS5waGFzZSA9PT0gJ2Fuc3dlcjInID8gc3RhZ2UuY2hvaWNlczIgOiBzdGFnZS5jaG9pY2VzMTtcbiAgICAgICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICB3cmFwLmNsYXNzTmFtZSA9ICdjaG9pY2UtZ3JvdXAnO1xuXG4gICAgICAgIGlmIChxVGV4dCkge1xuICAgICAgICAgIGNvbnN0IHFsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICAgIHFsLmNsYXNzTmFtZSA9ICdjaG9pY2UtbGFiZWwnO1xuICAgICAgICAgIHFsLnRleHRDb250ZW50ID0gcVRleHQ7XG4gICAgICAgICAgd3JhcC5hcHBlbmQocWwpO1xuICAgICAgICB9XG5cbiAgICAgICAgKGNob2ljZXMgPz8gW10pLmZvckVhY2goKGNoLCBpZHgpID0+IHtcbiAgICAgICAgICBjb25zdCBiID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgICAgYi5jbGFzc05hbWUgPSAnYnRuLWJyYXNzIHByaW1hcnknO1xuICAgICAgICAgIGIudGV4dENvbnRlbnQgPSBjaC5sYWJlbDtcbiAgICAgICAgICBiLm9uY2xpY2sgPSAoKSA9PiBzY2VuZS5zdWJtaXRDaG9pY2UoaWR4KTtcbiAgICAgICAgICB3cmFwLmFwcGVuZChiKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnRyb2xEb2NrLmFwcGVuZCh3cmFwKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHN0YXRlLnBoYXNlID09PSAnY2FsaWJyYXRlJykge1xuICAgICAgLy8gVXBkYXRlIHNsaWRlciB2YWx1ZSAmIGxhYmVsIGNsZWFubHkgd2l0aG91dCByZWJ1aWxkaW5nIERPTVxuICAgICAgY29uc3QgbGJsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbGlwZXItdmFsLWxibCcpO1xuICAgICAgY29uc3Qgc2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbGlwZXItc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gICAgICBpZiAobGJsKSBsYmwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5tZWFzdXJlTW9kZX0gPSAke3N0YXRlLmlucHV0VmFsdWV9ICR7c3RhZ2UudW5pdH1gO1xuICAgICAgaWYgKHNsaWRlciAmJiBzbGlkZXIudmFsdWUgIT09IFN0cmluZyhzdGF0ZS5pbnB1dFZhbHVlKSkge1xuICAgICAgICBzbGlkZXIudmFsdWUgPSBTdHJpbmcoc3RhdGUuaW5wdXRWYWx1ZSk7XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IHN5bmNIdWQgPSAoc3RhdGU6IFdvcmtzaG9wUHVibGljU3RhdGUpOiB2b2lkID0+IHtcbiAgICBjb25zdCBzdGFnZSA9IFNUQUdFU1tzdGF0ZS5zdGFnZUluZGV4XSA/PyBTVEFHRVNbMF07XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBodWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgaHVkTGF5ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgaHVkU3RhZ2VQaWxsLnRleHRDb250ZW50ID0gYCR7c3RhZ2UuaWR9IC8gJHtTVEFHRVMubGVuZ3RofWA7XG4gICAgaHVkU3RhZ2VUaXRsZS50ZXh0Q29udGVudCA9IHN0YWdlLnNob3J0VGl0bGU7XG4gICAgc3RhdFIudGV4dENvbnRlbnQgPSBgciA9ICR7c3RhdGUuY3VycmVudFJ9ICR7c3RhZ2UudW5pdH1gO1xuICAgIHN0YXRELnRleHRDb250ZW50ID0gYGQgPSAke3N0YXRlLmN1cnJlbnREfSAke3N0YWdlLnVuaXR9YDtcbiAgICBodWRQcm9tcHQuaW5uZXJIVE1MID0gc3RhZ2UucHJvbXB0O1xuICAgIGhpbnRUZXh0LnRleHRDb250ZW50ID0gc3RhZ2UuaGludDtcblxuICAgIHVwZGF0ZURvY2soc3RhdGUpO1xuXG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHN0YXRlO1xuICAgIH1cbiAgfTtcblxuICBzY2VuZS5zZXRDYWxsYmFja3Moe1xuICAgIG9uUmVhZHk6ICgpID0+IHtcbiAgICAgIGJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgfSxcbiAgICBvblN0YXRlQ2hhbmdlOiBzeW5jSHVkLFxuICAgIG9uVG9hc3Q6IHNob3dUb2FzdCxcbiAgICBvblN0ZWFtQmx1cjogKGFjdGl2ZSkgPT4ge1xuICAgICAgc3RlYW1CbHVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhY3RpdmUpO1xuICAgIH0sXG4gICAgb25TdGFnZUNvbXBsZXRlOiAoc3RhZ2U6IFN0YWdlQ29uZmlnLCBpc0ZpbmFsOiBib29sZWFuKSA9PiB7XG4gICAgICBoaW50Qm94LmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIGNvbXBsZXRlSGVhZGluZy50ZXh0Q29udGVudCA9IGlzRmluYWxcbiAgICAgICAgPyAnTWFzdGVyIFBpLVdoZWVsIEludmVudG9yISdcbiAgICAgICAgOiBgQmx1ZXByaW50ICR7c3RhZ2UuaWR9IFZlcmlmaWVkIWA7XG4gICAgICBjb21wbGV0ZUJvZHkudGV4dENvbnRlbnQgPSBzdGFnZS5zdWNjZXNzTm90ZTtcbiAgICAgIGNvbXBsZXRlRm9ybXVsYS50ZXh0Q29udGVudCA9IHN0YWdlLnN1bW1hcnlGb3JtdWxhO1xuICAgICAgYnRuTmV4dFN0YWdlLnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdQbGF5IFdvcmtzaG9wIEFnYWluJyA6ICdOZXh0IEJsdWVwcmludCBcdTIxOTInO1xuICAgICAgY29tcGxldGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgICBjb25zdCBzdCA9IHNjZW5lLmdldFB1YmxpY1N0YXRlKCk7XG4gICAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlZFByb2dyZXNzPihTVE9SQUdFX0tFWSwge1xuICAgICAgICBjb21wbGV0ZWRTdGFnZXM6IE1hdGgubWF4KHNhdmVkLmNvbXBsZXRlZFN0YWdlcywgc3QuY29tcGxldGVkU3RhZ2VzKSxcbiAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heChzYXZlZC5iZXN0U2NvcmUsIHN0LnNjb3JlKSxcbiAgICAgIH0pO1xuICAgIH0sXG4gIH0pO1xuXG4gIC8vIFVJIEJ1dHRvbiBMaXN0ZW5lcnNcbiAgY29uc3QgaGFuZGxlU3RhcnQgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKGJ0blN0YXJ0LmRpc2FibGVkKSByZXR1cm47XG4gICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaGludEJveC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgc2NlbmUuc3RhcnRHYW1lKCk7XG4gIH07XG5cbiAgYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBoYW5kbGVTdGFydCk7XG4gIHRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgaWYgKGUudGFyZ2V0ID09PSB0aXRsZU92ZXJsYXkpIHtcbiAgICAgIGhhbmRsZVN0YXJ0KCk7XG4gICAgfVxuICB9KTtcblxuICBidG5OZXh0U3RhZ2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaGludEJveC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgc2NlbmUubmV4dFN0YWdlKCk7XG4gIH0pO1xuXG4gIGJ0bkhpbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBoaW50Qm94LmNsYXNzTGlzdC50b2dnbGUoJ29wZW4nKTtcbiAgfSk7XG5cbiAgYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRvZ2dsZU11dGUoKTtcbiAgICBzeW5jTXV0ZUxhYmVsKCk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoRW50ZXIvU3BhY2UgdG8gc3RhcnQgb3IgYWR2YW5jZSwgTGVmdC9SaWdodCB0byBudWRnZSBjYWxpcGVyKVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgY29uc3Qgc3QgPSBzY2VuZS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIGlmIChzdC5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBoYW5kbGVTdGFydCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoIWNvbXBsZXRlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgYnRuTmV4dFN0YWdlLmNsaWNrKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzdC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdC5waGFzZSA9PT0gJ2NhbGlicmF0ZScpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICBzY2VuZS5zZXRJbnB1dFZhbHVlKHN0LmlucHV0VmFsdWUgKyAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICBzY2VuZS5zZXRJbnB1dFZhbHVlKHN0LmlucHV0VmFsdWUgLSAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgc2NlbmUudmVyaWZ5Q2FsaWJyYXRpb24oKTtcbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIC8vIEJvb3QgUGhhc2VyIDQgR2FtZVxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTQxYzIxJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHNjZW5lLmdldFB1YmxpY1N0YXRlKCksXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdXb3Jrc2hvcFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnV29ya3Nob3BTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgICAgaGFuZGxlU3RhcnQoKTtcbiAgICB9LFxuICAgIGdvVG9TdGFnZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29tcGxldGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgaGludEJveC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICBpZiAoc2NlbmUuZ2V0UHVibGljU3RhdGUoKS5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICAgIH1cbiAgICAgIHNjZW5lLmxvYWRTdGFnZShpbmRleCwgdHJ1ZSk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFN0YWdlQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQSV9BUFBST1ggPSAzLjE0O1xuXG5leHBvcnQgY29uc3QgU1RBR0VTOiBTdGFnZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdDbG9ja3dvcmsgQmVsdCBDYWxpYnJhdG9yJyxcbiAgICBzaG9ydFRpdGxlOiAnQmVsdCBDYWxpYnJhdG9yJyxcbiAgICBraW5kOiAncm9sbF9kaWFtZXRlcicsXG4gICAgdW5pdDogJ2NtJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQ2FsaWJyYXRlIGEgYnJhc3Mgd2hlZWwgd2l0aCA8c3Ryb25nPkRpYW1ldGVyIGQgPSAxMCBjbTwvc3Ryb25nPiwgdGhlbiByb2xsIGl0IGFsb25nIHRoZSB0cmFjayB0byB1bnJvbGwgPHN0cm9uZz5DID0gXHUwM0MwZCA9IDMxLjQgY208L3N0cm9uZz4uJyxcbiAgICBoaW50OiAnRGlhbWV0ZXIgKGQpIGlzIHRoZSBmdWxsIHdpZHRoIGFjcm9zcyB0aGUgY2lyY2xlLiBJbiBEaWFtZXRlciAoZCkgbW9kZSBzZXQgMTAgY20gXHUyMDE0IG9yIGluIFJhZGl1cyAocikgbW9kZSBzZXQgaGFsZjogciA9IDUgY20uIFRoZW4gZHJhZyBvciBwcmVzcyBSb2xsIFdoZWVsIScsXG4gICAgc3VtbWFyeUZvcm11bGE6ICdDID0gXHUwM0MwIFx1MDBENyBkID0gMy4xNCBcdTAwRDcgMTAgPSAzMS40IGNtJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdPbmUgZnVsbCB0dXJuIG9mIGEgMTAgY20gd2hlZWwgdW5yb2xscyBleGFjdGx5IDMxLjQgY20gb2YgY2xvY2t3b3JrIGJlbHQhJyxcbiAgICB0YXJnZXRSOiA1LFxuICAgIHRhcmdldEQ6IDEwLFxuICAgIHRhcmdldEM6IDMxLjQsXG4gICAgZGVmYXVsdE1vZGU6ICdkJyxcbiAgICBzbGlkZXJNaW46IDIsXG4gICAgc2xpZGVyTWF4OiAxNCxcbiAgICBpbml0aWFsSW5wdXQ6IDcsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1JhZGl1cyBEcml2ZSBXaGVlbCcsXG4gICAgc2hvcnRUaXRsZTogJ1JhZGl1cyBEcml2ZScsXG4gICAga2luZDogJ3JvbGxfcmFkaXVzJyxcbiAgICB1bml0OiAnY20nLFxuICAgIHByb21wdDpcbiAgICAgICdBIGZvdW50YWluIGRyaXZlIGJlbHQgbmVlZHMgPHN0cm9uZz5DID0gMzcuNjggY208L3N0cm9uZz4uIFNldCB0aGUgaHViIHVzaW5nIDxzdHJvbmc+UmFkaXVzIChyKTwvc3Ryb25nPiBzbyA8c3Ryb25nPjJcdTAzQzByID0gMzcuNjggY208L3N0cm9uZz4sIHRoZW4gcm9sbCBpdCEnLFxuICAgIGhpbnQ6ICdTaW5jZSBDID0gXHUwM0MwZCA9IDM3LjY4LCB0aGUgZGlhbWV0ZXIgaXMgZCA9IDM3LjY4IFx1MDBGNyAzLjE0ID0gMTIgY20uIENhcmVmdWwhIFJhZGl1cyBpcyBIQUxGIHRoZSBkaWFtZXRlciwgc28gc2V0IHIgPSA2IGNtIScsXG4gICAgc3VtbWFyeUZvcm11bGE6ICdkID0gMTIgY20gXHUyMTkyIHIgPSA2IGNtICB8ICBDID0gMiBcdTAwRDcgMy4xNCBcdTAwRDcgNiA9IDM3LjY4IGNtJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdTcG90IG9uISBSZW1lbWJlcmluZyByID0gZCBcdTAwRjcgMiBrZXB0IHRoZSB3aGVlbCBodWIgZnJvbSBibG93aW5nIGEgc3RlYW0gcGlwZS4nLFxuICAgIHRhcmdldFI6IDYsXG4gICAgdGFyZ2V0RDogMTIsXG4gICAgdGFyZ2V0QzogMzcuNjgsXG4gICAgZGVmYXVsdE1vZGU6ICdyJyxcbiAgICBzbGlkZXJNaW46IDIsXG4gICAgc2xpZGVyTWF4OiAxNCxcbiAgICBpbml0aWFsSW5wdXQ6IDQsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ0ZvdW50YWluIFdlZGdlIFNsaWNlcicsXG4gICAgc2hvcnRUaXRsZTogJ1dlZGdlIFNsaWNlcicsXG4gICAga2luZDogJ3dlZGdlX2FyZWEnLFxuICAgIHVuaXQ6ICdtJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnU2xpY2UgdGhlIDxzdHJvbmc+ciA9IDQgbTwvc3Ryb25nPiBmb3VudGFpbiBiYXNpbiBpbnRvIDxzdHJvbmc+MTYgd2VkZ2VzPC9zdHJvbmc+LCB1bmZvbGQgdGhlbSBpbnRvIGEgPHN0cm9uZz5cdTAzQzByIFx1MDBENyByPC9zdHJvbmc+IHJlY3RhbmdsZSwgYW5kIGZpbmQgPHN0cm9uZz5BcmVhIEEgPSBcdTAzQzByXHUwMEIyPC9zdHJvbmc+LicsXG4gICAgaGludDogJ1doZW4geW91IHVuZm9sZCB0aGUgd2VkZ2VzLCB0aGUgcmVjdGFuZ2xlIGhhcyBiYXNlIFx1MjI0OCBcdTAzQzByICgzLjE0IFx1MDBENyA0ID0gMTIuNTYgbSkgYW5kIGhlaWdodCA9IHIgKDQgbSkuIE11bHRpcGx5IGJhc2UgXHUwMEQ3IGhlaWdodCA9IDMuMTQgXHUwMEQ3IDQgXHUwMEQ3IDQgPSA1MC4yNCBtXHUwMEIyIScsXG4gICAgc3VtbWFyeUZvcm11bGE6ICdBID0gKFx1MDNDMHIpIFx1MDBENyByID0gXHUwM0Mwclx1MDBCMiA9IDMuMTQgXHUwMEQ3IDRcdTAwQjIgPSA1MC4yNCBtXHUwMEIyJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdWaXN1YWwgcHJvb2YgY29tcGxldGUhIFJlYXJyYW5naW5nIGNpcmN1bGFyIHNlY3RvcnMgaW50byBhIFx1MDNDMHItYnktciByZWN0YW5nbGUgcHJvdmVzIEEgPSBcdTAzQzByXHUwMEIyLicsXG4gICAgdGFyZ2V0UjogNCxcbiAgICB0YXJnZXREOiA4LFxuICAgIHRhcmdldEE6IDUwLjI0LFxuICAgIGRlZmF1bHRNb2RlOiAncicsXG4gICAgc2xpZGVyTWluOiAyLFxuICAgIHNsaWRlck1heDogMTAsXG4gICAgaW5pdGlhbElucHV0OiA0LFxuICAgIHF1ZXN0aW9uMTogJ1NlbGVjdCB0aGUgZm91bnRhaW4gQXJlYSAoQSA9IFx1MDNDMHJcdTAwQjIpOicsXG4gICAgY2hvaWNlczE6IFtcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICcyNS4xMiBtXHUwMEIyJyxcbiAgICAgICAgdmFsdWU6IDI1LjEyLFxuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZXJyb3JNc2c6ICcyNS4xMiBtIGlzIHRoZSBjaXJjdW1mZXJlbmNlICgyXHUwM0MwciksIG5vdCBhcmVhISBTcXVhcmUgdGhlIHJhZGl1czogclx1MDBCMiA9IDQgXHUwMEQ3IDQgPSAxNi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICc1MC4yNCBtXHUwMEIyJyxcbiAgICAgICAgdmFsdWU6IDUwLjI0LFxuICAgICAgICBjb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICcyMDAuOTYgbVx1MDBCMicsXG4gICAgICAgIHZhbHVlOiAyMDAuOTYsXG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBlcnJvck1zZzogJ1dhdGNoIG91dCEgMjAwLjk2IHVzZXMgRGlhbWV0ZXIgc3F1YXJlZCAoXHUwM0MwZFx1MDBCMikgaW5zdGVhZCBvZiBSYWRpdXMgc3F1YXJlZCAoXHUwM0Mwclx1MDBCMikuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnMTIuNTYgbVx1MDBCMicsXG4gICAgICAgIHZhbHVlOiAxMi41NixcbiAgICAgICAgY29ycmVjdDogZmFsc2UsXG4gICAgICAgIGVycm9yTXNnOiAnMTIuNTYgbSBpcyBvbmx5IFx1MDNDMHIgKHRoZSBiYXNlIG9mIHRoZSB1bmZvbGRlZCByZWN0YW5nbGUpLiBNdWx0aXBseSBieSBoZWlnaHQgciA9IDQhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIHRpdGxlOiAnU2VtaWNpcmNsZSBGbG93ZXJiZWQnLFxuICAgIHNob3J0VGl0bGU6ICdTZW1pY2lyY2xlIEJlZCcsXG4gICAga2luZDogJ3NlbWljaXJjbGUnLFxuICAgIHVuaXQ6ICdtJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQ2FsaWJyYXRlIGEgY2lyY2xlIHdpdGggPHN0cm9uZz5EaWFtZXRlciBkID0gMTAgbTwvc3Ryb25nPiwgY3V0IGl0IGluIGhhbGYgaW50byBhIDxzdHJvbmc+c2VtaWNpcmNsZTwvc3Ryb25nPiwgdGhlbiBmaW5kIGl0cyA8c3Ryb25nPlBlcmltZXRlcjwvc3Ryb25nPiBhbmQgPHN0cm9uZz5BcmVhPC9zdHJvbmc+LicsXG4gICAgaGludDogJ0hhbGYgb2YgYSBjaXJjbGUgaGFzIHIgPSA1IG0uIFNlbWljaXJjbGUgUGVyaW1ldGVyID0gY3VydmVkIGFyYyAoXHUwMEJEXHUwM0MwZCA9IDE1LjcgbSkgKyBzdHJhaWdodCBkaWFtZXRlciAoMTAgbSkgPSAyNS43IG0uIFNlbWljaXJjbGUgQXJlYSA9IFx1MDBCRCBcdTAwRDcgMy4xNCBcdTAwRDcgNVx1MDBCMiA9IDM5LjI1IG1cdTAwQjIuJyxcbiAgICBzdW1tYXJ5Rm9ybXVsYTogJ1AgPSBcdTAwQkRcdTAzQzBkICsgZCA9IDE1LjcgKyAxMCA9IDI1LjcgbSAgfCAgQSA9IFx1MDBCRFx1MDNDMHJcdTAwQjIgPSAzOS4yNSBtXHUwMEIyJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdCcmlsbGlhbnQhIFlvdSBpbmNsdWRlZCB0aGUgc3RyYWlnaHQgZGlhbWV0ZXIgZWRnZSBpbiB0aGUgcGVyaW1ldGVyIGFuZCBoYWx2ZWQgXHUwM0Mwclx1MDBCMiBmb3IgdGhlIGFyZWEuJyxcbiAgICB0YXJnZXRSOiA1LFxuICAgIHRhcmdldEQ6IDEwLFxuICAgIHRhcmdldFBlcmltZXRlcjogMjUuNyxcbiAgICB0YXJnZXRBOiAzOS4yNSxcbiAgICBkZWZhdWx0TW9kZTogJ2QnLFxuICAgIHNsaWRlck1pbjogMixcbiAgICBzbGlkZXJNYXg6IDE0LFxuICAgIGluaXRpYWxJbnB1dDogOCxcbiAgICBxdWVzdGlvbjE6ICdQZXJpbWV0ZXIgb2YgdGhlIHNlbWljaXJjbGUgKGN1cnZlZCBhcmMgKyBzdHJhaWdodCBlZGdlKTonLFxuICAgIGNob2ljZXMxOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnMTUuNyBtJyxcbiAgICAgICAgdmFsdWU6IDE1LjcsXG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBlcnJvck1zZzogJzE1LjcgbSBpcyBvbmx5IHRoZSBjdXJ2ZWQgYXJjISBBZGQgdGhlIHN0cmFpZ2h0IDEwIG0gZGlhbWV0ZXIgZWRnZSB0byBjbG9zZSB0aGUgZmxvd2VyYmVkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJzI1LjcgbScsXG4gICAgICAgIHZhbHVlOiAyNS43LFxuICAgICAgICBjb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICczMS40IG0nLFxuICAgICAgICB2YWx1ZTogMzEuNCxcbiAgICAgICAgY29ycmVjdDogZmFsc2UsXG4gICAgICAgIGVycm9yTXNnOiAnMzEuNCBtIGlzIHRoZSBmdWxsIGNpcmNsZSBjaXJjdW1mZXJlbmNlLiBUYWtlIGhhbGYgKDE1LjcgbSkgYW5kIGFkZCB0aGUgMTAgbSBkaWFtZXRlci4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHF1ZXN0aW9uMjogJ0FyZWEgb2YgdGhlIHNlbWljaXJjbGUgZmxvd2VyYmVkIChcdTAwQkRcdTAzQzByXHUwMEIyKTonLFxuICAgIGNob2ljZXMyOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnMzkuMjUgbVx1MDBCMicsXG4gICAgICAgIHZhbHVlOiAzOS4yNSxcbiAgICAgICAgY29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnNzguNSBtXHUwMEIyJyxcbiAgICAgICAgdmFsdWU6IDc4LjUsXG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBlcnJvck1zZzogJzc4LjUgbVx1MDBCMiBpcyB0aGUgRlVMTCBjaXJjbGUgYXJlYSAoXHUwM0MwIFx1MDBENyA1XHUwMEIyKS4gUmVtZW1iZXIgdG8gZGl2aWRlIGJ5IDIgZm9yIGEgc2VtaWNpcmNsZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICcxNTcuMCBtXHUwMEIyJyxcbiAgICAgICAgdmFsdWU6IDE1Ny4wLFxuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZXJyb3JNc2c6ICdDYXJlZnVsIFx1MjAxNCB5b3Ugc3F1YXJlZCB0aGUgZGlhbWV0ZXIgKDEwKSBpbnN0ZWFkIG9mIHRoZSByYWRpdXMgKDUpIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICB0aXRsZTogJ0FyY2hlZCBDb3VydHlhcmQgVGlsZScsXG4gICAgc2hvcnRUaXRsZTogJ0NvbXBvc2l0ZSBUaWxlJyxcbiAgICBraW5kOiAnY29tcG9zaXRlJyxcbiAgICB1bml0OiAnbScsXG4gICAgcHJvbXB0OlxuICAgICAgJ0ZpdCBhIDxzdHJvbmc+c2VtaWNpcmNsZSBhcmNoPC9zdHJvbmc+IG9udG8gYW4gPHN0cm9uZz44IG0gXHUwMEQ3IDYgbTwvc3Ryb25nPiBzdG9uZSBwYXRpbyAoYXJjaCB3aWR0aCBkID0gNiBtKSwgc25hcCBpdCBpbiBwbGFjZSwgYW5kIGNhbGN1bGF0ZSB0b3RhbCA8c3Ryb25nPkNvbXBvc2l0ZSBBcmVhPC9zdHJvbmc+LicsXG4gICAgaGludDogJ1RoZSBhcmNoIHNwYW5zIHRoZSA2IG0gc2lkZSwgc28gZCA9IDYgbSBhbmQgciA9IDMgbS4gUmVjdGFuZ2xlIEFyZWEgPSA4IFx1MDBENyA2ID0gNDggbVx1MDBCMi4gU2VtaWNpcmNsZSBBcmVhID0gXHUwMEJEIFx1MDBENyAzLjE0IFx1MDBENyAzXHUwMEIyID0gMTQuMTMgbVx1MDBCMi4gQWRkIHRoZW06IDQ4ICsgMTQuMTMgPSA2Mi4xMyBtXHUwMEIyIScsXG4gICAgc3VtbWFyeUZvcm11bGE6ICdBID0gKDggXHUwMEQ3IDYpICsgXHUwMEJEKDMuMTQgXHUwMEQ3IDNcdTAwQjIpID0gNDggKyAxNC4xMyA9IDYyLjEzIG1cdTAwQjInLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ0N1c3RvbSBjb3VydHlhcmQgdGlsZSBzdGFtcGVkISBCcmVha2luZyBjb21wb3NpdGUgc2hhcGVzIGludG8gYSByZWN0YW5nbGUgKyBzZW1pY2lyY2xlIG1ha2VzIGFyZWEgZWFzeS4nLFxuICAgIHRhcmdldFI6IDMsXG4gICAgdGFyZ2V0RDogNixcbiAgICByZWN0VzogOCxcbiAgICByZWN0SDogNixcbiAgICB0YXJnZXRBOiA2Mi4xMyxcbiAgICBkZWZhdWx0TW9kZTogJ3InLFxuICAgIHNsaWRlck1pbjogMixcbiAgICBzbGlkZXJNYXg6IDEwLFxuICAgIGluaXRpYWxJbnB1dDogNSxcbiAgICBxdWVzdGlvbjE6ICdUb3RhbCBDb21wb3NpdGUgQXJlYSAoUmVjdGFuZ2xlICsgU2VtaWNpcmNsZSk6JyxcbiAgICBjaG9pY2VzMTogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJzQ4LjAwIG1cdTAwQjInLFxuICAgICAgICB2YWx1ZTogNDgsXG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBlcnJvck1zZzogJzQ4IG1cdTAwQjIgaXMganVzdCB0aGUgcmVjdGFuZ2xlISBBZGQgdGhlIHNlbWljaXJjbGUgYXJjaCBhcmVhIChcdTAwQkQgXHUwMEQ3IDMuMTQgXHUwMEQ3IDNcdTAwQjIgPSAxNC4xMyBtXHUwMEIyKS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICc2Mi4xMyBtXHUwMEIyJyxcbiAgICAgICAgdmFsdWU6IDYyLjEzLFxuICAgICAgICBjb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICc3Ni4yNiBtXHUwMEIyJyxcbiAgICAgICAgdmFsdWU6IDc2LjI2LFxuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZXJyb3JNc2c6ICc3Ni4yNiBtXHUwMEIyIGFkZHMgYSBGVUxMIGNpcmNsZSAoMjguMjYgbVx1MDBCMikuIFRoZSBhcmNoIGlzIG9ubHkgYSBzZW1pY2lyY2xlIChoYWxmIG9mIDI4LjI2ID0gMTQuMTMgbVx1MDBCMikhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnMTA0LjUyIG1cdTAwQjInLFxuICAgICAgICB2YWx1ZTogMTA0LjUyLFxuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZXJyb3JNc2c6ICdXYXRjaCBvdXQhIFRoYXQgdXNlZCBkID0gNiBhcyB0aGUgcmFkaXVzIGluc3RlYWQgb2YgciA9IDMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHRpdGxlOiAnRHVhbC1XaGVlbCBHZWFyIENvbWJvJyxcbiAgICBzaG9ydFRpdGxlOiAnRHVhbC1XaGVlbCBDb21ibycsXG4gICAga2luZDogJ2R1YWxfZ2VhcicsXG4gICAgdW5pdDogJ2NtJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQ2FsaWJyYXRlIDxzdHJvbmc+QnJhc3MgV2hlZWwgQSAoclx1MjA4MSA9IDQgY20pPC9zdHJvbmc+IGFuZCA8c3Ryb25nPkNvcHBlciBXaGVlbCBCPC9zdHJvbmc+IHNvIEIgdHVybnMgPHN0cm9uZz4xXHUwMEQ3PC9zdHJvbmc+IGZvciBldmVyeSA8c3Ryb25nPjJcdTAwRDc8L3N0cm9uZz4gdHVybnMgb2YgQSAoQ1x1MjA4MiA9IDUwLjI0IGNtKSwgdGhlbiBydW4gdGhlIGJlbHQhJyxcbiAgICBoaW50OiAnV2hlZWwgQSBoYXMgclx1MjA4MSA9IDQgY20gKGRcdTIwODEgPSA4IGNtLCBDXHUyMDgxID0gMjUuMTIgY20pLiBGb3IgV2hlZWwgQiB0byBoYXZlIDJcdTAwRDcgdGhlIGNpcmN1bWZlcmVuY2UgKDUwLjI0IGNtKSwgaXQgbmVlZHMgMlx1MDBENyB0aGUgZGlhbWV0ZXI6IGRcdTIwODIgPSAxNiBjbSAoclx1MjA4MiA9IDggY20pIScsXG4gICAgc3VtbWFyeUZvcm11bGE6ICdXaGVlbCBBOiByXHUyMDgxID0gNCBjbSAoQ1x1MjA4MSA9IDI1LjEyIGNtKSAgXHUyMUM0ICBXaGVlbCBCOiByXHUyMDgyID0gOCBjbSAoQ1x1MjA4MiA9IDUwLjI0IGNtKScsXG4gICAgc3VjY2Vzc05vdGU6XG4gICAgICAnR3JhbmQgRm91bnRhaW4gcG93ZXJlZCEgRG91YmxpbmcgdGhlIHJhZGl1cyBkb3VibGVzIGNpcmN1bWZlcmVuY2UgKDI6MSB0dXJucykgYW5kIHF1YWRydXBsZXMgYXJlYSEnLFxuICAgIHRhcmdldFI6IDQsXG4gICAgdGFyZ2V0RDogOCxcbiAgICB0YXJnZXRDOiAyNS4xMixcbiAgICB0YXJnZXRSMjogOCxcbiAgICB0YXJnZXREMjogMTYsXG4gICAgZGVmYXVsdE1vZGU6ICdyJyxcbiAgICBzbGlkZXJNaW46IDIsXG4gICAgc2xpZGVyTWF4OiAxOCxcbiAgICBpbml0aWFsSW5wdXQ6IDYsXG4gIH0sXG5dO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgYmdtVm9sdW1lOiAwLjM0LFxuICBzZnhWb2x1bWU6IDAuNzIsXG4gIG11dGVTdG9yYWdlS2V5OiAncGktd2hlZWwtd29ya3Nob3A6bXV0ZWQnLFxufSk7XG5cbmxldCBiZ21Mb2FkZWQgPSBmYWxzZTtcbmxldCBiZ21TdGFydGVkID0gZmFsc2U7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBpbml0QXVkaW9Bc3NldHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChiZ21Mb2FkZWQpIHJldHVybjtcbiAgYmdtTG9hZGVkID0gdHJ1ZTtcbiAgYXdhaXQgYXVkaW8ubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby93b3Jrc2hvcF9iZ20ubXAzJyB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICBhdWRpby51bmxvY2soKTtcbiAgaWYgKCFiZ21TdGFydGVkKSB7XG4gICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gIHJldHVybiBtdXRlZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gIHJldHVybiBhdWRpby5pc011dGVkKCk7XG59XG5cbmZ1bmN0aW9uIGdldFN5bnRoQnVzKCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IG91dDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICBpZiAoYXVkaW8uaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgY29uc3QgY3R4ID0gYXVkaW8uY29udGV4dDtcbiAgY29uc3Qgb3V0ID0gYXVkaW8uc2Z4R2FpbjtcbiAgaWYgKCFjdHggfHwgIW91dCkgcmV0dXJuIG51bGw7XG4gIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgdm9pZCBjdHgucmVzdW1lKCk7XG4gIH1cbiAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbn1cblxuLyoqIENyaXNwIGJyYXNzIGNhbGlwZXIgcmF0Y2hldCBjbGljayAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBsYXlSYXRjaGV0KHBpdGNoU2hpZnQgPSAwKTogdm9pZCB7XG4gIGNvbnN0IGJ1cyA9IGdldFN5bnRoQnVzKCk7XG4gIGlmICghYnVzKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNjgwICsgcGl0Y2hTaGlmdCAqIDQ1LCBub3cpO1xuICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjQwLCBub3cgKyAwLjA0NSk7XG5cbiAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjIsIG5vdyk7XG4gIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1KTtcblxuICBvc2MuY29ubmVjdChnYWluKTtcbiAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gIG9zYy5zdGFydChub3cpO1xuICBvc2Muc3RvcChub3cgKyAwLjA1NSk7XG59XG5cbi8qKiBTdWJ0bGUgcm9sbGluZyBicmFzcyB3aGVlbCB0aWNrIHN5bmNlZCB0byBkaXN0YW5jZSAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBsYXlSb2xsVGljaygpOiB2b2lkIHtcbiAgY29uc3QgYnVzID0gZ2V0U3ludGhCdXMoKTtcbiAgaWYgKCFidXMpIHJldHVybjtcbiAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gIG9zYy50eXBlID0gJ3NpbmUnO1xuICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDMxMCArIE1hdGgucmFuZG9tKCkgKiA0MCwgbm93KTtcbiAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE0MCwgbm93ICsgMC4wMyk7XG5cbiAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTEsIG5vdyk7XG4gIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAzNSk7XG5cbiAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gIGdhaW4uY29ubmVjdChvdXQpO1xuICBvc2Muc3RhcnQobm93KTtcbiAgb3NjLnN0b3Aobm93ICsgMC4wNCk7XG59XG5cbi8qKiBDcmlzcCBjaGFsay9tZXRhbCBzbGljZSBzb3VuZCBmb3IgY3V0dGluZyB3ZWRnZXMgb3Igc2VtaWNpcmNsZXMgKi9cbmV4cG9ydCBmdW5jdGlvbiBwbGF5U2xpY2UoKTogdm9pZCB7XG4gIGNvbnN0IGJ1cyA9IGdldFN5bnRoQnVzKCk7XG4gIGlmICghYnVzKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTIwLCBub3cpO1xuICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzQwLCBub3cgKyAwLjEyKTtcblxuICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDAwLCBub3cpO1xuXG4gIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE4LCBub3cpO1xuICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xMyk7XG5cbiAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gIGdhaW4uY29ubmVjdChvdXQpO1xuICBvc2Muc3RhcnQobm93KTtcbiAgb3NjLnN0b3Aobm93ICsgMC4xNCk7XG59XG5cbi8qKiBIZWF2eSBtZXRhbCB0aHVkICsgcmVzb25hbnQgY2xhbmcgd2hlbiBjb25mdXNpbmcgcmFkaXVzICYgZGlhbWV0ZXIgKi9cbmV4cG9ydCBmdW5jdGlvbiBwbGF5TWV0YWxUaHVkKCk6IHZvaWQge1xuICBjb25zdCBidXMgPSBnZXRTeW50aEJ1cygpO1xuICBpZiAoIWJ1cykgcmV0dXJuO1xuICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAvLyBMb3cgaGVhdnkgdGh1bXBcbiAgY29uc3Qgc3ViID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgY29uc3Qgc3ViR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gIHN1Yi50eXBlID0gJ3NpbmUnO1xuICBzdWIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDEzNSwgbm93KTtcbiAgc3ViLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDM4LCBub3cgKyAwLjI4KTtcbiAgc3ViR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuNTUsIG5vdyk7XG4gIHN1YkdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjMyKTtcbiAgc3ViLmNvbm5lY3Qoc3ViR2Fpbik7XG4gIHN1YkdhaW4uY29ubmVjdChvdXQpO1xuICBzdWIuc3RhcnQobm93KTtcbiAgc3ViLnN0b3Aobm93ICsgMC4zNCk7XG5cbiAgLy8gTWV0YWxsaWMgY2xhbmsgb3ZlcnRvbmVcbiAgY29uc3QgY2xhbmcgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICBjb25zdCBjbGFuZ0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICBjbGFuZy50eXBlID0gJ3NxdWFyZSc7XG4gIGNsYW5nLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gIGNsYW5nLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExOCwgbm93ICsgMC4xOCk7XG4gIGNvbnN0IGZpbHQgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gIGZpbHQudHlwZSA9ICdiYW5kcGFzcyc7XG4gIGZpbHQuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQyMCwgbm93KTtcbiAgZmlsdC5RLnNldFZhbHVlQXRUaW1lKDMsIG5vdyk7XG4gIGNsYW5nR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjQsIG5vdyk7XG4gIGNsYW5nR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjIpO1xuICBjbGFuZy5jb25uZWN0KGZpbHQpO1xuICBmaWx0LmNvbm5lY3QoY2xhbmdHYWluKTtcbiAgY2xhbmdHYWluLmNvbm5lY3Qob3V0KTtcbiAgY2xhbmcuc3RhcnQobm93KTtcbiAgY2xhbmcuc3RvcChub3cgKyAwLjI0KTtcbn1cblxuLyoqIFN0ZWFtIHBpcGUgbGVhayBoaXNzIHVzaW5nIGZpbHRlcmVkIG5vaXNlICovXG5leHBvcnQgZnVuY3Rpb24gcGxheVN0ZWFtSGlzcygpOiB2b2lkIHtcbiAgY29uc3QgYnVzID0gZ2V0U3ludGhCdXMoKTtcbiAgaWYgKCFidXMpIHJldHVybjtcbiAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gIGNvbnN0IGR1cmF0aW9uID0gMC44NTtcbiAgY29uc3QgbGVuZ3RoID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIGR1cmF0aW9uKTtcbiAgY29uc3QgYnVmID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBsZW5ndGgsIGN0eC5zYW1wbGVSYXRlKTtcbiAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqICgxIC0gaSAvIGxlbmd0aCk7XG4gIH1cblxuICBjb25zdCBzcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gIHNyYy5idWZmZXIgPSBidWY7XG5cbiAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjYwMCwgbm93KTtcbiAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk1MCwgbm93ICsgZHVyYXRpb24pO1xuICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjQsIG5vdyk7XG5cbiAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAxLCBub3cpO1xuICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4zMiwgbm93ICsgMC4wNik7XG4gIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBkdXJhdGlvbik7XG5cbiAgc3JjLmNvbm5lY3QoZmlsdGVyKTtcbiAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gIGdhaW4uY29ubmVjdChvdXQpO1xuICBzcmMuc3RhcnQobm93KTtcbn1cblxuLyoqIENyaXNwIHdheC9icmFzcyBzdGFtcCB0aHVtcCAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBsYXlTdGFtcCgpOiB2b2lkIHtcbiAgY29uc3QgYnVzID0gZ2V0U3ludGhCdXMoKTtcbiAgaWYgKCFidXMpIHJldHVybjtcbiAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxOTAsIG5vdyk7XG4gIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg2NSwgbm93ICsgMC4xMSk7XG4gIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjM1LCBub3cpO1xuICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xMyk7XG4gIG9zYy5jb25uZWN0KGdhaW4pO1xuICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgb3NjLnN0YXJ0KG5vdyk7XG4gIG9zYy5zdG9wKG5vdyArIDAuMTQpO1xufVxuXG4vKiogQ2VsZWJyYXRvcnkgd2F0ZXIgZm91bnRhaW4gc3BsYXNoICsgY2hlZXJmdWwgc3RlYW1wdW5rIGNoaW1lIGFycGVnZ2lvICovXG5leHBvcnQgZnVuY3Rpb24gcGxheVdhdGVyRm91bnRhaW5DaGltZXMoKTogdm9pZCB7XG4gIGNvbnN0IGJ1cyA9IGdldFN5bnRoQnVzKCk7XG4gIGlmICghYnVzKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gIC8vIENoZWVyZnVsIG1ham9yIDl0aCBjZWxlc3RhL2NoaW1lIGFycGVnZ2lvXG4gIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNSwgMTE3NC42Nl07XG4gIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgIGNvbnN0IHQgPSBub3cgKyBpZHggKiAwLjA3NTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgdCArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuNDUpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydCh0KTtcbiAgICBvc2Muc3RvcCh0ICsgMC40OCk7XG4gIH0pO1xuXG4gIC8vIFNwYXJrbGluZyB3YXRlciBmb3VudGFpbiBzcHJheSBub2lzZSBidXJzdFxuICBjb25zdCBkdXIgPSAwLjY1O1xuICBjb25zdCBsZW4gPSBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogZHVyKTtcbiAgY29uc3QgYnVmID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBsZW4sIGN0eC5zYW1wbGVSYXRlKTtcbiAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZW47IGkrKykge1xuICAgIGNvbnN0IGVudiA9IE1hdGguc2luKChpIC8gbGVuKSAqIE1hdGguUEkpO1xuICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGVudiAqIDAuNjtcbiAgfVxuICBjb25zdCBzcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gIHNyYy5idWZmZXIgPSBidWY7XG5cbiAgY29uc3QgZmlsdCA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgZmlsdC50eXBlID0gJ2hpZ2hwYXNzJztcbiAgZmlsdC5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTgwMCwgbm93KTtcblxuICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyk7XG4gIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBkdXIpO1xuXG4gIHNyYy5jb25uZWN0KGZpbHQpO1xuICBmaWx0LmNvbm5lY3QoZyk7XG4gIGcuY29ubmVjdChvdXQpO1xuICBzcmMuc3RhcnQobm93KTtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBQSV9BUFBST1gsIFNUQUdFUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7XG4gIHBsYXlNZXRhbFRodWQsXG4gIHBsYXlSYXRjaGV0LFxuICBwbGF5Um9sbFRpY2ssXG4gIHBsYXlTbGljZSxcbiAgcGxheVN0YW1wLFxuICBwbGF5U3RlYW1IaXNzLFxuICBwbGF5V2F0ZXJGb3VudGFpbkNoaW1lcyxcbn0gZnJvbSAnLi9zZngnO1xuaW1wb3J0IHR5cGUge1xuICBJbnZlbnRvck1vb2QsXG4gIE1lYXN1cmVNb2RlLFxuICBTdGFnZUNvbmZpZyxcbiAgU3RhZ2VQaGFzZSxcbiAgV29ya3Nob3BQdWJsaWNTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBncmF2aXR5OiBudW1iZXI7XG4gIGtpbmQ6ICdzdGVhbScgfCAnd2F0ZXInIHwgJ3NwYXJrbGUnO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbiAgb25TdGF0ZUNoYW5nZTogKHN0YXRlOiBXb3Jrc2hvcFB1YmxpY1N0YXRlKSA9PiB2b2lkO1xuICBvblRvYXN0OiAobXNnOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICdlcnJvcicgfCAnc3VjY2VzcycpID0+IHZvaWQ7XG4gIG9uU3RlYW1CbHVyOiAoYWN0aXZlOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblN0YWdlQ29tcGxldGU6IChzdGFnZTogU3RhZ2VDb25maWcsIGlzRmluYWw6IGJvb2xlYW4pID0+IHZvaWQ7XG59XG5cbmNvbnN0IFdIRUVMX09QQVFVRV9ESUFNRVRFUiA9IDMyMDtcblxuZXhwb3J0IGNsYXNzIFdvcmtzaG9wU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIEJhY2tncm91bmQgJiBTcHJpdGVzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBpbnZlbnRvclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIHByaXZhdGUgd2hlZWxTcHJpdGUxITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHdoZWVsU3ByaXRlMiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICAvLyBEeW5hbWljIEdyYXBoaWNzICYgQ2FudmFzIExhYmVsc1xuICBwcml2YXRlIGdlb0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdGFtcENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgbGFiZWxQb29sOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlTGFiZWxDb3VudCA9IDA7XG5cbiAgLy8gTGF5b3V0IE1ldHJpY3NcbiAgcHJpdmF0ZSB2aWV3VyA9IDEyODA7XG4gIHByaXZhdGUgdmlld0ggPSA3MjA7XG4gIHByaXZhdGUgYm9hcmRYID0gMjIwO1xuICBwcml2YXRlIGJvYXJkWSA9IDEwMDtcbiAgcHJpdmF0ZSBib2FyZFcgPSA4NjA7XG4gIHByaXZhdGUgYm9hcmRIID0gNDYwO1xuXG4gIC8vIEdhbWUgJiBTdGFnZSBTdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDU7XG4gIHByaXZhdGUgc3RhZ2VJbmRleCA9IDA7XG4gIHByaXZhdGUgY29tcGxldGVkU3RhZ2VzID0gMDtcbiAgcHJpdmF0ZSBtaXN0YWtlcyA9IDA7XG5cbiAgcHJpdmF0ZSBwaGFzZTogU3RhZ2VQaGFzZSA9ICdjYWxpYnJhdGUnO1xuICBwcml2YXRlIG1lYXN1cmVNb2RlOiBNZWFzdXJlTW9kZSA9ICdkJztcbiAgcHJpdmF0ZSBpbnB1dFZhbHVlID0gNztcblxuICAvLyBEdWFsLXdoZWVsIHN0YXRlIChTdGFnZSA2KVxuICBwcml2YXRlIGFjdGl2ZVdoZWVsOiAxIHwgMiA9IDE7XG4gIHByaXZhdGUgd2hlZWwxUiA9IDY7XG4gIHByaXZhdGUgd2hlZWwyUiA9IDU7XG5cbiAgLy8gQW5pbWF0aW9uIC8gSW50ZXJhY3RpdmUgUHJvZ3Jlc3NcbiAgcHJpdmF0ZSByb2xsUHJvZ3Jlc3MgPSAwOyAvLyAwLi4xXG4gIHByaXZhdGUgYXV0b1JvbGxpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0Um9sbFRpY2tTdGVwID0gMDtcbiAgcHJpdmF0ZSB3ZWRnZUNvdW50ID0gNDtcbiAgcHJpdmF0ZSB1bmZvbGRUYXJnZXQgPSAwO1xuICBwcml2YXRlIHVuZm9sZFQgPSAwO1xuICBwcml2YXRlIHNlbWlDdXRUID0gMDtcbiAgcHJpdmF0ZSBzZW1pQ3V0VGFyZ2V0ID0gMDtcbiAgcHJpdmF0ZSBhcmNoU25hcFQgPSAwO1xuICBwcml2YXRlIGFyY2hTbmFwVGFyZ2V0ID0gMDtcbiAgcHJpdmF0ZSBjcmFua1Byb2dyZXNzID0gMDsgLy8gMC4uMSAoMiB0dXJucyBvZiBBLCAxIHR1cm4gb2YgQilcbiAgcHJpdmF0ZSBhdXRvQ3JhbmtpbmcgPSBmYWxzZTtcblxuICAvLyBFcnJvciB2aXN1YWwgc3RhdGVcbiAgcHJpdmF0ZSBlcnJvckZsYXNoVGltZXIgPSAwO1xuICBwcml2YXRlIHN0ZWFtQmx1clRpbWVyID0gMDtcbiAgcHJpdmF0ZSBtb29kOiBJbnZlbnRvck1vb2QgPSAnaWRsZSc7XG4gIHByaXZhdGUgbW9vZFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG5cbiAgLy8gRHJhZ2dpbmdcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nQ2FudmFzID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0UHJvZ3Jlc3MgPSAwO1xuXG4gIC8vIFBhcnRpY2xlc1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIFJlc2l6ZSBsaXN0ZW5lciBjbGVhbnVwXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dvcmtzaG9wU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldENhbGxiYWNrcyhjYjogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNiO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3b3Jrc2hvcF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvd29ya3Nob3BfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc193aGVlbCcsICdhc3NldHMvc3ByaXRlcy9icmFzc193aGVlbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvcHBlcl9nZWFyJywgJ2Fzc2V0cy9zcHJpdGVzL2NvcHBlcl9nZWFyLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnaW52ZW50b3InLCAnYXNzZXRzL3Nwcml0ZXMvaW52ZW50b3Jfc2hlZXQucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBzdGF0ZSBzYWZlbHlcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMubGFiZWxQb29sID0gW107XG4gICAgdGhpcy5hY3RpdmVMYWJlbENvdW50ID0gMDtcbiAgICB0aGlzLmVycm9yRmxhc2hUaW1lciA9IDA7XG4gICAgdGhpcy5zdGVhbUJsdXJUaW1lciA9IDA7XG4gICAgdGhpcy5pc0RyYWdnaW5nQ2FudmFzID0gZmFsc2U7XG5cbiAgICB0aGlzLnZpZXdXID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UodGhpcy52aWV3VyAvIDIsIHRoaXMudmlld0ggLyAyLCAnd29ya3Nob3BfYmcnKS5zZXREZXB0aCgwKTtcblxuICAgIC8vIENoYWxrYm9hcmQgZ2VvbWV0cnkgZ3JhcGhpY3MgbGF5ZXJcbiAgICB0aGlzLmdlb0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gV2hlZWwgc3ByaXRlcyAoaGlkZGVuIHVudGlsIG5lZWRlZCBieSBzdGFnZSlcbiAgICB0aGlzLndoZWVsU3ByaXRlMSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodGhpcy52aWV3VyAqIDAuNSwgdGhpcy52aWV3SCAqIDAuNSwgJ2JyYXNzX3doZWVsJylcbiAgICAgIC5zZXREZXB0aCgxNClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLndoZWVsU3ByaXRlMiA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodGhpcy52aWV3VyAqIDAuNjUsIHRoaXMudmlld0ggKiAwLjUsICdjb3BwZXJfZ2VhcicpXG4gICAgICAuc2V0RGVwdGgoMTQpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBJbnZlbnRvciBjaGFyYWN0ZXIgc3RhbmRpbmcgb24gdGhlIGxlZnQgd29ya2JlbmNoXG4gICAgdGhpcy5pbnZlbnRvclNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuc3ByaXRlKDExMCwgdGhpcy52aWV3SCAtIDQwLCAnaW52ZW50b3InLCAwKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoMTgpO1xuXG4gICAgLy8gUGFydGljbGUgRlggbGF5ZXIgYWJvdmUgc3ByaXRlc1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI0KTtcblxuICAgIC8vIEJsdWVwcmludCBWZXJpZmllZCBTdGFtcFxuICAgIHRoaXMuc3RhbXBDb250YWluZXIgPSB0aGlzLmNyZWF0ZVN0YW1wQ29udGFpbmVyKCk7XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXREZXB0aCgyOCkuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBQb2ludGVyIGludGVyYWN0aW9ucyBmb3IgZGlyZWN0IGRyYWdnaW5nL3NsaWNpbmcgb24gY2FudmFzXG4gICAgdGhpcy5iaW5kQ2FudmFzUG9pbnRlcigpO1xuXG4gICAgLy8gUmVzcG9uc2l2ZSBsYXlvdXRcbiAgICB0aGlzLmxheW91dEFsbCh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0QWxsKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBUaXRsZSBpZGxlIHNob3djYXNlOiBzcGluIGJyYXNzIHdoZWVsIGdlbnRseSBpbiB0aGUgd29ya3Nob3BcbiAgICB0aGlzLmxvYWRTdGFnZSgwLCBmYWxzZSk7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblJlYWR5KCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlU3RhbXBDb250YWluZXIoKTogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lciB7XG4gICAgY29uc3QgYyA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICByaW5nLmxpbmVTdHlsZSg1LCAweDdiZTg5ZSwgMC45NSk7XG4gICAgcmluZy5maWxsU3R5bGUoMHgxMDJkMjQsIDAuODgpO1xuICAgIHJpbmcuZmlsbFJvdW5kZWRSZWN0KC0xMzAsIC0zNCwgMjYwLCA2OCwgMTIpO1xuICAgIHJpbmcuc3Ryb2tlUm91bmRlZFJlY3QoLTEzMCwgLTM0LCAyNjAsIDY4LCAxMik7XG4gICAgcmluZy5saW5lU3R5bGUoMiwgMHhmZmQ5N2QsIDAuODUpO1xuICAgIHJpbmcuc3Ryb2tlUm91bmRlZFJlY3QoLTEyMiwgLTI2LCAyNDQsIDUyLCA4KTtcblxuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQkxVRVBSSU5UIFZFUklGSUVEJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjN2JlODllJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjLmFkZChbcmluZywgdHh0XSk7XG4gICAgYy5zZXRBbmdsZSgtOCk7XG4gICAgcmV0dXJuIGM7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEFsbCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGgpO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZFxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy52aWV3VyAvIDIwNDgsIHRoaXMudmlld0ggLyAxMDI0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLnZpZXdXIC8gMiwgdGhpcy52aWV3SCAvIDIpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBjb21wYWN0SCA9IHRoaXMudmlld0ggPCA0NjA7XG4gICAgY29uc3QgY29tcGFjdFcgPSB0aGlzLnZpZXdXIDwgODYwO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBjb21wYWN0SCA/IDY2IDogTWF0aC5tYXgoMTMwLCBNYXRoLnJvdW5kKHRoaXMudmlld0ggKiAwLjI5KSk7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGNvbXBhY3RIID8gNjYgOiBNYXRoLm1heCgxMDQsIE1hdGgucm91bmQodGhpcy52aWV3SCAqIDAuMTcpKTtcbiAgICBjb25zdCBsZWZ0U2FmZSA9IGNvbXBhY3RXID8gMTI4IDogTWF0aC5tYXgoMTc1LCBNYXRoLnJvdW5kKHRoaXMudmlld1cgKiAwLjE1KSk7XG4gICAgY29uc3QgcmlnaHRTYWZlID0gY29tcGFjdFcgPyA0NCA6IE1hdGgubWF4KDk2LCBNYXRoLnJvdW5kKHRoaXMudmlld1cgKiAwLjExKSk7XG5cbiAgICB0aGlzLmJvYXJkWCA9IGxlZnRTYWZlO1xuICAgIHRoaXMuYm9hcmRZID0gdG9wU2FmZTtcbiAgICB0aGlzLmJvYXJkVyA9IE1hdGgubWF4KDI2MCwgdGhpcy52aWV3VyAtIGxlZnRTYWZlIC0gcmlnaHRTYWZlKTtcbiAgICB0aGlzLmJvYXJkSCA9IE1hdGgubWF4KDE2MCwgdGhpcy52aWV3SCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIC8vIFBvc2l0aW9uIGludmVudG9yIG9uIHRoZSBsZWZ0IGVkZ2Ugb2YgdGhlIHdvcmtiZW5jaFxuICAgIGlmICh0aGlzLmludmVudG9yU3ByaXRlKSB7XG4gICAgICBjb25zdCBpbnZUYXJnZXRIID0gTWF0aC5taW4odGhpcy52aWV3SCAqIChjb21wYWN0SCA/IDAuNTYgOiAwLjQ4KSwgMjkwKTtcbiAgICAgIGNvbnN0IGludlNjYWxlID0gaW52VGFyZ2V0SCAvIDQxMDtcbiAgICAgIHRoaXMuaW52ZW50b3JTcHJpdGUuc2V0U2NhbGUoaW52U2NhbGUpO1xuICAgICAgdGhpcy5pbnZlbnRvclNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgICAgTWF0aC5tYXgoNTgsIGxlZnRTYWZlICogMC41MiksXG4gICAgICAgIHRoaXMudmlld0ggLSAoY29tcGFjdEggPyAxOCA6IDM0KVxuICAgICAgKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGFtcENvbnRhaW5lcikge1xuICAgICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRQb3NpdGlvbihcbiAgICAgICAgdGhpcy5ib2FyZFggKyB0aGlzLmJvYXJkVyAqIDAuNzIsXG4gICAgICAgIHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjI0XG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZENhbnZhc1BvaW50ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0U3RhZ2UoKTtcblxuICAgICAgLy8gU3RhZ2UgMSAmIDI6IERyYWcgd2hlZWwgYWxvbmcgdHJhY2sgaW4gcm9sbCBwaGFzZVxuICAgICAgaWYgKChzdGFnZS5raW5kID09PSAncm9sbF9kaWFtZXRlcicgfHwgc3RhZ2Uua2luZCA9PT0gJ3JvbGxfcmFkaXVzJykgJiYgdGhpcy5waGFzZSA9PT0gJ3JvbGwnKSB7XG4gICAgICAgIHRoaXMuaXNEcmFnZ2luZ0NhbnZhcyA9IHRydWU7XG4gICAgICAgIHRoaXMuYXV0b1JvbGxpbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRYID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLmRyYWdTdGFydFByb2dyZXNzID0gdGhpcy5yb2xsUHJvZ3Jlc3M7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gU3RhZ2UgMzogQ2xpY2svdGFwIGZvdW50YWluIGJhc2luIHRvIHNsaWNlIHdlZGdlcyBvciB1bmZvbGRcbiAgICAgIGlmIChzdGFnZS5raW5kID09PSAnd2VkZ2VfYXJlYScpIHtcbiAgICAgICAgY29uc3QgY3ggPSB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXICogMC41O1xuICAgICAgICBjb25zdCBjeSA9IHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjU7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCBjeCwgY3kpO1xuICAgICAgICBpZiAoZGlzdCA8IE1hdGgubWluKHRoaXMuYm9hcmRXLCB0aGlzLmJvYXJkSCkgKiAwLjQ2KSB7XG4gICAgICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdzbGljZScpIHtcbiAgICAgICAgICAgIHRoaXMuYWR2YW5jZVdlZGdlU2xpY2UoKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICd1bmZvbGQnKSB7XG4gICAgICAgICAgICB0aGlzLnRyaWdnZXJVbmZvbGQoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBTdGFnZSA0OiBDbGljay90YXAgY2lyY2xlIHRvIGN1dCBzZW1pY2lyY2xlXG4gICAgICBpZiAoc3RhZ2Uua2luZCA9PT0gJ3NlbWljaXJjbGUnICYmIHRoaXMucGhhc2UgPT09ICdzbGljZScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU2VtaWNpcmNsZUN1dCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFN0YWdlIDU6IENsaWNrL3RhcCBhcmNoIHRvIHNuYXAgb250byByZWN0YW5nbGVcbiAgICAgIGlmIChzdGFnZS5raW5kID09PSAnY29tcG9zaXRlJyAmJiB0aGlzLnBoYXNlID09PSAnc25hcCcpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyQXJjaFNuYXAoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBTdGFnZSA2OiBDbGljayB3aGVlbCBBIG9yIEIgdG8gc2VsZWN0LCBvciBkcmFnIHRvIGNyYW5rXG4gICAgICBpZiAoc3RhZ2Uua2luZCA9PT0gJ2R1YWxfZ2VhcicpIHtcbiAgICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdjYWxpYnJhdGUnKSB7XG4gICAgICAgICAgY29uc3QgbWlkWCA9IHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjU7XG4gICAgICAgICAgdGhpcy5zZWxlY3RBY3RpdmVXaGVlbChwb2ludGVyLnggPCBtaWRYID8gMSA6IDIpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjcmFuaycpIHtcbiAgICAgICAgICB0aGlzLmlzRHJhZ2dpbmdDYW52YXMgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXV0b0NyYW5raW5nID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5kcmFnU3RhcnRYID0gcG9pbnRlci54O1xuICAgICAgICAgIHRoaXMuZHJhZ1N0YXJ0UHJvZ3Jlc3MgPSB0aGlzLmNyYW5rUHJvZ3Jlc3M7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZ0NhbnZhcyB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0U3RhZ2UoKTtcbiAgICAgIGlmICgoc3RhZ2Uua2luZCA9PT0gJ3JvbGxfZGlhbWV0ZXInIHx8IHN0YWdlLmtpbmQgPT09ICdyb2xsX3JhZGl1cycpICYmIHRoaXMucGhhc2UgPT09ICdyb2xsJykge1xuICAgICAgICBjb25zdCB0cmFja1cgPSB0aGlzLmJvYXJkVyAqIDAuNjg7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gKHBvaW50ZXIueCAtIHRoaXMuZHJhZ1N0YXJ0WCkgLyBNYXRoLm1heCgxMjAsIHRyYWNrVyk7XG4gICAgICAgIHRoaXMuc2V0Um9sbFByb2dyZXNzKFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZHJhZ1N0YXJ0UHJvZ3Jlc3MgKyBkZWx0YSwgMCwgMSkpO1xuICAgICAgfSBlbHNlIGlmIChzdGFnZS5raW5kID09PSAnZHVhbF9nZWFyJyAmJiB0aGlzLnBoYXNlID09PSAnY3JhbmsnKSB7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gKHBvaW50ZXIueCAtIHRoaXMuZHJhZ1N0YXJ0WCkgLyBNYXRoLm1heCgxNDAsIHRoaXMuYm9hcmRXICogMC40NSk7XG4gICAgICAgIHRoaXMuc2V0Q3JhbmtQcm9ncmVzcyhQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmRyYWdTdGFydFByb2dyZXNzICsgZGVsdGEsIDAsIDEpKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0NhbnZhcyA9IGZhbHNlO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gUFVCTElDIENPTlRST0xTID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gNTtcbiAgICB0aGlzLm1pc3Rha2VzID0gMDtcbiAgICB0aGlzLmNvbXBsZXRlZFN0YWdlcyA9IDA7XG4gICAgdGhpcy5sb2FkU3RhZ2UoMCwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhZ2UoKTogU3RhZ2VDb25maWcge1xuICAgIHJldHVybiBTVEFHRVNbdGhpcy5zdGFnZUluZGV4XSA/PyBTVEFHRVNbMF07XG4gIH1cblxuICBwdWJsaWMgbG9hZFN0YWdlKGluZGV4OiBudW1iZXIsIGFubm91bmNlID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VJbmRleCA9IFBoYXNlci5NYXRoLkNsYW1wKGluZGV4LCAwLCBTVEFHRVMubGVuZ3RoIC0gMSk7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG5cbiAgICB0aGlzLm1lYXN1cmVNb2RlID0gc3RhZ2UuZGVmYXVsdE1vZGU7XG4gICAgdGhpcy5pbnB1dFZhbHVlID0gc3RhZ2UuaW5pdGlhbElucHV0O1xuICAgIHRoaXMucm9sbFByb2dyZXNzID0gMDtcbiAgICB0aGlzLmF1dG9Sb2xsaW5nID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0Um9sbFRpY2tTdGVwID0gMDtcbiAgICB0aGlzLndlZGdlQ291bnQgPSA0O1xuICAgIHRoaXMudW5mb2xkVCA9IDA7XG4gICAgdGhpcy51bmZvbGRUYXJnZXQgPSAwO1xuICAgIHRoaXMuc2VtaUN1dFQgPSAwO1xuICAgIHRoaXMuc2VtaUN1dFRhcmdldCA9IDA7XG4gICAgdGhpcy5hcmNoU25hcFQgPSAwO1xuICAgIHRoaXMuYXJjaFNuYXBUYXJnZXQgPSAwO1xuICAgIHRoaXMuY3JhbmtQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5hdXRvQ3JhbmtpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmVycm9yRmxhc2hUaW1lciA9IDA7XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lcj8uc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBpZiAoc3RhZ2Uua2luZCA9PT0gJ2R1YWxfZ2VhcicpIHtcbiAgICAgIHRoaXMuYWN0aXZlV2hlZWwgPSAxO1xuICAgICAgdGhpcy53aGVlbDFSID0gNjtcbiAgICAgIHRoaXMud2hlZWwyUiA9IDU7XG4gICAgICB0aGlzLm1lYXN1cmVNb2RlID0gJ3InO1xuICAgICAgdGhpcy5pbnB1dFZhbHVlID0gdGhpcy53aGVlbDFSO1xuICAgIH1cblxuICAgIGlmIChzdGFnZS5raW5kID09PSAnd2VkZ2VfYXJlYScpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnc2xpY2UnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ2NhbGlicmF0ZSc7XG4gICAgfVxuXG4gICAgdGhpcy5zZXRNb29kKCdpZGxlJywgMCk7XG5cbiAgICBpZiAoYW5ub3VuY2UgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoYFN0YWdlICR7c3RhZ2UuaWR9OiAke3N0YWdlLnRpdGxlfWAsICdpbmZvJyk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgbmV4dFN0YWdlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YWdlSW5kZXggKyAxIDwgU1RBR0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5sb2FkU3RhZ2UodGhpcy5zdGFnZUluZGV4ICsgMSwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlcGxheSBmcm9tIHN0YWdlIDFcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5sb2FkU3RhZ2UoMCwgdHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldE1lYXN1cmVNb2RlKG1vZGU6IE1lYXN1cmVNb2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWVhc3VyZU1vZGUgPT09IG1vZGUpIHJldHVybjtcbiAgICB0aGlzLm1lYXN1cmVNb2RlID0gbW9kZTtcbiAgICBwbGF5UmF0Y2hldChtb2RlID09PSAncicgPyAyIDogLTEpO1xuICAgIHRoaXMuc2V0TW9vZCgnbWVhc3VyZScsIDEuNCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRJbnB1dFZhbHVlKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgY29uc3QgY2xhbXBlZCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQodmFsKSwgc3RhZ2Uuc2xpZGVyTWluLCBzdGFnZS5zbGlkZXJNYXgpO1xuICAgIGlmIChjbGFtcGVkID09PSB0aGlzLmlucHV0VmFsdWUpIHJldHVybjtcbiAgICB0aGlzLmlucHV0VmFsdWUgPSBjbGFtcGVkO1xuXG4gICAgaWYgKHN0YWdlLmtpbmQgPT09ICdkdWFsX2dlYXInKSB7XG4gICAgICBjb25zdCByVmFsID0gdGhpcy5tZWFzdXJlTW9kZSA9PT0gJ3InID8gY2xhbXBlZCA6IGNsYW1wZWQgLyAyO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlV2hlZWwgPT09IDEpIHtcbiAgICAgICAgdGhpcy53aGVlbDFSID0gclZhbDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2hlZWwyUiA9IHJWYWw7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcGxheVJhdGNoZXQoKGNsYW1wZWQgJSA2KSAtIDIpO1xuICAgIHRoaXMuc2V0TW9vZCgnbWVhc3VyZScsIDEuMSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RBY3RpdmVXaGVlbCh3aGljaDogMSB8IDIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nZXRTdGFnZSgpLmtpbmQgIT09ICdkdWFsX2dlYXInKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVXaGVlbCA9IHdoaWNoO1xuICAgIGNvbnN0IGN1cnJlbnRSID0gd2hpY2ggPT09IDEgPyB0aGlzLndoZWVsMVIgOiB0aGlzLndoZWVsMlI7XG4gICAgdGhpcy5pbnB1dFZhbHVlID0gTWF0aC5yb3VuZCh0aGlzLm1lYXN1cmVNb2RlID09PSAncicgPyBjdXJyZW50UiA6IGN1cnJlbnRSICogMik7XG4gICAgcGxheVJhdGNoZXQod2hpY2ggPT09IDEgPyAxIDogMyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50UmFkaXVzKCk6IG51bWJlciB7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgaWYgKHN0YWdlLmtpbmQgPT09ICd3ZWRnZV9hcmVhJykgcmV0dXJuIHN0YWdlLnRhcmdldFI7XG4gICAgaWYgKHN0YWdlLmtpbmQgPT09ICdkdWFsX2dlYXInKSB7XG4gICAgICByZXR1cm4gdGhpcy5hY3RpdmVXaGVlbCA9PT0gMSA/IHRoaXMud2hlZWwxUiA6IHRoaXMud2hlZWwyUjtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMubWVhc3VyZU1vZGUgPT09ICdyJyA/IHRoaXMuaW5wdXRWYWx1ZSA6IHRoaXMuaW5wdXRWYWx1ZSAvIDI7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q3VycmVudERpYW1ldGVyKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZ2V0Q3VycmVudFJhZGl1cygpICogMjtcbiAgfVxuXG4gIC8qKiBQbGF5ZXIgY2xpY2tzIFwiQ2FsaWJyYXRlIEh1YlwiIHRvIGxvY2sgaW4gci9kIGJlZm9yZSByb2xsaW5nL2N1dHRpbmcvc25hcHBpbmcgKi9cbiAgcHVibGljIHZlcmlmeUNhbGlicmF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRTdGFnZSgpO1xuXG4gICAgaWYgKHN0YWdlLmtpbmQgPT09ICdkdWFsX2dlYXInKSB7XG4gICAgICBjb25zdCByMU9rID0gTWF0aC5hYnModGhpcy53aGVlbDFSIC0gc3RhZ2UudGFyZ2V0UikgPCAwLjAxO1xuICAgICAgY29uc3QgcjJPayA9IE1hdGguYWJzKHRoaXMud2hlZWwyUiAtIChzdGFnZS50YXJnZXRSMiA/PyA4KSkgPCAwLjAxO1xuXG4gICAgICBpZiAoIXIxT2sgfHwgIXIyT2spIHtcbiAgICAgICAgLy8gQ2hlY2sgY2xhc3NpYyByL2QgY29uZnVzaW9uIG9uIGVpdGhlciB3aGVlbFxuICAgICAgICBpZiAoTWF0aC5hYnModGhpcy53aGVlbDFSIC0gc3RhZ2UudGFyZ2V0RCkgPCAwLjAxKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyU3RlYW1NaXN0YWtlKFxuICAgICAgICAgICAgYFdoZWVsIEEgaHViIGphbW1lZCEgWW91IHNldCByXHUyMDgxID0gJHtzdGFnZS50YXJnZXREfSBjbSAodGhhdCdzIHRoZSBkaWFtZXRlciEpLiBSYWRpdXMgclx1MjA4MSBzaG91bGQgYmUgJHtzdGFnZS50YXJnZXRSfSBjbS5gXG4gICAgICAgICAgKTtcbiAgICAgICAgfSBlbHNlIGlmIChNYXRoLmFicyh0aGlzLndoZWVsMlIgLSAoc3RhZ2UudGFyZ2V0RDIgPz8gMTYpKSA8IDAuMDEpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJTdGVhbU1pc3Rha2UoXG4gICAgICAgICAgICBgV2hlZWwgQiBodWIgamFtbWVkISBZb3Ugc2V0IHJcdTIwODIgPSAke3N0YWdlLnRhcmdldEQyfSBjbSAoZGlhbWV0ZXIhKS4gU2V0IHJcdTIwODIgPSAke3N0YWdlLnRhcmdldFIyfSBjbSAoZFx1MjA4MiA9ICR7c3RhZ2UudGFyZ2V0RDJ9IGNtKS5gXG4gICAgICAgICAgKTtcbiAgICAgICAgfSBlbHNlIGlmICghcjFPaykge1xuICAgICAgICAgIHRoaXMudHJpZ2dlclN0ZWFtTWlzdGFrZShcbiAgICAgICAgICAgIGBXaGVlbCBBIG5lZWRzIHJcdTIwODEgPSAke3N0YWdlLnRhcmdldFJ9IGNtIChkXHUyMDgxID0gJHtzdGFnZS50YXJnZXREfSBjbSkuIEN1cnJlbnRseSByXHUyMDgxID0gJHt0aGlzLndoZWVsMVJ9IGNtLmBcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudHJpZ2dlclN0ZWFtTWlzdGFrZShcbiAgICAgICAgICAgIGBXaGVlbCBCIG5lZWRzIENcdTIwODIgPSA1MC4yNCBjbSBcdTIxOTIgZFx1MjA4MiA9ICR7c3RhZ2UudGFyZ2V0RDJ9IGNtIChyXHUyMDgyID0gJHtzdGFnZS50YXJnZXRSMn0gY20pLiBDdXJyZW50bHkgclx1MjA4MiA9ICR7dGhpcy53aGVlbDJSfSBjbS5gXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHBsYXlSYXRjaGV0KDUpO1xuICAgICAgdGhpcy5waGFzZSA9ICdjcmFuayc7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdChcbiAgICAgICAgJ0JvdGggaHVicyBsb2NrZWQhIERyYWcgZWl0aGVyIHdoZWVsIG9yIHRhcCBSdW4gR2VhciBCZWx0IHRvIHNwaW4gdGhlIDI6MSBhc3NlbWJseSEnLFxuICAgICAgICAnc3VjY2VzcydcbiAgICAgICk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHIgPSB0aGlzLmdldEN1cnJlbnRSYWRpdXMoKTtcbiAgICBjb25zdCBkID0gdGhpcy5nZXRDdXJyZW50RGlhbWV0ZXIoKTtcblxuICAgIGlmIChNYXRoLmFicyhyIC0gc3RhZ2UudGFyZ2V0UikgPCAwLjAxKSB7XG4gICAgICBwbGF5UmF0Y2hldCg1KTtcbiAgICAgIGlmIChzdGFnZS5raW5kID09PSAncm9sbF9kaWFtZXRlcicgfHwgc3RhZ2Uua2luZCA9PT0gJ3JvbGxfcmFkaXVzJykge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ3JvbGwnO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdChcbiAgICAgICAgICBgSHViIGNhbGlicmF0ZWQgKGQgPSAke3N0YWdlLnRhcmdldER9ICR7c3RhZ2UudW5pdH0pISBEcmFnIHRoZSB3aGVlbCBvciB0YXAgUm9sbCBXaGVlbCBhbG9uZyB0aGUgdHJhY2shYCxcbiAgICAgICAgICAnc3VjY2VzcydcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhZ2Uua2luZCA9PT0gJ3NlbWljaXJjbGUnKSB7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnc2xpY2UnO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Ub2FzdChcbiAgICAgICAgICBgQ2lyY2xlIGNhbGlicmF0ZWQgKGQgPSAke3N0YWdlLnRhcmdldER9IG0sIHIgPSAke3N0YWdlLnRhcmdldFJ9IG0pISBUYXAgQ3V0IFNlbWljaXJjbGUgYWxvbmcgdGhlIGRpYW1ldGVyIWAsXG4gICAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICAgICk7XG4gICAgICB9IGVsc2UgaWYgKHN0YWdlLmtpbmQgPT09ICdjb21wb3NpdGUnKSB7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnc25hcCc7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KFxuICAgICAgICAgIGBBcmNoIGNhbGlicmF0ZWQgKGQgPSAke3N0YWdlLnRhcmdldER9IG0sIHIgPSAke3N0YWdlLnRhcmdldFJ9IG0pISBUYXAgU25hcCBBcmNoIFRpbGUgb250byB0aGUgcGF0aW8hYCxcbiAgICAgICAgICAnc3VjY2VzcydcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU3BlY2lmaWMgci9kIGNvbmZ1c2lvbiBjaGVjayFcbiAgICBpZiAodGhpcy5tZWFzdXJlTW9kZSA9PT0gJ3InICYmIE1hdGguYWJzKHRoaXMuaW5wdXRWYWx1ZSAtIHN0YWdlLnRhcmdldEQpIDwgMC4wMSkge1xuICAgICAgdGhpcy50cmlnZ2VyU3RlYW1NaXN0YWtlKFxuICAgICAgICBgU3RlYW0gbGVhayEgWW91IGVudGVyZWQgJHt0aGlzLmlucHV0VmFsdWV9ICR7c3RhZ2UudW5pdH0gaW4gUmFkaXVzIChyKSBtb2RlIFx1MjAxNCBtYWtpbmcgRGlhbWV0ZXIgZCA9ICR7ZH0gJHtzdGFnZS51bml0fSAoMlx1MDBENyB0b28gd2lkZSkhYFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMubWVhc3VyZU1vZGUgPT09ICdkJyAmJiBNYXRoLmFicyh0aGlzLmlucHV0VmFsdWUgLSBzdGFnZS50YXJnZXRSKSA8IDAuMDEpIHtcbiAgICAgIHRoaXMudHJpZ2dlclN0ZWFtTWlzdGFrZShcbiAgICAgICAgYFN0ZWFtIGxlYWshIFlvdSBlbnRlcmVkICR7dGhpcy5pbnB1dFZhbHVlfSAke3N0YWdlLnVuaXR9IGluIERpYW1ldGVyIChkKSBtb2RlIFx1MjAxNCBtYWtpbmcgUmFkaXVzIHIgPSAke3J9ICR7c3RhZ2UudW5pdH0gKGhhbGYgdG9vIHNtYWxsKSFgXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRyaWdnZXJTdGVhbU1pc3Rha2UoXG4gICAgICAgIGBNaXMtc2l6ZWQgaHViIChyID0gJHtyfSAke3N0YWdlLnVuaXR9LCBkID0gJHtkfSAke3N0YWdlLnVuaXR9KS4gQ2hlY2sgd2hldGhlciB5b3UgbmVlZCBSYWRpdXMgKHIpIG9yIERpYW1ldGVyIChkKSFgXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQXV0b1JvbGwoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgaWYgKChzdGFnZS5raW5kID09PSAncm9sbF9kaWFtZXRlcicgfHwgc3RhZ2Uua2luZCA9PT0gJ3JvbGxfcmFkaXVzJykgJiYgdGhpcy5waGFzZSA9PT0gJ3JvbGwnKSB7XG4gICAgICB0aGlzLmF1dG9Sb2xsaW5nID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckF1dG9DcmFuaygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nZXRTdGFnZSgpLmtpbmQgPT09ICdkdWFsX2dlYXInICYmIHRoaXMucGhhc2UgPT09ICdjcmFuaycpIHtcbiAgICAgIHRoaXMuYXV0b0NyYW5raW5nID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVdlZGdlU2xpY2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2V0U3RhZ2UoKS5raW5kICE9PSAnd2VkZ2VfYXJlYScgfHwgdGhpcy5waGFzZSAhPT0gJ3NsaWNlJykgcmV0dXJuO1xuICAgIHBsYXlTbGljZSgpO1xuICAgIGlmICh0aGlzLndlZGdlQ291bnQgPCA4KSB7XG4gICAgICB0aGlzLndlZGdlQ291bnQgPSA4O1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJzggd2VkZ2VzIHNsaWNlZCEgU2xpY2Ugb25jZSBtb3JlIHRvIDE2IGZpbmUgd2VkZ2VzIScsICdpbmZvJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMud2VkZ2VDb3VudCA9IDE2O1xuICAgICAgdGhpcy5waGFzZSA9ICd1bmZvbGQnO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoXG4gICAgICAgICcxNiB3ZWRnZXMgcmVhZHkhIFRhcCBVbmZvbGQgaW50byBSZWN0YW5nbGUgdG8gc2VlIGJhc2UgXHUyMjQ4IFx1MDNDMHIgYW5kIGhlaWdodCA9IHIhJyxcbiAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJVbmZvbGQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2V0U3RhZ2UoKS5raW5kICE9PSAnd2VkZ2VfYXJlYScgfHwgdGhpcy5waGFzZSAhPT0gJ3VuZm9sZCcpIHJldHVybjtcbiAgICBwbGF5UmF0Y2hldCg0KTtcbiAgICB0aGlzLnVuZm9sZFRhcmdldCA9IDE7XG4gICAgdGhpcy5waGFzZSA9ICdhbnN3ZXInO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KFxuICAgICAgJ0xvb2sgYXQgdGhlIHVuZm9sZGVkIHJlY3RhbmdsZTogYmFzZSA9IFx1MDNDMHIgPSAxMi41NiBtLCBoZWlnaHQgPSByID0gNCBtLiBDaG9vc2UgdGhlIEFyZWEhJyxcbiAgICAgICdpbmZvJ1xuICAgICk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU2VtaWNpcmNsZUN1dCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nZXRTdGFnZSgpLmtpbmQgIT09ICdzZW1pY2lyY2xlJyB8fCB0aGlzLnBoYXNlICE9PSAnc2xpY2UnKSByZXR1cm47XG4gICAgcGxheVNsaWNlKCk7XG4gICAgdGhpcy5zZW1pQ3V0VGFyZ2V0ID0gMTtcbiAgICB0aGlzLnBoYXNlID0gJ2Fuc3dlcic7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoXG4gICAgICAnU2VtaWNpcmNsZSBjdXQhIE5vdyB2ZXJpZnkgaXRzIFBlcmltZXRlciAoY3VydmVkIGFyYyArIHN0cmFpZ2h0IGRpYW1ldGVyIGVkZ2UpIScsXG4gICAgICAnaW5mbydcbiAgICApO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckFyY2hTbmFwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmdldFN0YWdlKCkua2luZCAhPT0gJ2NvbXBvc2l0ZScgfHwgdGhpcy5waGFzZSAhPT0gJ3NuYXAnKSByZXR1cm47XG4gICAgcGxheVN0YW1wKCk7XG4gICAgdGhpcy5hcmNoU25hcFRhcmdldCA9IDE7XG4gICAgdGhpcy5waGFzZSA9ICdhbnN3ZXInO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblRvYXN0KFxuICAgICAgJ0FyY2ggc25hcHBlZCBjbGVhbmx5IG9udG8gdGhlIDggbSBcdTAwRDcgNiBtIHBhdGlvISBDYWxjdWxhdGUgdGhlIHRvdGFsIENvbXBvc2l0ZSBBcmVhIScsXG4gICAgICAnaW5mbydcbiAgICApO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0Q2hvaWNlKGNob2ljZUluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFnZSA9IHRoaXMuZ2V0U3RhZ2UoKTtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5waGFzZSA9PT0gJ2Fuc3dlcjInID8gc3RhZ2UuY2hvaWNlczIgOiBzdGFnZS5jaG9pY2VzMTtcbiAgICBpZiAoIWxpc3QgfHwgIWxpc3RbY2hvaWNlSW5kZXhdKSByZXR1cm47XG4gICAgY29uc3QgY2hvaWNlID0gbGlzdFtjaG9pY2VJbmRleF07XG5cbiAgICBpZiAoIWNob2ljZS5jb3JyZWN0KSB7XG4gICAgICB0aGlzLnRyaWdnZXJTdGVhbU1pc3Rha2UoXG4gICAgICAgIGNob2ljZS5lcnJvck1zZyA/PyAnTm90IHF1aXRlISBEb3VibGUtY2hlY2sgcmFkaXVzIHZzLiBkaWFtZXRlciBhbmQgdHJ5IGFnYWluLidcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdhbnN3ZXInICYmIHN0YWdlLmNob2ljZXMyICYmIHN0YWdlLmNob2ljZXMyLmxlbmd0aCA+IDApIHtcbiAgICAgIHBsYXlSYXRjaGV0KDYpO1xuICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgICB0aGlzLnBoYXNlID0gJ2Fuc3dlcjInO1xuICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoXG4gICAgICAgICdQZXJpbWV0ZXIgdmVyaWZpZWQgKDI1LjcgbSkhIE5vdyBmaW5kIHRoZSBBcmVhIG9mIHRoZSBzZW1pY2lyY2xlIGZsb3dlcmJlZCEnLFxuICAgICAgICAnc3VjY2VzcydcbiAgICAgICk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuY29tcGxldGVDdXJyZW50U3RhZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0Um9sbFByb2dyZXNzKHA6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucm9sbFByb2dyZXNzID0gcDtcbiAgICBjb25zdCBzdGVwID0gTWF0aC5mbG9vcihwICogMTYpO1xuICAgIGlmIChzdGVwICE9PSB0aGlzLmxhc3RSb2xsVGlja1N0ZXApIHtcbiAgICAgIHRoaXMubGFzdFJvbGxUaWNrU3RlcCA9IHN0ZXA7XG4gICAgICBwbGF5Um9sbFRpY2soKTtcbiAgICB9XG4gICAgaWYgKHRoaXMucm9sbFByb2dyZXNzID49IDAuOTk1ICYmIHRoaXMucGhhc2UgPT09ICdyb2xsJykge1xuICAgICAgdGhpcy5yb2xsUHJvZ3Jlc3MgPSAxO1xuICAgICAgdGhpcy5hdXRvUm9sbGluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRTdGFnZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0Q3JhbmtQcm9ncmVzcyhwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNyYW5rUHJvZ3Jlc3MgPSBwO1xuICAgIGNvbnN0IHN0ZXAgPSBNYXRoLmZsb29yKHAgKiAyMCk7XG4gICAgaWYgKHN0ZXAgIT09IHRoaXMubGFzdFJvbGxUaWNrU3RlcCkge1xuICAgICAgdGhpcy5sYXN0Um9sbFRpY2tTdGVwID0gc3RlcDtcbiAgICAgIHBsYXlSb2xsVGljaygpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jcmFua1Byb2dyZXNzID49IDAuOTk1ICYmIHRoaXMucGhhc2UgPT09ICdjcmFuaycpIHtcbiAgICAgIHRoaXMuY3JhbmtQcm9ncmVzcyA9IDE7XG4gICAgICB0aGlzLmF1dG9DcmFua2luZyA9IGZhbHNlO1xuICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRTdGFnZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclN0ZWFtTWlzdGFrZShtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLm1pc3Rha2VzICs9IDE7XG4gICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDEsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICB0aGlzLmVycm9yRmxhc2hUaW1lciA9IDEuNDtcbiAgICB0aGlzLnN0ZWFtQmx1clRpbWVyID0gMS41NTtcbiAgICB0aGlzLnNldE1vb2QoJ2R1Y2snLCAxLjgpO1xuXG4gICAgcGxheU1ldGFsVGh1ZCgpO1xuICAgIHBsYXlTdGVhbUhpc3MoKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMDAsIDAuMDExKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25TdGVhbUJsdXIodHJ1ZSk7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QobWVzc2FnZSwgJ2Vycm9yJyk7XG5cbiAgICAvLyBCdXJzdCBzdGVhbSBjbG91ZHMgZnJvbSB0aGUgdG9wIGNvcHBlciBwaXBlcyAmIGh1YlxuICAgIGNvbnN0IGJ1cnN0UG9pbnRzID0gW1xuICAgICAgeyB4OiB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXICogMC4yLCB5OiB0aGlzLmJvYXJkWSAtIDEwIH0sXG4gICAgICB7IHg6IHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjgsIHk6IHRoaXMuYm9hcmRZIC0gMTAgfSxcbiAgICAgIHsgeDogdGhpcy5ib2FyZFggKyB0aGlzLmJvYXJkVyAqIDAuNSwgeTogdGhpcy5ib2FyZFkgKyB0aGlzLmJvYXJkSCAqIDAuNSB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBwdCBvZiBidXJzdFBvaW50cykge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCBzcGVlZCA9IDQwICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogcHQueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwLFxuICAgICAgICAgIHk6IHB0LnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMCxcbiAgICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gMzUsXG4gICAgICAgICAgc2l6ZTogMTYgKyBNYXRoLnJhbmRvbSgpICogMjYsXG4gICAgICAgICAgYWxwaGE6IDAuNzIsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjkgKyBNYXRoLnJhbmRvbSgpICogMC43LFxuICAgICAgICAgIGNvbG9yOiAweGU2ZWZmNCxcbiAgICAgICAgICBncmF2aXR5OiAtMjUsXG4gICAgICAgICAga2luZDogJ3N0ZWFtJyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZSgyNSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDdXJyZW50U3RhZ2UoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgdGhpcy5waGFzZSA9ICdjb21wbGV0ZSc7XG4gICAgdGhpcy5zY29yZSArPSAyNTA7XG4gICAgdGhpcy5jb21wbGV0ZWRTdGFnZXMgPSBNYXRoLm1heCh0aGlzLmNvbXBsZXRlZFN0YWdlcywgdGhpcy5zdGFnZUluZGV4ICsgMSk7XG4gICAgdGhpcy5zZXRNb29kKCdjaGVlcicsIDMuNSk7XG5cbiAgICBwbGF5U3RhbXAoKTtcbiAgICBwbGF5V2F0ZXJGb3VudGFpbkNoaW1lcygpO1xuXG4gICAgLy8gQW5pbWF0ZSBCbHVlcHJpbnQgVmVyaWZpZWQgc3RhbXBcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSkuc2V0U2NhbGUoMi4xKS5zZXRBbHBoYSgwKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5zdGFtcENvbnRhaW5lcixcbiAgICAgIHNjYWxlOiAxLFxuICAgICAgYWxwaGE6IDEsXG4gICAgICBkdXJhdGlvbjogMjgwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICAvLyBDZWxlYnJhdG9yeSB3YXRlciBmb3VudGFpbiBidXJzdHMgKyBnb2xkZW4gc3BhcmtsZXMhXG4gICAgY29uc3Qgbm96emxlcyA9IFtcbiAgICAgIHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjI1LFxuICAgICAgdGhpcy5ib2FyZFggKyB0aGlzLmJvYXJkVyAqIDAuNSxcbiAgICAgIHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjc1LFxuICAgIF07XG4gICAgY29uc3QgYmFzZVkgPSB0aGlzLmJvYXJkWSArIHRoaXMuYm9hcmRIICogMC44ODtcbiAgICBmb3IgKGNvbnN0IG54IG9mIG5venpsZXMpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgICBjb25zdCBzcHJlYWQgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxODA7XG4gICAgICAgIGNvbnN0IHVwID0gLSgyNjAgKyBNYXRoLnJhbmRvbSgpICogMjEwKTtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogbnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMixcbiAgICAgICAgICB5OiBiYXNlWSxcbiAgICAgICAgICB2eDogc3ByZWFkLFxuICAgICAgICAgIHZ5OiB1cCxcbiAgICAgICAgICBzaXplOiA0ICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAxLjEgKyBNYXRoLnJhbmRvbSgpICogMC42NSxcbiAgICAgICAgICBjb2xvcjogaSAlIDMgPT09IDAgPyAweGZmZmZmZiA6IDB4NmZlM2ZmLFxuICAgICAgICAgIGdyYXZpdHk6IDQ4MCxcbiAgICAgICAgICBraW5kOiAnd2F0ZXInLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTkwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjUsXG4gICAgICAgIHk6IHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjQ1LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCAtIDYwLFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDQsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMC41LFxuICAgICAgICBjb2xvcjogMHhmZmQ5N2QsXG4gICAgICAgIGdyYXZpdHk6IDE2MCxcbiAgICAgICAga2luZDogJ3NwYXJrbGUnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3QgaXNGaW5hbCA9IHRoaXMuc3RhZ2VJbmRleCA9PT0gU1RBR0VTLmxlbmd0aCAtIDE7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uVG9hc3QoJ0JsdWVwcmludCBWZXJpZmllZCEgRm91bnRhaW4gYnVyc3QgYWN0aXZhdGVkIScsICdzdWNjZXNzJyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcblxuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg5NTAsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YWdlQ29tcGxldGUoc3RhZ2UsIGlzRmluYWwpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNb29kKG1vb2Q6IEludmVudG9yTW9vZCwgZHVyYXRpb246IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubW9vZCA9IG1vb2Q7XG4gICAgdGhpcy5tb29kVGltZXIgPSBkdXJhdGlvbjtcbiAgICBjb25zdCBmcmFtZU1hcDogUmVjb3JkPEludmVudG9yTW9vZCwgbnVtYmVyPiA9IHtcbiAgICAgIGlkbGU6IDAsXG4gICAgICBtZWFzdXJlOiAxLFxuICAgICAgY2hlZXI6IDIsXG4gICAgICBkdWNrOiAzLFxuICAgIH07XG4gICAgdGhpcy5pbnZlbnRvclNwcml0ZT8uc2V0RnJhbWUoZnJhbWVNYXBbbW9vZF0pO1xuICB9XG5cbiAgcHVibGljIGdldFB1YmxpY1N0YXRlKCk6IFdvcmtzaG9wUHVibGljU3RhdGUge1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRTdGFnZSgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHN0YWdlSW5kZXg6IHRoaXMuc3RhZ2VJbmRleCxcbiAgICAgIHN0YWdlSWQ6IHN0YWdlLmlkLFxuICAgICAgc3RhZ2VUaXRsZTogc3RhZ2UudGl0bGUsXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIG1lYXN1cmVNb2RlOiB0aGlzLm1lYXN1cmVNb2RlLFxuICAgICAgaW5wdXRWYWx1ZTogdGhpcy5pbnB1dFZhbHVlLFxuICAgICAgY3VycmVudFI6IHRoaXMuZ2V0Q3VycmVudFJhZGl1cygpLFxuICAgICAgY3VycmVudEQ6IHRoaXMuZ2V0Q3VycmVudERpYW1ldGVyKCksXG4gICAgICBhY3RpdmVXaGVlbDogdGhpcy5hY3RpdmVXaGVlbCxcbiAgICAgIHJvbGxQcm9ncmVzczogTnVtYmVyKHRoaXMucm9sbFByb2dyZXNzLnRvRml4ZWQoMykpLFxuICAgICAgd2VkZ2VDb3VudDogdGhpcy53ZWRnZUNvdW50LFxuICAgICAgdW5mb2xkZWQ6IHRoaXMudW5mb2xkVGFyZ2V0ID4gMC41LFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBjb21wbGV0ZWRTdGFnZXM6IHRoaXMuY29tcGxldGVkU3RhZ2VzLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIG1vb2Q6IHRoaXMubW9vZCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0UHVibGljU3RhdGUoKSk7XG4gIH1cblxuICAvKiogRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHN0ZXAgZm9yIHdpbmRvdy5nYW1lLnNpbShzZWNvbmRzKSAqL1xuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5tb29kVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLm1vb2RUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm1vb2RUaW1lciA8PSAwICYmIHRoaXMucGhhc2UgIT09ICdjb21wbGV0ZScpIHtcbiAgICAgICAgdGhpcy5zZXRNb29kKCdpZGxlJywgMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZXJyb3JGbGFzaFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5lcnJvckZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmVycm9yRmxhc2hUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGVhbUJsdXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RlYW1CbHVyVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zdGVhbUJsdXJUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3RlYW1CbHVyVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25TdGVhbUJsdXIoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmF1dG9Sb2xsaW5nICYmIHRoaXMucGhhc2UgPT09ICdyb2xsJykge1xuICAgICAgdGhpcy5zZXRSb2xsUHJvZ3Jlc3MoTWF0aC5taW4oMSwgdGhpcy5yb2xsUHJvZ3Jlc3MgKyBkdCAqIDAuNTgpKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hdXRvQ3JhbmtpbmcgJiYgdGhpcy5waGFzZSA9PT0gJ2NyYW5rJykge1xuICAgICAgdGhpcy5zZXRDcmFua1Byb2dyZXNzKE1hdGgubWluKDEsIHRoaXMuY3JhbmtQcm9ncmVzcyArIGR0ICogMC40MikpO1xuICAgIH1cblxuICAgIC8vIFNtb290aCBnZW9tZXRyaWMgdHJhbnNpdGlvbnNcbiAgICB0aGlzLnVuZm9sZFQgKz0gKHRoaXMudW5mb2xkVGFyZ2V0IC0gdGhpcy51bmZvbGRUKSAqIE1hdGgubWluKDEsIGR0ICogNik7XG4gICAgdGhpcy5zZW1pQ3V0VCArPSAodGhpcy5zZW1pQ3V0VGFyZ2V0IC0gdGhpcy5zZW1pQ3V0VCkgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuICAgIHRoaXMuYXJjaFNuYXBUICs9ICh0aGlzLmFyY2hTbmFwVGFyZ2V0IC0gdGhpcy5hcmNoU25hcFQpICogTWF0aC5taW4oMSwgZHQgKiA3KTtcblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5ICs9IHAuZ3Jhdml0eSAqIGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBpZiAocC5raW5kID09PSAnc3RlYW0nKSB7XG4gICAgICAgIHAuc2l6ZSArPSBkdCAqIDI0O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEdlbnRsZSBicmVhdGhpbmcgb24gaW52ZW50b3JcbiAgICBpZiAodGhpcy5pbnZlbnRvclNwcml0ZSkge1xuICAgICAgY29uc3QgYmFzZVNjYWxlID0gdGhpcy5pbnZlbnRvclNwcml0ZS5zY2FsZVg7XG4gICAgICBjb25zdCBicmVhdGggPSAxICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDIuOCkgKiAwLjAxMjtcbiAgICAgIHRoaXMuaW52ZW50b3JTcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlLCBiYXNlU2NhbGUgKiBicmVhdGgpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBDSEFMS0JPQVJEICYgR0VPTUVUUlkgUkVOREVSSU5HID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSByZXNldExhYmVscygpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUxhYmVsQ291bnQgPSAwO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFiZWwoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgY29sb3IgPSAnI2Y4ZWVkOCcsXG4gICAgc2l6ZSA9IDE1LFxuICAgIG9yaWdpblggPSAwLjUsXG4gICAgb3JpZ2luWSA9IDAuNVxuICApOiB2b2lkIHtcbiAgICBsZXQgbGJsID0gdGhpcy5sYWJlbFBvb2xbdGhpcy5hY3RpdmVMYWJlbENvdW50XTtcbiAgICBpZiAoIWxibCkge1xuICAgICAgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6IGAke3NpemV9cHhgLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yLFxuICAgICAgICAgIHN0cm9rZTogJyMwZDE4MjAnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldERlcHRoKDIwKTtcbiAgICAgIHRoaXMubGFiZWxQb29sLnB1c2gobGJsKTtcbiAgICB9IGVsc2Uge1xuICAgICAgbGJsLnNldFRleHQodGV4dCk7XG4gICAgICBsYmwuc2V0Q29sb3IoY29sb3IpO1xuICAgICAgbGJsLnNldEZvbnRTaXplKHNpemUpO1xuICAgICAgbGJsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuICAgIGxibC5zZXRQb3NpdGlvbih4LCB5KS5zZXRPcmlnaW4ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgdGhpcy5hY3RpdmVMYWJlbENvdW50Kys7XG4gIH1cblxuICBwcml2YXRlIGhpZGVVbnVzZWRMYWJlbHMoKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlTGFiZWxDb3VudDsgaSA8IHRoaXMubGFiZWxQb29sLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLmxhYmVsUG9vbFtpXS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldvcmtzcGFjZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZW9HZng7XG4gICAgZy5jbGVhcigpO1xuICAgIHRoaXMucmVzZXRMYWJlbHMoKTtcblxuICAgIC8vIEhpZGUgd2hlZWxzIGJ5IGRlZmF1bHQ7IHN0YWdlcyBlbmFibGUgdGhlbVxuICAgIHRoaXMud2hlZWxTcHJpdGUxLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMud2hlZWxTcHJpdGUyLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gU3VidGxlIGJsdWVwcmludCBncmlkIG9uIGNoYWxrYm9hcmRcbiAgICB0aGlzLmRyYXdCbHVlcHJpbnRHcmlkKGcpO1xuXG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlU2hvd2Nhc2UoZyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHN3aXRjaCAoc3RhZ2Uua2luZCkge1xuICAgICAgICBjYXNlICdyb2xsX2RpYW1ldGVyJzpcbiAgICAgICAgY2FzZSAncm9sbF9yYWRpdXMnOlxuICAgICAgICAgIHRoaXMucmVuZGVyUm9sbGluZ1doZWVsU3RhZ2UoZywgc3RhZ2UpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd3ZWRnZV9hcmVhJzpcbiAgICAgICAgICB0aGlzLnJlbmRlcldlZGdlU2xpY2VyU3RhZ2UoZywgc3RhZ2UpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdzZW1pY2lyY2xlJzpcbiAgICAgICAgICB0aGlzLnJlbmRlclNlbWljaXJjbGVTdGFnZShnLCBzdGFnZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2NvbXBvc2l0ZSc6XG4gICAgICAgICAgdGhpcy5yZW5kZXJDb21wb3NpdGVTdGFnZShnLCBzdGFnZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2R1YWxfZ2Vhcic6XG4gICAgICAgICAgdGhpcy5yZW5kZXJEdWFsR2VhclN0YWdlKGcsIHN0YWdlKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmhpZGVVbnVzZWRMYWJlbHMoKTtcbiAgICB0aGlzLnJlbmRlclBhcnRpY2xlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmx1ZXByaW50R3JpZChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpOiB2b2lkIHtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDg5ZDZjYywgMC4wOCk7XG4gICAgY29uc3Qgc3RlcCA9IDM2O1xuICAgIGZvciAobGV0IHggPSB0aGlzLmJvYXJkWDsgeCA8PSB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXOyB4ICs9IHN0ZXApIHtcbiAgICAgIGcubGluZUJldHdlZW4oeCwgdGhpcy5ib2FyZFksIHgsIHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gdGhpcy5ib2FyZFk7IHkgPD0gdGhpcy5ib2FyZFkgKyB0aGlzLmJvYXJkSDsgeSArPSBzdGVwKSB7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuYm9hcmRYLCB5LCB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXLCB5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlU2hvd2Nhc2UoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXICogMC4zNjtcbiAgICBjb25zdCBjeSA9IHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjU0O1xuICAgIGNvbnN0IHJQeCA9IE1hdGgubWluKHRoaXMuYm9hcmRIICogMC4yOCwgMTA1KTtcblxuICAgIHRoaXMud2hlZWxTcHJpdGUxXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSlcbiAgICAgIC5zZXRTY2FsZSgoclB4ICogMikgLyBXSEVFTF9PUEFRVUVfRElBTUVURVIpXG4gICAgICAuc2V0Um90YXRpb24odGhpcy5hbmltVGltZSAqIDAuNjUpO1xuXG4gICAgY29uc3QgY3gyID0gdGhpcy5ib2FyZFggKyB0aGlzLmJvYXJkVyAqIDAuNzI7XG4gICAgY29uc3QgclB4MiA9IHJQeCAqIDAuNzg7XG4gICAgdGhpcy53aGVlbFNwcml0ZTJcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAuc2V0UG9zaXRpb24oY3gyLCBjeSlcbiAgICAgIC5zZXRTY2FsZSgoclB4MiAqIDIpIC8gV0hFRUxfT1BBUVVFX0RJQU1FVEVSKVxuICAgICAgLnNldFJvdGF0aW9uKC10aGlzLmFuaW1UaW1lICogMC44NSk7XG5cbiAgICAvLyBDaGFsayBjaXJjbGUgb3ZlcmxheXNcbiAgICBnLmxpbmVTdHlsZSgyLCAweGZmZDk3ZCwgMC40NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCByUHggKyAxMCk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHg2ZmUzZDQsIDAuNDUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4MiwgY3ksIHJQeDIgKyAxMCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJvbGxpbmdXaGVlbFN0YWdlKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgc3RhZ2U6IFN0YWdlQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3QgdHJhY2tMZWZ0ID0gdGhpcy5ib2FyZFggKyB0aGlzLmJvYXJkVyAqIDAuMTQ7XG4gICAgY29uc3QgdHJhY2tSaWdodCA9IHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjg4O1xuICAgIGNvbnN0IHRyYWNrTGVuUHggPSB0cmFja1JpZ2h0IC0gdHJhY2tMZWZ0O1xuICAgIGNvbnN0IHRyYWNrWSA9IHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjc4O1xuXG4gICAgY29uc3QgdGFyZ2V0QyA9IHN0YWdlLnRhcmdldEMgPz8gc3RhZ2UudGFyZ2V0RCAqIFBJX0FQUFJPWDtcbiAgICBjb25zdCBtYXhUcmFja1VuaXRzID0gdGFyZ2V0QyAqIDEuMTU7XG4gICAgY29uc3QgcHhQZXJVbml0ID0gdHJhY2tMZW5QeCAvIG1heFRyYWNrVW5pdHM7XG5cbiAgICAvLyBEcmF3IGJyYXNzIGxpbmVhciBtZWFzdXJpbmcgdHJhY2tcbiAgICBnLmZpbGxTdHlsZSgweDJhMWMwZSwgMC44NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QodHJhY2tMZWZ0IC0gMTQsIHRyYWNrWSwgdHJhY2tMZW5QeCArIDI4LCAyMiwgNik7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhlNGI2NTMsIDAuOSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0cmFja0xlZnQgLSAxNCwgdHJhY2tZLCB0cmFja0xlblB4ICsgMjgsIDIyLCA2KTtcblxuICAgIC8vIFJ1bGVyIHRpY2tzXG4gICAgY29uc3QgdGlja1N0ZXAgPSA1O1xuICAgIGZvciAobGV0IHUgPSAwOyB1IDw9IE1hdGguZmxvb3IobWF4VHJhY2tVbml0cyk7IHUgKz0gdGlja1N0ZXApIHtcbiAgICAgIGNvbnN0IHR4ID0gdHJhY2tMZWZ0ICsgdSAqIHB4UGVyVW5pdDtcbiAgICAgIGcubGluZVN0eWxlKDIsIDB4ZjhlZWQ4LCAwLjU1KTtcbiAgICAgIGcubGluZUJldHdlZW4odHgsIHRyYWNrWSwgdHgsIHRyYWNrWSArIDEwKTtcbiAgICAgIHRoaXMuZHJhd0xhYmVsKHR4LCB0cmFja1kgKyAzMiwgYCR7dX1gLCAnI2Q1Y2JiNScsIDEyKTtcbiAgICB9XG5cbiAgICAvLyBUYXJnZXQgQmVsdCBCcmFja2V0IG9uIHRyYWNrXG4gICAgY29uc3QgdGFyZ2V0WCA9IHRyYWNrTGVmdCArIHRhcmdldEMgKiBweFBlclVuaXQ7XG4gICAgZy5saW5lU3R5bGUoMywgMHg3YmU4OWUsIDAuOTUpO1xuICAgIGcubGluZUJldHdlZW4odGFyZ2V0WCwgdHJhY2tZIC0gMTgsIHRhcmdldFgsIHRyYWNrWSArIDI0KTtcbiAgICBnLmZpbGxTdHlsZSgweDdiZTg5ZSwgMC45NSk7XG4gICAgZy5maWxsVHJpYW5nbGUodGFyZ2V0WCwgdHJhY2tZIC0gMTYsIHRhcmdldFggLSA3LCB0cmFja1kgLSAyOCwgdGFyZ2V0WCArIDcsIHRyYWNrWSAtIDI4KTtcbiAgICB0aGlzLmRyYXdMYWJlbChcbiAgICAgIHRhcmdldFgsXG4gICAgICB0cmFja1kgLSA0MCxcbiAgICAgIGBUYXJnZXQ6ICR7dGFyZ2V0Q30gJHtzdGFnZS51bml0fWAsXG4gICAgICAnIzdiZTg5ZScsXG4gICAgICAxM1xuICAgICk7XG5cbiAgICAvLyBDdXJyZW50IHdoZWVsIHBoeXNpY2FsIGRpbWVuc2lvbnNcbiAgICBjb25zdCBjdXJSID0gdGhpcy5nZXRDdXJyZW50UmFkaXVzKCk7XG4gICAgY29uc3QgY3VyRCA9IGN1clIgKiAyO1xuICAgIGNvbnN0IGN1ckMgPSBOdW1iZXIoKGN1ckQgKiBQSV9BUFBST1gpLnRvRml4ZWQoMikpO1xuICAgIGNvbnN0IHZpc3VhbFNjYWxlQm9vc3QgPSBNYXRoLm1pbih0aGlzLmJvYXJkSCAqIDAuMjgsIDkyKSAvIE1hdGgubWF4KHN0YWdlLnRhcmdldFIsIDQpO1xuICAgIGNvbnN0IHdoZWVsUlB4ID0gUGhhc2VyLk1hdGguQ2xhbXAoY3VyUiAqIHZpc3VhbFNjYWxlQm9vc3QsIDI4LCB0aGlzLmJvYXJkSCAqIDAuNDEpO1xuXG4gICAgLy8gUG9zaXRpb24gYWxvbmcgdHJhY2tcbiAgICBjb25zdCB0cmF2ZWxVbml0cyA9IHRoaXMucm9sbFByb2dyZXNzICogY3VyQztcbiAgICBjb25zdCB3aGVlbFggPSB0cmFja0xlZnQgKyB0cmF2ZWxVbml0cyAqIHB4UGVyVW5pdDtcbiAgICBjb25zdCB3aGVlbFkgPSB0cmFja1kgLSB3aGVlbFJQeDtcblxuICAgIC8vIFVucm9sbGVkIGdsb3dpbmcgY2lyY3VtZmVyZW5jZSByaWJib24hXG4gICAgaWYgKHRoaXMucm9sbFByb2dyZXNzID4gMC4wMDUpIHtcbiAgICAgIGcubGluZVN0eWxlKDcsIDB4ZmZkOTdkLCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4odHJhY2tMZWZ0LCB0cmFja1kgLSAyLCB3aGVlbFgsIHRyYWNrWSAtIDIpO1xuICAgICAgdGhpcy5kcmF3TGFiZWwoXG4gICAgICAgICh0cmFja0xlZnQgKyB3aGVlbFgpICogMC41LFxuICAgICAgICB0cmFja1kgLSAxOCxcbiAgICAgICAgYFVucm9sbGVkOiAke3RyYXZlbFVuaXRzLnRvRml4ZWQoMil9ICR7c3RhZ2UudW5pdH1gLFxuICAgICAgICAnI2ZmZDk3ZCcsXG4gICAgICAgIDE0XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIFNob3cgQnJhc3MgV2hlZWwgc3ByaXRlIGNlbnRlcmVkIGF0ICh3aGVlbFgsIHdoZWVsWSlcbiAgICBjb25zdCB3aGVlbEFuZ2xlID0gKHRyYXZlbFVuaXRzIC8gTWF0aC5tYXgoY3VyUiwgMC4xKSk7XG4gICAgdGhpcy53aGVlbFNwcml0ZTFcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAuc2V0UG9zaXRpb24od2hlZWxYLCB3aGVlbFkpXG4gICAgICAuc2V0U2NhbGUoKHdoZWVsUlB4ICogMikgLyBXSEVFTF9PUEFRVUVfRElBTUVURVIpXG4gICAgICAuc2V0Um90YXRpb24od2hlZWxBbmdsZSk7XG5cbiAgICAvLyBFcnJvciBoYWxvIGlmIG1pcy1zaXplZFxuICAgIGlmICh0aGlzLmVycm9yRmxhc2hUaW1lciA+IDApIHtcbiAgICAgIGcubGluZVN0eWxlKDUsIDB4ZmY2YjVhLCBNYXRoLm1pbigxLCB0aGlzLmVycm9yRmxhc2hUaW1lcikpO1xuICAgICAgZy5zdHJva2VDaXJjbGUod2hlZWxYLCB3aGVlbFksIHdoZWVsUlB4ICsgNik7XG4gICAgfVxuXG4gICAgLy8gQ2hhbGsgZ2VvbWV0cmljIG92ZXJsYXlzIChSYWRpdXMgJiBEaWFtZXRlcilcbiAgICAvLyBEaWFtZXRlciBsaW5lIChob3Jpem9udGFsLCB0ZWFsKVxuICAgIGcubGluZVN0eWxlKHRoaXMubWVhc3VyZU1vZGUgPT09ICdkJyA/IDQgOiAyLCAweDZmZTNkNCwgdGhpcy5tZWFzdXJlTW9kZSA9PT0gJ2QnID8gMC45NSA6IDAuNDUpO1xuICAgIGcubGluZUJldHdlZW4od2hlZWxYIC0gd2hlZWxSUHgsIHdoZWVsWSwgd2hlZWxYICsgd2hlZWxSUHgsIHdoZWVsWSk7XG5cbiAgICAvLyBSYWRpdXMgbGluZSAodmVydGljYWwgdXB3YXJkLCBhbWJlcilcbiAgICBnLmxpbmVTdHlsZSh0aGlzLm1lYXN1cmVNb2RlID09PSAncicgPyA0IDogMiwgMHhmZmI4NGQsIHRoaXMubWVhc3VyZU1vZGUgPT09ICdyJyA/IDAuOTUgOiAwLjQ1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHdoZWVsWCwgd2hlZWxZLCB3aGVlbFgsIHdoZWVsWSAtIHdoZWVsUlB4KTtcblxuICAgIC8vIENlbnRlciBodWIgZG90XG4gICAgZy5maWxsU3R5bGUoMHhmZmYwYzIsIDEpO1xuICAgIGcuZmlsbENpcmNsZSh3aGVlbFgsIHdoZWVsWSwgNSk7XG5cbiAgICAvLyBCcmFzcyBDYWxpcGVyIEphd3MgaW5kaWNhdGluZyBhY3RpdmUgbW9kZSAociBvciBkKVxuICAgIGNvbnN0IGphd1kgPSB3aGVlbFkgLSB3aGVlbFJQeCAtIDE2O1xuICAgIGlmICh0aGlzLm1lYXN1cmVNb2RlID09PSAnZCcpIHtcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4NmZlM2Q0LCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4od2hlZWxYIC0gd2hlZWxSUHgsIGphd1ksIHdoZWVsWCArIHdoZWVsUlB4LCBqYXdZKTtcbiAgICAgIGcubGluZUJldHdlZW4od2hlZWxYIC0gd2hlZWxSUHgsIGphd1kgLSA2LCB3aGVlbFggLSB3aGVlbFJQeCwgamF3WSArIDE0KTtcbiAgICAgIGcubGluZUJldHdlZW4od2hlZWxYICsgd2hlZWxSUHgsIGphd1kgLSA2LCB3aGVlbFggKyB3aGVlbFJQeCwgamF3WSArIDE0KTtcbiAgICAgIHRoaXMuZHJhd0xhYmVsKHdoZWVsWCwgamF3WSAtIDE0LCBgZCA9ICR7Y3VyRH0gJHtzdGFnZS51bml0fWAsICcjNmZlM2Q0JywgMTUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBnLmxpbmVTdHlsZSgzLCAweGZmYjg0ZCwgMC45NSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHdoZWVsWCwgamF3WSwgd2hlZWxYICsgd2hlZWxSUHgsIGphd1kpO1xuICAgICAgZy5saW5lQmV0d2Vlbih3aGVlbFgsIGphd1kgLSA2LCB3aGVlbFgsIGphd1kgKyAxNCk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHdoZWVsWCArIHdoZWVsUlB4LCBqYXdZIC0gNiwgd2hlZWxYICsgd2hlZWxSUHgsIGphd1kgKyAxNCk7XG4gICAgICB0aGlzLmRyYXdMYWJlbCh3aGVlbFggKyB3aGVlbFJQeCAqIDAuNSwgamF3WSAtIDE0LCBgciA9ICR7Y3VyUn0gJHtzdGFnZS51bml0fWAsICcjZmZiODRkJywgMTUpO1xuICAgIH1cblxuICAgIC8vIExpdmUgZm9ybXVsYSByZWFkb3V0IG9uIHVwcGVyLXJpZ2h0IG9mIGNoYWxrYm9hcmRcbiAgICBjb25zdCBmb3JtdWxhWCA9IHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjY4O1xuICAgIGNvbnN0IGZvcm11bGFZID0gdGhpcy5ib2FyZFkgKyB0aGlzLmJvYXJkSCAqIDAuMjtcbiAgICB0aGlzLmRyYXdMYWJlbChmb3JtdWxhWCwgZm9ybXVsYVksIGBDID0gXHUwM0MwIFx1MDBENyBkID0gMy4xNCBcdTAwRDcgJHtjdXJEfWAsICcjZmZkOTdkJywgMTUpO1xuICAgIHRoaXMuZHJhd0xhYmVsKFxuICAgICAgZm9ybXVsYVgsXG4gICAgICBmb3JtdWxhWSArIDI0LFxuICAgICAgYDEgZnVsbCB0dXJuID0gJHtjdXJDfSAke3N0YWdlLnVuaXR9YCxcbiAgICAgIE1hdGguYWJzKGN1clIgLSBzdGFnZS50YXJnZXRSKSA8IDAuMDEgPyAnIzdiZTg5ZScgOiAnI2Y4ZWVkOCcsXG4gICAgICAxNFxuICAgICk7XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3JvbGwnICYmIHRoaXMucm9sbFByb2dyZXNzIDwgMC4xNSkge1xuICAgICAgdGhpcy5kcmF3TGFiZWwoXG4gICAgICAgIHdoZWVsWCArIHdoZWVsUlB4ICsgODUsXG4gICAgICAgIHdoZWVsWSxcbiAgICAgICAgJ0RyYWcgcmlnaHQgXHUyMTkyJyxcbiAgICAgICAgJyNmZmQ5N2QnLFxuICAgICAgICAxNFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldlZGdlU2xpY2VyU3RhZ2UoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCBzdGFnZTogU3RhZ2VDb25maWcpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuYm9hcmRYICsgdGhpcy5ib2FyZFcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmJvYXJkWSArIHRoaXMuYm9hcmRIICogMC41MjtcbiAgICBjb25zdCByUHggPSBNYXRoLm1pbih0aGlzLmJvYXJkSCAqIDAuMzQsIHRoaXMuYm9hcmRXICogMC4yLCAxMjUpO1xuICAgIGNvbnN0IG4gPSB0aGlzLndlZGdlQ291bnQ7XG4gICAgY29uc3QgZFRoZXRhID0gKE1hdGguUEkgKiAyKSAvIG47XG4gICAgY29uc3QgdCA9IHRoaXMudW5mb2xkVDtcblxuICAgIC8vIFRhcmdldCByZWN0YW5nbGUgZGltZW5zaW9ucyB3aGVuIHVuZm9sZGVkXG4gICAgY29uc3QgY2hvcmRXID0gMiAqIHJQeCAqIE1hdGguc2luKGRUaGV0YSAvIDIpO1xuICAgIGNvbnN0IGhhbGZOID0gbiAvIDI7XG4gICAgY29uc3QgdG90YWxSZWN0VyA9IGhhbGZOICogY2hvcmRXO1xuICAgIGNvbnN0IHN0YXJ0WCA9IGN4IC0gdG90YWxSZWN0VyAvIDI7XG4gICAgY29uc3QgcmVjdENlbnRlclkgPSBjeTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgICBjb25zdCBpc1RvcCA9IGkgJSAyID09PSAwO1xuICAgICAgY29uc3QgY2lyY2xlU3RhcnRBbmdsZSA9IC1NYXRoLlBJIC8gMiArIGkgKiBkVGhldGE7XG4gICAgICBjb25zdCBjaXJjbGVNaWRBbmdsZSA9IGNpcmNsZVN0YXJ0QW5nbGUgKyBkVGhldGEgLyAyO1xuXG4gICAgICAvLyBUYXJnZXQgcG9zaXRpb24gJiBvcmllbnRhdGlvbiBpbiB1bmZvbGRlZCBwYXJhbGxlbG9ncmFtL3JlY3RhbmdsZVxuICAgICAgY29uc3QgcGFpcklkeCA9IE1hdGguZmxvb3IoaSAvIDIpO1xuICAgICAgY29uc3QgdGFyZ2V0VGlwWCA9IGlzVG9wXG4gICAgICAgID8gc3RhcnRYICsgKHBhaXJJZHggKyAwLjUpICogY2hvcmRXXG4gICAgICAgIDogc3RhcnRYICsgKHBhaXJJZHggKyAxLjApICogY2hvcmRXO1xuICAgICAgY29uc3QgdGFyZ2V0VGlwWSA9IGlzVG9wID8gcmVjdENlbnRlclkgLSByUHggKiAwLjUgOiByZWN0Q2VudGVyWSArIHJQeCAqIDAuNTtcbiAgICAgIGNvbnN0IHRhcmdldE1pZEFuZ2xlID0gaXNUb3AgPyBNYXRoLlBJIC8gMiA6IC1NYXRoLlBJIC8gMjtcblxuICAgICAgLy8gSW50ZXJwb2xhdGUgdGlwIGFuZCBhbmdsZVxuICAgICAgY29uc3QgdGlwWCA9IFBoYXNlci5NYXRoLkxpbmVhcihjeCwgdGFyZ2V0VGlwWCwgdCk7XG4gICAgICBjb25zdCB0aXBZID0gUGhhc2VyLk1hdGguTGluZWFyKGN5LCB0YXJnZXRUaXBZLCB0KTtcbiAgICAgIGNvbnN0IGFuZ0RpZmYgPSBQaGFzZXIuTWF0aC5BbmdsZS5XcmFwKHRhcmdldE1pZEFuZ2xlIC0gY2lyY2xlTWlkQW5nbGUpO1xuICAgICAgY29uc3QgY3VyTWlkQW5nbGUgPSBjaXJjbGVNaWRBbmdsZSArIGFuZ0RpZmYgKiB0O1xuICAgICAgY29uc3QgYTAgPSBjdXJNaWRBbmdsZSAtIGRUaGV0YSAvIDI7XG4gICAgICBjb25zdCBhMSA9IGN1ck1pZEFuZ2xlICsgZFRoZXRhIC8gMjtcblxuICAgICAgLy8gRHJhdyB3ZWRnZSBwb2x5Z29uXG4gICAgICBjb25zdCBmaWxsQ29sID0gaXNUb3AgPyAweDM4OWVhOCA6IDB4ZDlhMTNiO1xuICAgICAgZy5maWxsU3R5bGUoZmlsbENvbCwgMC44OCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8odGlwWCwgdGlwWSk7XG4gICAgICBjb25zdCBhcmNTdGVwcyA9IDY7XG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8PSBhcmNTdGVwczsgcysrKSB7XG4gICAgICAgIGNvbnN0IGEgPSBhMCArIChhMSAtIGEwKSAqIChzIC8gYXJjU3RlcHMpO1xuICAgICAgICBnLmxpbmVUbyh0aXBYICsgTWF0aC5jb3MoYSkgKiByUHgsIHRpcFkgKyBNYXRoLnNpbihhKSAqIHJQeCk7XG4gICAgICB9XG4gICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgZy5maWxsUGF0aCgpO1xuXG4gICAgICBnLmxpbmVTdHlsZSgyLCAweGY4ZWVkOCwgMC44KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIENoYWxrIGxhYmVsc1xuICAgIGlmICh0IDwgMC40KSB7XG4gICAgICAvLyBDaXJjbGUgcmFkaXVzIGFubm90YXRpb25cbiAgICAgIGcubGluZVN0eWxlKDMsIDB4ZmZiODRkLCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4oY3gsIGN5LCBjeCArIHJQeCwgY3kpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmYwYzIsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgNCk7XG4gICAgICB0aGlzLmRyYXdMYWJlbChjeCArIHJQeCAqIDAuNSwgY3kgLSAxNiwgYHIgPSAke3N0YWdlLnRhcmdldFJ9IG1gLCAnI2ZmYjg0ZCcsIDE1KTtcbiAgICAgIHRoaXMuZHJhd0xhYmVsKFxuICAgICAgICBjeCxcbiAgICAgICAgY3kgKyByUHggKyAyNCxcbiAgICAgICAgYFNlY3RvcnM6ICR7bn0gd2VkZ2VzYCxcbiAgICAgICAgJyM2ZmUzZDQnLFxuICAgICAgICAxNFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gVW5mb2xkZWQgcmVjdGFuZ2xlIGRpbWVuc2lvbnMgKGJhc2UgXHUyMjQ4IFx1MDNDMHIsIGhlaWdodCA9IHIpXG4gICAgICBjb25zdCB0b3BZID0gcmVjdENlbnRlclkgLSByUHggKiAwLjU7XG4gICAgICBjb25zdCBib3RZID0gcmVjdENlbnRlclkgKyByUHggKiAwLjU7XG4gICAgICBjb25zdCByaWdodFggPSBzdGFydFggKyB0b3RhbFJlY3RXICsgY2hvcmRXICogMC41O1xuXG4gICAgICAvLyBCYXNlIGJyYWNrZXQgKGJvdHRvbSlcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4NmZlM2Q0LCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4oc3RhcnRYLCBib3RZICsgMTgsIHJpZ2h0WCwgYm90WSArIDE4KTtcbiAgICAgIGcubGluZUJldHdlZW4oc3RhcnRYLCBib3RZICsgMTAsIHN0YXJ0WCwgYm90WSArIDI0KTtcbiAgICAgIGcubGluZUJldHdlZW4ocmlnaHRYLCBib3RZICsgMTAsIHJpZ2h0WCwgYm90WSArIDI0KTtcbiAgICAgIHRoaXMuZHJhd0xhYmVsKFxuICAgICAgICAoc3RhcnRYICsgcmlnaHRYKSAqIDAuNSxcbiAgICAgICAgYm90WSArIDM4LFxuICAgICAgICBgYmFzZSBcdTIyNDggXHUwM0MwciA9IDMuMTQgXHUwMEQ3ICR7c3RhZ2UudGFyZ2V0Un0gPSAkeyhQSV9BUFBST1ggKiBzdGFnZS50YXJnZXRSKS50b0ZpeGVkKDIpfSBtYCxcbiAgICAgICAgJyM2ZmUzZDQnLFxuICAgICAgICAxNFxuICAgICAgKTtcblxuICAgICAgLy8gSGVpZ2h0IGJyYWNrZXQgKGxlZnQpXG4gICAgICBnLmxpbmVTdHlsZSgzLCAweGZmYjg0ZCwgMC45NSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHN0YXJ0WCAtIDE4LCB0b3BZLCBzdGFydFggLSAxOCwgYm90WSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHN0YXJ0WCAtIDI0LCB0b3BZLCBzdGFydFggLSAxMCwgdG9wWSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHN0YXJ0WCAtIDI0LCBib3RZLCBzdGFydFggLSAxMCwgYm90WSk7XG4gICAgICB0aGlzLmRyYXdMYWJlbChzdGFydFggLSA2MCwgcmVjdENlbnRlclksIGBoID0gclxcbj0gJHtzdGFnZS50YXJnZXRSfSBtYCwgJyNmZmI4NGQnLCAxNCk7XG5cbiAgICAgIHRoaXMuZHJhd0xhYmVsKFxuICAgICAgICBjeCxcbiAgICAgICAgdG9wWSAtIDI2LFxuICAgICAgICBgQXJlYSA9IGJhc2UgXHUwMEQ3IGhlaWdodCA9IChcdTAzQzByKSBcdTAwRDcgciA9IFx1MDNDMHJcdTAwQjJgLFxuICAgICAgICAnI2ZmZDk3ZCcsXG4gICAgICAgIDE1XG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2VtaWNpcmNsZVN0YWdlKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgc3RhZ2U6IFN0YWdlQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5ib2FyZFkgKyB0aGlzLmJvYXJkSCAqIDAuNTY7XG4gICAgY29uc3QgY3VyUiA9IHRoaXMuZ2V0Q3VycmVudFJhZGl1cygpO1xuICAgIGNvbnN0IGN1ckQgPSBjdXJSICogMjtcbiAgICBjb25zdCBweFBlclVuaXQgPSBNYXRoLm1pbih0aGlzLmJvYXJkSCAqIDAuMzIsIDExMCkgLyBzdGFnZS50YXJnZXRSO1xuICAgIGNvbnN0IHJQeCA9IFBoYXNlci5NYXRoLkNsYW1wKGN1clIgKiBweFBlclVuaXQsIDM1LCB0aGlzLmJvYXJkSCAqIDAuNDIpO1xuXG4gICAgY29uc3QgY3V0ID0gdGhpcy5zZW1pQ3V0VDtcblxuICAgIC8vIFRvcCBzZW1pY2lyY2xlIChjb3VydHlhcmQgZmxvd2VyYmVkKVxuICAgIGcuZmlsbFN0eWxlKDB4MmU4ZjdlLCAwLjgyKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcuYXJjKGN4LCBjeSwgclB4LCBNYXRoLlBJLCAwLCBmYWxzZSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAvLyBIaWdobGlnaHQgY3VydmVkIGFyYyBpbiBnb2xkXG4gICAgZy5saW5lU3R5bGUoNSwgMHhmZmQ5N2QsIDAuOTUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMoY3gsIGN5LCByUHgsIE1hdGguUEksIDAsIGZhbHNlKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEJvdHRvbSBoYWxmIHNsaWRlcyBhd2F5ICYgZmFkZXMgd2hlbiBjdXRcbiAgICBpZiAoY3V0IDwgMC45OCkge1xuICAgICAgY29uc3QgZHJvcFkgPSBjeSArIGN1dCAqIDk1O1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gY3V0O1xuICAgICAgZy5maWxsU3R5bGUoMHgyZThmN2UsIDAuNDIgKiBhbHBoYSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5hcmMoY3gsIGRyb3BZLCByUHgsIDAsIE1hdGguUEksIGZhbHNlKTtcbiAgICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgICBnLmZpbGxQYXRoKCk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweGY4ZWVkOCwgMC40NSAqIGFscGhhKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIFN0cmFpZ2h0IGRpYW1ldGVyIGVkZ2UgKGhpZ2hsaWdodGVkIGluIGJyaWdodCB0ZWFsISlcbiAgICBnLmxpbmVTdHlsZSg1LCAweDZmZTNkNCwgMC45NSk7XG4gICAgZy5saW5lQmV0d2VlbihjeCAtIHJQeCwgY3ksIGN4ICsgclB4LCBjeSk7XG5cbiAgICAvLyBSYWRpdXMgY2hhbGsgbGluZSB1cHdhcmRcbiAgICBnLmxpbmVTdHlsZSgzLCAweGZmYjg0ZCwgMC45KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGN4LCBjeSwgY3gsIGN5IC0gclB4KTtcbiAgICBnLmZpbGxTdHlsZSgweGZmZjBjMiwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgNCk7XG5cbiAgICBpZiAodGhpcy5lcnJvckZsYXNoVGltZXIgPiAwKSB7XG4gICAgICBnLmxpbmVTdHlsZSg1LCAweGZmNmI1YSwgTWF0aC5taW4oMSwgdGhpcy5lcnJvckZsYXNoVGltZXIpKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgclB4ICsgNik7XG4gICAgfVxuXG4gICAgLy8gTGFiZWxzXG4gICAgdGhpcy5kcmF3TGFiZWwoY3ggKyAzNCwgY3kgLSByUHggKiAwLjUsIGByID0gJHtjdXJSfSBtYCwgJyNmZmI4NGQnLCAxNCk7XG4gICAgdGhpcy5kcmF3TGFiZWwoY3gsIGN5ICsgMjIsIGBTdHJhaWdodCBFZGdlOiBkID0gJHtjdXJEfSBtYCwgJyM2ZmUzZDQnLCAxNSk7XG5cbiAgICBpZiAoY3V0ID4gMC41KSB7XG4gICAgICBjb25zdCBoYWxmQXJjID0gKDAuNSAqIFBJX0FQUFJPWCAqIGN1ckQpLnRvRml4ZWQoMSk7XG4gICAgICB0aGlzLmRyYXdMYWJlbChjeCwgY3kgLSByUHggLSAyMCwgYEN1cnZlZCBBcmMgPSBcdTAwQkRcdTAzQzBkID0gJHtoYWxmQXJjfSBtYCwgJyNmZmQ5N2QnLCAxNSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc2xpY2UnKSB7XG4gICAgICB0aGlzLmRyYXdMYWJlbChjeCwgY3kgLSByUHggLSAyMiwgJ1RhcCBoZXJlIG9yIEN1dCBTZW1pY2lyY2xlIScsICcjN2JlODllJywgMTUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyYXdMYWJlbChcbiAgICAgICAgY3gsXG4gICAgICAgIGN5IC0gclB4IC0gMjIsXG4gICAgICAgIGBUYXJnZXQ6IGQgPSAke3N0YWdlLnRhcmdldER9IG0gKHIgPSAke3N0YWdlLnRhcmdldFJ9IG0pYCxcbiAgICAgICAgJyNmOGVlZDgnLFxuICAgICAgICAxNFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbXBvc2l0ZVN0YWdlKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgc3RhZ2U6IFN0YWdlQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdFdVbml0cyA9IHN0YWdlLnJlY3RXID8/IDg7XG4gICAgY29uc3QgcmVjdEhVbml0cyA9IHN0YWdlLnJlY3RIID8/IDY7XG4gICAgY29uc3QgY3ggPSB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXICogMC40NjtcbiAgICBjb25zdCBjeSA9IHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjU4O1xuXG4gICAgY29uc3QgdW5pdFB4ID0gTWF0aC5taW4odGhpcy5ib2FyZFcgKiAwLjM0IC8gcmVjdFdVbml0cywgdGhpcy5ib2FyZEggKiAwLjM2IC8gcmVjdEhVbml0cywgMjgpO1xuICAgIGNvbnN0IHJ3ID0gcmVjdFdVbml0cyAqIHVuaXRQeDtcbiAgICBjb25zdCByaCA9IHJlY3RIVW5pdHMgKiB1bml0UHg7XG4gICAgY29uc3QgcnggPSBjeCAtIHJ3IC8gMjtcbiAgICBjb25zdCByeSA9IGN5IC0gcmggLyAyO1xuXG4gICAgLy8gU3RvbmUgY291cnR5YXJkIHJlY3RhbmdsZSAoOG0geCA2bSlcbiAgICBnLmZpbGxTdHlsZSgweDNhNGQ1YywgMC44OCk7XG4gICAgZy5maWxsUmVjdChyeCwgcnksIHJ3LCByaCk7XG4gICAgZy5saW5lU3R5bGUoMywgMHhmOGVlZDgsIDAuOSk7XG4gICAgZy5zdHJva2VSZWN0KHJ4LCByeSwgcncsIHJoKTtcblxuICAgIC8vIFN1YnRsZSBzdG9uZSBqb2ludHNcbiAgICBnLmxpbmVTdHlsZSgxLCAweGY4ZWVkOCwgMC4yMik7XG4gICAgZy5saW5lQmV0d2VlbihyeCArIHJ3ICogMC41LCByeSwgcnggKyBydyAqIDAuNSwgcnkgKyByaCk7XG4gICAgZy5saW5lQmV0d2VlbihyeCwgcnkgKyByaCAqIDAuNSwgcnggKyBydywgcnkgKyByaCAqIDAuNSk7XG5cbiAgICAvLyBTZW1pY2lyY2xlIGFyY2ggYXR0YWNoZXMgdG8gdGhlIFJJR0hUIHZlcnRpY2FsIGVkZ2UgKGxlbmd0aCA9IDYgbSwgc28gZCA9IDYgbSwgciA9IDMgbSlcbiAgICBjb25zdCBjdXJSID0gdGhpcy5nZXRDdXJyZW50UmFkaXVzKCk7XG4gICAgY29uc3QgYXJjaFJQeCA9IGN1clIgKiB1bml0UHg7XG4gICAgY29uc3Qgc25hcEdhcCA9ICgxIC0gdGhpcy5hcmNoU25hcFQpICogNzg7XG4gICAgY29uc3QgYXJjaENlbnRlclggPSByeCArIHJ3ICsgc25hcEdhcDtcbiAgICBjb25zdCBhcmNoQ2VudGVyWSA9IHJ5ICsgcmggLyAyO1xuXG4gICAgLy8gU2VtaWNpcmNsZSBhcmNoIGZhY2luZyByaWdodFxuICAgIGcuZmlsbFN0eWxlKDB4MmU4ZjdlLCAwLjg0KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcuYXJjKGFyY2hDZW50ZXJYLCBhcmNoQ2VudGVyWSwgYXJjaFJQeCwgLU1hdGguUEkgLyAyLCBNYXRoLlBJIC8gMiwgZmFsc2UpO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuXG4gICAgZy5saW5lU3R5bGUoNCwgMHhmZmQ5N2QsIDAuOTUpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gUmFkaXVzIGxpbmUgb24gYXJjaFxuICAgIGcubGluZVN0eWxlKDMsIDB4ZmZiODRkLCAwLjk1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGFyY2hDZW50ZXJYLCBhcmNoQ2VudGVyWSwgYXJjaENlbnRlclggKyBhcmNoUlB4LCBhcmNoQ2VudGVyWSk7XG4gICAgZy5maWxsU3R5bGUoMHhmZmYwYzIsIDEpO1xuICAgIGcuZmlsbENpcmNsZShhcmNoQ2VudGVyWCwgYXJjaENlbnRlclksIDQpO1xuXG4gICAgLy8gRGFzaGVkIGRpYW1ldGVyIGpvaW4gbGluZVxuICAgIGcubGluZVN0eWxlKDMsIDB4NmZlM2Q0LCAwLjkpO1xuICAgIGcubGluZUJldHdlZW4oYXJjaENlbnRlclgsIGFyY2hDZW50ZXJZIC0gYXJjaFJQeCwgYXJjaENlbnRlclgsIGFyY2hDZW50ZXJZICsgYXJjaFJQeCk7XG5cbiAgICBpZiAodGhpcy5lcnJvckZsYXNoVGltZXIgPiAwKSB7XG4gICAgICBnLmxpbmVTdHlsZSg1LCAweGZmNmI1YSwgTWF0aC5taW4oMSwgdGhpcy5lcnJvckZsYXNoVGltZXIpKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGFyY2hDZW50ZXJYLCBhcmNoQ2VudGVyWSwgYXJjaFJQeCArIDYpO1xuICAgIH1cblxuICAgIC8vIExhYmVsc1xuICAgIHRoaXMuZHJhd0xhYmVsKHJ4ICsgcncgKiAwLjUsIHJ5ICsgcmggKyAyMCwgYCR7cmVjdFdVbml0c30gbWAsICcjZjhlZWQ4JywgMTUpO1xuICAgIHRoaXMuZHJhd0xhYmVsKHJ4IC0gMjgsIHJ5ICsgcmggKiAwLjUsIGAke3JlY3RIVW5pdHN9IG1gLCAnIzZmZTNkNCcsIDE1KTtcbiAgICB0aGlzLmRyYXdMYWJlbChyeCArIHJ3ICogMC41LCByeSArIHJoICogMC41LCBgUmVjdFxcbiR7cmVjdFdVbml0c31cdTAwRDcke3JlY3RIVW5pdHN9ID0gNDggbVx1MDBCMmAsICcjZjhlZWQ4JywgMTMpO1xuICAgIHRoaXMuZHJhd0xhYmVsKFxuICAgICAgYXJjaENlbnRlclggKyBhcmNoUlB4ICogMC41NSxcbiAgICAgIGFyY2hDZW50ZXJZIC0gMTgsXG4gICAgICBgciA9ICR7Y3VyUn0gbWAsXG4gICAgICAnI2ZmYjg0ZCcsXG4gICAgICAxNFxuICAgICk7XG4gICAgdGhpcy5kcmF3TGFiZWwoXG4gICAgICBhcmNoQ2VudGVyWCArIGFyY2hSUHggKiAwLjUsXG4gICAgICBhcmNoQ2VudGVyWSArIGFyY2hSUHggKyAyMCxcbiAgICAgIGBkID0gJHtjdXJSICogMn0gbWAsXG4gICAgICAnIzZmZTNkNCcsXG4gICAgICAxNFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckR1YWxHZWFyU3RhZ2UoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCBzdGFnZTogU3RhZ2VDb25maWcpOiB2b2lkIHtcbiAgICBjb25zdCBjeSA9IHRoaXMuYm9hcmRZICsgdGhpcy5ib2FyZEggKiAwLjU0O1xuICAgIGNvbnN0IHgxID0gdGhpcy5ib2FyZFggKyB0aGlzLmJvYXJkVyAqIDAuMjg7XG4gICAgY29uc3QgeDIgPSB0aGlzLmJvYXJkWCArIHRoaXMuYm9hcmRXICogMC43MjtcblxuICAgIGNvbnN0IHVuaXRQeCA9IE1hdGgubWluKHRoaXMuYm9hcmRIICogMC4zNCwgMTE1KSAvIChzdGFnZS50YXJnZXRSMiA/PyA4KTtcbiAgICBjb25zdCByMVB4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy53aGVlbDFSICogdW5pdFB4LCAyOCwgdGhpcy5ib2FyZEggKiAwLjM2KTtcbiAgICBjb25zdCByMlB4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy53aGVlbDJSICogdW5pdFB4LCAyOCwgdGhpcy5ib2FyZEggKiAwLjQyKTtcblxuICAgIC8vIERyYXcgdGF1dCBzdGVhbXB1bmsgZHJpdmUgYmVsdCB0YW5nZW50IGxpbmVzIGJldHdlZW4gV2hlZWwgQSBhbmQgV2hlZWwgQlxuICAgIGcubGluZVN0eWxlKDYsIDB4OGI1YTJiLCAwLjk1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHgxLCBjeSAtIHIxUHgsIHgyLCBjeSAtIHIyUHgpO1xuICAgIGcubGluZUJldHdlZW4oeDEsIGN5ICsgcjFQeCwgeDIsIGN5ICsgcjJQeCk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhmZmQ5N2QsIDAuNzUpO1xuICAgIGcubGluZUJldHdlZW4oeDEsIGN5IC0gcjFQeCwgeDIsIGN5IC0gcjJQeCk7XG4gICAgZy5saW5lQmV0d2Vlbih4MSwgY3kgKyByMVB4LCB4MiwgY3kgKyByMlB4KTtcblxuICAgIC8vIFJvdGF0aW9uIGFuZ2xlcyBkdXJpbmcgY3JhbmsgKFdoZWVsIEEgPSAyIHR1cm5zLCBXaGVlbCBCID0gMSB0dXJuKVxuICAgIGNvbnN0IHR1cm5zQSA9IHRoaXMuY3JhbmtQcm9ncmVzcyAqIDI7XG4gICAgY29uc3QgdHVybnNCID0gdGhpcy5jcmFua1Byb2dyZXNzICogMTtcblxuICAgIHRoaXMud2hlZWxTcHJpdGUxXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgLnNldFBvc2l0aW9uKHgxLCBjeSlcbiAgICAgIC5zZXRTY2FsZSgocjFQeCAqIDIpIC8gV0hFRUxfT1BBUVVFX0RJQU1FVEVSKVxuICAgICAgLnNldFJvdGF0aW9uKHR1cm5zQSAqIE1hdGguUEkgKiAyKTtcblxuICAgIHRoaXMud2hlZWxTcHJpdGUyXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgLnNldFBvc2l0aW9uKHgyLCBjeSlcbiAgICAgIC5zZXRTY2FsZSgocjJQeCAqIDIpIC8gV0hFRUxfT1BBUVVFX0RJQU1FVEVSKVxuICAgICAgLnNldFJvdGF0aW9uKHR1cm5zQiAqIE1hdGguUEkgKiAyKTtcblxuICAgIC8vIFNlbGVjdGlvbiBoaWdobGlnaHQgcmluZ1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY2FsaWJyYXRlJykge1xuICAgICAgY29uc3Qgc2VsWCA9IHRoaXMuYWN0aXZlV2hlZWwgPT09IDEgPyB4MSA6IHgyO1xuICAgICAgY29uc3Qgc2VsUiA9IHRoaXMuYWN0aXZlV2hlZWwgPT09IDEgPyByMVB4IDogcjJQeDtcbiAgICAgIGcubGluZVN0eWxlKDQsIDB4ZmZkOTdkLCAwLjkpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoc2VsWCwgY3ksIHNlbFIgKyA4KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5lcnJvckZsYXNoVGltZXIgPiAwKSB7XG4gICAgICBnLmxpbmVTdHlsZSg1LCAweGZmNmI1YSwgTWF0aC5taW4oMSwgdGhpcy5lcnJvckZsYXNoVGltZXIpKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHgxLCBjeSwgcjFQeCArIDYpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoeDIsIGN5LCByMlB4ICsgNik7XG4gICAgfVxuXG4gICAgLy8gUmFkaXVzIGNoYWxrIG92ZXJsYXlzIG9uIGJvdGggd2hlZWxzXG4gICAgZy5saW5lU3R5bGUoMywgMHhmZmI4NGQsIDAuOTUpO1xuICAgIGcubGluZUJldHdlZW4oeDEsIGN5LCB4MSArIHIxUHgsIGN5KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHgyLCBjeSwgeDIgKyByMlB4LCBjeSk7XG5cbiAgICBjb25zdCBjMSA9ICgyICogUElfQVBQUk9YICogdGhpcy53aGVlbDFSKS50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IGMyID0gKDIgKiBQSV9BUFBST1ggKiB0aGlzLndoZWVsMlIpLnRvRml4ZWQoMik7XG5cbiAgICB0aGlzLmRyYXdMYWJlbCh4MSwgY3kgLSByMVB4IC0gMjQsIGBXaGVlbCBBIChCcmFzcylgLCAnI2ZmZDk3ZCcsIDE0KTtcbiAgICB0aGlzLmRyYXdMYWJlbCh4MSwgY3kgKyByMVB4ICsgMjIsIGByXHUyMDgxPSR7dGhpcy53aGVlbDFSfSAgZFx1MjA4MT0ke3RoaXMud2hlZWwxUiAqIDJ9ICBDXHUyMDgxPSR7YzF9YCwgJyNmOGVlZDgnLCAxMyk7XG5cbiAgICB0aGlzLmRyYXdMYWJlbCh4MiwgY3kgLSByMlB4IC0gMjQsIGBXaGVlbCBCIChDb3BwZXIpYCwgJyNmZmI4OGMnLCAxNCk7XG4gICAgdGhpcy5kcmF3TGFiZWwoeDIsIGN5ICsgcjJQeCArIDIyLCBgclx1MjA4Mj0ke3RoaXMud2hlZWwyUn0gIGRcdTIwODI9JHt0aGlzLndoZWVsMlIgKiAyfSAgQ1x1MjA4Mj0ke2MyfWAsICcjZjhlZWQ4JywgMTMpO1xuXG4gICAgLy8gR2VhciByYXRpbyBiYWRnZSBpbiBtaWRkbGVcbiAgICBjb25zdCByYXRpbyA9ICh0aGlzLndoZWVsMlIgLyBNYXRoLm1heCgwLjUsIHRoaXMud2hlZWwxUikpLnRvRml4ZWQoMik7XG4gICAgY29uc3QgbWlkWCA9ICh4MSArIHgyKSAqIDAuNTtcbiAgICB0aGlzLmRyYXdMYWJlbChcbiAgICAgIG1pZFgsXG4gICAgICB0aGlzLmJvYXJkWSArIDI2LFxuICAgICAgdGhpcy5waGFzZSA9PT0gJ2NyYW5rJyB8fCB0aGlzLnBoYXNlID09PSAnY29tcGxldGUnXG4gICAgICAgID8gYFR1cm5zIFx1MjAxNCBBOiAke3R1cm5zQS50b0ZpeGVkKDEpfVx1MDBENyAgfCAgQjogJHt0dXJuc0IudG9GaXhlZCgxKX1cdTAwRDdgXG4gICAgICAgIDogYEdlYXIgUmF0aW8gQ1x1MjA4MjpDXHUyMDgxID0gJHtyYXRpb30gOiAxICAoVGFyZ2V0IDIuMDAgOiAxKWAsXG4gICAgICBNYXRoLmFicyhOdW1iZXIocmF0aW8pIC0gMikgPCAwLjAxID8gJyM3YmU4OWUnIDogJyM2ZmUzZDQnLFxuICAgICAgMTRcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R2Z4O1xuICAgIGZ4LmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCByYXRpbyA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgcC5hbHBoYSAqIHJhdGlvKTtcbiAgICAgIGZ4LmZpbGxTdHlsZShwLmNvbG9yLCBhKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIChwLmtpbmQgPT09ICd3YXRlcicgPyAwLjUgKyByYXRpbyAqIDAuNiA6IDEpKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtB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USxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQzVELGdCQUFNLGNBQWMsR0FBRyxhQUFhLENBQUM7QUFBQSxRQUN2QyxXQUFXLEVBQUUsUUFBUSxlQUFlLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ2xFLGdCQUFNLGNBQWMsR0FBRyxhQUFhLENBQUM7QUFBQSxRQUN2QyxXQUFXLEVBQUUsUUFBUSxTQUFTO0FBQzVCLGdCQUFNLGtCQUFrQjtBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUFBLElBQ0YsQ0FBQztBQUdELFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsS0FBSztBQUFBLElBQ2YsQ0FBQztBQUdELFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUN4RCxTQUFHLGVBQWU7QUFBQSxJQUNwQixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPLE1BQU0sZUFBZTtBQUFBLE1BQzVCLElBQUksU0FBdUI7QUFDekIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sZUFBZSxFQUFFO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFjO0FBQ1osYUFBSyxNQUFNLE1BQU0sZUFBZTtBQUFBLE1BQ2xDO0FBQUEsTUFDQSxTQUFlO0FBQ2IsYUFBSyxNQUFNLE9BQU8sZUFBZTtBQUFBLE1BQ25DO0FBQUEsTUFDQSxZQUFrQjtBQUNoQixvQkFBWTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLFVBQVUsT0FBcUI7QUFDN0IsMEJBQWtCO0FBQ2xCLHdCQUFnQixVQUFVLElBQUksUUFBUTtBQUN0QyxnQkFBUSxVQUFVLE9BQU8sTUFBTTtBQUMvQixZQUFJLE1BQU0sZUFBZSxFQUFFLFdBQVcsV0FBVztBQUMvQyxnQkFBTSxVQUFVO0FBQUEsUUFDbEI7QUFDQSxjQUFNLFVBQVUsT0FBTyxJQUFJO0FBQUEsTUFDN0I7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
