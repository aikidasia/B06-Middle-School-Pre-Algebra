// src/main.ts
import * as THREE3 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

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

// src/levels.ts
var DISTRICT_NAMES = [
  "District 1: Midtown Spans",
  "District 2: High-Rise Rigging",
  "District 3: Sky Cargo Yard",
  "District 4: Apex Spire Converse"
];
var LEVELS = [
  // =========================================================
  // DISTRICT 1: MIDTOWN SPANS (2D Hypotenuse c)
  // =========================================================
  {
    id: 1,
    districtIndex: 0,
    districtName: DISTRICT_NAMES[0],
    title: "First Skyline Span",
    type: "2d-hypotenuse",
    a: 6,
    b: 8,
    c: 10,
    targetValue: 10,
    tolerance: 0.15,
    minVal: 4,
    maxVal: 18,
    step: 0.1,
    initialGuess: 7.5,
    prompt: "Measure run a = 6 m and drop b = 8 m. Cut exact steel zipline c.",
    hint: "Compute a\xB2 + b\xB2 = c\xB2 \u2192 6\xB2 + 8\xB2 = 36 + 64 = 100. Then c = \u221A100 = 10 m."
  },
  {
    id: 2,
    districtIndex: 0,
    districtName: DISTRICT_NAMES[0],
    title: "Steep Tower Drop",
    type: "2d-hypotenuse",
    a: 5,
    b: 12,
    c: 13,
    targetValue: 13,
    tolerance: 0.15,
    minVal: 6,
    maxVal: 20,
    step: 0.1,
    initialGuess: 15.5,
    prompt: "Horizontal run a = 5 m, vertical drop b = 12 m. Find cable length c.",
    hint: "5\xB2 + 12\xB2 = 25 + 144 = 169. What number squared equals 169? \u221A169 = 13 m."
  },
  {
    id: 3,
    districtIndex: 0,
    districtName: DISTRICT_NAMES[0],
    title: "Live Power-Line Routing",
    type: "2d-hypotenuse",
    a: 9,
    b: 12,
    c: 15,
    targetValue: 15,
    tolerance: 0.15,
    minVal: 8,
    maxVal: 22,
    step: 0.1,
    initialGuess: 12,
    hasHazard: true,
    routes: [
      { id: "low", label: "Lower Anchor (Direct)", yOffset: -2.2, hitsHazard: true },
      { id: "high", label: "Upper Anchor (Clear Arc)", yOffset: 0, hitsHazard: false }
    ],
    prompt: "Avoid the live power arc! Pick the safe anchor and cut cable c for a = 9 m, b = 12 m.",
    hint: "Select Upper Anchor to clear the magenta electrical arc. Then 9\xB2 + 12\xB2 = 81 + 144 = 225 \u2192 c = \u221A225 = 15 m."
  },
  // =========================================================
  // DISTRICT 2: HIGH-RISE RIGGING (2D Missing Leg a or b)
  // =========================================================
  {
    id: 4,
    districtIndex: 1,
    districtName: DISTRICT_NAMES[1],
    title: "Tower Drop Calibration",
    type: "2d-missing-leg-b",
    a: 8,
    b: 6,
    c: 10,
    targetValue: 6,
    tolerance: 0.15,
    minVal: 2,
    maxVal: 14,
    step: 0.1,
    initialGuess: 9,
    prompt: "Pre-cut steel cable c = 10 m and run a = 8 m. Set exact vertical drop b.",
    hint: "Since a\xB2 + b\xB2 = c\xB2, subtract: b\xB2 = c\xB2 \u2212 a\xB2 = 10\xB2 \u2212 8\xB2 = 100 \u2212 64 = 36 \u2192 b = 6 m."
  },
  {
    id: 5,
    districtIndex: 1,
    districtName: DISTRICT_NAMES[1],
    title: "Gantry Horizontal Reach",
    type: "2d-missing-leg-a",
    a: 15,
    b: 8,
    c: 17,
    targetValue: 15,
    tolerance: 0.15,
    minVal: 6,
    maxVal: 22,
    step: 0.1,
    initialGuess: 11.5,
    hasHazard: true,
    routes: [
      { id: "safe", label: "North Mast (Clear)", yOffset: 0, hitsHazard: false },
      { id: "arc", label: "South Mast (Arc Zone)", yOffset: -2.5, hitsHazard: true }
    ],
    prompt: "Cable c = 17 m, vertical drop b = 8 m. Pick the clear mast and set horizontal run a.",
    hint: "Pick North Mast to avoid the live arc. Then a\xB2 = c\xB2 \u2212 b\xB2 = 17\xB2 \u2212 8\xB2 = 289 \u2212 64 = 225 \u2192 a = 15 m."
  },
  {
    id: 6,
    districtIndex: 1,
    districtName: DISTRICT_NAMES[1],
    title: "Deep Canyon Drop",
    type: "2d-missing-leg-b",
    a: 24,
    b: 7,
    c: 25,
    targetValue: 7,
    tolerance: 0.15,
    minVal: 2,
    maxVal: 16,
    step: 0.1,
    initialGuess: 11,
    prompt: "Long span cable c = 25 m, run a = 24 m. Compute exact vertical drop b.",
    hint: "b\xB2 = 25\xB2 \u2212 24\xB2 = 625 \u2212 576 = 49 \u2192 b = \u221A49 = 7 m."
  },
  // =========================================================
  // DISTRICT 3: SKY CARGO YARD (3D Cargo Box Diagonals)
  // =========================================================
  {
    id: 7,
    districtIndex: 2,
    districtName: DISTRICT_NAMES[2],
    title: "3D Cargo Brace Alpha",
    type: "3d-box-diagonal",
    a: 3.61,
    // floor diag sqrt(2^2 + 3^2) = sqrt(13)
    b: 6,
    c: 7,
    boxL: 2,
    boxW: 3,
    boxH: 6,
    targetValue: 7,
    tolerance: 0.15,
    minVal: 3,
    maxVal: 14,
    step: 0.1,
    initialGuess: 9.5,
    prompt: "3D Cargo Box: l = 2 m, w = 3 m, h = 6 m. Cut exact 3D space diagonal brace D.",
    hint: "Use D\xB2 = l\xB2 + w\xB2 + h\xB2 = 2\xB2 + 3\xB2 + 6\xB2 = 4 + 9 + 36 = 49 \u2192 D = \u221A49 = 7 m."
  },
  {
    id: 8,
    districtIndex: 2,
    districtName: DISTRICT_NAMES[2],
    title: "Tall Freight Container",
    type: "3d-box-diagonal",
    a: 5,
    // floor diag sqrt(3^2 + 4^2) = 5
    b: 12,
    c: 13,
    boxL: 3,
    boxW: 4,
    boxH: 12,
    targetValue: 13,
    tolerance: 0.15,
    minVal: 6,
    maxVal: 20,
    step: 0.1,
    initialGuess: 16,
    prompt: "3D Cargo Box: l = 3 m, w = 4 m, h = 12 m. Find 3D space diagonal D.",
    hint: "Floor diagonal d = \u221A(3\xB2 + 4\xB2) = 5 m. Then D = \u221A(5\xB2 + 12\xB2) = \u221A(25 + 144) = \u221A169 = 13 m."
  },
  {
    id: 9,
    districtIndex: 2,
    districtName: DISTRICT_NAMES[2],
    title: "Heavy Cube Reinforcement",
    type: "3d-box-diagonal",
    a: 5.66,
    // sqrt(4^2 + 4^2)
    b: 7,
    c: 9,
    boxL: 4,
    boxW: 4,
    boxH: 7,
    targetValue: 9,
    tolerance: 0.15,
    minVal: 4,
    maxVal: 16,
    step: 0.1,
    initialGuess: 12,
    prompt: "3D Cargo Box: l = 4 m, w = 4 m, h = 7 m. Cut exact internal space brace D.",
    hint: "D\xB2 = 4\xB2 + 4\xB2 + 7\xB2 = 16 + 16 + 49 = 81 \u2192 D = \u221A81 = 9 m."
  },
  // =========================================================
  // DISTRICT 4: APEX SPIRE CONVERSE & MASTER SPAN
  // =========================================================
  {
    id: 10,
    districtIndex: 3,
    districtName: DISTRICT_NAMES[3],
    title: "Converse Corner Check A",
    type: "converse-90",
    a: 6,
    b: 8,
    c: 10,
    targetValue: 10,
    tolerance: 0.1,
    minVal: 5,
    maxVal: 15,
    step: 0.1,
    initialGuess: 10,
    isRightAngle: true,
    prompt: "Frame beams measure a = 6 m, b = 8 m, diagonal brace c = 10 m. Is this a TRUE 90\xB0 corner?",
    hint: "Test the Pythagorean Converse: does a\xB2 + b\xB2 = c\xB2? 6\xB2 + 8\xB2 = 36 + 64 = 100, and 10\xB2 = 100. Equal \u2192 TRUE 90\xB0!"
  },
  {
    id: 11,
    districtIndex: 3,
    districtName: DISTRICT_NAMES[3],
    title: "Converse Corner Check B",
    type: "converse-90",
    a: 5,
    b: 12,
    c: 14,
    targetValue: 14,
    tolerance: 0.1,
    minVal: 5,
    maxVal: 18,
    step: 0.1,
    initialGuess: 14,
    isRightAngle: false,
    prompt: "Frame beams measure a = 5 m, b = 12 m, diagonal brace c = 14 m. Is this a TRUE 90\xB0 corner?",
    hint: "Compare 5\xB2 + 12\xB2 = 25 + 144 = 169 against 14\xB2 = 196. Since 169 \u2260 196 (c\xB2 is larger, obtuse), it is OFF-SQUARE!"
  },
  {
    id: 12,
    districtIndex: 3,
    districtName: DISTRICT_NAMES[3],
    title: "Apex Spire Precision Cut",
    type: "2d-hypotenuse",
    a: 5,
    b: 7,
    c: 8.6,
    targetValue: 8.6,
    tolerance: 0.15,
    minVal: 4,
    maxVal: 15,
    step: 0.1,
    initialGuess: 11.2,
    hasHazard: true,
    routes: [
      { id: "lower", label: "West Conduit (Arc)", yOffset: -2, hitsHazard: true },
      { id: "upper", label: "Apex Spire (Safe)", yOffset: 0, hitsHazard: false }
    ],
    prompt: "Final Spire Span! Clear the live arc and cut decimal cable c for a = 5 m, b = 7 m (nearest 0.1 m).",
    hint: "Pick Apex Spire (Safe). 5\xB2 + 7\xB2 = 25 + 49 = 74. Since 8.6\xB2 = 73.96 \u2248 74, c \u2248 8.6 m."
  }
];

// src/worldBuilder.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
function createSquareProofMaterial(colorHex, subdivisions) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSubdiv: { value: Math.max(1, Math.round(subdivisions)) },
      uOpacity: { value: 0.34 },
      uPulse: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uSubdiv;
      uniform float uOpacity;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 g = fract(vUv * uSubdiv);
        float lineX = smoothstep(0.05, 0.0, g.x) + smoothstep(0.95, 1.0, g.x);
        float lineY = smoothstep(0.05, 0.0, g.y) + smoothstep(0.95, 1.0, g.y);
        float grid = clamp(lineX + lineY, 0.0, 1.0);

        float borderX = smoothstep(0.04, 0.0, vUv.x) + smoothstep(0.96, 1.0, vUv.x);
        float borderY = smoothstep(0.04, 0.0, vUv.y) + smoothstep(0.96, 1.0, vUv.y);
        float border = clamp(borderX + borderY, 0.0, 1.0);

        float alpha = uOpacity + grid * 0.28 + border * 0.52 + uPulse * 0.25;
        vec3 col = uColor * (1.0 + border * 0.8 + uPulse * 0.9);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `
  });
}
function createContactShadowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: { uOpacity: { value: 0.46 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float alpha = (1.0 - smoothstep(0.15, 1.0, d)) * uOpacity;
        gl_FragColor = vec4(0.02, 0.04, 0.09, alpha);
      }
    `
  });
}
async function loadWorldAssets() {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const loadGltf = (url) => new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        resolve(gltf.scene);
      },
      void 0,
      reject
    );
  });
  const loadTex = (url) => new Promise((resolve, reject) => {
    texLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        resolve(tex);
      },
      void 0,
      reject
    );
  });
  const [rigger, winch, cargoFrame, pylon, rooftopTex, facadeTex] = await Promise.all([
    loadGltf("assets/models/rigger.glb"),
    loadGltf("assets/models/anchor_winch.glb"),
    loadGltf("assets/models/cargo_frame.glb"),
    loadGltf("assets/models/power_pylon.glb"),
    loadTex("assets/textures/rooftop_concrete.jpg"),
    loadTex("assets/textures/building_facade.jpg")
  ]);
  return { rigger, winch, cargoFrame, pylon, rooftopTex, facadeTex };
}
var SkylineWorld = class {
  scene;
  assets;
  levelGroup = new THREE.Group();
  skylineGroup = new THREE.Group();
  completedSquaresGroup = new THREE.Group();
  fxGroup = new THREE.Group();
  // Active challenge references
  riggerInstance = null;
  riggerBaseY = 0;
  cableGroup = new THREE.Group();
  squareAGroup = new THREE.Group();
  squareBGroup = new THREE.Group();
  squareCGroup = new THREE.Group();
  squareAMat = null;
  squareBMat = null;
  squareCMat = null;
  routeHighlightRing = null;
  routeAnchorPositions = [];
  // Cable endpoints in world space
  startAnchor = new THREE.Vector3();
  endAnchor = new THREE.Vector3();
  cornerPoint = new THREE.Vector3();
  // Electrical arc hazard visuals
  arcLines = [];
  arcStart = new THREE.Vector3();
  arcEnd = new THREE.Vector3();
  hasActiveHazard = false;
  // Energy spark zip animation
  sparkOrb;
  sparkLight;
  sparkActive = false;
  sparkProgress = 0;
  // Snap recoil / burst particles
  snapActive = false;
  snapTimer = 0;
  particles = [];
  particleGeo = new THREE.SphereGeometry(0.09, 6, 6);
  particleMatHot = new THREE.MeshBasicMaterial({ color: 16765286 });
  particleMatElectric = new THREE.MeshBasicMaterial({ color: 16007054 });
  particleMatCyan = new THREE.MeshBasicMaterial({ color: 3718648 });
  // Materials reused across buildings
  parapetMat = new THREE.MeshStandardMaterial({ color: 14410990, roughness: 0.65, metalness: 0.15 });
  roofMat;
  facadeMat;
  contactShadowMat = createContactShadowMaterial();
  currentLevel = null;
  elapsed = 0;
  worldScale = 1;
  constructor(scene, renderer, assets) {
    this.scene = scene;
    this.assets = assets;
    this.roofMat = new THREE.MeshStandardMaterial({
      map: assets.rooftopTex,
      roughness: 0.78,
      metalness: 0.08
    });
    this.facadeMat = new THREE.MeshStandardMaterial({
      map: assets.facadeTex,
      roughness: 0.42,
      metalness: 0.35
    });
    this.setupSkyAndLighting(renderer);
    this.buildBackgroundSkyline();
    this.scene.add(this.skylineGroup);
    this.scene.add(this.completedSquaresGroup);
    this.scene.add(this.levelGroup);
    this.scene.add(this.fxGroup);
    const orbGeo = new THREE.SphereGeometry(0.28, 14, 14);
    const orbMat = new THREE.MeshBasicMaterial({ color: 7268279 });
    this.sparkOrb = new THREE.Mesh(orbGeo, orbMat);
    this.sparkOrb.visible = false;
    this.fxGroup.add(this.sparkOrb);
    this.sparkLight = new THREE.PointLight(3462041, 0, 14, 1.5);
    this.scene.add(this.sparkLight);
  }
  setupSkyAndLighting(renderer) {
    const skyGeo = new THREE.SphereGeometry(180, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color("#13244c") },
        uMid: { value: new THREE.Color("#2c4b7c") },
        uHorizon: { value: new THREE.Color("#e28e5a") },
        uGround: { value: new THREE.Color("#1a2238") }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 col;
          if (h >= 0.0) {
            vec3 low = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
            col = mix(low, uZenith, smoothstep(0.22, 0.85, h));
          } else {
            col = mix(uHorizon, uGround, pow(max(-h, 0.0001), 0.42));
          }
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(skyDome);
    this.scene.fog = new THREE.Fog("#5d617a", 42, 165);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), skyMat));
    this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    const hemi = new THREE.HemisphereLight(11061503, 3880272, 1.25);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(16769202, 2.5);
    sun.position.set(18, 32, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    const d = 26;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -6e-4;
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(6220500, 0.65);
    rim.position.set(-22, 14, -18);
    this.scene.add(rim);
  }
  buildBackgroundSkyline() {
    const bgMat = new THREE.MeshStandardMaterial({
      color: 2503759,
      roughness: 0.72,
      metalness: 0.25
    });
    const midMat = new THREE.MeshStandardMaterial({
      map: this.assets.facadeTex,
      color: 9282760,
      roughness: 0.55,
      metalness: 0.3
    });
    const seedPositions = [
      [-42, -26, 9, 44, 9],
      [-30, -32, 11, 54, 11],
      [-16, -34, 10, 48, 10],
      [-2, -38, 12, 62, 12],
      [14, -34, 10, 52, 10],
      [28, -30, 11, 58, 11],
      [42, -24, 9, 46, 9],
      [-48, -10, 10, 38, 10],
      [48, -8, 10, 40, 10],
      [-36, -18, 8, 34, 8],
      [36, -18, 8, 36, 8],
      [-22, -22, 7, 32, 7],
      [22, -22, 7, 34, 7],
      [0, -24, 9, 36, 9],
      [-55, -36, 14, 52, 14],
      [55, -36, 14, 56, 14],
      [-10, -52, 16, 72, 16],
      [18, -54, 15, 68, 15]
    ];
    for (let i = 0; i < seedPositions.length; i++) {
      const [x, z, w, h, d] = seedPositions[i];
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        i < 10 ? midMat : bgMat
      );
      mesh.position.set(x, h * 0.5 - 38, z);
      mesh.receiveShadow = true;
      this.skylineGroup.add(mesh);
      if (h >= 46) {
        const beacon = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.72, 0.35, d * 0.72),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 3718648 : 16498468 })
        );
        beacon.position.set(x, h - 38 + 0.2, z);
        this.skylineGroup.add(beacon);
      }
    }
  }
  addCompletedSkylineSquare(levelId) {
    const idx = levelId - 1;
    const x = -28 + idx % 6 * 11.2;
    const y = 7 + Math.floor(idx / 6) * 7.5;
    const z = -22 - idx % 3 * 3.5;
    const size = 4.2;
    const color = idx % 3 === 0 ? 3718648 : idx % 3 === 1 ? 16498468 : 3462041;
    const mat = createSquareProofMaterial(color, 4);
    mat.uniforms.uOpacity.value = 0.22;
    const sq = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    sq.position.set(x, y, z);
    sq.rotation.z = (idx % 4 - 1.5) * 0.08;
    this.completedSquaresGroup.add(sq);
  }
  buildTower(x, topY, z, width, depth) {
    const height = 38;
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), this.facadeMat);
    body.position.set(x, topY - height * 0.5 - 0.22, z);
    body.receiveShadow = true;
    body.castShadow = true;
    this.levelGroup.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.36, depth + 0.28), this.roofMat);
    roof.position.set(x, topY - 0.14, z);
    roof.receiveShadow = true;
    this.levelGroup.add(roof);
    const pH = 0.45;
    const pT = 0.22;
    const front = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, pH, pT), this.parapetMat);
    front.position.set(x, topY + pH * 0.5 - 0.05, z + depth * 0.5);
    const back = front.clone();
    back.position.z = z - depth * 0.5;
    const left = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, depth + 0.25), this.parapetMat);
    left.position.set(x - width * 0.5, topY + pH * 0.5 - 0.05, z);
    const right = left.clone();
    right.position.x = x + width * 0.5;
    this.levelGroup.add(front, back, left, right);
  }
  clearLevelGroup() {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
    }
    this.arcLines = [];
    this.routeAnchorPositions = [];
    this.routeHighlightRing = null;
    this.riggerInstance = null;
    this.squareAMat = null;
    this.squareBMat = null;
    this.squareCMat = null;
    this.hasActiveHazard = false;
    this.sparkActive = false;
    this.sparkOrb.visible = false;
    this.sparkLight.intensity = 0;
    this.snapActive = false;
  }
  loadLevel(level, selectedRouteIndex) {
    this.clearLevelGroup();
    this.currentLevel = level;
    this.cableGroup = new THREE.Group();
    this.squareAGroup = new THREE.Group();
    this.squareBGroup = new THREE.Group();
    this.squareCGroup = new THREE.Group();
    this.levelGroup.add(this.cableGroup, this.squareAGroup, this.squareBGroup, this.squareCGroup);
    if (level.type === "3d-box-diagonal") {
      return this.buildCargoBoxLevel(level);
    }
    if (level.type === "converse-90") {
      return this.buildConverseLevel(level);
    }
    return this.buildRooftopZiplineLevel(level, selectedRouteIndex);
  }
  placeRigger(x, y, z, yaw) {
    const rigger = this.assets.rigger.clone(true);
    rigger.position.set(x, y, z);
    rigger.rotation.y = yaw;
    rigger.scale.setScalar(1.15);
    this.levelGroup.add(rigger);
    this.riggerInstance = rigger;
    this.riggerBaseY = y;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), this.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y + 0.02, z);
    this.levelGroup.add(shadow);
  }
  buildRooftopZiplineLevel(level, selectedRouteIndex) {
    const maxDim = Math.max(level.a, level.b, level.c);
    this.worldScale = Math.min(1, 13.5 / maxDim);
    const runW = level.a * this.worldScale;
    const dropW = level.b * this.worldScale;
    const leftX = -runW * 0.5;
    const rightX = runW * 0.5;
    const highRoofY = dropW * 0.5 + 1;
    const lowRoofY = -dropW * 0.5 + 1;
    this.buildTower(leftX - 2.6, highRoofY, 0, 5.8, 6.2);
    this.buildTower(rightX + 2.6, lowRoofY, 0, 5.8, 6.2);
    const winchL = this.assets.winch.clone(true);
    winchL.position.set(leftX, highRoofY, 0);
    winchL.rotation.y = Math.PI / 2;
    this.levelGroup.add(winchL);
    this.placeRigger(leftX - 1.9, highRoofY, 1.1, Math.PI * 0.36);
    const pulleyH = 1.52;
    this.startAnchor.set(leftX, highRoofY + pulleyH, 0);
    if (level.routes && level.routes.length > 0) {
      for (let i = 0; i < level.routes.length; i++) {
        const r = level.routes[i];
        const anchorY = lowRoofY + r.yOffset;
        const w = this.assets.winch.clone(true);
        w.position.set(rightX, anchorY, 0);
        w.rotation.y = -Math.PI / 2;
        this.levelGroup.add(w);
        if (r.yOffset < -0.2) {
          const plat = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.35, 2.2),
            this.parapetMat
          );
          plat.position.set(rightX + 0.5, anchorY - 0.18, 0);
          this.levelGroup.add(plat);
        }
        this.routeAnchorPositions.push(new THREE.Vector3(rightX, anchorY + pulleyH, 0));
      }
      const ringGeo = new THREE.TorusGeometry(0.95, 0.08, 10, 28);
      const ringMat = new THREE.MeshBasicMaterial({ color: 3718648 });
      this.routeHighlightRing = new THREE.Mesh(ringGeo, ringMat);
      this.routeHighlightRing.rotation.x = Math.PI / 2;
      this.levelGroup.add(this.routeHighlightRing);
      const safeIdx = Math.max(0, Math.min(selectedRouteIndex, this.routeAnchorPositions.length - 1));
      this.endAnchor.copy(this.routeAnchorPositions[safeIdx]);
      this.routeHighlightRing.position.set(this.endAnchor.x, this.endAnchor.y - 1.35, 0);
    } else {
      const winchR = this.assets.winch.clone(true);
      winchR.position.set(rightX, lowRoofY, 0);
      winchR.rotation.y = -Math.PI / 2;
      this.levelGroup.add(winchR);
      this.endAnchor.set(rightX, lowRoofY + pulleyH, 0);
    }
    this.cornerPoint.set(this.endAnchor.x, this.startAnchor.y, 0);
    this.buildRightTriangleGuides(this.startAnchor, this.cornerPoint, this.endAnchor);
    if (level.hasHazard && level.routes) {
      this.hasActiveHazard = true;
      const hazardRoute = level.routes.find((r) => r.hitsHazard);
      const midX = (this.startAnchor.x + this.endAnchor.x) * 0.5;
      const hazY = (this.startAnchor.y + (lowRoofY + (hazardRoute?.yOffset ?? -2.2) + pulleyH)) * 0.5 - 0.25;
      const p1 = this.assets.pylon.clone(true);
      p1.position.set(midX, hazY - 3.3, -2.5);
      const p2 = this.assets.pylon.clone(true);
      p2.position.set(midX, hazY - 3.3, 2.5);
      this.levelGroup.add(p1, p2);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 1976635, roughness: 0.7 });
      for (const pz of [-2.5, 2.5]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 26, 1.2), pillarMat);
        pil.position.set(midX, hazY - 16.3, pz);
        this.levelGroup.add(pil);
      }
      this.arcStart.set(midX, hazY + 0.15, -2.35);
      this.arcEnd.set(midX, hazY + 0.15, 2.35);
      this.createElectricalArcs();
    }
    this.updateDynamicVisuals(level, level.initialGuess, selectedRouteIndex, "idle");
    const center = new THREE.Vector3(0.4, (highRoofY + lowRoofY) * 0.5 + 1.8, 0);
    const camDist = Math.max(18.5, maxDim * this.worldScale * 1.62);
    return {
      position: new THREE.Vector3(-2.6, center.y + 2.8, camDist),
      target: center
    };
  }
  buildCargoBoxLevel(level) {
    const L = level.boxL ?? 3;
    const W = level.boxW ?? 4;
    const H = level.boxH ?? 12;
    const maxDim = Math.max(L, W, H);
    this.worldScale = Math.min(1, 9 / maxDim);
    const sL = L * this.worldScale;
    const sW = W * this.worldScale;
    const sH = H * this.worldScale;
    this.buildTower(0, 0, 0, Math.max(14, sL + 9), Math.max(12, sW + 8));
    const cargo = this.assets.cargoFrame.clone(true);
    cargo.scale.set(sL, sH, sW);
    cargo.position.set(0, 0, 0);
    this.levelGroup.add(cargo);
    this.placeRigger(-sL * 0.5 - 2.2, 0, sW * 0.5 + 1.4, Math.PI * 0.72);
    const p0 = new THREE.Vector3(-sL * 0.5, 0.15, sW * 0.5);
    const pFloorCorner = new THREE.Vector3(sL * 0.5, 0.15, sW * 0.5);
    const pFloorDiagEnd = new THREE.Vector3(sL * 0.5, 0.15, -sW * 0.5);
    const pTop = new THREE.Vector3(sL * 0.5, sH - 0.1, -sW * 0.5);
    this.startAnchor.copy(p0);
    this.cornerPoint.copy(pFloorDiagEnd);
    this.endAnchor.copy(pTop);
    this.addGlowingRod(p0, pFloorCorner, 3718648, 0.06);
    this.addGlowingRod(pFloorCorner, pFloorDiagEnd, 959977, 0.06);
    this.addGlowingRod(p0, pFloorDiagEnd, 2282478, 0.085);
    this.addGlowingRod(pFloorDiagEnd, pTop, 16498468, 0.085);
    const triGeo = new THREE.BufferGeometry().setFromPoints([p0, pFloorDiagEnd, pTop]);
    const triMat = new THREE.MeshBasicMaterial({
      color: 3718648,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.levelGroup.add(new THREE.Mesh(triGeo, triMat));
    this.updateDynamicVisuals(level, level.initialGuess, 0, "idle");
    const center = new THREE.Vector3(0, sH * 0.5, 0);
    return {
      position: new THREE.Vector3(-sL * 0.85 - 5.5, sH * 0.68 + 3.2, sW * 0.9 + 9.2),
      target: center
    };
  }
  buildConverseLevel(level) {
    const maxDim = Math.max(level.a, level.b, level.c);
    this.worldScale = Math.min(1, 10.5 / maxDim);
    const aW = level.a * this.worldScale;
    const bW = level.b * this.worldScale;
    this.buildTower(0, 0, 0, 16, 12);
    this.placeRigger(-aW * 0.5 - 2.3, 0, 2.2, Math.PI * 0.65);
    let angleRad = Math.PI / 2;
    if (!level.isRightAngle) {
      const cosGamma = (level.a * level.a + level.b * level.b - level.c * level.c) / (2 * level.a * level.b);
      angleRad = Math.acos(Math.max(-0.95, Math.min(0.95, cosGamma)));
    }
    const origin = new THREE.Vector3(-aW * 0.45, 0.45, 0);
    const endA = new THREE.Vector3(origin.x + aW, origin.y, 0);
    const endB = new THREE.Vector3(
      origin.x + Math.cos(angleRad) * bW,
      origin.y + Math.sin(angleRad) * bW,
      0
    );
    this.startAnchor.copy(endB);
    this.cornerPoint.copy(origin);
    this.endAnchor.copy(endA);
    this.addGlowingRod(origin, endA, 3718648, 0.14);
    this.addGlowingRod(origin, endB, 16498468, 0.14);
    this.addGlowingRod(endB, endA, level.isRightAngle ? 3462041 : 16478597, 0.14);
    for (const pt of [origin, endA, endB]) {
      const node = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.42),
        new THREE.MeshStandardMaterial({ color: 16096779, metalness: 0.4, roughness: 0.35 })
      );
      node.position.copy(pt);
      this.levelGroup.add(node);
    }
    this.squareAMat = createSquareProofMaterial(3718648, level.a);
    this.squareBMat = createSquareProofMaterial(16498468, level.b);
    this.squareCMat = createSquareProofMaterial(3462041, level.c);
    const sqA = new THREE.Mesh(new THREE.PlaneGeometry(aW, aW), this.squareAMat);
    sqA.position.set(origin.x + aW * 0.5, origin.y - aW * 0.5, -0.05);
    this.squareAGroup.add(sqA);
    const bDir = new THREE.Vector3().subVectors(endB, origin).normalize();
    const bOut = new THREE.Vector3(-bDir.y, bDir.x, 0);
    const sqB = new THREE.Mesh(new THREE.PlaneGeometry(bW, bW), this.squareBMat);
    const bMid = new THREE.Vector3().addVectors(origin, endB).multiplyScalar(0.5);
    sqB.position.copy(bMid).addScaledVector(bOut, bW * 0.5);
    sqB.position.z = -0.05;
    sqB.rotation.z = Math.atan2(bDir.y, bDir.x);
    this.squareBGroup.add(sqB);
    const cLen = endB.distanceTo(endA);
    const cDir = new THREE.Vector3().subVectors(endA, endB).normalize();
    const cOut = new THREE.Vector3(-cDir.y, cDir.x, 0);
    const sqC = new THREE.Mesh(new THREE.PlaneGeometry(cLen, cLen), this.squareCMat);
    const cMid = new THREE.Vector3().addVectors(endB, endA).multiplyScalar(0.5);
    sqC.position.copy(cMid).addScaledVector(cOut, cLen * 0.5);
    sqC.position.z = -0.05;
    sqC.rotation.z = Math.atan2(cDir.y, cDir.x);
    this.squareCGroup.add(sqC);
    const center = new THREE.Vector3(0.4, bW * 0.45 + 1, 0);
    return {
      position: new THREE.Vector3(0.2, center.y + 1.8, 16.5),
      target: center
    };
  }
  buildRightTriangleGuides(aStart, corner, bEnd) {
    this.addGlowingRod(aStart, corner, 3718648, 0.065);
    this.addGlowingRod(corner, bEnd, 16498468, 0.065);
    const m = 0.72;
    const pts = [
      new THREE.Vector3(corner.x - m, corner.y, 0.05),
      new THREE.Vector3(corner.x - m, corner.y - m, 0.05),
      new THREE.Vector3(corner.x, corner.y - m, 0.05)
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lineMat = new THREE.LineBasicMaterial({ color: 16777215 });
    this.levelGroup.add(new THREE.Line(lineGeo, lineMat));
  }
  addGlowingRod(p1, p2, colorHex, radius) {
    const dist = p1.distanceTo(p2);
    if (dist < 1e-3) return;
    const geo = new THREE.CylinderGeometry(radius, radius, dist, 10);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.5
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3().subVectors(p2, p1).normalize()
    );
    this.levelGroup.add(mesh);
  }
  createElectricalArcs() {
    const colors = [16007054, 16622767, 15235577];
    for (let i = 0; i < 3; i++) {
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        pts.push(new THREE.Vector3().lerpVectors(this.arcStart, this.arcEnd, k / 12));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: colors[i] });
      const line = new THREE.Line(geo, mat);
      this.levelGroup.add(line);
      this.arcLines.push(line);
    }
  }
  updateDynamicVisuals(level, currentValue, selectedRouteIndex, status) {
    if (level.type === "converse-90") {
      if (this.squareCMat) {
        this.squareCMat.uniforms.uPulse.value = status === "taut" ? 0.8 : 0;
      }
      return;
    }
    if (this.routeAnchorPositions.length > 0) {
      const idx = Math.max(0, Math.min(selectedRouteIndex, this.routeAnchorPositions.length - 1));
      this.endAnchor.copy(this.routeAnchorPositions[idx]);
      if (this.routeHighlightRing) {
        this.routeHighlightRing.position.set(this.endAnchor.x, this.endAnchor.y - 1.35, 0);
        const route = level.routes?.[idx];
        this.routeHighlightRing.material.color.setHex(
          route?.hitsHazard ? 16007054 : 3718648
        );
      }
    }
    while (this.cableGroup.children.length > 0) this.cableGroup.remove(this.cableGroup.children[0]);
    while (this.squareAGroup.children.length > 0) this.squareAGroup.remove(this.squareAGroup.children[0]);
    while (this.squareBGroup.children.length > 0) this.squareBGroup.remove(this.squareBGroup.children[0]);
    while (this.squareCGroup.children.length > 0) this.squareCGroup.remove(this.squareCGroup.children[0]);
    const diff = currentValue - level.targetValue;
    const isExact = Math.abs(diff) <= level.tolerance;
    const isShort = diff < -level.tolerance;
    if (level.type === "3d-box-diagonal") {
      this.rebuildCargoSquares(level, currentValue, isExact, isShort);
    } else {
      this.rebuildRooftopSquares(level, currentValue, isExact, isShort);
    }
    this.rebuildCableMesh(diff, isExact, isShort, status);
  }
  rebuildRooftopSquares(level, currentValue, isExact, isShort) {
    const aLen = this.startAnchor.distanceTo(this.cornerPoint);
    const bLen = this.cornerPoint.distanceTo(this.endAnchor);
    const cLen = this.startAnchor.distanceTo(this.endAnchor);
    const sqScale = 0.58;
    const aSize = aLen * sqScale;
    const bSize = bLen * sqScale;
    const ratio = Math.max(0.45, Math.min(1.55, currentValue / Math.max(0.5, level.targetValue)));
    const cSize = cLen * sqScale * (level.type === "2d-hypotenuse" ? ratio : 1);
    const cColor = isExact ? 3462041 : isShort ? 16478597 : 16486972;
    const aColor = level.type === "2d-missing-leg-a" ? cColor : 3718648;
    const bColor = level.type === "2d-missing-leg-b" ? cColor : 16498468;
    this.squareAMat = createSquareProofMaterial(aColor, level.a);
    this.squareBMat = createSquareProofMaterial(bColor, level.b);
    this.squareCMat = createSquareProofMaterial(cColor, Math.round(currentValue));
    const sqA = new THREE.Mesh(
      new THREE.PlaneGeometry(
        aSize * (level.type === "2d-missing-leg-a" ? ratio : 1),
        aSize * (level.type === "2d-missing-leg-a" ? ratio : 1)
      ),
      this.squareAMat
    );
    sqA.position.set(
      (this.startAnchor.x + this.cornerPoint.x) * 0.5,
      this.startAnchor.y + aSize * 0.52,
      -0.15
    );
    this.squareAGroup.add(sqA);
    const sqB = new THREE.Mesh(
      new THREE.PlaneGeometry(
        bSize * (level.type === "2d-missing-leg-b" ? ratio : 1),
        bSize * (level.type === "2d-missing-leg-b" ? ratio : 1)
      ),
      this.squareBMat
    );
    sqB.position.set(
      this.cornerPoint.x + bSize * 0.54,
      (this.cornerPoint.y + this.endAnchor.y) * 0.5,
      -0.15
    );
    this.squareBGroup.add(sqB);
    const dir = new THREE.Vector3().subVectors(this.endAnchor, this.startAnchor).normalize();
    const out = new THREE.Vector3(-dir.y, dir.x, 0);
    if (out.y > 0) out.negate();
    const mid = new THREE.Vector3().addVectors(this.startAnchor, this.endAnchor).multiplyScalar(0.5);
    const sqC = new THREE.Mesh(new THREE.PlaneGeometry(cSize, cSize), this.squareCMat);
    sqC.position.copy(mid).addScaledVector(out, cSize * 0.52);
    sqC.position.z = -0.15;
    sqC.rotation.z = Math.atan2(dir.y, dir.x);
    this.squareCGroup.add(sqC);
  }
  rebuildCargoSquares(level, currentValue, isExact, isShort) {
    const dLen = this.startAnchor.distanceTo(this.cornerPoint);
    const hLen = this.cornerPoint.distanceTo(this.endAnchor);
    const DLen = this.startAnchor.distanceTo(this.endAnchor);
    const ratio = Math.max(0.5, Math.min(1.45, currentValue / Math.max(0.5, level.targetValue)));
    const cColor = isExact ? 3462041 : isShort ? 16478597 : 16486972;
    this.squareAMat = createSquareProofMaterial(2282478, Math.round(level.a));
    this.squareBMat = createSquareProofMaterial(16498468, level.b);
    this.squareCMat = createSquareProofMaterial(cColor, Math.round(currentValue));
    const sqD = new THREE.Mesh(new THREE.PlaneGeometry(dLen * 0.45, dLen * 0.45), this.squareAMat);
    sqD.rotation.x = -Math.PI / 2;
    sqD.position.set(0, 0.2, 0);
    this.squareAGroup.add(sqD);
    const sqH = new THREE.Mesh(new THREE.PlaneGeometry(hLen * 0.45, hLen * 0.45), this.squareBMat);
    sqH.position.set(this.cornerPoint.x + hLen * 0.28, hLen * 0.5, this.cornerPoint.z);
    this.squareBGroup.add(sqH);
    const sqC = new THREE.Mesh(
      new THREE.PlaneGeometry(DLen * 0.36 * ratio, DLen * 0.36 * ratio),
      this.squareCMat
    );
    const mid = new THREE.Vector3().addVectors(this.startAnchor, this.endAnchor).multiplyScalar(0.5);
    sqC.position.set(mid.x - 2.6, mid.y + 0.5, mid.z + 0.4);
    sqC.rotation.y = 0.32;
    this.squareCGroup.add(sqC);
  }
  rebuildCableMesh(diff, isExact, isShort, status) {
    if (status === "snapped") {
      const pMidL = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, 0.38);
      pMidL.y -= 1.2;
      const pMidR = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, 0.66);
      pMidR.y -= 1;
      this.addCableCurve([this.startAnchor, pMidL], 16478597, 0.085);
      this.addCableCurve([this.endAnchor, pMidR], 16478597, 0.085);
      return;
    }
    const color = status === "taut" ? 3462041 : status === "zapped" ? 16007054 : isShort ? 16478597 : isExact ? 8246268 : 16486972;
    const sagAmount = status === "taut" ? 0 : diff > 0 ? Math.min(4.8, diff * 0.62 + (status === "slack" ? 1.1 : 0)) : 0;
    const pts = [];
    const segs = 20;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, t);
      if (sagAmount > 0.01) {
        p.y -= Math.sin(t * Math.PI) * sagAmount;
      } else if (isShort && status === "idle") {
        p.y += Math.sin(t * Math.PI * 5) * 0.03;
      }
      pts.push(p);
    }
    this.addCableCurve(pts, color, status === "taut" ? 0.11 : 0.085);
  }
  addCableCurve(points, colorHex, radius) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
    const mat = new THREE.MeshStandardMaterial({
      color: 14870768,
      emissive: colorHex,
      emissiveIntensity: 0.95,
      metalness: 0.85,
      roughness: 0.22
    });
    const mesh = new THREE.Mesh(geo, mat);
    this.cableGroup.add(mesh);
  }
  triggerEnergySparkZip() {
    this.sparkActive = true;
    this.sparkProgress = 0;
    this.sparkOrb.visible = true;
    this.sparkOrb.position.copy(this.startAnchor);
    this.sparkLight.position.copy(this.startAnchor);
    this.sparkLight.color.setHex(3462041);
    this.sparkLight.intensity = 16;
    if (this.squareAMat) this.squareAMat.uniforms.uPulse.value = 0.7;
    if (this.squareBMat) this.squareBMat.uniforms.uPulse.value = 0.7;
    if (this.squareCMat) this.squareCMat.uniforms.uPulse.value = 1;
  }
  triggerSnapSparks(electric = false) {
    this.snapActive = true;
    this.snapTimer = 0.8;
    const origin = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, 0.5);
    this.spawnBurst(origin, 26, electric ? this.particleMatElectric : this.particleMatHot);
  }
  spawnBurst(origin, count, mat) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(origin);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          Math.random() * 6 + 1.5,
          (Math.random() - 0.5) * 7
        ),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45
      });
    }
  }
  getPlayerPosition() {
    if (!this.riggerInstance) return { x: 0, y: 0, z: 0 };
    return {
      x: Number(this.riggerInstance.position.x.toFixed(2)),
      y: Number(this.riggerInstance.position.y.toFixed(2)),
      z: Number(this.riggerInstance.position.z.toFixed(2))
    };
  }
  update(dt) {
    this.elapsed += dt;
    if (this.riggerInstance) {
      this.riggerInstance.position.y = this.riggerBaseY + Math.sin(this.elapsed * 2.4) * 0.025;
    }
    if (this.hasActiveHazard && this.arcLines.length > 0) {
      for (let i = 0; i < this.arcLines.length; i++) {
        const line = this.arcLines[i];
        const pos = line.geometry.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          const t = k / (pos.count - 1);
          const p = new THREE.Vector3().lerpVectors(this.arcStart, this.arcEnd, t);
          if (k > 0 && k < pos.count - 1) {
            const jitter = Math.sin(this.elapsed * 32 + k * 2.7 + i * 1.9) * 0.34;
            const jitterY = Math.cos(this.elapsed * 28 + k * 3.1 + i) * 0.28;
            p.x += jitter;
            p.y += jitterY;
          }
          pos.setXYZ(k, p.x, p.y, p.z);
        }
        pos.needsUpdate = true;
      }
    }
    if (this.sparkActive) {
      this.sparkProgress += dt * 1.35;
      if (this.sparkProgress >= 1) {
        this.sparkProgress = 1;
        this.sparkActive = false;
        this.sparkOrb.visible = false;
        this.sparkLight.intensity = 0;
        this.spawnBurst(this.endAnchor, 18, this.particleMatCyan);
      } else {
        const pos = new THREE.Vector3().lerpVectors(
          this.startAnchor,
          this.endAnchor,
          this.sparkProgress
        );
        this.sparkOrb.position.copy(pos);
        this.sparkLight.position.copy(pos);
        const s = 1 + Math.sin(this.elapsed * 40) * 0.25;
        this.sparkOrb.scale.setScalar(s);
        if (Math.random() < 0.65) {
          this.spawnBurst(pos, 1, this.particleMatCyan);
        }
      }
    }
    if (this.snapActive) {
      this.snapTimer -= dt;
      if (this.snapTimer <= 0) this.snapActive = false;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const scale = Math.max(0.01, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
    }
    this.completedSquaresGroup.children.forEach((child, idx) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.ShaderMaterial) {
        child.material.uniforms.uPulse.value = 0.15 + 0.15 * Math.sin(this.elapsed * 2 + idx);
      }
    });
  }
};

// src/hud.ts
var HudController = class {
  titleOverlay = document.getElementById("title-overlay");
  hudRoot = document.getElementById("hud-root");
  btnStart = document.getElementById("btn-start");
  hudDistrict = document.getElementById("hud-district");
  hudSpan = document.getElementById("hud-span");
  hudScore = document.getElementById("hud-score");
  hudLives = document.getElementById("hud-lives");
  btnHint = document.getElementById("btn-hint");
  btnCam = document.getElementById("btn-cam");
  btnMute = document.getElementById("btn-mute");
  proofModeLabel = document.getElementById("proof-mode-label");
  proofFormulaTag = document.getElementById("proof-formula-tag");
  proofPrompt = document.getElementById("proof-prompt");
  proofEq = document.getElementById("proof-eq");
  barLeftLbl = document.getElementById("bar-left-lbl");
  barRightLbl = document.getElementById("bar-right-lbl");
  barA = document.getElementById("bar-a");
  barB = document.getElementById("bar-b");
  barC = document.getElementById("bar-c");
  feedbackBanner = document.getElementById("feedback-banner");
  routeRow = document.getElementById("route-row");
  routeButtons = document.getElementById("route-buttons");
  tuneRow = document.getElementById("tune-row");
  converseRow = document.getElementById("converse-row");
  sliderTargetLabel = document.getElementById("slider-target-label");
  valReadout = document.getElementById("val-readout");
  lengthSlider = document.getElementById("length-slider");
  lengthInput = document.getElementById("length-input");
  btnCut = document.getElementById("btn-cut");
  modalOverlay = document.getElementById("modal-overlay");
  modalTitle = document.getElementById("modal-title");
  modalBody = document.getElementById("modal-body");
  modalActions = document.getElementById("modal-actions");
  activeLevel = null;
  callbacks;
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.bindEvents();
  }
  bindEvents() {
    this.btnStart.addEventListener("click", () => this.callbacks.onStart());
    this.btnCam.addEventListener("click", () => this.callbacks.onResetCamera());
    this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
    this.btnHint.addEventListener("click", () => {
      if (!this.activeLevel) return;
      this.showModal("Blueprint Math Hint", this.activeLevel.hint, [
        { label: "Got It", primary: true, onClick: () => this.hideModal() }
      ]);
    });
    this.lengthSlider.addEventListener("input", () => {
      const val = Number(this.lengthSlider.value);
      this.lengthInput.value = val.toFixed(1);
      this.callbacks.onValueChange(val);
    });
    this.lengthInput.addEventListener("change", () => {
      if (!this.activeLevel) return;
      let val = Number(this.lengthInput.value);
      if (Number.isNaN(val)) val = this.activeLevel.initialGuess;
      val = Math.max(this.activeLevel.minVal, Math.min(this.activeLevel.maxVal, val));
      val = Math.round(val * 10) / 10;
      this.lengthSlider.value = String(val);
      this.lengthInput.value = val.toFixed(1);
      this.callbacks.onValueChange(val);
    });
    const stepAdjust = (delta) => {
      if (!this.activeLevel) return;
      const cur = Number(this.lengthSlider.value);
      const next = Math.max(
        this.activeLevel.minVal,
        Math.min(this.activeLevel.maxVal, Math.round((cur + delta) * 10) / 10)
      );
      this.lengthSlider.value = String(next);
      this.lengthInput.value = next.toFixed(1);
      this.callbacks.onValueChange(next);
    };
    document.getElementById("btn-dec-1")?.addEventListener("click", () => stepAdjust(-1));
    document.getElementById("btn-dec-01")?.addEventListener("click", () => stepAdjust(-0.1));
    document.getElementById("btn-inc-01")?.addEventListener("click", () => stepAdjust(0.1));
    document.getElementById("btn-inc-1")?.addEventListener("click", () => stepAdjust(1));
    this.btnCut.addEventListener("click", () => this.callbacks.onCutAndTest());
    document.getElementById("btn-converse-yes")?.addEventListener(
      "click",
      () => this.callbacks.onConverseAnswer(true)
    );
    document.getElementById("btn-converse-no")?.addEventListener(
      "click",
      () => this.callbacks.onConverseAnswer(false)
    );
  }
  setReady() {
    this.btnStart.disabled = false;
    this.btnStart.dataset.gate = "ready";
    this.btnStart.textContent = "START RIGGING";
  }
  setScreen(mode) {
    if (mode === "title") {
      this.titleOverlay.classList.remove("hidden");
      this.hudRoot.classList.add("hidden");
    } else {
      this.titleOverlay.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
    }
  }
  setMuted(muted) {
    this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
  }
  setStats(score, lives, maxLives) {
    this.hudScore.textContent = String(score);
    this.hudLives.innerHTML = "";
    for (let i = 0; i < maxLives; i++) {
      const pip = document.createElement("span");
      pip.className = `life-pip${i >= lives ? " lost" : ""}`;
      this.hudLives.appendChild(pip);
    }
  }
  loadLevel(level, levelIdx, totalLevels, selectedRoute) {
    this.activeLevel = level;
    this.hudDistrict.textContent = level.districtName;
    this.hudSpan.textContent = `Span ${levelIdx + 1} / ${totalLevels}`;
    this.proofPrompt.textContent = level.prompt;
    this.clearFeedback();
    if (level.type === "2d-hypotenuse") {
      this.proofModeLabel.textContent = "2D HYPOTENUSE";
      this.proofFormulaTag.textContent = "a\xB2 + b\xB2 = c\xB2";
      this.sliderTargetLabel.textContent = "Cut Cable Length (c)";
      this.btnCut.textContent = "CUT & TEST CABLE";
    } else if (level.type === "2d-missing-leg-b") {
      this.proofModeLabel.textContent = "2D MISSING DROP (b)";
      this.proofFormulaTag.textContent = "b\xB2 = c\xB2 \u2212 a\xB2";
      this.sliderTargetLabel.textContent = "Vertical Drop (b)";
      this.btnCut.textContent = "SET & TEST DROP";
    } else if (level.type === "2d-missing-leg-a") {
      this.proofModeLabel.textContent = "2D MISSING RUN (a)";
      this.proofFormulaTag.textContent = "a\xB2 = c\xB2 \u2212 b\xB2";
      this.sliderTargetLabel.textContent = "Horizontal Run (a)";
      this.btnCut.textContent = "SET & TEST RUN";
    } else if (level.type === "3d-box-diagonal") {
      this.proofModeLabel.textContent = "3D CARGO DIAGONAL";
      this.proofFormulaTag.textContent = "D\xB2 = l\xB2 + w\xB2 + h\xB2";
      this.sliderTargetLabel.textContent = "3D Brace Length (D)";
      this.btnCut.textContent = "CUT & TEST BRACE";
    } else {
      this.proofModeLabel.textContent = "PYTHAGOREAN CONVERSE";
      this.proofFormulaTag.textContent = "a\xB2 + b\xB2 ?= c\xB2";
    }
    if (level.routes && level.routes.length > 0) {
      this.routeRow.classList.remove("hidden");
      this.renderRouteButtons(level, selectedRoute);
    } else {
      this.routeRow.classList.add("hidden");
      this.routeButtons.innerHTML = "";
    }
    if (level.type === "converse-90") {
      this.tuneRow.classList.add("hidden");
      this.converseRow.classList.remove("hidden");
    } else {
      this.tuneRow.classList.remove("hidden");
      this.converseRow.classList.add("hidden");
      this.lengthSlider.min = String(level.minVal);
      this.lengthSlider.max = String(level.maxVal);
      this.lengthSlider.step = String(level.step);
      this.lengthSlider.value = String(level.initialGuess);
      this.lengthInput.min = String(level.minVal);
      this.lengthInput.max = String(level.maxVal);
      this.lengthInput.value = level.initialGuess.toFixed(1);
    }
    this.updateProofDisplay(level, level.initialGuess);
  }
  renderRouteButtons(level, selectedIdx) {
    if (!level.routes) return;
    this.routeButtons.innerHTML = "";
    level.routes.forEach((route, idx) => {
      const btn = document.createElement("button");
      btn.className = `btn-route${idx === selectedIdx ? " active" : ""}${route.hitsHazard ? " danger-hint" : ""}`;
      btn.textContent = route.label;
      btn.addEventListener("click", () => this.callbacks.onRouteSelect(idx));
      this.routeButtons.appendChild(btn);
    });
  }
  setControlValue(val) {
    this.lengthSlider.value = String(val);
    this.lengthInput.value = val.toFixed(1);
    if (this.activeLevel) {
      this.updateProofDisplay(this.activeLevel, val);
    }
  }
  updateProofDisplay(level, currentValue) {
    this.valReadout.textContent = `${currentValue.toFixed(1)} m`;
    const fmt = (n) => Number.isInteger(n) ? String(n) : n.toFixed(1);
    let leftA2 = level.a * level.a;
    let leftB2 = level.b * level.b;
    let rightC2 = currentValue * currentValue;
    if (level.type === "2d-hypotenuse") {
      this.barLeftLbl.textContent = "a\xB2+b\xB2";
      this.barRightLbl.textContent = "c\xB2";
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">a = ${fmt(level.a)} m (a\xB2 = ${fmt(leftA2)})</span><span style="color:var(--amber)">b = ${fmt(level.b)} m (b\xB2 = ${fmt(leftB2)})</span></div>
        <div class="eq-line"><span>a\xB2 + b\xB2 = <b>${fmt(leftA2 + leftB2)}</b></span><span style="color:var(--emerald)">Your c\xB2 = <b>${fmt(rightC2)}</b></span></div>
      `;
    } else if (level.type === "2d-missing-leg-b") {
      leftA2 = level.a * level.a;
      leftB2 = currentValue * currentValue;
      rightC2 = level.c * level.c;
      this.barLeftLbl.textContent = "a\xB2+b\xB2";
      this.barRightLbl.textContent = "c\xB2";
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">a = ${fmt(level.a)} m (a\xB2 = ${fmt(leftA2)})</span><span style="color:var(--emerald)">c = ${fmt(level.c)} m (c\xB2 = ${fmt(rightC2)})</span></div>
        <div class="eq-line"><span>a\xB2 + your b\xB2 = <b>${fmt(leftA2 + leftB2)}</b></span><span style="color:var(--amber)">Need b\xB2 = ${fmt(rightC2 - leftA2)}</span></div>
      `;
    } else if (level.type === "2d-missing-leg-a") {
      leftA2 = currentValue * currentValue;
      leftB2 = level.b * level.b;
      rightC2 = level.c * level.c;
      this.barLeftLbl.textContent = "a\xB2+b\xB2";
      this.barRightLbl.textContent = "c\xB2";
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--amber)">b = ${fmt(level.b)} m (b\xB2 = ${fmt(leftB2)})</span><span style="color:var(--emerald)">c = ${fmt(level.c)} m (c\xB2 = ${fmt(rightC2)})</span></div>
        <div class="eq-line"><span>your a\xB2 + b\xB2 = <b>${fmt(leftA2 + leftB2)}</b></span><span style="color:var(--cyan)">Need a\xB2 = ${fmt(rightC2 - leftB2)}</span></div>
      `;
    } else if (level.type === "3d-box-diagonal") {
      const l = level.boxL ?? 3;
      const w = level.boxW ?? 4;
      const h = level.boxH ?? 12;
      leftA2 = l * l + w * w;
      leftB2 = h * h;
      rightC2 = currentValue * currentValue;
      this.barLeftLbl.textContent = "d\xB2+h\xB2";
      this.barRightLbl.textContent = "D\xB2";
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">l=${l}, w=${w} (d\xB2=${l * l + w * w})</span><span style="color:var(--amber)">h=${h} (h\xB2=${h * h})</span></div>
        <div class="eq-line"><span>l\xB2+w\xB2+h\xB2 = <b>${leftA2 + leftB2}</b></span><span style="color:var(--emerald)">Your D\xB2 = <b>${fmt(rightC2)}</b></span></div>
      `;
    } else {
      leftA2 = level.a * level.a;
      leftB2 = level.b * level.b;
      rightC2 = level.c * level.c;
      this.barLeftLbl.textContent = "a\xB2+b\xB2";
      this.barRightLbl.textContent = "c\xB2";
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">a=${level.a} (a\xB2=${leftA2})</span><span style="color:var(--amber)">b=${level.b} (b\xB2=${leftB2})</span></div>
        <div class="eq-line"><span>a\xB2 + b\xB2 = <b>${leftA2 + leftB2}</b></span><span style="color:var(--emerald)">Brace c=${level.c} (c\xB2=<b>${rightC2}</b>)</span></div>
      `;
    }
    const maxArea = Math.max(leftA2 + leftB2, rightC2, 1) * 1.08;
    this.barA.style.width = `${Math.min(100, leftA2 / maxArea * 100)}%`;
    this.barB.style.width = `${Math.min(100, leftB2 / maxArea * 100)}%`;
    this.barC.style.width = `${Math.min(100, rightC2 / maxArea * 100)}%`;
    this.barC.classList.remove("short", "long");
    const diff = currentValue - level.targetValue;
    if (level.type !== "converse-90") {
      if (diff < -level.tolerance) this.barC.classList.add("short");
      else if (diff > level.tolerance) this.barC.classList.add("long");
    }
  }
  showFeedback(text, tone) {
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.className = tone;
  }
  clearFeedback() {
    this.feedbackBanner.className = "hidden";
    this.feedbackBanner.textContent = "";
  }
  showModal(title, body, actions) {
    this.modalTitle.textContent = title;
    this.modalBody.textContent = body;
    this.modalActions.innerHTML = "";
    for (const act of actions) {
      const btn = document.createElement("button");
      btn.className = act.primary ? "btn-primary" : "btn-icon";
      btn.textContent = act.label;
      btn.addEventListener("click", act.onClick);
      this.modalActions.appendChild(btn);
    }
    this.modalOverlay.classList.remove("hidden");
  }
  hideModal() {
    this.modalOverlay.classList.add("hidden");
  }
};

// src/shaderWarmup.ts
import * as THREE2 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  composer,
  deferredObjects = [],
  textures = []
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE2.Light) liveVisibleLights.add(obj);
  });
  const stagingGroup = new THREE2.Group();
  stagingGroup.name = "_ShaderWarmupStaging";
  for (const obj of deferredObjects) {
    if (!obj.parent) stagingGroup.add(obj);
  }
  if (stagingGroup.children.length > 0) scene.add(stagingGroup);
  const prevTarget = renderer.getRenderTarget();
  const usesOffscreenPass = composer !== void 0 && composer.passes.filter((pass) => pass.enabled).length > 1;
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE2.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE2.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    for (const tex of textures) renderer.initTexture(tex);
    if (usesOffscreenPass && composer) {
      renderer.setRenderTarget(composer.readBuffer);
    }
    await renderer.compileAsync(scene, camera);
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    if (composer) composer.render();
    else renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
    if (stagingGroup.parent) {
      for (const child of [...stagingGroup.children]) stagingGroup.remove(child);
      scene.remove(stagingGroup);
    }
  }
}

// src/main.ts
var MAX_LIVES = 3;
var SkylineZiplineGame = class {
  canvas;
  renderer;
  scene;
  camera;
  controls;
  composer;
  bloomPass;
  world;
  hud;
  audio = createAudio({ bgmVolume: 0.38, sfxVolume: 0.72 });
  timer = new THREE3.Timer();
  paused = false;
  ready = false;
  // Game state
  screen = "title";
  score = 0;
  lives = MAX_LIVES;
  levelIndex = 0;
  completedLevels = /* @__PURE__ */ new Set();
  currentValue = 10;
  selectedRouteIndex = 0;
  cableStatus = "idle";
  // Camera framing & shake
  defaultFraming = {
    position: new THREE3.Vector3(-4, 7, 17),
    target: new THREE3.Vector3(0, 1.5, 0)
  };
  camLerpActive = false;
  shakeTime = 0;
  shakeIntensity = 0;
  titleOrbitAngle = 0;
  advanceTimer = null;
  bestScore = 0;
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new THREE3.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.camera = new THREE3.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 320);
    this.camera.position.copy(this.defaultFraming.position);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 36;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = 0.2;
    this.controls.target.copy(this.defaultFraming.target);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE3.Vector2(Math.floor(window.innerWidth * 0.5), Math.floor(window.innerHeight * 0.5)),
      0.28,
      0.42,
      0.88
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.hud = new HudController({
      onStart: () => this.startGame(),
      onValueChange: (val) => this.setAnswer(val),
      onRouteSelect: (idx) => this.selectRoute(idx),
      onCutAndTest: () => this.submitTest(),
      onConverseAnswer: (isRight) => this.submitConverse(isRight),
      onResetCamera: () => this.resetCamera(),
      onToggleMute: () => this.toggleMute()
    });
    this.handleResize();
    window.addEventListener("resize", () => this.handleResize());
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    window.addEventListener("keydown", (e) => this.handleKeyDown(e));
    this.exposeWindowHandle();
    this.boot();
  }
  async boot() {
    try {
      const [assets, saved] = await Promise.all([
        loadWorldAssets(),
        loadState("skyline_zipline_progress", { bestScore: 0, unlockedLevel: 0 }),
        this.audio.load({
          bgm: "assets/audio/skyline_bgm.mp3",
          cable_cut: "assets/audio/cable_cut.wav",
          anchor_snap: "assets/audio/anchor_snap.wav",
          slack_fail: "assets/audio/slack_fail.wav",
          taut_lock: "assets/audio/taut_lock.wav",
          spark_zip: "assets/audio/spark_zip.wav",
          arc_zap: "assets/audio/arc_zap.wav",
          ui_click: "assets/audio/ui_click.wav",
          district_clear: "assets/audio/district_clear.wav"
        })
      ]);
      this.bestScore = saved.bestScore || 0;
      this.world = new SkylineWorld(this.scene, this.renderer, assets);
      this.loadLevelInternal(0);
      await warmupShaders({
        renderer: this.renderer,
        scene: this.scene,
        camera: this.camera,
        composer: this.composer,
        textures: [assets.rooftopTex, assets.facadeTex]
      });
      this.ready = true;
      this.hud.setReady();
      this.hud.setMuted(this.audio.isMuted());
      this.loop(0);
    } catch (err) {
      console.error("Boot error:", err);
    }
  }
  handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(Math.floor(w * 0.5), Math.floor(h * 0.5));
  }
  handleKeyDown(e) {
    if (this.screen !== "playing" || this.paused) return;
    if (document.activeElement?.tagName === "INPUT") {
      if (e.key === "Enter") this.submitTest();
      return;
    }
    const level = LEVELS[this.levelIndex];
    if (!level) return;
    if (level.type !== "converse-90") {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        this.setAnswer(this.currentValue - (e.shiftKey ? 1 : 0.1));
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        this.setAnswer(this.currentValue + (e.shiftKey ? 1 : 0.1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.submitTest();
      }
    }
    if (level.routes && level.routes.length > 0) {
      if (e.key === "1") this.selectRoute(0);
      if (e.key === "2" && level.routes.length > 1) this.selectRoute(1);
    }
  }
  startGame() {
    if (!this.ready) return;
    this.audio.unlock();
    this.audio.playSfx("ui_click");
    this.audio.playBgm("bgm", { loop: true, fadeMs: 600 });
    this.screen = "playing";
    this.score = 0;
    this.lives = MAX_LIVES;
    this.completedLevels.clear();
    this.hud.hideModal();
    this.hud.setScreen("playing");
    this.hud.setStats(this.score, this.lives, MAX_LIVES);
    this.loadLevelInternal(0);
    this.updateWindowState();
  }
  selectLevel(index) {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.loadLevelInternal(clamped);
    this.updateWindowState();
  }
  loadLevelInternal(index) {
    if (this.advanceTimer !== null) {
      window.clearTimeout(this.advanceTimer);
      this.advanceTimer = null;
    }
    this.levelIndex = index;
    const level = LEVELS[index];
    this.currentValue = level.initialGuess;
    this.selectedRouteIndex = 0;
    this.cableStatus = "idle";
    this.defaultFraming = this.world.loadLevel(level, this.selectedRouteIndex);
    this.resetCamera();
    this.hud.loadLevel(level, index, LEVELS.length, this.selectedRouteIndex);
  }
  resetCamera() {
    this.camLerpActive = true;
    this.controls.target.copy(this.defaultFraming.target);
    this.camera.position.copy(this.defaultFraming.position);
    this.controls.update();
  }
  toggleMute() {
    this.audio.unlock();
    this.audio.toggleMute();
    this.hud.setMuted(this.audio.isMuted());
  }
  setAnswer(val) {
    const level = LEVELS[this.levelIndex];
    if (!level || level.type === "converse-90") return;
    const clamped = Math.max(level.minVal, Math.min(level.maxVal, Math.round(val * 10) / 10));
    this.currentValue = clamped;
    this.cableStatus = "idle";
    this.hud.setControlValue(clamped);
    this.world.updateDynamicVisuals(level, clamped, this.selectedRouteIndex, "idle");
    this.updateWindowState();
  }
  selectRoute(idx) {
    const level = LEVELS[this.levelIndex];
    if (!level || !level.routes) return;
    this.selectedRouteIndex = Math.max(0, Math.min(level.routes.length - 1, idx));
    this.audio.playSfx("ui_click");
    this.hud.renderRouteButtons(level, this.selectedRouteIndex);
    this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, "idle");
    this.updateWindowState();
  }
  submitTest() {
    if (this.screen !== "playing" || this.cableStatus === "taut") return;
    const level = LEVELS[this.levelIndex];
    if (!level || level.type === "converse-90") return;
    this.audio.unlock();
    this.audio.playSfx("cable_cut");
    if (level.hasHazard && level.routes) {
      const activeRoute = level.routes[this.selectedRouteIndex];
      if (activeRoute && activeRoute.hitsHazard) {
        this.cableStatus = "zapped";
        this.audio.playSfx("arc_zap");
        this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, "zapped");
        this.world.triggerSnapSparks(true);
        this.triggerShake(0.35, 0.35);
        this.loseLife("\u26A1 LIVE ELECTRICAL ARC! Switch to a clear anchor route around the power lines.");
        return;
      }
    }
    const diff = this.currentValue - level.targetValue;
    if (Math.abs(diff) <= level.tolerance) {
      this.handleSpanSuccess(level);
    } else if (diff < 0) {
      this.cableStatus = "snapped";
      this.audio.playSfx("anchor_snap");
      this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, "snapped");
      this.world.triggerSnapSparks(false);
      this.triggerShake(0.4, 0.42);
      this.loseLife(
        `TOO SHORT (${this.currentValue.toFixed(1)} m)! Over-tension snapped the anchor. Compare the glowing squares.`
      );
    } else {
      this.cableStatus = "slack";
      this.audio.playSfx("slack_fail");
      this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, "slack");
      this.loseLife(
        `TOO LONG (${this.currentValue.toFixed(1)} m)! Dangerous slack detected on the steel cable.`
      );
    }
  }
  submitConverse(answeredRightAngle) {
    if (this.screen !== "playing" || this.cableStatus === "taut") return;
    const level = LEVELS[this.levelIndex];
    if (!level || level.type !== "converse-90") return;
    this.audio.unlock();
    if (answeredRightAngle === Boolean(level.isRightAngle)) {
      this.handleSpanSuccess(level);
    } else {
      this.cableStatus = "snapped";
      this.audio.playSfx("anchor_snap");
      this.triggerShake(0.3, 0.25);
      const sum = level.a * level.a + level.b * level.b;
      const c2 = level.c * level.c;
      this.loseLife(
        `Check a\xB2 + b\xB2 (${sum}) vs c\xB2 (${c2}). ${sum === c2 ? "Equal means TRUE 90\xB0!" : "Not equal means OFF-SQUARE!"}`
      );
    }
  }
  handleSpanSuccess(level) {
    this.cableStatus = "taut";
    this.audio.playSfx("taut_lock");
    this.audio.playSfx("spark_zip");
    this.world.updateDynamicVisuals(level, level.targetValue, this.selectedRouteIndex, "taut");
    this.world.triggerEnergySparkZip();
    this.world.addCompletedSkylineSquare(level.id);
    this.completedLevels.add(level.id);
    this.score += 100 + this.lives * 25;
    this.hud.setStats(this.score, this.lives, MAX_LIVES);
    this.hud.showFeedback(
      `\u2713 TAUT LOCK-IN! Exact match (${level.targetValue.toFixed(1)} m) \u2014 Energy spark verified!`,
      "ok"
    );
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      void saveState("skyline_zipline_progress", {
        bestScore: this.bestScore,
        unlockedLevel: Math.min(LEVELS.length - 1, this.levelIndex + 1)
      });
    }
    this.updateWindowState();
    const nextIdx = this.levelIndex + 1;
    const districtCompleted = nextIdx >= LEVELS.length || LEVELS[nextIdx].districtIndex !== level.districtIndex;
    this.advanceTimer = window.setTimeout(() => {
      if (nextIdx >= LEVELS.length) {
        this.screen = "victory";
        this.audio.playSfx("district_clear");
        this.updateWindowState();
        this.hud.showModal(
          "SKYLINE COMPLETE!",
          `All 4 districts illuminated with glowing Pythagorean proofs! Final Score: ${this.score} (Best: ${this.bestScore}).`,
          [{ label: "PLAY AGAIN", primary: true, onClick: () => this.startGame() }]
        );
      } else if (districtCompleted) {
        this.audio.playSfx("district_clear");
        this.hud.showModal(
          `${level.districtName} Cleared!`,
          `Glowing geometric squares now illuminate the skyline. Ready to unlock ${LEVELS[nextIdx].districtName}?`,
          [
            {
              label: "NEXT DISTRICT",
              primary: true,
              onClick: () => {
                this.hud.hideModal();
                this.lives = MAX_LIVES;
                this.hud.setStats(this.score, this.lives, MAX_LIVES);
                this.loadLevelInternal(nextIdx);
                this.updateWindowState();
              }
            }
          ]
        );
      } else {
        this.loadLevelInternal(nextIdx);
        this.updateWindowState();
      }
    }, 1250);
  }
  loseLife(message) {
    this.lives = Math.max(0, this.lives - 1);
    this.hud.setStats(this.score, this.lives, MAX_LIVES);
    this.hud.showFeedback(message, "err");
    this.updateWindowState();
    if (this.lives <= 0) {
      this.screen = "gameover";
      this.updateWindowState();
      this.hud.showModal(
        "ANCHORS EXHAUSTED",
        `All safety anchors snapped on ${LEVELS[this.levelIndex].title}. Review a\xB2 + b\xB2 = c\xB2 and retry this district!`,
        [
          {
            label: "RETRY SPAN",
            primary: true,
            onClick: () => {
              this.hud.hideModal();
              this.screen = "playing";
              this.lives = MAX_LIVES;
              this.hud.setStats(this.score, this.lives, MAX_LIVES);
              this.loadLevelInternal(this.levelIndex);
              this.updateWindowState();
            }
          },
          {
            label: "RESTART ALL",
            onClick: () => this.startGame()
          }
        ]
      );
    }
  }
  triggerShake(duration, intensity) {
    this.shakeTime = duration;
    this.shakeIntensity = intensity;
  }
  stepSimulation(dt) {
    if (!this.world) return;
    this.world.update(dt);
    if (this.screen === "title") {
      this.titleOrbitAngle += dt * 0.22;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * 18.5,
        8.2 + Math.sin(this.titleOrbitAngle * 1.5) * 1,
        Math.cos(this.titleOrbitAngle) * 18.5
      );
      this.camera.lookAt(0, 2, 0);
    } else {
      if (this.camLerpActive) {
        this.camLerpActive = false;
      }
      this.controls.update();
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const k = this.shakeIntensity * (this.shakeTime / 0.4);
        this.camera.position.x += (Math.random() - 0.5) * k;
        this.camera.position.y += (Math.random() - 0.5) * k;
      }
    }
  }
  loop = (time) => {
    requestAnimationFrame(this.loop);
    if (this.paused) return;
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    this.stepSimulation(dt);
    this.composer.render();
  };
  buildStateSnapshot() {
    const level = LEVELS[this.levelIndex] ?? LEVELS[0];
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      levelIndex: this.levelIndex,
      totalLevels: LEVELS.length,
      districtIndex: level.districtIndex,
      completedLevels: Array.from(this.completedLevels),
      currentValue: this.currentValue,
      selectedRouteIndex: this.selectedRouteIndex,
      cableStatus: this.cableStatus,
      player: this.world ? this.world.getPlayerPosition() : { x: 0, y: 0, z: 0 }
    };
  }
  updateWindowState() {
    if (window.game) {
      window.game.state = this.buildStateSnapshot();
    }
  }
  exposeWindowHandle() {
    window.game = {
      state: this.buildStateSnapshot(),
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
        this.updateWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(),
      selectLevel: (idx) => this.selectLevel(idx),
      setAnswer: (val) => this.setAnswer(val),
      selectRoute: (idx) => this.selectRoute(idx),
      submitTest: () => this.submitTest(),
      submitConverse: (isRight) => this.submitConverse(isRight)
    };
  }
};
new SkylineZiplineGame();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3dvcmxkQnVpbGRlci50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9zaGFkZXJXYXJtdXAudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IE9yYml0Q29udHJvbHMgfSBmcm9tICd0aHJlZS9hZGRvbnMvY29udHJvbHMvT3JiaXRDb250cm9scy5qcyc7XG5pbXBvcnQgeyBFZmZlY3RDb21wb3NlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9FZmZlY3RDb21wb3Nlci5qcyc7XG5pbXBvcnQgeyBSZW5kZXJQYXNzIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL1JlbmRlclBhc3MuanMnO1xuaW1wb3J0IHsgVW5yZWFsQmxvb21QYXNzIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL1VucmVhbEJsb29tUGFzcy5qcyc7XG5pbXBvcnQgeyBPdXRwdXRQYXNzIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL091dHB1dFBhc3MuanMnO1xuaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIFNjcmVlbk1vZGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFNreWxpbmVXb3JsZCwgbG9hZFdvcmxkQXNzZXRzLCB0eXBlIENhbWVyYUZyYW1pbmcgfSBmcm9tICcuL3dvcmxkQnVpbGRlcic7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi9odWQnO1xuaW1wb3J0IHsgd2FybXVwU2hhZGVycyB9IGZyb20gJy4vc2hhZGVyV2FybXVwJztcblxuY29uc3QgTUFYX0xJVkVTID0gMztcblxuaW50ZXJmYWNlIFNhdmVkUHJvZ3Jlc3Mge1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgdW5sb2NrZWRMZXZlbDogbnVtYmVyO1xufVxuXG5jbGFzcyBTa3lsaW5lWmlwbGluZUdhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHByaXZhdGUgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwcml2YXRlIGNhbWVyYTogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7XG4gIHByaXZhdGUgY29udHJvbHM6IE9yYml0Q29udHJvbHM7XG4gIHByaXZhdGUgY29tcG9zZXI6IEVmZmVjdENvbXBvc2VyO1xuICBwcml2YXRlIGJsb29tUGFzczogVW5yZWFsQmxvb21QYXNzO1xuXG4gIHByaXZhdGUgd29ybGQhOiBTa3lsaW5lV29ybGQ7XG4gIHByaXZhdGUgaHVkOiBIdWRDb250cm9sbGVyO1xuICBwcml2YXRlIGF1ZGlvID0gY3JlYXRlQXVkaW8oeyBiZ21Wb2x1bWU6IDAuMzgsIHNmeFZvbHVtZTogMC43MiB9KTtcblxuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmVhZHkgPSBmYWxzZTtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSBNQVhfTElWRVM7XG4gIHByaXZhdGUgbGV2ZWxJbmRleCA9IDA7XG4gIHByaXZhdGUgY29tcGxldGVkTGV2ZWxzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gIHByaXZhdGUgY3VycmVudFZhbHVlID0gMTA7XG4gIHByaXZhdGUgc2VsZWN0ZWRSb3V0ZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjYWJsZVN0YXR1czogR2FtZVN0YXRlU25hcHNob3RbJ2NhYmxlU3RhdHVzJ10gPSAnaWRsZSc7XG5cbiAgLy8gQ2FtZXJhIGZyYW1pbmcgJiBzaGFrZVxuICBwcml2YXRlIGRlZmF1bHRGcmFtaW5nOiBDYW1lcmFGcmFtaW5nID0ge1xuICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygtNCwgNywgMTcpLFxuICAgIHRhcmdldDogbmV3IFRIUkVFLlZlY3RvcjMoMCwgMS41LCAwKSxcbiAgfTtcbiAgcHJpdmF0ZSBjYW1MZXJwQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgc2hha2VUaW1lID0gMDtcbiAgcHJpdmF0ZSBzaGFrZUludGVuc2l0eSA9IDA7XG4gIHByaXZhdGUgdGl0bGVPcmJpdEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBhZHZhbmNlVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7XG4gICAgICBjYW52YXM6IHRoaXMuY2FudmFzLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDEuNSkpO1xuICAgIHRoaXMucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wNTtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC5lbmFibGVkID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBUSFJFRS5TY2VuZSgpO1xuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQ2LCB3aW5kb3cuaW5uZXJXaWR0aCAvIHdpbmRvdy5pbm5lckhlaWdodCwgMC4yLCAzMjApO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNvcHkodGhpcy5kZWZhdWx0RnJhbWluZy5wb3NpdGlvbik7XG5cbiAgICB0aGlzLmNvbnRyb2xzID0gbmV3IE9yYml0Q29udHJvbHModGhpcy5jYW1lcmEsIHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLmNvbnRyb2xzLmVuYWJsZURhbXBpbmcgPSB0cnVlO1xuICAgIHRoaXMuY29udHJvbHMuZGFtcGluZ0ZhY3RvciA9IDAuMDg7XG4gICAgdGhpcy5jb250cm9scy5taW5EaXN0YW5jZSA9IDc7XG4gICAgdGhpcy5jb250cm9scy5tYXhEaXN0YW5jZSA9IDM2O1xuICAgIHRoaXMuY29udHJvbHMubWF4UG9sYXJBbmdsZSA9IE1hdGguUEkgKiAwLjU2O1xuICAgIHRoaXMuY29udHJvbHMubWluUG9sYXJBbmdsZSA9IDAuMjtcbiAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5jb3B5KHRoaXMuZGVmYXVsdEZyYW1pbmcudGFyZ2V0KTtcblxuICAgIC8vIFBvc3QtcHJvY2Vzc2luZyB3aXRoIGRpc2NpcGxpbmVkIHNlbGVjdGl2ZSBibG9vbVxuICAgIHRoaXMuY29tcG9zZXIgPSBuZXcgRWZmZWN0Q29tcG9zZXIodGhpcy5yZW5kZXJlcik7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKG5ldyBSZW5kZXJQYXNzKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKSk7XG4gICAgdGhpcy5ibG9vbVBhc3MgPSBuZXcgVW5yZWFsQmxvb21QYXNzKFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjIoTWF0aC5mbG9vcih3aW5kb3cuaW5uZXJXaWR0aCAqIDAuNSksIE1hdGguZmxvb3Iod2luZG93LmlubmVySGVpZ2h0ICogMC41KSksXG4gICAgICAwLjI4LFxuICAgICAgMC40MixcbiAgICAgIDAuODhcbiAgICApO1xuICAgIHRoaXMuY29tcG9zZXIuYWRkUGFzcyh0aGlzLmJsb29tUGFzcyk7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKG5ldyBPdXRwdXRQYXNzKCkpO1xuXG4gICAgdGhpcy5odWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25WYWx1ZUNoYW5nZTogKHZhbCkgPT4gdGhpcy5zZXRBbnN3ZXIodmFsKSxcbiAgICAgIG9uUm91dGVTZWxlY3Q6IChpZHgpID0+IHRoaXMuc2VsZWN0Um91dGUoaWR4KSxcbiAgICAgIG9uQ3V0QW5kVGVzdDogKCkgPT4gdGhpcy5zdWJtaXRUZXN0KCksXG4gICAgICBvbkNvbnZlcnNlQW5zd2VyOiAoaXNSaWdodCkgPT4gdGhpcy5zdWJtaXRDb252ZXJzZShpc1JpZ2h0KSxcbiAgICAgIG9uUmVzZXRDYW1lcmE6ICgpID0+IHRoaXMucmVzZXRDYW1lcmEoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB0aGlzLmhhbmRsZUtleURvd24oZSkpO1xuXG4gICAgdGhpcy5leHBvc2VXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmJvb3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgW2Fzc2V0cywgc2F2ZWRdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgICBsb2FkV29ybGRBc3NldHMoKSxcbiAgICAgICAgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KCdza3lsaW5lX3ppcGxpbmVfcHJvZ3Jlc3MnLCB7IGJlc3RTY29yZTogMCwgdW5sb2NrZWRMZXZlbDogMCB9KSxcbiAgICAgICAgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vc2t5bGluZV9iZ20ubXAzJyxcbiAgICAgICAgICBjYWJsZV9jdXQ6ICdhc3NldHMvYXVkaW8vY2FibGVfY3V0LndhdicsXG4gICAgICAgICAgYW5jaG9yX3NuYXA6ICdhc3NldHMvYXVkaW8vYW5jaG9yX3NuYXAud2F2JyxcbiAgICAgICAgICBzbGFja19mYWlsOiAnYXNzZXRzL2F1ZGlvL3NsYWNrX2ZhaWwud2F2JyxcbiAgICAgICAgICB0YXV0X2xvY2s6ICdhc3NldHMvYXVkaW8vdGF1dF9sb2NrLndhdicsXG4gICAgICAgICAgc3BhcmtfemlwOiAnYXNzZXRzL2F1ZGlvL3NwYXJrX3ppcC53YXYnLFxuICAgICAgICAgIGFyY196YXA6ICdhc3NldHMvYXVkaW8vYXJjX3phcC53YXYnLFxuICAgICAgICAgIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgICAgICAgZGlzdHJpY3RfY2xlYXI6ICdhc3NldHMvYXVkaW8vZGlzdHJpY3RfY2xlYXIud2F2JyxcbiAgICAgICAgfSksXG4gICAgICBdKTtcblxuICAgICAgdGhpcy5iZXN0U2NvcmUgPSBzYXZlZC5iZXN0U2NvcmUgfHwgMDtcbiAgICAgIHRoaXMud29ybGQgPSBuZXcgU2t5bGluZVdvcmxkKHRoaXMuc2NlbmUsIHRoaXMucmVuZGVyZXIsIGFzc2V0cyk7XG4gICAgICB0aGlzLmxvYWRMZXZlbEludGVybmFsKDApO1xuXG4gICAgICBhd2FpdCB3YXJtdXBTaGFkZXJzKHtcbiAgICAgICAgcmVuZGVyZXI6IHRoaXMucmVuZGVyZXIsXG4gICAgICAgIHNjZW5lOiB0aGlzLnNjZW5lLFxuICAgICAgICBjYW1lcmE6IHRoaXMuY2FtZXJhLFxuICAgICAgICBjb21wb3NlcjogdGhpcy5jb21wb3NlcixcbiAgICAgICAgdGV4dHVyZXM6IFthc3NldHMucm9vZnRvcFRleCwgYXNzZXRzLmZhY2FkZVRleF0sXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5yZWFkeSA9IHRydWU7XG4gICAgICB0aGlzLmh1ZC5zZXRSZWFkeSgpO1xuICAgICAgdGhpcy5odWQuc2V0TXV0ZWQodGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgICAgdGhpcy5sb29wKDApO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgY29uc29sZS5lcnJvcignQm9vdCBlcnJvcjonLCBlcnIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuY2FtZXJhLmFzcGVjdCA9IHcgLyBNYXRoLm1heCgxLCBoKTtcbiAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHcsIGgsIGZhbHNlKTtcbiAgICB0aGlzLmNvbXBvc2VyLnNldFNpemUodywgaCk7XG4gICAgdGhpcy5ibG9vbVBhc3MucmVzb2x1dGlvbi5zZXQoTWF0aC5mbG9vcih3ICogMC41KSwgTWF0aC5mbG9vcihoICogMC41KSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUtleURvd24oZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LnRhZ05hbWUgPT09ICdJTlBVVCcpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJykgdGhpcy5zdWJtaXRUZXN0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGxldmVsID0gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF07XG4gICAgaWYgKCFsZXZlbCkgcmV0dXJuO1xuXG4gICAgaWYgKGxldmVsLnR5cGUgIT09ICdjb252ZXJzZS05MCcpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnKSB7XG4gICAgICAgIHRoaXMuc2V0QW5zd2VyKHRoaXMuY3VycmVudFZhbHVlIC0gKGUuc2hpZnRLZXkgPyAxIDogMC4xKSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIHRoaXMuc2V0QW5zd2VyKHRoaXMuY3VycmVudFZhbHVlICsgKGUuc2hpZnRLZXkgPyAxIDogMC4xKSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN1Ym1pdFRlc3QoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGxldmVsLnJvdXRlcyAmJiBsZXZlbC5yb3V0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMuc2VsZWN0Um91dGUoMCk7XG4gICAgICBpZiAoZS5rZXkgPT09ICcyJyAmJiBsZXZlbC5yb3V0ZXMubGVuZ3RoID4gMSkgdGhpcy5zZWxlY3RSb3V0ZSgxKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSBNQVhfTElWRVM7XG4gICAgdGhpcy5jb21wbGV0ZWRMZXZlbHMuY2xlYXIoKTtcbiAgICB0aGlzLmh1ZC5oaWRlTW9kYWwoKTtcbiAgICB0aGlzLmh1ZC5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmh1ZC5zZXRTdGF0cyh0aGlzLnNjb3JlLCB0aGlzLmxpdmVzLCBNQVhfTElWRVMpO1xuICAgIHRoaXMubG9hZExldmVsSW50ZXJuYWwoMCk7XG4gICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdExldmVsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5sb2FkTGV2ZWxJbnRlcm5hbChjbGFtcGVkKTtcbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRMZXZlbEludGVybmFsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hZHZhbmNlVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5hZHZhbmNlVGltZXIpO1xuICAgICAgdGhpcy5hZHZhbmNlVGltZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLmxldmVsSW5kZXggPSBpbmRleDtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1tpbmRleF07XG4gICAgdGhpcy5jdXJyZW50VmFsdWUgPSBsZXZlbC5pbml0aWFsR3Vlc3M7XG4gICAgdGhpcy5zZWxlY3RlZFJvdXRlSW5kZXggPSAwO1xuICAgIHRoaXMuY2FibGVTdGF0dXMgPSAnaWRsZSc7XG5cbiAgICB0aGlzLmRlZmF1bHRGcmFtaW5nID0gdGhpcy53b3JsZC5sb2FkTGV2ZWwobGV2ZWwsIHRoaXMuc2VsZWN0ZWRSb3V0ZUluZGV4KTtcbiAgICB0aGlzLnJlc2V0Q2FtZXJhKCk7XG4gICAgdGhpcy5odWQubG9hZExldmVsKGxldmVsLCBpbmRleCwgTEVWRUxTLmxlbmd0aCwgdGhpcy5zZWxlY3RlZFJvdXRlSW5kZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldENhbWVyYSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbUxlcnBBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LmNvcHkodGhpcy5kZWZhdWx0RnJhbWluZy50YXJnZXQpO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNvcHkodGhpcy5kZWZhdWx0RnJhbWluZy5wb3NpdGlvbik7XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuaHVkLnNldE11dGVkKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBbnN3ZXIodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGlmICghbGV2ZWwgfHwgbGV2ZWwudHlwZSA9PT0gJ2NvbnZlcnNlLTkwJykgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChsZXZlbC5taW5WYWwsIE1hdGgubWluKGxldmVsLm1heFZhbCwgTWF0aC5yb3VuZCh2YWwgKiAxMCkgLyAxMCkpO1xuICAgIHRoaXMuY3VycmVudFZhbHVlID0gY2xhbXBlZDtcbiAgICB0aGlzLmNhYmxlU3RhdHVzID0gJ2lkbGUnO1xuICAgIHRoaXMuaHVkLnNldENvbnRyb2xWYWx1ZShjbGFtcGVkKTtcbiAgICB0aGlzLndvcmxkLnVwZGF0ZUR5bmFtaWNWaXN1YWxzKGxldmVsLCBjbGFtcGVkLCB0aGlzLnNlbGVjdGVkUm91dGVJbmRleCwgJ2lkbGUnKTtcbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0Um91dGUoaWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBsZXZlbCA9IExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICAgIGlmICghbGV2ZWwgfHwgIWxldmVsLnJvdXRlcykgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRSb3V0ZUluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4obGV2ZWwucm91dGVzLmxlbmd0aCAtIDEsIGlkeCkpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXJSb3V0ZUJ1dHRvbnMobGV2ZWwsIHRoaXMuc2VsZWN0ZWRSb3V0ZUluZGV4KTtcbiAgICB0aGlzLndvcmxkLnVwZGF0ZUR5bmFtaWNWaXN1YWxzKGxldmVsLCB0aGlzLmN1cnJlbnRWYWx1ZSwgdGhpcy5zZWxlY3RlZFJvdXRlSW5kZXgsICdpZGxlJyk7XG4gICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdFRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5jYWJsZVN0YXR1cyA9PT0gJ3RhdXQnKSByZXR1cm47XG4gICAgY29uc3QgbGV2ZWwgPSBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgICBpZiAoIWxldmVsIHx8IGxldmVsLnR5cGUgPT09ICdjb252ZXJzZS05MCcpIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjYWJsZV9jdXQnKTtcblxuICAgIC8vIDEuIENoZWNrIGxpdmUgZWxlY3RyaWNhbCBhcmMgaGF6YXJkIGZpcnN0XG4gICAgaWYgKGxldmVsLmhhc0hhemFyZCAmJiBsZXZlbC5yb3V0ZXMpIHtcbiAgICAgIGNvbnN0IGFjdGl2ZVJvdXRlID0gbGV2ZWwucm91dGVzW3RoaXMuc2VsZWN0ZWRSb3V0ZUluZGV4XTtcbiAgICAgIGlmIChhY3RpdmVSb3V0ZSAmJiBhY3RpdmVSb3V0ZS5oaXRzSGF6YXJkKSB7XG4gICAgICAgIHRoaXMuY2FibGVTdGF0dXMgPSAnemFwcGVkJztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhcmNfemFwJyk7XG4gICAgICAgIHRoaXMud29ybGQudXBkYXRlRHluYW1pY1Zpc3VhbHMobGV2ZWwsIHRoaXMuY3VycmVudFZhbHVlLCB0aGlzLnNlbGVjdGVkUm91dGVJbmRleCwgJ3phcHBlZCcpO1xuICAgICAgICB0aGlzLndvcmxkLnRyaWdnZXJTbmFwU3BhcmtzKHRydWUpO1xuICAgICAgICB0aGlzLnRyaWdnZXJTaGFrZSgwLjM1LCAwLjM1KTtcbiAgICAgICAgdGhpcy5sb3NlTGlmZSgnXHUyNkExIExJVkUgRUxFQ1RSSUNBTCBBUkMhIFN3aXRjaCB0byBhIGNsZWFyIGFuY2hvciByb3V0ZSBhcm91bmQgdGhlIHBvd2VyIGxpbmVzLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgUHl0aGFnb3JlYW4gbGVuZ3RoIHByZWNpc2lvblxuICAgIGNvbnN0IGRpZmYgPSB0aGlzLmN1cnJlbnRWYWx1ZSAtIGxldmVsLnRhcmdldFZhbHVlO1xuICAgIGlmIChNYXRoLmFicyhkaWZmKSA8PSBsZXZlbC50b2xlcmFuY2UpIHtcbiAgICAgIHRoaXMuaGFuZGxlU3BhblN1Y2Nlc3MobGV2ZWwpO1xuICAgIH0gZWxzZSBpZiAoZGlmZiA8IDApIHtcbiAgICAgIC8vIFRvbyBzaG9ydCAtPiBhbmNob3Igc25hcHMgd2l0aCByZWNvaWwhXG4gICAgICB0aGlzLmNhYmxlU3RhdHVzID0gJ3NuYXBwZWQnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbmNob3Jfc25hcCcpO1xuICAgICAgdGhpcy53b3JsZC51cGRhdGVEeW5hbWljVmlzdWFscyhsZXZlbCwgdGhpcy5jdXJyZW50VmFsdWUsIHRoaXMuc2VsZWN0ZWRSb3V0ZUluZGV4LCAnc25hcHBlZCcpO1xuICAgICAgdGhpcy53b3JsZC50cmlnZ2VyU25hcFNwYXJrcyhmYWxzZSk7XG4gICAgICB0aGlzLnRyaWdnZXJTaGFrZSgwLjQsIDAuNDIpO1xuICAgICAgdGhpcy5sb3NlTGlmZShcbiAgICAgICAgYFRPTyBTSE9SVCAoJHt0aGlzLmN1cnJlbnRWYWx1ZS50b0ZpeGVkKDEpfSBtKSEgT3Zlci10ZW5zaW9uIHNuYXBwZWQgdGhlIGFuY2hvci4gQ29tcGFyZSB0aGUgZ2xvd2luZyBzcXVhcmVzLmBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFRvbyBsb25nIC0+IGRhbmdlcm91cyBzbGFjayFcbiAgICAgIHRoaXMuY2FibGVTdGF0dXMgPSAnc2xhY2snO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzbGFja19mYWlsJyk7XG4gICAgICB0aGlzLndvcmxkLnVwZGF0ZUR5bmFtaWNWaXN1YWxzKGxldmVsLCB0aGlzLmN1cnJlbnRWYWx1ZSwgdGhpcy5zZWxlY3RlZFJvdXRlSW5kZXgsICdzbGFjaycpO1xuICAgICAgdGhpcy5sb3NlTGlmZShcbiAgICAgICAgYFRPTyBMT05HICgke3RoaXMuY3VycmVudFZhbHVlLnRvRml4ZWQoMSl9IG0pISBEYW5nZXJvdXMgc2xhY2sgZGV0ZWN0ZWQgb24gdGhlIHN0ZWVsIGNhYmxlLmBcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN1Ym1pdENvbnZlcnNlKGFuc3dlcmVkUmlnaHRBbmdsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuY2FibGVTdGF0dXMgPT09ICd0YXV0JykgcmV0dXJuO1xuICAgIGNvbnN0IGxldmVsID0gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF07XG4gICAgaWYgKCFsZXZlbCB8fCBsZXZlbC50eXBlICE9PSAnY29udmVyc2UtOTAnKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmIChhbnN3ZXJlZFJpZ2h0QW5nbGUgPT09IEJvb2xlYW4obGV2ZWwuaXNSaWdodEFuZ2xlKSkge1xuICAgICAgdGhpcy5oYW5kbGVTcGFuU3VjY2VzcyhsZXZlbCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FibGVTdGF0dXMgPSAnc25hcHBlZCc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FuY2hvcl9zbmFwJyk7XG4gICAgICB0aGlzLnRyaWdnZXJTaGFrZSgwLjMsIDAuMjUpO1xuICAgICAgY29uc3Qgc3VtID0gbGV2ZWwuYSAqIGxldmVsLmEgKyBsZXZlbC5iICogbGV2ZWwuYjtcbiAgICAgIGNvbnN0IGMyID0gbGV2ZWwuYyAqIGxldmVsLmM7XG4gICAgICB0aGlzLmxvc2VMaWZlKFxuICAgICAgICBgQ2hlY2sgYVx1MDBCMiArIGJcdTAwQjIgKCR7c3VtfSkgdnMgY1x1MDBCMiAoJHtjMn0pLiAke3N1bSA9PT0gYzIgPyAnRXF1YWwgbWVhbnMgVFJVRSA5MFx1MDBCMCEnIDogJ05vdCBlcXVhbCBtZWFucyBPRkYtU1FVQVJFISd9YFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNwYW5TdWNjZXNzKGxldmVsOiB0eXBlb2YgTEVWRUxTW251bWJlcl0pOiB2b2lkIHtcbiAgICB0aGlzLmNhYmxlU3RhdHVzID0gJ3RhdXQnO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGF1dF9sb2NrJyk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzcGFya196aXAnKTtcbiAgICB0aGlzLndvcmxkLnVwZGF0ZUR5bmFtaWNWaXN1YWxzKGxldmVsLCBsZXZlbC50YXJnZXRWYWx1ZSwgdGhpcy5zZWxlY3RlZFJvdXRlSW5kZXgsICd0YXV0Jyk7XG4gICAgdGhpcy53b3JsZC50cmlnZ2VyRW5lcmd5U3BhcmtaaXAoKTtcbiAgICB0aGlzLndvcmxkLmFkZENvbXBsZXRlZFNreWxpbmVTcXVhcmUobGV2ZWwuaWQpO1xuXG4gICAgdGhpcy5jb21wbGV0ZWRMZXZlbHMuYWRkKGxldmVsLmlkKTtcbiAgICB0aGlzLnNjb3JlICs9IDEwMCArIHRoaXMubGl2ZXMgKiAyNTtcbiAgICB0aGlzLmh1ZC5zZXRTdGF0cyh0aGlzLnNjb3JlLCB0aGlzLmxpdmVzLCBNQVhfTElWRVMpO1xuICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhcbiAgICAgIGBcdTI3MTMgVEFVVCBMT0NLLUlOISBFeGFjdCBtYXRjaCAoJHtsZXZlbC50YXJnZXRWYWx1ZS50b0ZpeGVkKDEpfSBtKSBcdTIwMTQgRW5lcmd5IHNwYXJrIHZlcmlmaWVkIWAsXG4gICAgICAnb2snXG4gICAgKTtcblxuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdza3lsaW5lX3ppcGxpbmVfcHJvZ3Jlc3MnLCB7XG4gICAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICAgIHVubG9ja2VkTGV2ZWw6IE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCB0aGlzLmxldmVsSW5kZXggKyAxKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcblxuICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLmxldmVsSW5kZXggKyAxO1xuICAgIGNvbnN0IGRpc3RyaWN0Q29tcGxldGVkID1cbiAgICAgIG5leHRJZHggPj0gTEVWRUxTLmxlbmd0aCB8fCBMRVZFTFNbbmV4dElkeF0uZGlzdHJpY3RJbmRleCAhPT0gbGV2ZWwuZGlzdHJpY3RJbmRleDtcblxuICAgIHRoaXMuYWR2YW5jZVRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKG5leHRJZHggPj0gTEVWRUxTLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXN0cmljdF9jbGVhcicpO1xuICAgICAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dNb2RhbChcbiAgICAgICAgICAnU0tZTElORSBDT01QTEVURSEnLFxuICAgICAgICAgIGBBbGwgNCBkaXN0cmljdHMgaWxsdW1pbmF0ZWQgd2l0aCBnbG93aW5nIFB5dGhhZ29yZWFuIHByb29mcyEgRmluYWwgU2NvcmU6ICR7dGhpcy5zY29yZX0gKEJlc3Q6ICR7dGhpcy5iZXN0U2NvcmV9KS5gLFxuICAgICAgICAgIFt7IGxhYmVsOiAnUExBWSBBR0FJTicsIHByaW1hcnk6IHRydWUsIG9uQ2xpY2s6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCkgfV1cbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAoZGlzdHJpY3RDb21wbGV0ZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXN0cmljdF9jbGVhcicpO1xuICAgICAgICB0aGlzLmh1ZC5zaG93TW9kYWwoXG4gICAgICAgICAgYCR7bGV2ZWwuZGlzdHJpY3ROYW1lfSBDbGVhcmVkIWAsXG4gICAgICAgICAgYEdsb3dpbmcgZ2VvbWV0cmljIHNxdWFyZXMgbm93IGlsbHVtaW5hdGUgdGhlIHNreWxpbmUuIFJlYWR5IHRvIHVubG9jayAke0xFVkVMU1tuZXh0SWR4XS5kaXN0cmljdE5hbWV9P2AsXG4gICAgICAgICAgW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBsYWJlbDogJ05FWFQgRElTVFJJQ1QnLFxuICAgICAgICAgICAgICBwcmltYXJ5OiB0cnVlLFxuICAgICAgICAgICAgICBvbkNsaWNrOiAoKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy5odWQuaGlkZU1vZGFsKCk7XG4gICAgICAgICAgICAgICAgdGhpcy5saXZlcyA9IE1BWF9MSVZFUztcbiAgICAgICAgICAgICAgICB0aGlzLmh1ZC5zZXRTdGF0cyh0aGlzLnNjb3JlLCB0aGlzLmxpdmVzLCBNQVhfTElWRVMpO1xuICAgICAgICAgICAgICAgIHRoaXMubG9hZExldmVsSW50ZXJuYWwobmV4dElkeCk7XG4gICAgICAgICAgICAgICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbEludGVybmFsKG5leHRJZHgpO1xuICAgICAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gICAgICB9XG4gICAgfSwgMTI1MCk7XG4gIH1cblxuICBwcml2YXRlIGxvc2VMaWZlKG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgdGhpcy5odWQuc2V0U3RhdHModGhpcy5zY29yZSwgdGhpcy5saXZlcywgTUFYX0xJVkVTKTtcbiAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2sobWVzc2FnZSwgJ2VycicpO1xuICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcblxuICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgICAgIHRoaXMuaHVkLnNob3dNb2RhbChcbiAgICAgICAgJ0FOQ0hPUlMgRVhIQVVTVEVEJyxcbiAgICAgICAgYEFsbCBzYWZldHkgYW5jaG9ycyBzbmFwcGVkIG9uICR7TEVWRUxTW3RoaXMubGV2ZWxJbmRleF0udGl0bGV9LiBSZXZpZXcgYVx1MDBCMiArIGJcdTAwQjIgPSBjXHUwMEIyIGFuZCByZXRyeSB0aGlzIGRpc3RyaWN0IWAsXG4gICAgICAgIFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBsYWJlbDogJ1JFVFJZIFNQQU4nLFxuICAgICAgICAgICAgcHJpbWFyeTogdHJ1ZSxcbiAgICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICAgICAgdGhpcy5odWQuaGlkZU1vZGFsKCk7XG4gICAgICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICAgICAgICB0aGlzLmxpdmVzID0gTUFYX0xJVkVTO1xuICAgICAgICAgICAgICB0aGlzLmh1ZC5zZXRTdGF0cyh0aGlzLnNjb3JlLCB0aGlzLmxpdmVzLCBNQVhfTElWRVMpO1xuICAgICAgICAgICAgICB0aGlzLmxvYWRMZXZlbEludGVybmFsKHRoaXMubGV2ZWxJbmRleCk7XG4gICAgICAgICAgICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBsYWJlbDogJ1JFU1RBUlQgQUxMJyxcbiAgICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICAgICAgfSxcbiAgICAgICAgXVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJTaGFrZShkdXJhdGlvbjogbnVtYmVyLCBpbnRlbnNpdHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2hha2VUaW1lID0gZHVyYXRpb247XG4gICAgdGhpcy5zaGFrZUludGVuc2l0eSA9IGludGVuc2l0eTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy53b3JsZCkgcmV0dXJuO1xuICAgIHRoaXMud29ybGQudXBkYXRlKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU9yYml0QW5nbGUgKz0gZHQgKiAwLjIyO1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KFxuICAgICAgICBNYXRoLnNpbih0aGlzLnRpdGxlT3JiaXRBbmdsZSkgKiAxOC41LFxuICAgICAgICA4LjIgKyBNYXRoLnNpbih0aGlzLnRpdGxlT3JiaXRBbmdsZSAqIDEuNSkgKiAxLjAsXG4gICAgICAgIE1hdGguY29zKHRoaXMudGl0bGVPcmJpdEFuZ2xlKSAqIDE4LjVcbiAgICAgICk7XG4gICAgICB0aGlzLmNhbWVyYS5sb29rQXQoMCwgMi4wLCAwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHRoaXMuY2FtTGVycEFjdGl2ZSkge1xuICAgICAgICB0aGlzLmNhbUxlcnBBY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY29udHJvbHMudXBkYXRlKCk7XG5cbiAgICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgICAgdGhpcy5zaGFrZVRpbWUgPSBNYXRoLm1heCgwLCB0aGlzLnNoYWtlVGltZSAtIGR0KTtcbiAgICAgICAgY29uc3QgayA9IHRoaXMuc2hha2VJbnRlbnNpdHkgKiAodGhpcy5zaGFrZVRpbWUgLyAwLjQpO1xuICAgICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi54ICs9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIGs7XG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnkgKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAodGltZTogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICB0aGlzLnRpbWVyLnVwZGF0ZSh0aW1lKTtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKHRoaXMudGltZXIuZ2V0RGVsdGEoKSwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5jb21wb3Nlci5yZW5kZXIoKTtcbiAgfTtcblxuICBwcml2YXRlIGJ1aWxkU3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgbGV2ZWwgPSBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XSA/PyBMRVZFTFNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbGV2ZWxJbmRleDogdGhpcy5sZXZlbEluZGV4LFxuICAgICAgdG90YWxMZXZlbHM6IExFVkVMUy5sZW5ndGgsXG4gICAgICBkaXN0cmljdEluZGV4OiBsZXZlbC5kaXN0cmljdEluZGV4LFxuICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkTGV2ZWxzKSxcbiAgICAgIGN1cnJlbnRWYWx1ZTogdGhpcy5jdXJyZW50VmFsdWUsXG4gICAgICBzZWxlY3RlZFJvdXRlSW5kZXg6IHRoaXMuc2VsZWN0ZWRSb3V0ZUluZGV4LFxuICAgICAgY2FibGVTdGF0dXM6IHRoaXMuY2FibGVTdGF0dXMsXG4gICAgICBwbGF5ZXI6IHRoaXMud29ybGQgPyB0aGlzLndvcmxkLmdldFBsYXllclBvc2l0aW9uKCkgOiB7IHg6IDAsIHk6IDAsIHo6IDAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gdGhpcy5idWlsZFN0YXRlU25hcHNob3QoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV4cG9zZVdpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmJ1aWxkU3RhdGVTbmFwc2hvdCgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbigxIC8gNjApO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgc2VsZWN0TGV2ZWw6IChpZHg6IG51bWJlcikgPT4gdGhpcy5zZWxlY3RMZXZlbChpZHgpLFxuICAgICAgc2V0QW5zd2VyOiAodmFsOiBudW1iZXIpID0+IHRoaXMuc2V0QW5zd2VyKHZhbCksXG4gICAgICBzZWxlY3RSb3V0ZTogKGlkeDogbnVtYmVyKSA9PiB0aGlzLnNlbGVjdFJvdXRlKGlkeCksXG4gICAgICBzdWJtaXRUZXN0OiAoKSA9PiB0aGlzLnN1Ym1pdFRlc3QoKSxcbiAgICAgIHN1Ym1pdENvbnZlcnNlOiAoaXNSaWdodDogYm9vbGVhbikgPT4gdGhpcy5zdWJtaXRDb252ZXJzZShpc1JpZ2h0KSxcbiAgICB9O1xuICB9XG59XG5cbm5ldyBTa3lsaW5lWmlwbGluZUdhbWUoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBMZXZlbENvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRElTVFJJQ1RfTkFNRVMgPSBbXG4gICdEaXN0cmljdCAxOiBNaWR0b3duIFNwYW5zJyxcbiAgJ0Rpc3RyaWN0IDI6IEhpZ2gtUmlzZSBSaWdnaW5nJyxcbiAgJ0Rpc3RyaWN0IDM6IFNreSBDYXJnbyBZYXJkJyxcbiAgJ0Rpc3RyaWN0IDQ6IEFwZXggU3BpcmUgQ29udmVyc2UnLFxuXTtcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIERJU1RSSUNUIDE6IE1JRFRPV04gU1BBTlMgKDJEIEh5cG90ZW51c2UgYylcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogMSxcbiAgICBkaXN0cmljdEluZGV4OiAwLFxuICAgIGRpc3RyaWN0TmFtZTogRElTVFJJQ1RfTkFNRVNbMF0sXG4gICAgdGl0bGU6ICdGaXJzdCBTa3lsaW5lIFNwYW4nLFxuICAgIHR5cGU6ICcyZC1oeXBvdGVudXNlJyxcbiAgICBhOiA2LFxuICAgIGI6IDgsXG4gICAgYzogMTAsXG4gICAgdGFyZ2V0VmFsdWU6IDEwLFxuICAgIHRvbGVyYW5jZTogMC4xNSxcbiAgICBtaW5WYWw6IDQsXG4gICAgbWF4VmFsOiAxOCxcbiAgICBzdGVwOiAwLjEsXG4gICAgaW5pdGlhbEd1ZXNzOiA3LjUsXG4gICAgcHJvbXB0OiAnTWVhc3VyZSBydW4gYSA9IDYgbSBhbmQgZHJvcCBiID0gOCBtLiBDdXQgZXhhY3Qgc3RlZWwgemlwbGluZSBjLicsXG4gICAgaGludDogJ0NvbXB1dGUgYVx1MDBCMiArIGJcdTAwQjIgPSBjXHUwMEIyIFx1MjE5MiA2XHUwMEIyICsgOFx1MDBCMiA9IDM2ICsgNjQgPSAxMDAuIFRoZW4gYyA9IFx1MjIxQTEwMCA9IDEwIG0uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGRpc3RyaWN0SW5kZXg6IDAsXG4gICAgZGlzdHJpY3ROYW1lOiBESVNUUklDVF9OQU1FU1swXSxcbiAgICB0aXRsZTogJ1N0ZWVwIFRvd2VyIERyb3AnLFxuICAgIHR5cGU6ICcyZC1oeXBvdGVudXNlJyxcbiAgICBhOiA1LFxuICAgIGI6IDEyLFxuICAgIGM6IDEzLFxuICAgIHRhcmdldFZhbHVlOiAxMyxcbiAgICB0b2xlcmFuY2U6IDAuMTUsXG4gICAgbWluVmFsOiA2LFxuICAgIG1heFZhbDogMjAsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogMTUuNSxcbiAgICBwcm9tcHQ6ICdIb3Jpem9udGFsIHJ1biBhID0gNSBtLCB2ZXJ0aWNhbCBkcm9wIGIgPSAxMiBtLiBGaW5kIGNhYmxlIGxlbmd0aCBjLicsXG4gICAgaGludDogJzVcdTAwQjIgKyAxMlx1MDBCMiA9IDI1ICsgMTQ0ID0gMTY5LiBXaGF0IG51bWJlciBzcXVhcmVkIGVxdWFscyAxNjk/IFx1MjIxQTE2OSA9IDEzIG0uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGRpc3RyaWN0SW5kZXg6IDAsXG4gICAgZGlzdHJpY3ROYW1lOiBESVNUUklDVF9OQU1FU1swXSxcbiAgICB0aXRsZTogJ0xpdmUgUG93ZXItTGluZSBSb3V0aW5nJyxcbiAgICB0eXBlOiAnMmQtaHlwb3RlbnVzZScsXG4gICAgYTogOSxcbiAgICBiOiAxMixcbiAgICBjOiAxNSxcbiAgICB0YXJnZXRWYWx1ZTogMTUsXG4gICAgdG9sZXJhbmNlOiAwLjE1LFxuICAgIG1pblZhbDogOCxcbiAgICBtYXhWYWw6IDIyLFxuICAgIHN0ZXA6IDAuMSxcbiAgICBpbml0aWFsR3Vlc3M6IDEyLjAsXG4gICAgaGFzSGF6YXJkOiB0cnVlLFxuICAgIHJvdXRlczogW1xuICAgICAgeyBpZDogJ2xvdycsIGxhYmVsOiAnTG93ZXIgQW5jaG9yIChEaXJlY3QpJywgeU9mZnNldDogLTIuMiwgaGl0c0hhemFyZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2hpZ2gnLCBsYWJlbDogJ1VwcGVyIEFuY2hvciAoQ2xlYXIgQXJjKScsIHlPZmZzZXQ6IDAsIGhpdHNIYXphcmQ6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBwcm9tcHQ6ICdBdm9pZCB0aGUgbGl2ZSBwb3dlciBhcmMhIFBpY2sgdGhlIHNhZmUgYW5jaG9yIGFuZCBjdXQgY2FibGUgYyBmb3IgYSA9IDkgbSwgYiA9IDEyIG0uJyxcbiAgICBoaW50OiAnU2VsZWN0IFVwcGVyIEFuY2hvciB0byBjbGVhciB0aGUgbWFnZW50YSBlbGVjdHJpY2FsIGFyYy4gVGhlbiA5XHUwMEIyICsgMTJcdTAwQjIgPSA4MSArIDE0NCA9IDIyNSBcdTIxOTIgYyA9IFx1MjIxQTIyNSA9IDE1IG0uJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gRElTVFJJQ1QgMjogSElHSC1SSVNFIFJJR0dJTkcgKDJEIE1pc3NpbmcgTGVnIGEgb3IgYilcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogNCxcbiAgICBkaXN0cmljdEluZGV4OiAxLFxuICAgIGRpc3RyaWN0TmFtZTogRElTVFJJQ1RfTkFNRVNbMV0sXG4gICAgdGl0bGU6ICdUb3dlciBEcm9wIENhbGlicmF0aW9uJyxcbiAgICB0eXBlOiAnMmQtbWlzc2luZy1sZWctYicsXG4gICAgYTogOCxcbiAgICBiOiA2LFxuICAgIGM6IDEwLFxuICAgIHRhcmdldFZhbHVlOiA2LFxuICAgIHRvbGVyYW5jZTogMC4xNSxcbiAgICBtaW5WYWw6IDIsXG4gICAgbWF4VmFsOiAxNCxcbiAgICBzdGVwOiAwLjEsXG4gICAgaW5pdGlhbEd1ZXNzOiA5LjAsXG4gICAgcHJvbXB0OiAnUHJlLWN1dCBzdGVlbCBjYWJsZSBjID0gMTAgbSBhbmQgcnVuIGEgPSA4IG0uIFNldCBleGFjdCB2ZXJ0aWNhbCBkcm9wIGIuJyxcbiAgICBoaW50OiAnU2luY2UgYVx1MDBCMiArIGJcdTAwQjIgPSBjXHUwMEIyLCBzdWJ0cmFjdDogYlx1MDBCMiA9IGNcdTAwQjIgXHUyMjEyIGFcdTAwQjIgPSAxMFx1MDBCMiBcdTIyMTIgOFx1MDBCMiA9IDEwMCBcdTIyMTIgNjQgPSAzNiBcdTIxOTIgYiA9IDYgbS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgZGlzdHJpY3RJbmRleDogMSxcbiAgICBkaXN0cmljdE5hbWU6IERJU1RSSUNUX05BTUVTWzFdLFxuICAgIHRpdGxlOiAnR2FudHJ5IEhvcml6b250YWwgUmVhY2gnLFxuICAgIHR5cGU6ICcyZC1taXNzaW5nLWxlZy1hJyxcbiAgICBhOiAxNSxcbiAgICBiOiA4LFxuICAgIGM6IDE3LFxuICAgIHRhcmdldFZhbHVlOiAxNSxcbiAgICB0b2xlcmFuY2U6IDAuMTUsXG4gICAgbWluVmFsOiA2LFxuICAgIG1heFZhbDogMjIsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogMTEuNSxcbiAgICBoYXNIYXphcmQ6IHRydWUsXG4gICAgcm91dGVzOiBbXG4gICAgICB7IGlkOiAnc2FmZScsIGxhYmVsOiAnTm9ydGggTWFzdCAoQ2xlYXIpJywgeU9mZnNldDogMCwgaGl0c0hhemFyZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICdhcmMnLCBsYWJlbDogJ1NvdXRoIE1hc3QgKEFyYyBab25lKScsIHlPZmZzZXQ6IC0yLjUsIGhpdHNIYXphcmQ6IHRydWUgfSxcbiAgICBdLFxuICAgIHByb21wdDogJ0NhYmxlIGMgPSAxNyBtLCB2ZXJ0aWNhbCBkcm9wIGIgPSA4IG0uIFBpY2sgdGhlIGNsZWFyIG1hc3QgYW5kIHNldCBob3Jpem9udGFsIHJ1biBhLicsXG4gICAgaGludDogJ1BpY2sgTm9ydGggTWFzdCB0byBhdm9pZCB0aGUgbGl2ZSBhcmMuIFRoZW4gYVx1MDBCMiA9IGNcdTAwQjIgXHUyMjEyIGJcdTAwQjIgPSAxN1x1MDBCMiBcdTIyMTIgOFx1MDBCMiA9IDI4OSBcdTIyMTIgNjQgPSAyMjUgXHUyMTkyIGEgPSAxNSBtLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBkaXN0cmljdEluZGV4OiAxLFxuICAgIGRpc3RyaWN0TmFtZTogRElTVFJJQ1RfTkFNRVNbMV0sXG4gICAgdGl0bGU6ICdEZWVwIENhbnlvbiBEcm9wJyxcbiAgICB0eXBlOiAnMmQtbWlzc2luZy1sZWctYicsXG4gICAgYTogMjQsXG4gICAgYjogNyxcbiAgICBjOiAyNSxcbiAgICB0YXJnZXRWYWx1ZTogNyxcbiAgICB0b2xlcmFuY2U6IDAuMTUsXG4gICAgbWluVmFsOiAyLFxuICAgIG1heFZhbDogMTYsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogMTEuMCxcbiAgICBwcm9tcHQ6ICdMb25nIHNwYW4gY2FibGUgYyA9IDI1IG0sIHJ1biBhID0gMjQgbS4gQ29tcHV0ZSBleGFjdCB2ZXJ0aWNhbCBkcm9wIGIuJyxcbiAgICBoaW50OiAnYlx1MDBCMiA9IDI1XHUwMEIyIFx1MjIxMiAyNFx1MDBCMiA9IDYyNSBcdTIyMTIgNTc2ID0gNDkgXHUyMTkyIGIgPSBcdTIyMUE0OSA9IDcgbS4nLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBESVNUUklDVCAzOiBTS1kgQ0FSR08gWUFSRCAoM0QgQ2FyZ28gQm94IERpYWdvbmFscylcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogNyxcbiAgICBkaXN0cmljdEluZGV4OiAyLFxuICAgIGRpc3RyaWN0TmFtZTogRElTVFJJQ1RfTkFNRVNbMl0sXG4gICAgdGl0bGU6ICczRCBDYXJnbyBCcmFjZSBBbHBoYScsXG4gICAgdHlwZTogJzNkLWJveC1kaWFnb25hbCcsXG4gICAgYTogMy42MSwgLy8gZmxvb3IgZGlhZyBzcXJ0KDJeMiArIDNeMikgPSBzcXJ0KDEzKVxuICAgIGI6IDYsXG4gICAgYzogNyxcbiAgICBib3hMOiAyLFxuICAgIGJveFc6IDMsXG4gICAgYm94SDogNixcbiAgICB0YXJnZXRWYWx1ZTogNyxcbiAgICB0b2xlcmFuY2U6IDAuMTUsXG4gICAgbWluVmFsOiAzLFxuICAgIG1heFZhbDogMTQsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogOS41LFxuICAgIHByb21wdDogJzNEIENhcmdvIEJveDogbCA9IDIgbSwgdyA9IDMgbSwgaCA9IDYgbS4gQ3V0IGV4YWN0IDNEIHNwYWNlIGRpYWdvbmFsIGJyYWNlIEQuJyxcbiAgICBoaW50OiAnVXNlIERcdTAwQjIgPSBsXHUwMEIyICsgd1x1MDBCMiArIGhcdTAwQjIgPSAyXHUwMEIyICsgM1x1MDBCMiArIDZcdTAwQjIgPSA0ICsgOSArIDM2ID0gNDkgXHUyMTkyIEQgPSBcdTIyMUE0OSA9IDcgbS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDgsXG4gICAgZGlzdHJpY3RJbmRleDogMixcbiAgICBkaXN0cmljdE5hbWU6IERJU1RSSUNUX05BTUVTWzJdLFxuICAgIHRpdGxlOiAnVGFsbCBGcmVpZ2h0IENvbnRhaW5lcicsXG4gICAgdHlwZTogJzNkLWJveC1kaWFnb25hbCcsXG4gICAgYTogNSwgLy8gZmxvb3IgZGlhZyBzcXJ0KDNeMiArIDReMikgPSA1XG4gICAgYjogMTIsXG4gICAgYzogMTMsXG4gICAgYm94TDogMyxcbiAgICBib3hXOiA0LFxuICAgIGJveEg6IDEyLFxuICAgIHRhcmdldFZhbHVlOiAxMyxcbiAgICB0b2xlcmFuY2U6IDAuMTUsXG4gICAgbWluVmFsOiA2LFxuICAgIG1heFZhbDogMjAsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogMTYuMCxcbiAgICBwcm9tcHQ6ICczRCBDYXJnbyBCb3g6IGwgPSAzIG0sIHcgPSA0IG0sIGggPSAxMiBtLiBGaW5kIDNEIHNwYWNlIGRpYWdvbmFsIEQuJyxcbiAgICBoaW50OiAnRmxvb3IgZGlhZ29uYWwgZCA9IFx1MjIxQSgzXHUwMEIyICsgNFx1MDBCMikgPSA1IG0uIFRoZW4gRCA9IFx1MjIxQSg1XHUwMEIyICsgMTJcdTAwQjIpID0gXHUyMjFBKDI1ICsgMTQ0KSA9IFx1MjIxQTE2OSA9IDEzIG0uJyxcbiAgfSxcbiAge1xuICAgIGlkOiA5LFxuICAgIGRpc3RyaWN0SW5kZXg6IDIsXG4gICAgZGlzdHJpY3ROYW1lOiBESVNUUklDVF9OQU1FU1syXSxcbiAgICB0aXRsZTogJ0hlYXZ5IEN1YmUgUmVpbmZvcmNlbWVudCcsXG4gICAgdHlwZTogJzNkLWJveC1kaWFnb25hbCcsXG4gICAgYTogNS42NiwgLy8gc3FydCg0XjIgKyA0XjIpXG4gICAgYjogNyxcbiAgICBjOiA5LFxuICAgIGJveEw6IDQsXG4gICAgYm94VzogNCxcbiAgICBib3hIOiA3LFxuICAgIHRhcmdldFZhbHVlOiA5LFxuICAgIHRvbGVyYW5jZTogMC4xNSxcbiAgICBtaW5WYWw6IDQsXG4gICAgbWF4VmFsOiAxNixcbiAgICBzdGVwOiAwLjEsXG4gICAgaW5pdGlhbEd1ZXNzOiAxMi4wLFxuICAgIHByb21wdDogJzNEIENhcmdvIEJveDogbCA9IDQgbSwgdyA9IDQgbSwgaCA9IDcgbS4gQ3V0IGV4YWN0IGludGVybmFsIHNwYWNlIGJyYWNlIEQuJyxcbiAgICBoaW50OiAnRFx1MDBCMiA9IDRcdTAwQjIgKyA0XHUwMEIyICsgN1x1MDBCMiA9IDE2ICsgMTYgKyA0OSA9IDgxIFx1MjE5MiBEID0gXHUyMjFBODEgPSA5IG0uJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gRElTVFJJQ1QgNDogQVBFWCBTUElSRSBDT05WRVJTRSAmIE1BU1RFUiBTUEFOXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6IDEwLFxuICAgIGRpc3RyaWN0SW5kZXg6IDMsXG4gICAgZGlzdHJpY3ROYW1lOiBESVNUUklDVF9OQU1FU1szXSxcbiAgICB0aXRsZTogJ0NvbnZlcnNlIENvcm5lciBDaGVjayBBJyxcbiAgICB0eXBlOiAnY29udmVyc2UtOTAnLFxuICAgIGE6IDYsXG4gICAgYjogOCxcbiAgICBjOiAxMCxcbiAgICB0YXJnZXRWYWx1ZTogMTAsXG4gICAgdG9sZXJhbmNlOiAwLjEsXG4gICAgbWluVmFsOiA1LFxuICAgIG1heFZhbDogMTUsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogMTAsXG4gICAgaXNSaWdodEFuZ2xlOiB0cnVlLFxuICAgIHByb21wdDogJ0ZyYW1lIGJlYW1zIG1lYXN1cmUgYSA9IDYgbSwgYiA9IDggbSwgZGlhZ29uYWwgYnJhY2UgYyA9IDEwIG0uIElzIHRoaXMgYSBUUlVFIDkwXHUwMEIwIGNvcm5lcj8nLFxuICAgIGhpbnQ6ICdUZXN0IHRoZSBQeXRoYWdvcmVhbiBDb252ZXJzZTogZG9lcyBhXHUwMEIyICsgYlx1MDBCMiA9IGNcdTAwQjI/IDZcdTAwQjIgKyA4XHUwMEIyID0gMzYgKyA2NCA9IDEwMCwgYW5kIDEwXHUwMEIyID0gMTAwLiBFcXVhbCBcdTIxOTIgVFJVRSA5MFx1MDBCMCEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDExLFxuICAgIGRpc3RyaWN0SW5kZXg6IDMsXG4gICAgZGlzdHJpY3ROYW1lOiBESVNUUklDVF9OQU1FU1szXSxcbiAgICB0aXRsZTogJ0NvbnZlcnNlIENvcm5lciBDaGVjayBCJyxcbiAgICB0eXBlOiAnY29udmVyc2UtOTAnLFxuICAgIGE6IDUsXG4gICAgYjogMTIsXG4gICAgYzogMTQsXG4gICAgdGFyZ2V0VmFsdWU6IDE0LFxuICAgIHRvbGVyYW5jZTogMC4xLFxuICAgIG1pblZhbDogNSxcbiAgICBtYXhWYWw6IDE4LFxuICAgIHN0ZXA6IDAuMSxcbiAgICBpbml0aWFsR3Vlc3M6IDE0LFxuICAgIGlzUmlnaHRBbmdsZTogZmFsc2UsXG4gICAgcHJvbXB0OiAnRnJhbWUgYmVhbXMgbWVhc3VyZSBhID0gNSBtLCBiID0gMTIgbSwgZGlhZ29uYWwgYnJhY2UgYyA9IDE0IG0uIElzIHRoaXMgYSBUUlVFIDkwXHUwMEIwIGNvcm5lcj8nLFxuICAgIGhpbnQ6ICdDb21wYXJlIDVcdTAwQjIgKyAxMlx1MDBCMiA9IDI1ICsgMTQ0ID0gMTY5IGFnYWluc3QgMTRcdTAwQjIgPSAxOTYuIFNpbmNlIDE2OSBcdTIyNjAgMTk2IChjXHUwMEIyIGlzIGxhcmdlciwgb2J0dXNlKSwgaXQgaXMgT0ZGLVNRVUFSRSEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDEyLFxuICAgIGRpc3RyaWN0SW5kZXg6IDMsXG4gICAgZGlzdHJpY3ROYW1lOiBESVNUUklDVF9OQU1FU1szXSxcbiAgICB0aXRsZTogJ0FwZXggU3BpcmUgUHJlY2lzaW9uIEN1dCcsXG4gICAgdHlwZTogJzJkLWh5cG90ZW51c2UnLFxuICAgIGE6IDUsXG4gICAgYjogNyxcbiAgICBjOiA4LjYsXG4gICAgdGFyZ2V0VmFsdWU6IDguNixcbiAgICB0b2xlcmFuY2U6IDAuMTUsXG4gICAgbWluVmFsOiA0LFxuICAgIG1heFZhbDogMTUsXG4gICAgc3RlcDogMC4xLFxuICAgIGluaXRpYWxHdWVzczogMTEuMixcbiAgICBoYXNIYXphcmQ6IHRydWUsXG4gICAgcm91dGVzOiBbXG4gICAgICB7IGlkOiAnbG93ZXInLCBsYWJlbDogJ1dlc3QgQ29uZHVpdCAoQXJjKScsIHlPZmZzZXQ6IC0yLjAsIGhpdHNIYXphcmQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd1cHBlcicsIGxhYmVsOiAnQXBleCBTcGlyZSAoU2FmZSknLCB5T2Zmc2V0OiAwLCBoaXRzSGF6YXJkOiBmYWxzZSB9LFxuICAgIF0sXG4gICAgcHJvbXB0OiAnRmluYWwgU3BpcmUgU3BhbiEgQ2xlYXIgdGhlIGxpdmUgYXJjIGFuZCBjdXQgZGVjaW1hbCBjYWJsZSBjIGZvciBhID0gNSBtLCBiID0gNyBtIChuZWFyZXN0IDAuMSBtKS4nLFxuICAgIGhpbnQ6ICdQaWNrIEFwZXggU3BpcmUgKFNhZmUpLiA1XHUwMEIyICsgN1x1MDBCMiA9IDI1ICsgNDkgPSA3NC4gU2luY2UgOC42XHUwMEIyID0gNzMuOTYgXHUyMjQ4IDc0LCBjIFx1MjI0OCA4LjYgbS4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgdHlwZSB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTG9hZGVkQXNzZXRzIHtcbiAgcmlnZ2VyOiBUSFJFRS5Hcm91cDtcbiAgd2luY2g6IFRIUkVFLkdyb3VwO1xuICBjYXJnb0ZyYW1lOiBUSFJFRS5Hcm91cDtcbiAgcHlsb246IFRIUkVFLkdyb3VwO1xuICByb29mdG9wVGV4OiBUSFJFRS5UZXh0dXJlO1xuICBmYWNhZGVUZXg6IFRIUkVFLlRleHR1cmU7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2FtZXJhRnJhbWluZyB7XG4gIHBvc2l0aW9uOiBUSFJFRS5WZWN0b3IzO1xuICB0YXJnZXQ6IFRIUkVFLlZlY3RvcjM7XG59XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgbWVzaDogVEhSRUUuTWVzaDtcbiAgdmVsOiBUSFJFRS5WZWN0b3IzO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gY3JlYXRlU3F1YXJlUHJvb2ZNYXRlcmlhbChjb2xvckhleDogbnVtYmVyLCBzdWJkaXZpc2lvbnM6IG51bWJlcik6IFRIUkVFLlNoYWRlck1hdGVyaWFsIHtcbiAgcmV0dXJuIG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICB1bmlmb3Jtczoge1xuICAgICAgdUNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoY29sb3JIZXgpIH0sXG4gICAgICB1U3ViZGl2OiB7IHZhbHVlOiBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHN1YmRpdmlzaW9ucykpIH0sXG4gICAgICB1T3BhY2l0eTogeyB2YWx1ZTogMC4zNCB9LFxuICAgICAgdVB1bHNlOiB7IHZhbHVlOiAwLjAgfSxcbiAgICB9LFxuICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgdlV2ID0gdXY7XG4gICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICB9XG4gICAgYCxcbiAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgdW5pZm9ybSB2ZWMzIHVDb2xvcjtcbiAgICAgIHVuaWZvcm0gZmxvYXQgdVN1YmRpdjtcbiAgICAgIHVuaWZvcm0gZmxvYXQgdU9wYWNpdHk7XG4gICAgICB1bmlmb3JtIGZsb2F0IHVQdWxzZTtcbiAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgIHZlYzIgZyA9IGZyYWN0KHZVdiAqIHVTdWJkaXYpO1xuICAgICAgICBmbG9hdCBsaW5lWCA9IHNtb290aHN0ZXAoMC4wNSwgMC4wLCBnLngpICsgc21vb3Roc3RlcCgwLjk1LCAxLjAsIGcueCk7XG4gICAgICAgIGZsb2F0IGxpbmVZID0gc21vb3Roc3RlcCgwLjA1LCAwLjAsIGcueSkgKyBzbW9vdGhzdGVwKDAuOTUsIDEuMCwgZy55KTtcbiAgICAgICAgZmxvYXQgZ3JpZCA9IGNsYW1wKGxpbmVYICsgbGluZVksIDAuMCwgMS4wKTtcblxuICAgICAgICBmbG9hdCBib3JkZXJYID0gc21vb3Roc3RlcCgwLjA0LCAwLjAsIHZVdi54KSArIHNtb290aHN0ZXAoMC45NiwgMS4wLCB2VXYueCk7XG4gICAgICAgIGZsb2F0IGJvcmRlclkgPSBzbW9vdGhzdGVwKDAuMDQsIDAuMCwgdlV2LnkpICsgc21vb3Roc3RlcCgwLjk2LCAxLjAsIHZVdi55KTtcbiAgICAgICAgZmxvYXQgYm9yZGVyID0gY2xhbXAoYm9yZGVyWCArIGJvcmRlclksIDAuMCwgMS4wKTtcblxuICAgICAgICBmbG9hdCBhbHBoYSA9IHVPcGFjaXR5ICsgZ3JpZCAqIDAuMjggKyBib3JkZXIgKiAwLjUyICsgdVB1bHNlICogMC4yNTtcbiAgICAgICAgdmVjMyBjb2wgPSB1Q29sb3IgKiAoMS4wICsgYm9yZGVyICogMC44ICsgdVB1bHNlICogMC45KTtcbiAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIGNsYW1wKGFscGhhLCAwLjAsIDAuOTUpKTtcbiAgICAgIH1cbiAgICBgLFxuICB9KTtcbn1cblxuZnVuY3Rpb24gY3JlYXRlQ29udGFjdFNoYWRvd01hdGVyaWFsKCk6IFRIUkVFLlNoYWRlck1hdGVyaWFsIHtcbiAgcmV0dXJuIG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgcG9seWdvbk9mZnNldDogdHJ1ZSxcbiAgICBwb2x5Z29uT2Zmc2V0RmFjdG9yOiAtMSxcbiAgICB1bmlmb3JtczogeyB1T3BhY2l0eTogeyB2YWx1ZTogMC40NiB9IH0sXG4gICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogbW9kZWxWaWV3TWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgIH1cbiAgICBgLFxuICAgIGZyYWdtZW50U2hhZGVyOiBgXG4gICAgICB1bmlmb3JtIGZsb2F0IHVPcGFjaXR5O1xuICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgZmxvYXQgZCA9IGxlbmd0aCh2VXYgLSAwLjUpICogMi4wO1xuICAgICAgICBmbG9hdCBhbHBoYSA9ICgxLjAgLSBzbW9vdGhzdGVwKDAuMTUsIDEuMCwgZCkpICogdU9wYWNpdHk7XG4gICAgICAgIGdsX0ZyYWdDb2xvciA9IHZlYzQoMC4wMiwgMC4wNCwgMC4wOSwgYWxwaGEpO1xuICAgICAgfVxuICAgIGAsXG4gIH0pO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFdvcmxkQXNzZXRzKCk6IFByb21pc2U8TG9hZGVkQXNzZXRzPiB7XG4gIGNvbnN0IGdsdGZMb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICBjb25zdCB0ZXhMb2FkZXIgPSBuZXcgVEhSRUUuVGV4dHVyZUxvYWRlcigpO1xuXG4gIGNvbnN0IGxvYWRHbHRmID0gKHVybDogc3RyaW5nKSA9PlxuICAgIG5ldyBQcm9taXNlPFRIUkVFLkdyb3VwPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICBnbHRmTG9hZGVyLmxvYWQoXG4gICAgICAgIHVybCxcbiAgICAgICAgKGdsdGYpID0+IHtcbiAgICAgICAgICBnbHRmLnNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5NZXNoKSB7XG4gICAgICAgICAgICAgIG9iai5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgb2JqLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHJlc29sdmUoZ2x0Zi5zY2VuZSk7XG4gICAgICAgIH0sXG4gICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgcmVqZWN0XG4gICAgICApO1xuICAgIH0pO1xuXG4gIGNvbnN0IGxvYWRUZXggPSAodXJsOiBzdHJpbmcpID0+XG4gICAgbmV3IFByb21pc2U8VEhSRUUuVGV4dHVyZT4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgICAgdGV4TG9hZGVyLmxvYWQoXG4gICAgICAgIHVybCxcbiAgICAgICAgKHRleCkgPT4ge1xuICAgICAgICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgICAgICAgdGV4LndyYXBTID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgdGV4LndyYXBUID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgdGV4LmFuaXNvdHJvcHkgPSA0O1xuICAgICAgICAgIHJlc29sdmUodGV4KTtcbiAgICAgICAgfSxcbiAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICByZWplY3RcbiAgICAgICk7XG4gICAgfSk7XG5cbiAgY29uc3QgW3JpZ2dlciwgd2luY2gsIGNhcmdvRnJhbWUsIHB5bG9uLCByb29mdG9wVGV4LCBmYWNhZGVUZXhdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIGxvYWRHbHRmKCdhc3NldHMvbW9kZWxzL3JpZ2dlci5nbGInKSxcbiAgICBsb2FkR2x0ZignYXNzZXRzL21vZGVscy9hbmNob3Jfd2luY2guZ2xiJyksXG4gICAgbG9hZEdsdGYoJ2Fzc2V0cy9tb2RlbHMvY2FyZ29fZnJhbWUuZ2xiJyksXG4gICAgbG9hZEdsdGYoJ2Fzc2V0cy9tb2RlbHMvcG93ZXJfcHlsb24uZ2xiJyksXG4gICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3Jvb2Z0b3BfY29uY3JldGUuanBnJyksXG4gICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2J1aWxkaW5nX2ZhY2FkZS5qcGcnKSxcbiAgXSk7XG5cbiAgcmV0dXJuIHsgcmlnZ2VyLCB3aW5jaCwgY2FyZ29GcmFtZSwgcHlsb24sIHJvb2Z0b3BUZXgsIGZhY2FkZVRleCB9O1xufVxuXG5leHBvcnQgY2xhc3MgU2t5bGluZVdvcmxkIHtcbiAgcHVibGljIHJlYWRvbmx5IHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHJpdmF0ZSByZWFkb25seSBhc3NldHM6IExvYWRlZEFzc2V0cztcblxuICBwcml2YXRlIHJlYWRvbmx5IGxldmVsR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBza3lsaW5lR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBjb21wbGV0ZWRTcXVhcmVzR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBmeEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgLy8gQWN0aXZlIGNoYWxsZW5nZSByZWZlcmVuY2VzXG4gIHByaXZhdGUgcmlnZ2VySW5zdGFuY2U6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmlnZ2VyQmFzZVkgPSAwO1xuICBwcml2YXRlIGNhYmxlR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzcXVhcmVBR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzcXVhcmVCR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzcXVhcmVDR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzcXVhcmVBTWF0OiBUSFJFRS5TaGFkZXJNYXRlcmlhbCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNxdWFyZUJNYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3F1YXJlQ01hdDogVEhSRUUuU2hhZGVyTWF0ZXJpYWwgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByb3V0ZUhpZ2hsaWdodFJpbmc6IFRIUkVFLk1lc2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByb3V0ZUFuY2hvclBvc2l0aW9uczogVEhSRUUuVmVjdG9yM1tdID0gW107XG5cbiAgLy8gQ2FibGUgZW5kcG9pbnRzIGluIHdvcmxkIHNwYWNlXG4gIHByaXZhdGUgc3RhcnRBbmNob3IgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIGVuZEFuY2hvciA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgY29ybmVyUG9pbnQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuXG4gIC8vIEVsZWN0cmljYWwgYXJjIGhhemFyZCB2aXN1YWxzXG4gIHByaXZhdGUgYXJjTGluZXM6IFRIUkVFLkxpbmVbXSA9IFtdO1xuICBwcml2YXRlIGFyY1N0YXJ0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgcHJpdmF0ZSBhcmNFbmQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIGhhc0FjdGl2ZUhhemFyZCA9IGZhbHNlO1xuXG4gIC8vIEVuZXJneSBzcGFyayB6aXAgYW5pbWF0aW9uXG4gIHByaXZhdGUgc3BhcmtPcmI6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgc3BhcmtMaWdodDogVEhSRUUuUG9pbnRMaWdodDtcbiAgcHJpdmF0ZSBzcGFya0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHNwYXJrUHJvZ3Jlc3MgPSAwO1xuXG4gIC8vIFNuYXAgcmVjb2lsIC8gYnVyc3QgcGFydGljbGVzXG4gIHByaXZhdGUgc25hcEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHNuYXBUaW1lciA9IDA7XG4gIHByaXZhdGUgcGFydGljbGVzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZUdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjA5LCA2LCA2KTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZU1hdEhvdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweGZmZDE2NiB9KTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZU1hdEVsZWN0cmljID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZjQzZjhlIH0pO1xuICBwcml2YXRlIHBhcnRpY2xlTWF0Q3lhbiA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweDM4YmRmOCB9KTtcblxuICAvLyBNYXRlcmlhbHMgcmV1c2VkIGFjcm9zcyBidWlsZGluZ3NcbiAgcHJpdmF0ZSBwYXJhcGV0TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZGJlNGVlLCByb3VnaG5lc3M6IDAuNjUsIG1ldGFsbmVzczogMC4xNSB9KTtcbiAgcHJpdmF0ZSByb29mTWF0OiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgcHJpdmF0ZSBmYWNhZGVNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIGNvbnRhY3RTaGFkb3dNYXQgPSBjcmVhdGVDb250YWN0U2hhZG93TWF0ZXJpYWwoKTtcblxuICBwcml2YXRlIGN1cnJlbnRMZXZlbDogTGV2ZWxDb25maWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSB3b3JsZFNjYWxlID0gMS4wO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBUSFJFRS5TY2VuZSwgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXIsIGFzc2V0czogTG9hZGVkQXNzZXRzKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXNzZXRzID0gYXNzZXRzO1xuXG4gICAgdGhpcy5yb29mTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogYXNzZXRzLnJvb2Z0b3BUZXgsXG4gICAgICByb3VnaG5lc3M6IDAuNzgsXG4gICAgICBtZXRhbG5lc3M6IDAuMDgsXG4gICAgfSk7XG4gICAgdGhpcy5mYWNhZGVNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiBhc3NldHMuZmFjYWRlVGV4LFxuICAgICAgcm91Z2huZXNzOiAwLjQyLFxuICAgICAgbWV0YWxuZXNzOiAwLjM1LFxuICAgIH0pO1xuXG4gICAgdGhpcy5zZXR1cFNreUFuZExpZ2h0aW5nKHJlbmRlcmVyKTtcbiAgICB0aGlzLmJ1aWxkQmFja2dyb3VuZFNreWxpbmUoKTtcblxuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuc2t5bGluZUdyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmNvbXBsZXRlZFNxdWFyZXNHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5sZXZlbEdyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmZ4R3JvdXApO1xuXG4gICAgLy8gUG9vbGVkIGVuZXJneSBzcGFyayBvcmIgKyBwb2ludCBsaWdodCAoa2VwdCB2aXNpYmxlPXRydWUsIGludGVuc2l0eT0wIHdoZW4gaWRsZSlcbiAgICBjb25zdCBvcmJHZW8gPSBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoMC4yOCwgMTQsIDE0KTtcbiAgICBjb25zdCBvcmJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHg2ZWU3YjcgfSk7XG4gICAgdGhpcy5zcGFya09yYiA9IG5ldyBUSFJFRS5NZXNoKG9yYkdlbywgb3JiTWF0KTtcbiAgICB0aGlzLnNwYXJrT3JiLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmZ4R3JvdXAuYWRkKHRoaXMuc3BhcmtPcmIpO1xuXG4gICAgdGhpcy5zcGFya0xpZ2h0ID0gbmV3IFRIUkVFLlBvaW50TGlnaHQoMHgzNGQzOTksIDAsIDE0LCAxLjUpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuc3BhcmtMaWdodCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwU2t5QW5kTGlnaHRpbmcocmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXIpOiB2b2lkIHtcbiAgICAvLyBBdG1vc3BoZXJpYyBnb2xkZW4taG91ciBza3lsaW5lIGdyYWRpZW50IHNreSBkb21lXG4gICAgY29uc3Qgc2t5R2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDE4MCwgMjgsIDE4KTtcbiAgICBjb25zdCBza3lNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgc2lkZTogVEhSRUUuQmFja1NpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVaZW5pdGg6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzEzMjQ0YycpIH0sXG4gICAgICAgIHVNaWQ6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzJjNGI3YycpIH0sXG4gICAgICAgIHVIb3Jpem9uOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyNlMjhlNWEnKSB9LFxuICAgICAgICB1R3JvdW5kOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMxYTIyMzgnKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdkRpcjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZEaXIgPSBub3JtYWxpemUocG9zaXRpb24pO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdVplbml0aDtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVNaWQ7XG4gICAgICAgIHVuaWZvcm0gdmVjMyB1SG9yaXpvbjtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVHcm91bmQ7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2RGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgZmxvYXQgaCA9IGNsYW1wKHZEaXIueSwgLTEuMCwgMS4wKTtcbiAgICAgICAgICB2ZWMzIGNvbDtcbiAgICAgICAgICBpZiAoaCA+PSAwLjApIHtcbiAgICAgICAgICAgIHZlYzMgbG93ID0gbWl4KHVIb3Jpem9uLCB1TWlkLCBzbW9vdGhzdGVwKDAuMCwgMC4yOCwgaCkpO1xuICAgICAgICAgICAgY29sID0gbWl4KGxvdywgdVplbml0aCwgc21vb3Roc3RlcCgwLjIyLCAwLjg1LCBoKSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGNvbCA9IG1peCh1SG9yaXpvbiwgdUdyb3VuZCwgcG93KG1heCgtaCwgMC4wMDAxKSwgMC40MikpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgMS4wKTtcbiAgICAgICAgICAjaW5jbHVkZSA8dG9uZW1hcHBpbmdfZnJhZ21lbnQ+XG4gICAgICAgICAgI2luY2x1ZGUgPGNvbG9yc3BhY2VfZnJhZ21lbnQ+XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgY29uc3Qgc2t5RG9tZSA9IG5ldyBUSFJFRS5NZXNoKHNreUdlbywgc2t5TWF0KTtcbiAgICB0aGlzLnNjZW5lLmFkZChza3lEb21lKTtcblxuICAgIC8vIFN1YnRsZSBob3Jpem9uLW1hdGNoZWQgZm9nIGZvciBkZXB0aCBsYXllcmluZ1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZygnIzVkNjE3YScsIDQyLCAxNjUpO1xuXG4gICAgLy8gQmFrZSBzb2Z0IHByb2NlZHVyYWwgZW52aXJvbm1lbnQgcmVmbGVjdGlvbiBtYXAgdmlhIFBNUkVNXG4gICAgY29uc3QgcG1yZW0gPSBuZXcgVEhSRUUuUE1SRU1HZW5lcmF0b3IocmVuZGVyZXIpO1xuICAgIGNvbnN0IGVudlNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgZW52U2NlbmUuYWRkKG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgyMCwgMTYsIDEyKSwgc2t5TWF0KSk7XG4gICAgdGhpcy5zY2VuZS5lbnZpcm9ubWVudCA9IHBtcmVtLmZyb21TY2VuZShlbnZTY2VuZSwgMC4wNCkudGV4dHVyZTtcbiAgICB0aGlzLnNjZW5lLmVudmlyb25tZW50SW50ZW5zaXR5ID0gMC41NTtcbiAgICBwbXJlbS5kaXNwb3NlKCk7XG5cbiAgICAvLyBCYWxhbmNlZCAzLXBvaW50IHdvcmxkIGxpZ2h0aW5nXG4gICAgY29uc3QgaGVtaSA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhhOGM4ZmYsIDB4M2IzNTUwLCAxLjI1KTtcbiAgICB0aGlzLnNjZW5lLmFkZChoZW1pKTtcblxuICAgIGNvbnN0IHN1biA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZmZlMGIyLCAyLjUpO1xuICAgIHN1bi5wb3NpdGlvbi5zZXQoMTgsIDMyLCAyMik7XG4gICAgc3VuLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIHN1bi5zaGFkb3cubWFwU2l6ZS5zZXQoMTAyNCwgMTAyNCk7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEuZmFyID0gOTA7XG4gICAgY29uc3QgZCA9IDI2O1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtZDtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5yaWdodCA9IGQ7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEudG9wID0gZDtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtZDtcbiAgICBzdW4uc2hhZG93LmJpYXMgPSAtMC4wMDA2O1xuICAgIHRoaXMuc2NlbmUuYWRkKHN1bik7XG5cbiAgICBjb25zdCByaW0gPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweDVlZWFkNCwgMC42NSk7XG4gICAgcmltLnBvc2l0aW9uLnNldCgtMjIsIDE0LCAtMTgpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQmFja2dyb3VuZFNreWxpbmUoKTogdm9pZCB7XG4gICAgLy8gU3R5bGl6ZWQgZGlzdGFudCAmIG1pZGdyb3VuZCB1cmJhbiB0b3dlcnMgZnJhbWluZyB0aGUgc2t5bGluZVxuICAgIGNvbnN0IGJnTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDI2MzQ0ZixcbiAgICAgIHJvdWdobmVzczogMC43MixcbiAgICAgIG1ldGFsbmVzczogMC4yNSxcbiAgICB9KTtcbiAgICBjb25zdCBtaWRNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiB0aGlzLmFzc2V0cy5mYWNhZGVUZXgsXG4gICAgICBjb2xvcjogMHg4ZGE0YzgsXG4gICAgICByb3VnaG5lc3M6IDAuNTUsXG4gICAgICBtZXRhbG5lc3M6IDAuMyxcbiAgICB9KTtcblxuICAgIGNvbnN0IHNlZWRQb3NpdGlvbnMgPSBbXG4gICAgICBbLTQyLCAtMjYsIDksIDQ0LCA5XSwgWy0zMCwgLTMyLCAxMSwgNTQsIDExXSwgWy0xNiwgLTM0LCAxMCwgNDgsIDEwXSxcbiAgICAgIFstMiwgLTM4LCAxMiwgNjIsIDEyXSwgWzE0LCAtMzQsIDEwLCA1MiwgMTBdLCBbMjgsIC0zMCwgMTEsIDU4LCAxMV0sXG4gICAgICBbNDIsIC0yNCwgOSwgNDYsIDldLCBbLTQ4LCAtMTAsIDEwLCAzOCwgMTBdLCBbNDgsIC04LCAxMCwgNDAsIDEwXSxcbiAgICAgIFstMzYsIC0xOCwgOCwgMzQsIDhdLCBbMzYsIC0xOCwgOCwgMzYsIDhdLCBbLTIyLCAtMjIsIDcsIDMyLCA3XSxcbiAgICAgIFsyMiwgLTIyLCA3LCAzNCwgN10sIFswLCAtMjQsIDksIDM2LCA5XSwgWy01NSwgLTM2LCAxNCwgNTIsIDE0XSxcbiAgICAgIFs1NSwgLTM2LCAxNCwgNTYsIDE0XSwgWy0xMCwgLTUyLCAxNiwgNzIsIDE2XSwgWzE4LCAtNTQsIDE1LCA2OCwgMTVdLFxuICAgIF07XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZWRQb3NpdGlvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IFt4LCB6LCB3LCBoLCBkXSA9IHNlZWRQb3NpdGlvbnNbaV07XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSh3LCBoLCBkKSxcbiAgICAgICAgaSA8IDEwID8gbWlkTWF0IDogYmdNYXRcbiAgICAgICk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldCh4LCBoICogMC41IC0gMzgsIHopO1xuICAgICAgbWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2t5bGluZUdyb3VwLmFkZChtZXNoKTtcblxuICAgICAgLy8gU3VidGxlIGdsb3dpbmcgcm9vZnRvcCBhbnRlbm5hIGJlYWNvbiBvbiB0YWxsIHRvd2Vyc1xuICAgICAgaWYgKGggPj0gNDYpIHtcbiAgICAgICAgY29uc3QgYmVhY29uID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgICAgbmV3IFRIUkVFLkJveEdlb21ldHJ5KHcgKiAwLjcyLCAwLjM1LCBkICogMC43MiksXG4gICAgICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IGkgJSAyID09PSAwID8gMHgzOGJkZjggOiAweGZiYmYyNCB9KVxuICAgICAgICApO1xuICAgICAgICBiZWFjb24ucG9zaXRpb24uc2V0KHgsIGggLSAzOCArIDAuMiwgeik7XG4gICAgICAgIHRoaXMuc2t5bGluZUdyb3VwLmFkZChiZWFjb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZGRDb21wbGV0ZWRTa3lsaW5lU3F1YXJlKGxldmVsSWQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIElsbHVtaW5hdGVzIGEgcGVybWFuZW50IGdsb3dpbmcgZ2VvbWV0cmljIHNxdWFyZSBpbiB0aGUgc2t5bGluZSBiYWNrZHJvcCFcbiAgICBjb25zdCBpZHggPSBsZXZlbElkIC0gMTtcbiAgICBjb25zdCB4ID0gLTI4ICsgKGlkeCAlIDYpICogMTEuMjtcbiAgICBjb25zdCB5ID0gNyArIE1hdGguZmxvb3IoaWR4IC8gNikgKiA3LjU7XG4gICAgY29uc3QgeiA9IC0yMiAtIChpZHggJSAzKSAqIDMuNTtcbiAgICBjb25zdCBzaXplID0gNC4yO1xuICAgIGNvbnN0IGNvbG9yID0gaWR4ICUgMyA9PT0gMCA/IDB4MzhiZGY4IDogaWR4ICUgMyA9PT0gMSA/IDB4ZmJiZjI0IDogMHgzNGQzOTk7XG5cbiAgICBjb25zdCBtYXQgPSBjcmVhdGVTcXVhcmVQcm9vZk1hdGVyaWFsKGNvbG9yLCA0KTtcbiAgICBtYXQudW5pZm9ybXMudU9wYWNpdHkudmFsdWUgPSAwLjIyO1xuICAgIGNvbnN0IHNxID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoc2l6ZSwgc2l6ZSksIG1hdCk7XG4gICAgc3EucG9zaXRpb24uc2V0KHgsIHksIHopO1xuICAgIHNxLnJvdGF0aW9uLnogPSAoKGlkeCAlIDQpIC0gMS41KSAqIDAuMDg7XG4gICAgdGhpcy5jb21wbGV0ZWRTcXVhcmVzR3JvdXAuYWRkKHNxKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUb3dlcih4OiBudW1iZXIsIHRvcFk6IG51bWJlciwgejogbnVtYmVyLCB3aWR0aDogbnVtYmVyLCBkZXB0aDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaGVpZ2h0ID0gMzg7XG4gICAgY29uc3QgYm9keSA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSh3aWR0aCwgaGVpZ2h0LCBkZXB0aCksIHRoaXMuZmFjYWRlTWF0KTtcbiAgICBib2R5LnBvc2l0aW9uLnNldCh4LCB0b3BZIC0gaGVpZ2h0ICogMC41IC0gMC4yMiwgeik7XG4gICAgYm9keS5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICBib2R5LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMubGV2ZWxHcm91cC5hZGQoYm9keSk7XG5cbiAgICBjb25zdCByb29mID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KHdpZHRoICsgMC4yOCwgMC4zNiwgZGVwdGggKyAwLjI4KSwgdGhpcy5yb29mTWF0KTtcbiAgICByb29mLnBvc2l0aW9uLnNldCh4LCB0b3BZIC0gMC4xNCwgeik7XG4gICAgcm9vZi5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmxldmVsR3JvdXAuYWRkKHJvb2YpO1xuXG4gICAgLy8gQXJjaGl0ZWN0dXJhbCBwYXJhcGV0IHRyaW0gYXJvdW5kIHJvb2YgZWRnZVxuICAgIGNvbnN0IHBIID0gMC40NTtcbiAgICBjb25zdCBwVCA9IDAuMjI7XG4gICAgY29uc3QgZnJvbnQgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkod2lkdGggKyAwLjI1LCBwSCwgcFQpLCB0aGlzLnBhcmFwZXRNYXQpO1xuICAgIGZyb250LnBvc2l0aW9uLnNldCh4LCB0b3BZICsgcEggKiAwLjUgLSAwLjA1LCB6ICsgZGVwdGggKiAwLjUpO1xuICAgIGNvbnN0IGJhY2sgPSBmcm9udC5jbG9uZSgpO1xuICAgIGJhY2sucG9zaXRpb24ueiA9IHogLSBkZXB0aCAqIDAuNTtcbiAgICBjb25zdCBsZWZ0ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KHBULCBwSCwgZGVwdGggKyAwLjI1KSwgdGhpcy5wYXJhcGV0TWF0KTtcbiAgICBsZWZ0LnBvc2l0aW9uLnNldCh4IC0gd2lkdGggKiAwLjUsIHRvcFkgKyBwSCAqIDAuNSAtIDAuMDUsIHopO1xuICAgIGNvbnN0IHJpZ2h0ID0gbGVmdC5jbG9uZSgpO1xuICAgIHJpZ2h0LnBvc2l0aW9uLnggPSB4ICsgd2lkdGggKiAwLjU7XG5cbiAgICB0aGlzLmxldmVsR3JvdXAuYWRkKGZyb250LCBiYWNrLCBsZWZ0LCByaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyTGV2ZWxHcm91cCgpOiB2b2lkIHtcbiAgICB3aGlsZSAodGhpcy5sZXZlbEdyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGNoaWxkID0gdGhpcy5sZXZlbEdyb3VwLmNoaWxkcmVuWzBdO1xuICAgICAgdGhpcy5sZXZlbEdyb3VwLnJlbW92ZShjaGlsZCk7XG4gICAgfVxuICAgIHRoaXMuYXJjTGluZXMgPSBbXTtcbiAgICB0aGlzLnJvdXRlQW5jaG9yUG9zaXRpb25zID0gW107XG4gICAgdGhpcy5yb3V0ZUhpZ2hsaWdodFJpbmcgPSBudWxsO1xuICAgIHRoaXMucmlnZ2VySW5zdGFuY2UgPSBudWxsO1xuICAgIHRoaXMuc3F1YXJlQU1hdCA9IG51bGw7XG4gICAgdGhpcy5zcXVhcmVCTWF0ID0gbnVsbDtcbiAgICB0aGlzLnNxdWFyZUNNYXQgPSBudWxsO1xuICAgIHRoaXMuaGFzQWN0aXZlSGF6YXJkID0gZmFsc2U7XG4gICAgdGhpcy5zcGFya0FjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3BhcmtPcmIudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3BhcmtMaWdodC5pbnRlbnNpdHkgPSAwO1xuICAgIHRoaXMuc25hcEFjdGl2ZSA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChsZXZlbDogTGV2ZWxDb25maWcsIHNlbGVjdGVkUm91dGVJbmRleDogbnVtYmVyKTogQ2FtZXJhRnJhbWluZyB7XG4gICAgdGhpcy5jbGVhckxldmVsR3JvdXAoKTtcbiAgICB0aGlzLmN1cnJlbnRMZXZlbCA9IGxldmVsO1xuXG4gICAgdGhpcy5jYWJsZUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5zcXVhcmVBR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnNxdWFyZUJHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuc3F1YXJlQ0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5sZXZlbEdyb3VwLmFkZCh0aGlzLmNhYmxlR3JvdXAsIHRoaXMuc3F1YXJlQUdyb3VwLCB0aGlzLnNxdWFyZUJHcm91cCwgdGhpcy5zcXVhcmVDR3JvdXApO1xuXG4gICAgaWYgKGxldmVsLnR5cGUgPT09ICczZC1ib3gtZGlhZ29uYWwnKSB7XG4gICAgICByZXR1cm4gdGhpcy5idWlsZENhcmdvQm94TGV2ZWwobGV2ZWwpO1xuICAgIH1cbiAgICBpZiAobGV2ZWwudHlwZSA9PT0gJ2NvbnZlcnNlLTkwJykge1xuICAgICAgcmV0dXJuIHRoaXMuYnVpbGRDb252ZXJzZUxldmVsKGxldmVsKTtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMuYnVpbGRSb29mdG9wWmlwbGluZUxldmVsKGxldmVsLCBzZWxlY3RlZFJvdXRlSW5kZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZVJpZ2dlcih4OiBudW1iZXIsIHk6IG51bWJlciwgejogbnVtYmVyLCB5YXc6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHJpZ2dlciA9IHRoaXMuYXNzZXRzLnJpZ2dlci5jbG9uZSh0cnVlKTtcbiAgICByaWdnZXIucG9zaXRpb24uc2V0KHgsIHksIHopO1xuICAgIHJpZ2dlci5yb3RhdGlvbi55ID0geWF3O1xuICAgIHJpZ2dlci5zY2FsZS5zZXRTY2FsYXIoMS4xNSk7XG4gICAgdGhpcy5sZXZlbEdyb3VwLmFkZChyaWdnZXIpO1xuICAgIHRoaXMucmlnZ2VySW5zdGFuY2UgPSByaWdnZXI7XG4gICAgdGhpcy5yaWdnZXJCYXNlWSA9IHk7XG5cbiAgICBjb25zdCBzaGFkb3cgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxLjMsIDEuMyksIHRoaXMuY29udGFjdFNoYWRvd01hdCk7XG4gICAgc2hhZG93LnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgc2hhZG93LnBvc2l0aW9uLnNldCh4LCB5ICsgMC4wMiwgeik7XG4gICAgdGhpcy5sZXZlbEdyb3VwLmFkZChzaGFkb3cpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFJvb2Z0b3BaaXBsaW5lTGV2ZWwobGV2ZWw6IExldmVsQ29uZmlnLCBzZWxlY3RlZFJvdXRlSW5kZXg6IG51bWJlcik6IENhbWVyYUZyYW1pbmcge1xuICAgIC8vIE5vcm1hbGl6ZSBsYXJnZSBkaW1lbnNpb25zIChlLmcuIGE9MjQpIGludG8gYSBjb21mb3J0YWJsZSB+MTItMTUgd29ybGQtdW5pdCBzcGFuXG4gICAgY29uc3QgbWF4RGltID0gTWF0aC5tYXgobGV2ZWwuYSwgbGV2ZWwuYiwgbGV2ZWwuYyk7XG4gICAgdGhpcy53b3JsZFNjYWxlID0gTWF0aC5taW4oMS4wLCAxMy41IC8gbWF4RGltKTtcblxuICAgIGNvbnN0IHJ1blcgPSBsZXZlbC5hICogdGhpcy53b3JsZFNjYWxlO1xuICAgIGNvbnN0IGRyb3BXID0gbGV2ZWwuYiAqIHRoaXMud29ybGRTY2FsZTtcblxuICAgIGNvbnN0IGxlZnRYID0gLXJ1blcgKiAwLjU7XG4gICAgY29uc3QgcmlnaHRYID0gcnVuVyAqIDAuNTtcbiAgICBjb25zdCBoaWdoUm9vZlkgPSBkcm9wVyAqIDAuNSArIDEuMDtcbiAgICBjb25zdCBsb3dSb29mWSA9IC1kcm9wVyAqIDAuNSArIDEuMDtcblxuICAgIC8vIExhdW5jaCB0b3dlciAobGVmdCwgdGFsbGVyKSAmIHRhcmdldCB0b3dlciAocmlnaHQsIGxvd2VyKVxuICAgIHRoaXMuYnVpbGRUb3dlcihsZWZ0WCAtIDIuNiwgaGlnaFJvb2ZZLCAwLCA1LjgsIDYuMik7XG4gICAgdGhpcy5idWlsZFRvd2VyKHJpZ2h0WCArIDIuNiwgbG93Um9vZlksIDAsIDUuOCwgNi4yKTtcblxuICAgIC8vIExhdW5jaCB3aW5jaCBhdCByb29mIGVkZ2VcbiAgICBjb25zdCB3aW5jaEwgPSB0aGlzLmFzc2V0cy53aW5jaC5jbG9uZSh0cnVlKTtcbiAgICB3aW5jaEwucG9zaXRpb24uc2V0KGxlZnRYLCBoaWdoUm9vZlksIDApO1xuICAgIHdpbmNoTC5yb3RhdGlvbi55ID0gTWF0aC5QSSAvIDI7XG4gICAgdGhpcy5sZXZlbEdyb3VwLmFkZCh3aW5jaEwpO1xuXG4gICAgLy8gUmlnZ2VyIHN0YW5kaW5nIGJlaGluZCBsYXVuY2ggd2luY2ggbG9va2luZyBhY3Jvc3MgdGhlIHNreWxpbmUgc3BhblxuICAgIHRoaXMucGxhY2VSaWdnZXIobGVmdFggLSAxLjksIGhpZ2hSb29mWSwgMS4xLCBNYXRoLlBJICogMC4zNik7XG5cbiAgICBjb25zdCBwdWxsZXlIID0gMS41MjtcbiAgICB0aGlzLnN0YXJ0QW5jaG9yLnNldChsZWZ0WCwgaGlnaFJvb2ZZICsgcHVsbGV5SCwgMCk7XG5cbiAgICAvLyBUYXJnZXQgYW5jaG9yKHMpXG4gICAgaWYgKGxldmVsLnJvdXRlcyAmJiBsZXZlbC5yb3V0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBsZXZlbC5yb3V0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgciA9IGxldmVsLnJvdXRlc1tpXTtcbiAgICAgICAgY29uc3QgYW5jaG9yWSA9IGxvd1Jvb2ZZICsgci55T2Zmc2V0O1xuICAgICAgICBjb25zdCB3ID0gdGhpcy5hc3NldHMud2luY2guY2xvbmUodHJ1ZSk7XG4gICAgICAgIHcucG9zaXRpb24uc2V0KHJpZ2h0WCwgYW5jaG9yWSwgMCk7XG4gICAgICAgIHcucm90YXRpb24ueSA9IC1NYXRoLlBJIC8gMjtcbiAgICAgICAgdGhpcy5sZXZlbEdyb3VwLmFkZCh3KTtcblxuICAgICAgICAvLyBJZiBsb3dlciBhbmNob3Igc2l0cyBiZWxvdyBtYWluIHJvb2YsIGFkZCBhIHN0ZWVsIGNhbnRpbGV2ZXIgcGxhdGZvcm1cbiAgICAgICAgaWYgKHIueU9mZnNldCA8IC0wLjIpIHtcbiAgICAgICAgICBjb25zdCBwbGF0ID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMi4yLCAwLjM1LCAyLjIpLFxuICAgICAgICAgICAgdGhpcy5wYXJhcGV0TWF0XG4gICAgICAgICAgKTtcbiAgICAgICAgICBwbGF0LnBvc2l0aW9uLnNldChyaWdodFggKyAwLjUsIGFuY2hvclkgLSAwLjE4LCAwKTtcbiAgICAgICAgICB0aGlzLmxldmVsR3JvdXAuYWRkKHBsYXQpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5yb3V0ZUFuY2hvclBvc2l0aW9ucy5wdXNoKG5ldyBUSFJFRS5WZWN0b3IzKHJpZ2h0WCwgYW5jaG9yWSArIHB1bGxleUgsIDApKTtcbiAgICAgIH1cblxuICAgICAgLy8gSGlnaGxpZ2h0IHJpbmcgYXJvdW5kIHNlbGVjdGVkIGFuY2hvclxuICAgICAgY29uc3QgcmluZ0dlbyA9IG5ldyBUSFJFRS5Ub3J1c0dlb21ldHJ5KDAuOTUsIDAuMDgsIDEwLCAyOCk7XG4gICAgICBjb25zdCByaW5nTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4MzhiZGY4IH0pO1xuICAgICAgdGhpcy5yb3V0ZUhpZ2hsaWdodFJpbmcgPSBuZXcgVEhSRUUuTWVzaChyaW5nR2VvLCByaW5nTWF0KTtcbiAgICAgIHRoaXMucm91dGVIaWdobGlnaHRSaW5nLnJvdGF0aW9uLnggPSBNYXRoLlBJIC8gMjtcbiAgICAgIHRoaXMubGV2ZWxHcm91cC5hZGQodGhpcy5yb3V0ZUhpZ2hsaWdodFJpbmcpO1xuXG4gICAgICBjb25zdCBzYWZlSWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oc2VsZWN0ZWRSb3V0ZUluZGV4LCB0aGlzLnJvdXRlQW5jaG9yUG9zaXRpb25zLmxlbmd0aCAtIDEpKTtcbiAgICAgIHRoaXMuZW5kQW5jaG9yLmNvcHkodGhpcy5yb3V0ZUFuY2hvclBvc2l0aW9uc1tzYWZlSWR4XSk7XG4gICAgICB0aGlzLnJvdXRlSGlnaGxpZ2h0UmluZy5wb3NpdGlvbi5zZXQodGhpcy5lbmRBbmNob3IueCwgdGhpcy5lbmRBbmNob3IueSAtIDEuMzUsIDApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB3aW5jaFIgPSB0aGlzLmFzc2V0cy53aW5jaC5jbG9uZSh0cnVlKTtcbiAgICAgIHdpbmNoUi5wb3NpdGlvbi5zZXQocmlnaHRYLCBsb3dSb29mWSwgMCk7XG4gICAgICB3aW5jaFIucm90YXRpb24ueSA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIHRoaXMubGV2ZWxHcm91cC5hZGQod2luY2hSKTtcbiAgICAgIHRoaXMuZW5kQW5jaG9yLnNldChyaWdodFgsIGxvd1Jvb2ZZICsgcHVsbGV5SCwgMCk7XG4gICAgfVxuXG4gICAgLy8gUmlnaHQtYW5nbGUgY29ybmVyIHNpdHMgZGlyZWN0bHkgYWJvdmUgdGFyZ2V0IGFuY2hvciBhdCBsYXVuY2ggaGVpZ2h0XG4gICAgdGhpcy5jb3JuZXJQb2ludC5zZXQodGhpcy5lbmRBbmNob3IueCwgdGhpcy5zdGFydEFuY2hvci55LCAwKTtcblxuICAgIC8vIFJpZ2h0LWFuZ2xlIGNvcm5lciBtYXJrZXIgKyBkYXNoZWQgYXJjaGl0ZWN0dXJhbCBtZWFzdXJlbWVudCBsZWdzIChhICYgYilcbiAgICB0aGlzLmJ1aWxkUmlnaHRUcmlhbmdsZUd1aWRlcyh0aGlzLnN0YXJ0QW5jaG9yLCB0aGlzLmNvcm5lclBvaW50LCB0aGlzLmVuZEFuY2hvcik7XG5cbiAgICAvLyBPcHRpb25hbCBsaXZlIGVsZWN0cmljYWwgcG93ZXItbGluZSBoYXphcmQgYmV0d2VlbiB0b3dlcnNcbiAgICBpZiAobGV2ZWwuaGFzSGF6YXJkICYmIGxldmVsLnJvdXRlcykge1xuICAgICAgdGhpcy5oYXNBY3RpdmVIYXphcmQgPSB0cnVlO1xuICAgICAgY29uc3QgaGF6YXJkUm91dGUgPSBsZXZlbC5yb3V0ZXMuZmluZCgocikgPT4gci5oaXRzSGF6YXJkKTtcbiAgICAgIGNvbnN0IG1pZFggPSAodGhpcy5zdGFydEFuY2hvci54ICsgdGhpcy5lbmRBbmNob3IueCkgKiAwLjU7XG4gICAgICBjb25zdCBoYXpZID1cbiAgICAgICAgKHRoaXMuc3RhcnRBbmNob3IueSArIChsb3dSb29mWSArIChoYXphcmRSb3V0ZT8ueU9mZnNldCA/PyAtMi4yKSArIHB1bGxleUgpKSAqIDAuNSAtIDAuMjU7XG5cbiAgICAgIC8vIFR3byBwb3dlciBweWxvbnMgZmxhbmtpbmcgZnJvbnQgJiBiYWNrIG9mIHRoZSBoYXphcmQgY29ycmlkb3JcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5hc3NldHMucHlsb24uY2xvbmUodHJ1ZSk7XG4gICAgICBwMS5wb3NpdGlvbi5zZXQobWlkWCwgaGF6WSAtIDMuMywgLTIuNSk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuYXNzZXRzLnB5bG9uLmNsb25lKHRydWUpO1xuICAgICAgcDIucG9zaXRpb24uc2V0KG1pZFgsIGhhelkgLSAzLjMsIDIuNSk7XG4gICAgICB0aGlzLmxldmVsR3JvdXAuYWRkKHAxLCBwMik7XG5cbiAgICAgIC8vIFB5bG9uIHN1cHBvcnQgcGlsbGFycyBleHRlbmRpbmcgZG93biBpbnRvIHNreWxpbmVcbiAgICAgIGNvbnN0IHBpbGxhck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDFlMjkzYiwgcm91Z2huZXNzOiAwLjcgfSk7XG4gICAgICBmb3IgKGNvbnN0IHB6IG9mIFstMi41LCAyLjVdKSB7XG4gICAgICAgIGNvbnN0IHBpbCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjIsIDI2LCAxLjIpLCBwaWxsYXJNYXQpO1xuICAgICAgICBwaWwucG9zaXRpb24uc2V0KG1pZFgsIGhhelkgLSAxNi4zLCBweik7XG4gICAgICAgIHRoaXMubGV2ZWxHcm91cC5hZGQocGlsKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5hcmNTdGFydC5zZXQobWlkWCwgaGF6WSArIDAuMTUsIC0yLjM1KTtcbiAgICAgIHRoaXMuYXJjRW5kLnNldChtaWRYLCBoYXpZICsgMC4xNSwgMi4zNSk7XG4gICAgICB0aGlzLmNyZWF0ZUVsZWN0cmljYWxBcmNzKCk7XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgaW5pdGlhbCB2aXN1YWwgc3F1YXJlcyAmIGNhYmxlXG4gICAgdGhpcy51cGRhdGVEeW5hbWljVmlzdWFscyhsZXZlbCwgbGV2ZWwuaW5pdGlhbEd1ZXNzLCBzZWxlY3RlZFJvdXRlSW5kZXgsICdpZGxlJyk7XG5cbiAgICBjb25zdCBjZW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygwLjQsIChoaWdoUm9vZlkgKyBsb3dSb29mWSkgKiAwLjUgKyAxLjgsIDApO1xuICAgIGNvbnN0IGNhbURpc3QgPSBNYXRoLm1heCgxOC41LCBtYXhEaW0gKiB0aGlzLndvcmxkU2NhbGUgKiAxLjYyKTtcbiAgICByZXR1cm4ge1xuICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKC0yLjYsIGNlbnRlci55ICsgMi44LCBjYW1EaXN0KSxcbiAgICAgIHRhcmdldDogY2VudGVyLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQ2FyZ29Cb3hMZXZlbChsZXZlbDogTGV2ZWxDb25maWcpOiBDYW1lcmFGcmFtaW5nIHtcbiAgICBjb25zdCBMID0gbGV2ZWwuYm94TCA/PyAzO1xuICAgIGNvbnN0IFcgPSBsZXZlbC5ib3hXID8/IDQ7XG4gICAgY29uc3QgSCA9IGxldmVsLmJveEggPz8gMTI7XG4gICAgY29uc3QgbWF4RGltID0gTWF0aC5tYXgoTCwgVywgSCk7XG4gICAgdGhpcy53b3JsZFNjYWxlID0gTWF0aC5taW4oMS4wLCA5LjAgLyBtYXhEaW0pO1xuXG4gICAgY29uc3Qgc0wgPSBMICogdGhpcy53b3JsZFNjYWxlO1xuICAgIGNvbnN0IHNXID0gVyAqIHRoaXMud29ybGRTY2FsZTtcbiAgICBjb25zdCBzSCA9IEggKiB0aGlzLndvcmxkU2NhbGU7XG5cbiAgICAvLyBMYXJnZSB3aWRlIGNhcmdvIHJvb2Z0b3AgZGVja1xuICAgIHRoaXMuYnVpbGRUb3dlcigwLCAwLCAwLCBNYXRoLm1heCgxNCwgc0wgKyA5KSwgTWF0aC5tYXgoMTIsIHNXICsgOCkpO1xuXG4gICAgLy8gUGxhY2UgM0QgY2FyZ28gZnJhbWUgc2NhbGVkIGNsZWFubHkgdG8gKHNMLCBzSCwgc1cpXG4gICAgY29uc3QgY2FyZ28gPSB0aGlzLmFzc2V0cy5jYXJnb0ZyYW1lLmNsb25lKHRydWUpO1xuICAgIGNhcmdvLnNjYWxlLnNldChzTCwgc0gsIHNXKTtcbiAgICBjYXJnby5wb3NpdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgdGhpcy5sZXZlbEdyb3VwLmFkZChjYXJnbyk7XG5cbiAgICAvLyBSaWdnZXIgaW5zcGVjdGluZyB0aGUgM0QgY2FyZ28gYm94IGZyb20gdGhlIGZyb250LWxlZnQgY29ybmVyXG4gICAgdGhpcy5wbGFjZVJpZ2dlcigtc0wgKiAwLjUgLSAyLjIsIDAsIHNXICogMC41ICsgMS40LCBNYXRoLlBJICogMC43Mik7XG5cbiAgICAvLyAzRCBTcGFjZSBEaWFnb25hbCBlbmRwb2ludHM6IGJvdHRvbS1mcm9udC1sZWZ0IHRvIHRvcC1iYWNrLXJpZ2h0XG4gICAgY29uc3QgcDAgPSBuZXcgVEhSRUUuVmVjdG9yMygtc0wgKiAwLjUsIDAuMTUsIHNXICogMC41KTtcbiAgICBjb25zdCBwRmxvb3JDb3JuZXIgPSBuZXcgVEhSRUUuVmVjdG9yMyhzTCAqIDAuNSwgMC4xNSwgc1cgKiAwLjUpO1xuICAgIGNvbnN0IHBGbG9vckRpYWdFbmQgPSBuZXcgVEhSRUUuVmVjdG9yMyhzTCAqIDAuNSwgMC4xNSwgLXNXICogMC41KTtcbiAgICBjb25zdCBwVG9wID0gbmV3IFRIUkVFLlZlY3RvcjMoc0wgKiAwLjUsIHNIIC0gMC4xLCAtc1cgKiAwLjUpO1xuXG4gICAgdGhpcy5zdGFydEFuY2hvci5jb3B5KHAwKTtcbiAgICB0aGlzLmNvcm5lclBvaW50LmNvcHkocEZsb29yRGlhZ0VuZCk7XG4gICAgdGhpcy5lbmRBbmNob3IuY29weShwVG9wKTtcblxuICAgIC8vIEdsb3dpbmcgZmxvb3IgZWRnZXMgbCAoY3lhbikgYW5kIHcgKHNreSBibHVlKSArIGZsb29yIGRpYWdvbmFsIGQgKGN5YW4pICsgdmVydGljYWwgcG9zdCBoIChhbWJlcilcbiAgICB0aGlzLmFkZEdsb3dpbmdSb2QocDAsIHBGbG9vckNvcm5lciwgMHgzOGJkZjgsIDAuMDYpO1xuICAgIHRoaXMuYWRkR2xvd2luZ1JvZChwRmxvb3JDb3JuZXIsIHBGbG9vckRpYWdFbmQsIDB4MGVhNWU5LCAwLjA2KTtcbiAgICB0aGlzLmFkZEdsb3dpbmdSb2QocDAsIHBGbG9vckRpYWdFbmQsIDB4MjJkM2VlLCAwLjA4NSk7IC8vIGZsb29yIGRpYWdvbmFsIGRcbiAgICB0aGlzLmFkZEdsb3dpbmdSb2QocEZsb29yRGlhZ0VuZCwgcFRvcCwgMHhmYmJmMjQsIDAuMDg1KTsgLy8gdmVydGljYWwgaGVpZ2h0IGhcblxuICAgIC8vIFRyYW5zbHVjZW50IGludGVybmFsIHJpZ2h0LXRyaWFuZ2xlIHBsYW5lIGNvbm5lY3RpbmcgKHAwLCBwRmxvb3JEaWFnRW5kLCBwVG9wKVxuICAgIGNvbnN0IHRyaUdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpLnNldEZyb21Qb2ludHMoW3AwLCBwRmxvb3JEaWFnRW5kLCBwVG9wXSk7XG4gICAgY29uc3QgdHJpTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDM4YmRmOCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC4xNCxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLmxldmVsR3JvdXAuYWRkKG5ldyBUSFJFRS5NZXNoKHRyaUdlbywgdHJpTWF0KSk7XG5cbiAgICB0aGlzLnVwZGF0ZUR5bmFtaWNWaXN1YWxzKGxldmVsLCBsZXZlbC5pbml0aWFsR3Vlc3MsIDAsICdpZGxlJyk7XG5cbiAgICBjb25zdCBjZW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCBzSCAqIDAuNSwgMCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHBvc2l0aW9uOiBuZXcgVEhSRUUuVmVjdG9yMygtc0wgKiAwLjg1IC0gNS41LCBzSCAqIDAuNjggKyAzLjIsIHNXICogMC45ICsgOS4yKSxcbiAgICAgIHRhcmdldDogY2VudGVyLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQ29udmVyc2VMZXZlbChsZXZlbDogTGV2ZWxDb25maWcpOiBDYW1lcmFGcmFtaW5nIHtcbiAgICBjb25zdCBtYXhEaW0gPSBNYXRoLm1heChsZXZlbC5hLCBsZXZlbC5iLCBsZXZlbC5jKTtcbiAgICB0aGlzLndvcmxkU2NhbGUgPSBNYXRoLm1pbigxLjAsIDEwLjUgLyBtYXhEaW0pO1xuICAgIGNvbnN0IGFXID0gbGV2ZWwuYSAqIHRoaXMud29ybGRTY2FsZTtcbiAgICBjb25zdCBiVyA9IGxldmVsLmIgKiB0aGlzLndvcmxkU2NhbGU7XG5cbiAgICB0aGlzLmJ1aWxkVG93ZXIoMCwgMCwgMCwgMTYsIDEyKTtcbiAgICB0aGlzLnBsYWNlUmlnZ2VyKC1hVyAqIDAuNSAtIDIuMywgMCwgMi4yLCBNYXRoLlBJICogMC42NSk7XG5cbiAgICAvLyBJZiBub3QgYSByaWdodCBhbmdsZSwgY29tcHV0ZSBhY3R1YWwgbGF3LW9mLWNvc2luZXMgYW5nbGUgc28gdGhlIGZyYW1lIHZpc2libHkgYmVuZHMhXG4gICAgbGV0IGFuZ2xlUmFkID0gTWF0aC5QSSAvIDI7XG4gICAgaWYgKCFsZXZlbC5pc1JpZ2h0QW5nbGUpIHtcbiAgICAgIGNvbnN0IGNvc0dhbW1hID0gKGxldmVsLmEgKiBsZXZlbC5hICsgbGV2ZWwuYiAqIGxldmVsLmIgLSBsZXZlbC5jICogbGV2ZWwuYykgLyAoMiAqIGxldmVsLmEgKiBsZXZlbC5iKTtcbiAgICAgIGFuZ2xlUmFkID0gTWF0aC5hY29zKE1hdGgubWF4KC0wLjk1LCBNYXRoLm1pbigwLjk1LCBjb3NHYW1tYSkpKTtcbiAgICB9XG5cbiAgICBjb25zdCBvcmlnaW4gPSBuZXcgVEhSRUUuVmVjdG9yMygtYVcgKiAwLjQ1LCAwLjQ1LCAwKTtcbiAgICBjb25zdCBlbmRBID0gbmV3IFRIUkVFLlZlY3RvcjMob3JpZ2luLnggKyBhVywgb3JpZ2luLnksIDApO1xuICAgIGNvbnN0IGVuZEIgPSBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgIG9yaWdpbi54ICsgTWF0aC5jb3MoYW5nbGVSYWQpICogYlcsXG4gICAgICBvcmlnaW4ueSArIE1hdGguc2luKGFuZ2xlUmFkKSAqIGJXLFxuICAgICAgMFxuICAgICk7XG5cbiAgICB0aGlzLnN0YXJ0QW5jaG9yLmNvcHkoZW5kQik7XG4gICAgdGhpcy5jb3JuZXJQb2ludC5jb3B5KG9yaWdpbik7XG4gICAgdGhpcy5lbmRBbmNob3IuY29weShlbmRBKTtcblxuICAgIC8vIFN0cnVjdHVyYWwgc3RlZWwgYmVhbXMgZm9yIHNpZGVzIGEsIGIsIGFuZCBkaWFnb25hbCBicmFjZSBjXG4gICAgdGhpcy5hZGRHbG93aW5nUm9kKG9yaWdpbiwgZW5kQSwgMHgzOGJkZjgsIDAuMTQpO1xuICAgIHRoaXMuYWRkR2xvd2luZ1JvZChvcmlnaW4sIGVuZEIsIDB4ZmJiZjI0LCAwLjE0KTtcbiAgICB0aGlzLmFkZEdsb3dpbmdSb2QoZW5kQiwgZW5kQSwgbGV2ZWwuaXNSaWdodEFuZ2xlID8gMHgzNGQzOTkgOiAweGZiNzE4NSwgMC4xNCk7XG5cbiAgICAvLyBBbmNob3IgZ3Vzc2V0IG5vZGVzXG4gICAgZm9yIChjb25zdCBwdCBvZiBbb3JpZ2luLCBlbmRBLCBlbmRCXSkge1xuICAgICAgY29uc3Qgbm9kZSA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC40MiwgMC40MiwgMC40MiksXG4gICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGY1OWUwYiwgbWV0YWxuZXNzOiAwLjQsIHJvdWdobmVzczogMC4zNSB9KVxuICAgICAgKTtcbiAgICAgIG5vZGUucG9zaXRpb24uY29weShwdCk7XG4gICAgICB0aGlzLmxldmVsR3JvdXAuYWRkKG5vZGUpO1xuICAgIH1cblxuICAgIC8vIEJ1aWxkIGFsbCAzIGdsb3dpbmcgcHJvb2Ygc3F1YXJlcyAoYV4yLCBiXjIsIGNeMikgZGlyZWN0bHkgb24gdGhlIGNvbnZlcnNlIGZyYW1lXG4gICAgdGhpcy5zcXVhcmVBTWF0ID0gY3JlYXRlU3F1YXJlUHJvb2ZNYXRlcmlhbCgweDM4YmRmOCwgbGV2ZWwuYSk7XG4gICAgdGhpcy5zcXVhcmVCTWF0ID0gY3JlYXRlU3F1YXJlUHJvb2ZNYXRlcmlhbCgweGZiYmYyNCwgbGV2ZWwuYik7XG4gICAgdGhpcy5zcXVhcmVDTWF0ID0gY3JlYXRlU3F1YXJlUHJvb2ZNYXRlcmlhbCgweDM0ZDM5OSwgbGV2ZWwuYyk7XG5cbiAgICAvLyBTcXVhcmUgb24gbGVnIGEgKGJlbG93IGhvcml6b250YWwgYmVhbSlcbiAgICBjb25zdCBzcUEgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeShhVywgYVcpLCB0aGlzLnNxdWFyZUFNYXQpO1xuICAgIHNxQS5wb3NpdGlvbi5zZXQob3JpZ2luLnggKyBhVyAqIDAuNSwgb3JpZ2luLnkgLSBhVyAqIDAuNSwgLTAuMDUpO1xuICAgIHRoaXMuc3F1YXJlQUdyb3VwLmFkZChzcUEpO1xuXG4gICAgLy8gU3F1YXJlIG9uIGxlZyBiIChsZWZ0L291dHdhcmQgb2YgYmVhbSBiKVxuICAgIGNvbnN0IGJEaXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpLnN1YlZlY3RvcnMoZW5kQiwgb3JpZ2luKS5ub3JtYWxpemUoKTtcbiAgICBjb25zdCBiT3V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoLWJEaXIueSwgYkRpci54LCAwKTtcbiAgICBjb25zdCBzcUIgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeShiVywgYlcpLCB0aGlzLnNxdWFyZUJNYXQpO1xuICAgIGNvbnN0IGJNaWQgPSBuZXcgVEhSRUUuVmVjdG9yMygpLmFkZFZlY3RvcnMob3JpZ2luLCBlbmRCKS5tdWx0aXBseVNjYWxhcigwLjUpO1xuICAgIHNxQi5wb3NpdGlvbi5jb3B5KGJNaWQpLmFkZFNjYWxlZFZlY3RvcihiT3V0LCBiVyAqIDAuNSk7XG4gICAgc3FCLnBvc2l0aW9uLnogPSAtMC4wNTtcbiAgICBzcUIucm90YXRpb24ueiA9IE1hdGguYXRhbjIoYkRpci55LCBiRGlyLngpO1xuICAgIHRoaXMuc3F1YXJlQkdyb3VwLmFkZChzcUIpO1xuXG4gICAgLy8gU3F1YXJlIG9uIGJyYWNlIGMgKG91dHdhcmQgZnJvbSBoeXBvdGVudXNlKVxuICAgIGNvbnN0IGNMZW4gPSBlbmRCLmRpc3RhbmNlVG8oZW5kQSk7XG4gICAgY29uc3QgY0RpciA9IG5ldyBUSFJFRS5WZWN0b3IzKCkuc3ViVmVjdG9ycyhlbmRBLCBlbmRCKS5ub3JtYWxpemUoKTtcbiAgICBjb25zdCBjT3V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoLWNEaXIueSwgY0Rpci54LCAwKTtcbiAgICBjb25zdCBzcUMgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeShjTGVuLCBjTGVuKSwgdGhpcy5zcXVhcmVDTWF0KTtcbiAgICBjb25zdCBjTWlkID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5hZGRWZWN0b3JzKGVuZEIsIGVuZEEpLm11bHRpcGx5U2NhbGFyKDAuNSk7XG4gICAgc3FDLnBvc2l0aW9uLmNvcHkoY01pZCkuYWRkU2NhbGVkVmVjdG9yKGNPdXQsIGNMZW4gKiAwLjUpO1xuICAgIHNxQy5wb3NpdGlvbi56ID0gLTAuMDU7XG4gICAgc3FDLnJvdGF0aW9uLnogPSBNYXRoLmF0YW4yKGNEaXIueSwgY0Rpci54KTtcbiAgICB0aGlzLnNxdWFyZUNHcm91cC5hZGQoc3FDKTtcblxuICAgIGNvbnN0IGNlbnRlciA9IG5ldyBUSFJFRS5WZWN0b3IzKDAuNCwgYlcgKiAwLjQ1ICsgMS4wLCAwKTtcbiAgICByZXR1cm4ge1xuICAgICAgcG9zaXRpb246IG5ldyBUSFJFRS5WZWN0b3IzKDAuMiwgY2VudGVyLnkgKyAxLjgsIDE2LjUpLFxuICAgICAgdGFyZ2V0OiBjZW50ZXIsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRSaWdodFRyaWFuZ2xlR3VpZGVzKGFTdGFydDogVEhSRUUuVmVjdG9yMywgY29ybmVyOiBUSFJFRS5WZWN0b3IzLCBiRW5kOiBUSFJFRS5WZWN0b3IzKTogdm9pZCB7XG4gICAgLy8gR2xvd2luZyBibHVlcHJpbnQgbGVncyBhIChob3Jpem9udGFsKSBhbmQgYiAodmVydGljYWwpXG4gICAgdGhpcy5hZGRHbG93aW5nUm9kKGFTdGFydCwgY29ybmVyLCAweDM4YmRmOCwgMC4wNjUpO1xuICAgIHRoaXMuYWRkR2xvd2luZ1JvZChjb3JuZXIsIGJFbmQsIDB4ZmJiZjI0LCAwLjA2NSk7XG5cbiAgICAvLyBSaWdodC1hbmdsZSA5MC1kZWdyZWUgc3F1YXJlIGNvcm5lciBtYXJrZXJcbiAgICBjb25zdCBtID0gMC43MjtcbiAgICBjb25zdCBwdHMgPSBbXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMyhjb3JuZXIueCAtIG0sIGNvcm5lci55LCAwLjA1KSxcbiAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKGNvcm5lci54IC0gbSwgY29ybmVyLnkgLSBtLCAwLjA1KSxcbiAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKGNvcm5lci54LCBjb3JuZXIueSAtIG0sIDAuMDUpLFxuICAgIF07XG4gICAgY29uc3QgbGluZUdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpLnNldEZyb21Qb2ludHMocHRzKTtcbiAgICBjb25zdCBsaW5lTWF0ID0gbmV3IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZmZmZmZmIH0pO1xuICAgIHRoaXMubGV2ZWxHcm91cC5hZGQobmV3IFRIUkVFLkxpbmUobGluZUdlbywgbGluZU1hdCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRHbG93aW5nUm9kKHAxOiBUSFJFRS5WZWN0b3IzLCBwMjogVEhSRUUuVmVjdG9yMywgY29sb3JIZXg6IG51bWJlciwgcmFkaXVzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0ID0gcDEuZGlzdGFuY2VUbyhwMik7XG4gICAgaWYgKGRpc3QgPCAwLjAwMSkgcmV0dXJuO1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KHJhZGl1cywgcmFkaXVzLCBkaXN0LCAxMCk7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBjb2xvckhleCxcbiAgICAgIGVtaXNzaXZlOiBjb2xvckhleCxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjc1LFxuICAgICAgcm91Z2huZXNzOiAwLjMsXG4gICAgICBtZXRhbG5lc3M6IDAuNSxcbiAgICB9KTtcbiAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgIG1lc2gucG9zaXRpb24uY29weShwMSkuYWRkKHAyKS5tdWx0aXBseVNjYWxhcigwLjUpO1xuICAgIG1lc2gucXVhdGVybmlvbi5zZXRGcm9tVW5pdFZlY3RvcnMoXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMygwLCAxLCAwKSxcbiAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKCkuc3ViVmVjdG9ycyhwMiwgcDEpLm5vcm1hbGl6ZSgpXG4gICAgKTtcbiAgICB0aGlzLmxldmVsR3JvdXAuYWRkKG1lc2gpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVFbGVjdHJpY2FsQXJjcygpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvcnMgPSBbMHhmNDNmOGUsIDB4ZmRhNGFmLCAweGU4NzlmOV07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHB0czogVEhSRUUuVmVjdG9yM1tdID0gW107XG4gICAgICBmb3IgKGxldCBrID0gMDsgayA8PSAxMjsgaysrKSB7XG4gICAgICAgIHB0cy5wdXNoKG5ldyBUSFJFRS5WZWN0b3IzKCkubGVycFZlY3RvcnModGhpcy5hcmNTdGFydCwgdGhpcy5hcmNFbmQsIGsgLyAxMikpO1xuICAgICAgfVxuICAgICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCkuc2V0RnJvbVBvaW50cyhwdHMpO1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKHsgY29sb3I6IGNvbG9yc1tpXSB9KTtcbiAgICAgIGNvbnN0IGxpbmUgPSBuZXcgVEhSRUUuTGluZShnZW8sIG1hdCk7XG4gICAgICB0aGlzLmxldmVsR3JvdXAuYWRkKGxpbmUpO1xuICAgICAgdGhpcy5hcmNMaW5lcy5wdXNoKGxpbmUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVEeW5hbWljVmlzdWFscyhcbiAgICBsZXZlbDogTGV2ZWxDb25maWcsXG4gICAgY3VycmVudFZhbHVlOiBudW1iZXIsXG4gICAgc2VsZWN0ZWRSb3V0ZUluZGV4OiBudW1iZXIsXG4gICAgc3RhdHVzOiAnaWRsZScgfCAndGVzdGluZycgfCAndGF1dCcgfCAnc25hcHBlZCcgfCAnc2xhY2snIHwgJ3phcHBlZCdcbiAgKTogdm9pZCB7XG4gICAgaWYgKGxldmVsLnR5cGUgPT09ICdjb252ZXJzZS05MCcpIHtcbiAgICAgIGlmICh0aGlzLnNxdWFyZUNNYXQpIHtcbiAgICAgICAgdGhpcy5zcXVhcmVDTWF0LnVuaWZvcm1zLnVQdWxzZS52YWx1ZSA9IHN0YXR1cyA9PT0gJ3RhdXQnID8gMC44IDogMC4wO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0YXJnZXQgYW5jaG9yIGlmIG11bHRpcGxlIHJvdXRlcyBleGlzdFxuICAgIGlmICh0aGlzLnJvdXRlQW5jaG9yUG9zaXRpb25zLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKHNlbGVjdGVkUm91dGVJbmRleCwgdGhpcy5yb3V0ZUFuY2hvclBvc2l0aW9ucy5sZW5ndGggLSAxKSk7XG4gICAgICB0aGlzLmVuZEFuY2hvci5jb3B5KHRoaXMucm91dGVBbmNob3JQb3NpdGlvbnNbaWR4XSk7XG4gICAgICBpZiAodGhpcy5yb3V0ZUhpZ2hsaWdodFJpbmcpIHtcbiAgICAgICAgdGhpcy5yb3V0ZUhpZ2hsaWdodFJpbmcucG9zaXRpb24uc2V0KHRoaXMuZW5kQW5jaG9yLngsIHRoaXMuZW5kQW5jaG9yLnkgLSAxLjM1LCAwKTtcbiAgICAgICAgY29uc3Qgcm91dGUgPSBsZXZlbC5yb3V0ZXM/LltpZHhdO1xuICAgICAgICAodGhpcy5yb3V0ZUhpZ2hsaWdodFJpbmcubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwpLmNvbG9yLnNldEhleChcbiAgICAgICAgICByb3V0ZT8uaGl0c0hhemFyZCA/IDB4ZjQzZjhlIDogMHgzOGJkZjhcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDbGVhciBwcmV2aW91cyBjYWJsZSAmIHNxdWFyZSBtZXNoZXNcbiAgICB3aGlsZSAodGhpcy5jYWJsZUdyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHRoaXMuY2FibGVHcm91cC5yZW1vdmUodGhpcy5jYWJsZUdyb3VwLmNoaWxkcmVuWzBdKTtcbiAgICB3aGlsZSAodGhpcy5zcXVhcmVBR3JvdXAuY2hpbGRyZW4ubGVuZ3RoID4gMCkgdGhpcy5zcXVhcmVBR3JvdXAucmVtb3ZlKHRoaXMuc3F1YXJlQUdyb3VwLmNoaWxkcmVuWzBdKTtcbiAgICB3aGlsZSAodGhpcy5zcXVhcmVCR3JvdXAuY2hpbGRyZW4ubGVuZ3RoID4gMCkgdGhpcy5zcXVhcmVCR3JvdXAucmVtb3ZlKHRoaXMuc3F1YXJlQkdyb3VwLmNoaWxkcmVuWzBdKTtcbiAgICB3aGlsZSAodGhpcy5zcXVhcmVDR3JvdXAuY2hpbGRyZW4ubGVuZ3RoID4gMCkgdGhpcy5zcXVhcmVDR3JvdXAucmVtb3ZlKHRoaXMuc3F1YXJlQ0dyb3VwLmNoaWxkcmVuWzBdKTtcblxuICAgIGNvbnN0IGRpZmYgPSBjdXJyZW50VmFsdWUgLSBsZXZlbC50YXJnZXRWYWx1ZTtcbiAgICBjb25zdCBpc0V4YWN0ID0gTWF0aC5hYnMoZGlmZikgPD0gbGV2ZWwudG9sZXJhbmNlO1xuICAgIGNvbnN0IGlzU2hvcnQgPSBkaWZmIDwgLWxldmVsLnRvbGVyYW5jZTtcblxuICAgIC8vIDEuIFJlbmRlciBnbG93aW5nIDNEIGdlb21ldHJpYyBzcXVhcmVzIChhXjIsIGJeMiwgY14yKVxuICAgIGlmIChsZXZlbC50eXBlID09PSAnM2QtYm94LWRpYWdvbmFsJykge1xuICAgICAgdGhpcy5yZWJ1aWxkQ2FyZ29TcXVhcmVzKGxldmVsLCBjdXJyZW50VmFsdWUsIGlzRXhhY3QsIGlzU2hvcnQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlYnVpbGRSb29mdG9wU3F1YXJlcyhsZXZlbCwgY3VycmVudFZhbHVlLCBpc0V4YWN0LCBpc1Nob3J0KTtcbiAgICB9XG5cbiAgICAvLyAyLiBSZW5kZXIgc3RlZWwgY2FibGUgKHRhdXQsIGRyb29waW5nIHNsYWNrIGNhdGVuYXJ5LCBzdHJhaW5lZCBzaG9ydCwgb3Igc25hcHBlZCByZWNvaWwpXG4gICAgdGhpcy5yZWJ1aWxkQ2FibGVNZXNoKGRpZmYsIGlzRXhhY3QsIGlzU2hvcnQsIHN0YXR1cyk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRSb29mdG9wU3F1YXJlcyhcbiAgICBsZXZlbDogTGV2ZWxDb25maWcsXG4gICAgY3VycmVudFZhbHVlOiBudW1iZXIsXG4gICAgaXNFeGFjdDogYm9vbGVhbixcbiAgICBpc1Nob3J0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGFMZW4gPSB0aGlzLnN0YXJ0QW5jaG9yLmRpc3RhbmNlVG8odGhpcy5jb3JuZXJQb2ludCk7XG4gICAgY29uc3QgYkxlbiA9IHRoaXMuY29ybmVyUG9pbnQuZGlzdGFuY2VUbyh0aGlzLmVuZEFuY2hvcik7XG4gICAgY29uc3QgY0xlbiA9IHRoaXMuc3RhcnRBbmNob3IuZGlzdGFuY2VUbyh0aGlzLmVuZEFuY2hvcik7XG5cbiAgICAvLyBLZWVwIHNxdWFyZSBzY2FsZXMgY29tcGFjdCBlbm91Z2ggdG8gc3RheSBjbGVhbmx5IGZyYW1lZCBpbiB2aWV3XG4gICAgY29uc3Qgc3FTY2FsZSA9IDAuNTg7XG4gICAgY29uc3QgYVNpemUgPSBhTGVuICogc3FTY2FsZTtcbiAgICBjb25zdCBiU2l6ZSA9IGJMZW4gKiBzcVNjYWxlO1xuICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMC40NSwgTWF0aC5taW4oMS41NSwgY3VycmVudFZhbHVlIC8gTWF0aC5tYXgoMC41LCBsZXZlbC50YXJnZXRWYWx1ZSkpKTtcbiAgICBjb25zdCBjU2l6ZSA9IGNMZW4gKiBzcVNjYWxlICogKGxldmVsLnR5cGUgPT09ICcyZC1oeXBvdGVudXNlJyA/IHJhdGlvIDogMS4wKTtcblxuICAgIGNvbnN0IGNDb2xvciA9IGlzRXhhY3QgPyAweDM0ZDM5OSA6IGlzU2hvcnQgPyAweGZiNzE4NSA6IDB4ZmI5MjNjO1xuICAgIGNvbnN0IGFDb2xvciA9IGxldmVsLnR5cGUgPT09ICcyZC1taXNzaW5nLWxlZy1hJyA/IGNDb2xvciA6IDB4MzhiZGY4O1xuICAgIGNvbnN0IGJDb2xvciA9IGxldmVsLnR5cGUgPT09ICcyZC1taXNzaW5nLWxlZy1iJyA/IGNDb2xvciA6IDB4ZmJiZjI0O1xuXG4gICAgdGhpcy5zcXVhcmVBTWF0ID0gY3JlYXRlU3F1YXJlUHJvb2ZNYXRlcmlhbChhQ29sb3IsIGxldmVsLmEpO1xuICAgIHRoaXMuc3F1YXJlQk1hdCA9IGNyZWF0ZVNxdWFyZVByb29mTWF0ZXJpYWwoYkNvbG9yLCBsZXZlbC5iKTtcbiAgICB0aGlzLnNxdWFyZUNNYXQgPSBjcmVhdGVTcXVhcmVQcm9vZk1hdGVyaWFsKGNDb2xvciwgTWF0aC5yb3VuZChjdXJyZW50VmFsdWUpKTtcblxuICAgIC8vIFNxdWFyZSBvbiBsZWcgYSAocmlzaW5nIGFib3ZlIGhvcml6b250YWwgbGVnKVxuICAgIGNvbnN0IHNxQSA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoXG4gICAgICAgIGFTaXplICogKGxldmVsLnR5cGUgPT09ICcyZC1taXNzaW5nLWxlZy1hJyA/IHJhdGlvIDogMSksXG4gICAgICAgIGFTaXplICogKGxldmVsLnR5cGUgPT09ICcyZC1taXNzaW5nLWxlZy1hJyA/IHJhdGlvIDogMSlcbiAgICAgICksXG4gICAgICB0aGlzLnNxdWFyZUFNYXRcbiAgICApO1xuICAgIHNxQS5wb3NpdGlvbi5zZXQoXG4gICAgICAodGhpcy5zdGFydEFuY2hvci54ICsgdGhpcy5jb3JuZXJQb2ludC54KSAqIDAuNSxcbiAgICAgIHRoaXMuc3RhcnRBbmNob3IueSArIGFTaXplICogMC41MixcbiAgICAgIC0wLjE1XG4gICAgKTtcbiAgICB0aGlzLnNxdWFyZUFHcm91cC5hZGQoc3FBKTtcblxuICAgIC8vIFNxdWFyZSBvbiBsZWcgYiAoZXh0ZW5kaW5nIHJpZ2h0IGZyb20gdmVydGljYWwgZHJvcClcbiAgICBjb25zdCBzcUIgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KFxuICAgICAgICBiU2l6ZSAqIChsZXZlbC50eXBlID09PSAnMmQtbWlzc2luZy1sZWctYicgPyByYXRpbyA6IDEpLFxuICAgICAgICBiU2l6ZSAqIChsZXZlbC50eXBlID09PSAnMmQtbWlzc2luZy1sZWctYicgPyByYXRpbyA6IDEpXG4gICAgICApLFxuICAgICAgdGhpcy5zcXVhcmVCTWF0XG4gICAgKTtcbiAgICBzcUIucG9zaXRpb24uc2V0KFxuICAgICAgdGhpcy5jb3JuZXJQb2ludC54ICsgYlNpemUgKiAwLjU0LFxuICAgICAgKHRoaXMuY29ybmVyUG9pbnQueSArIHRoaXMuZW5kQW5jaG9yLnkpICogMC41LFxuICAgICAgLTAuMTVcbiAgICApO1xuICAgIHRoaXMuc3F1YXJlQkdyb3VwLmFkZChzcUIpO1xuXG4gICAgLy8gU3F1YXJlIG9uIGh5cG90ZW51c2UgYyAoZXh0ZW5kaW5nIGRvd24tbGVmdCBwZXJwZW5kaWN1bGFyIHRvIHppcGxpbmUpXG4gICAgY29uc3QgZGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKHRoaXMuZW5kQW5jaG9yLCB0aGlzLnN0YXJ0QW5jaG9yKS5ub3JtYWxpemUoKTtcbiAgICBjb25zdCBvdXQgPSBuZXcgVEhSRUUuVmVjdG9yMygtZGlyLnksIGRpci54LCAwKTtcbiAgICBpZiAob3V0LnkgPiAwKSBvdXQubmVnYXRlKCk7IC8vIHBvaW50IG91dHdhcmQgYmVsb3cgdGhlIHppcGxpbmVcbiAgICBjb25zdCBtaWQgPSBuZXcgVEhSRUUuVmVjdG9yMygpLmFkZFZlY3RvcnModGhpcy5zdGFydEFuY2hvciwgdGhpcy5lbmRBbmNob3IpLm11bHRpcGx5U2NhbGFyKDAuNSk7XG4gICAgY29uc3Qgc3FDID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoY1NpemUsIGNTaXplKSwgdGhpcy5zcXVhcmVDTWF0KTtcbiAgICBzcUMucG9zaXRpb24uY29weShtaWQpLmFkZFNjYWxlZFZlY3RvcihvdXQsIGNTaXplICogMC41Mik7XG4gICAgc3FDLnBvc2l0aW9uLnogPSAtMC4xNTtcbiAgICBzcUMucm90YXRpb24ueiA9IE1hdGguYXRhbjIoZGlyLnksIGRpci54KTtcbiAgICB0aGlzLnNxdWFyZUNHcm91cC5hZGQoc3FDKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZENhcmdvU3F1YXJlcyhcbiAgICBsZXZlbDogTGV2ZWxDb25maWcsXG4gICAgY3VycmVudFZhbHVlOiBudW1iZXIsXG4gICAgaXNFeGFjdDogYm9vbGVhbixcbiAgICBpc1Nob3J0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRMZW4gPSB0aGlzLnN0YXJ0QW5jaG9yLmRpc3RhbmNlVG8odGhpcy5jb3JuZXJQb2ludCk7XG4gICAgY29uc3QgaExlbiA9IHRoaXMuY29ybmVyUG9pbnQuZGlzdGFuY2VUbyh0aGlzLmVuZEFuY2hvcik7XG4gICAgY29uc3QgRExlbiA9IHRoaXMuc3RhcnRBbmNob3IuZGlzdGFuY2VUbyh0aGlzLmVuZEFuY2hvcik7XG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1heCgwLjUsIE1hdGgubWluKDEuNDUsIGN1cnJlbnRWYWx1ZSAvIE1hdGgubWF4KDAuNSwgbGV2ZWwudGFyZ2V0VmFsdWUpKSk7XG5cbiAgICBjb25zdCBjQ29sb3IgPSBpc0V4YWN0ID8gMHgzNGQzOTkgOiBpc1Nob3J0ID8gMHhmYjcxODUgOiAweGZiOTIzYztcbiAgICB0aGlzLnNxdWFyZUFNYXQgPSBjcmVhdGVTcXVhcmVQcm9vZk1hdGVyaWFsKDB4MjJkM2VlLCBNYXRoLnJvdW5kKGxldmVsLmEpKTtcbiAgICB0aGlzLnNxdWFyZUJNYXQgPSBjcmVhdGVTcXVhcmVQcm9vZk1hdGVyaWFsKDB4ZmJiZjI0LCBsZXZlbC5iKTtcbiAgICB0aGlzLnNxdWFyZUNNYXQgPSBjcmVhdGVTcXVhcmVQcm9vZk1hdGVyaWFsKGNDb2xvciwgTWF0aC5yb3VuZChjdXJyZW50VmFsdWUpKTtcblxuICAgIC8vIEZsb29yIGRpYWdvbmFsIHNxdWFyZSBkXjIgcmVzdGluZyBmbGF0IG9uIGRlY2tcbiAgICBjb25zdCBzcUQgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeShkTGVuICogMC40NSwgZExlbiAqIDAuNDUpLCB0aGlzLnNxdWFyZUFNYXQpO1xuICAgIHNxRC5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIHNxRC5wb3NpdGlvbi5zZXQoMCwgMC4yLCAwKTtcbiAgICB0aGlzLnNxdWFyZUFHcm91cC5hZGQoc3FEKTtcblxuICAgIC8vIFZlcnRpY2FsIGhlaWdodCBzcXVhcmUgaF4yIGJlc2lkZSB0aGUgYm94XG4gICAgY29uc3Qgc3FIID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoaExlbiAqIDAuNDUsIGhMZW4gKiAwLjQ1KSwgdGhpcy5zcXVhcmVCTWF0KTtcbiAgICBzcUgucG9zaXRpb24uc2V0KHRoaXMuY29ybmVyUG9pbnQueCArIGhMZW4gKiAwLjI4LCBoTGVuICogMC41LCB0aGlzLmNvcm5lclBvaW50LnopO1xuICAgIHRoaXMuc3F1YXJlQkdyb3VwLmFkZChzcUgpO1xuXG4gICAgLy8gU3BhY2UgZGlhZ29uYWwgc3F1YXJlIEReMiBmbG9hdGluZyBjbGVhbmx5IGJlc2lkZSB0aGUgZGlhZ29uYWxcbiAgICBjb25zdCBzcUMgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KERMZW4gKiAwLjM2ICogcmF0aW8sIERMZW4gKiAwLjM2ICogcmF0aW8pLFxuICAgICAgdGhpcy5zcXVhcmVDTWF0XG4gICAgKTtcbiAgICBjb25zdCBtaWQgPSBuZXcgVEhSRUUuVmVjdG9yMygpLmFkZFZlY3RvcnModGhpcy5zdGFydEFuY2hvciwgdGhpcy5lbmRBbmNob3IpLm11bHRpcGx5U2NhbGFyKDAuNSk7XG4gICAgc3FDLnBvc2l0aW9uLnNldChtaWQueCAtIDIuNiwgbWlkLnkgKyAwLjUsIG1pZC56ICsgMC40KTtcbiAgICBzcUMucm90YXRpb24ueSA9IDAuMzI7XG4gICAgdGhpcy5zcXVhcmVDR3JvdXAuYWRkKHNxQyk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRDYWJsZU1lc2goXG4gICAgZGlmZjogbnVtYmVyLFxuICAgIGlzRXhhY3Q6IGJvb2xlYW4sXG4gICAgaXNTaG9ydDogYm9vbGVhbixcbiAgICBzdGF0dXM6ICdpZGxlJyB8ICd0ZXN0aW5nJyB8ICd0YXV0JyB8ICdzbmFwcGVkJyB8ICdzbGFjaycgfCAnemFwcGVkJ1xuICApOiB2b2lkIHtcbiAgICBpZiAoc3RhdHVzID09PSAnc25hcHBlZCcpIHtcbiAgICAgIC8vIFR3byByZWNvaWxpbmcgYnJva2VuIGNhYmxlIGhhbHZlcyFcbiAgICAgIGNvbnN0IHBNaWRMID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5sZXJwVmVjdG9ycyh0aGlzLnN0YXJ0QW5jaG9yLCB0aGlzLmVuZEFuY2hvciwgMC4zOCk7XG4gICAgICBwTWlkTC55IC09IDEuMjtcbiAgICAgIGNvbnN0IHBNaWRSID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5sZXJwVmVjdG9ycyh0aGlzLnN0YXJ0QW5jaG9yLCB0aGlzLmVuZEFuY2hvciwgMC42Nik7XG4gICAgICBwTWlkUi55IC09IDEuMDtcbiAgICAgIHRoaXMuYWRkQ2FibGVDdXJ2ZShbdGhpcy5zdGFydEFuY2hvciwgcE1pZExdLCAweGZiNzE4NSwgMC4wODUpO1xuICAgICAgdGhpcy5hZGRDYWJsZUN1cnZlKFt0aGlzLmVuZEFuY2hvciwgcE1pZFJdLCAweGZiNzE4NSwgMC4wODUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIHN0YXR1cyA9PT0gJ3RhdXQnXG4gICAgICAgID8gMHgzNGQzOTlcbiAgICAgICAgOiBzdGF0dXMgPT09ICd6YXBwZWQnXG4gICAgICAgICAgPyAweGY0M2Y4ZVxuICAgICAgICAgIDogaXNTaG9ydFxuICAgICAgICAgICAgPyAweGZiNzE4NVxuICAgICAgICAgICAgOiBpc0V4YWN0XG4gICAgICAgICAgICAgID8gMHg3ZGQzZmNcbiAgICAgICAgICAgICAgOiAweGZiOTIzYztcblxuICAgIC8vIENhdGVuYXJ5IHNhZyB3aGVuIGNhYmxlIGlzIGxvbmdlciB0aGFuIGV4YWN0IGxlbmd0aFxuICAgIGNvbnN0IHNhZ0Ftb3VudCA9XG4gICAgICBzdGF0dXMgPT09ICd0YXV0J1xuICAgICAgICA/IDBcbiAgICAgICAgOiBkaWZmID4gMFxuICAgICAgICAgID8gTWF0aC5taW4oNC44LCBkaWZmICogMC42MiArIChzdGF0dXMgPT09ICdzbGFjaycgPyAxLjEgOiAwKSlcbiAgICAgICAgICA6IDA7XG5cbiAgICBjb25zdCBwdHM6IFRIUkVFLlZlY3RvcjNbXSA9IFtdO1xuICAgIGNvbnN0IHNlZ3MgPSAyMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzZWdzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc2VncztcbiAgICAgIGNvbnN0IHAgPSBuZXcgVEhSRUUuVmVjdG9yMygpLmxlcnBWZWN0b3JzKHRoaXMuc3RhcnRBbmNob3IsIHRoaXMuZW5kQW5jaG9yLCB0KTtcbiAgICAgIGlmIChzYWdBbW91bnQgPiAwLjAxKSB7XG4gICAgICAgIHAueSAtPSBNYXRoLnNpbih0ICogTWF0aC5QSSkgKiBzYWdBbW91bnQ7XG4gICAgICB9IGVsc2UgaWYgKGlzU2hvcnQgJiYgc3RhdHVzID09PSAnaWRsZScpIHtcbiAgICAgICAgLy8gU2xpZ2h0IHRhdXQgdmlicmF0aW9uIHZpc3VhbCBjdWVcbiAgICAgICAgcC55ICs9IE1hdGguc2luKHQgKiBNYXRoLlBJICogNSkgKiAwLjAzO1xuICAgICAgfVxuICAgICAgcHRzLnB1c2gocCk7XG4gICAgfVxuXG4gICAgdGhpcy5hZGRDYWJsZUN1cnZlKHB0cywgY29sb3IsIHN0YXR1cyA9PT0gJ3RhdXQnID8gMC4xMSA6IDAuMDg1KTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkQ2FibGVDdXJ2ZShwb2ludHM6IFRIUkVFLlZlY3RvcjNbXSwgY29sb3JIZXg6IG51bWJlciwgcmFkaXVzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdXJ2ZSA9IG5ldyBUSFJFRS5DYXRtdWxsUm9tQ3VydmUzKHBvaW50cyk7XG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLlR1YmVHZW9tZXRyeShjdXJ2ZSwgMjQsIHJhZGl1cywgOCwgZmFsc2UpO1xuICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhlMmU4ZjAsXG4gICAgICBlbWlzc2l2ZTogY29sb3JIZXgsXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC45NSxcbiAgICAgIG1ldGFsbmVzczogMC44NSxcbiAgICAgIHJvdWdobmVzczogMC4yMixcbiAgICB9KTtcbiAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgIHRoaXMuY2FibGVHcm91cC5hZGQobWVzaCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckVuZXJneVNwYXJrWmlwKCk6IHZvaWQge1xuICAgIHRoaXMuc3BhcmtBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3BhcmtQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zcGFya09yYi52aXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLnNwYXJrT3JiLnBvc2l0aW9uLmNvcHkodGhpcy5zdGFydEFuY2hvcik7XG4gICAgdGhpcy5zcGFya0xpZ2h0LnBvc2l0aW9uLmNvcHkodGhpcy5zdGFydEFuY2hvcik7XG4gICAgdGhpcy5zcGFya0xpZ2h0LmNvbG9yLnNldEhleCgweDM0ZDM5OSk7XG4gICAgdGhpcy5zcGFya0xpZ2h0LmludGVuc2l0eSA9IDE2O1xuXG4gICAgaWYgKHRoaXMuc3F1YXJlQU1hdCkgdGhpcy5zcXVhcmVBTWF0LnVuaWZvcm1zLnVQdWxzZS52YWx1ZSA9IDAuNztcbiAgICBpZiAodGhpcy5zcXVhcmVCTWF0KSB0aGlzLnNxdWFyZUJNYXQudW5pZm9ybXMudVB1bHNlLnZhbHVlID0gMC43O1xuICAgIGlmICh0aGlzLnNxdWFyZUNNYXQpIHRoaXMuc3F1YXJlQ01hdC51bmlmb3Jtcy51UHVsc2UudmFsdWUgPSAxLjA7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclNuYXBTcGFya3MoZWxlY3RyaWMgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc25hcEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5zbmFwVGltZXIgPSAwLjg7XG4gICAgY29uc3Qgb3JpZ2luID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5sZXJwVmVjdG9ycyh0aGlzLnN0YXJ0QW5jaG9yLCB0aGlzLmVuZEFuY2hvciwgMC41KTtcbiAgICB0aGlzLnNwYXduQnVyc3Qob3JpZ2luLCAyNiwgZWxlY3RyaWMgPyB0aGlzLnBhcnRpY2xlTWF0RWxlY3RyaWMgOiB0aGlzLnBhcnRpY2xlTWF0SG90KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdChvcmlnaW46IFRIUkVFLlZlY3RvcjMsIGNvdW50OiBudW1iZXIsIG1hdDogVEhSRUUuTWF0ZXJpYWwpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IG0gPSBuZXcgVEhSRUUuTWVzaCh0aGlzLnBhcnRpY2xlR2VvLCBtYXQpO1xuICAgICAgbS5wb3NpdGlvbi5jb3B5KG9yaWdpbik7XG4gICAgICB0aGlzLmZ4R3JvdXAuYWRkKG0pO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIG1lc2g6IG0sXG4gICAgICAgIHZlbDogbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgICAgICBNYXRoLnJhbmRvbSgpICogNiArIDEuNSxcbiAgICAgICAgICAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA3XG4gICAgICAgICksXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRQbGF5ZXJQb3NpdGlvbigpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB6OiBudW1iZXIgfSB7XG4gICAgaWYgKCF0aGlzLnJpZ2dlckluc3RhbmNlKSByZXR1cm4geyB4OiAwLCB5OiAwLCB6OiAwIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IE51bWJlcih0aGlzLnJpZ2dlckluc3RhbmNlLnBvc2l0aW9uLngudG9GaXhlZCgyKSksXG4gICAgICB5OiBOdW1iZXIodGhpcy5yaWdnZXJJbnN0YW5jZS5wb3NpdGlvbi55LnRvRml4ZWQoMikpLFxuICAgICAgejogTnVtYmVyKHRoaXMucmlnZ2VySW5zdGFuY2UucG9zaXRpb24uei50b0ZpeGVkKDIpKSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIGlkbGUgbW90aW9uIG9uIHJpZ2dlciBjaGVja2luZyB0ZW5zaW9uIGdhdWdlXG4gICAgaWYgKHRoaXMucmlnZ2VySW5zdGFuY2UpIHtcbiAgICAgIHRoaXMucmlnZ2VySW5zdGFuY2UucG9zaXRpb24ueSA9IHRoaXMucmlnZ2VyQmFzZVkgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQpICogMC4wMjU7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZSBsaXZlIGVsZWN0cmljYWwgYXJjIGxpZ2h0bmluZyBib2x0c1xuICAgIGlmICh0aGlzLmhhc0FjdGl2ZUhhemFyZCAmJiB0aGlzLmFyY0xpbmVzLmxlbmd0aCA+IDApIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5hcmNMaW5lcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBsaW5lID0gdGhpcy5hcmNMaW5lc1tpXTtcbiAgICAgICAgY29uc3QgcG9zID0gbGluZS5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBwb3MuY291bnQ7IGsrKykge1xuICAgICAgICAgIGNvbnN0IHQgPSBrIC8gKHBvcy5jb3VudCAtIDEpO1xuICAgICAgICAgIGNvbnN0IHAgPSBuZXcgVEhSRUUuVmVjdG9yMygpLmxlcnBWZWN0b3JzKHRoaXMuYXJjU3RhcnQsIHRoaXMuYXJjRW5kLCB0KTtcbiAgICAgICAgICBpZiAoayA+IDAgJiYgayA8IHBvcy5jb3VudCAtIDEpIHtcbiAgICAgICAgICAgIGNvbnN0IGppdHRlciA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMyICsgayAqIDIuNyArIGkgKiAxLjkpICogMC4zNDtcbiAgICAgICAgICAgIGNvbnN0IGppdHRlclkgPSBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAyOCArIGsgKiAzLjEgKyBpKSAqIDAuMjg7XG4gICAgICAgICAgICBwLnggKz0gaml0dGVyO1xuICAgICAgICAgICAgcC55ICs9IGppdHRlclk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHBvcy5zZXRYWVooaywgcC54LCBwLnksIHAueik7XG4gICAgICAgIH1cbiAgICAgICAgcG9zLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlIGJyaWdodCBlbmVyZ3kgc3BhcmsgemlwcGluZyBlbmQtdG8tZW5kIGFsb25nIHN0ZWVsIGNhYmxlXG4gICAgaWYgKHRoaXMuc3BhcmtBY3RpdmUpIHtcbiAgICAgIHRoaXMuc3BhcmtQcm9ncmVzcyArPSBkdCAqIDEuMzU7XG4gICAgICBpZiAodGhpcy5zcGFya1Byb2dyZXNzID49IDEuMCkge1xuICAgICAgICB0aGlzLnNwYXJrUHJvZ3Jlc3MgPSAxLjA7XG4gICAgICAgIHRoaXMuc3BhcmtBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zcGFya09yYi52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3BhcmtMaWdodC5pbnRlbnNpdHkgPSAwO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5lbmRBbmNob3IsIDE4LCB0aGlzLnBhcnRpY2xlTWF0Q3lhbik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwb3MgPSBuZXcgVEhSRUUuVmVjdG9yMygpLmxlcnBWZWN0b3JzKFxuICAgICAgICAgIHRoaXMuc3RhcnRBbmNob3IsXG4gICAgICAgICAgdGhpcy5lbmRBbmNob3IsXG4gICAgICAgICAgdGhpcy5zcGFya1Byb2dyZXNzXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuc3BhcmtPcmIucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgICB0aGlzLnNwYXJrTGlnaHQucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgICBjb25zdCBzID0gMS4wICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNDApICogMC4yNTtcbiAgICAgICAgdGhpcy5zcGFya09yYi5zY2FsZS5zZXRTY2FsYXIocyk7XG5cbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjY1KSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBvcywgMSwgdGhpcy5wYXJ0aWNsZU1hdEN5YW4pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc25hcEFjdGl2ZSkge1xuICAgICAgdGhpcy5zbmFwVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zbmFwVGltZXIgPD0gMCkgdGhpcy5zbmFwQWN0aXZlID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNwYXJrIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5meEdyb3VwLnJlbW92ZShwLm1lc2gpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52ZWwueSAtPSAxNCAqIGR0O1xuICAgICAgcC5tZXNoLnBvc2l0aW9uLmFkZFNjYWxlZFZlY3RvcihwLnZlbCwgZHQpO1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCgwLjAxLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIHAubWVzaC5zY2FsZS5zZXRTY2FsYXIoc2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFB1bHNlIGNvbXBsZXRlZCBza3lsaW5lIHNxdWFyZXMgZ2VudGx5XG4gICAgdGhpcy5jb21wbGV0ZWRTcXVhcmVzR3JvdXAuY2hpbGRyZW4uZm9yRWFjaCgoY2hpbGQsIGlkeCkgPT4ge1xuICAgICAgaWYgKGNoaWxkIGluc3RhbmNlb2YgVEhSRUUuTWVzaCAmJiBjaGlsZC5tYXRlcmlhbCBpbnN0YW5jZW9mIFRIUkVFLlNoYWRlck1hdGVyaWFsKSB7XG4gICAgICAgIGNoaWxkLm1hdGVyaWFsLnVuaWZvcm1zLnVQdWxzZS52YWx1ZSA9IDAuMTUgKyAwLjE1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4wICsgaWR4KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTGV2ZWxDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblZhbHVlQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUm91dGVTZWxlY3Q6IChpZHg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25DdXRBbmRUZXN0OiAoKSA9PiB2b2lkO1xuICBvbkNvbnZlcnNlQW5zd2VyOiAoaXNSaWdodEFuZ2xlOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblJlc2V0Q2FtZXJhOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZERpc3RyaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kaXN0cmljdCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTcGFuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zcGFuJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMaXZlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGl2ZXMnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5IaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oaW50JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2FtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYW0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwcm9vZk1vZGVMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1tb2RlLWxhYmVsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHByb29mRm9ybXVsYVRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1mb3JtdWxhLXRhZycpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9vZlByb21wdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1wcm9tcHQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9vZkVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLWVxJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyTGVmdExibCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItbGVmdC1sYmwnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyUmlnaHRMYmwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLXJpZ2h0LWxibCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBiYXJBID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1hJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyQiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItYicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGJhckMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWMnKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJvdXRlUm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvdXRlLXJvdycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJvdXRlQnV0dG9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3V0ZS1idXR0b25zJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdHVuZVJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dW5lLXJvdycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGNvbnZlcnNlUm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnZlcnNlLXJvdycpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgc2xpZGVyVGFyZ2V0TGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXRhcmdldC1sYWJlbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxSZWFkb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1yZWFkb3V0JykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGxlbmd0aFNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZW5ndGgtc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBsZW5ndGhJbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZW5ndGgtaW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGJ0bkN1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY3V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSBhcyBIVE1MSGVhZGluZ0VsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEFjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYWN0aW9ucycpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgYWN0aXZlTGV2ZWw6IExldmVsQ29uZmlnIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBIdWRDYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25TdGFydCgpKTtcbiAgICB0aGlzLmJ0bkNhbS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVzZXRDYW1lcmEoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuYnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVMZXZlbCkgcmV0dXJuO1xuICAgICAgdGhpcy5zaG93TW9kYWwoJ0JsdWVwcmludCBNYXRoIEhpbnQnLCB0aGlzLmFjdGl2ZUxldmVsLmhpbnQsIFtcbiAgICAgICAgeyBsYWJlbDogJ0dvdCBJdCcsIHByaW1hcnk6IHRydWUsIG9uQ2xpY2s6ICgpID0+IHRoaXMuaGlkZU1vZGFsKCkgfSxcbiAgICAgIF0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sZW5ndGhTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBOdW1iZXIodGhpcy5sZW5ndGhTbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy5sZW5ndGhJbnB1dC52YWx1ZSA9IHZhbC50b0ZpeGVkKDEpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25WYWx1ZUNoYW5nZSh2YWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sZW5ndGhJbnB1dC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYWN0aXZlTGV2ZWwpIHJldHVybjtcbiAgICAgIGxldCB2YWwgPSBOdW1iZXIodGhpcy5sZW5ndGhJbnB1dC52YWx1ZSk7XG4gICAgICBpZiAoTnVtYmVyLmlzTmFOKHZhbCkpIHZhbCA9IHRoaXMuYWN0aXZlTGV2ZWwuaW5pdGlhbEd1ZXNzO1xuICAgICAgdmFsID0gTWF0aC5tYXgodGhpcy5hY3RpdmVMZXZlbC5taW5WYWwsIE1hdGgubWluKHRoaXMuYWN0aXZlTGV2ZWwubWF4VmFsLCB2YWwpKTtcbiAgICAgIHZhbCA9IE1hdGgucm91bmQodmFsICogMTApIC8gMTA7XG4gICAgICB0aGlzLmxlbmd0aFNsaWRlci52YWx1ZSA9IFN0cmluZyh2YWwpO1xuICAgICAgdGhpcy5sZW5ndGhJbnB1dC52YWx1ZSA9IHZhbC50b0ZpeGVkKDEpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25WYWx1ZUNoYW5nZSh2YWwpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc3RlcEFkanVzdCA9IChkZWx0YTogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYWN0aXZlTGV2ZWwpIHJldHVybjtcbiAgICAgIGNvbnN0IGN1ciA9IE51bWJlcih0aGlzLmxlbmd0aFNsaWRlci52YWx1ZSk7XG4gICAgICBjb25zdCBuZXh0ID0gTWF0aC5tYXgoXG4gICAgICAgIHRoaXMuYWN0aXZlTGV2ZWwubWluVmFsLFxuICAgICAgICBNYXRoLm1pbih0aGlzLmFjdGl2ZUxldmVsLm1heFZhbCwgTWF0aC5yb3VuZCgoY3VyICsgZGVsdGEpICogMTApIC8gMTApXG4gICAgICApO1xuICAgICAgdGhpcy5sZW5ndGhTbGlkZXIudmFsdWUgPSBTdHJpbmcobmV4dCk7XG4gICAgICB0aGlzLmxlbmd0aElucHV0LnZhbHVlID0gbmV4dC50b0ZpeGVkKDEpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25WYWx1ZUNoYW5nZShuZXh0KTtcbiAgICB9O1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kZWMtMScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHN0ZXBBZGp1c3QoLTEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRlYy0wMScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHN0ZXBBZGp1c3QoLTAuMSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taW5jLTAxJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc3RlcEFkanVzdCgwLjEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWluYy0xJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc3RlcEFkanVzdCgxKSk7XG5cbiAgICB0aGlzLmJ0bkN1dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uQ3V0QW5kVGVzdCgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnZlcnNlLXllcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnZlcnNlQW5zd2VyKHRydWUpXG4gICAgKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnZlcnNlLW5vJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT5cbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29udmVyc2VBbnN3ZXIoZmFsc2UpXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC5kYXRhc2V0LmdhdGUgPSAncmVhZHknO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU1RBUlQgUklHR0lORyc7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NyZWVuKG1vZGU6ICd0aXRsZScgfCAncGxheWluZycpOiB2b2lkIHtcbiAgICBpZiAobW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhdHMoc2NvcmU6IG51bWJlciwgbGl2ZXM6IG51bWJlciwgbWF4TGl2ZXM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIHRoaXMuaHVkTGl2ZXMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtYXhMaXZlczsgaSsrKSB7XG4gICAgICBjb25zdCBwaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBwaXAuY2xhc3NOYW1lID0gYGxpZmUtcGlwJHtpID49IGxpdmVzID8gJyBsb3N0JyA6ICcnfWA7XG4gICAgICB0aGlzLmh1ZExpdmVzLmFwcGVuZENoaWxkKHBpcCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChsZXZlbDogTGV2ZWxDb25maWcsIGxldmVsSWR4OiBudW1iZXIsIHRvdGFsTGV2ZWxzOiBudW1iZXIsIHNlbGVjdGVkUm91dGU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLmh1ZERpc3RyaWN0LnRleHRDb250ZW50ID0gbGV2ZWwuZGlzdHJpY3ROYW1lO1xuICAgIHRoaXMuaHVkU3Bhbi50ZXh0Q29udGVudCA9IGBTcGFuICR7bGV2ZWxJZHggKyAxfSAvICR7dG90YWxMZXZlbHN9YDtcbiAgICB0aGlzLnByb29mUHJvbXB0LnRleHRDb250ZW50ID0gbGV2ZWwucHJvbXB0O1xuICAgIHRoaXMuY2xlYXJGZWVkYmFjaygpO1xuXG4gICAgLy8gQ29uZmlndXJlIG1vZGUgYmFkZ2VzXG4gICAgaWYgKGxldmVsLnR5cGUgPT09ICcyZC1oeXBvdGVudXNlJykge1xuICAgICAgdGhpcy5wcm9vZk1vZGVMYWJlbC50ZXh0Q29udGVudCA9ICcyRCBIWVBPVEVOVVNFJztcbiAgICAgIHRoaXMucHJvb2ZGb3JtdWxhVGFnLnRleHRDb250ZW50ID0gJ2FcdTAwQjIgKyBiXHUwMEIyID0gY1x1MDBCMic7XG4gICAgICB0aGlzLnNsaWRlclRhcmdldExhYmVsLnRleHRDb250ZW50ID0gJ0N1dCBDYWJsZSBMZW5ndGggKGMpJztcbiAgICAgIHRoaXMuYnRuQ3V0LnRleHRDb250ZW50ID0gJ0NVVCAmIFRFU1QgQ0FCTEUnO1xuICAgIH0gZWxzZSBpZiAobGV2ZWwudHlwZSA9PT0gJzJkLW1pc3NpbmctbGVnLWInKSB7XG4gICAgICB0aGlzLnByb29mTW9kZUxhYmVsLnRleHRDb250ZW50ID0gJzJEIE1JU1NJTkcgRFJPUCAoYiknO1xuICAgICAgdGhpcy5wcm9vZkZvcm11bGFUYWcudGV4dENvbnRlbnQgPSAnYlx1MDBCMiA9IGNcdTAwQjIgXHUyMjEyIGFcdTAwQjInO1xuICAgICAgdGhpcy5zbGlkZXJUYXJnZXRMYWJlbC50ZXh0Q29udGVudCA9ICdWZXJ0aWNhbCBEcm9wIChiKSc7XG4gICAgICB0aGlzLmJ0bkN1dC50ZXh0Q29udGVudCA9ICdTRVQgJiBURVNUIERST1AnO1xuICAgIH0gZWxzZSBpZiAobGV2ZWwudHlwZSA9PT0gJzJkLW1pc3NpbmctbGVnLWEnKSB7XG4gICAgICB0aGlzLnByb29mTW9kZUxhYmVsLnRleHRDb250ZW50ID0gJzJEIE1JU1NJTkcgUlVOIChhKSc7XG4gICAgICB0aGlzLnByb29mRm9ybXVsYVRhZy50ZXh0Q29udGVudCA9ICdhXHUwMEIyID0gY1x1MDBCMiBcdTIyMTIgYlx1MDBCMic7XG4gICAgICB0aGlzLnNsaWRlclRhcmdldExhYmVsLnRleHRDb250ZW50ID0gJ0hvcml6b250YWwgUnVuIChhKSc7XG4gICAgICB0aGlzLmJ0bkN1dC50ZXh0Q29udGVudCA9ICdTRVQgJiBURVNUIFJVTic7XG4gICAgfSBlbHNlIGlmIChsZXZlbC50eXBlID09PSAnM2QtYm94LWRpYWdvbmFsJykge1xuICAgICAgdGhpcy5wcm9vZk1vZGVMYWJlbC50ZXh0Q29udGVudCA9ICczRCBDQVJHTyBESUFHT05BTCc7XG4gICAgICB0aGlzLnByb29mRm9ybXVsYVRhZy50ZXh0Q29udGVudCA9ICdEXHUwMEIyID0gbFx1MDBCMiArIHdcdTAwQjIgKyBoXHUwMEIyJztcbiAgICAgIHRoaXMuc2xpZGVyVGFyZ2V0TGFiZWwudGV4dENvbnRlbnQgPSAnM0QgQnJhY2UgTGVuZ3RoIChEKSc7XG4gICAgICB0aGlzLmJ0bkN1dC50ZXh0Q29udGVudCA9ICdDVVQgJiBURVNUIEJSQUNFJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wcm9vZk1vZGVMYWJlbC50ZXh0Q29udGVudCA9ICdQWVRIQUdPUkVBTiBDT05WRVJTRSc7XG4gICAgICB0aGlzLnByb29mRm9ybXVsYVRhZy50ZXh0Q29udGVudCA9ICdhXHUwMEIyICsgYlx1MDBCMiA/PSBjXHUwMEIyJztcbiAgICB9XG5cbiAgICAvLyBSb3V0ZSBzZWxlY3RvciBmb3IgcG93ZXItbGluZSBoYXphcmRzXG4gICAgaWYgKGxldmVsLnJvdXRlcyAmJiBsZXZlbC5yb3V0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5yb3V0ZVJvdy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucmVuZGVyUm91dGVCdXR0b25zKGxldmVsLCBzZWxlY3RlZFJvdXRlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yb3V0ZVJvdy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucm91dGVCdXR0b25zLmlubmVySFRNTCA9ICcnO1xuICAgIH1cblxuICAgIC8vIENvbnZlcnNlIHZzIG51bWVyaWMgc2xpZGVyIGNvbnRyb2xzXG4gICAgaWYgKGxldmVsLnR5cGUgPT09ICdjb252ZXJzZS05MCcpIHtcbiAgICAgIHRoaXMudHVuZVJvdy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29udmVyc2VSb3cuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHVuZVJvdy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29udmVyc2VSb3cuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmxlbmd0aFNsaWRlci5taW4gPSBTdHJpbmcobGV2ZWwubWluVmFsKTtcbiAgICAgIHRoaXMubGVuZ3RoU2xpZGVyLm1heCA9IFN0cmluZyhsZXZlbC5tYXhWYWwpO1xuICAgICAgdGhpcy5sZW5ndGhTbGlkZXIuc3RlcCA9IFN0cmluZyhsZXZlbC5zdGVwKTtcbiAgICAgIHRoaXMubGVuZ3RoU2xpZGVyLnZhbHVlID0gU3RyaW5nKGxldmVsLmluaXRpYWxHdWVzcyk7XG4gICAgICB0aGlzLmxlbmd0aElucHV0Lm1pbiA9IFN0cmluZyhsZXZlbC5taW5WYWwpO1xuICAgICAgdGhpcy5sZW5ndGhJbnB1dC5tYXggPSBTdHJpbmcobGV2ZWwubWF4VmFsKTtcbiAgICAgIHRoaXMubGVuZ3RoSW5wdXQudmFsdWUgPSBsZXZlbC5pbml0aWFsR3Vlc3MudG9GaXhlZCgxKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVByb29mRGlzcGxheShsZXZlbCwgbGV2ZWwuaW5pdGlhbEd1ZXNzKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJSb3V0ZUJ1dHRvbnMobGV2ZWw6IExldmVsQ29uZmlnLCBzZWxlY3RlZElkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCFsZXZlbC5yb3V0ZXMpIHJldHVybjtcbiAgICB0aGlzLnJvdXRlQnV0dG9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBsZXZlbC5yb3V0ZXMuZm9yRWFjaCgocm91dGUsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGJ0bi1yb3V0ZSR7aWR4ID09PSBzZWxlY3RlZElkeCA/ICcgYWN0aXZlJyA6ICcnfSR7cm91dGUuaGl0c0hhemFyZCA/ICcgZGFuZ2VyLWhpbnQnIDogJyd9YDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHJvdXRlLmxhYmVsO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Sb3V0ZVNlbGVjdChpZHgpKTtcbiAgICAgIHRoaXMucm91dGVCdXR0b25zLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0Q29udHJvbFZhbHVlKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5sZW5ndGhTbGlkZXIudmFsdWUgPSBTdHJpbmcodmFsKTtcbiAgICB0aGlzLmxlbmd0aElucHV0LnZhbHVlID0gdmFsLnRvRml4ZWQoMSk7XG4gICAgaWYgKHRoaXMuYWN0aXZlTGV2ZWwpIHtcbiAgICAgIHRoaXMudXBkYXRlUHJvb2ZEaXNwbGF5KHRoaXMuYWN0aXZlTGV2ZWwsIHZhbCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZVByb29mRGlzcGxheShsZXZlbDogTGV2ZWxDb25maWcsIGN1cnJlbnRWYWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52YWxSZWFkb3V0LnRleHRDb250ZW50ID0gYCR7Y3VycmVudFZhbHVlLnRvRml4ZWQoMSl9IG1gO1xuXG4gICAgY29uc3QgZm10ID0gKG46IG51bWJlcikgPT4gKE51bWJlci5pc0ludGVnZXIobikgPyBTdHJpbmcobikgOiBuLnRvRml4ZWQoMSkpO1xuXG4gICAgbGV0IGxlZnRBMiA9IGxldmVsLmEgKiBsZXZlbC5hO1xuICAgIGxldCBsZWZ0QjIgPSBsZXZlbC5iICogbGV2ZWwuYjtcbiAgICBsZXQgcmlnaHRDMiA9IGN1cnJlbnRWYWx1ZSAqIGN1cnJlbnRWYWx1ZTtcblxuICAgIGlmIChsZXZlbC50eXBlID09PSAnMmQtaHlwb3RlbnVzZScpIHtcbiAgICAgIHRoaXMuYmFyTGVmdExibC50ZXh0Q29udGVudCA9ICdhXHUwMEIyK2JcdTAwQjInO1xuICAgICAgdGhpcy5iYXJSaWdodExibC50ZXh0Q29udGVudCA9ICdjXHUwMEIyJztcbiAgICAgIHRoaXMucHJvb2ZFcS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJlcS1saW5lXCI+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1jeWFuKVwiPmEgPSAke2ZtdChsZXZlbC5hKX0gbSAoYVx1MDBCMiA9ICR7Zm10KGxlZnRBMil9KTwvc3Bhbj48c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWFtYmVyKVwiPmIgPSAke2ZtdChsZXZlbC5iKX0gbSAoYlx1MDBCMiA9ICR7Zm10KGxlZnRCMil9KTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVxLWxpbmVcIj48c3Bhbj5hXHUwMEIyICsgYlx1MDBCMiA9IDxiPiR7Zm10KGxlZnRBMiArIGxlZnRCMil9PC9iPjwvc3Bhbj48c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQpXCI+WW91ciBjXHUwMEIyID0gPGI+JHtmbXQocmlnaHRDMil9PC9iPjwvc3Bhbj48L2Rpdj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIGlmIChsZXZlbC50eXBlID09PSAnMmQtbWlzc2luZy1sZWctYicpIHtcbiAgICAgIGxlZnRBMiA9IGxldmVsLmEgKiBsZXZlbC5hO1xuICAgICAgbGVmdEIyID0gY3VycmVudFZhbHVlICogY3VycmVudFZhbHVlO1xuICAgICAgcmlnaHRDMiA9IGxldmVsLmMgKiBsZXZlbC5jO1xuICAgICAgdGhpcy5iYXJMZWZ0TGJsLnRleHRDb250ZW50ID0gJ2FcdTAwQjIrYlx1MDBCMic7XG4gICAgICB0aGlzLmJhclJpZ2h0TGJsLnRleHRDb250ZW50ID0gJ2NcdTAwQjInO1xuICAgICAgdGhpcy5wcm9vZkVxLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImVxLWxpbmVcIj48c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pXCI+YSA9ICR7Zm10KGxldmVsLmEpfSBtIChhXHUwMEIyID0gJHtmbXQobGVmdEEyKX0pPC9zcGFuPjxzcGFuIHN0eWxlPVwiY29sb3I6dmFyKC0tZW1lcmFsZClcIj5jID0gJHtmbXQobGV2ZWwuYyl9IG0gKGNcdTAwQjIgPSAke2ZtdChyaWdodEMyKX0pPC9zcGFuPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXEtbGluZVwiPjxzcGFuPmFcdTAwQjIgKyB5b3VyIGJcdTAwQjIgPSA8Yj4ke2ZtdChsZWZ0QTIgKyBsZWZ0QjIpfTwvYj48L3NwYW4+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcilcIj5OZWVkIGJcdTAwQjIgPSAke2ZtdChyaWdodEMyIC0gbGVmdEEyKX08L3NwYW4+PC9kaXY+XG4gICAgICBgO1xuICAgIH0gZWxzZSBpZiAobGV2ZWwudHlwZSA9PT0gJzJkLW1pc3NpbmctbGVnLWEnKSB7XG4gICAgICBsZWZ0QTIgPSBjdXJyZW50VmFsdWUgKiBjdXJyZW50VmFsdWU7XG4gICAgICBsZWZ0QjIgPSBsZXZlbC5iICogbGV2ZWwuYjtcbiAgICAgIHJpZ2h0QzIgPSBsZXZlbC5jICogbGV2ZWwuYztcbiAgICAgIHRoaXMuYmFyTGVmdExibC50ZXh0Q29udGVudCA9ICdhXHUwMEIyK2JcdTAwQjInO1xuICAgICAgdGhpcy5iYXJSaWdodExibC50ZXh0Q29udGVudCA9ICdjXHUwMEIyJztcbiAgICAgIHRoaXMucHJvb2ZFcS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJlcS1saW5lXCI+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcilcIj5iID0gJHtmbXQobGV2ZWwuYil9IG0gKGJcdTAwQjIgPSAke2ZtdChsZWZ0QjIpfSk8L3NwYW4+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkKVwiPmMgPSAke2ZtdChsZXZlbC5jKX0gbSAoY1x1MDBCMiA9ICR7Zm10KHJpZ2h0QzIpfSk8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJlcS1saW5lXCI+PHNwYW4+eW91ciBhXHUwMEIyICsgYlx1MDBCMiA9IDxiPiR7Zm10KGxlZnRBMiArIGxlZnRCMil9PC9iPjwvc3Bhbj48c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pXCI+TmVlZCBhXHUwMEIyID0gJHtmbXQocmlnaHRDMiAtIGxlZnRCMil9PC9zcGFuPjwvZGl2PlxuICAgICAgYDtcbiAgICB9IGVsc2UgaWYgKGxldmVsLnR5cGUgPT09ICczZC1ib3gtZGlhZ29uYWwnKSB7XG4gICAgICBjb25zdCBsID0gbGV2ZWwuYm94TCA/PyAzO1xuICAgICAgY29uc3QgdyA9IGxldmVsLmJveFcgPz8gNDtcbiAgICAgIGNvbnN0IGggPSBsZXZlbC5ib3hIID8/IDEyO1xuICAgICAgbGVmdEEyID0gbCAqIGwgKyB3ICogdztcbiAgICAgIGxlZnRCMiA9IGggKiBoO1xuICAgICAgcmlnaHRDMiA9IGN1cnJlbnRWYWx1ZSAqIGN1cnJlbnRWYWx1ZTtcbiAgICAgIHRoaXMuYmFyTGVmdExibC50ZXh0Q29udGVudCA9ICdkXHUwMEIyK2hcdTAwQjInO1xuICAgICAgdGhpcy5iYXJSaWdodExibC50ZXh0Q29udGVudCA9ICdEXHUwMEIyJztcbiAgICAgIHRoaXMucHJvb2ZFcS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJlcS1saW5lXCI+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1jeWFuKVwiPmw9JHtsfSwgdz0ke3d9IChkXHUwMEIyPSR7bCAqIGwgKyB3ICogd30pPC9zcGFuPjxzcGFuIHN0eWxlPVwiY29sb3I6dmFyKC0tYW1iZXIpXCI+aD0ke2h9IChoXHUwMEIyPSR7aCAqIGh9KTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVxLWxpbmVcIj48c3Bhbj5sXHUwMEIyK3dcdTAwQjIraFx1MDBCMiA9IDxiPiR7bGVmdEEyICsgbGVmdEIyfTwvYj48L3NwYW4+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkKVwiPllvdXIgRFx1MDBCMiA9IDxiPiR7Zm10KHJpZ2h0QzIpfTwvYj48L3NwYW4+PC9kaXY+XG4gICAgICBgO1xuICAgIH0gZWxzZSB7XG4gICAgICBsZWZ0QTIgPSBsZXZlbC5hICogbGV2ZWwuYTtcbiAgICAgIGxlZnRCMiA9IGxldmVsLmIgKiBsZXZlbC5iO1xuICAgICAgcmlnaHRDMiA9IGxldmVsLmMgKiBsZXZlbC5jO1xuICAgICAgdGhpcy5iYXJMZWZ0TGJsLnRleHRDb250ZW50ID0gJ2FcdTAwQjIrYlx1MDBCMic7XG4gICAgICB0aGlzLmJhclJpZ2h0TGJsLnRleHRDb250ZW50ID0gJ2NcdTAwQjInO1xuICAgICAgdGhpcy5wcm9vZkVxLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImVxLWxpbmVcIj48c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pXCI+YT0ke2xldmVsLmF9IChhXHUwMEIyPSR7bGVmdEEyfSk8L3NwYW4+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcilcIj5iPSR7bGV2ZWwuYn0gKGJcdTAwQjI9JHtsZWZ0QjJ9KTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVxLWxpbmVcIj48c3Bhbj5hXHUwMEIyICsgYlx1MDBCMiA9IDxiPiR7bGVmdEEyICsgbGVmdEIyfTwvYj48L3NwYW4+PHNwYW4gc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkKVwiPkJyYWNlIGM9JHtsZXZlbC5jfSAoY1x1MDBCMj08Yj4ke3JpZ2h0QzJ9PC9iPik8L3NwYW4+PC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB2aXN1YWwgc3F1YXJlLWFyZWEgcHJvb2YgY29tcGFyaXNvbiBiYXJzXG4gICAgY29uc3QgbWF4QXJlYSA9IE1hdGgubWF4KGxlZnRBMiArIGxlZnRCMiwgcmlnaHRDMiwgMSkgKiAxLjA4O1xuICAgIHRoaXMuYmFyQS5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgKGxlZnRBMiAvIG1heEFyZWEpICogMTAwKX0lYDtcbiAgICB0aGlzLmJhckIuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIChsZWZ0QjIgLyBtYXhBcmVhKSAqIDEwMCl9JWA7XG4gICAgdGhpcy5iYXJDLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCAocmlnaHRDMiAvIG1heEFyZWEpICogMTAwKX0lYDtcblxuICAgIHRoaXMuYmFyQy5jbGFzc0xpc3QucmVtb3ZlKCdzaG9ydCcsICdsb25nJyk7XG4gICAgY29uc3QgZGlmZiA9IGN1cnJlbnRWYWx1ZSAtIGxldmVsLnRhcmdldFZhbHVlO1xuICAgIGlmIChsZXZlbC50eXBlICE9PSAnY29udmVyc2UtOTAnKSB7XG4gICAgICBpZiAoZGlmZiA8IC1sZXZlbC50b2xlcmFuY2UpIHRoaXMuYmFyQy5jbGFzc0xpc3QuYWRkKCdzaG9ydCcpO1xuICAgICAgZWxzZSBpZiAoZGlmZiA+IGxldmVsLnRvbGVyYW5jZSkgdGhpcy5iYXJDLmNsYXNzTGlzdC5hZGQoJ2xvbmcnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKHRleHQ6IHN0cmluZywgdG9uZTogJ29rJyB8ICdlcnInIHwgJ3dhcm4nKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc05hbWUgPSB0b25lO1xuICB9XG5cbiAgcHVibGljIGNsZWFyRmVlZGJhY2soKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc05hbWUgPSAnaGlkZGVuJztcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLnRleHRDb250ZW50ID0gJyc7XG4gIH1cblxuICBwdWJsaWMgc2hvd01vZGFsKFxuICAgIHRpdGxlOiBzdHJpbmcsXG4gICAgYm9keTogc3RyaW5nLFxuICAgIGFjdGlvbnM6IEFycmF5PHsgbGFiZWw6IHN0cmluZzsgcHJpbWFyeT86IGJvb2xlYW47IG9uQ2xpY2s6ICgpID0+IHZvaWQgfT5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gdGl0bGU7XG4gICAgdGhpcy5tb2RhbEJvZHkudGV4dENvbnRlbnQgPSBib2R5O1xuICAgIHRoaXMubW9kYWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgYWN0IG9mIGFjdGlvbnMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGFjdC5wcmltYXJ5ID8gJ2J0bi1wcmltYXJ5JyA6ICdidG4taWNvbic7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBhY3QubGFiZWw7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhY3Qub25DbGljayk7XG4gICAgICB0aGlzLm1vZGFsQWN0aW9ucy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgdHlwZSB7IEVmZmVjdENvbXBvc2VyIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL0VmZmVjdENvbXBvc2VyLmpzJztcblxuZXhwb3J0IGludGVyZmFjZSBXYXJtdXBPcHRpb25zIHtcbiAgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgY2FtZXJhOiBUSFJFRS5DYW1lcmE7XG4gIGNvbXBvc2VyPzogRWZmZWN0Q29tcG9zZXI7XG4gIGRlZmVycmVkT2JqZWN0cz86IFRIUkVFLk9iamVjdDNEW107XG4gIHRleHR1cmVzPzogVEhSRUUuVGV4dHVyZVtdO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gd2FybXVwU2hhZGVycyh7XG4gIHJlbmRlcmVyLFxuICBzY2VuZSxcbiAgY2FtZXJhLFxuICBjb21wb3NlcixcbiAgZGVmZXJyZWRPYmplY3RzID0gW10sXG4gIHRleHR1cmVzID0gW10sXG59OiBXYXJtdXBPcHRpb25zKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHNhdmVkU3RhdGU6IEFycmF5PHtcbiAgICBvYmo6IFRIUkVFLk9iamVjdDNEO1xuICAgIHZpc2libGU6IGJvb2xlYW47XG4gICAgZnJ1c3R1bUN1bGxlZDogYm9vbGVhbjtcbiAgfT4gPSBbXTtcblxuICBjb25zdCBsaXZlVmlzaWJsZUxpZ2h0cyA9IG5ldyBTZXQ8VEhSRUUuTGlnaHQ+KCk7XG4gIHNjZW5lLnRyYXZlcnNlVmlzaWJsZSgob2JqKSA9PiB7XG4gICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSBsaXZlVmlzaWJsZUxpZ2h0cy5hZGQob2JqKTtcbiAgfSk7XG5cbiAgY29uc3Qgc3RhZ2luZ0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHN0YWdpbmdHcm91cC5uYW1lID0gJ19TaGFkZXJXYXJtdXBTdGFnaW5nJztcbiAgZm9yIChjb25zdCBvYmogb2YgZGVmZXJyZWRPYmplY3RzKSB7XG4gICAgaWYgKCFvYmoucGFyZW50KSBzdGFnaW5nR3JvdXAuYWRkKG9iaik7XG4gIH1cbiAgaWYgKHN0YWdpbmdHcm91cC5jaGlsZHJlbi5sZW5ndGggPiAwKSBzY2VuZS5hZGQoc3RhZ2luZ0dyb3VwKTtcblxuICBjb25zdCBwcmV2VGFyZ2V0ID0gcmVuZGVyZXIuZ2V0UmVuZGVyVGFyZ2V0KCk7XG4gIGNvbnN0IHVzZXNPZmZzY3JlZW5QYXNzID1cbiAgICBjb21wb3NlciAhPT0gdW5kZWZpbmVkICYmXG4gICAgY29tcG9zZXIucGFzc2VzLmZpbHRlcigocGFzcykgPT4gcGFzcy5lbmFibGVkKS5sZW5ndGggPiAxO1xuXG4gIHRyeSB7XG4gICAgc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSB7XG4gICAgICAgIGlmIChvYmoudmlzaWJsZSAmJiAhbGl2ZVZpc2libGVMaWdodHMuaGFzKG9iaikpIHtcbiAgICAgICAgICBzYXZlZFN0YXRlLnB1c2goe1xuICAgICAgICAgICAgb2JqLFxuICAgICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgICBmcnVzdHVtQ3VsbGVkOiBvYmouZnJ1c3R1bUN1bGxlZCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBvYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5DYW1lcmEpIHJldHVybjtcbiAgICAgIGlmICghb2JqLnZpc2libGUgfHwgb2JqLmZydXN0dW1DdWxsZWQpIHtcbiAgICAgICAgc2F2ZWRTdGF0ZS5wdXNoKHtcbiAgICAgICAgICBvYmosXG4gICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQsXG4gICAgICAgIH0pO1xuICAgICAgICBvYmoudmlzaWJsZSA9IHRydWU7XG4gICAgICAgIG9iai5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IHRleCBvZiB0ZXh0dXJlcykgcmVuZGVyZXIuaW5pdFRleHR1cmUodGV4KTtcblxuICAgIGlmICh1c2VzT2Zmc2NyZWVuUGFzcyAmJiBjb21wb3Nlcikge1xuICAgICAgcmVuZGVyZXIuc2V0UmVuZGVyVGFyZ2V0KGNvbXBvc2VyLnJlYWRCdWZmZXIpO1xuICAgIH1cbiAgICBhd2FpdCByZW5kZXJlci5jb21waWxlQXN5bmMoc2NlbmUsIGNhbWVyYSk7XG4gICAgaWYgKHVzZXNPZmZzY3JlZW5QYXNzKSByZW5kZXJlci5zZXRSZW5kZXJUYXJnZXQocHJldlRhcmdldCk7XG5cbiAgICBpZiAoY29tcG9zZXIpIGNvbXBvc2VyLnJlbmRlcigpO1xuICAgIGVsc2UgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuXG4gICAgYXdhaXQgbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUpID0+IHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiByZXNvbHZlKCkpKTtcbiAgfSBmaW5hbGx5IHtcbiAgICBpZiAodXNlc09mZnNjcmVlblBhc3MpIHJlbmRlcmVyLnNldFJlbmRlclRhcmdldChwcmV2VGFyZ2V0KTtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIHNhdmVkU3RhdGUpIHtcbiAgICAgIGVudHJ5Lm9iai52aXNpYmxlID0gZW50cnkudmlzaWJsZTtcbiAgICAgIGVudHJ5Lm9iai5mcnVzdHVtQ3VsbGVkID0gZW50cnkuZnJ1c3R1bUN1bGxlZDtcbiAgICB9XG4gICAgaWYgKHN0YWdpbmdHcm91cC5wYXJlbnQpIHtcbiAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgWy4uLnN0YWdpbmdHcm91cC5jaGlsZHJlbl0pIHN0YWdpbmdHcm91cC5yZW1vdmUoY2hpbGQpO1xuICAgICAgc2NlbmUucmVtb3ZlKHN0YWdpbmdHcm91cCk7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQUEsWUFBWUEsWUFBVztBQUN2QixTQUFTLHFCQUFxQjtBQUM5QixTQUFTLHNCQUFzQjtBQUMvQixTQUFTLGtCQUFrQjtBQUMzQixTQUFTLHVCQUF1QjtBQUNoQyxTQUFTLGtCQUFrQjs7O0FDdUQzQixJQUFNLDBCQUEwQjtBQUdoQyxJQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxTQUFTLGdCQUE4QztBQUNyRCxTQUFRLFdBQStDO0FBQ3pEO0FBRUEsU0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixNQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxXQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxFQUMzRDtBQUNBLFNBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFFBQUksVUFBVTtBQUNkLFVBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsVUFBSSxRQUFTO0FBQ2IsZ0JBQVU7QUFDVix1QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGNBQVE7QUFBQSxRQUNOO0FBQUEsTUFDRjtBQUNBLGFBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsWUFBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxNQUNDLENBQUMsVUFBVTtBQUNULHFCQUFhLEtBQUs7QUFDbEIsWUFBSSxDQUFDLFNBQVM7QUFDWixvQkFBVTtBQUNWLGtCQUFRLEtBQUs7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLE1BQ0EsQ0FBQyxRQUFRO0FBQ1AscUJBQWEsS0FBSztBQUNsQixZQUFJLENBQUMsU0FBUztBQUNaLG9CQUFVO0FBQ1YsaUJBQU8sR0FBRztBQUFBLFFBQ1o7QUFBQSxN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UTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsTUFBTTtBQUFBLElBQ04sY0FBYztBQUFBLElBQ2QsUUFBUTtBQUFBLElBQ1IsTUFBTTtBQUFBLEVBQ1I7QUFBQTtBQUFBO0FBQUE7QUFBQSxFQUtBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixlQUFlO0FBQUEsSUFDZixjQUFjLGVBQWUsQ0FBQztBQUFBLElBQzlCLE9BQU87QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLEdBQUc7QUFBQTtBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sYUFBYTtBQUFBLElBQ2IsV0FBVztBQUFBLElBQ1gsUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsTUFBTTtBQUFBLElBQ04sY0FBYztBQUFBLElBQ2QsUUFBUTtBQUFBLElBQ1IsTUFBTTtBQUFBLEVBQ1I7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixlQUFlO0FBQUEsSUFDZixjQUFjLGVBQWUsQ0FBQztBQUFBLElBQzlCLE9BQU87QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLEdBQUc7QUFBQTtBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sYUFBYTtBQUFBLElBQ2IsV0FBVztBQUFBLElBQ1gsUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsTUFBTTtBQUFBLElBQ04sY0FBYztBQUFBLElBQ2QsUUFBUTtBQUFBLElBQ1IsTUFBTTtBQUFBLEVBQ1I7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixlQUFlO0FBQUEsSUFDZixjQUFjLGVBQWUsQ0FBQztBQUFBLElBQzlCLE9BQU87QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLEdBQUc7QUFBQTtBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gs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
