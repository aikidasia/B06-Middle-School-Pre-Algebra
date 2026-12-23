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

  // ../tmp/pf-build-phaser-shim-zUBbB7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-zUBbB7/phaser-global-shim.cjs"(exports, module) {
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

  // src/math/missions.ts
  function cleanFloat(n) {
    if (!Number.isFinite(n) || Math.abs(n) < 1e-12) return 0;
    return Number(n.toPrecision(8));
  }
  function isNormalizedCoeff(coeff) {
    const a = Math.abs(cleanFloat(coeff));
    return a >= 1 - 1e-9 && a < 10 - 1e-9;
  }
  function normalizeSci(coeff, exp) {
    let c = cleanFloat(coeff);
    let e = Math.round(exp);
    if (c === 0) return { coeff: 0, exp: 0 };
    while (Math.abs(c) >= 10 - 1e-9) {
      c = cleanFloat(c / 10);
      e += 1;
    }
    while (Math.abs(c) < 1 - 1e-9) {
      c = cleanFloat(c * 10);
      e -= 1;
    }
    return { coeff: cleanFloat(c), exp: e };
  }
  function shiftSci(coeff, exp, dir) {
    if (dir === 1) {
      return { coeff: cleanFloat(coeff / 10), exp: exp + 1 };
    }
    return { coeff: cleanFloat(coeff * 10), exp: exp - 1 };
  }
  function formatCoeff(n) {
    const c = cleanFloat(n);
    if (c === 0) return "0";
    if (Math.abs(c) >= 1e9 || Math.abs(c) < 1e-6) {
      return c.toPrecision(4);
    }
    const str = c.toFixed(6).replace(/\.?0+$/, "");
    return str === "-0" ? "0" : str;
  }
  function formatExpanded(n) {
    const c = cleanFloat(n);
    if (Math.abs(c) >= 1e3) {
      return c.toLocaleString("en-US", { maximumFractionDigits: 4 });
    }
    return formatCoeff(c);
  }
  function isEquivalentSci(a, b, relTol = 1e-3) {
    const na = normalizeSci(a.coeff, a.exp);
    const nb = normalizeSci(b.coeff, b.exp);
    if (na.coeff === 0 && nb.coeff === 0) return true;
    if (na.exp !== nb.exp) return false;
    return Math.abs(na.coeff - nb.coeff) <= Math.max(relTol * Math.abs(nb.coeff), 1e-4);
  }
  var EXPEDITION_MISSIONS = [
    // TIER 1: NORMALIZATION
    {
      id: 1,
      tier: 1,
      type: "normalize",
      scale: "telescope",
      specimen: "spec_exoplanet",
      title: "Orbital Relay Calibration",
      description: "Shift the decimal so the leading coefficient sits in [1, 10) to sharpen the radio telescope.",
      unit: "m",
      termA: { coeff: 45, exp: 6 },
      target: { coeff: 4.5, exp: 7 }
    },
    {
      id: 2,
      tier: 1,
      type: "normalize",
      scale: "microscope",
      specimen: "spec_virus",
      title: "Viral Capsid Focus",
      description: "The electron microscope lens is blurred. Re-index the capsid diameter into [1, 10).",
      unit: "m",
      termA: { coeff: 0.032, exp: -5 },
      target: { coeff: 3.2, exp: -7 }
    },
    {
      id: 3,
      tier: 1,
      type: "normalize",
      scale: "telescope",
      specimen: "spec_pulsar",
      title: "Lunar Laser Telemetry",
      description: "Convert this raw standard-form range into normalized scientific notation.",
      unit: "m",
      termA: { coeff: 384e4, exp: 0 },
      showExpandedA: true,
      target: { coeff: 3.84, exp: 6 }
    },
    // TIER 2: MULTIPLY & DIVIDE ACROSS EXTREME SCALES
    {
      id: 4,
      tier: 2,
      type: "multiply",
      scale: "microscope",
      specimen: "spec_dna",
      title: "Nanotube Array Span",
      description: "Multiply the strand count by a single viral diameter, then normalize the result into [1, 10).",
      unit: "m",
      termA: { coeff: 4, exp: 3 },
      termB: { coeff: 3.5, exp: -8 },
      target: { coeff: 1.4, exp: -4 }
    },
    {
      id: 5,
      tier: 2,
      type: "multiply",
      scale: "telescope",
      specimen: "spec_pulsar",
      title: "Pulsar Signal Reach",
      description: "Multiply signal duration by light speed to find total distance. Re-index if coefficient \u2265 10.",
      unit: "m",
      termA: { coeff: 6, exp: 4 },
      termB: { coeff: 3, exp: 8 },
      target: { coeff: 1.8, exp: 13 }
    },
    {
      id: 6,
      tier: 2,
      type: "divide",
      scale: "microscope",
      specimen: "spec_virus",
      title: "Capillary Virus Count",
      description: "Divide the capillary diameter by one viral diameter to find how many fit side-by-side.",
      unit: "\xD7",
      termA: { coeff: 8.4, exp: -5 },
      termB: { coeff: 2.1, exp: -8 },
      target: { coeff: 4, exp: 3 }
    },
    {
      id: 7,
      tier: 2,
      type: "divide",
      scale: "telescope",
      specimen: "spec_exoplanet",
      title: "Cosmic-to-Nano Scale Ratio",
      description: "Compare a planetary orbit (10\xB9\xB9 m) against a viral diameter (10\u207B\u2078 m) by dividing.",
      unit: "\xD7",
      termA: { coeff: 9.6, exp: 11 },
      termB: { coeff: 3.2, exp: -8 },
      target: { coeff: 3, exp: 19 }
    },
    // TIER 3: ADD & SUBTRACT WITH EXPONENT ALIGNMENT
    {
      id: 8,
      tier: 3,
      type: "add",
      scale: "telescope",
      specimen: "spec_exoplanet",
      title: "Twin Probe Trajectory",
      description: "Align Term B to match 10\u2077 first, then add the two orbital legs together.",
      unit: "m",
      termA: { coeff: 4.2, exp: 7 },
      termB: { coeff: 3.5, exp: 6 },
      target: { coeff: 4.55, exp: 7 }
    },
    {
      id: 9,
      tier: 3,
      type: "add",
      scale: "microscope",
      specimen: "spec_dna",
      title: "DNA-Nanotube Bridge",
      description: "Align exponents to 10\u207B\u2077, add the segments, then re-index the sum into [1, 10).",
      unit: "m",
      termA: { coeff: 9.4, exp: -7 },
      termB: { coeff: 8, exp: -8 },
      target: { coeff: 1.02, exp: -6 }
    },
    {
      id: 10,
      tier: 3,
      type: "subtract",
      scale: "telescope",
      specimen: "spec_pulsar",
      title: "Perihelion Orbit Delta",
      description: "Align Term B to 10\xB9\xB9, then subtract to find the exoplanet orbit correction.",
      unit: "m",
      termA: { coeff: 6.2, exp: 11 },
      termB: { coeff: 8, exp: 10 },
      target: { coeff: 5.4, exp: 11 }
    }
  ];
  var ENDLESS_COSMIC_SPECIMENS = ["spec_exoplanet", "spec_pulsar"];
  var ENDLESS_NANO_SPECIMENS = ["spec_virus", "spec_dna"];
  function generateEndlessMission(missionNumber) {
    const scale = missionNumber % 2 === 1 ? "telescope" : "microscope";
    const specimenPool = scale === "telescope" ? ENDLESS_COSMIC_SPECIMENS : ENDLESS_NANO_SPECIMENS;
    const specimen = specimenPool[missionNumber % specimenPool.length];
    const kinds = [
      "normalize",
      "multiply",
      "divide",
      "add",
      "subtract"
    ];
    const type = kinds[(missionNumber - 1) % kinds.length];
    const baseExp = scale === "telescope" ? 6 + missionNumber * 3 % 9 : -9 + missionNumber * 2 % 4;
    if (type === "normalize") {
      const baseCoeff = cleanFloat(1.2 + missionNumber * 1.7 % 7.5);
      const shiftSteps = missionNumber % 3 === 0 ? -2 : 2;
      const rawCoeff = cleanFloat(baseCoeff * Math.pow(10, shiftSteps));
      const rawExp = baseExp - shiftSteps;
      return {
        id: missionNumber,
        tier: 1,
        type: "normalize",
        scale,
        specimen,
        title: scale === "telescope" ? `Deep-Space Sweep #${missionNumber}` : `Nano Scan #${missionNumber}`,
        description: "Re-index the blurred measurement so the leading coefficient lies in [1, 10).",
        unit: "m",
        termA: { coeff: rawCoeff, exp: rawExp },
        target: normalizeSci(rawCoeff, rawExp)
      };
    }
    if (type === "multiply") {
      const a12 = [2, 2.5, 3, 4, 5, 6, 8][missionNumber % 7];
      const a22 = [1.5, 2, 2.5, 3, 4, 4.5][(missionNumber + 2) % 6];
      const e12 = baseExp;
      const e22 = scale === "telescope" ? 3 + missionNumber % 4 : -3 - missionNumber % 3;
      const target2 = normalizeSci(a12 * a22, e12 + e22);
      return {
        id: missionNumber,
        tier: 2,
        type: "multiply",
        scale,
        specimen,
        title: scale === "telescope" ? `Orbital Array #${missionNumber}` : `Molecular Cluster #${missionNumber}`,
        description: "Multiply the measurements and normalize the product into [1, 10).",
        unit: "m",
        termA: { coeff: a12, exp: e12 },
        termB: { coeff: a22, exp: e22 },
        target: target2
      };
    }
    if (type === "divide") {
      const quotient = [2, 2.5, 3, 4, 5, 6][missionNumber % 6];
      const divisor = [1.2, 1.5, 2, 2.4, 3][(missionNumber + 1) % 5];
      const rawA = normalizeSci(quotient * divisor, baseExp);
      const eB = scale === "telescope" ? baseExp - 5 : baseExp - 3;
      const target2 = normalizeSci(rawA.coeff / divisor, rawA.exp - eB);
      return {
        id: missionNumber,
        tier: 2,
        type: "divide",
        scale,
        specimen,
        title: `Scale Ratio Check #${missionNumber}`,
        description: "Divide Term A by Term B and normalize the quotient into [1, 10).",
        unit: "\xD7",
        termA: rawA,
        termB: { coeff: divisor, exp: eB },
        target: target2
      };
    }
    if (type === "add") {
      const a12 = [3.5, 5.4, 7.8, 8.6, 9.2][missionNumber % 5];
      const a22 = [4, 6, 8, 5, 9][(missionNumber + 1) % 5];
      const e12 = baseExp;
      const e22 = baseExp - 1;
      const target2 = normalizeSci(a12 + a22 / 10, e12);
      return {
        id: missionNumber,
        tier: 3,
        type: "add",
        scale,
        specimen,
        title: `Aligned Sum #${missionNumber}`,
        description: "Align Term B to match Term A\u2019s power of 10, then add and normalize.",
        unit: "m",
        termA: { coeff: a12, exp: e12 },
        termB: { coeff: a22, exp: e22 },
        target: target2
      };
    }
    const a1 = [5.2, 6.4, 7.5, 8.2, 9.1][missionNumber % 5];
    const a2 = [4, 6, 5, 7, 8][(missionNumber + 2) % 5];
    const e1 = baseExp;
    const e2 = baseExp - 1;
    const target = normalizeSci(a1 - a2 / 10, e1);
    return {
      id: missionNumber,
      tier: 3,
      type: "subtract",
      scale,
      specimen,
      title: `Aligned Delta #${missionNumber}`,
      description: "Align Term B to match Term A\u2019s power of 10, then subtract and normalize.",
      unit: "m",
      termA: { coeff: a1, exp: e1 },
      termB: { coeff: a2, exp: e2 },
      target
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
    bgm: "assets/audio/bgm_observatory.mp3",
    dial: "assets/audio/sfx_dial.wav",
    shift: "assets/audio/sfx_shift.wav",
    focusLock: "assets/audio/sfx_focus_lock.wav",
    blurWarn: "assets/audio/sfx_blur_warn.wav",
    error: "assets/audio/sfx_error.wav",
    switchMode: "assets/audio/sfx_switch.wav",
    levelUp: "assets/audio/sfx_level_up.wav"
  };
  var ObservatoryAudio = class {
    mgr;
    loadingStarted = false;
    tracksReady = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "mdo_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async unlockAndStart() {
      try {
        await this.mgr.unlock();
        if (!this.loadingStarted) {
          this.loadingStarted = true;
          await this.mgr.load(TRACKS);
          this.tracksReady = true;
        }
        if (this.tracksReady && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    playDial() {
      if (!this.tracksReady) return;
      this.mgr.playSfx("dial", { volume: 0.55, jitter: 0.05 });
    }
    playShift(dir) {
      if (!this.tracksReady) return;
      this.mgr.playSfx("shift", { volume: 0.65, rate: dir === 1 ? 1.08 : 0.92 });
    }
    playFocusLock(multiplier) {
      if (!this.tracksReady) return;
      const rate = Math.min(1.28, 0.96 + multiplier * 0.06);
      this.mgr.playSfx("focusLock", { volume: 0.8, rate });
    }
    playBlurWarn() {
      if (!this.tracksReady) return;
      this.mgr.playSfx("blurWarn", { volume: 0.6, minGapMs: 260 });
    }
    playError() {
      if (!this.tracksReady) return;
      this.mgr.playSfx("error", { volume: 0.65 });
    }
    playSwitch() {
      if (!this.tracksReady) return;
      this.mgr.playSfx("switchMode", { volume: 0.6 });
    }
    playLevelUp() {
      if (!this.tracksReady) return;
      this.mgr.playSfx("levelUp", { volume: 0.85 });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/ObservatoryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ObservatoryScene = class extends import_phaser.default.Scene {
    bgTelescope;
    bgMicroscope;
    vignetteGfx;
    particleGfx;
    ringGfx;
    burstGfx;
    specimenMain;
    specimenGhosts = [];
    stars = [];
    bursts = [];
    // Visual state driven by controller
    scaleMode = "telescope";
    targetScopeAlpha = 0;
    // 0 = telescope, 1 = microscope
    currentScopeAlpha = 0;
    currentSpecimen = "spec_exoplanet";
    targetBlur = 0;
    // 0 = crisp, 1 = heavily blurred
    currentBlur = 0;
    focusMultiplier = 1;
    isPlayingLayout = false;
    // Aperture geometry
    apertureX = 360;
    apertureY = 360;
    targetApertureX = 360;
    targetApertureY = 360;
    apertureRadius = 175;
    // Animation timers
    simTime = 0;
    ringAngleA = 0;
    ringAngleB = 0;
    pulseRingRadius = 0;
    pulseRingAlpha = 0;
    pulseRingColor = 3729663;
    specimenScalePop = 1;
    // Drag-to-rotate optical dial state
    isDraggingDial = false;
    dragStartAngle = 0;
    dragAccum = 0;
    onDialStepCallback = null;
    onReadyCallback = null;
    resizeHandler = null;
    constructor() {
      super({ key: "ObservatoryScene" });
    }
    setCallbacks(opts) {
      this.onDialStepCallback = opts.onDialStep;
      this.onReadyCallback = opts.onReady;
    }
    preload() {
      this.load.image("bg_telescope", "assets/backgrounds/bg_telescope.png");
      this.load.image("bg_microscope", "assets/backgrounds/bg_microscope.png");
      this.load.image("spec_exoplanet", "assets/sprites/spec_exoplanet.png");
      this.load.image("spec_pulsar", "assets/sprites/spec_pulsar.png");
      this.load.image("spec_virus", "assets/sprites/spec_virus.png");
      this.load.image("spec_dna", "assets/sprites/spec_dna.png");
    }
    create() {
      this.stars = [];
      this.bursts = [];
      this.specimenGhosts = [];
      this.simTime = 0;
      this.isDraggingDial = false;
      this.dragStartAngle = 0;
      this.dragAccum = 0;
      this.targetBlur = 0;
      this.currentBlur = 0;
      this.pulseRingAlpha = 0;
      this.specimenScalePop = 1;
      this.bgTelescope = this.add.image(0, 0, "bg_telescope").setOrigin(0.5);
      this.bgMicroscope = this.add.image(0, 0, "bg_microscope").setOrigin(0.5).setAlpha(0);
      this.vignetteGfx = this.add.graphics();
      this.particleGfx = this.add.graphics();
      for (let i = 0; i < 4; i++) {
        const g = this.add.image(0, 0, this.currentSpecimen).setOrigin(0.5).setAlpha(0);
        this.specimenGhosts.push(g);
      }
      this.specimenMain = this.add.image(0, 0, this.currentSpecimen).setOrigin(0.5);
      this.ringGfx = this.add.graphics();
      this.burstGfx = this.add.graphics();
      this.initAmbientParticles();
      this.layout(true);
      this.input.on("pointerdown", (pointer) => {
        const dist = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, this.apertureX, this.apertureY);
        if (this.isPlayingLayout && dist <= this.apertureRadius * 1.28) {
          this.isDraggingDial = true;
          this.dragStartAngle = Math.atan2(pointer.y - this.apertureY, pointer.x - this.apertureX);
          this.dragAccum = 0;
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.isDraggingDial || !pointer.isDown) return;
        const angle = Math.atan2(pointer.y - this.apertureY, pointer.x - this.apertureX);
        let delta = angle - this.dragStartAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        this.dragStartAngle = angle;
        this.dragAccum += delta;
        this.ringAngleA += delta * 0.8;
        const stepRad = 0.42;
        if (this.dragAccum >= stepRad) {
          this.dragAccum -= stepRad;
          this.onDialStepCallback?.(1);
        } else if (this.dragAccum <= -stepRad) {
          this.dragAccum += stepRad;
          this.onDialStepCallback?.(-1);
        }
      });
      this.input.on("pointerup", () => {
        this.isDraggingDial = false;
      });
      this.resizeHandler = () => this.layout(false);
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = null;
        }
      });
      this.onReadyCallback?.();
    }
    initAmbientParticles() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      this.stars = [];
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 14,
          vy: -4 - Math.random() * 12,
          r: 1.2 + Math.random() * 2.4,
          alpha: 0.25 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    setVisualState(opts) {
      this.scaleMode = opts.scaleMode;
      this.targetScopeAlpha = opts.scaleMode === "microscope" ? 1 : 0;
      this.targetBlur = import_phaser.default.Math.Clamp(opts.blurAmount, 0, 1);
      this.focusMultiplier = Math.max(1, opts.multiplier);
      const layoutChanged = this.isPlayingLayout !== opts.isPlaying;
      this.isPlayingLayout = opts.isPlaying;
      if (layoutChanged) {
        this.layout(false);
      }
      if (this.currentSpecimen !== opts.specimen && this.specimenMain) {
        this.currentSpecimen = opts.specimen;
        this.specimenMain.setTexture(opts.specimen);
        for (const g of this.specimenGhosts) {
          g.setTexture(opts.specimen);
        }
        this.specimenScalePop = 0.72;
      }
    }
    triggerFocusLockEffect() {
      this.pulseRingRadius = this.apertureRadius * 0.45;
      this.pulseRingAlpha = 1;
      this.pulseRingColor = this.scaleMode === "telescope" ? 3729663 : 2290628;
      this.specimenScalePop = 1.14;
      const count = 24 + this.focusMultiplier * 6;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.18;
        const spd = 95 + Math.random() * 185;
        this.bursts.push({
          x: this.apertureX + Math.cos(ang) * this.apertureRadius * 0.5,
          y: this.apertureY + Math.sin(ang) * this.apertureRadius * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.4,
          r: 2 + Math.random() * 3.5,
          color: i % 3 === 0 ? 16762967 : this.pulseRingColor
        });
      }
    }
    triggerDialPulse(dir) {
      this.ringAngleA += dir * 0.24;
      this.ringAngleB -= dir * 0.16;
      this.pulseRingRadius = this.apertureRadius * 0.82;
      this.pulseRingAlpha = 0.45;
      this.pulseRingColor = this.targetBlur > 0.05 ? 16755259 : 3470773;
    }
    layout(immediate) {
      const w = this.scale.width;
      const h = this.scale.height;
      if (!w || !h || !this.bgTelescope) return;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgTelescope.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.bgMicroscope.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const isPortrait = h > w && w < 640;
      if (!this.isPlayingLayout) {
        this.targetApertureX = w * 0.5;
        this.targetApertureY = h * 0.5;
        this.apertureRadius = Math.min(w, h) * 0.32;
      } else if (isPortrait) {
        this.targetApertureX = w * 0.5;
        this.targetApertureY = h * 0.24;
        this.apertureRadius = Math.min(w * 0.28, h * 0.15);
      } else {
        const consoleW = Math.min(460, w * 0.48) + 28;
        const openW = Math.max(200, w - consoleW);
        this.targetApertureX = openW * 0.5;
        this.targetApertureY = h * 0.52;
        this.apertureRadius = Math.min(openW * 0.37, (h - 90) * 0.38, 205);
      }
      if (immediate) {
        this.apertureX = this.targetApertureX;
        this.apertureY = this.targetApertureY;
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSim(dt);
    }
    stepSim(dt) {
      if (!this.bgTelescope || !this.specimenMain) return;
      this.simTime += dt;
      const lerp = Math.min(1, dt * 8);
      this.apertureX += (this.targetApertureX - this.apertureX) * lerp;
      this.apertureY += (this.targetApertureY - this.apertureY) * lerp;
      this.currentScopeAlpha += (this.targetScopeAlpha - this.currentScopeAlpha) * Math.min(1, dt * 6);
      this.currentBlur += (this.targetBlur - this.currentBlur) * Math.min(1, dt * 9);
      this.specimenScalePop += (1 - this.specimenScalePop) * Math.min(1, dt * 7);
      this.bgMicroscope.setAlpha(this.currentScopeAlpha);
      this.bgTelescope.setAlpha(1 - this.currentScopeAlpha * 0.85);
      const speedBoost = 1 + (this.focusMultiplier - 1) * 0.45;
      this.ringAngleA += dt * 0.14 * speedBoost;
      this.ringAngleB -= dt * 0.22 * speedBoost;
      this.updateParticles(dt);
      this.renderSpecimen();
      this.renderOpticalRings();
      this.renderBursts(dt);
    }
    updateParticles(dt) {
      const w = this.scale.width;
      const h = this.scale.height;
      this.particleGfx.clear();
      const pColor = this.scaleMode === "telescope" ? 9170687 : 6488020;
      for (const s of this.stars) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y < -10) s.y = h + 10;
        if (s.x < -10) s.x = w + 10;
        if (s.x > w + 10) s.x = -10;
        const tw = 0.55 + 0.45 * Math.sin(this.simTime * 2.2 + s.phase);
        this.particleGfx.fillStyle(pColor, s.alpha * tw);
        this.particleGfx.fillCircle(s.x, s.y, s.r);
      }
    }
    renderSpecimen() {
      const maxDim = Math.max(this.specimenMain.width, this.specimenMain.height, 1);
      const targetSize = this.apertureRadius * 1.18 * this.specimenScalePop;
      const baseScale = targetSize / maxDim;
      const bobY = Math.sin(this.simTime * 1.6) * 5;
      const swayRot = Math.sin(this.simTime * 0.9) * 0.05;
      const cx = this.apertureX;
      const cy = this.apertureY + bobY;
      const blur = this.currentBlur;
      this.specimenMain.setPosition(cx, cy).setScale(baseScale * (1 + blur * 0.08)).setRotation(swayRot).setAlpha(1 - blur * 0.48);
      const spread = blur * 22;
      const ghostColors = [3729663, 16755259, 8084735, 3729663];
      const jitter = blur > 0.05 ? Math.sin(this.simTime * 11) * blur * 2.2 : 0;
      for (let i = 0; i < this.specimenGhosts.length; i++) {
        const g = this.specimenGhosts[i];
        if (blur < 0.02) {
          g.setAlpha(0);
          continue;
        }
        const ang = Math.PI * 0.5 * i + this.simTime * 0.65;
        g.setPosition(cx + Math.cos(ang) * (spread + jitter), cy + Math.sin(ang) * (spread + jitter)).setScale(baseScale * (1 + blur * 0.14)).setRotation(swayRot).setTint(ghostColors[i]).setAlpha(blur * 0.34);
      }
    }
    renderOpticalRings() {
      const g = this.ringGfx;
      g.clear();
      this.vignetteGfx.clear();
      const cx = this.apertureX;
      const cy = this.apertureY;
      const R = this.apertureRadius;
      const blur = this.currentBlur;
      const primaryColor = this.scaleMode === "telescope" ? 3729663 : 2290628;
      const activeColor = blur > 0.08 ? 16755259 : primaryColor;
      const energyGlow = 0.25 + (this.focusMultiplier - 1) * 0.16;
      this.vignetteGfx.fillStyle(133140, 0.46);
      this.vignetteGfx.fillCircle(cx, cy, R * 1.05);
      g.lineStyle(2 + this.focusMultiplier * 0.7, activeColor, 0.18 + energyGlow * 0.45);
      g.strokeCircle(cx, cy, R * 1.12);
      g.lineStyle(2, activeColor, 0.72);
      g.strokeCircle(cx, cy, R);
      const ticks = 36;
      for (let i = 0; i < ticks; i++) {
        const a = this.ringAngleA + Math.PI * 2 * i / ticks;
        const major = i % 3 === 0;
        const inner = major ? R * 0.91 : R * 0.955;
        const outer = major ? R * 1.04 : R * 1.01;
        g.lineStyle(major ? 2.2 : 1.1, major ? activeColor : 9679820, major ? 0.85 : 0.42);
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        g.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        g.strokePath();
      }
      const arcCount = Math.min(4, 2 + Math.floor(this.focusMultiplier / 2));
      for (let i = 0; i < arcCount; i++) {
        const start = this.ringAngleB + Math.PI * 2 * i / arcCount;
        const end = start + Math.PI * 0.32;
        g.lineStyle(3, i % 2 === 0 ? activeColor : 16762967, 0.65);
        g.beginPath();
        g.arc(cx, cy, R * 0.84, start, end, false);
        g.strokePath();
      }
      const crossIn = R * 0.68;
      const crossOut = R * 0.78;
      g.lineStyle(1.8, activeColor, 0.6);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI * 0.5 * k;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * crossIn, cy + Math.sin(a) * crossIn);
        g.lineTo(cx + Math.cos(a) * crossOut, cy + Math.sin(a) * crossOut);
        g.strokePath();
      }
      if (blur > 0.05) {
        const pulse = 0.5 + 0.5 * Math.sin(this.simTime * 5.5);
        g.fillStyle(16755259, blur * 0.08 * (0.7 + pulse * 0.3));
        g.fillCircle(cx, cy, R * 0.96);
        g.lineStyle(2.5, 16755259, blur * (0.45 + pulse * 0.35));
        g.strokeCircle(cx, cy, R * (0.94 + pulse * 0.03));
      }
    }
    renderBursts(dt) {
      const g = this.burstGfx;
      g.clear();
      if (this.pulseRingAlpha > 0.01) {
        this.pulseRingRadius += dt * 260;
        this.pulseRingAlpha = Math.max(0, this.pulseRingAlpha - dt * 1.8);
        g.lineStyle(3, this.pulseRingColor, this.pulseRingAlpha);
        g.strokeCircle(this.apertureX, this.apertureY, this.pulseRingRadius);
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const p = this.bursts[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.bursts.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        const a = 1 - p.life / p.maxLife;
        g.fillStyle(p.color, a);
        g.fillCircle(p.x, p.y, p.r * a);
      }
    }
  };

  // src/ui/ObservatoryUI.ts
  var ObservatoryUI = class {
    root;
    actions;
    feedbackText = "";
    feedbackKind = "neutral";
    muted = false;
    ready = false;
    // Persistent DOM refs
    hudTop;
    playStage;
    lensCaption;
    titleOverlay;
    summaryOverlay;
    // Dynamic HUD nodes
    scaleBadgeBtn;
    scaleLabelEl;
    missionCountEl;
    scoreEl;
    multEl;
    integrityEl;
    muteBtn;
    // Dynamic Console nodes
    missionTagEl;
    missionTierEl;
    missionTitleEl;
    missionDescEl;
    exprCardEl;
    alignBarEl;
    readoutBoxEl;
    focusPillEl;
    sciReadoutEl;
    computeGridEl;
    coeffInputEl;
    expValEl;
    submitBtn;
    feedbackEl;
    lensCapTitleEl;
    lensCapSubEl;
    // Title/Summary nodes
    startBtn;
    titleBestEl;
    summaryTitleEl;
    summarySubEl;
    summaryStatsEl;
    constructor(root, actions) {
      this.root = root;
      this.actions = actions;
      this.buildDOM();
    }
    setSceneReady(isReady) {
      this.ready = isReady;
      if (this.startBtn) {
        this.startBtn.disabled = !isReady;
      }
    }
    setMuted(muted) {
      this.muted = muted;
      if (this.muteBtn) {
        this.muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
      }
    }
    setFeedback(text, kind = "neutral") {
      this.feedbackText = text;
      this.feedbackKind = kind;
      if (this.feedbackEl) {
        this.feedbackEl.textContent = text;
        this.feedbackEl.className = `feedback-bar ${kind === "neutral" ? "" : kind}`;
      }
    }
    buildDOM() {
      this.root.innerHTML = `
      <header class="hud-top hidden">
        <div class="hud-group">
          <button class="hud-pill scale-badge" id="btn-scale-toggle" title="Switch optical filter (Tab)">
            <span class="scale-dot"></span>
            <span id="hud-scale-label">RADIO TELESCOPE</span>
          </button>
          <div class="hud-pill">
            <div class="hud-stat">
              <span class="hud-label">Mission</span>
              <span class="hud-value" id="hud-mission">1 / 10</span>
            </div>
          </div>
        </div>
        <div class="hud-group">
          <div class="hud-pill">
            <div class="hud-stat">
              <span class="hud-label">Score</span>
              <span class="hud-value accent" id="hud-score">0</span>
            </div>
          </div>
          <div class="hud-pill">
            <div class="hud-stat">
              <span class="hud-label">Focus Chain</span>
              <span class="hud-value gold" id="hud-mult">x1</span>
            </div>
          </div>
          <div class="hud-pill" title="Lens Integrity">
            <div class="hud-stat">
              <span class="hud-label">Lens</span>
              <div class="integrity-cells" id="hud-integrity"></div>
            </div>
          </div>
          <button class="icon-btn" id="btn-mute" aria-label="Toggle Audio">SFX ON</button>
        </div>
      </header>

      <div class="lens-caption hidden" id="lens-caption">
        <div class="lens-caption-title" id="lens-cap-title">OPTICAL APERTURE \xB7 SHARP FOCUS</div>
        <div class="lens-caption-sub" id="lens-cap-sub">Drag ring or use buttons to shift decimal</div>
      </div>

      <main class="play-stage hidden" id="play-stage">
        <section class="console-panel" aria-label="Magnitude Dial Console">
          <div class="mission-meta">
            <span class="mission-tag" id="mission-tag">NORMALIZATION</span>
            <span class="mission-tier" id="mission-tier">TIER 1 \xB7 COSMIC</span>
          </div>
          <h2 class="mission-title" id="mission-title">Orbital Relay Calibration</h2>
          <p class="mission-desc" id="mission-desc"></p>

          <div class="expr-card" id="expr-card"></div>
          <div class="align-bar" id="align-bar" style="display:none;"></div>

          <div class="readout-box" id="readout-box">
            <span class="focus-pill sharp" id="focus-pill">SHARP FOCUS \xB7 1 \u2264 a &lt; 10</span>
            <div class="sci-readout" id="sci-readout"></div>
          </div>

          <div class="dial-section">
            <div class="shift-row">
              <button class="ctrl-btn" id="btn-shift-left" title="Divide coefficient by 10, Exponent +1 (Left Arrow)">
                <span>\u2190 Shift Decimal Left</span>
                <span class="sub">\xF710 \xB7 Exp +1</span>
              </button>
              <button class="ctrl-btn" id="btn-shift-right" title="Multiply coefficient by 10, Exponent -1 (Right Arrow)">
                <span>Shift Decimal Right \u2192</span>
                <span class="sub">\xD710 \xB7 Exp \u22121</span>
              </button>
            </div>

            <div class="compute-grid" id="compute-grid">
              <div class="dial-card">
                <div class="dial-card-hdr">
                  <span>Coefficient (a)</span>
                  <span style="color:var(--accent)">[1, 10)</span>
                </div>
                <input type="number" step="any" class="coeff-input" id="coeff-input" aria-label="Coefficient" />
                <div class="step-row">
                  <button class="ctrl-btn small" data-dc="-1">-1</button>
                  <button class="ctrl-btn small" data-dc="-0.1">-.1</button>
                  <button class="ctrl-btn small" data-dc="0.1">+.1</button>
                  <button class="ctrl-btn small" data-dc="1">+1</button>
                </div>
              </div>
              <div class="dial-card">
                <div class="dial-card-hdr">
                  <span>Power of 10 (b)</span>
                  <span id="exp-val-badge" style="color:var(--accent-2)">10^0</span>
                </div>
                <div class="step-row" style="margin-top:auto;">
                  <button class="ctrl-btn small" data-de="-5">-5</button>
                  <button class="ctrl-btn small" data-de="-1">-1</button>
                  <button class="ctrl-btn small" data-de="1">+1</button>
                  <button class="ctrl-btn small" data-de="5">+5</button>
                </div>
              </div>
            </div>
          </div>

          <div class="action-row">
            <button class="icon-btn" id="btn-reset" title="Reset dial to mission start">Reset</button>
            <button class="primary-btn" id="btn-submit">Lock In Focus</button>
          </div>
          <div class="feedback-bar" id="feedback-bar"></div>
        </section>
      </main>

      <!-- Title Overlay -->
      <div class="overlay-backdrop" id="title-overlay">
        <div class="modal-card">
          <div class="title-eyebrow">GRADE 8 MATH \xB7 EXTREME SCALES LAB</div>
          <h1 class="title-main">MAGNITUDE DIAL OBSERVATORY</h1>
          <p class="title-sub">
            Switch between the <strong>Radio Telescope (10\xB9\xB2 m)</strong> and <strong>Electron Microscope (10\u207B\u2078 m)</strong>.
            Normalize coefficients into <strong>[1, 10)</strong> and compute across cosmic &amp; nanoscale measurements.
          </p>
          <div class="guide-grid">
            <div class="guide-item">
              <div class="guide-num">01 \xB7 FOCUS LENS</div>
              <div class="guide-text">Values outside [1, 10) blur the lens. Shift the decimal &amp; exponent together to sharpen.</div>
            </div>
            <div class="guide-item">
              <div class="guide-num">02 \xB7 SCALE OPS</div>
              <div class="guide-text">Multiply, divide, or align powers of 10 before adding &amp; subtracting extreme scales.</div>
            </div>
            <div class="guide-item">
              <div class="guide-num">03 \xB7 FOCUS CHAIN</div>
              <div class="guide-text">Link consecutive first-try locks to charge the logarithmic zoom rings up to <strong>\xD75</strong>.</div>
            </div>
          </div>
          <div id="title-best" class="title-eyebrow" style="color:var(--accent-2); min-height:16px;"></div>
          <div class="modal-actions">
            <button class="primary-btn" id="btn-start" style="max-width:280px;">Launch Observatory</button>
            <button class="secondary-btn" id="btn-start-endless">Endless Lab</button>
          </div>
        </div>
      </div>

      <!-- Summary / Game Over Overlay -->
      <div class="overlay-backdrop hidden" id="summary-overlay">
        <div class="modal-card">
          <div class="title-eyebrow">OBSERVATORY LOG COMPLETE</div>
          <h2 class="title-main" id="summary-title">EXPEDITION CALIBRATED</h2>
          <p class="title-sub" id="summary-sub"></p>
          <div class="summary-stats" id="summary-stats"></div>
          <div class="modal-actions">
            <button class="primary-btn" id="btn-replay" style="max-width:230px;">Play Again</button>
            <button class="secondary-btn" id="btn-endless">Endless Lab</button>
          </div>
        </div>
      </div>
    `;
      this.hudTop = this.root.querySelector(".hud-top");
      this.playStage = this.root.querySelector("#play-stage");
      this.lensCaption = this.root.querySelector("#lens-caption");
      this.titleOverlay = this.root.querySelector("#title-overlay");
      this.summaryOverlay = this.root.querySelector("#summary-overlay");
      this.scaleBadgeBtn = this.root.querySelector("#btn-scale-toggle");
      this.scaleLabelEl = this.root.querySelector("#hud-scale-label");
      this.missionCountEl = this.root.querySelector("#hud-mission");
      this.scoreEl = this.root.querySelector("#hud-score");
      this.multEl = this.root.querySelector("#hud-mult");
      this.integrityEl = this.root.querySelector("#hud-integrity");
      this.muteBtn = this.root.querySelector("#btn-mute");
      this.missionTagEl = this.root.querySelector("#mission-tag");
      this.missionTierEl = this.root.querySelector("#mission-tier");
      this.missionTitleEl = this.root.querySelector("#mission-title");
      this.missionDescEl = this.root.querySelector("#mission-desc");
      this.exprCardEl = this.root.querySelector("#expr-card");
      this.alignBarEl = this.root.querySelector("#align-bar");
      this.readoutBoxEl = this.root.querySelector("#readout-box");
      this.focusPillEl = this.root.querySelector("#focus-pill");
      this.sciReadoutEl = this.root.querySelector("#sci-readout");
      this.computeGridEl = this.root.querySelector("#compute-grid");
      this.coeffInputEl = this.root.querySelector("#coeff-input");
      this.expValEl = this.root.querySelector("#exp-val-badge");
      this.submitBtn = this.root.querySelector("#btn-submit");
      this.feedbackEl = this.root.querySelector("#feedback-bar");
      this.lensCapTitleEl = this.root.querySelector("#lens-cap-title");
      this.lensCapSubEl = this.root.querySelector("#lens-cap-sub");
      this.startBtn = this.root.querySelector("#btn-start");
      this.titleBestEl = this.root.querySelector("#title-best");
      this.summaryTitleEl = this.root.querySelector("#summary-title");
      this.summarySubEl = this.root.querySelector("#summary-sub");
      this.summaryStatsEl = this.root.querySelector("#summary-stats");
      this.startBtn.addEventListener("click", () => {
        if (!this.ready) return;
        this.actions.onStartExpedition();
      });
      this.root.querySelector("#btn-start-endless")?.addEventListener("click", () => {
        if (!this.ready) return;
        this.actions.onStartEndless();
      });
      this.root.querySelector("#btn-replay")?.addEventListener("click", () => this.actions.onStartExpedition());
      this.root.querySelector("#btn-endless")?.addEventListener("click", () => this.actions.onStartEndless());
      this.scaleBadgeBtn.addEventListener("click", () => this.actions.onToggleScale());
      this.muteBtn.addEventListener("click", () => this.actions.onToggleMute());
      this.root.querySelector("#btn-shift-left")?.addEventListener("click", () => this.actions.onShiftDecimal(1));
      this.root.querySelector("#btn-shift-right")?.addEventListener("click", () => this.actions.onShiftDecimal(-1));
      this.root.querySelector("#btn-reset")?.addEventListener("click", () => this.actions.onResetDial());
      this.submitBtn.addEventListener("click", () => this.actions.onSubmit());
      this.root.querySelectorAll("[data-dc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = parseFloat(btn.dataset.dc || "0");
          if (Number.isFinite(delta)) this.actions.onAdjustCoeff(delta);
        });
      });
      this.root.querySelectorAll("[data-de]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = parseInt(btn.dataset.de || "0", 10);
          if (Number.isFinite(delta)) this.actions.onAdjustExp(delta);
        });
      });
      this.coeffInputEl.addEventListener("change", () => {
        const val = parseFloat(this.coeffInputEl.value);
        if (Number.isFinite(val)) this.actions.onSetCoeffDirect(val);
      });
      this.coeffInputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const val = parseFloat(this.coeffInputEl.value);
          if (Number.isFinite(val)) this.actions.onSetCoeffDirect(val);
          this.actions.onSubmit();
        }
      });
    }
    render(state) {
      document.body.dataset.scale = state.scale;
      const isTitle = state.screen === "title";
      const isPlaying = state.screen === "playing";
      const isSummary = state.screen === "gameover";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.summaryOverlay.classList.toggle("hidden", !isSummary);
      this.hudTop.classList.toggle("hidden", !isPlaying);
      this.playStage.classList.toggle("hidden", !isPlaying);
      this.lensCaption.classList.toggle("hidden", !isPlaying);
      if (isTitle) {
        this.titleBestEl.textContent = state.highScore > 0 ? `BEST OBSERVATORY SCORE: ${state.highScore}` : "";
        return;
      }
      if (isSummary) {
        const clearedAll = state.mode === "expedition" && state.lives > 0 && state.completedCount >= state.totalExpeditionMissions;
        this.summaryTitleEl.textContent = clearedAll ? "EXPEDITION CALIBRATED" : state.lives <= 0 ? "LENS OVERLOADED" : "LAB SESSION LOGGED";
        this.summarySubEl.textContent = clearedAll ? "Every cosmic and nanoscale instrument is locked into sharp scientific notation!" : "Review your telemetry below and launch another calibration sweep.";
        const acc = state.attemptsCount > 0 ? Math.round(state.completedCount / state.attemptsCount * 100) : 100;
        this.summaryStatsEl.innerHTML = `
        <div class="stat-box"><div class="stat-box-val">${state.score}</div><div class="stat-box-lbl">Score</div></div>
        <div class="stat-box"><div class="stat-box-val">${state.highScore}</div><div class="stat-box-lbl">Best</div></div>
        <div class="stat-box"><div class="stat-box-val">${acc}%</div><div class="stat-box-lbl">Accuracy</div></div>
        <div class="stat-box"><div class="stat-box-val">\xD7${Math.min(5, 1 + state.maxStreak)}</div><div class="stat-box-lbl">Max Chain</div></div>
      `;
        return;
      }
      this.scaleLabelEl.textContent = state.scale === "telescope" ? "RADIO TELESCOPE" : "ELECTRON MICROSCOPE";
      this.missionCountEl.textContent = state.mode === "expedition" ? `${state.missionIndex + 1} / ${state.totalExpeditionMissions}` : `#${state.missionIndex + 1}`;
      this.scoreEl.textContent = `${state.score}`;
      this.multEl.textContent = `\xD7${state.multiplier}`;
      let cellsHtml = "";
      for (let i = 0; i < state.maxLives; i++) {
        cellsHtml += `<span class="integrity-cell ${i < state.lives ? "" : "lost"}"></span>`;
      }
      this.integrityEl.innerHTML = cellsHtml;
      const m = state.currentMission;
      if (!m) return;
      const typeLabels = {
        normalize: "NORMALIZATION",
        multiply: "MULTIPLY SCALES",
        divide: "DIVIDE SCALES",
        add: "ALIGN & ADD",
        subtract: "ALIGN & SUBTRACT"
      };
      this.missionTagEl.textContent = typeLabels[m.type] || m.type.toUpperCase();
      this.missionTierEl.textContent = `TIER ${m.tier} \xB7 ${m.scale === "telescope" ? "COSMIC" : "NANO"}`;
      this.missionTitleEl.textContent = m.title;
      this.missionDescEl.textContent = m.description;
      if (m.type === "normalize") {
        const rawHtml = m.showExpandedA ? `<span class="expr-term">${formatExpanded(m.termA.coeff)} ${m.unit}</span>` : `<span class="expr-term">${formatCoeff(m.termA.coeff)} \xD7 10<sup>${m.termA.exp}</sup> ${m.unit}</span>`;
        this.exprCardEl.innerHTML = `
        <div class="expr-row">${rawHtml}</div>
        <div class="expr-hint">Raw sensor reading \u2014 re-index so 1 \u2264 a &lt; 10</div>
      `;
        this.alignBarEl.style.display = "none";
      } else if (m.type === "multiply" || m.type === "divide") {
        const sym = m.type === "multiply" ? "\xD7" : "\xF7";
        const rule = m.type === "multiply" ? "Rule: Multiply coefficients, ADD exponents" : "Rule: Divide coefficients, SUBTRACT exponents";
        const b = m.termB;
        this.exprCardEl.innerHTML = `
        <div class="expr-row">
          <span class="expr-term">${formatCoeff(m.termA.coeff)} \xD7 10<sup>${m.termA.exp}</sup></span>
          <span class="expr-op">${sym}</span>
          <span class="expr-term">${formatCoeff(b.coeff)} \xD7 10<sup>${b.exp}</sup></span>
        </div>
        <div class="expr-hint">${rule}</div>
      `;
        this.alignBarEl.style.display = "none";
      } else {
        const sym = m.type === "add" ? "+" : "\u2212";
        const termBCls = state.isAligned ? "aligned" : "needs-align";
        this.exprCardEl.innerHTML = `
        <div class="expr-row">
          <span class="expr-term aligned">${formatCoeff(m.termA.coeff)} \xD7 10<sup>${m.termA.exp}</sup></span>
          <span class="expr-op">${sym}</span>
          <span class="expr-term ${termBCls}">${formatCoeff(state.alignCoeffB)} \xD7 10<sup>${state.alignExpB}</sup></span>
        </div>
        <div class="expr-hint">${state.isAligned ? `Exponents aligned at 10^${m.termA.exp}! Now ${m.type} coefficients & normalize.` : `Step 1: Shift Term B\u2019s exponent to match 10^${m.termA.exp}`}</div>
      `;
        this.alignBarEl.style.display = "flex";
        this.alignBarEl.className = `align-bar ${state.isAligned ? "aligned" : ""}`;
        this.alignBarEl.innerHTML = `
        <span class="align-label">${state.isAligned ? "\u2713 Term B Aligned" : "Align Term B Exponent:"}</span>
        <div class="align-btns">
          <button class="ctrl-btn small" id="btn-align-up">\xF710 \xB7 Exp+1</button>
          <button class="ctrl-btn small" id="btn-align-down">\xD710 \xB7 Exp\u22121</button>
        </div>
      `;
        this.alignBarEl.querySelector("#btn-align-up")?.addEventListener("click", () => this.actions.onAlignTermB(1));
        this.alignBarEl.querySelector("#btn-align-down")?.addEventListener("click", () => this.actions.onAlignTermB(-1));
      }
      const blurred = state.isBlurred;
      this.readoutBoxEl.className = `readout-box ${blurred ? "blurred" : "focused"}`;
      if (blurred) {
        const reason = !state.isAligned ? "MISALIGNED EXPONENTS" : Math.abs(state.playerCoeff) >= 10 ? "LENS BLURRED \xB7 a \u2265 10 (SHIFT LEFT)" : "LENS BLURRED \xB7 a < 1 (SHIFT RIGHT)";
        this.focusPillEl.className = "focus-pill blur";
        this.focusPillEl.textContent = reason;
      } else {
        this.focusPillEl.className = "focus-pill sharp";
        this.focusPillEl.textContent = "SHARP FOCUS \xB7 1 \u2264 a < 10";
      }
      const unitLabel = m.unit === "\xD7" ? "\xD7" : m.unit;
      this.sciReadoutEl.innerHTML = `
      <span class="sci-coeff">${formatCoeff(state.playerCoeff)}</span>
      <span>\xD7 10<sup class="sci-exp">${state.playerExp}</sup></span>
      <span class="sci-unit">${unitLabel}</span>
    `;
      const showCompute = m.type !== "normalize" && !state.needsReindex;
      this.computeGridEl.style.display = showCompute ? "grid" : "none";
      if (showCompute) {
        if (document.activeElement !== this.coeffInputEl) {
          this.coeffInputEl.value = formatCoeff(state.playerCoeff);
        }
        this.expValEl.textContent = `10^${state.playerExp}`;
      }
      if (state.needsReindex) {
        this.submitBtn.textContent = state.isNormalized ? "Lock In Normalized Answer" : "Re-Index to [1, 10) First";
        this.submitBtn.className = `primary-btn ${state.isNormalized ? "" : "warn"}`;
      } else {
        this.submitBtn.textContent = blurred ? "Lock In (Lens Blurred)" : "Lock In Focus";
        this.submitBtn.className = `primary-btn ${blurred ? "warn" : ""}`;
      }
      this.lensCaption.className = `lens-caption ${blurred ? "blurred" : ""}`;
      this.lensCapTitleEl.textContent = blurred ? "LENS DEFOCUSED \xB7 RE-INDEX REQUIRED" : `OPTICAL LOCK \xB7 ${state.scale === "telescope" ? "COSMIC" : "NANOSCALE"} SHARP`;
      this.lensCapSubEl.textContent = state.scale === "telescope" ? "Cosmic Range (10\u2076\u201310\xB2\xB2 m) \xB7 Drag ring or \u2190 / \u2192" : "Nanoscale (10\u207B\xB9\u2075\u201310\u207B\u2074 m) \xB7 Drag ring or \u2190 / \u2192";
      this.setFeedback(this.feedbackText, this.feedbackKind);
      this.setMuted(this.muted);
    }
  };

  // src/main.ts
  var HIGH_SCORE_KEY = "mdo_high_score";
  var MagnitudeDialController = class {
    game;
    scene;
    ui;
    audio = new ObservatoryAudio();
    paused = false;
    currentMissionMissed = false;
    state = {
      screen: "title",
      mode: "expedition",
      score: 0,
      highScore: 0,
      lives: 3,
      maxLives: 3,
      multiplier: 1,
      streak: 0,
      maxStreak: 0,
      missionIndex: 0,
      totalExpeditionMissions: EXPEDITION_MISSIONS.length,
      completedCount: 0,
      attemptsCount: 0,
      scale: "telescope",
      currentMission: null,
      playerCoeff: 45,
      playerExp: 6,
      alignCoeffB: 0,
      alignExpB: 0,
      isAligned: true,
      isNormalized: false,
      isBlurred: true,
      needsReindex: false,
      player: {
        scale: "telescope",
        coeff: 45,
        exp: 6,
        focused: false
      }
    };
    async boot() {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      try {
        const saved = await loadState(HIGH_SCORE_KEY, 0);
        if (Number.isFinite(saved) && saved > 0) {
          this.state.highScore = Math.floor(saved);
        }
      } catch {
      }
      const uiLayer = document.getElementById("ui-layer");
      this.ui = new ObservatoryUI(uiLayer, {
        onStartExpedition: () => this.startGame("expedition"),
        onStartEndless: () => this.startGame("endless"),
        onToggleScale: () => this.toggleScale(),
        onToggleMute: () => {
          this.audio.unlockAndStart();
          const m = this.audio.toggleMute();
          this.ui.setMuted(m);
        },
        onShiftDecimal: (dir) => this.shiftDecimal(dir),
        onAdjustCoeff: (delta) => this.adjustCoeff(delta),
        onSetCoeffDirect: (val) => this.setCoeffDirect(val),
        onAdjustExp: (delta) => this.adjustExp(delta),
        onAlignTermB: (dir) => this.alignTermB(dir),
        onSubmit: () => this.submitAnswer(),
        onResetDial: () => this.resetCurrentDial()
      });
      this.ui.setSceneReady(false);
      this.ui.setMuted(this.audio.isMuted());
      this.scene = new ObservatoryScene();
      this.scene.setCallbacks({
        onDialStep: (dir) => this.shiftDecimal(dir),
        onReady: () => {
          this.ui.setSceneReady(true);
          this.syncVisuals();
          this.ui.render(this.state);
        }
      });
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "phaser-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#050b16",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.bindKeyboard();
      this.registerWindowHandle();
      this.ui.render(this.state);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.state.screen !== "playing") {
          if ((e.key === "Enter" || e.key === " ") && this.state.screen === "title") {
            e.preventDefault();
            this.startGame("expedition");
          }
          return;
        }
        const activeTag = (document.activeElement?.tagName || "").toLowerCase();
        if (activeTag === "input") return;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          this.shiftDecimal(1);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          this.shiftDecimal(-1);
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          e.preventDefault();
          if (this.state.currentMission?.type !== "normalize" && !this.state.needsReindex) {
            this.adjustExp(1);
          }
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          e.preventDefault();
          if (this.state.currentMission?.type !== "normalize" && !this.state.needsReindex) {
            this.adjustExp(-1);
          }
        } else if (e.key === "Tab") {
          e.preventDefault();
          this.toggleScale();
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.submitAnswer();
        }
      });
    }
    startGame(mode = "expedition") {
      this.audio.unlockAndStart();
      this.audio.playSwitch();
      this.state.screen = "playing";
      this.state.mode = mode;
      this.state.score = 0;
      this.state.lives = this.state.maxLives;
      this.state.multiplier = 1;
      this.state.streak = 0;
      this.state.maxStreak = 0;
      this.state.missionIndex = 0;
      this.state.completedCount = 0;
      this.state.attemptsCount = 0;
      this.loadMission(0);
    }
    loadMission(index) {
      const mission = this.state.mode === "expedition" ? EXPEDITION_MISSIONS[index] : generateEndlessMission(index + 1);
      this.state.missionIndex = index;
      this.state.currentMission = mission;
      this.state.scale = mission.scale;
      this.state.needsReindex = false;
      this.currentMissionMissed = false;
      if (mission.type === "normalize") {
        this.state.playerCoeff = mission.termA.coeff;
        this.state.playerExp = mission.termA.exp;
        this.state.alignCoeffB = 0;
        this.state.alignExpB = 0;
        this.state.isAligned = true;
      } else if (mission.type === "multiply" || mission.type === "divide") {
        this.state.playerCoeff = 1;
        this.state.playerExp = mission.type === "multiply" ? mission.termA.exp + (mission.termB?.exp ?? 0) : mission.termA.exp - (mission.termB?.exp ?? 0);
        this.state.alignCoeffB = mission.termB?.coeff ?? 1;
        this.state.alignExpB = mission.termB?.exp ?? 0;
        this.state.isAligned = true;
      } else {
        this.state.playerCoeff = mission.termA.coeff;
        this.state.playerExp = mission.termA.exp;
        this.state.alignCoeffB = mission.termB?.coeff ?? 0;
        this.state.alignExpB = mission.termB?.exp ?? mission.termA.exp;
        this.state.isAligned = this.state.alignExpB === mission.termA.exp;
      }
      this.recomputeFocusState();
      this.ui.setFeedback(
        mission.type === "normalize" ? "Shift the decimal until 1 \u2264 a < 10 to sharpen the lens." : mission.type === "add" || mission.type === "subtract" ? "Align Term B\u2019s power of 10 first, then combine & normalize." : "Dial the result coefficient & power of 10, then Lock In.",
        "neutral"
      );
      this.syncVisuals();
      this.ui.render(this.state);
    }
    resetCurrentDial() {
      if (!this.state.currentMission) return;
      this.audio.playDial();
      this.loadMission(this.state.missionIndex);
    }
    toggleScale() {
      this.audio.unlockAndStart();
      this.audio.playSwitch();
      this.state.scale = this.state.scale === "telescope" ? "microscope" : "telescope";
      this.state.player.scale = this.state.scale;
      this.syncVisuals();
      this.ui.render(this.state);
    }
    shiftDecimal(dir) {
      if (this.state.screen !== "playing" || !this.state.currentMission) return;
      this.audio.unlockAndStart();
      const next = shiftSci(this.state.playerCoeff, this.state.playerExp, dir);
      if (next.exp > 30 || next.exp < -30) return;
      this.state.playerCoeff = next.coeff;
      this.state.playerExp = next.exp;
      this.recomputeFocusState();
      this.audio.playShift(dir);
      this.scene.triggerDialPulse(dir);
      if (this.state.isBlurred) {
        this.audio.playBlurWarn();
      }
      this.syncVisuals();
      this.ui.render(this.state);
    }
    adjustCoeff(delta) {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStart();
      this.audio.playDial();
      this.state.playerCoeff = Math.max(0.01, cleanFloat(this.state.playerCoeff + delta));
      this.recomputeFocusState();
      this.syncVisuals();
      this.ui.render(this.state);
    }
    setCoeffDirect(val) {
      if (this.state.screen !== "playing" || !Number.isFinite(val) || val <= 0) return;
      this.audio.unlockAndStart();
      this.audio.playDial();
      this.state.playerCoeff = cleanFloat(val);
      this.recomputeFocusState();
      this.syncVisuals();
      this.ui.render(this.state);
    }
    adjustExp(delta) {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStart();
      this.audio.playDial();
      this.state.playerExp = import_phaser2.default.Math.Clamp(this.state.playerExp + delta, -30, 30);
      this.recomputeFocusState();
      this.syncVisuals();
      this.ui.render(this.state);
    }
    alignTermB(dir) {
      const m = this.state.currentMission;
      if (this.state.screen !== "playing" || !m || !m.termB) return;
      this.audio.unlockAndStart();
      const shifted = shiftSci(this.state.alignCoeffB, this.state.alignExpB, dir);
      if (Math.abs(shifted.exp - m.termA.exp) > 6) return;
      this.state.alignCoeffB = shifted.coeff;
      this.state.alignExpB = shifted.exp;
      this.state.isAligned = shifted.exp === m.termA.exp;
      this.audio.playShift(dir);
      if (this.state.isAligned) {
        this.state.playerExp = m.termA.exp;
        this.ui.setFeedback(
          `Aligned! Now ${m.type} ${formatCoeff(m.termA.coeff)} and ${formatCoeff(this.state.alignCoeffB)}.`,
          "good"
        );
      }
      this.recomputeFocusState();
      this.syncVisuals();
      this.ui.render(this.state);
    }
    setAnswer(coeff, exp) {
      this.state.playerCoeff = cleanFloat(coeff);
      this.state.playerExp = Math.round(exp);
      if (this.state.currentMission && (this.state.currentMission.type === "add" || this.state.currentMission.type === "subtract")) {
        this.state.isAligned = true;
        this.state.alignExpB = this.state.currentMission.termA.exp;
      }
      this.recomputeFocusState();
      this.syncVisuals();
      this.ui.render(this.state);
    }
    submitAnswer() {
      const m = this.state.currentMission;
      if (this.state.screen !== "playing" || !m) return;
      this.audio.unlockAndStart();
      this.state.attemptsCount += 1;
      if ((m.type === "add" || m.type === "subtract") && !this.state.isAligned) {
        this.audio.playBlurWarn();
        this.ui.setFeedback(`Align Term B to 10^${m.termA.exp} first before combining!`, "warn");
        this.ui.render(this.state);
        return;
      }
      const playerVal = { coeff: this.state.playerCoeff, exp: this.state.playerExp };
      const equiv = isEquivalentSci(playerVal, m.target);
      const norm = isNormalizedCoeff(this.state.playerCoeff);
      if (equiv && !norm) {
        this.state.needsReindex = true;
        this.audio.playBlurWarn();
        const dirHint = Math.abs(this.state.playerCoeff) >= 10 ? "Shift Left (\xF710, Exp +1)" : "Shift Right (\xD710, Exp \u22121)";
        this.ui.setFeedback(
          `Value is right, but lens is blurred! ${dirHint} so 1 \u2264 a < 10.`,
          "warn"
        );
        this.syncVisuals();
        this.ui.render(this.state);
        return;
      }
      if (equiv && norm) {
        this.state.completedCount += 1;
        if (!this.currentMissionMissed) {
          this.state.streak += 1;
          this.state.maxStreak = Math.max(this.state.maxStreak, this.state.streak);
          this.state.multiplier = Math.min(5, 1 + this.state.streak);
        }
        const gained = (100 + m.tier * 50) * this.state.multiplier;
        this.state.score += gained;
        if (this.state.score > this.state.highScore) {
          this.state.highScore = this.state.score;
          saveState(HIGH_SCORE_KEY, this.state.highScore).catch(() => {
          });
        }
        this.audio.playFocusLock(this.state.multiplier);
        this.scene.triggerFocusLockEffect();
        this.ui.setFeedback(
          `FOCUS LOCKED! +${gained} pts (${formatCoeff(m.target.coeff)} \xD7 10^${m.target.exp})`,
          "good"
        );
        const nextIdx = this.state.missionIndex + 1;
        if (this.state.mode === "expedition" && nextIdx >= EXPEDITION_MISSIONS.length) {
          this.audio.playLevelUp();
          this.state.screen = "gameover";
          this.syncVisuals();
          this.ui.render(this.state);
        } else {
          this.loadMission(nextIdx);
        }
        return;
      }
      this.currentMissionMissed = true;
      this.state.streak = 0;
      this.state.multiplier = 1;
      this.state.lives = Math.max(0, this.state.lives - 1);
      this.audio.playError();
      if (this.state.lives <= 0) {
        this.state.screen = "gameover";
        this.syncVisuals();
        this.ui.render(this.state);
        return;
      }
      let hint = "Check both coefficient and power of 10.";
      if (m.type === "multiply" && m.termB) {
        hint = `Multiply ${formatCoeff(m.termA.coeff)} \xD7 ${formatCoeff(m.termB.coeff)} and add exponents (${m.termA.exp} + ${m.termB.exp}).`;
      } else if (m.type === "divide" && m.termB) {
        hint = `Divide ${formatCoeff(m.termA.coeff)} \xF7 ${formatCoeff(m.termB.coeff)} and subtract exponents (${m.termA.exp} \u2212 ${m.termB.exp}).`;
      } else if (m.type === "add" || m.type === "subtract") {
        hint = `Combine ${formatCoeff(m.termA.coeff)} ${m.type === "add" ? "+" : "\u2212"} ${formatCoeff(this.state.alignCoeffB)} at 10^${m.termA.exp}.`;
      }
      this.ui.setFeedback(hint, "err");
      this.syncVisuals();
      this.ui.render(this.state);
    }
    recomputeFocusState() {
      const norm = isNormalizedCoeff(this.state.playerCoeff);
      this.state.isNormalized = norm;
      this.state.isBlurred = !norm || !this.state.isAligned;
      this.state.player = {
        scale: this.state.scale,
        coeff: this.state.playerCoeff,
        exp: this.state.playerExp,
        focused: !this.state.isBlurred
      };
    }
    computeBlurAmount() {
      if (this.state.screen !== "playing") return 0;
      if (!this.state.isAligned) return 0.72;
      const c = Math.abs(this.state.playerCoeff);
      if (c <= 0) return 1;
      if (isNormalizedCoeff(c)) return 0;
      const logDist = Math.abs(Math.floor(Math.log10(c)));
      return Math.min(1, 0.42 + logDist * 0.22);
    }
    syncVisuals() {
      if (!this.scene) return;
      const spec = this.state.currentMission?.specimen ?? "spec_exoplanet";
      this.scene.setVisualState({
        scaleMode: this.state.scale,
        specimen: spec,
        blurAmount: this.computeBlurAmount(),
        multiplier: this.state.multiplier,
        isPlaying: this.state.screen === "playing"
      });
    }
    registerWindowHandle() {
      const handle = {
        state: this.state,
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.scene.stepSim(dt);
          }
        },
        pause: () => {
          this.paused = true;
          this.game?.loop?.sleep();
        },
        resume: () => {
          this.paused = false;
          this.game?.loop?.wake();
        },
        startGame: (mode) => this.startGame(mode),
        toggleScale: () => this.toggleScale(),
        shiftDecimal: (dir) => this.shiftDecimal(dir),
        setAnswer: (coeff, exp) => this.setAnswer(coeff, exp),
        submitAnswer: () => this.submitAnswer()
      };
      window.game = handle;
    }
  };
  var controller = new MagnitudeDialController();
  controller.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXpVQmJCNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL21hdGgvbWlzc2lvbnMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9PYnNlcnZhdG9yeVNjZW5lLnRzIiwgIi4uL3NyYy91aS9PYnNlcnZhdG9yeVVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIE1pc3Npb24sIE9ic2VydmF0b3J5U3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7XG4gIEVYUEVESVRJT05fTUlTU0lPTlMsXG4gIGNsZWFuRmxvYXQsXG4gIGZvcm1hdENvZWZmLFxuICBnZW5lcmF0ZUVuZGxlc3NNaXNzaW9uLFxuICBpc0VxdWl2YWxlbnRTY2ksXG4gIGlzTm9ybWFsaXplZENvZWZmLFxuICBzaGlmdFNjaSxcbn0gZnJvbSAnLi9tYXRoL21pc3Npb25zJztcbmltcG9ydCB7IE9ic2VydmF0b3J5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE9ic2VydmF0b3J5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9PYnNlcnZhdG9yeVNjZW5lJztcbmltcG9ydCB7IE9ic2VydmF0b3J5VUkgfSBmcm9tICcuL3VpL09ic2VydmF0b3J5VUknO1xuXG5jb25zdCBISUdIX1NDT1JFX0tFWSA9ICdtZG9faGlnaF9zY29yZSc7XG5cbmNsYXNzIE1hZ25pdHVkZURpYWxDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBnYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgc2NlbmUhOiBPYnNlcnZhdG9yeVNjZW5lO1xuICBwcml2YXRlIHVpITogT2JzZXJ2YXRvcnlVSTtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBPYnNlcnZhdG9yeUF1ZGlvKCk7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgY3VycmVudE1pc3Npb25NaXNzZWQgPSBmYWxzZTtcblxuICBwdWJsaWMgc3RhdGU6IE9ic2VydmF0b3J5U3RhdGUgPSB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIG1vZGU6ICdleHBlZGl0aW9uJyxcbiAgICBzY29yZTogMCxcbiAgICBoaWdoU2NvcmU6IDAsXG4gICAgbGl2ZXM6IDMsXG4gICAgbWF4TGl2ZXM6IDMsXG4gICAgbXVsdGlwbGllcjogMSxcbiAgICBzdHJlYWs6IDAsXG4gICAgbWF4U3RyZWFrOiAwLFxuICAgIG1pc3Npb25JbmRleDogMCxcbiAgICB0b3RhbEV4cGVkaXRpb25NaXNzaW9uczogRVhQRURJVElPTl9NSVNTSU9OUy5sZW5ndGgsXG4gICAgY29tcGxldGVkQ291bnQ6IDAsXG4gICAgYXR0ZW1wdHNDb3VudDogMCxcbiAgICBzY2FsZTogJ3RlbGVzY29wZScsXG4gICAgY3VycmVudE1pc3Npb246IG51bGwsXG4gICAgcGxheWVyQ29lZmY6IDQ1LFxuICAgIHBsYXllckV4cDogNixcbiAgICBhbGlnbkNvZWZmQjogMCxcbiAgICBhbGlnbkV4cEI6IDAsXG4gICAgaXNBbGlnbmVkOiB0cnVlLFxuICAgIGlzTm9ybWFsaXplZDogZmFsc2UsXG4gICAgaXNCbHVycmVkOiB0cnVlLFxuICAgIG5lZWRzUmVpbmRleDogZmFsc2UsXG4gICAgcGxheWVyOiB7XG4gICAgICBzY2FsZTogJ3RlbGVzY29wZScsXG4gICAgICBjb2VmZjogNDUsXG4gICAgICBleHA6IDYsXG4gICAgICBmb2N1c2VkOiBmYWxzZSxcbiAgICB9LFxuICB9O1xuXG4gIHB1YmxpYyBhc3luYyBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgaGlnaCBzY29yZSBzYWZlbHlcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPihISUdIX1NDT1JFX0tFWSwgMCk7XG4gICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHNhdmVkKSAmJiBzYXZlZCA+IDApIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSBNYXRoLmZsb29yKHNhdmVkKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBzdG9yYWdlIGVycm9yXG4gICAgfVxuXG4gICAgY29uc3QgdWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpITtcbiAgICB0aGlzLnVpID0gbmV3IE9ic2VydmF0b3J5VUkodWlMYXllciwge1xuICAgICAgb25TdGFydEV4cGVkaXRpb246ICgpID0+IHRoaXMuc3RhcnRHYW1lKCdleHBlZGl0aW9uJyksXG4gICAgICBvblN0YXJ0RW5kbGVzczogKCkgPT4gdGhpcy5zdGFydEdhbWUoJ2VuZGxlc3MnKSxcbiAgICAgIG9uVG9nZ2xlU2NhbGU6ICgpID0+IHRoaXMudG9nZ2xlU2NhbGUoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIGNvbnN0IG0gPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51aS5zZXRNdXRlZChtKTtcbiAgICAgIH0sXG4gICAgICBvblNoaWZ0RGVjaW1hbDogKGRpcikgPT4gdGhpcy5zaGlmdERlY2ltYWwoZGlyKSxcbiAgICAgIG9uQWRqdXN0Q29lZmY6IChkZWx0YSkgPT4gdGhpcy5hZGp1c3RDb2VmZihkZWx0YSksXG4gICAgICBvblNldENvZWZmRGlyZWN0OiAodmFsKSA9PiB0aGlzLnNldENvZWZmRGlyZWN0KHZhbCksXG4gICAgICBvbkFkanVzdEV4cDogKGRlbHRhKSA9PiB0aGlzLmFkanVzdEV4cChkZWx0YSksXG4gICAgICBvbkFsaWduVGVybUI6IChkaXIpID0+IHRoaXMuYWxpZ25UZXJtQihkaXIpLFxuICAgICAgb25TdWJtaXQ6ICgpID0+IHRoaXMuc3VibWl0QW5zd2VyKCksXG4gICAgICBvblJlc2V0RGlhbDogKCkgPT4gdGhpcy5yZXNldEN1cnJlbnREaWFsKCksXG4gICAgfSk7XG4gICAgdGhpcy51aS5zZXRTY2VuZVJlYWR5KGZhbHNlKTtcbiAgICB0aGlzLnVpLnNldE11dGVkKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgT2JzZXJ2YXRvcnlTY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuc2V0Q2FsbGJhY2tzKHtcbiAgICAgIG9uRGlhbFN0ZXA6IChkaXIpID0+IHRoaXMuc2hpZnREZWNpbWFsKGRpciksXG4gICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMudWkuc2V0U2NlbmVSZWFkeSh0cnVlKTtcbiAgICAgICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgICAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdwaGFzZXItY29udGFpbmVyJyxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzA1MGIxNicsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuc2NlbmVdLFxuICAgIH0pO1xuXG4gICAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gICAgdGhpcy5nYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmICgoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykgJiYgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUoJ2V4cGVkaXRpb24nKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBhY3RpdmVUYWcgPSAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudD8udGFnTmFtZSB8fCAnJykudG9Mb3dlckNhc2UoKTtcbiAgICAgIGlmIChhY3RpdmVUYWcgPT09ICdpbnB1dCcpIHJldHVybjtcblxuICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNoaWZ0RGVjaW1hbCgxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNoaWZ0RGVjaW1hbCgtMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuY3VycmVudE1pc3Npb24/LnR5cGUgIT09ICdub3JtYWxpemUnICYmICF0aGlzLnN0YXRlLm5lZWRzUmVpbmRleCkge1xuICAgICAgICAgIHRoaXMuYWRqdXN0RXhwKDEpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbj8udHlwZSAhPT0gJ25vcm1hbGl6ZScgJiYgIXRoaXMuc3RhdGUubmVlZHNSZWluZGV4KSB7XG4gICAgICAgICAgdGhpcy5hZGp1c3RFeHAoLTEpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnVGFiJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudG9nZ2xlU2NhbGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3VibWl0QW5zd2VyKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKG1vZGU6ICdleHBlZGl0aW9uJyB8ICdlbmRsZXNzJyA9ICdleHBlZGl0aW9uJyk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTd2l0Y2goKTtcblxuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IDA7XG4gICAgdGhpcy5zdGF0ZS5saXZlcyA9IHRoaXMuc3RhdGUubWF4TGl2ZXM7XG4gICAgdGhpcy5zdGF0ZS5tdWx0aXBsaWVyID0gMTtcbiAgICB0aGlzLnN0YXRlLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zdGF0ZS5tYXhTdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdGUubWlzc2lvbkluZGV4ID0gMDtcbiAgICB0aGlzLnN0YXRlLmNvbXBsZXRlZENvdW50ID0gMDtcbiAgICB0aGlzLnN0YXRlLmF0dGVtcHRzQ291bnQgPSAwO1xuXG4gICAgdGhpcy5sb2FkTWlzc2lvbigwKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE1pc3Npb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb246IE1pc3Npb24gPVxuICAgICAgdGhpcy5zdGF0ZS5tb2RlID09PSAnZXhwZWRpdGlvbidcbiAgICAgICAgPyBFWFBFRElUSU9OX01JU1NJT05TW2luZGV4XVxuICAgICAgICA6IGdlbmVyYXRlRW5kbGVzc01pc3Npb24oaW5kZXggKyAxKTtcblxuICAgIHRoaXMuc3RhdGUubWlzc2lvbkluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbiA9IG1pc3Npb247XG4gICAgdGhpcy5zdGF0ZS5zY2FsZSA9IG1pc3Npb24uc2NhbGU7XG4gICAgdGhpcy5zdGF0ZS5uZWVkc1JlaW5kZXggPSBmYWxzZTtcbiAgICB0aGlzLmN1cnJlbnRNaXNzaW9uTWlzc2VkID0gZmFsc2U7XG5cbiAgICBpZiAobWlzc2lvbi50eXBlID09PSAnbm9ybWFsaXplJykge1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZiA9IG1pc3Npb24udGVybUEuY29lZmY7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllckV4cCA9IG1pc3Npb24udGVybUEuZXhwO1xuICAgICAgdGhpcy5zdGF0ZS5hbGlnbkNvZWZmQiA9IDA7XG4gICAgICB0aGlzLnN0YXRlLmFsaWduRXhwQiA9IDA7XG4gICAgICB0aGlzLnN0YXRlLmlzQWxpZ25lZCA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChtaXNzaW9uLnR5cGUgPT09ICdtdWx0aXBseScgfHwgbWlzc2lvbi50eXBlID09PSAnZGl2aWRlJykge1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZiA9IDE7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllckV4cCA9XG4gICAgICAgIG1pc3Npb24udHlwZSA9PT0gJ211bHRpcGx5J1xuICAgICAgICAgID8gbWlzc2lvbi50ZXJtQS5leHAgKyAobWlzc2lvbi50ZXJtQj8uZXhwID8/IDApXG4gICAgICAgICAgOiBtaXNzaW9uLnRlcm1BLmV4cCAtIChtaXNzaW9uLnRlcm1CPy5leHAgPz8gMCk7XG4gICAgICB0aGlzLnN0YXRlLmFsaWduQ29lZmZCID0gbWlzc2lvbi50ZXJtQj8uY29lZmYgPz8gMTtcbiAgICAgIHRoaXMuc3RhdGUuYWxpZ25FeHBCID0gbWlzc2lvbi50ZXJtQj8uZXhwID8/IDA7XG4gICAgICB0aGlzLnN0YXRlLmlzQWxpZ25lZCA9IHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIGFkZCAvIHN1YnRyYWN0XG4gICAgICB0aGlzLnN0YXRlLnBsYXllckNvZWZmID0gbWlzc2lvbi50ZXJtQS5jb2VmZjtcbiAgICAgIHRoaXMuc3RhdGUucGxheWVyRXhwID0gbWlzc2lvbi50ZXJtQS5leHA7XG4gICAgICB0aGlzLnN0YXRlLmFsaWduQ29lZmZCID0gbWlzc2lvbi50ZXJtQj8uY29lZmYgPz8gMDtcbiAgICAgIHRoaXMuc3RhdGUuYWxpZ25FeHBCID0gbWlzc2lvbi50ZXJtQj8uZXhwID8/IG1pc3Npb24udGVybUEuZXhwO1xuICAgICAgdGhpcy5zdGF0ZS5pc0FsaWduZWQgPSB0aGlzLnN0YXRlLmFsaWduRXhwQiA9PT0gbWlzc2lvbi50ZXJtQS5leHA7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVGb2N1c1N0YXRlKCk7XG4gICAgdGhpcy51aS5zZXRGZWVkYmFjayhcbiAgICAgIG1pc3Npb24udHlwZSA9PT0gJ25vcm1hbGl6ZSdcbiAgICAgICAgPyAnU2hpZnQgdGhlIGRlY2ltYWwgdW50aWwgMSBcdTIyNjQgYSA8IDEwIHRvIHNoYXJwZW4gdGhlIGxlbnMuJ1xuICAgICAgICA6IG1pc3Npb24udHlwZSA9PT0gJ2FkZCcgfHwgbWlzc2lvbi50eXBlID09PSAnc3VidHJhY3QnXG4gICAgICAgICAgPyAnQWxpZ24gVGVybSBCXHUyMDE5cyBwb3dlciBvZiAxMCBmaXJzdCwgdGhlbiBjb21iaW5lICYgbm9ybWFsaXplLidcbiAgICAgICAgICA6ICdEaWFsIHRoZSByZXN1bHQgY29lZmZpY2llbnQgJiBwb3dlciBvZiAxMCwgdGhlbiBMb2NrIEluLicsXG4gICAgICAnbmV1dHJhbCdcbiAgICApO1xuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldEN1cnJlbnREaWFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheURpYWwoKTtcbiAgICB0aGlzLmxvYWRNaXNzaW9uKHRoaXMuc3RhdGUubWlzc2lvbkluZGV4KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVTY2FsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U3dpdGNoKCk7XG4gICAgdGhpcy5zdGF0ZS5zY2FsZSA9IHRoaXMuc3RhdGUuc2NhbGUgPT09ICd0ZWxlc2NvcGUnID8gJ21pY3Jvc2NvcGUnIDogJ3RlbGVzY29wZSc7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2NhbGUgPSB0aGlzLnN0YXRlLnNjYWxlO1xuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaGlmdERlY2ltYWwoZGlyOiAxIHwgLTEpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICBjb25zdCBuZXh0ID0gc2hpZnRTY2kodGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZiwgdGhpcy5zdGF0ZS5wbGF5ZXJFeHAsIGRpcik7XG4gICAgaWYgKG5leHQuZXhwID4gMzAgfHwgbmV4dC5leHAgPCAtMzApIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUucGxheWVyQ29lZmYgPSBuZXh0LmNvZWZmO1xuICAgIHRoaXMuc3RhdGUucGxheWVyRXhwID0gbmV4dC5leHA7XG4gICAgdGhpcy5yZWNvbXB1dGVGb2N1c1N0YXRlKCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlTaGlmdChkaXIpO1xuICAgIHRoaXMuc2NlbmUudHJpZ2dlckRpYWxQdWxzZShkaXIpO1xuICAgIGlmICh0aGlzLnN0YXRlLmlzQmx1cnJlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Qmx1cldhcm4oKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgIHRoaXMudWkucmVuZGVyKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIGFkanVzdENvZWZmKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlEaWFsKCk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZiA9IE1hdGgubWF4KDAuMDEsIGNsZWFuRmxvYXQodGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZiArIGRlbHRhKSk7XG4gICAgdGhpcy5yZWNvbXB1dGVGb2N1c1N0YXRlKCk7XG4gICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgIHRoaXMudWkucmVuZGVyKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldENvZWZmRGlyZWN0KHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgIU51bWJlci5pc0Zpbml0ZSh2YWwpIHx8IHZhbCA8PSAwKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheURpYWwoKTtcbiAgICB0aGlzLnN0YXRlLnBsYXllckNvZWZmID0gY2xlYW5GbG9hdCh2YWwpO1xuICAgIHRoaXMucmVjb21wdXRlRm9jdXNTdGF0ZSgpO1xuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBhZGp1c3RFeHAoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheURpYWwoKTtcbiAgICB0aGlzLnN0YXRlLnBsYXllckV4cCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuc3RhdGUucGxheWVyRXhwICsgZGVsdGEsIC0zMCwgMzApO1xuICAgIHRoaXMucmVjb21wdXRlRm9jdXNTdGF0ZSgpO1xuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBhbGlnblRlcm1CKGRpcjogMSB8IC0xKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMuc3RhdGUuY3VycmVudE1pc3Npb247XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgIW0gfHwgIW0udGVybUIpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgY29uc3Qgc2hpZnRlZCA9IHNoaWZ0U2NpKHRoaXMuc3RhdGUuYWxpZ25Db2VmZkIsIHRoaXMuc3RhdGUuYWxpZ25FeHBCLCBkaXIpO1xuICAgIGlmIChNYXRoLmFicyhzaGlmdGVkLmV4cCAtIG0udGVybUEuZXhwKSA+IDYpIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUuYWxpZ25Db2VmZkIgPSBzaGlmdGVkLmNvZWZmO1xuICAgIHRoaXMuc3RhdGUuYWxpZ25FeHBCID0gc2hpZnRlZC5leHA7XG4gICAgdGhpcy5zdGF0ZS5pc0FsaWduZWQgPSBzaGlmdGVkLmV4cCA9PT0gbS50ZXJtQS5leHA7XG4gICAgdGhpcy5hdWRpby5wbGF5U2hpZnQoZGlyKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmlzQWxpZ25lZCkge1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXJFeHAgPSBtLnRlcm1BLmV4cDtcbiAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2soXG4gICAgICAgIGBBbGlnbmVkISBOb3cgJHttLnR5cGV9ICR7Zm9ybWF0Q29lZmYobS50ZXJtQS5jb2VmZil9IGFuZCAke2Zvcm1hdENvZWZmKHRoaXMuc3RhdGUuYWxpZ25Db2VmZkIpfS5gLFxuICAgICAgICAnZ29vZCdcbiAgICAgICk7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlRm9jdXNTdGF0ZSgpO1xuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBbnN3ZXIoY29lZmY6IG51bWJlciwgZXhwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBsYXllckNvZWZmID0gY2xlYW5GbG9hdChjb2VmZik7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXJFeHAgPSBNYXRoLnJvdW5kKGV4cCk7XG4gICAgaWYgKHRoaXMuc3RhdGUuY3VycmVudE1pc3Npb24gJiYgKHRoaXMuc3RhdGUuY3VycmVudE1pc3Npb24udHlwZSA9PT0gJ2FkZCcgfHwgdGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbi50eXBlID09PSAnc3VidHJhY3QnKSkge1xuICAgICAgdGhpcy5zdGF0ZS5pc0FsaWduZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zdGF0ZS5hbGlnbkV4cEIgPSB0aGlzLnN0YXRlLmN1cnJlbnRNaXNzaW9uLnRlcm1BLmV4cDtcbiAgICB9XG4gICAgdGhpcy5yZWNvbXB1dGVGb2N1c1N0YXRlKCk7XG4gICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgIHRoaXMudWkucmVuZGVyKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdEFuc3dlcigpOiB2b2lkIHtcbiAgICBjb25zdCBtID0gdGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbjtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhbSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLnN0YXRlLmF0dGVtcHRzQ291bnQgKz0gMTtcblxuICAgIC8vIDEuIENoZWNrIGV4cG9uZW50IGFsaWdubWVudCBmb3IgYWRkL3N1YnRyYWN0XG4gICAgaWYgKChtLnR5cGUgPT09ICdhZGQnIHx8IG0udHlwZSA9PT0gJ3N1YnRyYWN0JykgJiYgIXRoaXMuc3RhdGUuaXNBbGlnbmVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCbHVyV2FybigpO1xuICAgICAgdGhpcy51aS5zZXRGZWVkYmFjayhgQWxpZ24gVGVybSBCIHRvIDEwXiR7bS50ZXJtQS5leHB9IGZpcnN0IGJlZm9yZSBjb21iaW5pbmchYCwgJ3dhcm4nKTtcbiAgICAgIHRoaXMudWkucmVuZGVyKHRoaXMuc3RhdGUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHBsYXllclZhbCA9IHsgY29lZmY6IHRoaXMuc3RhdGUucGxheWVyQ29lZmYsIGV4cDogdGhpcy5zdGF0ZS5wbGF5ZXJFeHAgfTtcbiAgICBjb25zdCBlcXVpdiA9IGlzRXF1aXZhbGVudFNjaShwbGF5ZXJWYWwsIG0udGFyZ2V0KTtcbiAgICBjb25zdCBub3JtID0gaXNOb3JtYWxpemVkQ29lZmYodGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZik7XG5cbiAgICAvLyAyLiBOdW1lcmljYWxseSByaWdodCwgYnV0IFVOTk9STUFMSVpFRCAtPiB0cmlnZ2VyIGVkdWNhdGlvbmFsIExlbnMgQmx1ciBSZS1JbmRleCBzdGVwIVxuICAgIGlmIChlcXVpdiAmJiAhbm9ybSkge1xuICAgICAgdGhpcy5zdGF0ZS5uZWVkc1JlaW5kZXggPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Qmx1cldhcm4oKTtcbiAgICAgIGNvbnN0IGRpckhpbnQgPVxuICAgICAgICBNYXRoLmFicyh0aGlzLnN0YXRlLnBsYXllckNvZWZmKSA+PSAxMFxuICAgICAgICAgID8gJ1NoaWZ0IExlZnQgKFx1MDBGNzEwLCBFeHAgKzEpJ1xuICAgICAgICAgIDogJ1NoaWZ0IFJpZ2h0IChcdTAwRDcxMCwgRXhwIFx1MjIxMjEpJztcbiAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2soXG4gICAgICAgIGBWYWx1ZSBpcyByaWdodCwgYnV0IGxlbnMgaXMgYmx1cnJlZCEgJHtkaXJIaW50fSBzbyAxIFx1MjI2NCBhIDwgMTAuYCxcbiAgICAgICAgJ3dhcm4nXG4gICAgICApO1xuICAgICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgICAgdGhpcy51aS5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMy4gRXhhY3Qgbm9ybWFsaXplZCBtYXRjaCAtPiBMT0NLIElOIVxuICAgIGlmIChlcXVpdiAmJiBub3JtKSB7XG4gICAgICB0aGlzLnN0YXRlLmNvbXBsZXRlZENvdW50ICs9IDE7XG4gICAgICBpZiAoIXRoaXMuY3VycmVudE1pc3Npb25NaXNzZWQpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zdHJlYWsgKz0gMTtcbiAgICAgICAgdGhpcy5zdGF0ZS5tYXhTdHJlYWsgPSBNYXRoLm1heCh0aGlzLnN0YXRlLm1heFN0cmVhaywgdGhpcy5zdGF0ZS5zdHJlYWspO1xuICAgICAgICB0aGlzLnN0YXRlLm11bHRpcGxpZXIgPSBNYXRoLm1pbig1LCAxICsgdGhpcy5zdGF0ZS5zdHJlYWspO1xuICAgICAgfVxuICAgICAgY29uc3QgZ2FpbmVkID0gKDEwMCArIG0udGllciAqIDUwKSAqIHRoaXMuc3RhdGUubXVsdGlwbGllcjtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gZ2FpbmVkO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnN0YXRlLmhpZ2hTY29yZSkge1xuICAgICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZSA9IHRoaXMuc3RhdGUuc2NvcmU7XG4gICAgICAgIHNhdmVTdGF0ZShISUdIX1NDT1JFX0tFWSwgdGhpcy5zdGF0ZS5oaWdoU2NvcmUpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5hdWRpby5wbGF5Rm9jdXNMb2NrKHRoaXMuc3RhdGUubXVsdGlwbGllcik7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJGb2N1c0xvY2tFZmZlY3QoKTtcbiAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2soXG4gICAgICAgIGBGT0NVUyBMT0NLRUQhICske2dhaW5lZH0gcHRzICgke2Zvcm1hdENvZWZmKG0udGFyZ2V0LmNvZWZmKX0gXHUwMEQ3IDEwXiR7bS50YXJnZXQuZXhwfSlgLFxuICAgICAgICAnZ29vZCdcbiAgICAgICk7XG5cbiAgICAgIC8vIEFkdmFuY2UgdG8gbmV4dCBtaXNzaW9uIG9yIHN1bW1hcnlcbiAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLnN0YXRlLm1pc3Npb25JbmRleCArIDE7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5tb2RlID09PSAnZXhwZWRpdGlvbicgJiYgbmV4dElkeCA+PSBFWFBFRElUSU9OX01JU1NJT05TLmxlbmd0aCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlMZXZlbFVwKCk7XG4gICAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgdGhpcy5zeW5jVmlzdWFscygpO1xuICAgICAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMubG9hZE1pc3Npb24obmV4dElkeCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gNC4gSW5jb3JyZWN0IHZhbHVlIC0+IGNvbnN0cnVjdGl2ZSBtYXRoIGhpbnQgKyBsb3NlIDEgbGVucyBpbnRlZ3JpdHkgKyByZXNldCBjaGFpblxuICAgIHRoaXMuY3VycmVudE1pc3Npb25NaXNzZWQgPSB0cnVlO1xuICAgIHRoaXMuc3RhdGUuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN0YXRlLm11bHRpcGxpZXIgPSAxO1xuICAgIHRoaXMuc3RhdGUubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmxpdmVzIC0gMSk7XG4gICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmxpdmVzIDw9IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICAgIHRoaXMudWkucmVuZGVyKHRoaXMuc3RhdGUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGxldCBoaW50ID0gJ0NoZWNrIGJvdGggY29lZmZpY2llbnQgYW5kIHBvd2VyIG9mIDEwLic7XG4gICAgaWYgKG0udHlwZSA9PT0gJ211bHRpcGx5JyAmJiBtLnRlcm1CKSB7XG4gICAgICBoaW50ID0gYE11bHRpcGx5ICR7Zm9ybWF0Q29lZmYobS50ZXJtQS5jb2VmZil9IFx1MDBENyAke2Zvcm1hdENvZWZmKG0udGVybUIuY29lZmYpfSBhbmQgYWRkIGV4cG9uZW50cyAoJHttLnRlcm1BLmV4cH0gKyAke20udGVybUIuZXhwfSkuYDtcbiAgICB9IGVsc2UgaWYgKG0udHlwZSA9PT0gJ2RpdmlkZScgJiYgbS50ZXJtQikge1xuICAgICAgaGludCA9IGBEaXZpZGUgJHtmb3JtYXRDb2VmZihtLnRlcm1BLmNvZWZmKX0gXHUwMEY3ICR7Zm9ybWF0Q29lZmYobS50ZXJtQi5jb2VmZil9IGFuZCBzdWJ0cmFjdCBleHBvbmVudHMgKCR7bS50ZXJtQS5leHB9IFx1MjIxMiAke20udGVybUIuZXhwfSkuYDtcbiAgICB9IGVsc2UgaWYgKG0udHlwZSA9PT0gJ2FkZCcgfHwgbS50eXBlID09PSAnc3VidHJhY3QnKSB7XG4gICAgICBoaW50ID0gYENvbWJpbmUgJHtmb3JtYXRDb2VmZihtLnRlcm1BLmNvZWZmKX0gJHttLnR5cGUgPT09ICdhZGQnID8gJysnIDogJ1x1MjIxMid9ICR7Zm9ybWF0Q29lZmYodGhpcy5zdGF0ZS5hbGlnbkNvZWZmQil9IGF0IDEwXiR7bS50ZXJtQS5leHB9LmA7XG4gICAgfVxuICAgIHRoaXMudWkuc2V0RmVlZGJhY2soaGludCwgJ2VycicpO1xuICAgIHRoaXMuc3luY1Zpc3VhbHMoKTtcbiAgICB0aGlzLnVpLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlRm9jdXNTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBub3JtID0gaXNOb3JtYWxpemVkQ29lZmYodGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZik7XG4gICAgdGhpcy5zdGF0ZS5pc05vcm1hbGl6ZWQgPSBub3JtO1xuICAgIHRoaXMuc3RhdGUuaXNCbHVycmVkID0gIW5vcm0gfHwgIXRoaXMuc3RhdGUuaXNBbGlnbmVkO1xuICAgIHRoaXMuc3RhdGUucGxheWVyID0ge1xuICAgICAgc2NhbGU6IHRoaXMuc3RhdGUuc2NhbGUsXG4gICAgICBjb2VmZjogdGhpcy5zdGF0ZS5wbGF5ZXJDb2VmZixcbiAgICAgIGV4cDogdGhpcy5zdGF0ZS5wbGF5ZXJFeHAsXG4gICAgICBmb2N1c2VkOiAhdGhpcy5zdGF0ZS5pc0JsdXJyZWQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUJsdXJBbW91bnQoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIDA7XG4gICAgaWYgKCF0aGlzLnN0YXRlLmlzQWxpZ25lZCkgcmV0dXJuIDAuNzI7XG4gICAgY29uc3QgYyA9IE1hdGguYWJzKHRoaXMuc3RhdGUucGxheWVyQ29lZmYpO1xuICAgIGlmIChjIDw9IDApIHJldHVybiAxO1xuICAgIGlmIChpc05vcm1hbGl6ZWRDb2VmZihjKSkgcmV0dXJuIDA7XG4gICAgY29uc3QgbG9nRGlzdCA9IE1hdGguYWJzKE1hdGguZmxvb3IoTWF0aC5sb2cxMChjKSkpO1xuICAgIHJldHVybiBNYXRoLm1pbigxLCAwLjQyICsgbG9nRGlzdCAqIDAuMjIpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVmlzdWFscygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmUpIHJldHVybjtcbiAgICBjb25zdCBzcGVjID0gdGhpcy5zdGF0ZS5jdXJyZW50TWlzc2lvbj8uc3BlY2ltZW4gPz8gJ3NwZWNfZXhvcGxhbmV0JztcbiAgICB0aGlzLnNjZW5lLnNldFZpc3VhbFN0YXRlKHtcbiAgICAgIHNjYWxlTW9kZTogdGhpcy5zdGF0ZS5zY2FsZSxcbiAgICAgIHNwZWNpbWVuOiBzcGVjLFxuICAgICAgYmx1ckFtb3VudDogdGhpcy5jb21wdXRlQmx1ckFtb3VudCgpLFxuICAgICAgbXVsdGlwbGllcjogdGhpcy5zdGF0ZS5tdWx0aXBsaWVyLFxuICAgICAgaXNQbGF5aW5nOiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc2NlbmUuc3RlcFNpbShkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZ2FtZT8ubG9vcD8uc2xlZXAoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5nYW1lPy5sb29wPy53YWtlKCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAobW9kZSkgPT4gdGhpcy5zdGFydEdhbWUobW9kZSksXG4gICAgICB0b2dnbGVTY2FsZTogKCkgPT4gdGhpcy50b2dnbGVTY2FsZSgpLFxuICAgICAgc2hpZnREZWNpbWFsOiAoZGlyKSA9PiB0aGlzLnNoaWZ0RGVjaW1hbChkaXIpLFxuICAgICAgc2V0QW5zd2VyOiAoY29lZmYsIGV4cCkgPT4gdGhpcy5zZXRBbnN3ZXIoY29lZmYsIGV4cCksXG4gICAgICBzdWJtaXRBbnN3ZXI6ICgpID0+IHRoaXMuc3VibWl0QW5zd2VyKCksXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5jb25zdCBjb250cm9sbGVyID0gbmV3IE1hZ25pdHVkZURpYWxDb250cm9sbGVyKCk7XG5jb250cm9sbGVyLmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IE1pc3Npb24sIFNjYWxlTW9kZSwgU2NpTnVtLCBTcGVjaW1lbktleSB9IGZyb20gJy4uL3R5cGVzJztcblxuLyoqIFJvdW5kIGZsb2F0aW5nIHBvaW50IG5vaXNlIHRvIDggc2lnbmlmaWNhbnQgZGlnaXRzIHNvIDQuNTAwMDAwMDAwMDAwMDAxIGJlY29tZXMgNC41ICovXG5leHBvcnQgZnVuY3Rpb24gY2xlYW5GbG9hdChuOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoIU51bWJlci5pc0Zpbml0ZShuKSB8fCBNYXRoLmFicyhuKSA8IDFlLTEyKSByZXR1cm4gMDtcbiAgcmV0dXJuIE51bWJlcihuLnRvUHJlY2lzaW9uKDgpKTtcbn1cblxuLyoqIENoZWNrIGlmIGEgY29lZmZpY2llbnQgc2l0cyBzdHJpY3RseSBpbiBbMSwgMTApICovXG5leHBvcnQgZnVuY3Rpb24gaXNOb3JtYWxpemVkQ29lZmYoY29lZmY6IG51bWJlcik6IGJvb2xlYW4ge1xuICBjb25zdCBhID0gTWF0aC5hYnMoY2xlYW5GbG9hdChjb2VmZikpO1xuICByZXR1cm4gYSA+PSAxIC0gMWUtOSAmJiBhIDwgMTAgLSAxZS05O1xufVxuXG4vKiogTm9ybWFsaXplIGFueSBub24temVybyAoY29lZmYsIGV4cCkgcGFpciBpbnRvIDEgPD0gfGNvZWZmfCA8IDEwICovXG5leHBvcnQgZnVuY3Rpb24gbm9ybWFsaXplU2NpKGNvZWZmOiBudW1iZXIsIGV4cDogbnVtYmVyKTogU2NpTnVtIHtcbiAgbGV0IGMgPSBjbGVhbkZsb2F0KGNvZWZmKTtcbiAgbGV0IGUgPSBNYXRoLnJvdW5kKGV4cCk7XG4gIGlmIChjID09PSAwKSByZXR1cm4geyBjb2VmZjogMCwgZXhwOiAwIH07XG4gIHdoaWxlIChNYXRoLmFicyhjKSA+PSAxMCAtIDFlLTkpIHtcbiAgICBjID0gY2xlYW5GbG9hdChjIC8gMTApO1xuICAgIGUgKz0gMTtcbiAgfVxuICB3aGlsZSAoTWF0aC5hYnMoYykgPCAxIC0gMWUtOSkge1xuICAgIGMgPSBjbGVhbkZsb2F0KGMgKiAxMCk7XG4gICAgZSAtPSAxO1xuICB9XG4gIHJldHVybiB7IGNvZWZmOiBjbGVhbkZsb2F0KGMpLCBleHA6IGUgfTtcbn1cblxuLyoqIFNoaWZ0IGRlY2ltYWwgcG9pbnQgd2hpbGUgcHJlc2VydmluZyBleGFjdCBtYXRoZW1hdGljYWwgdmFsdWU6XG4gKiBkaXIgPSArMSAtPiBkaXZpZGUgY29lZmYgYnkgMTAsIGV4cG9uZW50ICsgMSAoZS5nLiA0NSB4IDEwXjYgLT4gNC41IHggMTBeNylcbiAqIGRpciA9IC0xIC0+IG11bHRpcGx5IGNvZWZmIGJ5IDEwLCBleHBvbmVudCAtIDEgKGUuZy4gMC40NSB4IDEwXjggLT4gNC41IHggMTBeNylcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNoaWZ0U2NpKGNvZWZmOiBudW1iZXIsIGV4cDogbnVtYmVyLCBkaXI6IDEgfCAtMSk6IFNjaU51bSB7XG4gIGlmIChkaXIgPT09IDEpIHtcbiAgICByZXR1cm4geyBjb2VmZjogY2xlYW5GbG9hdChjb2VmZiAvIDEwKSwgZXhwOiBleHAgKyAxIH07XG4gIH1cbiAgcmV0dXJuIHsgY29lZmY6IGNsZWFuRmxvYXQoY29lZmYgKiAxMCksIGV4cDogZXhwIC0gMSB9O1xufVxuXG4vKiogRm9ybWF0IGEgY29lZmZpY2llbnQgY2xlYW5seSB3aXRob3V0IHNjaWVudGlmaWMgZS1ub3RhdGlvbiB1bmxlc3MgZXh0cmVtZSAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdENvZWZmKG46IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGMgPSBjbGVhbkZsb2F0KG4pO1xuICBpZiAoYyA9PT0gMCkgcmV0dXJuICcwJztcbiAgaWYgKE1hdGguYWJzKGMpID49IDFlOSB8fCBNYXRoLmFicyhjKSA8IDFlLTYpIHtcbiAgICByZXR1cm4gYy50b1ByZWNpc2lvbig0KTtcbiAgfVxuICAvLyBDb252ZXJ0IHdpdGhvdXQgdHJhaWxpbmcgemVyb3NcbiAgY29uc3Qgc3RyID0gYy50b0ZpeGVkKDYpLnJlcGxhY2UoL1xcLj8wKyQvLCAnJyk7XG4gIHJldHVybiBzdHIgPT09ICctMCcgPyAnMCcgOiBzdHI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRFeHBhbmRlZChuOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBjID0gY2xlYW5GbG9hdChuKTtcbiAgaWYgKE1hdGguYWJzKGMpID49IDEwMDApIHtcbiAgICByZXR1cm4gYy50b0xvY2FsZVN0cmluZygnZW4tVVMnLCB7IG1heGltdW1GcmFjdGlvbkRpZ2l0czogNCB9KTtcbiAgfVxuICByZXR1cm4gZm9ybWF0Q29lZmYoYyk7XG59XG5cbi8qKiBDb21wYXJlIHR3byBzY2llbnRpZmljIG5vdGF0aW9uIG51bWJlcnMgZm9yIG51bWVyaWNhbCBlcXVpdmFsZW5jZSB3aXRoaW4gdG9sZXJhbmNlICovXG5leHBvcnQgZnVuY3Rpb24gaXNFcXVpdmFsZW50U2NpKGE6IFNjaU51bSwgYjogU2NpTnVtLCByZWxUb2wgPSAxZS0zKTogYm9vbGVhbiB7XG4gIGNvbnN0IG5hID0gbm9ybWFsaXplU2NpKGEuY29lZmYsIGEuZXhwKTtcbiAgY29uc3QgbmIgPSBub3JtYWxpemVTY2koYi5jb2VmZiwgYi5leHApO1xuICBpZiAobmEuY29lZmYgPT09IDAgJiYgbmIuY29lZmYgPT09IDApIHJldHVybiB0cnVlO1xuICBpZiAobmEuZXhwICE9PSBuYi5leHApIHJldHVybiBmYWxzZTtcbiAgcmV0dXJuIE1hdGguYWJzKG5hLmNvZWZmIC0gbmIuY29lZmYpIDw9IE1hdGgubWF4KHJlbFRvbCAqIE1hdGguYWJzKG5iLmNvZWZmKSwgMWUtNCk7XG59XG5cbmV4cG9ydCBjb25zdCBFWFBFRElUSU9OX01JU1NJT05TOiBNaXNzaW9uW10gPSBbXG4gIC8vIFRJRVIgMTogTk9STUFMSVpBVElPTlxuICB7XG4gICAgaWQ6IDEsXG4gICAgdGllcjogMSxcbiAgICB0eXBlOiAnbm9ybWFsaXplJyxcbiAgICBzY2FsZTogJ3RlbGVzY29wZScsXG4gICAgc3BlY2ltZW46ICdzcGVjX2V4b3BsYW5ldCcsXG4gICAgdGl0bGU6ICdPcmJpdGFsIFJlbGF5IENhbGlicmF0aW9uJyxcbiAgICBkZXNjcmlwdGlvbjogJ1NoaWZ0IHRoZSBkZWNpbWFsIHNvIHRoZSBsZWFkaW5nIGNvZWZmaWNpZW50IHNpdHMgaW4gWzEsIDEwKSB0byBzaGFycGVuIHRoZSByYWRpbyB0ZWxlc2NvcGUuJyxcbiAgICB1bml0OiAnbScsXG4gICAgdGVybUE6IHsgY29lZmY6IDQ1LCBleHA6IDYgfSxcbiAgICB0YXJnZXQ6IHsgY29lZmY6IDQuNSwgZXhwOiA3IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aWVyOiAxLFxuICAgIHR5cGU6ICdub3JtYWxpemUnLFxuICAgIHNjYWxlOiAnbWljcm9zY29wZScsXG4gICAgc3BlY2ltZW46ICdzcGVjX3ZpcnVzJyxcbiAgICB0aXRsZTogJ1ZpcmFsIENhcHNpZCBGb2N1cycsXG4gICAgZGVzY3JpcHRpb246ICdUaGUgZWxlY3Ryb24gbWljcm9zY29wZSBsZW5zIGlzIGJsdXJyZWQuIFJlLWluZGV4IHRoZSBjYXBzaWQgZGlhbWV0ZXIgaW50byBbMSwgMTApLicsXG4gICAgdW5pdDogJ20nLFxuICAgIHRlcm1BOiB7IGNvZWZmOiAwLjAzMiwgZXhwOiAtNSB9LFxuICAgIHRhcmdldDogeyBjb2VmZjogMy4yLCBleHA6IC03IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aWVyOiAxLFxuICAgIHR5cGU6ICdub3JtYWxpemUnLFxuICAgIHNjYWxlOiAndGVsZXNjb3BlJyxcbiAgICBzcGVjaW1lbjogJ3NwZWNfcHVsc2FyJyxcbiAgICB0aXRsZTogJ0x1bmFyIExhc2VyIFRlbGVtZXRyeScsXG4gICAgZGVzY3JpcHRpb246ICdDb252ZXJ0IHRoaXMgcmF3IHN0YW5kYXJkLWZvcm0gcmFuZ2UgaW50byBub3JtYWxpemVkIHNjaWVudGlmaWMgbm90YXRpb24uJyxcbiAgICB1bml0OiAnbScsXG4gICAgdGVybUE6IHsgY29lZmY6IDM4NDAwMDAsIGV4cDogMCB9LFxuICAgIHNob3dFeHBhbmRlZEE6IHRydWUsXG4gICAgdGFyZ2V0OiB7IGNvZWZmOiAzLjg0LCBleHA6IDYgfSxcbiAgfSxcbiAgLy8gVElFUiAyOiBNVUxUSVBMWSAmIERJVklERSBBQ1JPU1MgRVhUUkVNRSBTQ0FMRVNcbiAge1xuICAgIGlkOiA0LFxuICAgIHRpZXI6IDIsXG4gICAgdHlwZTogJ211bHRpcGx5JyxcbiAgICBzY2FsZTogJ21pY3Jvc2NvcGUnLFxuICAgIHNwZWNpbWVuOiAnc3BlY19kbmEnLFxuICAgIHRpdGxlOiAnTmFub3R1YmUgQXJyYXkgU3BhbicsXG4gICAgZGVzY3JpcHRpb246ICdNdWx0aXBseSB0aGUgc3RyYW5kIGNvdW50IGJ5IGEgc2luZ2xlIHZpcmFsIGRpYW1ldGVyLCB0aGVuIG5vcm1hbGl6ZSB0aGUgcmVzdWx0IGludG8gWzEsIDEwKS4nLFxuICAgIHVuaXQ6ICdtJyxcbiAgICB0ZXJtQTogeyBjb2VmZjogNCwgZXhwOiAzIH0sXG4gICAgdGVybUI6IHsgY29lZmY6IDMuNSwgZXhwOiAtOCB9LFxuICAgIHRhcmdldDogeyBjb2VmZjogMS40LCBleHA6IC00IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICB0aWVyOiAyLFxuICAgIHR5cGU6ICdtdWx0aXBseScsXG4gICAgc2NhbGU6ICd0ZWxlc2NvcGUnLFxuICAgIHNwZWNpbWVuOiAnc3BlY19wdWxzYXInLFxuICAgIHRpdGxlOiAnUHVsc2FyIFNpZ25hbCBSZWFjaCcsXG4gICAgZGVzY3JpcHRpb246ICdNdWx0aXBseSBzaWduYWwgZHVyYXRpb24gYnkgbGlnaHQgc3BlZWQgdG8gZmluZCB0b3RhbCBkaXN0YW5jZS4gUmUtaW5kZXggaWYgY29lZmZpY2llbnQgXHUyMjY1IDEwLicsXG4gICAgdW5pdDogJ20nLFxuICAgIHRlcm1BOiB7IGNvZWZmOiA2LCBleHA6IDQgfSxcbiAgICB0ZXJtQjogeyBjb2VmZjogMywgZXhwOiA4IH0sXG4gICAgdGFyZ2V0OiB7IGNvZWZmOiAxLjgsIGV4cDogMTMgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHRpZXI6IDIsXG4gICAgdHlwZTogJ2RpdmlkZScsXG4gICAgc2NhbGU6ICdtaWNyb3Njb3BlJyxcbiAgICBzcGVjaW1lbjogJ3NwZWNfdmlydXMnLFxuICAgIHRpdGxlOiAnQ2FwaWxsYXJ5IFZpcnVzIENvdW50JyxcbiAgICBkZXNjcmlwdGlvbjogJ0RpdmlkZSB0aGUgY2FwaWxsYXJ5IGRpYW1ldGVyIGJ5IG9uZSB2aXJhbCBkaWFtZXRlciB0byBmaW5kIGhvdyBtYW55IGZpdCBzaWRlLWJ5LXNpZGUuJyxcbiAgICB1bml0OiAnXHUwMEQ3JyxcbiAgICB0ZXJtQTogeyBjb2VmZjogOC40LCBleHA6IC01IH0sXG4gICAgdGVybUI6IHsgY29lZmY6IDIuMSwgZXhwOiAtOCB9LFxuICAgIHRhcmdldDogeyBjb2VmZjogNCwgZXhwOiAzIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNyxcbiAgICB0aWVyOiAyLFxuICAgIHR5cGU6ICdkaXZpZGUnLFxuICAgIHNjYWxlOiAndGVsZXNjb3BlJyxcbiAgICBzcGVjaW1lbjogJ3NwZWNfZXhvcGxhbmV0JyxcbiAgICB0aXRsZTogJ0Nvc21pYy10by1OYW5vIFNjYWxlIFJhdGlvJyxcbiAgICBkZXNjcmlwdGlvbjogJ0NvbXBhcmUgYSBwbGFuZXRhcnkgb3JiaXQgKDEwXHUwMEI5XHUwMEI5IG0pIGFnYWluc3QgYSB2aXJhbCBkaWFtZXRlciAoMTBcdTIwN0JcdTIwNzggbSkgYnkgZGl2aWRpbmcuJyxcbiAgICB1bml0OiAnXHUwMEQ3JyxcbiAgICB0ZXJtQTogeyBjb2VmZjogOS42LCBleHA6IDExIH0sXG4gICAgdGVybUI6IHsgY29lZmY6IDMuMiwgZXhwOiAtOCB9LFxuICAgIHRhcmdldDogeyBjb2VmZjogMywgZXhwOiAxOSB9LFxuICB9LFxuICAvLyBUSUVSIDM6IEFERCAmIFNVQlRSQUNUIFdJVEggRVhQT05FTlQgQUxJR05NRU5UXG4gIHtcbiAgICBpZDogOCxcbiAgICB0aWVyOiAzLFxuICAgIHR5cGU6ICdhZGQnLFxuICAgIHNjYWxlOiAndGVsZXNjb3BlJyxcbiAgICBzcGVjaW1lbjogJ3NwZWNfZXhvcGxhbmV0JyxcbiAgICB0aXRsZTogJ1R3aW4gUHJvYmUgVHJhamVjdG9yeScsXG4gICAgZGVzY3JpcHRpb246ICdBbGlnbiBUZXJtIEIgdG8gbWF0Y2ggMTBcdTIwNzcgZmlyc3QsIHRoZW4gYWRkIHRoZSB0d28gb3JiaXRhbCBsZWdzIHRvZ2V0aGVyLicsXG4gICAgdW5pdDogJ20nLFxuICAgIHRlcm1BOiB7IGNvZWZmOiA0LjIsIGV4cDogNyB9LFxuICAgIHRlcm1COiB7IGNvZWZmOiAzLjUsIGV4cDogNiB9LFxuICAgIHRhcmdldDogeyBjb2VmZjogNC41NSwgZXhwOiA3IH0sXG4gIH0sXG4gIHtcbiAgICBpZDogOSxcbiAgICB0aWVyOiAzLFxuICAgIHR5cGU6ICdhZGQnLFxuICAgIHNjYWxlOiAnbWljcm9zY29wZScsXG4gICAgc3BlY2ltZW46ICdzcGVjX2RuYScsXG4gICAgdGl0bGU6ICdETkEtTmFub3R1YmUgQnJpZGdlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0FsaWduIGV4cG9uZW50cyB0byAxMFx1MjA3Qlx1MjA3NywgYWRkIHRoZSBzZWdtZW50cywgdGhlbiByZS1pbmRleCB0aGUgc3VtIGludG8gWzEsIDEwKS4nLFxuICAgIHVuaXQ6ICdtJyxcbiAgICB0ZXJtQTogeyBjb2VmZjogOS40LCBleHA6IC03IH0sXG4gICAgdGVybUI6IHsgY29lZmY6IDgsIGV4cDogLTggfSxcbiAgICB0YXJnZXQ6IHsgY29lZmY6IDEuMDIsIGV4cDogLTYgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAxMCxcbiAgICB0aWVyOiAzLFxuICAgIHR5cGU6ICdzdWJ0cmFjdCcsXG4gICAgc2NhbGU6ICd0ZWxlc2NvcGUnLFxuICAgIHNwZWNpbWVuOiAnc3BlY19wdWxzYXInLFxuICAgIHRpdGxlOiAnUGVyaWhlbGlvbiBPcmJpdCBEZWx0YScsXG4gICAgZGVzY3JpcHRpb246ICdBbGlnbiBUZXJtIEIgdG8gMTBcdTAwQjlcdTAwQjksIHRoZW4gc3VidHJhY3QgdG8gZmluZCB0aGUgZXhvcGxhbmV0IG9yYml0IGNvcnJlY3Rpb24uJyxcbiAgICB1bml0OiAnbScsXG4gICAgdGVybUE6IHsgY29lZmY6IDYuMiwgZXhwOiAxMSB9LFxuICAgIHRlcm1COiB7IGNvZWZmOiA4LCBleHA6IDEwIH0sXG4gICAgdGFyZ2V0OiB7IGNvZWZmOiA1LjQsIGV4cDogMTEgfSxcbiAgfSxcbl07XG5cbmNvbnN0IEVORExFU1NfQ09TTUlDX1NQRUNJTUVOUzogU3BlY2ltZW5LZXlbXSA9IFsnc3BlY19leG9wbGFuZXQnLCAnc3BlY19wdWxzYXInXTtcbmNvbnN0IEVORExFU1NfTkFOT19TUEVDSU1FTlM6IFNwZWNpbWVuS2V5W10gPSBbJ3NwZWNfdmlydXMnLCAnc3BlY19kbmEnXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlRW5kbGVzc01pc3Npb24obWlzc2lvbk51bWJlcjogbnVtYmVyKTogTWlzc2lvbiB7XG4gIGNvbnN0IHNjYWxlOiBTY2FsZU1vZGUgPSBtaXNzaW9uTnVtYmVyICUgMiA9PT0gMSA/ICd0ZWxlc2NvcGUnIDogJ21pY3Jvc2NvcGUnO1xuICBjb25zdCBzcGVjaW1lblBvb2wgPSBzY2FsZSA9PT0gJ3RlbGVzY29wZScgPyBFTkRMRVNTX0NPU01JQ19TUEVDSU1FTlMgOiBFTkRMRVNTX05BTk9fU1BFQ0lNRU5TO1xuICBjb25zdCBzcGVjaW1lbiA9IHNwZWNpbWVuUG9vbFttaXNzaW9uTnVtYmVyICUgc3BlY2ltZW5Qb29sLmxlbmd0aF07XG4gIGNvbnN0IGtpbmRzOiBBcnJheTwnbm9ybWFsaXplJyB8ICdtdWx0aXBseScgfCAnZGl2aWRlJyB8ICdhZGQnIHwgJ3N1YnRyYWN0Jz4gPSBbXG4gICAgJ25vcm1hbGl6ZScsXG4gICAgJ211bHRpcGx5JyxcbiAgICAnZGl2aWRlJyxcbiAgICAnYWRkJyxcbiAgICAnc3VidHJhY3QnLFxuICBdO1xuICBjb25zdCB0eXBlID0ga2luZHNbKG1pc3Npb25OdW1iZXIgLSAxKSAlIGtpbmRzLmxlbmd0aF07XG4gIGNvbnN0IGJhc2VFeHAgPSBzY2FsZSA9PT0gJ3RlbGVzY29wZScgPyA2ICsgKChtaXNzaW9uTnVtYmVyICogMykgJSA5KSA6IC05ICsgKChtaXNzaW9uTnVtYmVyICogMikgJSA0KTtcblxuICBpZiAodHlwZSA9PT0gJ25vcm1hbGl6ZScpIHtcbiAgICBjb25zdCBiYXNlQ29lZmYgPSBjbGVhbkZsb2F0KDEuMiArICgobWlzc2lvbk51bWJlciAqIDEuNykgJSA3LjUpKTtcbiAgICBjb25zdCBzaGlmdFN0ZXBzID0gbWlzc2lvbk51bWJlciAlIDMgPT09IDAgPyAtMiA6IDI7XG4gICAgY29uc3QgcmF3Q29lZmYgPSBjbGVhbkZsb2F0KGJhc2VDb2VmZiAqIE1hdGgucG93KDEwLCBzaGlmdFN0ZXBzKSk7XG4gICAgY29uc3QgcmF3RXhwID0gYmFzZUV4cCAtIHNoaWZ0U3RlcHM7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBtaXNzaW9uTnVtYmVyLFxuICAgICAgdGllcjogMSxcbiAgICAgIHR5cGU6ICdub3JtYWxpemUnLFxuICAgICAgc2NhbGUsXG4gICAgICBzcGVjaW1lbixcbiAgICAgIHRpdGxlOiBzY2FsZSA9PT0gJ3RlbGVzY29wZScgPyBgRGVlcC1TcGFjZSBTd2VlcCAjJHttaXNzaW9uTnVtYmVyfWAgOiBgTmFubyBTY2FuICMke21pc3Npb25OdW1iZXJ9YCxcbiAgICAgIGRlc2NyaXB0aW9uOiAnUmUtaW5kZXggdGhlIGJsdXJyZWQgbWVhc3VyZW1lbnQgc28gdGhlIGxlYWRpbmcgY29lZmZpY2llbnQgbGllcyBpbiBbMSwgMTApLicsXG4gICAgICB1bml0OiAnbScsXG4gICAgICB0ZXJtQTogeyBjb2VmZjogcmF3Q29lZmYsIGV4cDogcmF3RXhwIH0sXG4gICAgICB0YXJnZXQ6IG5vcm1hbGl6ZVNjaShyYXdDb2VmZiwgcmF3RXhwKSxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHR5cGUgPT09ICdtdWx0aXBseScpIHtcbiAgICBjb25zdCBhMSA9IFsyLCAyLjUsIDMsIDQsIDUsIDYsIDhdW21pc3Npb25OdW1iZXIgJSA3XTtcbiAgICBjb25zdCBhMiA9IFsxLjUsIDIsIDIuNSwgMywgNCwgNC41XVsobWlzc2lvbk51bWJlciArIDIpICUgNl07XG4gICAgY29uc3QgZTEgPSBiYXNlRXhwO1xuICAgIGNvbnN0IGUyID0gc2NhbGUgPT09ICd0ZWxlc2NvcGUnID8gMyArIChtaXNzaW9uTnVtYmVyICUgNCkgOiAtMyAtIChtaXNzaW9uTnVtYmVyICUgMyk7XG4gICAgY29uc3QgdGFyZ2V0ID0gbm9ybWFsaXplU2NpKGExICogYTIsIGUxICsgZTIpO1xuICAgIHJldHVybiB7XG4gICAgICBpZDogbWlzc2lvbk51bWJlcixcbiAgICAgIHRpZXI6IDIsXG4gICAgICB0eXBlOiAnbXVsdGlwbHknLFxuICAgICAgc2NhbGUsXG4gICAgICBzcGVjaW1lbixcbiAgICAgIHRpdGxlOiBzY2FsZSA9PT0gJ3RlbGVzY29wZScgPyBgT3JiaXRhbCBBcnJheSAjJHttaXNzaW9uTnVtYmVyfWAgOiBgTW9sZWN1bGFyIENsdXN0ZXIgIyR7bWlzc2lvbk51bWJlcn1gLFxuICAgICAgZGVzY3JpcHRpb246ICdNdWx0aXBseSB0aGUgbWVhc3VyZW1lbnRzIGFuZCBub3JtYWxpemUgdGhlIHByb2R1Y3QgaW50byBbMSwgMTApLicsXG4gICAgICB1bml0OiAnbScsXG4gICAgICB0ZXJtQTogeyBjb2VmZjogYTEsIGV4cDogZTEgfSxcbiAgICAgIHRlcm1COiB7IGNvZWZmOiBhMiwgZXhwOiBlMiB9LFxuICAgICAgdGFyZ2V0LFxuICAgIH07XG4gIH1cblxuICBpZiAodHlwZSA9PT0gJ2RpdmlkZScpIHtcbiAgICBjb25zdCBxdW90aWVudCA9IFsyLCAyLjUsIDMsIDQsIDUsIDZdW21pc3Npb25OdW1iZXIgJSA2XTtcbiAgICBjb25zdCBkaXZpc29yID0gWzEuMiwgMS41LCAyLCAyLjQsIDNdWyhtaXNzaW9uTnVtYmVyICsgMSkgJSA1XTtcbiAgICBjb25zdCByYXdBID0gbm9ybWFsaXplU2NpKHF1b3RpZW50ICogZGl2aXNvciwgYmFzZUV4cCk7XG4gICAgY29uc3QgZUIgPSBzY2FsZSA9PT0gJ3RlbGVzY29wZScgPyBiYXNlRXhwIC0gNSA6IGJhc2VFeHAgLSAzO1xuICAgIGNvbnN0IHRhcmdldCA9IG5vcm1hbGl6ZVNjaShyYXdBLmNvZWZmIC8gZGl2aXNvciwgcmF3QS5leHAgLSBlQik7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBtaXNzaW9uTnVtYmVyLFxuICAgICAgdGllcjogMixcbiAgICAgIHR5cGU6ICdkaXZpZGUnLFxuICAgICAgc2NhbGUsXG4gICAgICBzcGVjaW1lbixcbiAgICAgIHRpdGxlOiBgU2NhbGUgUmF0aW8gQ2hlY2sgIyR7bWlzc2lvbk51bWJlcn1gLFxuICAgICAgZGVzY3JpcHRpb246ICdEaXZpZGUgVGVybSBBIGJ5IFRlcm0gQiBhbmQgbm9ybWFsaXplIHRoZSBxdW90aWVudCBpbnRvIFsxLCAxMCkuJyxcbiAgICAgIHVuaXQ6ICdcdTAwRDcnLFxuICAgICAgdGVybUE6IHJhd0EsXG4gICAgICB0ZXJtQjogeyBjb2VmZjogZGl2aXNvciwgZXhwOiBlQiB9LFxuICAgICAgdGFyZ2V0LFxuICAgIH07XG4gIH1cblxuICBpZiAodHlwZSA9PT0gJ2FkZCcpIHtcbiAgICBjb25zdCBhMSA9IFszLjUsIDUuNCwgNy44LCA4LjYsIDkuMl1bbWlzc2lvbk51bWJlciAlIDVdO1xuICAgIGNvbnN0IGEyID0gWzQsIDYsIDgsIDUsIDldWyhtaXNzaW9uTnVtYmVyICsgMSkgJSA1XTtcbiAgICBjb25zdCBlMSA9IGJhc2VFeHA7XG4gICAgY29uc3QgZTIgPSBiYXNlRXhwIC0gMTtcbiAgICBjb25zdCB0YXJnZXQgPSBub3JtYWxpemVTY2koYTEgKyBhMiAvIDEwLCBlMSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBtaXNzaW9uTnVtYmVyLFxuICAgICAgdGllcjogMyxcbiAgICAgIHR5cGU6ICdhZGQnLFxuICAgICAgc2NhbGUsXG4gICAgICBzcGVjaW1lbixcbiAgICAgIHRpdGxlOiBgQWxpZ25lZCBTdW0gIyR7bWlzc2lvbk51bWJlcn1gLFxuICAgICAgZGVzY3JpcHRpb246ICdBbGlnbiBUZXJtIEIgdG8gbWF0Y2ggVGVybSBBXHUyMDE5cyBwb3dlciBvZiAxMCwgdGhlbiBhZGQgYW5kIG5vcm1hbGl6ZS4nLFxuICAgICAgdW5pdDogJ20nLFxuICAgICAgdGVybUE6IHsgY29lZmY6IGExLCBleHA6IGUxIH0sXG4gICAgICB0ZXJtQjogeyBjb2VmZjogYTIsIGV4cDogZTIgfSxcbiAgICAgIHRhcmdldCxcbiAgICB9O1xuICB9XG5cbiAgLy8gc3VidHJhY3RcbiAgY29uc3QgYTEgPSBbNS4yLCA2LjQsIDcuNSwgOC4yLCA5LjFdW21pc3Npb25OdW1iZXIgJSA1XTtcbiAgY29uc3QgYTIgPSBbNCwgNiwgNSwgNywgOF1bKG1pc3Npb25OdW1iZXIgKyAyKSAlIDVdO1xuICBjb25zdCBlMSA9IGJhc2VFeHA7XG4gIGNvbnN0IGUyID0gYmFzZUV4cCAtIDE7XG4gIGNvbnN0IHRhcmdldCA9IG5vcm1hbGl6ZVNjaShhMSAtIGEyIC8gMTAsIGUxKTtcbiAgcmV0dXJuIHtcbiAgICBpZDogbWlzc2lvbk51bWJlcixcbiAgICB0aWVyOiAzLFxuICAgIHR5cGU6ICdzdWJ0cmFjdCcsXG4gICAgc2NhbGUsXG4gICAgc3BlY2ltZW4sXG4gICAgdGl0bGU6IGBBbGlnbmVkIERlbHRhICMke21pc3Npb25OdW1iZXJ9YCxcbiAgICBkZXNjcmlwdGlvbjogJ0FsaWduIFRlcm0gQiB0byBtYXRjaCBUZXJtIEFcdTIwMTlzIHBvd2VyIG9mIDEwLCB0aGVuIHN1YnRyYWN0IGFuZCBub3JtYWxpemUuJyxcbiAgICB1bml0OiAnbScsXG4gICAgdGVybUE6IHsgY29lZmY6IGExLCBleHA6IGUxIH0sXG4gICAgdGVybUI6IHsgY29lZmY6IGEyLCBleHA6IGUyIH0sXG4gICAgdGFyZ2V0LFxuICB9O1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX29ic2VydmF0b3J5Lm1wMycsXG4gIGRpYWw6ICdhc3NldHMvYXVkaW8vc2Z4X2RpYWwud2F2JyxcbiAgc2hpZnQ6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWZ0LndhdicsXG4gIGZvY3VzTG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfZm9jdXNfbG9jay53YXYnLFxuICBibHVyV2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfYmx1cl93YXJuLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICBzd2l0Y2hNb2RlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zd2l0Y2gud2F2JyxcbiAgbGV2ZWxVcDogJ2Fzc2V0cy9hdWRpby9zZnhfbGV2ZWxfdXAud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkaW5nU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHRyYWNrc1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdtZG9fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMubG9hZGluZ1N0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5sb2FkaW5nU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgICAgICAgdGhpcy50cmFja3NSZWFkeSA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy50cmFja3NSZWFkeSAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBhdXRvcGxheSBlcnJvcnMgaW4gaGVhZGxlc3MgY29udGV4dHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheURpYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRyYWNrc1JlYWR5KSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZGlhbCcsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNoaWZ0KGRpcjogMSB8IC0xKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRyYWNrc1JlYWR5KSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc2hpZnQnLCB7IHZvbHVtZTogMC42NSwgcmF0ZTogZGlyID09PSAxID8gMS4wOCA6IDAuOTIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUZvY3VzTG9jayhtdWx0aXBsaWVyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMS4yOCwgMC45NiArIG11bHRpcGxpZXIgKiAwLjA2KTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdmb2N1c0xvY2snLCB7IHZvbHVtZTogMC44LCByYXRlIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlCbHVyV2FybigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdibHVyV2FybicsIHsgdm9sdW1lOiAwLjYsIG1pbkdhcE1zOiAyNjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUVycm9yKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50cmFja3NSZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2Vycm9yJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN3aXRjaCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdzd2l0Y2hNb2RlJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TGV2ZWxVcCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhY2tzUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdsZXZlbFVwJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgU2NhbGVNb2RlLCBTcGVjaW1lbktleSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXJQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCdXJzdFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ1RlbGVzY29wZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZ01pY3Jvc2NvcGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdmlnbmV0dGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGFydGljbGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmluZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBidXJzdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHNwZWNpbWVuTWFpbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzcGVjaW1lbkdob3N0czogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcblxuICBwcml2YXRlIHN0YXJzOiBTdGFyUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGJ1cnN0czogQnVyc3RQYXJ0aWNsZVtdID0gW107XG5cbiAgLy8gVmlzdWFsIHN0YXRlIGRyaXZlbiBieSBjb250cm9sbGVyXG4gIHByaXZhdGUgc2NhbGVNb2RlOiBTY2FsZU1vZGUgPSAndGVsZXNjb3BlJztcbiAgcHJpdmF0ZSB0YXJnZXRTY29wZUFscGhhID0gMDsgLy8gMCA9IHRlbGVzY29wZSwgMSA9IG1pY3Jvc2NvcGVcbiAgcHJpdmF0ZSBjdXJyZW50U2NvcGVBbHBoYSA9IDA7XG5cbiAgcHJpdmF0ZSBjdXJyZW50U3BlY2ltZW46IFNwZWNpbWVuS2V5ID0gJ3NwZWNfZXhvcGxhbmV0JztcbiAgcHJpdmF0ZSB0YXJnZXRCbHVyID0gMDsgLy8gMCA9IGNyaXNwLCAxID0gaGVhdmlseSBibHVycmVkXG4gIHByaXZhdGUgY3VycmVudEJsdXIgPSAwO1xuICBwcml2YXRlIGZvY3VzTXVsdGlwbGllciA9IDE7XG4gIHByaXZhdGUgaXNQbGF5aW5nTGF5b3V0ID0gZmFsc2U7XG5cbiAgLy8gQXBlcnR1cmUgZ2VvbWV0cnlcbiAgcHJpdmF0ZSBhcGVydHVyZVggPSAzNjA7XG4gIHByaXZhdGUgYXBlcnR1cmVZID0gMzYwO1xuICBwcml2YXRlIHRhcmdldEFwZXJ0dXJlWCA9IDM2MDtcbiAgcHJpdmF0ZSB0YXJnZXRBcGVydHVyZVkgPSAzNjA7XG4gIHByaXZhdGUgYXBlcnR1cmVSYWRpdXMgPSAxNzU7XG5cbiAgLy8gQW5pbWF0aW9uIHRpbWVyc1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIHJpbmdBbmdsZUEgPSAwO1xuICBwcml2YXRlIHJpbmdBbmdsZUIgPSAwO1xuICBwcml2YXRlIHB1bHNlUmluZ1JhZGl1cyA9IDA7XG4gIHByaXZhdGUgcHVsc2VSaW5nQWxwaGEgPSAwO1xuICBwcml2YXRlIHB1bHNlUmluZ0NvbG9yID0gMHgzOGU4ZmY7XG4gIHByaXZhdGUgc3BlY2ltZW5TY2FsZVBvcCA9IDE7XG5cbiAgLy8gRHJhZy10by1yb3RhdGUgb3B0aWNhbCBkaWFsIHN0YXRlXG4gIHByaXZhdGUgaXNEcmFnZ2luZ0RpYWwgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRBbmdsZSA9IDA7XG4gIHByaXZhdGUgZHJhZ0FjY3VtID0gMDtcbiAgcHJpdmF0ZSBvbkRpYWxTdGVwQ2FsbGJhY2s6ICgoZGlyOiAxIHwgLTEpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ09ic2VydmF0b3J5U2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldENhbGxiYWNrcyhvcHRzOiB7XG4gICAgb25EaWFsU3RlcDogKGRpcjogMSB8IC0xKSA9PiB2b2lkO1xuICAgIG9uUmVhZHk6ICgpID0+IHZvaWQ7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLm9uRGlhbFN0ZXBDYWxsYmFjayA9IG9wdHMub25EaWFsU3RlcDtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9wdHMub25SZWFkeTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfdGVsZXNjb3BlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ190ZWxlc2NvcGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19taWNyb3Njb3BlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ19taWNyb3Njb3BlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3BlY19leG9wbGFuZXQnLCAnYXNzZXRzL3Nwcml0ZXMvc3BlY19leG9wbGFuZXQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcGVjX3B1bHNhcicsICdhc3NldHMvc3ByaXRlcy9zcGVjX3B1bHNhci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NwZWNfdmlydXMnLCAnYXNzZXRzL3Nwcml0ZXMvc3BlY192aXJ1cy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NwZWNfZG5hJywgJ2Fzc2V0cy9zcHJpdGVzL3NwZWNfZG5hLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgdGhpcy5idXJzdHMgPSBbXTtcbiAgICB0aGlzLnNwZWNpbWVuR2hvc3RzID0gW107XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLmlzRHJhZ2dpbmdEaWFsID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnU3RhcnRBbmdsZSA9IDA7XG4gICAgdGhpcy5kcmFnQWNjdW0gPSAwO1xuICAgIHRoaXMudGFyZ2V0Qmx1ciA9IDA7XG4gICAgdGhpcy5jdXJyZW50Qmx1ciA9IDA7XG4gICAgdGhpcy5wdWxzZVJpbmdBbHBoYSA9IDA7XG4gICAgdGhpcy5zcGVjaW1lblNjYWxlUG9wID0gMTtcblxuICAgIHRoaXMuYmdUZWxlc2NvcGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfdGVsZXNjb3BlJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5iZ01pY3Jvc2NvcGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfbWljcm9zY29wZScpLnNldE9yaWdpbigwLjUpLnNldEFscGhhKDApO1xuXG4gICAgdGhpcy52aWduZXR0ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5wYXJ0aWNsZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICAvLyBHaG9zdCBzcHJpdGVzIGZvciBvcHRpY2FsIGRlZm9jdXMgLyBsZW5zIGJsdXIgY2hyb21hdGljIHNwcmVhZFxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGhpcy5jdXJyZW50U3BlY2ltZW4pLnNldE9yaWdpbigwLjUpLnNldEFscGhhKDApO1xuICAgICAgdGhpcy5zcGVjaW1lbkdob3N0cy5wdXNoKGcpO1xuICAgIH1cbiAgICB0aGlzLnNwZWNpbWVuTWFpbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIHRoaXMuY3VycmVudFNwZWNpbWVuKS5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMucmluZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5idXJzdEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLmluaXRBbWJpZW50UGFydGljbGVzKCk7XG4gICAgdGhpcy5sYXlvdXQodHJ1ZSk7XG5cbiAgICAvLyBEcmFnLXRvLXR3aXN0IHRoZSBsb2dhcml0aG1pYyBsZW5zIHJpbmcgZGlyZWN0bHkgb24gY2FudmFzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLmFwZXJ0dXJlWCwgdGhpcy5hcGVydHVyZVkpO1xuICAgICAgaWYgKHRoaXMuaXNQbGF5aW5nTGF5b3V0ICYmIGRpc3QgPD0gdGhpcy5hcGVydHVyZVJhZGl1cyAqIDEuMjgpIHtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nRGlhbCA9IHRydWU7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0QW5nbGUgPSBNYXRoLmF0YW4yKHBvaW50ZXIueSAtIHRoaXMuYXBlcnR1cmVZLCBwb2ludGVyLnggLSB0aGlzLmFwZXJ0dXJlWCk7XG4gICAgICAgIHRoaXMuZHJhZ0FjY3VtID0gMDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZ0RpYWwgfHwgIXBvaW50ZXIuaXNEb3duKSByZXR1cm47XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIocG9pbnRlci55IC0gdGhpcy5hcGVydHVyZVksIHBvaW50ZXIueCAtIHRoaXMuYXBlcnR1cmVYKTtcbiAgICAgIGxldCBkZWx0YSA9IGFuZ2xlIC0gdGhpcy5kcmFnU3RhcnRBbmdsZTtcbiAgICAgIGlmIChkZWx0YSA+IE1hdGguUEkpIGRlbHRhIC09IE1hdGguUEkgKiAyO1xuICAgICAgaWYgKGRlbHRhIDwgLU1hdGguUEkpIGRlbHRhICs9IE1hdGguUEkgKiAyO1xuICAgICAgdGhpcy5kcmFnU3RhcnRBbmdsZSA9IGFuZ2xlO1xuICAgICAgdGhpcy5kcmFnQWNjdW0gKz0gZGVsdGE7XG4gICAgICB0aGlzLnJpbmdBbmdsZUEgKz0gZGVsdGEgKiAwLjg7XG4gICAgICBjb25zdCBzdGVwUmFkID0gMC40MjtcbiAgICAgIGlmICh0aGlzLmRyYWdBY2N1bSA+PSBzdGVwUmFkKSB7XG4gICAgICAgIHRoaXMuZHJhZ0FjY3VtIC09IHN0ZXBSYWQ7XG4gICAgICAgIHRoaXMub25EaWFsU3RlcENhbGxiYWNrPy4oMSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZHJhZ0FjY3VtIDw9IC1zdGVwUmFkKSB7XG4gICAgICAgIHRoaXMuZHJhZ0FjY3VtICs9IHN0ZXBSYWQ7XG4gICAgICAgIHRoaXMub25EaWFsU3RlcENhbGxiYWNrPy4oLTEpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nRGlhbCA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5sYXlvdXQoZmFsc2UpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0QW1iaWVudFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodCB8fCA3MjA7XG4gICAgdGhpcy5zdGFycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHcsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiBoLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgIHZ5OiAtNCAtIE1hdGgucmFuZG9tKCkgKiAxMixcbiAgICAgICAgcjogMS4yICsgTWF0aC5yYW5kb20oKSAqIDIuNCxcbiAgICAgICAgYWxwaGE6IDAuMjUgKyBNYXRoLnJhbmRvbSgpICogMC41LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFZpc3VhbFN0YXRlKG9wdHM6IHtcbiAgICBzY2FsZU1vZGU6IFNjYWxlTW9kZTtcbiAgICBzcGVjaW1lbjogU3BlY2ltZW5LZXk7XG4gICAgYmx1ckFtb3VudDogbnVtYmVyO1xuICAgIG11bHRpcGxpZXI6IG51bWJlcjtcbiAgICBpc1BsYXlpbmc6IGJvb2xlYW47XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLnNjYWxlTW9kZSA9IG9wdHMuc2NhbGVNb2RlO1xuICAgIHRoaXMudGFyZ2V0U2NvcGVBbHBoYSA9IG9wdHMuc2NhbGVNb2RlID09PSAnbWljcm9zY29wZScgPyAxIDogMDtcbiAgICB0aGlzLnRhcmdldEJsdXIgPSBQaGFzZXIuTWF0aC5DbGFtcChvcHRzLmJsdXJBbW91bnQsIDAsIDEpO1xuICAgIHRoaXMuZm9jdXNNdWx0aXBsaWVyID0gTWF0aC5tYXgoMSwgb3B0cy5tdWx0aXBsaWVyKTtcblxuICAgIGNvbnN0IGxheW91dENoYW5nZWQgPSB0aGlzLmlzUGxheWluZ0xheW91dCAhPT0gb3B0cy5pc1BsYXlpbmc7XG4gICAgdGhpcy5pc1BsYXlpbmdMYXlvdXQgPSBvcHRzLmlzUGxheWluZztcbiAgICBpZiAobGF5b3V0Q2hhbmdlZCkge1xuICAgICAgdGhpcy5sYXlvdXQoZmFsc2UpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmN1cnJlbnRTcGVjaW1lbiAhPT0gb3B0cy5zcGVjaW1lbiAmJiB0aGlzLnNwZWNpbWVuTWFpbikge1xuICAgICAgdGhpcy5jdXJyZW50U3BlY2ltZW4gPSBvcHRzLnNwZWNpbWVuO1xuICAgICAgdGhpcy5zcGVjaW1lbk1haW4uc2V0VGV4dHVyZShvcHRzLnNwZWNpbWVuKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLnNwZWNpbWVuR2hvc3RzKSB7XG4gICAgICAgIGcuc2V0VGV4dHVyZShvcHRzLnNwZWNpbWVuKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3BlY2ltZW5TY2FsZVBvcCA9IDAuNzI7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJGb2N1c0xvY2tFZmZlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZVJpbmdSYWRpdXMgPSB0aGlzLmFwZXJ0dXJlUmFkaXVzICogMC40NTtcbiAgICB0aGlzLnB1bHNlUmluZ0FscGhhID0gMTtcbiAgICB0aGlzLnB1bHNlUmluZ0NvbG9yID0gdGhpcy5zY2FsZU1vZGUgPT09ICd0ZWxlc2NvcGUnID8gMHgzOGU4ZmYgOiAweDIyZjNjNDtcbiAgICB0aGlzLnNwZWNpbWVuU2NhbGVQb3AgPSAxLjE0O1xuXG4gICAgY29uc3QgY291bnQgPSAyNCArIHRoaXMuZm9jdXNNdWx0aXBsaWVyICogNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjE4O1xuICAgICAgY29uc3Qgc3BkID0gOTUgKyBNYXRoLnJhbmRvbSgpICogMTg1O1xuICAgICAgdGhpcy5idXJzdHMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuYXBlcnR1cmVYICsgTWF0aC5jb3MoYW5nKSAqIHRoaXMuYXBlcnR1cmVSYWRpdXMgKiAwLjUsXG4gICAgICAgIHk6IHRoaXMuYXBlcnR1cmVZICsgTWF0aC5zaW4oYW5nKSAqIHRoaXMuYXBlcnR1cmVSYWRpdXMgKiAwLjUsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjQsXG4gICAgICAgIHI6IDIgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcjogaSAlIDMgPT09IDAgPyAweGZmYzg1NyA6IHRoaXMucHVsc2VSaW5nQ29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckRpYWxQdWxzZShkaXI6IDEgfCAtMSk6IHZvaWQge1xuICAgIHRoaXMucmluZ0FuZ2xlQSArPSBkaXIgKiAwLjI0O1xuICAgIHRoaXMucmluZ0FuZ2xlQiAtPSBkaXIgKiAwLjE2O1xuICAgIHRoaXMucHVsc2VSaW5nUmFkaXVzID0gdGhpcy5hcGVydHVyZVJhZGl1cyAqIDAuODI7XG4gICAgdGhpcy5wdWxzZVJpbmdBbHBoYSA9IDAuNDU7XG4gICAgdGhpcy5wdWxzZVJpbmdDb2xvciA9IHRoaXMudGFyZ2V0Qmx1ciA+IDAuMDUgPyAweGZmYWEzYiA6IDB4MzRmNWI1O1xuICB9XG5cbiAgcHVibGljIGxheW91dChpbW1lZGlhdGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgaWYgKCF3IHx8ICFoIHx8ICF0aGlzLmJnVGVsZXNjb3BlKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIHByb3BvcnRpb25hbGx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZ1RlbGVzY29wZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcbiAgICB0aGlzLmJnTWljcm9zY29wZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAmJiB3IDwgNjQwO1xuICAgIGlmICghdGhpcy5pc1BsYXlpbmdMYXlvdXQpIHtcbiAgICAgIHRoaXMudGFyZ2V0QXBlcnR1cmVYID0gdyAqIDAuNTtcbiAgICAgIHRoaXMudGFyZ2V0QXBlcnR1cmVZID0gaCAqIDAuNTtcbiAgICAgIHRoaXMuYXBlcnR1cmVSYWRpdXMgPSBNYXRoLm1pbih3LCBoKSAqIDAuMzI7XG4gICAgfSBlbHNlIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICB0aGlzLnRhcmdldEFwZXJ0dXJlWCA9IHcgKiAwLjU7XG4gICAgICB0aGlzLnRhcmdldEFwZXJ0dXJlWSA9IGggKiAwLjI0O1xuICAgICAgdGhpcy5hcGVydHVyZVJhZGl1cyA9IE1hdGgubWluKHcgKiAwLjI4LCBoICogMC4xNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlc2VydmUgcmlnaHQgaGFsZiBmb3IgY29uc29sZSBwYW5lbDsgY2VudGVyIG9wdGljYWwgbGVucyBpbiBsZWZ0IHZpZXdwb3J0XG4gICAgICBjb25zdCBjb25zb2xlVyA9IE1hdGgubWluKDQ2MCwgdyAqIDAuNDgpICsgMjg7XG4gICAgICBjb25zdCBvcGVuVyA9IE1hdGgubWF4KDIwMCwgdyAtIGNvbnNvbGVXKTtcbiAgICAgIHRoaXMudGFyZ2V0QXBlcnR1cmVYID0gb3BlblcgKiAwLjU7XG4gICAgICB0aGlzLnRhcmdldEFwZXJ0dXJlWSA9IGggKiAwLjUyO1xuICAgICAgdGhpcy5hcGVydHVyZVJhZGl1cyA9IE1hdGgubWluKG9wZW5XICogMC4zNywgKGggLSA5MCkgKiAwLjM4LCAyMDUpO1xuICAgIH1cblxuICAgIGlmIChpbW1lZGlhdGUpIHtcbiAgICAgIHRoaXMuYXBlcnR1cmVYID0gdGhpcy50YXJnZXRBcGVydHVyZVg7XG4gICAgICB0aGlzLmFwZXJ0dXJlWSA9IHRoaXMudGFyZ2V0QXBlcnR1cmVZO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW0oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ1RlbGVzY29wZSB8fCAhdGhpcy5zcGVjaW1lbk1haW4pIHJldHVybjtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBTbW9vdGhseSBpbnRlcnBvbGF0ZSBhcGVydHVyZSBwb3NpdGlvbiwgc2NvcGUgbW9kZSwgYmx1ciwgcG9wXG4gICAgY29uc3QgbGVycCA9IE1hdGgubWluKDEsIGR0ICogOCk7XG4gICAgdGhpcy5hcGVydHVyZVggKz0gKHRoaXMudGFyZ2V0QXBlcnR1cmVYIC0gdGhpcy5hcGVydHVyZVgpICogbGVycDtcbiAgICB0aGlzLmFwZXJ0dXJlWSArPSAodGhpcy50YXJnZXRBcGVydHVyZVkgLSB0aGlzLmFwZXJ0dXJlWSkgKiBsZXJwO1xuICAgIHRoaXMuY3VycmVudFNjb3BlQWxwaGEgKz0gKHRoaXMudGFyZ2V0U2NvcGVBbHBoYSAtIHRoaXMuY3VycmVudFNjb3BlQWxwaGEpICogTWF0aC5taW4oMSwgZHQgKiA2KTtcbiAgICB0aGlzLmN1cnJlbnRCbHVyICs9ICh0aGlzLnRhcmdldEJsdXIgLSB0aGlzLmN1cnJlbnRCbHVyKSAqIE1hdGgubWluKDEsIGR0ICogOSk7XG4gICAgdGhpcy5zcGVjaW1lblNjYWxlUG9wICs9ICgxIC0gdGhpcy5zcGVjaW1lblNjYWxlUG9wKSAqIE1hdGgubWluKDEsIGR0ICogNyk7XG5cbiAgICB0aGlzLmJnTWljcm9zY29wZS5zZXRBbHBoYSh0aGlzLmN1cnJlbnRTY29wZUFscGhhKTtcbiAgICB0aGlzLmJnVGVsZXNjb3BlLnNldEFscGhhKDEgLSB0aGlzLmN1cnJlbnRTY29wZUFscGhhICogMC44NSk7XG5cbiAgICAvLyBSb3RhdGUgem9vbSByaW5ncyAoZmFzdGVyIHdpdGggaGlnaGVyIEZvY3VzIE11bHRpcGxpZXIpXG4gICAgY29uc3Qgc3BlZWRCb29zdCA9IDEgKyAodGhpcy5mb2N1c011bHRpcGxpZXIgLSAxKSAqIDAuNDU7XG4gICAgdGhpcy5yaW5nQW5nbGVBICs9IGR0ICogMC4xNCAqIHNwZWVkQm9vc3Q7XG4gICAgdGhpcy5yaW5nQW5nbGVCIC09IGR0ICogMC4yMiAqIHNwZWVkQm9vc3Q7XG5cbiAgICB0aGlzLnVwZGF0ZVBhcnRpY2xlcyhkdCk7XG4gICAgdGhpcy5yZW5kZXJTcGVjaW1lbigpO1xuICAgIHRoaXMucmVuZGVyT3B0aWNhbFJpbmdzKCk7XG4gICAgdGhpcy5yZW5kZXJCdXJzdHMoZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLnBhcnRpY2xlR2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBwQ29sb3IgPSB0aGlzLnNjYWxlTW9kZSA9PT0gJ3RlbGVzY29wZScgPyAweDhiZWVmZiA6IDB4NjJmZmQ0O1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIGlmIChzLnkgPCAtMTApIHMueSA9IGggKyAxMDtcbiAgICAgIGlmIChzLnggPCAtMTApIHMueCA9IHcgKyAxMDtcbiAgICAgIGlmIChzLnggPiB3ICsgMTApIHMueCA9IC0xMDtcbiAgICAgIGNvbnN0IHR3ID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjIgKyBzLnBoYXNlKTtcbiAgICAgIHRoaXMucGFydGljbGVHZnguZmlsbFN0eWxlKHBDb2xvciwgcy5hbHBoYSAqIHR3KTtcbiAgICAgIHRoaXMucGFydGljbGVHZnguZmlsbENpcmNsZShzLngsIHMueSwgcy5yKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNwZWNpbWVuKCk6IHZvaWQge1xuICAgIGNvbnN0IG1heERpbSA9IE1hdGgubWF4KHRoaXMuc3BlY2ltZW5NYWluLndpZHRoLCB0aGlzLnNwZWNpbWVuTWFpbi5oZWlnaHQsIDEpO1xuICAgIGNvbnN0IHRhcmdldFNpemUgPSB0aGlzLmFwZXJ0dXJlUmFkaXVzICogMS4xOCAqIHRoaXMuc3BlY2ltZW5TY2FsZVBvcDtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSB0YXJnZXRTaXplIC8gbWF4RGltO1xuICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxLjYpICogNTtcbiAgICBjb25zdCBzd2F5Um90ID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMC45KSAqIDAuMDU7XG5cbiAgICBjb25zdCBjeCA9IHRoaXMuYXBlcnR1cmVYO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5hcGVydHVyZVkgKyBib2JZO1xuXG4gICAgY29uc3QgYmx1ciA9IHRoaXMuY3VycmVudEJsdXI7XG4gICAgLy8gTWFpbiBzcGVjaW1lbiBzb2Z0ZW5zIHdoZW4gYmx1cnJlZFxuICAgIHRoaXMuc3BlY2ltZW5NYWluXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5KVxuICAgICAgLnNldFNjYWxlKGJhc2VTY2FsZSAqICgxICsgYmx1ciAqIDAuMDgpKVxuICAgICAgLnNldFJvdGF0aW9uKHN3YXlSb3QpXG4gICAgICAuc2V0QWxwaGEoMSAtIGJsdXIgKiAwLjQ4KTtcblxuICAgIC8vIDQtZGlyZWN0aW9uYWwgY2hyb21hdGljIGRlZm9jdXMgZ2hvc3RzIHdoZW4gdW5ub3JtYWxpemVkXG4gICAgY29uc3Qgc3ByZWFkID0gYmx1ciAqIDIyO1xuICAgIGNvbnN0IGdob3N0Q29sb3JzID0gWzB4MzhlOGZmLCAweGZmYWEzYiwgMHg3YjVjZmYsIDB4MzhlOGZmXTtcbiAgICBjb25zdCBqaXR0ZXIgPSBibHVyID4gMC4wNSA/IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDExKSAqIGJsdXIgKiAyLjIgOiAwO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNwZWNpbWVuR2hvc3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5zcGVjaW1lbkdob3N0c1tpXTtcbiAgICAgIGlmIChibHVyIDwgMC4wMikge1xuICAgICAgICBnLnNldEFscGhhKDApO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMC41KSAqIGkgKyB0aGlzLnNpbVRpbWUgKiAwLjY1O1xuICAgICAgZy5zZXRQb3NpdGlvbihjeCArIE1hdGguY29zKGFuZykgKiAoc3ByZWFkICsgaml0dGVyKSwgY3kgKyBNYXRoLnNpbihhbmcpICogKHNwcmVhZCArIGppdHRlcikpXG4gICAgICAgIC5zZXRTY2FsZShiYXNlU2NhbGUgKiAoMSArIGJsdXIgKiAwLjE0KSlcbiAgICAgICAgLnNldFJvdGF0aW9uKHN3YXlSb3QpXG4gICAgICAgIC5zZXRUaW50KGdob3N0Q29sb3JzW2ldKVxuICAgICAgICAuc2V0QWxwaGEoYmx1ciAqIDAuMzQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyT3B0aWNhbFJpbmdzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnJpbmdHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIHRoaXMudmlnbmV0dGVHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IGN4ID0gdGhpcy5hcGVydHVyZVg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmFwZXJ0dXJlWTtcbiAgICBjb25zdCBSID0gdGhpcy5hcGVydHVyZVJhZGl1cztcbiAgICBjb25zdCBibHVyID0gdGhpcy5jdXJyZW50Qmx1cjtcblxuICAgIGNvbnN0IHByaW1hcnlDb2xvciA9IHRoaXMuc2NhbGVNb2RlID09PSAndGVsZXNjb3BlJyA/IDB4MzhlOGZmIDogMHgyMmYzYzQ7XG4gICAgY29uc3QgYWN0aXZlQ29sb3IgPSBibHVyID4gMC4wOCA/IDB4ZmZhYTNiIDogcHJpbWFyeUNvbG9yO1xuICAgIGNvbnN0IGVuZXJneUdsb3cgPSAwLjI1ICsgKHRoaXMuZm9jdXNNdWx0aXBsaWVyIC0gMSkgKiAwLjE2O1xuXG4gICAgLy8gU29mdCBkYXJrIGFwZXJ0dXJlIGJhY2tpbmcgZGlzYyBzbyBzcGVjaW1lbiBwb3BzIGNsZWFubHlcbiAgICB0aGlzLnZpZ25ldHRlR2Z4LmZpbGxTdHlsZSgweDAyMDgxNCwgMC40Nik7XG4gICAgdGhpcy52aWduZXR0ZUdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgUiAqIDEuMDUpO1xuXG4gICAgLy8gT3V0ZXIgaGFsbyByaW5nIChicmlnaHRlbnMgd2l0aCBGb2N1cyBDaGFpbiBtdWx0aXBsaWVyKVxuICAgIGcubGluZVN0eWxlKDIgKyB0aGlzLmZvY3VzTXVsdGlwbGllciAqIDAuNywgYWN0aXZlQ29sb3IsIDAuMTggKyBlbmVyZ3lHbG93ICogMC40NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBSICogMS4xMik7XG5cbiAgICAvLyBNYWluIGxvZ2FyaXRobWljIGRlY2FkZSByaW5nXG4gICAgZy5saW5lU3R5bGUoMiwgYWN0aXZlQ29sb3IsIDAuNzIpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgUik7XG5cbiAgICAvLyAzNiBsb2dhcml0aG1pYyB0aWNrIG1hcmtzIHJvdGF0aW5nIHdpdGggcmluZ0FuZ2xlQVxuICAgIGNvbnN0IHRpY2tzID0gMzY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aWNrczsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5yaW5nQW5nbGVBICsgKE1hdGguUEkgKiAyICogaSkgLyB0aWNrcztcbiAgICAgIGNvbnN0IG1ham9yID0gaSAlIDMgPT09IDA7XG4gICAgICBjb25zdCBpbm5lciA9IG1ham9yID8gUiAqIDAuOTEgOiBSICogMC45NTU7XG4gICAgICBjb25zdCBvdXRlciA9IG1ham9yID8gUiAqIDEuMDQgOiBSICogMS4wMTtcbiAgICAgIGcubGluZVN0eWxlKG1ham9yID8gMi4yIDogMS4xLCBtYWpvciA/IGFjdGl2ZUNvbG9yIDogMHg5M2IzY2MsIG1ham9yID8gMC44NSA6IDAuNDIpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGN4ICsgTWF0aC5jb3MoYSkgKiBpbm5lciwgY3kgKyBNYXRoLnNpbihhKSAqIGlubmVyKTtcbiAgICAgIGcubGluZVRvKGN4ICsgTWF0aC5jb3MoYSkgKiBvdXRlciwgY3kgKyBNYXRoLnNpbihhKSAqIG91dGVyKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIENvdW50ZXItcm90YXRpbmcgdmVybmllciBhcmNzIChyaW5nQW5nbGVCKVxuICAgIGNvbnN0IGFyY0NvdW50ID0gTWF0aC5taW4oNCwgMiArIE1hdGguZmxvb3IodGhpcy5mb2N1c011bHRpcGxpZXIgLyAyKSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhcmNDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBzdGFydCA9IHRoaXMucmluZ0FuZ2xlQiArIChNYXRoLlBJICogMiAqIGkpIC8gYXJjQ291bnQ7XG4gICAgICBjb25zdCBlbmQgPSBzdGFydCArIE1hdGguUEkgKiAwLjMyO1xuICAgICAgZy5saW5lU3R5bGUoMywgaSAlIDIgPT09IDAgPyBhY3RpdmVDb2xvciA6IDB4ZmZjODU3LCAwLjY1KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLmFyYyhjeCwgY3ksIFIgKiAwLjg0LCBzdGFydCwgZW5kLCBmYWxzZSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBJbm5lciBmb2N1cyByZXRpY2xlIGNyb3NzaGFpcnNcbiAgICBjb25zdCBjcm9zc0luID0gUiAqIDAuNjg7XG4gICAgY29uc3QgY3Jvc3NPdXQgPSBSICogMC43ODtcbiAgICBnLmxpbmVTdHlsZSgxLjgsIGFjdGl2ZUNvbG9yLCAwLjYpO1xuICAgIGZvciAobGV0IGsgPSAwOyBrIDwgNDsgaysrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAwLjUpICogaztcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhjeCArIE1hdGguY29zKGEpICogY3Jvc3NJbiwgY3kgKyBNYXRoLnNpbihhKSAqIGNyb3NzSW4pO1xuICAgICAgZy5saW5lVG8oY3ggKyBNYXRoLmNvcyhhKSAqIGNyb3NzT3V0LCBjeSArIE1hdGguc2luKGEpICogY3Jvc3NPdXQpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gRnJvc3RlZCBhbWJlciBoYXplIHJpbmcgd2hlbiBibHVycmVkIC8gdW5ub3JtYWxpemVkXG4gICAgaWYgKGJsdXIgPiAwLjA1KSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUuNSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmYWEzYiwgYmx1ciAqIDAuMDggKiAoMC43ICsgcHVsc2UgKiAwLjMpKTtcbiAgICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIFIgKiAwLjk2KTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmFhM2IsIGJsdXIgKiAoMC40NSArIHB1bHNlICogMC4zNSkpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBSICogKDAuOTQgKyBwdWxzZSAqIDAuMDMpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJ1cnN0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYnVyc3RHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMucHVsc2VSaW5nQWxwaGEgPiAwLjAxKSB7XG4gICAgICB0aGlzLnB1bHNlUmluZ1JhZGl1cyArPSBkdCAqIDI2MDtcbiAgICAgIHRoaXMucHVsc2VSaW5nQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLnB1bHNlUmluZ0FscGhhIC0gZHQgKiAxLjgpO1xuICAgICAgZy5saW5lU3R5bGUoMywgdGhpcy5wdWxzZVJpbmdDb2xvciwgdGhpcy5wdWxzZVJpbmdBbHBoYSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmFwZXJ0dXJlWCwgdGhpcy5hcGVydHVyZVksIHRoaXMucHVsc2VSaW5nUmFkaXVzKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5idXJzdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmJ1cnN0c1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuYnVyc3RzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NjtcbiAgICAgIHAudnkgKj0gMC45NjtcbiAgICAgIGNvbnN0IGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgZy5maWxsU3R5bGUocC5jb2xvciwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAuciAqIGEpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgT2JzZXJ2YXRvcnlTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGZvcm1hdENvZWZmLCBmb3JtYXRFeHBhbmRlZCB9IGZyb20gJy4uL21hdGgvbWlzc2lvbnMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQWN0aW9ucyB7XG4gIG9uU3RhcnRFeHBlZGl0aW9uOiAoKSA9PiB2b2lkO1xuICBvblN0YXJ0RW5kbGVzczogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVTY2FsZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblNoaWZ0RGVjaW1hbDogKGRpcjogMSB8IC0xKSA9PiB2b2lkO1xuICBvbkFkanVzdENvZWZmOiAoZGVsdGE6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZXRDb2VmZkRpcmVjdDogKHZhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkFkanVzdEV4cDogKGRlbHRhOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQWxpZ25UZXJtQjogKGRpcjogMSB8IC0xKSA9PiB2b2lkO1xuICBvblN1Ym1pdDogKCkgPT4gdm9pZDtcbiAgb25SZXNldERpYWw6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeVVJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY3Rpb25zOiBVSUFjdGlvbnM7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tLaW5kOiAnbmV1dHJhbCcgfCAnZ29vZCcgfCAnd2FybicgfCAnZXJyJyA9ICduZXV0cmFsJztcbiAgcHJpdmF0ZSBtdXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG5cbiAgLy8gUGVyc2lzdGVudCBET00gcmVmc1xuICBwcml2YXRlIGh1ZFRvcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBsYXlTdGFnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxlbnNDYXB0aW9uITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcblxuICAvLyBEeW5hbWljIEhVRCBub2Rlc1xuICBwcml2YXRlIHNjYWxlQmFkZ2VCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzY2FsZUxhYmVsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uQ291bnRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdWx0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnRlZ3JpdHlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBEeW5hbWljIENvbnNvbGUgbm9kZXNcbiAgcHJpdmF0ZSBtaXNzaW9uVGFnRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uVGllckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvblRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtaXNzaW9uRGVzY0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXhwckNhcmRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFsaWduQmFyRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb3V0Qm94RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmb2N1c1BpbGxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjaVJlYWRvdXRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbXB1dGVHcmlkRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb2VmZklucHV0RWwhOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGV4cFZhbEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VibWl0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxlbnNDYXBUaXRsZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVuc0NhcFN1YkVsITogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gVGl0bGUvU3VtbWFyeSBub2Rlc1xuICBwcml2YXRlIHN0YXJ0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdWJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdGF0c0VsITogSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5hY3Rpb25zID0gYWN0aW9ucztcbiAgICB0aGlzLmJ1aWxkRE9NKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NlbmVSZWFkeShpc1JlYWR5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5yZWFkeSA9IGlzUmVhZHk7XG4gICAgaWYgKHRoaXMuc3RhcnRCdG4pIHtcbiAgICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSAhaXNSZWFkeTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVkID0gbXV0ZWQ7XG4gICAgaWYgKHRoaXMubXV0ZUJ0bikge1xuICAgICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0RmVlZGJhY2sodGV4dDogc3RyaW5nLCBraW5kOiAnbmV1dHJhbCcgfCAnZ29vZCcgfCAnd2FybicgfCAnZXJyJyA9ICduZXV0cmFsJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gdGV4dDtcbiAgICB0aGlzLmZlZWRiYWNrS2luZCA9IGtpbmQ7XG4gICAgaWYgKHRoaXMuZmVlZGJhY2tFbCkge1xuICAgICAgdGhpcy5mZWVkYmFja0VsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICAgIHRoaXMuZmVlZGJhY2tFbC5jbGFzc05hbWUgPSBgZmVlZGJhY2stYmFyICR7a2luZCA9PT0gJ25ldXRyYWwnID8gJycgOiBraW5kfWA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZERPTSgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGhlYWRlciBjbGFzcz1cImh1ZC10b3AgaGlkZGVuXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXBcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLXBpbGwgc2NhbGUtYmFkZ2VcIiBpZD1cImJ0bi1zY2FsZS10b2dnbGVcIiB0aXRsZT1cIlN3aXRjaCBvcHRpY2FsIGZpbHRlciAoVGFiKVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzY2FsZS1kb3RcIj48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBpZD1cImh1ZC1zY2FsZS1sYWJlbFwiPlJBRElPIFRFTEVTQ09QRTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPk1pc3Npb248L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbHVlXCIgaWQ9XCJodWQtbWlzc2lvblwiPjEgLyAxMDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWxhYmVsXCI+U2NvcmU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbHVlIGFjY2VudFwiIGlkPVwiaHVkLXNjb3JlXCI+MDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWxhYmVsXCI+Rm9jdXMgQ2hhaW48L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbHVlIGdvbGRcIiBpZD1cImh1ZC1tdWx0XCI+eDE8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIiB0aXRsZT1cIkxlbnMgSW50ZWdyaXR5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5MZW5zPC9zcGFuPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW50ZWdyaXR5LWNlbGxzXCIgaWQ9XCJodWQtaW50ZWdyaXR5XCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBBdWRpb1wiPlNGWCBPTjwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuXG4gICAgICA8ZGl2IGNsYXNzPVwibGVucy1jYXB0aW9uIGhpZGRlblwiIGlkPVwibGVucy1jYXB0aW9uXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJsZW5zLWNhcHRpb24tdGl0bGVcIiBpZD1cImxlbnMtY2FwLXRpdGxlXCI+T1BUSUNBTCBBUEVSVFVSRSBcdTAwQjcgU0hBUlAgRk9DVVM8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtY2FwdGlvbi1zdWJcIiBpZD1cImxlbnMtY2FwLXN1YlwiPkRyYWcgcmluZyBvciB1c2UgYnV0dG9ucyB0byBzaGlmdCBkZWNpbWFsPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPG1haW4gY2xhc3M9XCJwbGF5LXN0YWdlIGhpZGRlblwiIGlkPVwicGxheS1zdGFnZVwiPlxuICAgICAgICA8c2VjdGlvbiBjbGFzcz1cImNvbnNvbGUtcGFuZWxcIiBhcmlhLWxhYmVsPVwiTWFnbml0dWRlIERpYWwgQ29uc29sZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtaXNzaW9uLW1ldGFcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWlzc2lvbi10YWdcIiBpZD1cIm1pc3Npb24tdGFnXCI+Tk9STUFMSVpBVElPTjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWlzc2lvbi10aWVyXCIgaWQ9XCJtaXNzaW9uLXRpZXJcIj5USUVSIDEgXHUwMEI3IENPU01JQzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtaXNzaW9uLXRpdGxlXCIgaWQ9XCJtaXNzaW9uLXRpdGxlXCI+T3JiaXRhbCBSZWxheSBDYWxpYnJhdGlvbjwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtaXNzaW9uLWRlc2NcIiBpZD1cIm1pc3Npb24tZGVzY1wiPjwvcD5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJleHByLWNhcmRcIiBpZD1cImV4cHItY2FyZFwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbGlnbi1iYXJcIiBpZD1cImFsaWduLWJhclwiIHN0eWxlPVwiZGlzcGxheTpub25lO1wiPjwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtYm94XCIgaWQ9XCJyZWFkb3V0LWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmb2N1cy1waWxsIHNoYXJwXCIgaWQ9XCJmb2N1cy1waWxsXCI+U0hBUlAgRk9DVVMgXHUwMEI3IDEgXHUyMjY0IGEgJmx0OyAxMDwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY2ktcmVhZG91dFwiIGlkPVwic2NpLXJlYWRvdXRcIj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaWFsLXNlY3Rpb25cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaGlmdC1yb3dcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0cmwtYnRuXCIgaWQ9XCJidG4tc2hpZnQtbGVmdFwiIHRpdGxlPVwiRGl2aWRlIGNvZWZmaWNpZW50IGJ5IDEwLCBFeHBvbmVudCArMSAoTGVmdCBBcnJvdylcIj5cbiAgICAgICAgICAgICAgICA8c3Bhbj5cdTIxOTAgU2hpZnQgRGVjaW1hbCBMZWZ0PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3ViXCI+XHUwMEY3MTAgXHUwMEI3IEV4cCArMTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0blwiIGlkPVwiYnRuLXNoaWZ0LXJpZ2h0XCIgdGl0bGU9XCJNdWx0aXBseSBjb2VmZmljaWVudCBieSAxMCwgRXhwb25lbnQgLTEgKFJpZ2h0IEFycm93KVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPlNoaWZ0IERlY2ltYWwgUmlnaHQgXHUyMTkyPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3ViXCI+XHUwMEQ3MTAgXHUwMEI3IEV4cCBcdTIyMTIxPC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcHV0ZS1ncmlkXCIgaWQ9XCJjb21wdXRlLWdyaWRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRpYWwtY2FyZFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaWFsLWNhcmQtaGRyXCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj5Db2VmZmljaWVudCAoYSk8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWFjY2VudClcIj5bMSwgMTApPC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxpbnB1dCB0eXBlPVwibnVtYmVyXCIgc3RlcD1cImFueVwiIGNsYXNzPVwiY29lZmYtaW5wdXRcIiBpZD1cImNvZWZmLWlucHV0XCIgYXJpYS1sYWJlbD1cIkNvZWZmaWNpZW50XCIgLz5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC1yb3dcIj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0biBzbWFsbFwiIGRhdGEtZGM9XCItMVwiPi0xPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RybC1idG4gc21hbGxcIiBkYXRhLWRjPVwiLTAuMVwiPi0uMTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0cmwtYnRuIHNtYWxsXCIgZGF0YS1kYz1cIjAuMVwiPisuMTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0cmwtYnRuIHNtYWxsXCIgZGF0YS1kYz1cIjFcIj4rMTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRpYWwtY2FyZFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaWFsLWNhcmQtaGRyXCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj5Qb3dlciBvZiAxMCAoYik8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBpZD1cImV4cC12YWwtYmFkZ2VcIiBzdHlsZT1cImNvbG9yOnZhcigtLWFjY2VudC0yKVwiPjEwXjA8L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtcm93XCIgc3R5bGU9XCJtYXJnaW4tdG9wOmF1dG87XCI+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RybC1idG4gc21hbGxcIiBkYXRhLWRlPVwiLTVcIj4tNTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0cmwtYnRuIHNtYWxsXCIgZGF0YS1kZT1cIi0xXCI+LTE8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0biBzbWFsbFwiIGRhdGEtZGU9XCIxXCI+KzE8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0biBzbWFsbFwiIGRhdGEtZGU9XCI1XCI+KzU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJhY3Rpb24tcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1yZXNldFwiIHRpdGxlPVwiUmVzZXQgZGlhbCB0byBtaXNzaW9uIHN0YXJ0XCI+UmVzZXQ8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXN1Ym1pdFwiPkxvY2sgSW4gRm9jdXM8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYmFyXCIgaWQ9XCJmZWVkYmFjay1iYXJcIj48L2Rpdj5cbiAgICAgICAgPC9zZWN0aW9uPlxuICAgICAgPC9tYWluPlxuXG4gICAgICA8IS0tIFRpdGxlIE92ZXJsYXkgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwib3ZlcmxheS1iYWNrZHJvcFwiIGlkPVwidGl0bGUtb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+R1JBREUgOCBNQVRIIFx1MDBCNyBFWFRSRU1FIFNDQUxFUyBMQUI8L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1tYWluXCI+TUFHTklUVURFIERJQUwgT0JTRVJWQVRPUlk8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBTd2l0Y2ggYmV0d2VlbiB0aGUgPHN0cm9uZz5SYWRpbyBUZWxlc2NvcGUgKDEwXHUwMEI5XHUwMEIyIG0pPC9zdHJvbmc+IGFuZCA8c3Ryb25nPkVsZWN0cm9uIE1pY3Jvc2NvcGUgKDEwXHUyMDdCXHUyMDc4IG0pPC9zdHJvbmc+LlxuICAgICAgICAgICAgTm9ybWFsaXplIGNvZWZmaWNpZW50cyBpbnRvIDxzdHJvbmc+WzEsIDEwKTwvc3Ryb25nPiBhbmQgY29tcHV0ZSBhY3Jvc3MgY29zbWljICZhbXA7IG5hbm9zY2FsZSBtZWFzdXJlbWVudHMuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1ncmlkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ3VpZGUtaXRlbVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ3VpZGUtbnVtXCI+MDEgXHUwMEI3IEZPQ1VTIExFTlM8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLXRleHRcIj5WYWx1ZXMgb3V0c2lkZSBbMSwgMTApIGJsdXIgdGhlIGxlbnMuIFNoaWZ0IHRoZSBkZWNpbWFsICZhbXA7IGV4cG9uZW50IHRvZ2V0aGVyIHRvIHNoYXJwZW4uPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1pdGVtXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1udW1cIj4wMiBcdTAwQjcgU0NBTEUgT1BTPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS10ZXh0XCI+TXVsdGlwbHksIGRpdmlkZSwgb3IgYWxpZ24gcG93ZXJzIG9mIDEwIGJlZm9yZSBhZGRpbmcgJmFtcDsgc3VidHJhY3RpbmcgZXh0cmVtZSBzY2FsZXMuPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1pdGVtXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1udW1cIj4wMyBcdTAwQjcgRk9DVVMgQ0hBSU48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImd1aWRlLXRleHRcIj5MaW5rIGNvbnNlY3V0aXZlIGZpcnN0LXRyeSBsb2NrcyB0byBjaGFyZ2UgdGhlIGxvZ2FyaXRobWljIHpvb20gcmluZ3MgdXAgdG8gPHN0cm9uZz5cdTAwRDc1PC9zdHJvbmc+LjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBpZD1cInRpdGxlLWJlc3RcIiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIiBzdHlsZT1cImNvbG9yOnZhcigtLWFjY2VudC0yKTsgbWluLWhlaWdodDoxNnB4O1wiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImJ0bi1zdGFydFwiIHN0eWxlPVwibWF4LXdpZHRoOjI4MHB4O1wiPkxhdW5jaCBPYnNlcnZhdG9yeTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInNlY29uZGFyeS1idG5cIiBpZD1cImJ0bi1zdGFydC1lbmRsZXNzXCI+RW5kbGVzcyBMYWI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBTdW1tYXJ5IC8gR2FtZSBPdmVyIE92ZXJsYXkgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwib3ZlcmxheS1iYWNrZHJvcCBoaWRkZW5cIiBpZD1cInN1bW1hcnktb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+T0JTRVJWQVRPUlkgTE9HIENPTVBMRVRFPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwidGl0bGUtbWFpblwiIGlkPVwic3VtbWFyeS10aXRsZVwiPkVYUEVESVRJT04gQ0FMSUJSQVRFRDwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIiBpZD1cInN1bW1hcnktc3ViXCI+PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCIgaWQ9XCJzdW1tYXJ5LXN0YXRzXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXJlcGxheVwiIHN0eWxlPVwibWF4LXdpZHRoOjIzMHB4O1wiPlBsYXkgQWdhaW48L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzZWNvbmRhcnktYnRuXCIgaWQ9XCJidG4tZW5kbGVzc1wiPkVuZGxlc3MgTGFiPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIC8vIEJpbmQgcmVmc1xuICAgIHRoaXMuaHVkVG9wID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJy5odWQtdG9wJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5wbGF5U3RhZ2UgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3BsYXktc3RhZ2UnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmxlbnNDYXB0aW9uID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNsZW5zLWNhcHRpb24nKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3N1bW1hcnktb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuXG4gICAgdGhpcy5zY2FsZUJhZGdlQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2NhbGUtdG9nZ2xlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zY2FsZUxhYmVsRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1zY2FsZS1sYWJlbCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubWlzc2lvbkNvdW50RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1taXNzaW9uJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5zY29yZUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm11bHRFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLW11bHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmludGVncml0eUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtaW50ZWdyaXR5JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5taXNzaW9uVGFnRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI21pc3Npb24tdGFnJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5taXNzaW9uVGllckVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtaXNzaW9uLXRpZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm1pc3Npb25UaXRsZUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtaXNzaW9uLXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5taXNzaW9uRGVzY0VsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtaXNzaW9uLWRlc2MnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmV4cHJDYXJkRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2V4cHItY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuYWxpZ25CYXJFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYWxpZ24tYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5yZWFkb3V0Qm94RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3JlYWRvdXQtYm94JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5mb2N1c1BpbGxFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjZm9jdXMtcGlsbCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuc2NpUmVhZG91dEVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNzY2ktcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuY29tcHV0ZUdyaWRFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29tcHV0ZS1ncmlkJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5jb2VmZklucHV0RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2NvZWZmLWlucHV0JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLmV4cFZhbEVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNleHAtdmFsLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5zdWJtaXRCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdWJtaXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmZlZWRiYWNrRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2ZlZWRiYWNrLWJhcicpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubGVuc0NhcFRpdGxlRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2xlbnMtY2FwLXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5sZW5zQ2FwU3ViRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2xlbnMtY2FwLXN1YicpIGFzIEhUTUxFbGVtZW50O1xuXG4gICAgdGhpcy5zdGFydEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50aXRsZUJlc3RFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdGl0bGUtYmVzdCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3N1bW1hcnktdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnN1bW1hcnlTdWJFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjc3VtbWFyeS1zdWInKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnN1bW1hcnlTdGF0c0VsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNzdW1tYXJ5LXN0YXRzJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICAvLyBFdmVudCBsaXN0ZW5lcnNcbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEV4cGVkaXRpb24oKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdGFydC1lbmRsZXNzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydEVuZGxlc3MoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1yZXBsYXknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TdGFydEV4cGVkaXRpb24oKSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tZW5kbGVzcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblN0YXJ0RW5kbGVzcygpKTtcblxuICAgIHRoaXMuc2NhbGVCYWRnZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblRvZ2dsZVNjYWxlKCkpO1xuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zaGlmdC1sZWZ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU2hpZnREZWNpbWFsKDEpKTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zaGlmdC1yaWdodCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblNoaWZ0RGVjaW1hbCgtMSkpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc2V0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUmVzZXREaWFsKCkpO1xuICAgIHRoaXMuc3VibWl0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3VibWl0KCkpO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1kY10nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgZGVsdGEgPSBwYXJzZUZsb2F0KGJ0bi5kYXRhc2V0LmRjIHx8ICcwJyk7XG4gICAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoZGVsdGEpKSB0aGlzLmFjdGlvbnMub25BZGp1c3RDb2VmZihkZWx0YSk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWRlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkZWx0YSA9IHBhcnNlSW50KGJ0bi5kYXRhc2V0LmRlIHx8ICcwJywgMTApO1xuICAgICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGRlbHRhKSkgdGhpcy5hY3Rpb25zLm9uQWRqdXN0RXhwKGRlbHRhKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jb2VmZklucHV0RWwuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgY29uc3QgdmFsID0gcGFyc2VGbG9hdCh0aGlzLmNvZWZmSW5wdXRFbC52YWx1ZSk7XG4gICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHZhbCkpIHRoaXMuYWN0aW9ucy5vblNldENvZWZmRGlyZWN0KHZhbCk7XG4gICAgfSk7XG4gICAgdGhpcy5jb2VmZklucHV0RWwuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCB2YWwgPSBwYXJzZUZsb2F0KHRoaXMuY29lZmZJbnB1dEVsLnZhbHVlKTtcbiAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZSh2YWwpKSB0aGlzLmFjdGlvbnMub25TZXRDb2VmZkRpcmVjdCh2YWwpO1xuICAgICAgICB0aGlzLmFjdGlvbnMub25TdWJtaXQoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IE9ic2VydmF0b3J5U3RhdGUpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5ib2R5LmRhdGFzZXQuc2NhbGUgPSBzdGF0ZS5zY2FsZTtcblxuICAgIC8vIE92ZXJsYXlzXG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpc1N1bW1hcnkgPSBzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3Zlcic7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNTdW1tYXJ5KTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLnBsYXlTdGFnZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLmxlbnNDYXB0aW9uLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BsYXlpbmcpO1xuXG4gICAgaWYgKGlzVGl0bGUpIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0RWwudGV4dENvbnRlbnQgPSBzdGF0ZS5oaWdoU2NvcmUgPiAwID8gYEJFU1QgT0JTRVJWQVRPUlkgU0NPUkU6ICR7c3RhdGUuaGlnaFNjb3JlfWAgOiAnJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaXNTdW1tYXJ5KSB7XG4gICAgICBjb25zdCBjbGVhcmVkQWxsID0gc3RhdGUubW9kZSA9PT0gJ2V4cGVkaXRpb24nICYmIHN0YXRlLmxpdmVzID4gMCAmJiBzdGF0ZS5jb21wbGV0ZWRDb3VudCA+PSBzdGF0ZS50b3RhbEV4cGVkaXRpb25NaXNzaW9ucztcbiAgICAgIHRoaXMuc3VtbWFyeVRpdGxlRWwudGV4dENvbnRlbnQgPSBjbGVhcmVkQWxsID8gJ0VYUEVESVRJT04gQ0FMSUJSQVRFRCcgOiBzdGF0ZS5saXZlcyA8PSAwID8gJ0xFTlMgT1ZFUkxPQURFRCcgOiAnTEFCIFNFU1NJT04gTE9HR0VEJztcbiAgICAgIHRoaXMuc3VtbWFyeVN1YkVsLnRleHRDb250ZW50ID0gY2xlYXJlZEFsbFxuICAgICAgICA/ICdFdmVyeSBjb3NtaWMgYW5kIG5hbm9zY2FsZSBpbnN0cnVtZW50IGlzIGxvY2tlZCBpbnRvIHNoYXJwIHNjaWVudGlmaWMgbm90YXRpb24hJ1xuICAgICAgICA6ICdSZXZpZXcgeW91ciB0ZWxlbWV0cnkgYmVsb3cgYW5kIGxhdW5jaCBhbm90aGVyIGNhbGlicmF0aW9uIHN3ZWVwLic7XG4gICAgICBjb25zdCBhY2MgPSBzdGF0ZS5hdHRlbXB0c0NvdW50ID4gMCA/IE1hdGgucm91bmQoKHN0YXRlLmNvbXBsZXRlZENvdW50IC8gc3RhdGUuYXR0ZW1wdHNDb3VudCkgKiAxMDApIDogMTAwO1xuICAgICAgdGhpcy5zdW1tYXJ5U3RhdHNFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxkaXYgY2xhc3M9XCJzdGF0LWJveC12YWxcIj4ke3N0YXRlLnNjb3JlfTwvZGl2PjxkaXYgY2xhc3M9XCJzdGF0LWJveC1sYmxcIj5TY29yZTwvZGl2PjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwic3RhdC1ib3gtdmFsXCI+JHtzdGF0ZS5oaWdoU2NvcmV9PC9kaXY+PGRpdiBjbGFzcz1cInN0YXQtYm94LWxibFwiPkJlc3Q8L2Rpdj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInN0YXQtYm94LXZhbFwiPiR7YWNjfSU8L2Rpdj48ZGl2IGNsYXNzPVwic3RhdC1ib3gtbGJsXCI+QWNjdXJhY3k8L2Rpdj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInN0YXQtYm94LXZhbFwiPlx1MDBENyR7TWF0aC5taW4oNSwgMSArIHN0YXRlLm1heFN0cmVhayl9PC9kaXY+PGRpdiBjbGFzcz1cInN0YXQtYm94LWxibFwiPk1heCBDaGFpbjwvZGl2PjwvZGl2PlxuICAgICAgYDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQbGF5aW5nIEhVRFxuICAgIHRoaXMuc2NhbGVMYWJlbEVsLnRleHRDb250ZW50ID0gc3RhdGUuc2NhbGUgPT09ICd0ZWxlc2NvcGUnID8gJ1JBRElPIFRFTEVTQ09QRScgOiAnRUxFQ1RST04gTUlDUk9TQ09QRSc7XG4gICAgdGhpcy5taXNzaW9uQ291bnRFbC50ZXh0Q29udGVudCA9XG4gICAgICBzdGF0ZS5tb2RlID09PSAnZXhwZWRpdGlvbidcbiAgICAgICAgPyBgJHtzdGF0ZS5taXNzaW9uSW5kZXggKyAxfSAvICR7c3RhdGUudG90YWxFeHBlZGl0aW9uTWlzc2lvbnN9YFxuICAgICAgICA6IGAjJHtzdGF0ZS5taXNzaW9uSW5kZXggKyAxfWA7XG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuc2NvcmV9YDtcbiAgICB0aGlzLm11bHRFbC50ZXh0Q29udGVudCA9IGBcdTAwRDcke3N0YXRlLm11bHRpcGxpZXJ9YDtcblxuICAgIC8vIExlbnMgaW50ZWdyaXR5IGNlbGxzXG4gICAgbGV0IGNlbGxzSHRtbCA9ICcnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RhdGUubWF4TGl2ZXM7IGkrKykge1xuICAgICAgY2VsbHNIdG1sICs9IGA8c3BhbiBjbGFzcz1cImludGVncml0eS1jZWxsICR7aSA8IHN0YXRlLmxpdmVzID8gJycgOiAnbG9zdCd9XCI+PC9zcGFuPmA7XG4gICAgfVxuICAgIHRoaXMuaW50ZWdyaXR5RWwuaW5uZXJIVE1MID0gY2VsbHNIdG1sO1xuXG4gICAgY29uc3QgbSA9IHN0YXRlLmN1cnJlbnRNaXNzaW9uO1xuICAgIGlmICghbSkgcmV0dXJuO1xuXG4gICAgY29uc3QgdHlwZUxhYmVsczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgIG5vcm1hbGl6ZTogJ05PUk1BTElaQVRJT04nLFxuICAgICAgbXVsdGlwbHk6ICdNVUxUSVBMWSBTQ0FMRVMnLFxuICAgICAgZGl2aWRlOiAnRElWSURFIFNDQUxFUycsXG4gICAgICBhZGQ6ICdBTElHTiAmIEFERCcsXG4gICAgICBzdWJ0cmFjdDogJ0FMSUdOICYgU1VCVFJBQ1QnLFxuICAgIH07XG4gICAgdGhpcy5taXNzaW9uVGFnRWwudGV4dENvbnRlbnQgPSB0eXBlTGFiZWxzW20udHlwZV0gfHwgbS50eXBlLnRvVXBwZXJDYXNlKCk7XG4gICAgdGhpcy5taXNzaW9uVGllckVsLnRleHRDb250ZW50ID0gYFRJRVIgJHttLnRpZXJ9IFx1MDBCNyAke20uc2NhbGUgPT09ICd0ZWxlc2NvcGUnID8gJ0NPU01JQycgOiAnTkFOTyd9YDtcbiAgICB0aGlzLm1pc3Npb25UaXRsZUVsLnRleHRDb250ZW50ID0gbS50aXRsZTtcbiAgICB0aGlzLm1pc3Npb25EZXNjRWwudGV4dENvbnRlbnQgPSBtLmRlc2NyaXB0aW9uO1xuXG4gICAgLy8gRXhwcmVzc2lvbiBCb3hcbiAgICBpZiAobS50eXBlID09PSAnbm9ybWFsaXplJykge1xuICAgICAgY29uc3QgcmF3SHRtbCA9IG0uc2hvd0V4cGFuZGVkQVxuICAgICAgICA/IGA8c3BhbiBjbGFzcz1cImV4cHItdGVybVwiPiR7Zm9ybWF0RXhwYW5kZWQobS50ZXJtQS5jb2VmZil9ICR7bS51bml0fTwvc3Bhbj5gXG4gICAgICAgIDogYDxzcGFuIGNsYXNzPVwiZXhwci10ZXJtXCI+JHtmb3JtYXRDb2VmZihtLnRlcm1BLmNvZWZmKX0gXHUwMEQ3IDEwPHN1cD4ke20udGVybUEuZXhwfTwvc3VwPiAke20udW5pdH08L3NwYW4+YDtcbiAgICAgIHRoaXMuZXhwckNhcmRFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJleHByLXJvd1wiPiR7cmF3SHRtbH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImV4cHItaGludFwiPlJhdyBzZW5zb3IgcmVhZGluZyBcdTIwMTQgcmUtaW5kZXggc28gMSBcdTIyNjQgYSAmbHQ7IDEwPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5hbGlnbkJhckVsLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfSBlbHNlIGlmIChtLnR5cGUgPT09ICdtdWx0aXBseScgfHwgbS50eXBlID09PSAnZGl2aWRlJykge1xuICAgICAgY29uc3Qgc3ltID0gbS50eXBlID09PSAnbXVsdGlwbHknID8gJ1x1MDBENycgOiAnXHUwMEY3JztcbiAgICAgIGNvbnN0IHJ1bGUgPVxuICAgICAgICBtLnR5cGUgPT09ICdtdWx0aXBseSdcbiAgICAgICAgICA/ICdSdWxlOiBNdWx0aXBseSBjb2VmZmljaWVudHMsIEFERCBleHBvbmVudHMnXG4gICAgICAgICAgOiAnUnVsZTogRGl2aWRlIGNvZWZmaWNpZW50cywgU1VCVFJBQ1QgZXhwb25lbnRzJztcbiAgICAgIGNvbnN0IGIgPSBtLnRlcm1CITtcbiAgICAgIHRoaXMuZXhwckNhcmRFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJleHByLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXhwci10ZXJtXCI+JHtmb3JtYXRDb2VmZihtLnRlcm1BLmNvZWZmKX0gXHUwMEQ3IDEwPHN1cD4ke20udGVybUEuZXhwfTwvc3VwPjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImV4cHItb3BcIj4ke3N5bX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJleHByLXRlcm1cIj4ke2Zvcm1hdENvZWZmKGIuY29lZmYpfSBcdTAwRDcgMTA8c3VwPiR7Yi5leHB9PC9zdXA+PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImV4cHItaGludFwiPiR7cnVsZX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmFsaWduQmFyRWwuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQWRkIC8gU3VidHJhY3Qgd2l0aCBleHBvbmVudCBhbGlnbm1lbnRcbiAgICAgIGNvbnN0IHN5bSA9IG0udHlwZSA9PT0gJ2FkZCcgPyAnKycgOiAnXHUyMjEyJztcbiAgICAgIGNvbnN0IHRlcm1CQ2xzID0gc3RhdGUuaXNBbGlnbmVkID8gJ2FsaWduZWQnIDogJ25lZWRzLWFsaWduJztcbiAgICAgIHRoaXMuZXhwckNhcmRFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJleHByLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXhwci10ZXJtIGFsaWduZWRcIj4ke2Zvcm1hdENvZWZmKG0udGVybUEuY29lZmYpfSBcdTAwRDcgMTA8c3VwPiR7bS50ZXJtQS5leHB9PC9zdXA+PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXhwci1vcFwiPiR7c3ltfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImV4cHItdGVybSAke3Rlcm1CQ2xzfVwiPiR7Zm9ybWF0Q29lZmYoc3RhdGUuYWxpZ25Db2VmZkIpfSBcdTAwRDcgMTA8c3VwPiR7c3RhdGUuYWxpZ25FeHBCfTwvc3VwPjwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJleHByLWhpbnRcIj4ke1xuICAgICAgICAgIHN0YXRlLmlzQWxpZ25lZFxuICAgICAgICAgICAgPyBgRXhwb25lbnRzIGFsaWduZWQgYXQgMTBeJHttLnRlcm1BLmV4cH0hIE5vdyAke20udHlwZX0gY29lZmZpY2llbnRzICYgbm9ybWFsaXplLmBcbiAgICAgICAgICAgIDogYFN0ZXAgMTogU2hpZnQgVGVybSBCXHUyMDE5cyBleHBvbmVudCB0byBtYXRjaCAxMF4ke20udGVybUEuZXhwfWBcbiAgICAgICAgfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuYWxpZ25CYXJFbC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgICAgdGhpcy5hbGlnbkJhckVsLmNsYXNzTmFtZSA9IGBhbGlnbi1iYXIgJHtzdGF0ZS5pc0FsaWduZWQgPyAnYWxpZ25lZCcgOiAnJ31gO1xuICAgICAgdGhpcy5hbGlnbkJhckVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJhbGlnbi1sYWJlbFwiPiR7c3RhdGUuaXNBbGlnbmVkID8gJ1x1MjcxMyBUZXJtIEIgQWxpZ25lZCcgOiAnQWxpZ24gVGVybSBCIEV4cG9uZW50Oid9PC9zcGFuPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYWxpZ24tYnRuc1wiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjdHJsLWJ0biBzbWFsbFwiIGlkPVwiYnRuLWFsaWduLXVwXCI+XHUwMEY3MTAgXHUwMEI3IEV4cCsxPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImN0cmwtYnRuIHNtYWxsXCIgaWQ9XCJidG4tYWxpZ24tZG93blwiPlx1MDBENzEwIFx1MDBCNyBFeHBcdTIyMTIxPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuYWxpZ25CYXJFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWFsaWduLXVwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQWxpZ25UZXJtQigxKSk7XG4gICAgICB0aGlzLmFsaWduQmFyRWwucXVlcnlTZWxlY3RvcignI2J0bi1hbGlnbi1kb3duJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQWxpZ25UZXJtQigtMSkpO1xuICAgIH1cblxuICAgIC8vIExpdmUgUmVhZG91dCBCb3ggJiBCbHVyIHN0YXR1c1xuICAgIGNvbnN0IGJsdXJyZWQgPSBzdGF0ZS5pc0JsdXJyZWQ7XG4gICAgdGhpcy5yZWFkb3V0Qm94RWwuY2xhc3NOYW1lID0gYHJlYWRvdXQtYm94ICR7Ymx1cnJlZCA/ICdibHVycmVkJyA6ICdmb2N1c2VkJ31gO1xuICAgIGlmIChibHVycmVkKSB7XG4gICAgICBjb25zdCByZWFzb24gPSAhc3RhdGUuaXNBbGlnbmVkXG4gICAgICAgID8gJ01JU0FMSUdORUQgRVhQT05FTlRTJ1xuICAgICAgICA6IE1hdGguYWJzKHN0YXRlLnBsYXllckNvZWZmKSA+PSAxMFxuICAgICAgICAgID8gJ0xFTlMgQkxVUlJFRCBcdTAwQjcgYSBcdTIyNjUgMTAgKFNISUZUIExFRlQpJ1xuICAgICAgICAgIDogJ0xFTlMgQkxVUlJFRCBcdTAwQjcgYSA8IDEgKFNISUZUIFJJR0hUKSc7XG4gICAgICB0aGlzLmZvY3VzUGlsbEVsLmNsYXNzTmFtZSA9ICdmb2N1cy1waWxsIGJsdXInO1xuICAgICAgdGhpcy5mb2N1c1BpbGxFbC50ZXh0Q29udGVudCA9IHJlYXNvbjtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mb2N1c1BpbGxFbC5jbGFzc05hbWUgPSAnZm9jdXMtcGlsbCBzaGFycCc7XG4gICAgICB0aGlzLmZvY3VzUGlsbEVsLnRleHRDb250ZW50ID0gJ1NIQVJQIEZPQ1VTIFx1MDBCNyAxIFx1MjI2NCBhIDwgMTAnO1xuICAgIH1cblxuICAgIGNvbnN0IHVuaXRMYWJlbCA9IG0udW5pdCA9PT0gJ1x1MDBENycgPyAnXHUwMEQ3JyA6IG0udW5pdDtcbiAgICB0aGlzLnNjaVJlYWRvdXRFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cInNjaS1jb2VmZlwiPiR7Zm9ybWF0Q29lZmYoc3RhdGUucGxheWVyQ29lZmYpfTwvc3Bhbj5cbiAgICAgIDxzcGFuPlx1MDBENyAxMDxzdXAgY2xhc3M9XCJzY2ktZXhwXCI+JHtzdGF0ZS5wbGF5ZXJFeHB9PC9zdXA+PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJzY2ktdW5pdFwiPiR7dW5pdExhYmVsfTwvc3Bhbj5cbiAgICBgO1xuXG4gICAgLy8gU2hvdyBjb21wdXRlIGNvbnRyb2xzIGZvciBiaW5hcnkgb3BlcmF0aW9ucyAoaGlkZGVuIGluIHB1cmUgbm9ybWFsaXplIG1vZGUgb3IgZHVyaW5nIHBvc3QtY29tcHV0ZSByZS1pbmRleClcbiAgICBjb25zdCBzaG93Q29tcHV0ZSA9IG0udHlwZSAhPT0gJ25vcm1hbGl6ZScgJiYgIXN0YXRlLm5lZWRzUmVpbmRleDtcbiAgICB0aGlzLmNvbXB1dGVHcmlkRWwuc3R5bGUuZGlzcGxheSA9IHNob3dDb21wdXRlID8gJ2dyaWQnIDogJ25vbmUnO1xuICAgIGlmIChzaG93Q29tcHV0ZSkge1xuICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgIT09IHRoaXMuY29lZmZJbnB1dEVsKSB7XG4gICAgICAgIHRoaXMuY29lZmZJbnB1dEVsLnZhbHVlID0gZm9ybWF0Q29lZmYoc3RhdGUucGxheWVyQ29lZmYpO1xuICAgICAgfVxuICAgICAgdGhpcy5leHBWYWxFbC50ZXh0Q29udGVudCA9IGAxMF4ke3N0YXRlLnBsYXllckV4cH1gO1xuICAgIH1cblxuICAgIC8vIFN1Ym1pdCBDVEEgY29weSAmIGNvbG9yXG4gICAgaWYgKHN0YXRlLm5lZWRzUmVpbmRleCkge1xuICAgICAgdGhpcy5zdWJtaXRCdG4udGV4dENvbnRlbnQgPSBzdGF0ZS5pc05vcm1hbGl6ZWQgPyAnTG9jayBJbiBOb3JtYWxpemVkIEFuc3dlcicgOiAnUmUtSW5kZXggdG8gWzEsIDEwKSBGaXJzdCc7XG4gICAgICB0aGlzLnN1Ym1pdEJ0bi5jbGFzc05hbWUgPSBgcHJpbWFyeS1idG4gJHtzdGF0ZS5pc05vcm1hbGl6ZWQgPyAnJyA6ICd3YXJuJ31gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1Ym1pdEJ0bi50ZXh0Q29udGVudCA9IGJsdXJyZWQgPyAnTG9jayBJbiAoTGVucyBCbHVycmVkKScgOiAnTG9jayBJbiBGb2N1cyc7XG4gICAgICB0aGlzLnN1Ym1pdEJ0bi5jbGFzc05hbWUgPSBgcHJpbWFyeS1idG4gJHtibHVycmVkID8gJ3dhcm4nIDogJyd9YDtcbiAgICB9XG5cbiAgICAvLyBPcHRpY2FsIGFwZXJ0dXJlIGJvdHRvbS1sZWZ0IGNhcHRpb25cbiAgICB0aGlzLmxlbnNDYXB0aW9uLmNsYXNzTmFtZSA9IGBsZW5zLWNhcHRpb24gJHtibHVycmVkID8gJ2JsdXJyZWQnIDogJyd9YDtcbiAgICB0aGlzLmxlbnNDYXBUaXRsZUVsLnRleHRDb250ZW50ID0gYmx1cnJlZFxuICAgICAgPyAnTEVOUyBERUZPQ1VTRUQgXHUwMEI3IFJFLUlOREVYIFJFUVVJUkVEJ1xuICAgICAgOiBgT1BUSUNBTCBMT0NLIFx1MDBCNyAke3N0YXRlLnNjYWxlID09PSAndGVsZXNjb3BlJyA/ICdDT1NNSUMnIDogJ05BTk9TQ0FMRSd9IFNIQVJQYDtcbiAgICB0aGlzLmxlbnNDYXBTdWJFbC50ZXh0Q29udGVudCA9XG4gICAgICBzdGF0ZS5zY2FsZSA9PT0gJ3RlbGVzY29wZSdcbiAgICAgICAgPyAnQ29zbWljIFJhbmdlICgxMFx1MjA3Nlx1MjAxMzEwXHUwMEIyXHUwMEIyIG0pIFx1MDBCNyBEcmFnIHJpbmcgb3IgXHUyMTkwIC8gXHUyMTkyJ1xuICAgICAgICA6ICdOYW5vc2NhbGUgKDEwXHUyMDdCXHUwMEI5XHUyMDc1XHUyMDEzMTBcdTIwN0JcdTIwNzQgbSkgXHUwMEI3IERyYWcgcmluZyBvciBcdTIxOTAgLyBcdTIxOTInO1xuXG4gICAgdGhpcy5zZXRGZWVkYmFjayh0aGlzLmZlZWRiYWNrVGV4dCwgdGhpcy5mZWVkYmFja0tpbmQpO1xuICAgIHRoaXMuc2V0TXV0ZWQodGhpcy5tdXRlZCk7XG4gIH1cbn1cbiJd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LEVBQUU7QUFBQSxVQUN2QjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLE9BQU8sTUFBTTtBQUNYLGVBQUssU0FBUztBQUNkLGVBQUssTUFBTSxNQUFNLE1BQU07QUFBQSxRQUN6QjtBQUFBLFFBQ0EsUUFBUSxNQUFNO0FBQ1osZUFBSyxTQUFTO0FBQ2QsZUFBSyxNQUFNLE1BQU0sS0FBSztBQUFBLFFBQ3hCO0FBQUEsUUFDQSxXQUFXLENBQUMsU0FBUyxLQUFLLFVBQVUsSUFBSTtBQUFBLFFBQ3hDLGFBQWEsTUFBTSxLQUFLLFlBQVk7QUFBQSxRQUNwQyxjQUFjLENBQUMsUUFBUSxLQUFLLGFBQWEsR0FBRztBQUFBLFFBQzVDLFdBQVcsQ0FBQyxPQUFPLFFBQVEsS0FBSyxVQUFVLE9BQU8sR0FBRztBQUFBLFFBQ3BELGNBQWMsTUFBTSxLQUFLLGFBQWE7QUFBQSxNQUN4QztBQUNBLGFBQU8sT0FBTztBQUFBLElBQ2hCO0FBQUEsRUFDRjtBQUVBLE1BQU0sYUFBYSxJQUFJLHdCQUF3QjtBQUMvQyxhQUFXLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiYTEiLCAiYTIiLCAiZTEiLCAiZTIiLCAidGFyZ2V0IiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
