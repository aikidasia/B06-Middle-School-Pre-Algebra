// src/main.ts
import * as THREE4 from "three";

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
    const timer2 = setTimeout(() => {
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
        clearTimeout(timer2);
        if (!settled) {
          settled = true;
          resolve(value);
        }
      },
      (err) => {
        clearTimeout(timer2);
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
  let timer2 = null;
  if (Number.isFinite(rawInterval) && rawInterval > 0) {
    const clampedMs = Math.max(1e3, rawInterval);
    timer2 = setInterval(() => void run("interval"), clampedMs);
  }
  return () => {
    disposed = true;
    abort.abort();
    if (timer2 !== null) clearInterval(timer2);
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

// src/levels.ts
var LEVELS = [
  {
    id: 1,
    orderNumber: "ORDER #01",
    title: "Ribbon Cubelet",
    client: "Momo Bakery",
    solidType: "rectangular_prism",
    solidLabel: "Rectangular Prism",
    wrapPattern: "polka",
    wrapName: "Blush Polka",
    dims: { length: 3, width: 2, height: 2 },
    worldScale: 0.72,
    faces: [
      { id: "bottom", label: "Bottom Base", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2", isHiddenWhenClosed: true },
      { id: "top", label: "Top Lid", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2" },
      { id: "front", label: "Front Face", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2" },
      { id: "back", label: "Back Face", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2", isHiddenWhenClosed: true },
      { id: "left", label: "Left Side", shape: "rectangle", dimA: 2, dimB: 2, area: 4, formulaHint: "2 \xD7 2" },
      { id: "right", label: "Right Side", shape: "rectangle", dimA: 2, dimB: 2, area: 4, formulaHint: "2 \xD7 2" }
    ],
    totalSurfaceArea: 32,
    tip: "Unfold the box flat so you don\u2019t miss the hidden Bottom Base or Back Face!"
  },
  {
    id: 2,
    orderNumber: "ORDER #02",
    title: "Matcha Tea Tin",
    client: "Koto Tea House",
    solidType: "rectangular_prism",
    solidLabel: "Rectangular Prism",
    wrapPattern: "stripes",
    wrapName: "Mint Stripes",
    dims: { length: 4, width: 3, height: 2 },
    worldScale: 0.62,
    faces: [
      { id: "bottom", label: "Bottom Base", shape: "rectangle", dimA: 4, dimB: 3, area: 12, formulaHint: "4 \xD7 3", isHiddenWhenClosed: true },
      { id: "top", label: "Top Lid", shape: "rectangle", dimA: 4, dimB: 3, area: 12, formulaHint: "4 \xD7 3" },
      { id: "front", label: "Front Face", shape: "rectangle", dimA: 4, dimB: 2, area: 8, formulaHint: "4 \xD7 2" },
      { id: "back", label: "Back Face", shape: "rectangle", dimA: 4, dimB: 2, area: 8, formulaHint: "4 \xD7 2", isHiddenWhenClosed: true },
      { id: "left", label: "Left Side", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2" },
      { id: "right", label: "Right Side", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2" }
    ],
    totalSurfaceArea: 52,
    tip: "Opposite faces of a rectangular prism have matching areas: Top = Bottom, Front = Back, Left = Right."
  },
  {
    id: 3,
    orderNumber: "ORDER #03",
    title: "Alpine Chocolate Box",
    client: "Edelweiss Sweets",
    solidType: "triangular_prism",
    solidLabel: "Triangular Prism",
    wrapPattern: "stars",
    wrapName: "Buttercup Stars",
    // Pythagorean 3-4-5 half-triangle: base = 6, altitude = 4, slant = 5, length = 4
    dims: { length: 6, width: 4, height: 4, slant: 5 },
    worldScale: 0.44,
    faces: [
      { id: "bottom", label: "Bottom Base", shape: "rectangle", dimA: 6, dimB: 4, area: 24, formulaHint: "6 \xD7 4", isHiddenWhenClosed: true },
      { id: "front", label: "Front Triangle", shape: "triangle", dimA: 6, dimB: 4, area: 12, formulaHint: "\xBD \xD7 6 \xD7 4" },
      { id: "back", label: "Back Triangle", shape: "triangle", dimA: 6, dimB: 4, area: 12, formulaHint: "\xBD \xD7 6 \xD7 4", isHiddenWhenClosed: true },
      { id: "left", label: "Left Slant", shape: "rectangle", dimA: 5, dimB: 4, area: 20, formulaHint: "5 \xD7 4" },
      { id: "right", label: "Right Slant", shape: "rectangle", dimA: 5, dimB: 4, area: 20, formulaHint: "5 \xD7 4" }
    ],
    totalSurfaceArea: 88,
    tip: "Remember triangle area is \xBD \xD7 base \xD7 height! A triangular prism has 2 triangles + 3 rectangles."
  },
  {
    id: 4,
    orderNumber: "ORDER #04",
    title: "Boutique Pyramid Box",
    client: "Solstice Candles",
    solidType: "square_pyramid",
    solidLabel: "Square Pyramid",
    wrapPattern: "gingham",
    wrapName: "Lavender Gingham",
    // Base = 4x4, slant height (triangle altitude) = 5 -> pyramid vertical height = sqrt(25 - 4) ≈ 4.58
    dims: { length: 4, width: 4, height: 5 },
    worldScale: 0.48,
    faces: [
      { id: "bottom", label: "Square Base", shape: "rectangle", dimA: 4, dimB: 4, area: 16, formulaHint: "4 \xD7 4", isHiddenWhenClosed: true },
      { id: "front", label: "Front Triangle", shape: "triangle", dimA: 4, dimB: 5, area: 10, formulaHint: "\xBD \xD7 4 \xD7 5" },
      { id: "back", label: "Back Triangle", shape: "triangle", dimA: 4, dimB: 5, area: 10, formulaHint: "\xBD \xD7 4 \xD7 5", isHiddenWhenClosed: true },
      { id: "left", label: "Left Triangle", shape: "triangle", dimA: 4, dimB: 5, area: 10, formulaHint: "\xBD \xD7 4 \xD7 5" },
      { id: "right", label: "Right Triangle", shape: "triangle", dimA: 4, dimB: 5, area: 10, formulaHint: "\xBD \xD7 4 \xD7 5" }
    ],
    totalSurfaceArea: 56,
    tip: "A square pyramid unfolds like a star: 1 square base + 4 identical triangular faces."
  },
  {
    id: 5,
    orderNumber: "ORDER #05",
    title: "Zero-Waste Stationery",
    client: "Paperleaf Studio",
    solidType: "rectangular_prism",
    solidLabel: "Rectangular Prism + Scrap Budget",
    wrapPattern: "stripes",
    wrapName: "Mint Stripes",
    dims: { length: 3, width: 2, height: 1 },
    worldScale: 0.76,
    faces: [
      { id: "bottom", label: "Bottom Base", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2", isHiddenWhenClosed: true },
      { id: "top", label: "Top Lid", shape: "rectangle", dimA: 3, dimB: 2, area: 6, formulaHint: "3 \xD7 2" },
      { id: "front", label: "Front Face", shape: "rectangle", dimA: 3, dimB: 1, area: 3, formulaHint: "3 \xD7 1" },
      { id: "back", label: "Back Face", shape: "rectangle", dimA: 3, dimB: 1, area: 3, formulaHint: "3 \xD7 1", isHiddenWhenClosed: true },
      { id: "left", label: "Left Side", shape: "rectangle", dimA: 2, dimB: 1, area: 2, formulaHint: "2 \xD7 1" },
      { id: "right", label: "Right Side", shape: "rectangle", dimA: 2, dimB: 1, area: 2, formulaHint: "2 \xD7 1" }
    ],
    totalSurfaceArea: 22,
    tip: "Scrap Budget Order! Measure all 6 faces, then pack them onto an exact 11 \xD7 2 cm scrap sheet with ZERO waste.",
    // Total area = 22 cm² -> exact 11 x 2 grid!
    // Tiles: 3x2 (bottom), 3x2 (top), 3x1 (front), 3x1 (back), 2x1 (left), 2x1 (right)
    // Solution: col 0..2: 3x2; col 3..5: 3x2; col 6..8 row 0: 3x1; col 6..8 row 1: 3x1; col 9..10 row 0: 2x1; col 9..10 row 1: 2x1!
    scrapBudget: {
      gridCols: 11,
      gridRows: 2,
      tiles: [
        { id: "bottom", label: "Bottom (3\xD72)", w: 3, h: 2, area: 6, color: "#8ad8b8" },
        { id: "top", label: "Top (3\xD72)", w: 3, h: 2, area: 6, color: "#6fc8a4" },
        { id: "front", label: "Front (3\xD71)", w: 3, h: 1, area: 3, color: "#f7b2c4" },
        { id: "back", label: "Back (3\xD71)", w: 3, h: 1, area: 3, color: "#f295ae" },
        { id: "left", label: "Left (2\xD71)", w: 2, h: 1, area: 2, color: "#f9d87c" },
        { id: "right", label: "Right (2\xD71)", w: 2, h: 1, area: 2, color: "#f4c553" }
      ]
    }
  },
  {
    id: 6,
    orderNumber: "ORDER #06",
    title: "Grand Origami Pyramid",
    client: "Origami Museum",
    solidType: "square_pyramid",
    solidLabel: "Square Pyramid + Scrap Budget",
    wrapPattern: "polka",
    wrapName: "Blush Polka",
    // Base = 6x6 (36 cm²), 4 triangles base=6, slant=5 (each 15 cm², total 60 cm²). Total SA = 96 cm²!
    // Exact 12 x 8 cm scrap sheet = 96 cm²!
    dims: { length: 6, width: 6, height: 5 },
    worldScale: 0.4,
    faces: [
      { id: "bottom", label: "Square Base", shape: "rectangle", dimA: 6, dimB: 6, area: 36, formulaHint: "6 \xD7 6", isHiddenWhenClosed: true },
      { id: "front", label: "Front Triangle", shape: "triangle", dimA: 6, dimB: 5, area: 15, formulaHint: "\xBD \xD7 6 \xD7 5" },
      { id: "back", label: "Back Triangle", shape: "triangle", dimA: 6, dimB: 5, area: 15, formulaHint: "\xBD \xD7 6 \xD7 5", isHiddenWhenClosed: true },
      { id: "left", label: "Left Triangle", shape: "triangle", dimA: 6, dimB: 5, area: 15, formulaHint: "\xBD \xD7 6 \xD7 5" },
      { id: "right", label: "Right Triangle", shape: "triangle", dimA: 6, dimB: 5, area: 15, formulaHint: "\xBD \xD7 6 \xD7 5" }
    ],
    totalSurfaceArea: 96,
    tip: "Master Order! Two identical triangles pair into one 6\xD75 rectangle. Pack the 6\xD76 base + two triangle pairs onto the 16\xD76 sheet!",
    // Wait: 12x8 = 96. Can we pack 6x6 + 6x5 + 6x5 into 12x8?
    // Let's check! 6x6 leaves 6x8 on the right and 6x2 below! Wait: 6x5 + 6x5 = 60, can two 6x5 rectangles fit in 12x8 minus 6x6?
    // Let's check exact tiling: 16 x 6 = 96!
    // In 16 x 6: col 0..5 (6x6), col 6..10 (5x6), col 11..15 (5x6)! 6 + 5 + 5 = 16! Exact 100% zero-waste tiling!
    scrapBudget: {
      gridCols: 16,
      gridRows: 6,
      tiles: [
        { id: "bottom", label: "Base (6\xD76)", w: 6, h: 6, area: 36, color: "#f7a8be" },
        { id: "tri_pair_1", label: "Front+Back Pair (6\xD75)", w: 6, h: 5, area: 30, pairNote: "2 triangles = 6\xD75 rect", color: "#9edbc3" },
        { id: "tri_pair_2", label: "Left+Right Pair (6\xD75)", w: 6, h: 5, area: 30, pairNote: "2 triangles = 6\xD75 rect", color: "#b7a9ee" }
      ]
    }
  }
];
function buildAreaChoices(area, shape, dimA, dimB) {
  const candidates = /* @__PURE__ */ new Set([area]);
  if (shape === "triangle") {
    candidates.add(dimA * dimB);
    candidates.add(dimA + dimB);
    candidates.add(Math.max(2, area + dimA));
    candidates.add(Math.max(2, area - 2));
  } else {
    candidates.add(dimA + dimB);
    candidates.add(2 * (dimA + dimB));
    candidates.add(area + dimA);
    candidates.add(Math.max(2, area - dimB));
  }
  const distractors = [...candidates].filter((v) => v !== area && v > 0);
  const picked = distractors.slice(0, 3);
  while (picked.length < 3) {
    const fallback = area + (picked.length + 1) * 2;
    if (!picked.includes(fallback) && fallback !== area) picked.push(fallback);
  }
  const all = [area, ...picked];
  all.sort((a, b) => a - b);
  return all;
}

// src/studioScene.ts
import * as THREE3 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// src/netBuilder.ts
import * as THREE from "three";
var SLAB_THICKNESS = 0.045;
function createTriangleSlabGeometry(base, height, zDir) {
  const shape = new THREE.Shape();
  shape.moveTo(-base / 2, 0);
  shape.lineTo(base / 2, 0);
  shape.lineTo(0, -zDir * height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: SLAB_THICKNESS,
    bevelEnabled: false,
    curveSegments: 1
  });
  geo.translate(0, 0, -SLAB_THICKNESS / 2);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.45 + 0.5);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}
function createTriangleSlabXGeometry(base, height, xDir) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -base / 2);
  shape.lineTo(0, base / 2);
  shape.lineTo(xDir * height, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: SLAB_THICKNESS,
    bevelEnabled: false,
    curveSegments: 1
  });
  geo.translate(0, 0, -SLAB_THICKNESS / 2);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.45 + 0.5);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}
function createRectSlabGeometry(w, d) {
  const geo = new THREE.BoxGeometry(w, SLAB_THICKNESS, d);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  if (uv && pos) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.45 + 0.5);
    }
    uv.needsUpdate = true;
  }
  return geo;
}
var NetRig = class {
  root = new THREE.Group();
  faces = /* @__PURE__ */ new Map();
  meshes = [];
  closedTopY;
  hinges = [];
  materials;
  disposables = [];
  foldT = 0;
  constructor(level, materials) {
    this.materials = materials;
    this.root.name = `NetRig_${level.id}`;
    const s = level.worldScale;
    const L = level.dims.length * s;
    const W = level.dims.width * s;
    const H = level.dims.height * s;
    const faceMap = /* @__PURE__ */ new Map();
    for (const f of level.faces) faceMap.set(f.id, f);
    const addFaceMesh = (parent, faceId, geo, offsetX, offsetZ, centerLocal) => {
      const spec = faceMap.get(faceId);
      if (!spec) throw new Error(`Missing FaceSpec for ${faceId}`);
      this.disposables.push(geo);
      const mesh = new THREE.Mesh(geo, this.materials.cardboard);
      mesh.position.set(offsetX, 0, offsetZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { faceId };
      parent.add(mesh);
      const edgesGeo = new THREE.EdgesGeometry(geo, 20);
      this.disposables.push(edgesGeo);
      const outlineMat = new THREE.LineBasicMaterial({ color: 8150078, transparent: true, opacity: 0.72 });
      this.disposables.push(outlineMat);
      const outline = new THREE.LineSegments(edgesGeo, outlineMat);
      outline.scale.set(1.003, 1.04, 1.003);
      mesh.add(outline);
      const handle = {
        spec,
        mesh,
        outline,
        outlineMat,
        measured: false,
        hovered: false,
        localCenter: centerLocal
      };
      this.faces.set(faceId, handle);
      this.meshes.push(mesh);
      return mesh;
    };
    const addHinge = (parent, x, z, axis, targetAngle) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      parent.add(g);
      this.hinges.push({ group: g, axis, targetAngle });
      return g;
    };
    this.root.position.y = SLAB_THICKNESS * 0.5 + 0.015;
    if (level.solidType === "rectangular_prism") {
      addFaceMesh(this.root, "bottom", createRectSlabGeometry(L, W), 0, 0, new THREE.Vector3(0, 0, 0));
      const frontHinge = addHinge(this.root, 0, W / 2, "x", -Math.PI / 2);
      addFaceMesh(frontHinge, "front", createRectSlabGeometry(L, H), 0, H / 2, new THREE.Vector3(0, 0, H / 2));
      const backHinge = addHinge(this.root, 0, -W / 2, "x", Math.PI / 2);
      addFaceMesh(backHinge, "back", createRectSlabGeometry(L, H), 0, -H / 2, new THREE.Vector3(0, 0, -H / 2));
      const topHinge = addHinge(backHinge, 0, -H, "x", Math.PI / 2);
      addFaceMesh(topHinge, "top", createRectSlabGeometry(L, W), 0, -W / 2, new THREE.Vector3(0, 0, -W / 2));
      const leftHinge = addHinge(this.root, -L / 2, 0, "z", -Math.PI / 2);
      addFaceMesh(leftHinge, "left", createRectSlabGeometry(H, W), -H / 2, 0, new THREE.Vector3(-H / 2, 0, 0));
      const rightHinge = addHinge(this.root, L / 2, 0, "z", Math.PI / 2);
      addFaceMesh(rightHinge, "right", createRectSlabGeometry(H, W), H / 2, 0, new THREE.Vector3(H / 2, 0, 0));
      this.closedTopY = H + SLAB_THICKNESS;
    } else if (level.solidType === "triangular_prism") {
      const slant = (level.dims.slant ?? Math.hypot(level.dims.length / 2, level.dims.height)) * s;
      addFaceMesh(this.root, "bottom", createRectSlabGeometry(L, W), 0, 0, new THREE.Vector3(0, 0, 0));
      const frontHinge = addHinge(this.root, 0, W / 2, "x", -Math.PI / 2);
      addFaceMesh(frontHinge, "front", createTriangleSlabGeometry(L, H, 1), 0, 0, new THREE.Vector3(0, 0, H / 3));
      const backHinge = addHinge(this.root, 0, -W / 2, "x", Math.PI / 2);
      addFaceMesh(backHinge, "back", createTriangleSlabGeometry(L, H, -1), 0, 0, new THREE.Vector3(0, 0, -H / 3));
      const alpha = Math.atan2(H, L / 2);
      const foldAngle = Math.PI - alpha;
      const leftHinge = addHinge(this.root, -L / 2, 0, "z", -foldAngle);
      addFaceMesh(leftHinge, "left", createRectSlabGeometry(slant, W), -slant / 2, 0, new THREE.Vector3(-slant / 2, 0, 0));
      const rightHinge = addHinge(this.root, L / 2, 0, "z", foldAngle);
      addFaceMesh(rightHinge, "right", createRectSlabGeometry(slant, W), slant / 2, 0, new THREE.Vector3(slant / 2, 0, 0));
      this.closedTopY = H + SLAB_THICKNESS;
    } else {
      addFaceMesh(this.root, "bottom", createRectSlabGeometry(L, L), 0, 0, new THREE.Vector3(0, 0, 0));
      const cosBeta = Math.min(0.999, L / 2 / H);
      const beta = Math.acos(cosBeta);
      const foldAngle = Math.PI - beta;
      const apexY = Math.sqrt(Math.max(0.01, H * H - L / 2 * (L / 2)));
      const frontHinge = addHinge(this.root, 0, L / 2, "x", -foldAngle);
      addFaceMesh(frontHinge, "front", createTriangleSlabGeometry(L, H, 1), 0, 0, new THREE.Vector3(0, 0, H / 3));
      const backHinge = addHinge(this.root, 0, -L / 2, "x", foldAngle);
      addFaceMesh(backHinge, "back", createTriangleSlabGeometry(L, H, -1), 0, 0, new THREE.Vector3(0, 0, -H / 3));
      const leftHinge = addHinge(this.root, -L / 2, 0, "z", -foldAngle);
      addFaceMesh(leftHinge, "left", createTriangleSlabXGeometry(L, H, -1), 0, 0, new THREE.Vector3(-H / 3, 0, 0));
      const rightHinge = addHinge(this.root, L / 2, 0, "z", foldAngle);
      addFaceMesh(rightHinge, "right", createTriangleSlabXGeometry(L, H, 1), 0, 0, new THREE.Vector3(H / 3, 0, 0));
      this.closedTopY = apexY + SLAB_THICKNESS;
    }
    this.setFold(1);
  }
  getFold() {
    return this.foldT;
  }
  setFold(t) {
    const clamped = Math.max(0, Math.min(1, t));
    this.foldT = clamped;
    const eased = clamped < 0.5 ? 4 * clamped * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
    for (const h of this.hinges) {
      if (h.axis === "x") {
        h.group.rotation.x = h.targetAngle * eased;
      } else {
        h.group.rotation.z = h.targetAngle * eased;
      }
    }
  }
  setFaceMeasured(faceId, measured) {
    const handle = this.faces.get(faceId);
    if (!handle) return;
    handle.measured = measured;
    this.refreshFaceVisual(handle);
  }
  setFaceHovered(faceId) {
    for (const [id, handle] of this.faces) {
      const next = id === faceId;
      if (handle.hovered !== next) {
        handle.hovered = next;
        this.refreshFaceVisual(handle);
      }
    }
  }
  highlightMissedFaces(missedIds) {
    const missedSet = new Set(missedIds);
    for (const [id, handle] of this.faces) {
      if (missedSet.has(id)) {
        handle.outlineMat.color.setHex(15026253);
        handle.outlineMat.opacity = 1;
      } else {
        this.refreshFaceVisual(handle);
      }
    }
  }
  refreshFaceVisual(handle) {
    handle.mesh.material = handle.measured ? this.materials.wrap : this.materials.cardboard;
    if (handle.hovered) {
      handle.outlineMat.color.setHex(16735631);
      handle.outlineMat.opacity = 1;
    } else if (handle.measured) {
      handle.outlineMat.color.setHex(3120755);
      handle.outlineMat.opacity = 0.85;
    } else {
      handle.outlineMat.color.setHex(8150078);
      handle.outlineMat.opacity = 0.72;
    }
  }
  getFaceWorldCenter(faceId, out = new THREE.Vector3()) {
    const handle = this.faces.get(faceId);
    if (!handle) return out.set(0, 1, 0);
    handle.mesh.updateWorldMatrix(true, false);
    return out.copy(handle.localCenter).applyMatrix4(handle.mesh.matrixWorld);
  }
  dispose() {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
};

// src/confetti.ts
import * as THREE2 from "three";
var CONFETTI_COUNT = 120;
var PASTEL_PALETTE = [
  16748459,
  // blush pink
  8378558,
  // mint
  16769126,
  // buttercup
  12102133,
  // lavender
  9358054,
  // sky blue
  16758183
  // peach
];
var WASTE_PALETTE = [
  14203026,
  // kraft scrap
  13214584,
  14993316
];
var ConfettiSystem = class {
  mesh;
  particles = [];
  dummy = new THREE2.Object3D();
  constructor() {
    const geo = new THREE2.PlaneGeometry(0.22, 0.12);
    const mat = new THREE2.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.45,
      metalness: 0.05,
      side: THREE2.DoubleSide
    });
    this.mesh = new THREE2.InstancedMesh(geo, mat, CONFETTI_COUNT);
    this.mesh.instanceMatrix.setUsage(THREE2.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    const color = new THREE2.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      this.particles.push({
        active: false,
        pos: new THREE2.Vector3(0, -10, 0),
        vel: new THREE2.Vector3(),
        rot: new THREE2.Euler(),
        rotVel: new THREE2.Vector3(),
        scale: new THREE2.Vector3(1, 1, 1),
        age: 0,
        maxAge: 2
      });
      color.setHex(PASTEL_PALETTE[i % PASTEL_PALETTE.length]);
      this.mesh.setColorAt(i, color);
      this.dummy.position.set(0, -10, 0);
      this.dummy.scale.set(1e-3, 1e-3, 1e-3);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  burstCelebration(originY = 1.6) {
    const color = new THREE2.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = this.particles[i];
      const angle = i / CONFETTI_COUNT * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const speed = 2.4 + Math.random() * 4.2;
      p.active = true;
      p.pos.set((Math.random() - 0.5) * 0.6, originY + Math.random() * 0.4, (Math.random() - 0.5) * 0.6);
      p.vel.set(Math.cos(angle) * speed, 3.8 + Math.random() * 4, Math.sin(angle) * speed);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      const isRibbon = i % 5 === 0;
      p.scale.set(isRibbon ? 1.8 : 1, isRibbon ? 0.65 : 1, 1);
      p.age = 0;
      p.maxAge = 2.4 + Math.random() * 1.4;
      color.setHex(PASTEL_PALETTE[i % PASTEL_PALETTE.length]);
      this.mesh.setColorAt(i, color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  burstWasteScraps(excessCount) {
    const count = Math.min(CONFETTI_COUNT, Math.max(16, excessCount * 3));
    const color = new THREE2.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = this.particles[i];
      if (i >= count) {
        p.active = false;
        this.dummy.position.set(0, -10, 0);
        this.dummy.scale.set(1e-3, 1e-3, 1e-3);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.active = true;
      p.pos.set((Math.random() - 0.5) * 2.8, 2.8 + Math.random() * 1, (Math.random() - 0.5) * 2.8);
      p.vel.set((Math.random() - 0.5) * 1.4, -0.4 - Math.random() * 0.8, (Math.random() - 0.5) * 1.4);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
      p.scale.set(1.5, 1.2, 1);
      p.age = 0;
      p.maxAge = 2.6;
      color.setHex(WASTE_PALETTE[i % WASTE_PALETTE.length]);
      this.mesh.setColorAt(i, color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() {
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      this.particles[i].active = false;
      this.dummy.position.set(0, -10, 0);
      this.dummy.scale.set(1e-3, 1e-3, 1e-3);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    let anyDirty = false;
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.dummy.position.set(0, -10, 0);
        this.dummy.scale.set(1e-3, 1e-3, 1e-3);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.vel.y -= 6.8 * dt;
      p.vel.x *= Math.pow(0.45, dt);
      p.vel.z *= Math.pow(0.45, dt);
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.06) {
        p.pos.y = 0.06;
        p.vel.set(0, 0, 0);
        p.rot.x = Math.PI / 2;
        p.rotVel.set(0, 0, 0);
      } else {
        p.rot.x += p.rotVel.x * dt;
        p.rot.y += p.rotVel.y * dt;
        p.rot.z += p.rotVel.z * dt;
      }
      const fade = p.age > p.maxAge - 0.5 ? Math.max(1e-3, (p.maxAge - p.age) / 0.5) : 1;
      this.dummy.position.copy(p.pos);
      this.dummy.rotation.copy(p.rot);
      this.dummy.scale.set(p.scale.x * fade, p.scale.y * fade, fade);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (anyDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }
};

// src/studioScene.ts
function createCuttingMatTexture() {
  const w = 1024;
  const h = 768;
  const canvas2 = document.createElement("canvas");
  canvas2.width = w;
  canvas2.height = h;
  const ctx = canvas2.getContext("2d");
  ctx.fillStyle = "#c8e4d8";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 900; i++) {
    const x = i * 197 % w;
    const y = i * 313 % h;
    ctx.fillRect(x, y, 2, 2);
  }
  const pad = 42;
  ctx.strokeStyle = "rgba(47, 107, 86, 0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  const step = 40;
  ctx.beginPath();
  for (let x = pad; x <= w - pad; x += step) {
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
  }
  for (let y = pad; y <= h - pad; y += step) {
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
  }
  ctx.strokeStyle = "rgba(47, 107, 86, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  for (let x = pad; x <= w - pad; x += step * 2) {
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
  }
  for (let y = pad; y <= h - pad; y += step * 2) {
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
  }
  ctx.strokeStyle = "rgba(47, 107, 86, 0.42)";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = "rgba(35, 86, 68, 0.65)";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  let cm = 0;
  for (let x = pad; x <= w - pad; x += step * 2) {
    ctx.fillText(`${cm}`, x, h - 18);
    cm += 2;
  }
  const tex = new THREE3.CanvasTexture(canvas2);
  tex.colorSpace = THREE3.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
var StudioScene = class {
  renderer;
  scene;
  camera;
  controls;
  confetti;
  canvas;
  callbacks;
  raycaster = new THREE3.Raycaster();
  pointerNdc = new THREE3.Vector2();
  texLoader = new THREE3.TextureLoader();
  gltfLoader = new GLTFLoader();
  cardboardMat;
  cardboardEdgeMat;
  wrapMaterials;
  stagePivot = new THREE3.Group();
  netRig = null;
  ribbonBow = null;
  bowPopT = 0;
  bowVisible = false;
  foldTarget = 1;
  foldCurrent = 1;
  inspectMode = "none";
  inspectTime = 0;
  hoveredFaceId = null;
  pointerDownPos = null;
  interactionEnabled = false;
  disposed = false;
  constructor(canvas2, callbacks) {
    this.canvas = canvas2;
    this.callbacks = callbacks;
    this.renderer = new THREE3.WebGLRenderer({ canvas: canvas2, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.scene.background = new THREE3.Color(16183270);
    this.scene.fog = new THREE3.Fog(16183270, 18, 34);
    this.camera = new THREE3.PerspectiveCamera(34, 16 / 9, 0.1, 80);
    this.camera.position.set(7.4, 6.8, 8);
    this.controls = new OrbitControls(this.camera, canvas2);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.12;
    this.controls.minDistance = 5.4;
    this.controls.maxDistance = 15.5;
    this.controls.target.set(0.85, 0.45, 0.15);
    this.controls.update();
    this.setupLights();
    this.setupMaterials();
    this.setupWorkbench();
    this.scene.add(this.stagePivot);
    this.confetti = new ConfettiSystem();
    this.scene.add(this.confetti.mesh);
    this.bindEvents();
    this.resize();
  }
  setupLights() {
    const hemi = new THREE3.HemisphereLight(16775922, 14205866, 1.85);
    this.scene.add(hemi);
    const key = new THREE3.DirectionalLight(16774888, 2.25);
    key.position.set(6.5, 11.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 26;
    const d = 7.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -5e-4;
    this.scene.add(key);
    const fill = new THREE3.DirectionalLight(15201535, 0.72);
    fill.position.set(-7, 5, -5);
    this.scene.add(fill);
  }
  loadWrapTexture(path) {
    const tex = this.texLoader.load(path);
    tex.colorSpace = THREE3.SRGBColorSpace;
    tex.wrapS = THREE3.RepeatWrapping;
    tex.wrapT = THREE3.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  setupMaterials() {
    const cardTex = this.loadWrapTexture("assets/textures/cardboard.jpg");
    this.cardboardMat = new THREE3.MeshStandardMaterial({
      map: cardTex,
      color: 16047808,
      roughness: 0.86,
      metalness: 0
    });
    this.cardboardEdgeMat = new THREE3.MeshStandardMaterial({
      color: 12161640,
      roughness: 0.9,
      metalness: 0
    });
    this.wrapMaterials = {
      polka: new THREE3.MeshStandardMaterial({
        map: this.loadWrapTexture("assets/textures/wrap_polka.jpg"),
        roughness: 0.52,
        metalness: 0.02
      }),
      stripes: new THREE3.MeshStandardMaterial({
        map: this.loadWrapTexture("assets/textures/wrap_stripes.jpg"),
        roughness: 0.52,
        metalness: 0.02
      }),
      stars: new THREE3.MeshStandardMaterial({
        map: this.loadWrapTexture("assets/textures/wrap_stars.jpg"),
        roughness: 0.5,
        metalness: 0.03
      }),
      gingham: new THREE3.MeshStandardMaterial({
        map: this.loadWrapTexture("assets/textures/wrap_gingham.jpg"),
        roughness: 0.54,
        metalness: 0.02
      })
    };
  }
  setupWorkbench() {
    const woodTex = this.loadWrapTexture("assets/textures/wood_table.jpg");
    woodTex.repeat.set(3, 3);
    const deskGeo = new THREE3.BoxGeometry(22, 0.8, 16);
    const deskMat = new THREE3.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.68,
      metalness: 0.02
    });
    const desk = new THREE3.Mesh(deskGeo, deskMat);
    desk.position.set(0, -0.4, 0);
    desk.receiveShadow = true;
    this.scene.add(desk);
    const matTex = createCuttingMatTexture();
    const matGeo = new THREE3.BoxGeometry(9.6, 0.03, 7.2);
    const matMaterial = new THREE3.MeshStandardMaterial({
      map: matTex,
      roughness: 0.72,
      metalness: 0
    });
    const cuttingMat = new THREE3.Mesh(matGeo, matMaterial);
    cuttingMat.position.set(0, 0.015, 0.15);
    cuttingMat.receiveShadow = true;
    this.scene.add(cuttingMat);
  }
  async loadModelsAndWarmup() {
    const loadGlb = (url) => new Promise((resolve) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          resolve(gltf.scene);
        },
        void 0,
        () => resolve(null)
      );
    });
    const [props, bow] = await Promise.all([
      loadGlb("assets/models/studio_props.glb"),
      loadGlb("assets/models/ribbon_bow.glb")
    ]);
    if (props) {
      props.position.set(0, 0, 0.25);
      this.scene.add(props);
    }
    if (bow) {
      bow.scale.setScalar(0.85);
      bow.visible = false;
      this.ribbonBow = bow;
      this.stagePivot.add(bow);
    }
    await this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.render(this.scene, this.camera);
  }
  loadLevel(level) {
    if (this.netRig) {
      this.stagePivot.remove(this.netRig.root);
      this.netRig.dispose();
      this.netRig = null;
    }
    this.stagePivot.position.set(0, 0, 0);
    this.stagePivot.rotation.set(0, 0, 0);
    this.inspectMode = "none";
    this.inspectTime = 0;
    this.bowVisible = false;
    this.bowPopT = 0;
    if (this.ribbonBow) {
      this.ribbonBow.visible = false;
    }
    this.confetti.clear();
    this.netRig = new NetRig(level, {
      cardboard: this.cardboardMat,
      cardboardEdge: this.cardboardEdgeMat,
      wrap: this.wrapMaterials[level.wrapPattern]
    });
    this.stagePivot.add(this.netRig.root);
    this.foldCurrent = 1;
    this.foldTarget = 1;
    this.netRig.setFold(1);
    this.hoveredFaceId = null;
  }
  setInteractionEnabled(enabled) {
    this.interactionEnabled = enabled;
    if (!enabled) {
      this.hoveredFaceId = null;
      this.netRig?.setFaceHovered(null);
      this.callbacks.onFaceHover(null, 0, 0);
    }
  }
  setFoldTarget(t, immediate = false) {
    this.foldTarget = Math.max(0, Math.min(1, t));
    if (immediate) {
      this.foldCurrent = this.foldTarget;
      this.netRig?.setFold(this.foldCurrent);
    }
    if (this.foldTarget < 0.95 && this.inspectMode !== "none") {
      this.inspectMode = "none";
      this.bowVisible = false;
      if (this.ribbonBow) this.ribbonBow.visible = false;
    }
  }
  getFoldCurrent() {
    return this.foldCurrent;
  }
  setFaceMeasured(faceId, measured) {
    this.netRig?.setFaceMeasured(faceId, measured);
  }
  highlightMissedFaces(missedIds) {
    this.netRig?.highlightMissedFaces(missedIds);
  }
  triggerCelebrate() {
    this.foldTarget = 1;
    this.inspectMode = "celebrate";
    this.inspectTime = 0;
    this.bowVisible = true;
    this.bowPopT = 0;
    if (this.ribbonBow && this.netRig) {
      this.ribbonBow.visible = true;
      this.ribbonBow.position.set(0, this.netRig.closedTopY, 0);
      this.ribbonBow.scale.setScalar(0.01);
    }
    this.confetti.burstCelebration((this.netRig?.closedTopY ?? 1.4) + 0.35);
  }
  triggerMissedInspect() {
    this.foldTarget = 1;
    this.inspectMode = "missed_face";
    this.inspectTime = 0;
    this.bowVisible = false;
    if (this.ribbonBow) this.ribbonBow.visible = false;
  }
  triggerWasteScraps(excessCm2) {
    this.foldTarget = 1;
    this.inspectMode = "none";
    this.confetti.burstWasteScraps(excessCm2);
  }
  setCameraPreset(preset) {
    if (preset === "top") {
      this.camera.position.set(0.01, 10.6, 2.2);
      this.controls.target.set(0, 0.1, 0);
    } else if (preset === "back") {
      this.camera.position.set(-6.4, 5.8, -7.2);
      this.controls.target.set(0, 0.5, 0);
    } else {
      this.camera.position.set(6.8, 6.6, 7.6);
      this.controls.target.set(0, 0.5, 0);
    }
    this.controls.update();
  }
  step(dt) {
    const diff = this.foldTarget - this.foldCurrent;
    if (Math.abs(diff) > 5e-4) {
      this.foldCurrent += diff * Math.min(1, dt * 6.5);
      if (Math.abs(this.foldTarget - this.foldCurrent) < 1e-3) {
        this.foldCurrent = this.foldTarget;
      }
      this.netRig?.setFold(this.foldCurrent);
    }
    if (this.inspectMode === "celebrate") {
      this.inspectTime += dt;
      const lift = Math.min(0.28, this.inspectTime * 0.65);
      this.stagePivot.position.y = THREE3.MathUtils.lerp(this.stagePivot.position.y, lift, Math.min(1, dt * 6));
      this.stagePivot.rotation.y += dt * 0.55;
      this.stagePivot.rotation.x = THREE3.MathUtils.lerp(this.stagePivot.rotation.x, 0, Math.min(1, dt * 6));
      if (this.ribbonBow && this.bowVisible && this.foldCurrent > 0.85) {
        this.bowPopT = Math.min(1, this.bowPopT + dt * 3.2);
        const s = 0.85 * (1 + Math.sin(this.bowPopT * Math.PI) * 0.25 * (1 - this.bowPopT)) * this.bowPopT;
        this.ribbonBow.scale.setScalar(Math.max(0.01, s));
      }
    } else if (this.inspectMode === "missed_face") {
      this.inspectTime += dt;
      const targetY = 1.05;
      const targetTiltX = Math.sin(this.inspectTime * 1.6) * 0.58 + 0.35;
      this.stagePivot.position.y = THREE3.MathUtils.lerp(this.stagePivot.position.y, targetY, Math.min(1, dt * 4.5));
      this.stagePivot.rotation.y += dt * 0.9;
      this.stagePivot.rotation.x = THREE3.MathUtils.lerp(this.stagePivot.rotation.x, targetTiltX, Math.min(1, dt * 4));
    } else {
      this.stagePivot.position.y = THREE3.MathUtils.lerp(this.stagePivot.position.y, 0, Math.min(1, dt * 7));
      this.stagePivot.rotation.y = THREE3.MathUtils.lerp(this.stagePivot.rotation.y, 0, Math.min(1, dt * 7));
      this.stagePivot.rotation.x = THREE3.MathUtils.lerp(this.stagePivot.rotation.x, 0, Math.min(1, dt * 7));
    }
    this.confetti.update(dt);
    this.controls.update();
  }
  render() {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }
  resize() {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }
  raycastFace(clientX, clientY) {
    if (!this.netRig) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = (clientX - rect.left) / rect.width * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.netRig.meshes, false);
    if (hits.length === 0) return null;
    const faceId = hits[0].object.userData?.faceId;
    if (!faceId) return null;
    return this.netRig.faces.get(faceId)?.spec ?? null;
  }
  bindEvents() {
    const onPointerMove = (e) => {
      if (!this.interactionEnabled) return;
      const face = this.raycastFace(e.clientX, e.clientY);
      const nextId = face?.id ?? null;
      if (nextId !== this.hoveredFaceId) {
        this.hoveredFaceId = nextId;
        this.netRig?.setFaceHovered(nextId);
      }
      this.canvas.style.cursor = face ? "pointer" : "grab";
      this.callbacks.onFaceHover(face, e.clientX, e.clientY);
    };
    const onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      if (!this.interactionEnabled || !this.pointerDownPos) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      this.pointerDownPos = null;
      if (dist > 8) return;
      const face = this.raycastFace(e.clientX, e.clientY);
      if (face) {
        this.callbacks.onFaceClick(face, e.clientX, e.clientY);
      }
    };
    const onResize = () => this.resize();
    const onContextLost = (e) => {
      e.preventDefault();
    };
    this.canvas.addEventListener("pointermove", onPointerMove);
    this.canvas.addEventListener("pointerdown", onPointerDown);
    this.canvas.addEventListener("pointerup", onPointerUp);
    this.canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("resize", onResize);
  }
};

// src/scrapPacker.ts
var ScrapPackerController = class {
  spec = null;
  placed = /* @__PURE__ */ new Map();
  selectedId = null;
  rotated = false;
  hoverCell = null;
  gridEl;
  trayEl;
  statusEl;
  rotateBtn;
  clearBtn;
  callbacks;
  constructor(gridEl, trayEl, statusEl, rotateBtn, clearBtn, callbacks) {
    this.gridEl = gridEl;
    this.trayEl = trayEl;
    this.statusEl = statusEl;
    this.rotateBtn = rotateBtn;
    this.clearBtn = clearBtn;
    this.callbacks = callbacks;
    this.rotateBtn.addEventListener("click", () => this.toggleRotate());
    this.clearBtn.addEventListener("click", () => this.resetPlacements());
  }
  load(spec) {
    this.spec = spec;
    this.placed.clear();
    this.rotated = false;
    this.hoverCell = null;
    this.selectedId = spec.tiles[0]?.id ?? null;
    this.render();
    this.callbacks.onChange(0, spec.tiles.length);
  }
  getProgress() {
    return {
      packed: this.placed.size,
      total: this.spec?.tiles.length ?? 0
    };
  }
  toggleRotate() {
    this.rotated = !this.rotated;
    this.callbacks.onSnap();
    this.render();
  }
  resetPlacements() {
    if (!this.spec) return;
    this.placed.clear();
    this.selectedId = this.spec.tiles[0]?.id ?? null;
    this.rotated = false;
    this.render();
    this.callbacks.onChange(0, this.spec.tiles.length);
  }
  autoPack() {
    if (!this.spec) return false;
    this.placed.clear();
    const tiles = [...this.spec.tiles].sort((a, b) => b.area - a.area);
    const cols = this.spec.gridCols;
    const rows = this.spec.gridRows;
    const occupied = Array.from({ length: rows }, () => Array(cols).fill(false));
    const canFit = (c, r, w, h) => {
      if (c + w > cols || r + h > rows) return false;
      for (let rr = r; rr < r + h; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          if (occupied[rr][cc]) return false;
        }
      }
      return true;
    };
    const setOcc = (c, r, w, h, val) => {
      for (let rr = r; rr < r + h; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          occupied[rr][cc] = val;
        }
      }
    };
    const solve = (idx) => {
      if (idx >= tiles.length) return true;
      const tile = tiles[idx];
      const orientations = tile.w === tile.h ? [false] : [false, true];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (occupied[r][c]) continue;
          for (const rot of orientations) {
            const w = rot ? tile.h : tile.w;
            const h = rot ? tile.w : tile.h;
            if (canFit(c, r, w, h)) {
              setOcc(c, r, w, h, true);
              this.placed.set(tile.id, { tile, col: c, row: r, rotated: rot });
              if (solve(idx + 1)) return true;
              this.placed.delete(tile.id);
              setOcc(c, r, w, h, false);
            }
          }
        }
      }
      return false;
    };
    const ok = solve(0);
    this.selectedId = null;
    this.render();
    this.callbacks.onChange(this.placed.size, this.spec.tiles.length);
    if (ok) {
      this.callbacks.onComplete();
    }
    return ok;
  }
  getDims(tile, rotated) {
    return rotated ? { w: tile.h, h: tile.w } : { w: tile.w, h: tile.h };
  }
  canPlace(tile, col, row, rotated) {
    if (!this.spec) return false;
    const { w, h } = this.getDims(tile, rotated);
    if (col < 0 || row < 0 || col + w > this.spec.gridCols || row + h > this.spec.gridRows) {
      return false;
    }
    for (const p of this.placed.values()) {
      if (p.tile.id === tile.id) continue;
      const pd = this.getDims(p.tile, p.rotated);
      const overlapX = col < p.col + pd.w && col + w > p.col;
      const overlapY = row < p.row + pd.h && row + h > p.row;
      if (overlapX && overlapY) return false;
    }
    return true;
  }
  tryPlaceAt(col, row) {
    if (!this.spec || !this.selectedId) return;
    const tile = this.spec.tiles.find((t) => t.id === this.selectedId);
    if (!tile) return;
    if (!this.canPlace(tile, col, row, this.rotated)) {
      this.callbacks.onInvalid();
      return;
    }
    this.placed.set(tile.id, { tile, col, row, rotated: this.rotated });
    this.callbacks.onSnap();
    const nextUnplaced = this.spec.tiles.find((t) => !this.placed.has(t.id));
    this.selectedId = nextUnplaced ? nextUnplaced.id : null;
    this.rotated = false;
    this.render();
    this.callbacks.onChange(this.placed.size, this.spec.tiles.length);
    if (this.placed.size === this.spec.tiles.length) {
      this.callbacks.onComplete();
    }
  }
  render() {
    if (!this.spec) return;
    const { gridCols, gridRows, tiles } = this.spec;
    const totalArea = gridCols * gridRows;
    let covered = 0;
    for (const p of this.placed.values()) covered += p.tile.area;
    this.statusEl.textContent = `Scrap Sheet: ${gridCols} \xD7 ${gridRows} cm (${totalArea} cm\xB2) \u2014 Packed: ${covered}/${totalArea} cm\xB2 (${totalArea - covered} cm\xB2 left)`;
    this.gridEl.innerHTML = "";
    this.gridEl.style.gridTemplateColumns = `repeat(${gridCols}, minmax(22px, 1fr))`;
    this.gridEl.style.gridTemplateRows = `repeat(${gridRows}, minmax(26px, 1fr))`;
    const cellOwner = Array.from({ length: gridRows }, () => Array(gridCols).fill(null));
    for (const p of this.placed.values()) {
      const { w, h } = this.getDims(p.tile, p.rotated);
      for (let r = p.row; r < p.row + h; r++) {
        for (let c = p.col; c < p.col + w; c++) {
          if (r >= 0 && r < gridRows && c >= 0 && c < gridCols) {
            cellOwner[r][c] = p;
          }
        }
      }
    }
    const selectedTile = this.selectedId ? tiles.find((t) => t.id === this.selectedId) ?? null : null;
    const previewValid = selectedTile && this.hoverCell ? this.canPlace(selectedTile, this.hoverCell.col, this.hoverCell.row, this.rotated) : false;
    const previewDims = selectedTile ? this.getDims(selectedTile, this.rotated) : null;
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "scrap-cell";
        const owner = cellOwner[r][c];
        if (owner) {
          cell.style.background = owner.tile.color;
          cell.classList.add("filled");
          if (c === owner.col && r === owner.row) {
            cell.textContent = `${owner.tile.area}`;
            cell.title = `${owner.tile.label} (click to remove)`;
          }
          cell.addEventListener("click", () => {
            this.placed.delete(owner.tile.id);
            this.selectedId = owner.tile.id;
            this.rotated = owner.rotated;
            this.callbacks.onSnap();
            this.render();
            this.callbacks.onChange(this.placed.size, tiles.length);
          });
        } else {
          if (selectedTile && this.hoverCell && previewDims && c >= this.hoverCell.col && c < this.hoverCell.col + previewDims.w && r >= this.hoverCell.row && r < this.hoverCell.row + previewDims.h) {
            cell.classList.add(previewValid ? "preview-ok" : "preview-bad");
          }
          cell.addEventListener("pointerenter", () => {
            this.hoverCell = { col: c, row: r };
            this.render();
          });
          cell.addEventListener("click", () => {
            this.tryPlaceAt(c, r);
          });
        }
        this.gridEl.appendChild(cell);
      }
    }
    this.trayEl.innerHTML = "";
    for (const tile of tiles) {
      const isPlaced = this.placed.has(tile.id);
      const isSelected = this.selectedId === tile.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scrap-tile-chip${isSelected ? " selected" : ""}${isPlaced ? " placed" : ""}`;
      const dims = isSelected ? this.getDims(tile, this.rotated) : { w: tile.w, h: tile.h };
      btn.innerHTML = `<span class="swatch" style="background:${tile.color}"></span><span>${tile.label} \u2192 <strong>${dims.w}\xD7${dims.h}</strong></span>`;
      btn.addEventListener("click", () => {
        if (isPlaced) {
          this.placed.delete(tile.id);
          this.callbacks.onChange(this.placed.size, tiles.length);
        }
        this.selectedId = tile.id;
        this.rotated = false;
        this.callbacks.onSnap();
        this.render();
      });
      this.trayEl.appendChild(btn);
    }
    const selDims = selectedTile ? this.getDims(selectedTile, this.rotated) : null;
    this.rotateBtn.textContent = selDims ? `Rotate 90\xB0 (${selDims.w}\xD7${selDims.h})` : "Rotate 90\xB0";
    this.rotateBtn.disabled = !selectedTile;
  }
};

// src/main.ts
var DEFAULT_SAVE = {
  schemaVersion: 1,
  unlockedLevel: 0,
  completedLevels: [],
  starsByLevel: {},
  highScore: 0
};
var SAVE_KEY = "origami_net_packer_v1";
var canvas = document.getElementById("game-canvas");
var hudLayer = document.getElementById("hud-layer");
var titleOverlay = document.getElementById("title-overlay");
var btnStart = document.getElementById("btn-start");
var hudOrderTag = document.getElementById("hud-order-tag");
var hudOrderTitle = document.getElementById("hud-order-title");
var hudOrderSub = document.getElementById("hud-order-sub");
var hudScore = document.getElementById("hud-score");
var hudTip = document.getElementById("hud-tip");
var slipProgress = document.getElementById("slip-progress");
var faceListEl = document.getElementById("face-list");
var measuredSumText = document.getElementById("measured-sum-text");
var orderAreaVal = document.getElementById("order-area-val");
var btnUseSum = document.getElementById("btn-use-sum");
var btnSubmitOrder = document.getElementById("btn-submit-order");
var btnFoldToggle = document.getElementById("btn-fold-toggle");
var foldSlider = document.getElementById("fold-slider");
var btnCamIso = document.getElementById("btn-cam-iso");
var btnCamTop = document.getElementById("btn-cam-top");
var btnCamBack = document.getElementById("btn-cam-back");
var btnOrders = document.getElementById("btn-orders");
var btnMute = document.getElementById("btn-mute");
var hoverTooltip = document.getElementById("hover-tooltip");
var measurePopover = document.getElementById("measure-popover");
var popFaceName = document.getElementById("pop-face-name");
var popFormula = document.getElementById("pop-formula");
var popChoices = document.getElementById("pop-choices");
var popFeedback = document.getElementById("pop-feedback");
var popClose = document.getElementById("pop-close");
var scrapModal = document.getElementById("scrap-modal");
var scrapGridEl = document.getElementById("scrap-grid");
var scrapTrayEl = document.getElementById("scrap-tray");
var scrapStatusEl = document.getElementById("scrap-status");
var btnScrapRotate = document.getElementById("btn-scrap-rotate");
var btnScrapClear = document.getElementById("btn-scrap-clear");
var btnScrapClose = document.getElementById("btn-scrap-close");
var resultBanner = document.getElementById("result-banner");
var resultStamp = document.getElementById("result-stamp");
var resultMsg = document.getElementById("result-msg");
var btnResultPrimary = document.getElementById("btn-result-primary");
var btnResultSecondary = document.getElementById("btn-result-secondary");
var levelsModal = document.getElementById("levels-modal");
var levelsGrid = document.getElementById("levels-grid");
var btnLevelsClose = document.getElementById("btn-levels-close");
var audio = createAudio({
  bgmVolume: 0.32,
  sfxVolume: 0.72,
  muteStorageKey: "origami_net_packer_muted"
});
var audioUnlocked = false;
function ensureAudioUnlocked() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audio.unlock();
  audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
  refreshMuteButton();
}
function refreshMuteButton() {
  btnMute.textContent = audio.isMuted() ? "Sound: OFF" : "Sound: ON";
}
var saveData = structuredClone(DEFAULT_SAVE);
var screen = "title";
var phase = "unfold_measure";
var levelIndex = 0;
var score = 0;
var lives = 3;
var paused = false;
var orderedArea = 0;
var activePopoverFace = null;
var measuredFaceIds = /* @__PURE__ */ new Set();
var missedFaceIds = /* @__PURE__ */ new Set();
var titleDemoTime = 0;
function currentLevel() {
  return LEVELS[levelIndex] ?? LEVELS[0];
}
function getMeasuredSum() {
  let sum = 0;
  for (const f of currentLevel().faces) {
    if (measuredFaceIds.has(f.id)) sum += f.area;
  }
  return sum;
}
var studio = new StudioScene(canvas, {
  onFaceHover(face, sx, sy) {
    if (!face || screen !== "playing" || measurePopover.classList.contains("open") || scrapModal.classList.contains("open")) {
      hoverTooltip.style.display = "none";
      return;
    }
    const isMeasured = measuredFaceIds.has(face.id);
    const dimLabel = face.shape === "triangle" ? `b=${face.dimA} cm, h=${face.dimB} cm` : `${face.dimA} \xD7 ${face.dimB} cm`;
    hoverTooltip.textContent = isMeasured ? `${face.label}: ${face.area} cm\xB2 \u2713` : `${face.label} (${dimLabel}) \u2014 Tap to measure`;
    hoverTooltip.style.left = `${sx}px`;
    hoverTooltip.style.top = `${sy}px`;
    hoverTooltip.style.display = "block";
  },
  onFaceClick(face) {
    if (screen !== "playing" || scrapModal.classList.contains("open")) return;
    ensureAudioUnlocked();
    audio.playSfx("click");
    openMeasurePopover(face);
  }
});
var scrapPacker = new ScrapPackerController(
  scrapGridEl,
  scrapTrayEl,
  scrapStatusEl,
  btnScrapRotate,
  btnScrapClear,
  {
    onSnap: () => audio.playSfx("snap"),
    onInvalid: () => audio.playSfx("oops"),
    onChange: () => syncGameHandleState(),
    onComplete: () => {
      scrapModal.classList.remove("open");
      completeOrderSuccess();
    }
  }
);
function buildStateSnapshot() {
  const lvl = currentLevel();
  const scrapProg = scrapPacker.getProgress();
  return {
    screen,
    score,
    lives,
    levelIndex,
    levelTitle: lvl.title,
    phase,
    foldAmount: Math.round(studio.getFoldCurrent() * 100) / 100,
    measuredFaceIds: [...measuredFaceIds],
    totalFaces: lvl.faces.length,
    measuredSum: getMeasuredSum(),
    orderedArea,
    targetArea: lvl.totalSurfaceArea,
    scrapPackedCount: scrapProg.packed,
    scrapTotalCount: scrapProg.total,
    player: { x: 0, y: 0, z: 0 }
  };
}
function syncGameHandleState() {
  if (window.game) {
    window.game.state = buildStateSnapshot();
  }
}
function refreshOrderSlip() {
  const lvl = currentLevel();
  hudOrderTag.textContent = lvl.orderNumber;
  hudOrderTitle.textContent = lvl.title;
  hudOrderSub.textContent = `${lvl.solidLabel} \xB7 ${lvl.wrapName}`;
  hudScore.textContent = `Score: ${score}`;
  hudTip.textContent = lvl.tip;
  slipProgress.textContent = `${measuredFaceIds.size} / ${lvl.faces.length} faces`;
  const sum = getMeasuredSum();
  measuredSumText.textContent = `${sum} cm\xB2`;
  orderAreaVal.textContent = `${orderedArea} cm\xB2`;
  btnUseSum.textContent = `Use Measured Sum (${sum} cm\xB2)`;
  btnSubmitOrder.textContent = lvl.scrapBudget ? "Order & Pack Sheet!" : "Order & Fold!";
  faceListEl.innerHTML = "";
  for (const face of lvl.faces) {
    const isMeasured = measuredFaceIds.has(face.id);
    const isMissed = missedFaceIds.has(face.id);
    const row = document.createElement("button");
    row.type = "button";
    row.className = `face-row${isMeasured ? " measured" : ""}${isMissed ? " missed" : ""}`;
    const dimShort = face.shape === "triangle" ? `b=${face.dimA}, h=${face.dimB}` : `${face.dimA}\xD7${face.dimB}`;
    row.innerHTML = `
      <span class="face-row-name">${face.label}</span>
      <span class="face-row-val">${isMeasured ? `${face.area} cm\xB2 \u2713` : dimShort}</span>
    `;
    row.addEventListener("click", () => {
      ensureAudioUnlocked();
      audio.playSfx("click");
      openMeasurePopover(face);
    });
    faceListEl.appendChild(row);
  }
  syncGameHandleState();
}
function setFoldUI(t, playSfx = false, immediate = false) {
  const prev = studio.getFoldCurrent();
  studio.setFoldTarget(t, immediate);
  foldSlider.value = String(Math.round(t * 100));
  btnFoldToggle.textContent = t > 0.5 ? "Unfold Net" : "Fold 3D Box";
  if (playSfx && Math.abs(t - prev) > 0.08) {
    audio.playSfx(t < prev ? "unfold" : "fold");
  }
  syncGameHandleState();
}
function loadLevel(idx) {
  levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
  const lvl = currentLevel();
  phase = "unfold_measure";
  measuredFaceIds.clear();
  missedFaceIds.clear();
  orderedArea = 0;
  closeMeasurePopover();
  scrapModal.classList.remove("open");
  resultBanner.classList.remove("open", "warn");
  studio.loadLevel(lvl);
  if (screen === "playing") {
    setFoldUI(0, true, false);
  } else {
    setFoldUI(1, false, true);
  }
  refreshOrderSlip();
  renderLevelsModal();
}
function openMeasurePopover(face) {
  activePopoverFace = face;
  hoverTooltip.style.display = "none";
  popFaceName.textContent = face.label;
  popFeedback.textContent = "";
  const formulaLabel = face.shape === "triangle" ? "Triangle Area = \xBD \xD7 base \xD7 height" : "Rectangle Area = length \xD7 width";
  const expr = face.shape === "triangle" ? `\xBD \xD7 ${face.dimA} cm \xD7 ${face.dimB} cm = ? cm\xB2` : `${face.dimA} cm \xD7 ${face.dimB} cm = ? cm\xB2`;
  popFormula.innerHTML = `<small>${formulaLabel}</small>${expr}`;
  const choices = buildAreaChoices(face.area, face.shape, face.dimA, face.dimB);
  popChoices.innerHTML = "";
  for (const val of choices) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.textContent = `${val} cm\xB2`;
    btn.addEventListener("click", () => {
      if (val === face.area) {
        markFaceMeasured(face.id);
        closeMeasurePopover();
      } else {
        btn.classList.add("wrong");
        audio.playSfx("oops");
        popFeedback.textContent = face.shape === "triangle" ? `Not quite! Remember to multiply by \xBD: \xBD \xD7 ${face.dimA} \xD7 ${face.dimB}.` : `Not quite! Multiply the two side lengths: ${face.dimA} \xD7 ${face.dimB}.`;
      }
    });
    popChoices.appendChild(btn);
  }
  measurePopover.classList.add("open");
}
function closeMeasurePopover() {
  activePopoverFace = null;
  measurePopover.classList.remove("open");
}
function markFaceMeasured(faceId) {
  const wasNew = !measuredFaceIds.has(faceId);
  measuredFaceIds.add(faceId);
  missedFaceIds.delete(faceId);
  studio.setFaceMeasured(faceId, true);
  if (wasNew) {
    audio.playSfx("measure");
    orderedArea = getMeasuredSum();
  }
  refreshOrderSlip();
}
function completeOrderSuccess() {
  const lvl = currentLevel();
  phase = "folding_result";
  missedFaceIds.clear();
  setFoldUI(1, false);
  studio.triggerCelebrate();
  audio.playSfx("success");
  const bonus = lvl.scrapBudget ? 150 : 100;
  score += bonus;
  if (!saveData.completedLevels.includes(lvl.id)) {
    saveData.completedLevels.push(lvl.id);
  }
  saveData.starsByLevel[lvl.id] = 3;
  saveData.unlockedLevel = Math.max(saveData.unlockedLevel, Math.min(LEVELS.length - 1, levelIndex + 1));
  saveData.highScore = Math.max(saveData.highScore, score);
  void saveState(SAVE_KEY, saveData);
  refreshOrderSlip();
  const isLast = levelIndex >= LEVELS.length - 1;
  resultBanner.classList.remove("warn");
  resultStamp.textContent = "Zero-Waste Success!";
  resultMsg.textContent = isLast ? `Master Packaging Designer! Every face of the ${lvl.title} is wrapped with exact ${lvl.totalSurfaceArea} cm\xB2 and 0 waste!` : `Exact ${lvl.totalSurfaceArea} cm\xB2 wrapping sheet! Zero scraps wasted and a satin bow on top (+${bonus} pts).`;
  btnResultPrimary.textContent = isLast ? "Play Again from Order #01" : "Next Order \u2192";
  btnResultPrimary.onclick = () => {
    ensureAudioUnlocked();
    audio.playSfx("click");
    resultBanner.classList.remove("open");
    loadLevel(isLast ? 0 : levelIndex + 1);
  };
  btnResultSecondary.textContent = "Inspect 3D";
  btnResultSecondary.onclick = () => {
    audio.playSfx("click");
    resultBanner.classList.remove("open");
  };
  resultBanner.classList.add("open");
  syncGameHandleState();
}
function submitOrder(explicitArea) {
  if (typeof explicitArea === "number" && Number.isFinite(explicitArea)) {
    orderedArea = Math.max(0, Math.round(explicitArea));
  }
  const lvl = currentLevel();
  closeMeasurePopover();
  audio.playSfx("order");
  const missed = lvl.faces.filter((f) => !measuredFaceIds.has(f.id));
  if (missed.length > 0) {
    phase = "folding_result";
    missedFaceIds.clear();
    for (const m of missed) missedFaceIds.add(m.id);
    studio.highlightMissedFaces(missed.map((m) => m.id));
    setFoldUI(1, false);
    studio.triggerMissedInspect();
    audio.playSfx("oops");
    refreshOrderSlip();
    const names = missed.slice(0, 2).map((m) => m.label).join(" & ");
    const more = missed.length > 2 ? ` (+${missed.length - 2} more)` : "";
    resultBanner.classList.add("warn");
    resultStamp.textContent = "Bare Cardboard Spotted!";
    resultMsg.textContent = `Oops! You missed the ${names}${more} \u2014 bare cardboard is showing! Unfold the net and measure every face.`;
    btnResultPrimary.textContent = "Unfold & Fix";
    btnResultPrimary.onclick = () => {
      audio.playSfx("unfold");
      resultBanner.classList.remove("open");
      phase = "unfold_measure";
      setFoldUI(0, false);
      syncGameHandleState();
    };
    btnResultSecondary.textContent = "Keep Inspecting";
    btnResultSecondary.onclick = () => {
      resultBanner.classList.remove("open");
    };
    resultBanner.classList.add("open");
    syncGameHandleState();
    return;
  }
  if (orderedArea < lvl.totalSurfaceArea) {
    phase = "folding_result";
    setFoldUI(1, false);
    studio.triggerMissedInspect();
    audio.playSfx("oops");
    resultBanner.classList.add("warn");
    resultStamp.textContent = "Short on Wrapping Paper!";
    resultMsg.textContent = `You ordered ${orderedArea} cm\xB2, which is ${lvl.totalSurfaceArea - orderedArea} cm\xB2 too small! Add up all ${lvl.faces.length} measured faces.`;
    btnResultPrimary.textContent = "Adjust Order";
    btnResultPrimary.onclick = () => {
      audio.playSfx("click");
      resultBanner.classList.remove("open");
      phase = "unfold_measure";
      setFoldUI(0, false);
      syncGameHandleState();
    };
    btnResultSecondary.textContent = "Close";
    btnResultSecondary.onclick = () => resultBanner.classList.remove("open");
    resultBanner.classList.add("open");
    syncGameHandleState();
    return;
  }
  if (orderedArea > lvl.totalSurfaceArea) {
    const excess = orderedArea - lvl.totalSurfaceArea;
    phase = "folding_result";
    setFoldUI(1, false);
    studio.triggerWasteScraps(excess);
    audio.playSfx("oops");
    resultBanner.classList.add("warn");
    resultStamp.textContent = `${excess} cm\xB2 Paper Wasted!`;
    resultMsg.textContent = `The box is wrapped, but ordering ${orderedArea} cm\xB2 left ${excess} cm\xB2 of excess scraps! Order the exact surface area for Zero-Waste.`;
    btnResultPrimary.textContent = "Adjust Order";
    btnResultPrimary.onclick = () => {
      audio.playSfx("click");
      resultBanner.classList.remove("open");
      phase = "unfold_measure";
      syncGameHandleState();
    };
    btnResultSecondary.textContent = "Close";
    btnResultSecondary.onclick = () => resultBanner.classList.remove("open");
    resultBanner.classList.add("open");
    syncGameHandleState();
    return;
  }
  if (lvl.scrapBudget) {
    phase = "scrap_pack";
    scrapPacker.load(lvl.scrapBudget);
    scrapModal.classList.add("open");
    syncGameHandleState();
    return;
  }
  completeOrderSuccess();
}
function renderLevelsModal() {
  levelsGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const done = saveData.completedLevels.includes(lvl.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `level-item${idx === levelIndex ? " active" : ""}`;
    btn.innerHTML = `
      <strong>${lvl.orderNumber}: ${lvl.title} ${done ? "\u2605" : ""}</strong>
      <span>${lvl.solidLabel} \xB7 ${lvl.totalSurfaceArea} cm\xB2</span>
    `;
    btn.addEventListener("click", () => {
      ensureAudioUnlocked();
      audio.playSfx("click");
      levelsModal.classList.remove("open");
      loadLevel(idx);
    });
    levelsGrid.appendChild(btn);
  });
}
function startGame() {
  ensureAudioUnlocked();
  audio.playSfx("unfold");
  screen = "playing";
  titleOverlay.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  studio.setInteractionEnabled(true);
  loadLevel(levelIndex);
  syncGameHandleState();
}
btnStart.addEventListener("click", () => {
  if (btnStart.disabled) return;
  startGame();
});
btnMute.addEventListener("click", () => {
  ensureAudioUnlocked();
  audio.toggleMute();
  refreshMuteButton();
});
btnOrders.addEventListener("click", () => {
  ensureAudioUnlocked();
  audio.playSfx("click");
  renderLevelsModal();
  levelsModal.classList.add("open");
});
btnLevelsClose.addEventListener("click", () => {
  audio.playSfx("click");
  levelsModal.classList.remove("open");
});
btnFoldToggle.addEventListener("click", () => {
  ensureAudioUnlocked();
  const next = studio.getFoldCurrent() > 0.5 ? 0 : 1;
  setFoldUI(next, true);
});
foldSlider.addEventListener("input", () => {
  ensureAudioUnlocked();
  const t = Number(foldSlider.value) / 100;
  studio.setFoldTarget(t, false);
  btnFoldToggle.textContent = t > 0.5 ? "Unfold Net" : "Fold 3D Box";
  syncGameHandleState();
});
btnCamIso.addEventListener("click", () => {
  ensureAudioUnlocked();
  audio.playSfx("click");
  studio.setCameraPreset("iso");
});
btnCamTop.addEventListener("click", () => {
  ensureAudioUnlocked();
  audio.playSfx("click");
  studio.setCameraPreset("top");
});
btnCamBack.addEventListener("click", () => {
  ensureAudioUnlocked();
  audio.playSfx("click");
  studio.setCameraPreset("back");
});
document.querySelectorAll(".step-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    ensureAudioUnlocked();
    audio.playSfx("click");
    const delta = Number(btn.dataset.delta || "0");
    orderedArea = Math.max(0, Math.min(400, orderedArea + delta));
    refreshOrderSlip();
  });
});
btnUseSum.addEventListener("click", () => {
  ensureAudioUnlocked();
  audio.playSfx("click");
  orderedArea = getMeasuredSum();
  refreshOrderSlip();
});
btnSubmitOrder.addEventListener("click", () => {
  ensureAudioUnlocked();
  submitOrder();
});
popClose.addEventListener("click", () => {
  audio.playSfx("click");
  closeMeasurePopover();
});
btnScrapClose.addEventListener("click", () => {
  audio.playSfx("click");
  scrapModal.classList.remove("open");
  phase = "unfold_measure";
  syncGameHandleState();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (measurePopover.classList.contains("open")) closeMeasurePopover();
    else if (scrapModal.classList.contains("open")) {
      scrapModal.classList.remove("open");
      phase = "unfold_measure";
    } else if (levelsModal.classList.contains("open")) {
      levelsModal.classList.remove("open");
    }
  } else if ((e.key === "r" || e.key === "R") && scrapModal.classList.contains("open")) {
    scrapPacker.toggleRotate();
  } else if (e.key === " " && screen === "playing" && !measurePopover.classList.contains("open") && !scrapModal.classList.contains("open")) {
    e.preventDefault();
    const next = studio.getFoldCurrent() > 0.5 ? 0 : 1;
    setFoldUI(next, true);
  }
});
function stepSimulation(dt) {
  if (paused) return;
  if (screen === "title") {
    titleDemoTime += dt;
    const demoFold = 0.5 + 0.5 * Math.cos(titleDemoTime * 0.75);
    studio.setFoldTarget(demoFold, false);
  }
  studio.step(dt);
  syncGameHandleState();
}
window.game = {
  state: buildStateSnapshot(),
  sim(seconds) {
    const steps = Math.max(1, Math.round(seconds * 60));
    const fixedDt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      stepSimulation(Math.min(fixedDt, 0.05));
    }
    studio.render();
  },
  pause() {
    paused = true;
  },
  resume() {
    paused = false;
  },
  startGame() {
    startGame();
  },
  selectLevel(idx) {
    loadLevel(idx);
  },
  setFold(t) {
    setFoldUI(t, false, true);
  },
  measureFace(faceId) {
    markFaceMeasured(faceId);
  },
  measureAllFaces() {
    for (const f of currentLevel().faces) {
      markFaceMeasured(f.id);
    }
  },
  submitOrder(orderedCm2) {
    submitOrder(orderedCm2);
  },
  autoPackScrap() {
    scrapPacker.autoPack();
  }
};
var timer = new THREE4.Timer();
function animate(now) {
  requestAnimationFrame(animate);
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05);
  stepSimulation(dt);
  studio.render();
}
async function boot() {
  try {
    const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
    saveData = {
      ...structuredClone(DEFAULT_SAVE),
      ...loaded,
      unlockedLevel: Number.isFinite(loaded.unlockedLevel) ? loaded.unlockedLevel : 0,
      highScore: Number.isFinite(loaded.highScore) ? loaded.highScore : 0,
      completedLevels: Array.isArray(loaded.completedLevels) ? loaded.completedLevels : [],
      starsByLevel: loaded.starsByLevel && typeof loaded.starsByLevel === "object" ? loaded.starsByLevel : {}
    };
  } catch {
    saveData = structuredClone(DEFAULT_SAVE);
  }
  registerAutoSave(() => ({ [SAVE_KEY]: saveData }), { intervalMs: 12e3 });
  studio.loadLevel(LEVELS[0]);
  refreshOrderSlip();
  refreshMuteButton();
  await Promise.all([
    audio.load({
      bgm: "assets/audio/bgm_studio.mp3",
      fold: "assets/audio/sfx_fold.wav",
      unfold: "assets/audio/sfx_unfold.wav",
      measure: "assets/audio/sfx_measure.wav",
      order: "assets/audio/sfx_order.wav",
      success: "assets/audio/sfx_success.wav",
      oops: "assets/audio/sfx_oops.wav",
      snap: "assets/audio/sfx_snap.wav",
      click: "assets/audio/sfx_click.wav"
    }),
    studio.loadModelsAndWarmup(),
    document.fonts ? document.fonts.ready : Promise.resolve()
  ]);
  btnStart.disabled = false;
  btnStart.dataset.gate = "ready";
  btnStart.textContent = "Start Wrapping Studio";
  requestAnimationFrame(animate);
}
void boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3N0dWRpb1NjZW5lLnRzIiwgIi4uL3NyYy9uZXRCdWlsZGVyLnRzIiwgIi4uL3NyYy9jb25mZXR0aS50cyIsICIuLi9zcmMvc2NyYXBQYWNrZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTEVWRUxTLCBidWlsZEFyZWFDaG9pY2VzIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgU3R1ZGlvU2NlbmUgfSBmcm9tICcuL3N0dWRpb1NjZW5lJztcbmltcG9ydCB7IFNjcmFwUGFja2VyQ29udHJvbGxlciB9IGZyb20gJy4vc2NyYXBQYWNrZXInO1xuaW1wb3J0IHR5cGUgeyBGYWNlU3BlYywgR2FtZVNjcmVlbiwgR2FtZVN0YXRlU25hcHNob3QsIExldmVsQ29uZmlnLCBPcmRlclBoYXNlLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZExldmVsOiAwLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBzdGFyc0J5TGV2ZWw6IHt9LFxuICBoaWdoU2NvcmU6IDAsXG59O1xuXG5jb25zdCBTQVZFX0tFWSA9ICdvcmlnYW1pX25ldF9wYWNrZXJfdjEnO1xuXG4vLyBET00gRWxlbWVudHNcbmNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuY29uc3QgaHVkTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxheWVyJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBodWRPcmRlclRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb3JkZXItdGFnJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBodWRPcmRlclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vcmRlci10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuY29uc3QgaHVkT3JkZXJTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9yZGVyLXN1YicpIGFzIEhUTUxFbGVtZW50O1xuY29uc3QgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBodWRUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpcCcpIGFzIEhUTUxFbGVtZW50O1xuY29uc3Qgc2xpcFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaXAtcHJvZ3Jlc3MnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IGZhY2VMaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmFjZS1saXN0JykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBtZWFzdXJlZFN1bVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVhc3VyZWQtc3VtLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IG9yZGVyQXJlYVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1hcmVhLXZhbCcpIGFzIEhUTUxFbGVtZW50O1xuY29uc3QgYnRuVXNlU3VtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11c2Utc3VtJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5TdWJtaXRPcmRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VibWl0LW9yZGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5Gb2xkVG9nZ2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1mb2xkLXRvZ2dsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuY29uc3QgZm9sZFNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmb2xkLXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG5jb25zdCBidG5DYW1Jc28gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhbS1pc28nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbmNvbnN0IGJ0bkNhbVRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2FtLXRvcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuY29uc3QgYnRuQ2FtQmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2FtLWJhY2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbmNvbnN0IGJ0bk9yZGVycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tb3JkZXJzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbmNvbnN0IGhvdmVyVG9vbHRpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdob3Zlci10b29sdGlwJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBtZWFzdXJlUG9wb3ZlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWFzdXJlLXBvcG92ZXInKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHBvcEZhY2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvcC1mYWNlLW5hbWUnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHBvcEZvcm11bGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wLWZvcm11bGEnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHBvcENob2ljZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wLWNob2ljZXMnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHBvcEZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvcC1mZWVkYmFjaycpIGFzIEhUTUxFbGVtZW50O1xuY29uc3QgcG9wQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbmNvbnN0IHNjcmFwTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NyYXAtbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHNjcmFwR3JpZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmFwLWdyaWQnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHNjcmFwVHJheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmFwLXRyYXknKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHNjcmFwU3RhdHVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NyYXAtc3RhdHVzJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBidG5TY3JhcFJvdGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2NyYXAtcm90YXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5TY3JhcENsZWFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zY3JhcC1jbGVhcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuY29uc3QgYnRuU2NyYXBDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2NyYXAtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuY29uc3QgcmVzdWx0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1iYW5uZXInKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IHJlc3VsdFN0YW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1zdGFtcCcpIGFzIEhUTUxFbGVtZW50O1xuY29uc3QgcmVzdWx0TXNnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1tc2cnKSBhcyBIVE1MRWxlbWVudDtcbmNvbnN0IGJ0blJlc3VsdFByaW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1wcmltYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5jb25zdCBidG5SZXN1bHRTZWNvbmRhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VsdC1zZWNvbmRhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuY29uc3QgbGV2ZWxzTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGV2ZWxzLW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBsZXZlbHNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xldmVscy1ncmlkJykgYXMgSFRNTEVsZW1lbnQ7XG5jb25zdCBidG5MZXZlbHNDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGV2ZWxzLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbi8vIEF1ZGlvIHNldHVwIHZpYSBAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvXG5jb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgYmdtVm9sdW1lOiAwLjMyLFxuICBzZnhWb2x1bWU6IDAuNzIsXG4gIG11dGVTdG9yYWdlS2V5OiAnb3JpZ2FtaV9uZXRfcGFja2VyX211dGVkJyxcbn0pO1xuXG5sZXQgYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuZnVuY3Rpb24gZW5zdXJlQXVkaW9VbmxvY2tlZCgpOiB2b2lkIHtcbiAgaWYgKGF1ZGlvVW5sb2NrZWQpIHJldHVybjtcbiAgYXVkaW9VbmxvY2tlZCA9IHRydWU7XG4gIGF1ZGlvLnVubG9jaygpO1xuICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gIHJlZnJlc2hNdXRlQnV0dG9uKCk7XG59XG5cbmZ1bmN0aW9uIHJlZnJlc2hNdXRlQnV0dG9uKCk6IHZvaWQge1xuICBidG5NdXRlLnRleHRDb250ZW50ID0gYXVkaW8uaXNNdXRlZCgpID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG59XG5cbi8vIFJ1bnRpbWUgc3RhdGVcbmxldCBzYXZlRGF0YTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbmxldCBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xubGV0IHBoYXNlOiBPcmRlclBoYXNlID0gJ3VuZm9sZF9tZWFzdXJlJztcbmxldCBsZXZlbEluZGV4ID0gMDtcbmxldCBzY29yZSA9IDA7XG5sZXQgbGl2ZXMgPSAzO1xubGV0IHBhdXNlZCA9IGZhbHNlO1xubGV0IG9yZGVyZWRBcmVhID0gMDtcbmxldCBhY3RpdmVQb3BvdmVyRmFjZTogRmFjZVNwZWMgfCBudWxsID0gbnVsbDtcbmNvbnN0IG1lYXN1cmVkRmFjZUlkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuY29uc3QgbWlzc2VkRmFjZUlkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xubGV0IHRpdGxlRGVtb1RpbWUgPSAwO1xuXG5mdW5jdGlvbiBjdXJyZW50TGV2ZWwoKTogTGV2ZWxDb25maWcge1xuICByZXR1cm4gTEVWRUxTW2xldmVsSW5kZXhdID8/IExFVkVMU1swXTtcbn1cblxuZnVuY3Rpb24gZ2V0TWVhc3VyZWRTdW0oKTogbnVtYmVyIHtcbiAgbGV0IHN1bSA9IDA7XG4gIGZvciAoY29uc3QgZiBvZiBjdXJyZW50TGV2ZWwoKS5mYWNlcykge1xuICAgIGlmIChtZWFzdXJlZEZhY2VJZHMuaGFzKGYuaWQpKSBzdW0gKz0gZi5hcmVhO1xuICB9XG4gIHJldHVybiBzdW07XG59XG5cbi8vIDNEIFN0dWRpbyBTY2VuZVxuY29uc3Qgc3R1ZGlvID0gbmV3IFN0dWRpb1NjZW5lKGNhbnZhcywge1xuICBvbkZhY2VIb3ZlcihmYWNlLCBzeCwgc3kpIHtcbiAgICBpZiAoIWZhY2UgfHwgc2NyZWVuICE9PSAncGxheWluZycgfHwgbWVhc3VyZVBvcG92ZXIuY2xhc3NMaXN0LmNvbnRhaW5zKCdvcGVuJykgfHwgc2NyYXBNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ29wZW4nKSkge1xuICAgICAgaG92ZXJUb29sdGlwLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGlzTWVhc3VyZWQgPSBtZWFzdXJlZEZhY2VJZHMuaGFzKGZhY2UuaWQpO1xuICAgIGNvbnN0IGRpbUxhYmVsID0gZmFjZS5zaGFwZSA9PT0gJ3RyaWFuZ2xlJ1xuICAgICAgPyBgYj0ke2ZhY2UuZGltQX0gY20sIGg9JHtmYWNlLmRpbUJ9IGNtYFxuICAgICAgOiBgJHtmYWNlLmRpbUF9IFx1MDBENyAke2ZhY2UuZGltQn0gY21gO1xuICAgIGhvdmVyVG9vbHRpcC50ZXh0Q29udGVudCA9IGlzTWVhc3VyZWRcbiAgICAgID8gYCR7ZmFjZS5sYWJlbH06ICR7ZmFjZS5hcmVhfSBjbVx1MDBCMiBcdTI3MTNgXG4gICAgICA6IGAke2ZhY2UubGFiZWx9ICgke2RpbUxhYmVsfSkgXHUyMDE0IFRhcCB0byBtZWFzdXJlYDtcbiAgICBob3ZlclRvb2x0aXAuc3R5bGUubGVmdCA9IGAke3N4fXB4YDtcbiAgICBob3ZlclRvb2x0aXAuc3R5bGUudG9wID0gYCR7c3l9cHhgO1xuICAgIGhvdmVyVG9vbHRpcC5zdHlsZS5kaXNwbGF5ID0gJ2Jsb2NrJztcbiAgfSxcbiAgb25GYWNlQ2xpY2soZmFjZSkge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzY3JhcE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpKSByZXR1cm47XG4gICAgZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgb3Blbk1lYXN1cmVQb3BvdmVyKGZhY2UpO1xuICB9LFxufSk7XG5cbi8vIFNjcmFwIFBhcGVyIEJ1ZGdldCBDb250cm9sbGVyXG5jb25zdCBzY3JhcFBhY2tlciA9IG5ldyBTY3JhcFBhY2tlckNvbnRyb2xsZXIoXG4gIHNjcmFwR3JpZEVsLFxuICBzY3JhcFRyYXlFbCxcbiAgc2NyYXBTdGF0dXNFbCxcbiAgYnRuU2NyYXBSb3RhdGUsXG4gIGJ0blNjcmFwQ2xlYXIsXG4gIHtcbiAgICBvblNuYXA6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ3NuYXAnKSxcbiAgICBvbkludmFsaWQ6ICgpID0+IGF1ZGlvLnBsYXlTZngoJ29vcHMnKSxcbiAgICBvbkNoYW5nZTogKCkgPT4gc3luY0dhbWVIYW5kbGVTdGF0ZSgpLFxuICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgIHNjcmFwTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgY29tcGxldGVPcmRlclN1Y2Nlc3MoKTtcbiAgICB9LFxuICB9XG4pO1xuXG5mdW5jdGlvbiBidWlsZFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICBjb25zdCBsdmwgPSBjdXJyZW50TGV2ZWwoKTtcbiAgY29uc3Qgc2NyYXBQcm9nID0gc2NyYXBQYWNrZXIuZ2V0UHJvZ3Jlc3MoKTtcbiAgcmV0dXJuIHtcbiAgICBzY3JlZW4sXG4gICAgc2NvcmUsXG4gICAgbGl2ZXMsXG4gICAgbGV2ZWxJbmRleCxcbiAgICBsZXZlbFRpdGxlOiBsdmwudGl0bGUsXG4gICAgcGhhc2UsXG4gICAgZm9sZEFtb3VudDogTWF0aC5yb3VuZChzdHVkaW8uZ2V0Rm9sZEN1cnJlbnQoKSAqIDEwMCkgLyAxMDAsXG4gICAgbWVhc3VyZWRGYWNlSWRzOiBbLi4ubWVhc3VyZWRGYWNlSWRzXSxcbiAgICB0b3RhbEZhY2VzOiBsdmwuZmFjZXMubGVuZ3RoLFxuICAgIG1lYXN1cmVkU3VtOiBnZXRNZWFzdXJlZFN1bSgpLFxuICAgIG9yZGVyZWRBcmVhLFxuICAgIHRhcmdldEFyZWE6IGx2bC50b3RhbFN1cmZhY2VBcmVhLFxuICAgIHNjcmFwUGFja2VkQ291bnQ6IHNjcmFwUHJvZy5wYWNrZWQsXG4gICAgc2NyYXBUb3RhbENvdW50OiBzY3JhcFByb2cudG90YWwsXG4gICAgcGxheWVyOiB7IHg6IDAsIHk6IDAsIHo6IDAgfSxcbiAgfTtcbn1cblxuZnVuY3Rpb24gc3luY0dhbWVIYW5kbGVTdGF0ZSgpOiB2b2lkIHtcbiAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSBidWlsZFN0YXRlU25hcHNob3QoKTtcbiAgfVxufVxuXG5mdW5jdGlvbiByZWZyZXNoT3JkZXJTbGlwKCk6IHZvaWQge1xuICBjb25zdCBsdmwgPSBjdXJyZW50TGV2ZWwoKTtcbiAgaHVkT3JkZXJUYWcudGV4dENvbnRlbnQgPSBsdmwub3JkZXJOdW1iZXI7XG4gIGh1ZE9yZGVyVGl0bGUudGV4dENvbnRlbnQgPSBsdmwudGl0bGU7XG4gIGh1ZE9yZGVyU3ViLnRleHRDb250ZW50ID0gYCR7bHZsLnNvbGlkTGFiZWx9IFx1MDBCNyAke2x2bC53cmFwTmFtZX1gO1xuICBodWRTY29yZS50ZXh0Q29udGVudCA9IGBTY29yZTogJHtzY29yZX1gO1xuICBodWRUaXAudGV4dENvbnRlbnQgPSBsdmwudGlwO1xuXG4gIHNsaXBQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke21lYXN1cmVkRmFjZUlkcy5zaXplfSAvICR7bHZsLmZhY2VzLmxlbmd0aH0gZmFjZXNgO1xuICBjb25zdCBzdW0gPSBnZXRNZWFzdXJlZFN1bSgpO1xuICBtZWFzdXJlZFN1bVRleHQudGV4dENvbnRlbnQgPSBgJHtzdW19IGNtXHUwMEIyYDtcbiAgb3JkZXJBcmVhVmFsLnRleHRDb250ZW50ID0gYCR7b3JkZXJlZEFyZWF9IGNtXHUwMEIyYDtcbiAgYnRuVXNlU3VtLnRleHRDb250ZW50ID0gYFVzZSBNZWFzdXJlZCBTdW0gKCR7c3VtfSBjbVx1MDBCMilgO1xuICBidG5TdWJtaXRPcmRlci50ZXh0Q29udGVudCA9IGx2bC5zY3JhcEJ1ZGdldCA/ICdPcmRlciAmIFBhY2sgU2hlZXQhJyA6ICdPcmRlciAmIEZvbGQhJztcblxuICBmYWNlTGlzdEVsLmlubmVySFRNTCA9ICcnO1xuICBmb3IgKGNvbnN0IGZhY2Ugb2YgbHZsLmZhY2VzKSB7XG4gICAgY29uc3QgaXNNZWFzdXJlZCA9IG1lYXN1cmVkRmFjZUlkcy5oYXMoZmFjZS5pZCk7XG4gICAgY29uc3QgaXNNaXNzZWQgPSBtaXNzZWRGYWNlSWRzLmhhcyhmYWNlLmlkKTtcbiAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICByb3cudHlwZSA9ICdidXR0b24nO1xuICAgIHJvdy5jbGFzc05hbWUgPSBgZmFjZS1yb3cke2lzTWVhc3VyZWQgPyAnIG1lYXN1cmVkJyA6ICcnfSR7aXNNaXNzZWQgPyAnIG1pc3NlZCcgOiAnJ31gO1xuICAgIGNvbnN0IGRpbVNob3J0ID0gZmFjZS5zaGFwZSA9PT0gJ3RyaWFuZ2xlJyA/IGBiPSR7ZmFjZS5kaW1BfSwgaD0ke2ZhY2UuZGltQn1gIDogYCR7ZmFjZS5kaW1BfVx1MDBENyR7ZmFjZS5kaW1CfWA7XG4gICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIGNsYXNzPVwiZmFjZS1yb3ctbmFtZVwiPiR7ZmFjZS5sYWJlbH08L3NwYW4+XG4gICAgICA8c3BhbiBjbGFzcz1cImZhY2Utcm93LXZhbFwiPiR7aXNNZWFzdXJlZCA/IGAke2ZhY2UuYXJlYX0gY21cdTAwQjIgXHUyNzEzYCA6IGRpbVNob3J0fTwvc3Bhbj5cbiAgICBgO1xuICAgIHJvdy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICBvcGVuTWVhc3VyZVBvcG92ZXIoZmFjZSk7XG4gICAgfSk7XG4gICAgZmFjZUxpc3RFbC5hcHBlbmRDaGlsZChyb3cpO1xuICB9XG5cbiAgc3luY0dhbWVIYW5kbGVTdGF0ZSgpO1xufVxuXG5mdW5jdGlvbiBzZXRGb2xkVUkodDogbnVtYmVyLCBwbGF5U2Z4ID0gZmFsc2UsIGltbWVkaWF0ZSA9IGZhbHNlKTogdm9pZCB7XG4gIGNvbnN0IHByZXYgPSBzdHVkaW8uZ2V0Rm9sZEN1cnJlbnQoKTtcbiAgc3R1ZGlvLnNldEZvbGRUYXJnZXQodCwgaW1tZWRpYXRlKTtcbiAgZm9sZFNsaWRlci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKHQgKiAxMDApKTtcbiAgYnRuRm9sZFRvZ2dsZS50ZXh0Q29udGVudCA9IHQgPiAwLjUgPyAnVW5mb2xkIE5ldCcgOiAnRm9sZCAzRCBCb3gnO1xuICBpZiAocGxheVNmeCAmJiBNYXRoLmFicyh0IC0gcHJldikgPiAwLjA4KSB7XG4gICAgYXVkaW8ucGxheVNmeCh0IDwgcHJldiA/ICd1bmZvbGQnIDogJ2ZvbGQnKTtcbiAgfVxuICBzeW5jR2FtZUhhbmRsZVN0YXRlKCk7XG59XG5cbmZ1bmN0aW9uIGxvYWRMZXZlbChpZHg6IG51bWJlcik6IHZvaWQge1xuICBsZXZlbEluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIGlkeCkpO1xuICBjb25zdCBsdmwgPSBjdXJyZW50TGV2ZWwoKTtcbiAgcGhhc2UgPSAndW5mb2xkX21lYXN1cmUnO1xuICBtZWFzdXJlZEZhY2VJZHMuY2xlYXIoKTtcbiAgbWlzc2VkRmFjZUlkcy5jbGVhcigpO1xuICBvcmRlcmVkQXJlYSA9IDA7XG4gIGNsb3NlTWVhc3VyZVBvcG92ZXIoKTtcbiAgc2NyYXBNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gIHJlc3VsdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJywgJ3dhcm4nKTtcblxuICBzdHVkaW8ubG9hZExldmVsKGx2bCk7XG4gIC8vIFN0YXJ0IGNsb3NlZCBvbiBMZXZlbCAxIHRpdGxlLCBvciBnZW50bHkgdW5mb2xkIHRvIDAuMCB3aGVuIGVudGVyaW5nIGEgbGV2ZWwgZHVyaW5nIGdhbWVwbGF5IVxuICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICBzZXRGb2xkVUkoMCwgdHJ1ZSwgZmFsc2UpO1xuICB9IGVsc2Uge1xuICAgIHNldEZvbGRVSSgxLCBmYWxzZSwgdHJ1ZSk7XG4gIH1cbiAgcmVmcmVzaE9yZGVyU2xpcCgpO1xuICByZW5kZXJMZXZlbHNNb2RhbCgpO1xufVxuXG5mdW5jdGlvbiBvcGVuTWVhc3VyZVBvcG92ZXIoZmFjZTogRmFjZVNwZWMpOiB2b2lkIHtcbiAgYWN0aXZlUG9wb3ZlckZhY2UgPSBmYWNlO1xuICBob3ZlclRvb2x0aXAuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgcG9wRmFjZU5hbWUudGV4dENvbnRlbnQgPSBmYWNlLmxhYmVsO1xuICBwb3BGZWVkYmFjay50ZXh0Q29udGVudCA9ICcnO1xuXG4gIGNvbnN0IGZvcm11bGFMYWJlbCA9IGZhY2Uuc2hhcGUgPT09ICd0cmlhbmdsZSdcbiAgICA/ICdUcmlhbmdsZSBBcmVhID0gXHUwMEJEIFx1MDBENyBiYXNlIFx1MDBENyBoZWlnaHQnXG4gICAgOiAnUmVjdGFuZ2xlIEFyZWEgPSBsZW5ndGggXHUwMEQ3IHdpZHRoJztcbiAgY29uc3QgZXhwciA9IGZhY2Uuc2hhcGUgPT09ICd0cmlhbmdsZSdcbiAgICA/IGBcdTAwQkQgXHUwMEQ3ICR7ZmFjZS5kaW1BfSBjbSBcdTAwRDcgJHtmYWNlLmRpbUJ9IGNtID0gPyBjbVx1MDBCMmBcbiAgICA6IGAke2ZhY2UuZGltQX0gY20gXHUwMEQ3ICR7ZmFjZS5kaW1CfSBjbSA9ID8gY21cdTAwQjJgO1xuICBwb3BGb3JtdWxhLmlubmVySFRNTCA9IGA8c21hbGw+JHtmb3JtdWxhTGFiZWx9PC9zbWFsbD4ke2V4cHJ9YDtcblxuICBjb25zdCBjaG9pY2VzID0gYnVpbGRBcmVhQ2hvaWNlcyhmYWNlLmFyZWEsIGZhY2Uuc2hhcGUsIGZhY2UuZGltQSwgZmFjZS5kaW1CKTtcbiAgcG9wQ2hvaWNlcy5pbm5lckhUTUwgPSAnJztcbiAgZm9yIChjb25zdCB2YWwgb2YgY2hvaWNlcykge1xuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICBidG4udGV4dENvbnRlbnQgPSBgJHt2YWx9IGNtXHUwMEIyYDtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodmFsID09PSBmYWNlLmFyZWEpIHtcbiAgICAgICAgbWFya0ZhY2VNZWFzdXJlZChmYWNlLmlkKTtcbiAgICAgICAgY2xvc2VNZWFzdXJlUG9wb3ZlcigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3dyb25nJyk7XG4gICAgICAgIGF1ZGlvLnBsYXlTZngoJ29vcHMnKTtcbiAgICAgICAgcG9wRmVlZGJhY2sudGV4dENvbnRlbnQgPSBmYWNlLnNoYXBlID09PSAndHJpYW5nbGUnXG4gICAgICAgICAgPyBgTm90IHF1aXRlISBSZW1lbWJlciB0byBtdWx0aXBseSBieSBcdTAwQkQ6IFx1MDBCRCBcdTAwRDcgJHtmYWNlLmRpbUF9IFx1MDBENyAke2ZhY2UuZGltQn0uYFxuICAgICAgICAgIDogYE5vdCBxdWl0ZSEgTXVsdGlwbHkgdGhlIHR3byBzaWRlIGxlbmd0aHM6ICR7ZmFjZS5kaW1BfSBcdTAwRDcgJHtmYWNlLmRpbUJ9LmA7XG4gICAgICB9XG4gICAgfSk7XG4gICAgcG9wQ2hvaWNlcy5hcHBlbmRDaGlsZChidG4pO1xuICB9XG5cbiAgbWVhc3VyZVBvcG92ZXIuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xufVxuXG5mdW5jdGlvbiBjbG9zZU1lYXN1cmVQb3BvdmVyKCk6IHZvaWQge1xuICBhY3RpdmVQb3BvdmVyRmFjZSA9IG51bGw7XG4gIG1lYXN1cmVQb3BvdmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbn1cblxuZnVuY3Rpb24gbWFya0ZhY2VNZWFzdXJlZChmYWNlSWQ6IHN0cmluZyk6IHZvaWQge1xuICBjb25zdCB3YXNOZXcgPSAhbWVhc3VyZWRGYWNlSWRzLmhhcyhmYWNlSWQpO1xuICBtZWFzdXJlZEZhY2VJZHMuYWRkKGZhY2VJZCk7XG4gIG1pc3NlZEZhY2VJZHMuZGVsZXRlKGZhY2VJZCk7XG4gIHN0dWRpby5zZXRGYWNlTWVhc3VyZWQoZmFjZUlkLCB0cnVlKTtcbiAgaWYgKHdhc05ldykge1xuICAgIGF1ZGlvLnBsYXlTZngoJ21lYXN1cmUnKTtcbiAgICAvLyBLZWVwIG9yZGVyZWRBcmVhIGhlbHBmdWwgaWYgcGxheWVyIGhhc24ndCBtYW51YWxseSBlZGl0ZWQgaXQgeWV0IG9yIGp1c3QgaW5jcmVtZW50IHNtb290aGx5XG4gICAgb3JkZXJlZEFyZWEgPSBnZXRNZWFzdXJlZFN1bSgpO1xuICB9XG4gIHJlZnJlc2hPcmRlclNsaXAoKTtcbn1cblxuZnVuY3Rpb24gY29tcGxldGVPcmRlclN1Y2Nlc3MoKTogdm9pZCB7XG4gIGNvbnN0IGx2bCA9IGN1cnJlbnRMZXZlbCgpO1xuICBwaGFzZSA9ICdmb2xkaW5nX3Jlc3VsdCc7XG4gIG1pc3NlZEZhY2VJZHMuY2xlYXIoKTtcbiAgc2V0Rm9sZFVJKDEsIGZhbHNlKTtcbiAgc3R1ZGlvLnRyaWdnZXJDZWxlYnJhdGUoKTtcbiAgYXVkaW8ucGxheVNmeCgnc3VjY2VzcycpO1xuXG4gIGNvbnN0IGJvbnVzID0gbHZsLnNjcmFwQnVkZ2V0ID8gMTUwIDogMTAwO1xuICBzY29yZSArPSBib251cztcblxuICAvLyBQZXJzaXN0IHByb2dyZXNzaW9uXG4gIGlmICghc2F2ZURhdGEuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKGx2bC5pZCkpIHtcbiAgICBzYXZlRGF0YS5jb21wbGV0ZWRMZXZlbHMucHVzaChsdmwuaWQpO1xuICB9XG4gIHNhdmVEYXRhLnN0YXJzQnlMZXZlbFtsdmwuaWRdID0gMztcbiAgc2F2ZURhdGEudW5sb2NrZWRMZXZlbCA9IE1hdGgubWF4KHNhdmVEYXRhLnVubG9ja2VkTGV2ZWwsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBsZXZlbEluZGV4ICsgMSkpO1xuICBzYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIHNjb3JlKTtcbiAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHNhdmVEYXRhKTtcblxuICByZWZyZXNoT3JkZXJTbGlwKCk7XG5cbiAgY29uc3QgaXNMYXN0ID0gbGV2ZWxJbmRleCA+PSBMRVZFTFMubGVuZ3RoIC0gMTtcbiAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3dhcm4nKTtcbiAgcmVzdWx0U3RhbXAudGV4dENvbnRlbnQgPSAnWmVyby1XYXN0ZSBTdWNjZXNzISc7XG4gIHJlc3VsdE1zZy50ZXh0Q29udGVudCA9IGlzTGFzdFxuICAgID8gYE1hc3RlciBQYWNrYWdpbmcgRGVzaWduZXIhIEV2ZXJ5IGZhY2Ugb2YgdGhlICR7bHZsLnRpdGxlfSBpcyB3cmFwcGVkIHdpdGggZXhhY3QgJHtsdmwudG90YWxTdXJmYWNlQXJlYX0gY21cdTAwQjIgYW5kIDAgd2FzdGUhYFxuICAgIDogYEV4YWN0ICR7bHZsLnRvdGFsU3VyZmFjZUFyZWF9IGNtXHUwMEIyIHdyYXBwaW5nIHNoZWV0ISBaZXJvIHNjcmFwcyB3YXN0ZWQgYW5kIGEgc2F0aW4gYm93IG9uIHRvcCAoKyR7Ym9udXN9IHB0cykuYDtcbiAgYnRuUmVzdWx0UHJpbWFyeS50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdQbGF5IEFnYWluIGZyb20gT3JkZXIgIzAxJyA6ICdOZXh0IE9yZGVyIFx1MjE5Mic7XG4gIGJ0blJlc3VsdFByaW1hcnkub25jbGljayA9ICgpID0+IHtcbiAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICByZXN1bHRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIGxvYWRMZXZlbChpc0xhc3QgPyAwIDogbGV2ZWxJbmRleCArIDEpO1xuICB9O1xuICBidG5SZXN1bHRTZWNvbmRhcnkudGV4dENvbnRlbnQgPSAnSW5zcGVjdCAzRCc7XG4gIGJ0blJlc3VsdFNlY29uZGFyeS5vbmNsaWNrID0gKCkgPT4ge1xuICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgfTtcbiAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcbiAgc3luY0dhbWVIYW5kbGVTdGF0ZSgpO1xufVxuXG5mdW5jdGlvbiBzdWJtaXRPcmRlcihleHBsaWNpdEFyZWE/OiBudW1iZXIpOiB2b2lkIHtcbiAgaWYgKHR5cGVvZiBleHBsaWNpdEFyZWEgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShleHBsaWNpdEFyZWEpKSB7XG4gICAgb3JkZXJlZEFyZWEgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKGV4cGxpY2l0QXJlYSkpO1xuICB9XG4gIGNvbnN0IGx2bCA9IGN1cnJlbnRMZXZlbCgpO1xuICBjbG9zZU1lYXN1cmVQb3BvdmVyKCk7XG4gIGF1ZGlvLnBsYXlTZngoJ29yZGVyJyk7XG5cbiAgY29uc3QgbWlzc2VkID0gbHZsLmZhY2VzLmZpbHRlcigoZikgPT4gIW1lYXN1cmVkRmFjZUlkcy5oYXMoZi5pZCkpO1xuICBpZiAobWlzc2VkLmxlbmd0aCA+IDApIHtcbiAgICAvLyBGb2xkIGNsb3NlZCBhbmQgcmV2ZWFsIHRoZSBiYXJlIGtyYWZ0IGNhcmRib2FyZCBvbiB0aGUgbWlzc2VkIGZhY2UocykhXG4gICAgcGhhc2UgPSAnZm9sZGluZ19yZXN1bHQnO1xuICAgIG1pc3NlZEZhY2VJZHMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IG0gb2YgbWlzc2VkKSBtaXNzZWRGYWNlSWRzLmFkZChtLmlkKTtcbiAgICBzdHVkaW8uaGlnaGxpZ2h0TWlzc2VkRmFjZXMobWlzc2VkLm1hcCgobSkgPT4gbS5pZCkpO1xuICAgIHNldEZvbGRVSSgxLCBmYWxzZSk7XG4gICAgc3R1ZGlvLnRyaWdnZXJNaXNzZWRJbnNwZWN0KCk7XG4gICAgYXVkaW8ucGxheVNmeCgnb29wcycpO1xuICAgIHJlZnJlc2hPcmRlclNsaXAoKTtcblxuICAgIGNvbnN0IG5hbWVzID0gbWlzc2VkLnNsaWNlKDAsIDIpLm1hcCgobSkgPT4gbS5sYWJlbCkuam9pbignICYgJyk7XG4gICAgY29uc3QgbW9yZSA9IG1pc3NlZC5sZW5ndGggPiAyID8gYCAoKyR7bWlzc2VkLmxlbmd0aCAtIDJ9IG1vcmUpYCA6ICcnO1xuICAgIHJlc3VsdEJhbm5lci5jbGFzc0xpc3QuYWRkKCd3YXJuJyk7XG4gICAgcmVzdWx0U3RhbXAudGV4dENvbnRlbnQgPSAnQmFyZSBDYXJkYm9hcmQgU3BvdHRlZCEnO1xuICAgIHJlc3VsdE1zZy50ZXh0Q29udGVudCA9IGBPb3BzISBZb3UgbWlzc2VkIHRoZSAke25hbWVzfSR7bW9yZX0gXHUyMDE0IGJhcmUgY2FyZGJvYXJkIGlzIHNob3dpbmchIFVuZm9sZCB0aGUgbmV0IGFuZCBtZWFzdXJlIGV2ZXJ5IGZhY2UuYDtcbiAgICBidG5SZXN1bHRQcmltYXJ5LnRleHRDb250ZW50ID0gJ1VuZm9sZCAmIEZpeCc7XG4gICAgYnRuUmVzdWx0UHJpbWFyeS5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgndW5mb2xkJyk7XG4gICAgICByZXN1bHRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgcGhhc2UgPSAndW5mb2xkX21lYXN1cmUnO1xuICAgICAgc2V0Rm9sZFVJKDAsIGZhbHNlKTtcbiAgICAgIHN5bmNHYW1lSGFuZGxlU3RhdGUoKTtcbiAgICB9O1xuICAgIGJ0blJlc3VsdFNlY29uZGFyeS50ZXh0Q29udGVudCA9ICdLZWVwIEluc3BlY3RpbmcnO1xuICAgIGJ0blJlc3VsdFNlY29uZGFyeS5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICB9O1xuICAgIHJlc3VsdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgc3luY0dhbWVIYW5kbGVTdGF0ZSgpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIC8vIEFsbCBmYWNlcyBtZWFzdXJlZCEgTm93IGNoZWNrIGV4YWN0IG9yZGVyZWRBcmVhIHZzIHRvdGFsU3VyZmFjZUFyZWFcbiAgaWYgKG9yZGVyZWRBcmVhIDwgbHZsLnRvdGFsU3VyZmFjZUFyZWEpIHtcbiAgICBwaGFzZSA9ICdmb2xkaW5nX3Jlc3VsdCc7XG4gICAgc2V0Rm9sZFVJKDEsIGZhbHNlKTtcbiAgICBzdHVkaW8udHJpZ2dlck1pc3NlZEluc3BlY3QoKTtcbiAgICBhdWRpby5wbGF5U2Z4KCdvb3BzJyk7XG4gICAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICByZXN1bHRTdGFtcC50ZXh0Q29udGVudCA9ICdTaG9ydCBvbiBXcmFwcGluZyBQYXBlciEnO1xuICAgIHJlc3VsdE1zZy50ZXh0Q29udGVudCA9IGBZb3Ugb3JkZXJlZCAke29yZGVyZWRBcmVhfSBjbVx1MDBCMiwgd2hpY2ggaXMgJHtsdmwudG90YWxTdXJmYWNlQXJlYSAtIG9yZGVyZWRBcmVhfSBjbVx1MDBCMiB0b28gc21hbGwhIEFkZCB1cCBhbGwgJHtsdmwuZmFjZXMubGVuZ3RofSBtZWFzdXJlZCBmYWNlcy5gO1xuICAgIGJ0blJlc3VsdFByaW1hcnkudGV4dENvbnRlbnQgPSAnQWRqdXN0IE9yZGVyJztcbiAgICBidG5SZXN1bHRQcmltYXJ5Lm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHBoYXNlID0gJ3VuZm9sZF9tZWFzdXJlJztcbiAgICAgIHNldEZvbGRVSSgwLCBmYWxzZSk7XG4gICAgICBzeW5jR2FtZUhhbmRsZVN0YXRlKCk7XG4gICAgfTtcbiAgICBidG5SZXN1bHRTZWNvbmRhcnkudGV4dENvbnRlbnQgPSAnQ2xvc2UnO1xuICAgIGJ0blJlc3VsdFNlY29uZGFyeS5vbmNsaWNrID0gKCkgPT4gcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICByZXN1bHRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICAgIHN5bmNHYW1lSGFuZGxlU3RhdGUoKTtcbiAgICByZXR1cm47XG4gIH1cblxuICBpZiAob3JkZXJlZEFyZWEgPiBsdmwudG90YWxTdXJmYWNlQXJlYSkge1xuICAgIGNvbnN0IGV4Y2VzcyA9IG9yZGVyZWRBcmVhIC0gbHZsLnRvdGFsU3VyZmFjZUFyZWE7XG4gICAgcGhhc2UgPSAnZm9sZGluZ19yZXN1bHQnO1xuICAgIHNldEZvbGRVSSgxLCBmYWxzZSk7XG4gICAgc3R1ZGlvLnRyaWdnZXJXYXN0ZVNjcmFwcyhleGNlc3MpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ29vcHMnKTtcbiAgICByZXN1bHRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnd2FybicpO1xuICAgIHJlc3VsdFN0YW1wLnRleHRDb250ZW50ID0gYCR7ZXhjZXNzfSBjbVx1MDBCMiBQYXBlciBXYXN0ZWQhYDtcbiAgICByZXN1bHRNc2cudGV4dENvbnRlbnQgPSBgVGhlIGJveCBpcyB3cmFwcGVkLCBidXQgb3JkZXJpbmcgJHtvcmRlcmVkQXJlYX0gY21cdTAwQjIgbGVmdCAke2V4Y2Vzc30gY21cdTAwQjIgb2YgZXhjZXNzIHNjcmFwcyEgT3JkZXIgdGhlIGV4YWN0IHN1cmZhY2UgYXJlYSBmb3IgWmVyby1XYXN0ZS5gO1xuICAgIGJ0blJlc3VsdFByaW1hcnkudGV4dENvbnRlbnQgPSAnQWRqdXN0IE9yZGVyJztcbiAgICBidG5SZXN1bHRQcmltYXJ5Lm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgcmVzdWx0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHBoYXNlID0gJ3VuZm9sZF9tZWFzdXJlJztcbiAgICAgIHN5bmNHYW1lSGFuZGxlU3RhdGUoKTtcbiAgICB9O1xuICAgIGJ0blJlc3VsdFNlY29uZGFyeS50ZXh0Q29udGVudCA9ICdDbG9zZSc7XG4gICAgYnRuUmVzdWx0U2Vjb25kYXJ5Lm9uY2xpY2sgPSAoKSA9PiByZXN1bHRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIHJlc3VsdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgc3luY0dhbWVIYW5kbGVTdGF0ZSgpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIC8vIEV4YWN0IGNtXHUwMEIyIG1hdGNoISBJZiB0aGlzIGxldmVsIGhhcyBhIFNjcmFwIFBhcGVyIEJ1ZGdldCBzaGVldCwgb3BlbiB0aGUgcGFja2luZyBzdGVwIVxuICBpZiAobHZsLnNjcmFwQnVkZ2V0KSB7XG4gICAgcGhhc2UgPSAnc2NyYXBfcGFjayc7XG4gICAgc2NyYXBQYWNrZXIubG9hZChsdmwuc2NyYXBCdWRnZXQpO1xuICAgIHNjcmFwTW9kYWwuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICAgIHN5bmNHYW1lSGFuZGxlU3RhdGUoKTtcbiAgICByZXR1cm47XG4gIH1cblxuICBjb21wbGV0ZU9yZGVyU3VjY2VzcygpO1xufVxuXG5mdW5jdGlvbiByZW5kZXJMZXZlbHNNb2RhbCgpOiB2b2lkIHtcbiAgbGV2ZWxzR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgTEVWRUxTLmZvckVhY2goKGx2bCwgaWR4KSA9PiB7XG4gICAgY29uc3QgZG9uZSA9IHNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwuaWQpO1xuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgYnRuLmNsYXNzTmFtZSA9IGBsZXZlbC1pdGVtJHtpZHggPT09IGxldmVsSW5kZXggPyAnIGFjdGl2ZScgOiAnJ31gO1xuICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICA8c3Ryb25nPiR7bHZsLm9yZGVyTnVtYmVyfTogJHtsdmwudGl0bGV9ICR7ZG9uZSA/ICdcdTI2MDUnIDogJyd9PC9zdHJvbmc+XG4gICAgICA8c3Bhbj4ke2x2bC5zb2xpZExhYmVsfSBcdTAwQjcgJHtsdmwudG90YWxTdXJmYWNlQXJlYX0gY21cdTAwQjI8L3NwYW4+XG4gICAgYDtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgbGV2ZWxzTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgbG9hZExldmVsKGlkeCk7XG4gICAgfSk7XG4gICAgbGV2ZWxzR3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gc3RhcnRHYW1lKCk6IHZvaWQge1xuICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gIGF1ZGlvLnBsYXlTZngoJ3VuZm9sZCcpO1xuICBzY3JlZW4gPSAncGxheWluZyc7XG4gIHRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgaHVkTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIHN0dWRpby5zZXRJbnRlcmFjdGlvbkVuYWJsZWQodHJ1ZSk7XG4gIGxvYWRMZXZlbChsZXZlbEluZGV4KTtcbiAgc3luY0dhbWVIYW5kbGVTdGF0ZSgpO1xufVxuXG4vLyBXaXJlIERPTSBFdmVudHNcbmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICBpZiAoYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgc3RhcnRHYW1lKCk7XG59KTtcblxuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICBhdWRpby50b2dnbGVNdXRlKCk7XG4gIHJlZnJlc2hNdXRlQnV0dG9uKCk7XG59KTtcblxuYnRuT3JkZXJzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gIHJlbmRlckxldmVsc01vZGFsKCk7XG4gIGxldmVsc01vZGFsLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcbn0pO1xuXG5idG5MZXZlbHNDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgbGV2ZWxzTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xufSk7XG5cbmJ0bkZvbGRUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgY29uc3QgbmV4dCA9IHN0dWRpby5nZXRGb2xkQ3VycmVudCgpID4gMC41ID8gMCA6IDE7XG4gIHNldEZvbGRVSShuZXh0LCB0cnVlKTtcbn0pO1xuXG5mb2xkU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gIGNvbnN0IHQgPSBOdW1iZXIoZm9sZFNsaWRlci52YWx1ZSkgLyAxMDA7XG4gIHN0dWRpby5zZXRGb2xkVGFyZ2V0KHQsIGZhbHNlKTtcbiAgYnRuRm9sZFRvZ2dsZS50ZXh0Q29udGVudCA9IHQgPiAwLjUgPyAnVW5mb2xkIE5ldCcgOiAnRm9sZCAzRCBCb3gnO1xuICBzeW5jR2FtZUhhbmRsZVN0YXRlKCk7XG59KTtcblxuYnRuQ2FtSXNvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gIHN0dWRpby5zZXRDYW1lcmFQcmVzZXQoJ2lzbycpO1xufSk7XG5cbmJ0bkNhbVRvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICBzdHVkaW8uc2V0Q2FtZXJhUHJlc2V0KCd0b3AnKTtcbn0pO1xuXG5idG5DYW1CYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gIHN0dWRpby5zZXRDYW1lcmFQcmVzZXQoJ2JhY2snKTtcbn0pO1xuXG5kb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnN0ZXAtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICBjb25zdCBkZWx0YSA9IE51bWJlcihidG4uZGF0YXNldC5kZWx0YSB8fCAnMCcpO1xuICAgIG9yZGVyZWRBcmVhID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oNDAwLCBvcmRlcmVkQXJlYSArIGRlbHRhKSk7XG4gICAgcmVmcmVzaE9yZGVyU2xpcCgpO1xuICB9KTtcbn0pO1xuXG5idG5Vc2VTdW0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgb3JkZXJlZEFyZWEgPSBnZXRNZWFzdXJlZFN1bSgpO1xuICByZWZyZXNoT3JkZXJTbGlwKCk7XG59KTtcblxuYnRuU3VibWl0T3JkZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgc3VibWl0T3JkZXIoKTtcbn0pO1xuXG5wb3BDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgY2xvc2VNZWFzdXJlUG9wb3ZlcigpO1xufSk7XG5cbmJ0blNjcmFwQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gIHNjcmFwTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICBwaGFzZSA9ICd1bmZvbGRfbWVhc3VyZSc7XG4gIHN5bmNHYW1lSGFuZGxlU3RhdGUoKTtcbn0pO1xuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICBpZiAobWVhc3VyZVBvcG92ZXIuY2xhc3NMaXN0LmNvbnRhaW5zKCdvcGVuJykpIGNsb3NlTWVhc3VyZVBvcG92ZXIoKTtcbiAgICBlbHNlIGlmIChzY3JhcE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpKSB7XG4gICAgICBzY3JhcE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHBoYXNlID0gJ3VuZm9sZF9tZWFzdXJlJztcbiAgICB9IGVsc2UgaWYgKGxldmVsc01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpKSB7XG4gICAgICBsZXZlbHNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgfVxuICB9IGVsc2UgaWYgKChlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpICYmIHNjcmFwTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdvcGVuJykpIHtcbiAgICBzY3JhcFBhY2tlci50b2dnbGVSb3RhdGUoKTtcbiAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnICYmIHNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFtZWFzdXJlUG9wb3Zlci5jbGFzc0xpc3QuY29udGFpbnMoJ29wZW4nKSAmJiAhc2NyYXBNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ29wZW4nKSkge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBjb25zdCBuZXh0ID0gc3R1ZGlvLmdldEZvbGRDdXJyZW50KCkgPiAwLjUgPyAwIDogMTtcbiAgICBzZXRGb2xkVUkobmV4dCwgdHJ1ZSk7XG4gIH1cbn0pO1xuXG4vLyBTaW11bGF0aW9uIHN0ZXAgKHVzZWQgYnkgYm90aCByQUYgYW5kIHdpbmRvdy5nYW1lLnNpbSlcbmZ1bmN0aW9uIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgaWYgKHBhdXNlZCkgcmV0dXJuO1xuICBpZiAoc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgdGl0bGVEZW1vVGltZSArPSBkdDtcbiAgICAvLyBHZW50bHkgYnJlYXRoZSBmb2xkL3VuZm9sZCBpbiB0aGUgYmFja2dyb3VuZCBvbiB0aGUgdGl0bGUgc2NyZWVuIVxuICAgIGNvbnN0IGRlbW9Gb2xkID0gMC41ICsgMC41ICogTWF0aC5jb3ModGl0bGVEZW1vVGltZSAqIDAuNzUpO1xuICAgIHN0dWRpby5zZXRGb2xkVGFyZ2V0KGRlbW9Gb2xkLCBmYWxzZSk7XG4gIH1cbiAgc3R1ZGlvLnN0ZXAoZHQpO1xuICBzeW5jR2FtZUhhbmRsZVN0YXRlKCk7XG59XG5cbi8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmdcbndpbmRvdy5nYW1lID0ge1xuICBzdGF0ZTogYnVpbGRTdGF0ZVNuYXBzaG90KCksXG4gIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgY29uc3QgZml4ZWREdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHN0ZXBTaW11bGF0aW9uKE1hdGgubWluKGZpeGVkRHQsIDAuMDUpKTtcbiAgICB9XG4gICAgc3R1ZGlvLnJlbmRlcigpO1xuICB9LFxuICBwYXVzZSgpIHtcbiAgICBwYXVzZWQgPSB0cnVlO1xuICB9LFxuICByZXN1bWUoKSB7XG4gICAgcGF1c2VkID0gZmFsc2U7XG4gIH0sXG4gIHN0YXJ0R2FtZSgpIHtcbiAgICBzdGFydEdhbWUoKTtcbiAgfSxcbiAgc2VsZWN0TGV2ZWwoaWR4OiBudW1iZXIpIHtcbiAgICBsb2FkTGV2ZWwoaWR4KTtcbiAgfSxcbiAgc2V0Rm9sZCh0OiBudW1iZXIpIHtcbiAgICBzZXRGb2xkVUkodCwgZmFsc2UsIHRydWUpO1xuICB9LFxuICBtZWFzdXJlRmFjZShmYWNlSWQ6IHN0cmluZykge1xuICAgIG1hcmtGYWNlTWVhc3VyZWQoZmFjZUlkKTtcbiAgfSxcbiAgbWVhc3VyZUFsbEZhY2VzKCkge1xuICAgIGZvciAoY29uc3QgZiBvZiBjdXJyZW50TGV2ZWwoKS5mYWNlcykge1xuICAgICAgbWFya0ZhY2VNZWFzdXJlZChmLmlkKTtcbiAgICB9XG4gIH0sXG4gIHN1Ym1pdE9yZGVyKG9yZGVyZWRDbTI/OiBudW1iZXIpIHtcbiAgICBzdWJtaXRPcmRlcihvcmRlcmVkQ20yKTtcbiAgfSxcbiAgYXV0b1BhY2tTY3JhcCgpIHtcbiAgICBzY3JhcFBhY2tlci5hdXRvUGFjaygpO1xuICB9LFxufTtcblxuLy8gTWFpbiBsb29wIHdpdGggVEhSRUUuVGltZXJcbmNvbnN0IHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG5mdW5jdGlvbiBhbmltYXRlKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShhbmltYXRlKTtcbiAgdGltZXIudXBkYXRlKG5vdyk7XG4gIGNvbnN0IGR0ID0gTWF0aC5taW4odGltZXIuZ2V0RGVsdGEoKSwgMC4wNSk7XG4gIHN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgc3R1ZGlvLnJlbmRlcigpO1xufVxuXG4vLyBCb290ICYgYXN5bmMgYXNzZXQgLyBzaGFkZXIgd2FybS11cFxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gTG9hZCBzYXZlZCBwcm9ncmVzcyBzYWZlbHlcbiAgdHJ5IHtcbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIHNhdmVEYXRhID0ge1xuICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAuLi5sb2FkZWQsXG4gICAgICB1bmxvY2tlZExldmVsOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLnVubG9ja2VkTGV2ZWwpID8gKGxvYWRlZC51bmxvY2tlZExldmVsIGFzIG51bWJlcikgOiAwLFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmhpZ2hTY29yZSkgPyAobG9hZGVkLmhpZ2hTY29yZSBhcyBudW1iZXIpIDogMCxcbiAgICAgIGNvbXBsZXRlZExldmVsczogQXJyYXkuaXNBcnJheShsb2FkZWQuY29tcGxldGVkTGV2ZWxzKSA/IGxvYWRlZC5jb21wbGV0ZWRMZXZlbHMgOiBbXSxcbiAgICAgIHN0YXJzQnlMZXZlbDogbG9hZGVkLnN0YXJzQnlMZXZlbCAmJiB0eXBlb2YgbG9hZGVkLnN0YXJzQnlMZXZlbCA9PT0gJ29iamVjdCcgPyBsb2FkZWQuc3RhcnNCeUxldmVsIDoge30sXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgc2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogc2F2ZURhdGEgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgLy8gTG9hZCBMZXZlbCAxIG9udG8gdGhlIGxpdmUgd29ya2JlbmNoIGJlaGluZCB0aGUgdGl0bGUgc2NyZWVuXG4gIHN0dWRpby5sb2FkTGV2ZWwoTEVWRUxTWzBdKTtcbiAgcmVmcmVzaE9yZGVyU2xpcCgpO1xuICByZWZyZXNoTXV0ZUJ1dHRvbigpO1xuXG4gIC8vIFByZWxvYWQgYXVkaW8gYnVmZmVycyAmIDNEIEdMQiBtb2RlbHMgKyBzaGFkZXIgd2FybXVwIGluIHBhcmFsbGVsXG4gIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBhdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3R1ZGlvLm1wMycsXG4gICAgICBmb2xkOiAnYXNzZXRzL2F1ZGlvL3NmeF9mb2xkLndhdicsXG4gICAgICB1bmZvbGQ6ICdhc3NldHMvYXVkaW8vc2Z4X3VuZm9sZC53YXYnLFxuICAgICAgbWVhc3VyZTogJ2Fzc2V0cy9hdWRpby9zZnhfbWVhc3VyZS53YXYnLFxuICAgICAgb3JkZXI6ICdhc3NldHMvYXVkaW8vc2Z4X29yZGVyLndhdicsXG4gICAgICBzdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdWNjZXNzLndhdicsXG4gICAgICBvb3BzOiAnYXNzZXRzL2F1ZGlvL3NmeF9vb3BzLndhdicsXG4gICAgICBzbmFwOiAnYXNzZXRzL2F1ZGlvL3NmeF9zbmFwLndhdicsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICB9KSxcbiAgICBzdHVkaW8ubG9hZE1vZGVsc0FuZFdhcm11cCgpLFxuICAgIGRvY3VtZW50LmZvbnRzID8gZG9jdW1lbnQuZm9udHMucmVhZHkgOiBQcm9taXNlLnJlc29sdmUoKSxcbiAgXSk7XG5cbiAgYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgYnRuU3RhcnQuZGF0YXNldC5nYXRlID0gJ3JlYWR5JztcbiAgYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgV3JhcHBpbmcgU3R1ZGlvJztcblxuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBvcmRlck51bWJlcjogJ09SREVSICMwMScsXG4gICAgdGl0bGU6ICdSaWJib24gQ3ViZWxldCcsXG4gICAgY2xpZW50OiAnTW9tbyBCYWtlcnknLFxuICAgIHNvbGlkVHlwZTogJ3JlY3Rhbmd1bGFyX3ByaXNtJyxcbiAgICBzb2xpZExhYmVsOiAnUmVjdGFuZ3VsYXIgUHJpc20nLFxuICAgIHdyYXBQYXR0ZXJuOiAncG9sa2EnLFxuICAgIHdyYXBOYW1lOiAnQmx1c2ggUG9sa2EnLFxuICAgIGRpbXM6IHsgbGVuZ3RoOiAzLCB3aWR0aDogMiwgaGVpZ2h0OiAyIH0sXG4gICAgd29ybGRTY2FsZTogMC43MixcbiAgICBmYWNlczogW1xuICAgICAgeyBpZDogJ2JvdHRvbScsIGxhYmVsOiAnQm90dG9tIEJhc2UnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDMsIGRpbUI6IDIsIGFyZWE6IDYsIGZvcm11bGFIaW50OiAnMyBcdTAwRDcgMicsIGlzSGlkZGVuV2hlbkNsb3NlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RvcCcsIGxhYmVsOiAnVG9wIExpZCcsIHNoYXBlOiAncmVjdGFuZ2xlJywgZGltQTogMywgZGltQjogMiwgYXJlYTogNiwgZm9ybXVsYUhpbnQ6ICczIFx1MDBENyAyJyB9LFxuICAgICAgeyBpZDogJ2Zyb250JywgbGFiZWw6ICdGcm9udCBGYWNlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiAzLCBkaW1COiAyLCBhcmVhOiA2LCBmb3JtdWxhSGludDogJzMgXHUwMEQ3IDInIH0sXG4gICAgICB7IGlkOiAnYmFjaycsIGxhYmVsOiAnQmFjayBGYWNlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiAzLCBkaW1COiAyLCBhcmVhOiA2LCBmb3JtdWxhSGludDogJzMgXHUwMEQ3IDInLCBpc0hpZGRlbldoZW5DbG9zZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsZWZ0JywgbGFiZWw6ICdMZWZ0IFNpZGUnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDIsIGRpbUI6IDIsIGFyZWE6IDQsIGZvcm11bGFIaW50OiAnMiBcdTAwRDcgMicgfSxcbiAgICAgIHsgaWQ6ICdyaWdodCcsIGxhYmVsOiAnUmlnaHQgU2lkZScsIHNoYXBlOiAncmVjdGFuZ2xlJywgZGltQTogMiwgZGltQjogMiwgYXJlYTogNCwgZm9ybXVsYUhpbnQ6ICcyIFx1MDBENyAyJyB9LFxuICAgIF0sXG4gICAgdG90YWxTdXJmYWNlQXJlYTogMzIsXG4gICAgdGlwOiAnVW5mb2xkIHRoZSBib3ggZmxhdCBzbyB5b3UgZG9uXHUyMDE5dCBtaXNzIHRoZSBoaWRkZW4gQm90dG9tIEJhc2Ugb3IgQmFjayBGYWNlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBvcmRlck51bWJlcjogJ09SREVSICMwMicsXG4gICAgdGl0bGU6ICdNYXRjaGEgVGVhIFRpbicsXG4gICAgY2xpZW50OiAnS290byBUZWEgSG91c2UnLFxuICAgIHNvbGlkVHlwZTogJ3JlY3Rhbmd1bGFyX3ByaXNtJyxcbiAgICBzb2xpZExhYmVsOiAnUmVjdGFuZ3VsYXIgUHJpc20nLFxuICAgIHdyYXBQYXR0ZXJuOiAnc3RyaXBlcycsXG4gICAgd3JhcE5hbWU6ICdNaW50IFN0cmlwZXMnLFxuICAgIGRpbXM6IHsgbGVuZ3RoOiA0LCB3aWR0aDogMywgaGVpZ2h0OiAyIH0sXG4gICAgd29ybGRTY2FsZTogMC42MixcbiAgICBmYWNlczogW1xuICAgICAgeyBpZDogJ2JvdHRvbScsIGxhYmVsOiAnQm90dG9tIEJhc2UnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDQsIGRpbUI6IDMsIGFyZWE6IDEyLCBmb3JtdWxhSGludDogJzQgXHUwMEQ3IDMnLCBpc0hpZGRlbldoZW5DbG9zZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0b3AnLCBsYWJlbDogJ1RvcCBMaWQnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDQsIGRpbUI6IDMsIGFyZWE6IDEyLCBmb3JtdWxhSGludDogJzQgXHUwMEQ3IDMnIH0sXG4gICAgICB7IGlkOiAnZnJvbnQnLCBsYWJlbDogJ0Zyb250IEZhY2UnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDQsIGRpbUI6IDIsIGFyZWE6IDgsIGZvcm11bGFIaW50OiAnNCBcdTAwRDcgMicgfSxcbiAgICAgIHsgaWQ6ICdiYWNrJywgbGFiZWw6ICdCYWNrIEZhY2UnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDQsIGRpbUI6IDIsIGFyZWE6IDgsIGZvcm11bGFIaW50OiAnNCBcdTAwRDcgMicsIGlzSGlkZGVuV2hlbkNsb3NlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2xlZnQnLCBsYWJlbDogJ0xlZnQgU2lkZScsIHNoYXBlOiAncmVjdGFuZ2xlJywgZGltQTogMywgZGltQjogMiwgYXJlYTogNiwgZm9ybXVsYUhpbnQ6ICczIFx1MDBENyAyJyB9LFxuICAgICAgeyBpZDogJ3JpZ2h0JywgbGFiZWw6ICdSaWdodCBTaWRlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiAzLCBkaW1COiAyLCBhcmVhOiA2LCBmb3JtdWxhSGludDogJzMgXHUwMEQ3IDInIH0sXG4gICAgXSxcbiAgICB0b3RhbFN1cmZhY2VBcmVhOiA1MixcbiAgICB0aXA6ICdPcHBvc2l0ZSBmYWNlcyBvZiBhIHJlY3Rhbmd1bGFyIHByaXNtIGhhdmUgbWF0Y2hpbmcgYXJlYXM6IFRvcCA9IEJvdHRvbSwgRnJvbnQgPSBCYWNrLCBMZWZ0ID0gUmlnaHQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG9yZGVyTnVtYmVyOiAnT1JERVIgIzAzJyxcbiAgICB0aXRsZTogJ0FscGluZSBDaG9jb2xhdGUgQm94JyxcbiAgICBjbGllbnQ6ICdFZGVsd2Vpc3MgU3dlZXRzJyxcbiAgICBzb2xpZFR5cGU6ICd0cmlhbmd1bGFyX3ByaXNtJyxcbiAgICBzb2xpZExhYmVsOiAnVHJpYW5ndWxhciBQcmlzbScsXG4gICAgd3JhcFBhdHRlcm46ICdzdGFycycsXG4gICAgd3JhcE5hbWU6ICdCdXR0ZXJjdXAgU3RhcnMnLFxuICAgIC8vIFB5dGhhZ29yZWFuIDMtNC01IGhhbGYtdHJpYW5nbGU6IGJhc2UgPSA2LCBhbHRpdHVkZSA9IDQsIHNsYW50ID0gNSwgbGVuZ3RoID0gNFxuICAgIGRpbXM6IHsgbGVuZ3RoOiA2LCB3aWR0aDogNCwgaGVpZ2h0OiA0LCBzbGFudDogNSB9LFxuICAgIHdvcmxkU2NhbGU6IDAuNDQsXG4gICAgZmFjZXM6IFtcbiAgICAgIHsgaWQ6ICdib3R0b20nLCBsYWJlbDogJ0JvdHRvbSBCYXNlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiA2LCBkaW1COiA0LCBhcmVhOiAyNCwgZm9ybXVsYUhpbnQ6ICc2IFx1MDBENyA0JywgaXNIaWRkZW5XaGVuQ2xvc2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnZnJvbnQnLCBsYWJlbDogJ0Zyb250IFRyaWFuZ2xlJywgc2hhcGU6ICd0cmlhbmdsZScsIGRpbUE6IDYsIGRpbUI6IDQsIGFyZWE6IDEyLCBmb3JtdWxhSGludDogJ1x1MDBCRCBcdTAwRDcgNiBcdTAwRDcgNCcgfSxcbiAgICAgIHsgaWQ6ICdiYWNrJywgbGFiZWw6ICdCYWNrIFRyaWFuZ2xlJywgc2hhcGU6ICd0cmlhbmdsZScsIGRpbUE6IDYsIGRpbUI6IDQsIGFyZWE6IDEyLCBmb3JtdWxhSGludDogJ1x1MDBCRCBcdTAwRDcgNiBcdTAwRDcgNCcsIGlzSGlkZGVuV2hlbkNsb3NlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2xlZnQnLCBsYWJlbDogJ0xlZnQgU2xhbnQnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDUsIGRpbUI6IDQsIGFyZWE6IDIwLCBmb3JtdWxhSGludDogJzUgXHUwMEQ3IDQnIH0sXG4gICAgICB7IGlkOiAncmlnaHQnLCBsYWJlbDogJ1JpZ2h0IFNsYW50Jywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiA1LCBkaW1COiA0LCBhcmVhOiAyMCwgZm9ybXVsYUhpbnQ6ICc1IFx1MDBENyA0JyB9LFxuICAgIF0sXG4gICAgdG90YWxTdXJmYWNlQXJlYTogODgsXG4gICAgdGlwOiAnUmVtZW1iZXIgdHJpYW5nbGUgYXJlYSBpcyBcdTAwQkQgXHUwMEQ3IGJhc2UgXHUwMEQ3IGhlaWdodCEgQSB0cmlhbmd1bGFyIHByaXNtIGhhcyAyIHRyaWFuZ2xlcyArIDMgcmVjdGFuZ2xlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgb3JkZXJOdW1iZXI6ICdPUkRFUiAjMDQnLFxuICAgIHRpdGxlOiAnQm91dGlxdWUgUHlyYW1pZCBCb3gnLFxuICAgIGNsaWVudDogJ1NvbHN0aWNlIENhbmRsZXMnLFxuICAgIHNvbGlkVHlwZTogJ3NxdWFyZV9weXJhbWlkJyxcbiAgICBzb2xpZExhYmVsOiAnU3F1YXJlIFB5cmFtaWQnLFxuICAgIHdyYXBQYXR0ZXJuOiAnZ2luZ2hhbScsXG4gICAgd3JhcE5hbWU6ICdMYXZlbmRlciBHaW5naGFtJyxcbiAgICAvLyBCYXNlID0gNHg0LCBzbGFudCBoZWlnaHQgKHRyaWFuZ2xlIGFsdGl0dWRlKSA9IDUgLT4gcHlyYW1pZCB2ZXJ0aWNhbCBoZWlnaHQgPSBzcXJ0KDI1IC0gNCkgXHUyMjQ4IDQuNThcbiAgICBkaW1zOiB7IGxlbmd0aDogNCwgd2lkdGg6IDQsIGhlaWdodDogNSB9LFxuICAgIHdvcmxkU2NhbGU6IDAuNDgsXG4gICAgZmFjZXM6IFtcbiAgICAgIHsgaWQ6ICdib3R0b20nLCBsYWJlbDogJ1NxdWFyZSBCYXNlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiA0LCBkaW1COiA0LCBhcmVhOiAxNiwgZm9ybXVsYUhpbnQ6ICc0IFx1MDBENyA0JywgaXNIaWRkZW5XaGVuQ2xvc2VkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnZnJvbnQnLCBsYWJlbDogJ0Zyb250IFRyaWFuZ2xlJywgc2hhcGU6ICd0cmlhbmdsZScsIGRpbUE6IDQsIGRpbUI6IDUsIGFyZWE6IDEwLCBmb3JtdWxhSGludDogJ1x1MDBCRCBcdTAwRDcgNCBcdTAwRDcgNScgfSxcbiAgICAgIHsgaWQ6ICdiYWNrJywgbGFiZWw6ICdCYWNrIFRyaWFuZ2xlJywgc2hhcGU6ICd0cmlhbmdsZScsIGRpbUE6IDQsIGRpbUI6IDUsIGFyZWE6IDEwLCBmb3JtdWxhSGludDogJ1x1MDBCRCBcdTAwRDcgNCBcdTAwRDcgNScsIGlzSGlkZGVuV2hlbkNsb3NlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2xlZnQnLCBsYWJlbDogJ0xlZnQgVHJpYW5nbGUnLCBzaGFwZTogJ3RyaWFuZ2xlJywgZGltQTogNCwgZGltQjogNSwgYXJlYTogMTAsIGZvcm11bGFIaW50OiAnXHUwMEJEIFx1MDBENyA0IFx1MDBENyA1JyB9LFxuICAgICAgeyBpZDogJ3JpZ2h0JywgbGFiZWw6ICdSaWdodCBUcmlhbmdsZScsIHNoYXBlOiAndHJpYW5nbGUnLCBkaW1BOiA0LCBkaW1COiA1LCBhcmVhOiAxMCwgZm9ybXVsYUhpbnQ6ICdcdTAwQkQgXHUwMEQ3IDQgXHUwMEQ3IDUnIH0sXG4gICAgXSxcbiAgICB0b3RhbFN1cmZhY2VBcmVhOiA1NixcbiAgICB0aXA6ICdBIHNxdWFyZSBweXJhbWlkIHVuZm9sZHMgbGlrZSBhIHN0YXI6IDEgc3F1YXJlIGJhc2UgKyA0IGlkZW50aWNhbCB0cmlhbmd1bGFyIGZhY2VzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBvcmRlck51bWJlcjogJ09SREVSICMwNScsXG4gICAgdGl0bGU6ICdaZXJvLVdhc3RlIFN0YXRpb25lcnknLFxuICAgIGNsaWVudDogJ1BhcGVybGVhZiBTdHVkaW8nLFxuICAgIHNvbGlkVHlwZTogJ3JlY3Rhbmd1bGFyX3ByaXNtJyxcbiAgICBzb2xpZExhYmVsOiAnUmVjdGFuZ3VsYXIgUHJpc20gKyBTY3JhcCBCdWRnZXQnLFxuICAgIHdyYXBQYXR0ZXJuOiAnc3RyaXBlcycsXG4gICAgd3JhcE5hbWU6ICdNaW50IFN0cmlwZXMnLFxuICAgIGRpbXM6IHsgbGVuZ3RoOiAzLCB3aWR0aDogMiwgaGVpZ2h0OiAxIH0sXG4gICAgd29ybGRTY2FsZTogMC43NixcbiAgICBmYWNlczogW1xuICAgICAgeyBpZDogJ2JvdHRvbScsIGxhYmVsOiAnQm90dG9tIEJhc2UnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDMsIGRpbUI6IDIsIGFyZWE6IDYsIGZvcm11bGFIaW50OiAnMyBcdTAwRDcgMicsIGlzSGlkZGVuV2hlbkNsb3NlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RvcCcsIGxhYmVsOiAnVG9wIExpZCcsIHNoYXBlOiAncmVjdGFuZ2xlJywgZGltQTogMywgZGltQjogMiwgYXJlYTogNiwgZm9ybXVsYUhpbnQ6ICczIFx1MDBENyAyJyB9LFxuICAgICAgeyBpZDogJ2Zyb250JywgbGFiZWw6ICdGcm9udCBGYWNlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiAzLCBkaW1COiAxLCBhcmVhOiAzLCBmb3JtdWxhSGludDogJzMgXHUwMEQ3IDEnIH0sXG4gICAgICB7IGlkOiAnYmFjaycsIGxhYmVsOiAnQmFjayBGYWNlJywgc2hhcGU6ICdyZWN0YW5nbGUnLCBkaW1BOiAzLCBkaW1COiAxLCBhcmVhOiAzLCBmb3JtdWxhSGludDogJzMgXHUwMEQ3IDEnLCBpc0hpZGRlbldoZW5DbG9zZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsZWZ0JywgbGFiZWw6ICdMZWZ0IFNpZGUnLCBzaGFwZTogJ3JlY3RhbmdsZScsIGRpbUE6IDIsIGRpbUI6IDEsIGFyZWE6IDIsIGZvcm11bGFIaW50OiAnMiBcdTAwRDcgMScgfSxcbiAgICAgIHsgaWQ6ICdyaWdodCcsIGxhYmVsOiAnUmlnaHQgU2lkZScsIHNoYXBlOiAncmVjdGFuZ2xlJywgZGltQTogMiwgZGltQjogMSwgYXJlYTogMiwgZm9ybXVsYUhpbnQ6ICcyIFx1MDBENyAxJyB9LFxuICAgIF0sXG4gICAgdG90YWxTdXJmYWNlQXJlYTogMjIsXG4gICAgdGlwOiAnU2NyYXAgQnVkZ2V0IE9yZGVyISBNZWFzdXJlIGFsbCA2IGZhY2VzLCB0aGVuIHBhY2sgdGhlbSBvbnRvIGFuIGV4YWN0IDExIFx1MDBENyAyIGNtIHNjcmFwIHNoZWV0IHdpdGggWkVSTyB3YXN0ZS4nLFxuICAgIC8vIFRvdGFsIGFyZWEgPSAyMiBjbVx1MDBCMiAtPiBleGFjdCAxMSB4IDIgZ3JpZCFcbiAgICAvLyBUaWxlczogM3gyIChib3R0b20pLCAzeDIgKHRvcCksIDN4MSAoZnJvbnQpLCAzeDEgKGJhY2spLCAyeDEgKGxlZnQpLCAyeDEgKHJpZ2h0KVxuICAgIC8vIFNvbHV0aW9uOiBjb2wgMC4uMjogM3gyOyBjb2wgMy4uNTogM3gyOyBjb2wgNi4uOCByb3cgMDogM3gxOyBjb2wgNi4uOCByb3cgMTogM3gxOyBjb2wgOS4uMTAgcm93IDA6IDJ4MTsgY29sIDkuLjEwIHJvdyAxOiAyeDEhXG4gICAgc2NyYXBCdWRnZXQ6IHtcbiAgICAgIGdyaWRDb2xzOiAxMSxcbiAgICAgIGdyaWRSb3dzOiAyLFxuICAgICAgdGlsZXM6IFtcbiAgICAgICAgeyBpZDogJ2JvdHRvbScsIGxhYmVsOiAnQm90dG9tICgzXHUwMEQ3MiknLCB3OiAzLCBoOiAyLCBhcmVhOiA2LCBjb2xvcjogJyM4YWQ4YjgnIH0sXG4gICAgICAgIHsgaWQ6ICd0b3AnLCBsYWJlbDogJ1RvcCAoM1x1MDBENzIpJywgdzogMywgaDogMiwgYXJlYTogNiwgY29sb3I6ICcjNmZjOGE0JyB9LFxuICAgICAgICB7IGlkOiAnZnJvbnQnLCBsYWJlbDogJ0Zyb250ICgzXHUwMEQ3MSknLCB3OiAzLCBoOiAxLCBhcmVhOiAzLCBjb2xvcjogJyNmN2IyYzQnIH0sXG4gICAgICAgIHsgaWQ6ICdiYWNrJywgbGFiZWw6ICdCYWNrICgzXHUwMEQ3MSknLCB3OiAzLCBoOiAxLCBhcmVhOiAzLCBjb2xvcjogJyNmMjk1YWUnIH0sXG4gICAgICAgIHsgaWQ6ICdsZWZ0JywgbGFiZWw6ICdMZWZ0ICgyXHUwMEQ3MSknLCB3OiAyLCBoOiAxLCBhcmVhOiAyLCBjb2xvcjogJyNmOWQ4N2MnIH0sXG4gICAgICAgIHsgaWQ6ICdyaWdodCcsIGxhYmVsOiAnUmlnaHQgKDJcdTAwRDcxKScsIHc6IDIsIGg6IDEsIGFyZWE6IDIsIGNvbG9yOiAnI2Y0YzU1MycgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIG9yZGVyTnVtYmVyOiAnT1JERVIgIzA2JyxcbiAgICB0aXRsZTogJ0dyYW5kIE9yaWdhbWkgUHlyYW1pZCcsXG4gICAgY2xpZW50OiAnT3JpZ2FtaSBNdXNldW0nLFxuICAgIHNvbGlkVHlwZTogJ3NxdWFyZV9weXJhbWlkJyxcbiAgICBzb2xpZExhYmVsOiAnU3F1YXJlIFB5cmFtaWQgKyBTY3JhcCBCdWRnZXQnLFxuICAgIHdyYXBQYXR0ZXJuOiAncG9sa2EnLFxuICAgIHdyYXBOYW1lOiAnQmx1c2ggUG9sa2EnLFxuICAgIC8vIEJhc2UgPSA2eDYgKDM2IGNtXHUwMEIyKSwgNCB0cmlhbmdsZXMgYmFzZT02LCBzbGFudD01IChlYWNoIDE1IGNtXHUwMEIyLCB0b3RhbCA2MCBjbVx1MDBCMikuIFRvdGFsIFNBID0gOTYgY21cdTAwQjIhXG4gICAgLy8gRXhhY3QgMTIgeCA4IGNtIHNjcmFwIHNoZWV0ID0gOTYgY21cdTAwQjIhXG4gICAgZGltczogeyBsZW5ndGg6IDYsIHdpZHRoOiA2LCBoZWlnaHQ6IDUgfSxcbiAgICB3b3JsZFNjYWxlOiAwLjQwLFxuICAgIGZhY2VzOiBbXG4gICAgICB7IGlkOiAnYm90dG9tJywgbGFiZWw6ICdTcXVhcmUgQmFzZScsIHNoYXBlOiAncmVjdGFuZ2xlJywgZGltQTogNiwgZGltQjogNiwgYXJlYTogMzYsIGZvcm11bGFIaW50OiAnNiBcdTAwRDcgNicsIGlzSGlkZGVuV2hlbkNsb3NlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2Zyb250JywgbGFiZWw6ICdGcm9udCBUcmlhbmdsZScsIHNoYXBlOiAndHJpYW5nbGUnLCBkaW1BOiA2LCBkaW1COiA1LCBhcmVhOiAxNSwgZm9ybXVsYUhpbnQ6ICdcdTAwQkQgXHUwMEQ3IDYgXHUwMEQ3IDUnIH0sXG4gICAgICB7IGlkOiAnYmFjaycsIGxhYmVsOiAnQmFjayBUcmlhbmdsZScsIHNoYXBlOiAndHJpYW5nbGUnLCBkaW1BOiA2LCBkaW1COiA1LCBhcmVhOiAxNSwgZm9ybXVsYUhpbnQ6ICdcdTAwQkQgXHUwMEQ3IDYgXHUwMEQ3IDUnLCBpc0hpZGRlbldoZW5DbG9zZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdsZWZ0JywgbGFiZWw6ICdMZWZ0IFRyaWFuZ2xlJywgc2hhcGU6ICd0cmlhbmdsZScsIGRpbUE6IDYsIGRpbUI6IDUsIGFyZWE6IDE1LCBmb3JtdWxhSGludDogJ1x1MDBCRCBcdTAwRDcgNiBcdTAwRDcgNScgfSxcbiAgICAgIHsgaWQ6ICdyaWdodCcsIGxhYmVsOiAnUmlnaHQgVHJpYW5nbGUnLCBzaGFwZTogJ3RyaWFuZ2xlJywgZGltQTogNiwgZGltQjogNSwgYXJlYTogMTUsIGZvcm11bGFIaW50OiAnXHUwMEJEIFx1MDBENyA2IFx1MDBENyA1JyB9LFxuICAgIF0sXG4gICAgdG90YWxTdXJmYWNlQXJlYTogOTYsXG4gICAgdGlwOiAnTWFzdGVyIE9yZGVyISBUd28gaWRlbnRpY2FsIHRyaWFuZ2xlcyBwYWlyIGludG8gb25lIDZcdTAwRDc1IHJlY3RhbmdsZS4gUGFjayB0aGUgNlx1MDBENzYgYmFzZSArIHR3byB0cmlhbmdsZSBwYWlycyBvbnRvIHRoZSAxNlx1MDBENzYgc2hlZXQhJyxcbiAgICAvLyBXYWl0OiAxMng4ID0gOTYuIENhbiB3ZSBwYWNrIDZ4NiArIDZ4NSArIDZ4NSBpbnRvIDEyeDg/XG4gICAgLy8gTGV0J3MgY2hlY2shIDZ4NiBsZWF2ZXMgNng4IG9uIHRoZSByaWdodCBhbmQgNngyIGJlbG93ISBXYWl0OiA2eDUgKyA2eDUgPSA2MCwgY2FuIHR3byA2eDUgcmVjdGFuZ2xlcyBmaXQgaW4gMTJ4OCBtaW51cyA2eDY/XG4gICAgLy8gTGV0J3MgY2hlY2sgZXhhY3QgdGlsaW5nOiAxNiB4IDYgPSA5NiFcbiAgICAvLyBJbiAxNiB4IDY6IGNvbCAwLi41ICg2eDYpLCBjb2wgNi4uMTAgKDV4NiksIGNvbCAxMS4uMTUgKDV4NikhIDYgKyA1ICsgNSA9IDE2ISBFeGFjdCAxMDAlIHplcm8td2FzdGUgdGlsaW5nIVxuICAgIHNjcmFwQnVkZ2V0OiB7XG4gICAgICBncmlkQ29sczogMTYsXG4gICAgICBncmlkUm93czogNixcbiAgICAgIHRpbGVzOiBbXG4gICAgICAgIHsgaWQ6ICdib3R0b20nLCBsYWJlbDogJ0Jhc2UgKDZcdTAwRDc2KScsIHc6IDYsIGg6IDYsIGFyZWE6IDM2LCBjb2xvcjogJyNmN2E4YmUnIH0sXG4gICAgICAgIHsgaWQ6ICd0cmlfcGFpcl8xJywgbGFiZWw6ICdGcm9udCtCYWNrIFBhaXIgKDZcdTAwRDc1KScsIHc6IDYsIGg6IDUsIGFyZWE6IDMwLCBwYWlyTm90ZTogJzIgdHJpYW5nbGVzID0gNlx1MDBENzUgcmVjdCcsIGNvbG9yOiAnIzllZGJjMycgfSxcbiAgICAgICAgeyBpZDogJ3RyaV9wYWlyXzInLCBsYWJlbDogJ0xlZnQrUmlnaHQgUGFpciAoNlx1MDBENzUpJywgdzogNiwgaDogNSwgYXJlYTogMzAsIHBhaXJOb3RlOiAnMiB0cmlhbmdsZXMgPSA2XHUwMEQ3NSByZWN0JywgY29sb3I6ICcjYjdhOWVlJyB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuXTtcblxuLyoqIEdlbmVyYXRlIDQgdGFjdGlsZSBtdWx0aXBsZS1jaG9pY2UgYXJlYSBvcHRpb25zIChhbHdheXMgaW5jbHVkaW5nIGV4YWN0IGFuc3dlcikgKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZEFyZWFDaG9pY2VzKGFyZWE6IG51bWJlciwgc2hhcGU6ICdyZWN0YW5nbGUnIHwgJ3RyaWFuZ2xlJywgZGltQTogbnVtYmVyLCBkaW1COiBudW1iZXIpOiBudW1iZXJbXSB7XG4gIGNvbnN0IGNhbmRpZGF0ZXMgPSBuZXcgU2V0PG51bWJlcj4oW2FyZWFdKTtcbiAgaWYgKHNoYXBlID09PSAndHJpYW5nbGUnKSB7XG4gICAgLy8gQ29tbW9uIEdyYWRlIDYgbWlzdGFrZTogZm9yZ2V0dGluZyB0aGUgMS8yIGZhY3RvciFcbiAgICBjYW5kaWRhdGVzLmFkZChkaW1BICogZGltQik7XG4gICAgY2FuZGlkYXRlcy5hZGQoZGltQSArIGRpbUIpO1xuICAgIGNhbmRpZGF0ZXMuYWRkKE1hdGgubWF4KDIsIGFyZWEgKyBkaW1BKSk7XG4gICAgY2FuZGlkYXRlcy5hZGQoTWF0aC5tYXgoMiwgYXJlYSAtIDIpKTtcbiAgfSBlbHNlIHtcbiAgICAvLyBDb21tb24gR3JhZGUgNiBtaXN0YWtlOiBwZXJpbWV0ZXIgLyBhZGRpdGlvbiBpbnN0ZWFkIG9mIG11bHRpcGxpY2F0aW9uXG4gICAgY2FuZGlkYXRlcy5hZGQoZGltQSArIGRpbUIpO1xuICAgIGNhbmRpZGF0ZXMuYWRkKDIgKiAoZGltQSArIGRpbUIpKTtcbiAgICBjYW5kaWRhdGVzLmFkZChhcmVhICsgZGltQSk7XG4gICAgY2FuZGlkYXRlcy5hZGQoTWF0aC5tYXgoMiwgYXJlYSAtIGRpbUIpKTtcbiAgfVxuICBjb25zdCBkaXN0cmFjdG9ycyA9IFsuLi5jYW5kaWRhdGVzXS5maWx0ZXIoKHYpID0+IHYgIT09IGFyZWEgJiYgdiA+IDApO1xuICAvLyBEZXRlcm1pbmlzdGljIHNvcnQvcGljayBzbyBjaG9pY2VzIGFyZSBjbGVhbiBhbmQgcmVhZGFibGVcbiAgY29uc3QgcGlja2VkID0gZGlzdHJhY3RvcnMuc2xpY2UoMCwgMyk7XG4gIHdoaWxlIChwaWNrZWQubGVuZ3RoIDwgMykge1xuICAgIGNvbnN0IGZhbGxiYWNrID0gYXJlYSArIChwaWNrZWQubGVuZ3RoICsgMSkgKiAyO1xuICAgIGlmICghcGlja2VkLmluY2x1ZGVzKGZhbGxiYWNrKSAmJiBmYWxsYmFjayAhPT0gYXJlYSkgcGlja2VkLnB1c2goZmFsbGJhY2spO1xuICB9XG4gIGNvbnN0IGFsbCA9IFthcmVhLCAuLi5waWNrZWRdO1xuICBhbGwuc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICByZXR1cm4gYWxsO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IE9yYml0Q29udHJvbHMgfSBmcm9tICd0aHJlZS9hZGRvbnMvY29udHJvbHMvT3JiaXRDb250cm9scy5qcyc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgeyBOZXRSaWcgfSBmcm9tICcuL25ldEJ1aWxkZXInO1xuaW1wb3J0IHsgQ29uZmV0dGlTeXN0ZW0gfSBmcm9tICcuL2NvbmZldHRpJztcbmltcG9ydCB0eXBlIHsgRmFjZVNwZWMsIExldmVsQ29uZmlnLCBXcmFwUGF0dGVybiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0dWRpb0NhbGxiYWNrcyB7XG4gIG9uRmFjZUhvdmVyOiAoZmFjZTogRmFjZVNwZWMgfCBudWxsLCBzY3JlZW5YOiBudW1iZXIsIHNjcmVlblk6IG51bWJlcikgPT4gdm9pZDtcbiAgb25GYWNlQ2xpY2s6IChmYWNlOiBGYWNlU3BlYywgc2NyZWVuWDogbnVtYmVyLCBzY3JlZW5ZOiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZUN1dHRpbmdNYXRUZXh0dXJlKCk6IFRIUkVFLkNhbnZhc1RleHR1cmUge1xuICBjb25zdCB3ID0gMTAyNDtcbiAgY29uc3QgaCA9IDc2ODtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gIGNhbnZhcy53aWR0aCA9IHc7XG4gIGNhbnZhcy5oZWlnaHQgPSBoO1xuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgLy8gU29mdCBzYWdlLW1pbnQgc2VsZi1oZWFsaW5nIGN1dHRpbmcgbWF0XG4gIGN0eC5maWxsU3R5bGUgPSAnI2M4ZTRkOCc7XG4gIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAvLyBTdWJ0bGUgcGFwZXItZ3JhaW4gc3BlY2tsZVxuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LDI1NSwyNTUsMC4wNiknO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDkwMDsgaSsrKSB7XG4gICAgY29uc3QgeCA9IChpICogMTk3KSAlIHc7XG4gICAgY29uc3QgeSA9IChpICogMzEzKSAlIGg7XG4gICAgY3R4LmZpbGxSZWN0KHgsIHksIDIsIDIpO1xuICB9XG5cbiAgLy8gT3V0ZXIgc3R1ZGlvIGJvcmRlclxuICBjb25zdCBwYWQgPSA0MjtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNDcsIDEwNywgODYsIDAuNTUpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gIGN0eC5zdHJva2VSZWN0KHBhZCwgcGFkLCB3IC0gcGFkICogMiwgaCAtIHBhZCAqIDIpO1xuXG4gIC8vIEZpbmUgMSBjbSBncmlkIGxpbmVzXG4gIGNvbnN0IHN0ZXAgPSA0MDtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBmb3IgKGxldCB4ID0gcGFkOyB4IDw9IHcgLSBwYWQ7IHggKz0gc3RlcCkge1xuICAgIGN0eC5tb3ZlVG8oeCwgcGFkKTtcbiAgICBjdHgubGluZVRvKHgsIGggLSBwYWQpO1xuICB9XG4gIGZvciAobGV0IHkgPSBwYWQ7IHkgPD0gaCAtIHBhZDsgeSArPSBzdGVwKSB7XG4gICAgY3R4Lm1vdmVUbyhwYWQsIHkpO1xuICAgIGN0eC5saW5lVG8odyAtIHBhZCwgeSk7XG4gIH1cbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNDcsIDEwNywgODYsIDAuMjIpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgY3R4LnN0cm9rZSgpO1xuXG4gIC8vIE1ham9yIDIgY20gZ3JpZCBsaW5lc1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGZvciAobGV0IHggPSBwYWQ7IHggPD0gdyAtIHBhZDsgeCArPSBzdGVwICogMikge1xuICAgIGN0eC5tb3ZlVG8oeCwgcGFkKTtcbiAgICBjdHgubGluZVRvKHgsIGggLSBwYWQpO1xuICB9XG4gIGZvciAobGV0IHkgPSBwYWQ7IHkgPD0gaCAtIHBhZDsgeSArPSBzdGVwICogMikge1xuICAgIGN0eC5tb3ZlVG8ocGFkLCB5KTtcbiAgICBjdHgubGluZVRvKHcgLSBwYWQsIHkpO1xuICB9XG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQ3LCAxMDcsIDg2LCAwLjQyKSc7XG4gIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBTdWJ0bGUgY20gdGlja3MgYWxvbmcgYm90dG9tICYgbGVmdCBib3JkZXJcbiAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDM1LCA4NiwgNjgsIDAuNjUpJztcbiAgY3R4LmZvbnQgPSAnYm9sZCAxNnB4IHNhbnMtc2VyaWYnO1xuICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gIGxldCBjbSA9IDA7XG4gIGZvciAobGV0IHggPSBwYWQ7IHggPD0gdyAtIHBhZDsgeCArPSBzdGVwICogMikge1xuICAgIGN0eC5maWxsVGV4dChgJHtjbX1gLCB4LCBoIC0gMTgpO1xuICAgIGNtICs9IDI7XG4gIH1cblxuICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICB0ZXguYW5pc290cm9weSA9IDQ7XG4gIHJldHVybiB0ZXg7XG59XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9TY2VuZSB7XG4gIHB1YmxpYyByZWFkb25seSByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcbiAgcHVibGljIHJlYWRvbmx5IHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHVibGljIHJlYWRvbmx5IGNhbWVyYTogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7XG4gIHB1YmxpYyByZWFkb25seSBjb250cm9sczogT3JiaXRDb250cm9scztcbiAgcHVibGljIHJlYWRvbmx5IGNvbmZldHRpOiBDb25mZXR0aVN5c3RlbTtcblxuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FsbGJhY2tzOiBTdHVkaW9DYWxsYmFja3M7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmF5Y2FzdGVyID0gbmV3IFRIUkVFLlJheWNhc3RlcigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHBvaW50ZXJOZGMgPSBuZXcgVEhSRUUuVmVjdG9yMigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ2x0ZkxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG5cbiAgcHJpdmF0ZSBjYXJkYm9hcmRNYXQhOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgcHJpdmF0ZSBjYXJkYm9hcmRFZGdlTWF0ITogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gIHByaXZhdGUgd3JhcE1hdGVyaWFscyE6IFJlY29yZDxXcmFwUGF0dGVybiwgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw+O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhZ2VQaXZvdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIG5ldFJpZzogTmV0UmlnIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmliYm9uQm93OiBUSFJFRS5PYmplY3QzRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJvd1BvcFQgPSAwO1xuICBwcml2YXRlIGJvd1Zpc2libGUgPSBmYWxzZTtcblxuICBwcml2YXRlIGZvbGRUYXJnZXQgPSAxO1xuICBwcml2YXRlIGZvbGRDdXJyZW50ID0gMTtcbiAgcHJpdmF0ZSBpbnNwZWN0TW9kZTogJ25vbmUnIHwgJ2NlbGVicmF0ZScgfCAnbWlzc2VkX2ZhY2UnID0gJ25vbmUnO1xuICBwcml2YXRlIGluc3BlY3RUaW1lID0gMDtcbiAgcHJpdmF0ZSBob3ZlcmVkRmFjZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwb2ludGVyRG93blBvczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW50ZXJhY3Rpb25FbmFibGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGlzcG9zZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBjYWxsYmFja3M6IFN0dWRpb0NhbGxiYWNrcykge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBUSFJFRS5XZWJHTFJlbmRlcmVyKHsgY2FudmFzLCBhbnRpYWxpYXM6IHRydWUsIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnIH0pO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKSk7XG4gICAgdGhpcy5yZW5kZXJlci5vdXRwdXRDb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFDRVNGaWxtaWNUb25lTWFwcGluZztcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA0O1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLmVuYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLnR5cGUgPSBUSFJFRS5QQ0ZTaGFkb3dNYXA7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4ZjZlZmU2KTtcbiAgICB0aGlzLnNjZW5lLmZvZyA9IG5ldyBUSFJFRS5Gb2coMHhmNmVmZTYsIDE4LCAzNCk7XG5cbiAgICB0aGlzLmNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSgzNCwgMTYgLyA5LCAwLjEsIDgwKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoNy40LCA2LjgsIDguMCk7XG5cbiAgICB0aGlzLmNvbnRyb2xzID0gbmV3IE9yYml0Q29udHJvbHModGhpcy5jYW1lcmEsIGNhbnZhcyk7XG4gICAgdGhpcy5jb250cm9scy5lbmFibGVEYW1waW5nID0gdHJ1ZTtcbiAgICB0aGlzLmNvbnRyb2xzLmRhbXBpbmdGYWN0b3IgPSAwLjA4O1xuICAgIHRoaXMuY29udHJvbHMuZW5hYmxlUGFuID0gZmFsc2U7XG4gICAgdGhpcy5jb250cm9scy5taW5Qb2xhckFuZ2xlID0gMC4yMjtcbiAgICB0aGlzLmNvbnRyb2xzLm1heFBvbGFyQW5nbGUgPSBNYXRoLlBJIC8gMiAtIDAuMTI7XG4gICAgdGhpcy5jb250cm9scy5taW5EaXN0YW5jZSA9IDUuNDtcbiAgICB0aGlzLmNvbnRyb2xzLm1heERpc3RhbmNlID0gMTUuNTtcbiAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5zZXQoMC44NSwgMC40NSwgMC4xNSk7XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcblxuICAgIHRoaXMuc2V0dXBMaWdodHMoKTtcbiAgICB0aGlzLnNldHVwTWF0ZXJpYWxzKCk7XG4gICAgdGhpcy5zZXR1cFdvcmtiZW5jaCgpO1xuXG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdGFnZVBpdm90KTtcbiAgICB0aGlzLmNvbmZldHRpID0gbmV3IENvbmZldHRpU3lzdGVtKCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5jb25mZXR0aS5tZXNoKTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwTGlnaHRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGhlbWkgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KDB4ZmZmYWYyLCAweGQ4YzNhYSwgMS44NSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICBjb25zdCBrZXkgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZjZlOCwgMi4yNSk7XG4gICAga2V5LnBvc2l0aW9uLnNldCg2LjUsIDExLjUsIDUuNSk7XG4gICAga2V5LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIGtleS5zaGFkb3cubWFwU2l6ZS5zZXQoMjA0OCwgMjA0OCk7XG4gICAga2V5LnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gICAga2V5LnNoYWRvdy5jYW1lcmEuZmFyID0gMjY7XG4gICAgY29uc3QgZCA9IDcuNTtcbiAgICBrZXkuc2hhZG93LmNhbWVyYS5sZWZ0ID0gLWQ7XG4gICAga2V5LnNoYWRvdy5jYW1lcmEucmlnaHQgPSBkO1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLnRvcCA9IGQ7XG4gICAga2V5LnNoYWRvdy5jYW1lcmEuYm90dG9tID0gLWQ7XG4gICAga2V5LnNoYWRvdy5iaWFzID0gLTAuMDAwNTtcbiAgICB0aGlzLnNjZW5lLmFkZChrZXkpO1xuXG4gICAgY29uc3QgZmlsbCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZTdmNGZmLCAwLjcyKTtcbiAgICBmaWxsLnBvc2l0aW9uLnNldCgtNywgNSwgLTUpO1xuICAgIHRoaXMuc2NlbmUuYWRkKGZpbGwpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkV3JhcFRleHR1cmUocGF0aDogc3RyaW5nKTogVEhSRUUuVGV4dHVyZSB7XG4gICAgY29uc3QgdGV4ID0gdGhpcy50ZXhMb2FkZXIubG9hZChwYXRoKTtcbiAgICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRleC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgIHRleC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgIHRleC5hbmlzb3Ryb3B5ID0gNDtcbiAgICByZXR1cm4gdGV4O1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cE1hdGVyaWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkVGV4ID0gdGhpcy5sb2FkV3JhcFRleHR1cmUoJ2Fzc2V0cy90ZXh0dXJlcy9jYXJkYm9hcmQuanBnJyk7XG4gICAgdGhpcy5jYXJkYm9hcmRNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiBjYXJkVGV4LFxuICAgICAgY29sb3I6IDB4ZjRkZWMwLFxuICAgICAgcm91Z2huZXNzOiAwLjg2LFxuICAgICAgbWV0YWxuZXNzOiAwLjAsXG4gICAgfSk7XG4gICAgdGhpcy5jYXJkYm9hcmRFZGdlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGI5OTI2OCxcbiAgICAgIHJvdWdobmVzczogMC45LFxuICAgICAgbWV0YWxuZXNzOiAwLjAsXG4gICAgfSk7XG5cbiAgICB0aGlzLndyYXBNYXRlcmlhbHMgPSB7XG4gICAgICBwb2xrYTogbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgbWFwOiB0aGlzLmxvYWRXcmFwVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3dyYXBfcG9sa2EuanBnJyksXG4gICAgICAgIHJvdWdobmVzczogMC41MixcbiAgICAgICAgbWV0YWxuZXNzOiAwLjAyLFxuICAgICAgfSksXG4gICAgICBzdHJpcGVzOiBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICBtYXA6IHRoaXMubG9hZFdyYXBUZXh0dXJlKCdhc3NldHMvdGV4dHVyZXMvd3JhcF9zdHJpcGVzLmpwZycpLFxuICAgICAgICByb3VnaG5lc3M6IDAuNTIsXG4gICAgICAgIG1ldGFsbmVzczogMC4wMixcbiAgICAgIH0pLFxuICAgICAgc3RhcnM6IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgIG1hcDogdGhpcy5sb2FkV3JhcFRleHR1cmUoJ2Fzc2V0cy90ZXh0dXJlcy93cmFwX3N0YXJzLmpwZycpLFxuICAgICAgICByb3VnaG5lc3M6IDAuNTAsXG4gICAgICAgIG1ldGFsbmVzczogMC4wMyxcbiAgICAgIH0pLFxuICAgICAgZ2luZ2hhbTogbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgbWFwOiB0aGlzLmxvYWRXcmFwVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3dyYXBfZ2luZ2hhbS5qcGcnKSxcbiAgICAgICAgcm91Z2huZXNzOiAwLjU0LFxuICAgICAgICBtZXRhbG5lc3M6IDAuMDIsXG4gICAgICB9KSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFdvcmtiZW5jaCgpOiB2b2lkIHtcbiAgICBjb25zdCB3b29kVGV4ID0gdGhpcy5sb2FkV3JhcFRleHR1cmUoJ2Fzc2V0cy90ZXh0dXJlcy93b29kX3RhYmxlLmpwZycpO1xuICAgIHdvb2RUZXgucmVwZWF0LnNldCgzLCAzKTtcbiAgICBjb25zdCBkZXNrR2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KDIyLCAwLjgsIDE2KTtcbiAgICBjb25zdCBkZXNrTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogd29vZFRleCxcbiAgICAgIHJvdWdobmVzczogMC42OCxcbiAgICAgIG1ldGFsbmVzczogMC4wMixcbiAgICB9KTtcbiAgICBjb25zdCBkZXNrID0gbmV3IFRIUkVFLk1lc2goZGVza0dlbywgZGVza01hdCk7XG4gICAgZGVzay5wb3NpdGlvbi5zZXQoMCwgLTAuNCwgMCk7XG4gICAgZGVzay5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnNjZW5lLmFkZChkZXNrKTtcblxuICAgIC8vIFNlbGYtaGVhbGluZyBtaW50IGN1dHRpbmcgbWF0XG4gICAgY29uc3QgbWF0VGV4ID0gY3JlYXRlQ3V0dGluZ01hdFRleHR1cmUoKTtcbiAgICBjb25zdCBtYXRHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoOS42LCAwLjAzLCA3LjIpO1xuICAgIGNvbnN0IG1hdE1hdGVyaWFsID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogbWF0VGV4LFxuICAgICAgcm91Z2huZXNzOiAwLjcyLFxuICAgICAgbWV0YWxuZXNzOiAwLjAsXG4gICAgfSk7XG4gICAgY29uc3QgY3V0dGluZ01hdCA9IG5ldyBUSFJFRS5NZXNoKG1hdEdlbywgbWF0TWF0ZXJpYWwpO1xuICAgIGN1dHRpbmdNYXQucG9zaXRpb24uc2V0KDAsIDAuMDE1LCAwLjE1KTtcbiAgICBjdXR0aW5nTWF0LnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc2NlbmUuYWRkKGN1dHRpbmdNYXQpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWRNb2RlbHNBbmRXYXJtdXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgbG9hZEdsYiA9ICh1cmw6IHN0cmluZyk6IFByb21pc2U8VEhSRUUuR3JvdXAgfCBudWxsPiA9PlxuICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICAgICAgdGhpcy5nbHRmTG9hZGVyLmxvYWQoXG4gICAgICAgICAgdXJsLFxuICAgICAgICAgIChnbHRmKSA9PiB7XG4gICAgICAgICAgICBnbHRmLnNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgICAgICAgaWYgKChvYmogYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgICAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgICAgICAgIG9iai5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICByZXNvbHZlKGdsdGYuc2NlbmUpO1xuICAgICAgICAgIH0sXG4gICAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICAgICgpID0+IHJlc29sdmUobnVsbClcbiAgICAgICAgKTtcbiAgICAgIH0pO1xuXG4gICAgY29uc3QgW3Byb3BzLCBib3ddID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9zdHVkaW9fcHJvcHMuZ2xiJyksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3JpYmJvbl9ib3cuZ2xiJyksXG4gICAgXSk7XG5cbiAgICBpZiAocHJvcHMpIHtcbiAgICAgIHByb3BzLnBvc2l0aW9uLnNldCgwLCAwLjAsIDAuMjUpO1xuICAgICAgdGhpcy5zY2VuZS5hZGQocHJvcHMpO1xuICAgIH1cblxuICAgIGlmIChib3cpIHtcbiAgICAgIGJvdy5zY2FsZS5zZXRTY2FsYXIoMC44NSk7XG4gICAgICBib3cudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy5yaWJib25Cb3cgPSBib3c7XG4gICAgICB0aGlzLnN0YWdlUGl2b3QuYWRkKGJvdyk7XG4gICAgfVxuXG4gICAgYXdhaXQgdGhpcy5yZW5kZXJlci5jb21waWxlQXN5bmModGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkTGV2ZWwobGV2ZWw6IExldmVsQ29uZmlnKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubmV0UmlnKSB7XG4gICAgICB0aGlzLnN0YWdlUGl2b3QucmVtb3ZlKHRoaXMubmV0UmlnLnJvb3QpO1xuICAgICAgdGhpcy5uZXRSaWcuZGlzcG9zZSgpO1xuICAgICAgdGhpcy5uZXRSaWcgPSBudWxsO1xuICAgIH1cblxuICAgIHRoaXMuc3RhZ2VQaXZvdC5wb3NpdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgdGhpcy5zdGFnZVBpdm90LnJvdGF0aW9uLnNldCgwLCAwLCAwKTtcbiAgICB0aGlzLmluc3BlY3RNb2RlID0gJ25vbmUnO1xuICAgIHRoaXMuaW5zcGVjdFRpbWUgPSAwO1xuICAgIHRoaXMuYm93VmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuYm93UG9wVCA9IDA7XG4gICAgaWYgKHRoaXMucmliYm9uQm93KSB7XG4gICAgICB0aGlzLnJpYmJvbkJvdy52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuY29uZmV0dGkuY2xlYXIoKTtcblxuICAgIHRoaXMubmV0UmlnID0gbmV3IE5ldFJpZyhsZXZlbCwge1xuICAgICAgY2FyZGJvYXJkOiB0aGlzLmNhcmRib2FyZE1hdCxcbiAgICAgIGNhcmRib2FyZEVkZ2U6IHRoaXMuY2FyZGJvYXJkRWRnZU1hdCxcbiAgICAgIHdyYXA6IHRoaXMud3JhcE1hdGVyaWFsc1tsZXZlbC53cmFwUGF0dGVybl0sXG4gICAgfSk7XG4gICAgdGhpcy5zdGFnZVBpdm90LmFkZCh0aGlzLm5ldFJpZy5yb290KTtcblxuICAgIC8vIFN0YXJ0IGZvbGRlZCBhdCAxLjAgKDNEIGJveCkgc28gcGxheWVyIGVuam95cyB1bmZvbGRpbmcgaXQhXG4gICAgdGhpcy5mb2xkQ3VycmVudCA9IDE7XG4gICAgdGhpcy5mb2xkVGFyZ2V0ID0gMTtcbiAgICB0aGlzLm5ldFJpZy5zZXRGb2xkKDEpO1xuICAgIHRoaXMuaG92ZXJlZEZhY2VJZCA9IG51bGw7XG4gIH1cblxuICBwdWJsaWMgc2V0SW50ZXJhY3Rpb25FbmFibGVkKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmludGVyYWN0aW9uRW5hYmxlZCA9IGVuYWJsZWQ7XG4gICAgaWYgKCFlbmFibGVkKSB7XG4gICAgICB0aGlzLmhvdmVyZWRGYWNlSWQgPSBudWxsO1xuICAgICAgdGhpcy5uZXRSaWc/LnNldEZhY2VIb3ZlcmVkKG51bGwpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25GYWNlSG92ZXIobnVsbCwgMCwgMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldEZvbGRUYXJnZXQodDogbnVtYmVyLCBpbW1lZGlhdGUgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuZm9sZFRhcmdldCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgICBpZiAoaW1tZWRpYXRlKSB7XG4gICAgICB0aGlzLmZvbGRDdXJyZW50ID0gdGhpcy5mb2xkVGFyZ2V0O1xuICAgICAgdGhpcy5uZXRSaWc/LnNldEZvbGQodGhpcy5mb2xkQ3VycmVudCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmZvbGRUYXJnZXQgPCAwLjk1ICYmIHRoaXMuaW5zcGVjdE1vZGUgIT09ICdub25lJykge1xuICAgICAgdGhpcy5pbnNwZWN0TW9kZSA9ICdub25lJztcbiAgICAgIHRoaXMuYm93VmlzaWJsZSA9IGZhbHNlO1xuICAgICAgaWYgKHRoaXMucmliYm9uQm93KSB0aGlzLnJpYmJvbkJvdy52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldEZvbGRDdXJyZW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZm9sZEN1cnJlbnQ7XG4gIH1cblxuICBwdWJsaWMgc2V0RmFjZU1lYXN1cmVkKGZhY2VJZDogc3RyaW5nLCBtZWFzdXJlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubmV0UmlnPy5zZXRGYWNlTWVhc3VyZWQoZmFjZUlkLCBtZWFzdXJlZCk7XG4gIH1cblxuICBwdWJsaWMgaGlnaGxpZ2h0TWlzc2VkRmFjZXMobWlzc2VkSWRzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIHRoaXMubmV0UmlnPy5oaWdobGlnaHRNaXNzZWRGYWNlcyhtaXNzZWRJZHMpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDZWxlYnJhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5mb2xkVGFyZ2V0ID0gMTtcbiAgICB0aGlzLmluc3BlY3RNb2RlID0gJ2NlbGVicmF0ZSc7XG4gICAgdGhpcy5pbnNwZWN0VGltZSA9IDA7XG4gICAgdGhpcy5ib3dWaXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLmJvd1BvcFQgPSAwO1xuICAgIGlmICh0aGlzLnJpYmJvbkJvdyAmJiB0aGlzLm5ldFJpZykge1xuICAgICAgdGhpcy5yaWJib25Cb3cudmlzaWJsZSA9IHRydWU7XG4gICAgICB0aGlzLnJpYmJvbkJvdy5wb3NpdGlvbi5zZXQoMCwgdGhpcy5uZXRSaWcuY2xvc2VkVG9wWSwgMCk7XG4gICAgICB0aGlzLnJpYmJvbkJvdy5zY2FsZS5zZXRTY2FsYXIoMC4wMSk7XG4gICAgfVxuICAgIHRoaXMuY29uZmV0dGkuYnVyc3RDZWxlYnJhdGlvbigodGhpcy5uZXRSaWc/LmNsb3NlZFRvcFkgPz8gMS40KSArIDAuMzUpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJNaXNzZWRJbnNwZWN0KCk6IHZvaWQge1xuICAgIHRoaXMuZm9sZFRhcmdldCA9IDE7XG4gICAgdGhpcy5pbnNwZWN0TW9kZSA9ICdtaXNzZWRfZmFjZSc7XG4gICAgdGhpcy5pbnNwZWN0VGltZSA9IDA7XG4gICAgdGhpcy5ib3dWaXNpYmxlID0gZmFsc2U7XG4gICAgaWYgKHRoaXMucmliYm9uQm93KSB0aGlzLnJpYmJvbkJvdy52aXNpYmxlID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlcldhc3RlU2NyYXBzKGV4Y2Vzc0NtMjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5mb2xkVGFyZ2V0ID0gMTtcbiAgICB0aGlzLmluc3BlY3RNb2RlID0gJ25vbmUnO1xuICAgIHRoaXMuY29uZmV0dGkuYnVyc3RXYXN0ZVNjcmFwcyhleGNlc3NDbTIpO1xuICB9XG5cbiAgcHVibGljIHNldENhbWVyYVByZXNldChwcmVzZXQ6ICdpc28nIHwgJ3RvcCcgfCAnYmFjaycpOiB2b2lkIHtcbiAgICBpZiAocHJlc2V0ID09PSAndG9wJykge1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KDAuMDEsIDEwLjYsIDIuMik7XG4gICAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5zZXQoMCwgMC4xLCAwKTtcbiAgICB9IGVsc2UgaWYgKHByZXNldCA9PT0gJ2JhY2snKSB7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoLTYuNCwgNS44LCAtNy4yKTtcbiAgICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLCAwLjUsIDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoNi44LCA2LjYsIDcuNik7XG4gICAgICB0aGlzLmNvbnRyb2xzLnRhcmdldC5zZXQoMCwgMC41LCAwKTtcbiAgICB9XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTbW9vdGggZm9sZCBhbmltYXRpb25cbiAgICBjb25zdCBkaWZmID0gdGhpcy5mb2xkVGFyZ2V0IC0gdGhpcy5mb2xkQ3VycmVudDtcbiAgICBpZiAoTWF0aC5hYnMoZGlmZikgPiAwLjAwMDUpIHtcbiAgICAgIHRoaXMuZm9sZEN1cnJlbnQgKz0gZGlmZiAqIE1hdGgubWluKDEsIGR0ICogNi41KTtcbiAgICAgIGlmIChNYXRoLmFicyh0aGlzLmZvbGRUYXJnZXQgLSB0aGlzLmZvbGRDdXJyZW50KSA8IDAuMDAxKSB7XG4gICAgICAgIHRoaXMuZm9sZEN1cnJlbnQgPSB0aGlzLmZvbGRUYXJnZXQ7XG4gICAgICB9XG4gICAgICB0aGlzLm5ldFJpZz8uc2V0Rm9sZCh0aGlzLmZvbGRDdXJyZW50KTtcbiAgICB9XG5cbiAgICAvLyBJbnNwZWN0IC8gc2hvd2Nhc2UgdHVybnRhYmxlIGFuaW1hdGlvbnNcbiAgICBpZiAodGhpcy5pbnNwZWN0TW9kZSA9PT0gJ2NlbGVicmF0ZScpIHtcbiAgICAgIHRoaXMuaW5zcGVjdFRpbWUgKz0gZHQ7XG4gICAgICBjb25zdCBsaWZ0ID0gTWF0aC5taW4oMC4yOCwgdGhpcy5pbnNwZWN0VGltZSAqIDAuNjUpO1xuICAgICAgdGhpcy5zdGFnZVBpdm90LnBvc2l0aW9uLnkgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLnN0YWdlUGl2b3QucG9zaXRpb24ueSwgbGlmdCwgTWF0aC5taW4oMSwgZHQgKiA2KSk7XG4gICAgICB0aGlzLnN0YWdlUGl2b3Qucm90YXRpb24ueSArPSBkdCAqIDAuNTU7XG4gICAgICB0aGlzLnN0YWdlUGl2b3Qucm90YXRpb24ueCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMuc3RhZ2VQaXZvdC5yb3RhdGlvbi54LCAwLCBNYXRoLm1pbigxLCBkdCAqIDYpKTtcbiAgICAgIGlmICh0aGlzLnJpYmJvbkJvdyAmJiB0aGlzLmJvd1Zpc2libGUgJiYgdGhpcy5mb2xkQ3VycmVudCA+IDAuODUpIHtcbiAgICAgICAgdGhpcy5ib3dQb3BUID0gTWF0aC5taW4oMSwgdGhpcy5ib3dQb3BUICsgZHQgKiAzLjIpO1xuICAgICAgICAvLyBPdmVyc2hvb3Qgc3ByaW5nIGJvdW5jZVxuICAgICAgICBjb25zdCBzID0gMC44NSAqICgxICsgTWF0aC5zaW4odGhpcy5ib3dQb3BUICogTWF0aC5QSSkgKiAwLjI1ICogKDEgLSB0aGlzLmJvd1BvcFQpKSAqIHRoaXMuYm93UG9wVDtcbiAgICAgICAgdGhpcy5yaWJib25Cb3cuc2NhbGUuc2V0U2NhbGFyKE1hdGgubWF4KDAuMDEsIHMpKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuaW5zcGVjdE1vZGUgPT09ICdtaXNzZWRfZmFjZScpIHtcbiAgICAgIHRoaXMuaW5zcGVjdFRpbWUgKz0gZHQ7XG4gICAgICAvLyBHZW50bHkgbGlmdCAmIHRpbHQgdGhlIGJveCBzbyBiYXJlIGNhcmRib2FyZCBvbiB0aGUgYm90dG9tL2JhY2sgaXMgdW5taXN0YWthYmx5IHZpc2libGUhXG4gICAgICBjb25zdCB0YXJnZXRZID0gMS4wNTtcbiAgICAgIGNvbnN0IHRhcmdldFRpbHRYID0gTWF0aC5zaW4odGhpcy5pbnNwZWN0VGltZSAqIDEuNikgKiAwLjU4ICsgMC4zNTtcbiAgICAgIHRoaXMuc3RhZ2VQaXZvdC5wb3NpdGlvbi55ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5zdGFnZVBpdm90LnBvc2l0aW9uLnksIHRhcmdldFksIE1hdGgubWluKDEsIGR0ICogNC41KSk7XG4gICAgICB0aGlzLnN0YWdlUGl2b3Qucm90YXRpb24ueSArPSBkdCAqIDAuOTtcbiAgICAgIHRoaXMuc3RhZ2VQaXZvdC5yb3RhdGlvbi54ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5zdGFnZVBpdm90LnJvdGF0aW9uLngsIHRhcmdldFRpbHRYLCBNYXRoLm1pbigxLCBkdCAqIDQpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGFnZVBpdm90LnBvc2l0aW9uLnkgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLnN0YWdlUGl2b3QucG9zaXRpb24ueSwgMCwgTWF0aC5taW4oMSwgZHQgKiA3KSk7XG4gICAgICB0aGlzLnN0YWdlUGl2b3Qucm90YXRpb24ueSA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMuc3RhZ2VQaXZvdC5yb3RhdGlvbi55LCAwLCBNYXRoLm1pbigxLCBkdCAqIDcpKTtcbiAgICAgIHRoaXMuc3RhZ2VQaXZvdC5yb3RhdGlvbi54ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5zdGFnZVBpdm90LnJvdGF0aW9uLngsIDAsIE1hdGgubWluKDEsIGR0ICogNykpO1xuICAgIH1cblxuICAgIHRoaXMuY29uZmV0dGkudXBkYXRlKGR0KTtcbiAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcGFyZW50ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudDtcbiAgICBjb25zdCB3aWR0aCA9IHBhcmVudCA/IHBhcmVudC5jbGllbnRXaWR0aCA6IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGhlaWdodCA9IHBhcmVudCA/IHBhcmVudC5jbGllbnRIZWlnaHQgOiB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgaWYgKHdpZHRoIDw9IDAgfHwgaGVpZ2h0IDw9IDApIHJldHVybjtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSB3aWR0aCAvIGhlaWdodDtcbiAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHdpZHRoLCBoZWlnaHQsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmF5Y2FzdEZhY2UoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBGYWNlU3BlYyB8IG51bGwge1xuICAgIGlmICghdGhpcy5uZXRSaWcpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA8PSAwIHx8IHJlY3QuaGVpZ2h0IDw9IDApIHJldHVybiBudWxsO1xuICAgIHRoaXMucG9pbnRlck5kYy54ID0gKChjbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpICogMiAtIDE7XG4gICAgdGhpcy5wb2ludGVyTmRjLnkgPSAtKChjbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDE7XG4gICAgdGhpcy5yYXljYXN0ZXIuc2V0RnJvbUNhbWVyYSh0aGlzLnBvaW50ZXJOZGMsIHRoaXMuY2FtZXJhKTtcbiAgICBjb25zdCBoaXRzID0gdGhpcy5yYXljYXN0ZXIuaW50ZXJzZWN0T2JqZWN0cyh0aGlzLm5ldFJpZy5tZXNoZXMsIGZhbHNlKTtcbiAgICBpZiAoaGl0cy5sZW5ndGggPT09IDApIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGZhY2VJZCA9IGhpdHNbMF0ub2JqZWN0LnVzZXJEYXRhPy5mYWNlSWQgYXMgc3RyaW5nIHwgdW5kZWZpbmVkO1xuICAgIGlmICghZmFjZUlkKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5uZXRSaWcuZmFjZXMuZ2V0KGZhY2VJZCk/LnNwZWMgPz8gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBvblBvaW50ZXJNb3ZlID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmludGVyYWN0aW9uRW5hYmxlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgZmFjZSA9IHRoaXMucmF5Y2FzdEZhY2UoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgY29uc3QgbmV4dElkID0gZmFjZT8uaWQgPz8gbnVsbDtcbiAgICAgIGlmIChuZXh0SWQgIT09IHRoaXMuaG92ZXJlZEZhY2VJZCkge1xuICAgICAgICB0aGlzLmhvdmVyZWRGYWNlSWQgPSBuZXh0SWQ7XG4gICAgICAgIHRoaXMubmV0UmlnPy5zZXRGYWNlSG92ZXJlZChuZXh0SWQpO1xuICAgICAgfVxuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gZmFjZSA/ICdwb2ludGVyJyA6ICdncmFiJztcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRmFjZUhvdmVyKGZhY2UsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25Qb2ludGVyRG93biA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlckRvd25Qb3MgPSB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH07XG4gICAgfTtcblxuICAgIGNvbnN0IG9uUG9pbnRlclVwID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmludGVyYWN0aW9uRW5hYmxlZCB8fCAhdGhpcy5wb2ludGVyRG93blBvcykgcmV0dXJuO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5wb2ludGVyRG93blBvcy54LCBlLmNsaWVudFkgLSB0aGlzLnBvaW50ZXJEb3duUG9zLnkpO1xuICAgICAgdGhpcy5wb2ludGVyRG93blBvcyA9IG51bGw7XG4gICAgICBpZiAoZGlzdCA+IDgpIHJldHVybjsgLy8gd2FzIGFuIG9yYml0IGRyYWdcbiAgICAgIGNvbnN0IGZhY2UgPSB0aGlzLnJheWNhc3RGYWNlKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChmYWNlKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRmFjZUNsaWNrKGZhY2UsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIGNvbnN0IG9uQ29udGV4dExvc3QgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCBvblBvaW50ZXJNb3ZlKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uUG9pbnRlckRvd24pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIG9uUG9pbnRlclVwKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0Jywgb25Db250ZXh0TG9zdCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB0eXBlIHsgRmFjZVNwZWMsIExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmFjZUhhbmRsZSB7XG4gIHNwZWM6IEZhY2VTcGVjO1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICBvdXRsaW5lOiBUSFJFRS5MaW5lU2VnbWVudHM7XG4gIG91dGxpbmVNYXQ6IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsO1xuICBtZWFzdXJlZDogYm9vbGVhbjtcbiAgaG92ZXJlZDogYm9vbGVhbjtcbiAgLyoqIFdvcmxkLXNwYWNlIGNlbnRlciBoZWxwZXIgKi9cbiAgbG9jYWxDZW50ZXI6IFRIUkVFLlZlY3RvcjM7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTmV0TWF0ZXJpYWxzIHtcbiAgY2FyZGJvYXJkOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgY2FyZGJvYXJkRWRnZTogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gIHdyYXA6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xufVxuXG5pbnRlcmZhY2UgSGluZ2VCaW5kaW5nIHtcbiAgZ3JvdXA6IFRIUkVFLkdyb3VwO1xuICBheGlzOiAneCcgfCAneic7XG4gIHRhcmdldEFuZ2xlOiBudW1iZXI7XG59XG5cbmNvbnN0IFNMQUJfVEhJQ0tORVNTID0gMC4wNDU7XG5cbi8qKlxuICogQnVpbGRzIGEgdGhpbiB0cmlhbmd1bGFyIHNsYWIgbHlpbmcgaW4gdGhlIFhaIHBsYW5lLCB3aXRoIGl0cyBiYXNlIGFsb25nIHogPSAwXG4gKiBmcm9tIHggPSAtYmFzZS8yIHRvICtiYXNlLzIsIGFuZCBpdHMgYXBleCBhdCAoMCwgMCwgekRpciAqIGhlaWdodCkuXG4gKi9cbmZ1bmN0aW9uIGNyZWF0ZVRyaWFuZ2xlU2xhYkdlb21ldHJ5KGJhc2U6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIsIHpEaXI6IDEgfCAtMSk6IFRIUkVFLkJ1ZmZlckdlb21ldHJ5IHtcbiAgLy8gQnVpbGQgaW4gWFkgcGxhbmUgdGhlbiByb3RhdGUgLTkwIGRlZyBhcm91bmQgWCBzbyBzaGFwZSBsaWVzIGluIFhaIHBsYW5lXG4gIC8vIEluIFhZIHBsYW5lOiAoeCwgeSkgLT4gYWZ0ZXIgcm90YXRlWCgtUEkvMikgYmVjb21lcyAoeCwgMCwgLXkpLlxuICAvLyBTbyB0byBnZXQgYXBleCBhdCB6ID0gekRpciAqIGhlaWdodCwgd2UgcHV0IGFwZXggYXQgeSA9IC16RGlyICogaGVpZ2h0LlxuICBjb25zdCBzaGFwZSA9IG5ldyBUSFJFRS5TaGFwZSgpO1xuICBzaGFwZS5tb3ZlVG8oLWJhc2UgLyAyLCAwKTtcbiAgc2hhcGUubGluZVRvKGJhc2UgLyAyLCAwKTtcbiAgc2hhcGUubGluZVRvKDAsIC16RGlyICogaGVpZ2h0KTtcbiAgc2hhcGUuY2xvc2VQYXRoKCk7XG5cbiAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkV4dHJ1ZGVHZW9tZXRyeShzaGFwZSwge1xuICAgIGRlcHRoOiBTTEFCX1RISUNLTkVTUyxcbiAgICBiZXZlbEVuYWJsZWQ6IGZhbHNlLFxuICAgIGN1cnZlU2VnbWVudHM6IDEsXG4gIH0pO1xuICAvLyBDZW50ZXIgdGhpY2tuZXNzIGFyb3VuZCBaPTAgYmVmb3JlIHJvdGF0aW5nIHRvIFhaXG4gIGdlby50cmFuc2xhdGUoMCwgMCwgLVNMQUJfVEhJQ0tORVNTIC8gMik7XG4gIGdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG5cbiAgLy8gTm9ybWFsaXplIHBsYW5hciBVVnMgZnJvbSBYWiBjb29yZGluYXRlcyBmb3IgY3Jpc3Agd3JhcHBpbmcgcGFwZXIgdGlsaW5nXG4gIGNvbnN0IHBvcyA9IGdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuICBjb25zdCB1diA9IGdlby5hdHRyaWJ1dGVzLnV2O1xuICBpZiAodXYpIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSsrKSB7XG4gICAgICB1di5zZXRYWShpLCBwb3MuZ2V0WChpKSAqIDAuNDUgKyAwLjUsIHBvcy5nZXRaKGkpICogMC40NSArIDAuNSk7XG4gICAgfVxuICAgIHV2Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgfVxuICBnZW8uY29tcHV0ZVZlcnRleE5vcm1hbHMoKTtcbiAgcmV0dXJuIGdlbztcbn1cblxuLyoqXG4gKiBCdWlsZHMgYSB0aGluIHRyaWFuZ3VsYXIgc2xhYiBpbiBYWiBwbGFuZSBoaW5nZWQgYWxvbmcgeCA9IDAgZnJvbSB6ID0gLWJhc2UvMiB0byArYmFzZS8yLFxuICogd2l0aCBpdHMgYXBleCBhdCAoeERpciAqIGhlaWdodCwgMCwgMCkuXG4gKi9cbmZ1bmN0aW9uIGNyZWF0ZVRyaWFuZ2xlU2xhYlhHZW9tZXRyeShiYXNlOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCB4RGlyOiAxIHwgLTEpOiBUSFJFRS5CdWZmZXJHZW9tZXRyeSB7XG4gIGNvbnN0IHNoYXBlID0gbmV3IFRIUkVFLlNoYXBlKCk7XG4gIHNoYXBlLm1vdmVUbygwLCAtYmFzZSAvIDIpO1xuICBzaGFwZS5saW5lVG8oMCwgYmFzZSAvIDIpO1xuICBzaGFwZS5saW5lVG8oeERpciAqIGhlaWdodCwgMCk7XG4gIHNoYXBlLmNsb3NlUGF0aCgpO1xuXG4gIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5FeHRydWRlR2VvbWV0cnkoc2hhcGUsIHtcbiAgICBkZXB0aDogU0xBQl9USElDS05FU1MsXG4gICAgYmV2ZWxFbmFibGVkOiBmYWxzZSxcbiAgICBjdXJ2ZVNlZ21lbnRzOiAxLFxuICB9KTtcbiAgZ2VvLnRyYW5zbGF0ZSgwLCAwLCAtU0xBQl9USElDS05FU1MgLyAyKTtcbiAgZ2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcblxuICBjb25zdCBwb3MgPSBnZW8uYXR0cmlidXRlcy5wb3NpdGlvbjtcbiAgY29uc3QgdXYgPSBnZW8uYXR0cmlidXRlcy51djtcbiAgaWYgKHV2KSB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb3MuY291bnQ7IGkrKykge1xuICAgICAgdXYuc2V0WFkoaSwgcG9zLmdldFgoaSkgKiAwLjQ1ICsgMC41LCBwb3MuZ2V0WihpKSAqIDAuNDUgKyAwLjUpO1xuICAgIH1cbiAgICB1di5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIH1cbiAgZ2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG4gIHJldHVybiBnZW87XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZVJlY3RTbGFiR2VvbWV0cnkodzogbnVtYmVyLCBkOiBudW1iZXIpOiBUSFJFRS5Cb3hHZW9tZXRyeSB7XG4gIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSh3LCBTTEFCX1RISUNLTkVTUywgZCk7XG4gIC8vIFNjYWxlIFVWcyBwcm9wb3J0aW9uYWxseSB0byB3b3JsZCBzaXplIHNvIHdyYXBwaW5nIHBhdHRlcm5zIGxvb2sgdW5pZm9ybSBhY3Jvc3MgYWxsIGZhY2VzXG4gIGNvbnN0IHV2ID0gZ2VvLmF0dHJpYnV0ZXMudXY7XG4gIGNvbnN0IHBvcyA9IGdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuICBpZiAodXYgJiYgcG9zKSB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb3MuY291bnQ7IGkrKykge1xuICAgICAgdXYuc2V0WFkoaSwgcG9zLmdldFgoaSkgKiAwLjQ1ICsgMC41LCBwb3MuZ2V0WihpKSAqIDAuNDUgKyAwLjUpO1xuICAgIH1cbiAgICB1di5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIH1cbiAgcmV0dXJuIGdlbztcbn1cblxuZXhwb3J0IGNsYXNzIE5ldFJpZyB7XG4gIHB1YmxpYyByZWFkb25seSByb290ID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyByZWFkb25seSBmYWNlcyA9IG5ldyBNYXA8c3RyaW5nLCBGYWNlSGFuZGxlPigpO1xuICBwdWJsaWMgcmVhZG9ubHkgbWVzaGVzOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgcHVibGljIHJlYWRvbmx5IGNsb3NlZFRvcFk6IG51bWJlcjtcblxuICBwcml2YXRlIHJlYWRvbmx5IGhpbmdlczogSGluZ2VCaW5kaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXRlcmlhbHM6IE5ldE1hdGVyaWFscztcbiAgcHJpdmF0ZSByZWFkb25seSBkaXNwb3NhYmxlczogQXJyYXk8eyBkaXNwb3NlKCk6IHZvaWQgfT4gPSBbXTtcbiAgcHJpdmF0ZSBmb2xkVCA9IDA7XG5cbiAgY29uc3RydWN0b3IobGV2ZWw6IExldmVsQ29uZmlnLCBtYXRlcmlhbHM6IE5ldE1hdGVyaWFscykge1xuICAgIHRoaXMubWF0ZXJpYWxzID0gbWF0ZXJpYWxzO1xuICAgIHRoaXMucm9vdC5uYW1lID0gYE5ldFJpZ18ke2xldmVsLmlkfWA7XG5cbiAgICBjb25zdCBzID0gbGV2ZWwud29ybGRTY2FsZTtcbiAgICBjb25zdCBMID0gbGV2ZWwuZGltcy5sZW5ndGggKiBzO1xuICAgIGNvbnN0IFcgPSBsZXZlbC5kaW1zLndpZHRoICogcztcbiAgICBjb25zdCBIID0gbGV2ZWwuZGltcy5oZWlnaHQgKiBzO1xuXG4gICAgY29uc3QgZmFjZU1hcCA9IG5ldyBNYXA8c3RyaW5nLCBGYWNlU3BlYz4oKTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgbGV2ZWwuZmFjZXMpIGZhY2VNYXAuc2V0KGYuaWQsIGYpO1xuXG4gICAgY29uc3QgYWRkRmFjZU1lc2ggPSAoXG4gICAgICBwYXJlbnQ6IFRIUkVFLk9iamVjdDNELFxuICAgICAgZmFjZUlkOiBzdHJpbmcsXG4gICAgICBnZW86IFRIUkVFLkJ1ZmZlckdlb21ldHJ5LFxuICAgICAgb2Zmc2V0WDogbnVtYmVyLFxuICAgICAgb2Zmc2V0WjogbnVtYmVyLFxuICAgICAgY2VudGVyTG9jYWw6IFRIUkVFLlZlY3RvcjNcbiAgICApID0+IHtcbiAgICAgIGNvbnN0IHNwZWMgPSBmYWNlTWFwLmdldChmYWNlSWQpO1xuICAgICAgaWYgKCFzcGVjKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRmFjZVNwZWMgZm9yICR7ZmFjZUlkfWApO1xuICAgICAgdGhpcy5kaXNwb3NhYmxlcy5wdXNoKGdlbyk7XG5cbiAgICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIHRoaXMubWF0ZXJpYWxzLmNhcmRib2FyZCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChvZmZzZXRYLCAwLCBvZmZzZXRaKTtcbiAgICAgIG1lc2guY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBtZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgbWVzaC51c2VyRGF0YSA9IHsgZmFjZUlkIH07XG4gICAgICBwYXJlbnQuYWRkKG1lc2gpO1xuXG4gICAgICBjb25zdCBlZGdlc0dlbyA9IG5ldyBUSFJFRS5FZGdlc0dlb21ldHJ5KGdlbywgMjApO1xuICAgICAgdGhpcy5kaXNwb3NhYmxlcy5wdXNoKGVkZ2VzR2VvKTtcbiAgICAgIGNvbnN0IG91dGxpbmVNYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHg3YzVjM2UsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjcyIH0pO1xuICAgICAgdGhpcy5kaXNwb3NhYmxlcy5wdXNoKG91dGxpbmVNYXQpO1xuICAgICAgY29uc3Qgb3V0bGluZSA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoZWRnZXNHZW8sIG91dGxpbmVNYXQpO1xuICAgICAgb3V0bGluZS5zY2FsZS5zZXQoMS4wMDMsIDEuMDQsIDEuMDAzKTtcbiAgICAgIG1lc2guYWRkKG91dGxpbmUpO1xuXG4gICAgICBjb25zdCBoYW5kbGU6IEZhY2VIYW5kbGUgPSB7XG4gICAgICAgIHNwZWMsXG4gICAgICAgIG1lc2gsXG4gICAgICAgIG91dGxpbmUsXG4gICAgICAgIG91dGxpbmVNYXQsXG4gICAgICAgIG1lYXN1cmVkOiBmYWxzZSxcbiAgICAgICAgaG92ZXJlZDogZmFsc2UsXG4gICAgICAgIGxvY2FsQ2VudGVyOiBjZW50ZXJMb2NhbCxcbiAgICAgIH07XG4gICAgICB0aGlzLmZhY2VzLnNldChmYWNlSWQsIGhhbmRsZSk7XG4gICAgICB0aGlzLm1lc2hlcy5wdXNoKG1lc2gpO1xuICAgICAgcmV0dXJuIG1lc2g7XG4gICAgfTtcblxuICAgIGNvbnN0IGFkZEhpbmdlID0gKHBhcmVudDogVEhSRUUuT2JqZWN0M0QsIHg6IG51bWJlciwgejogbnVtYmVyLCBheGlzOiAneCcgfCAneicsIHRhcmdldEFuZ2xlOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGcgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGcucG9zaXRpb24uc2V0KHgsIDAsIHopO1xuICAgICAgcGFyZW50LmFkZChnKTtcbiAgICAgIHRoaXMuaGluZ2VzLnB1c2goeyBncm91cDogZywgYXhpcywgdGFyZ2V0QW5nbGUgfSk7XG4gICAgICByZXR1cm4gZztcbiAgICB9O1xuXG4gICAgLy8gUGxhY2UgbmV0IGJhc2UganVzdCBhYm92ZSB0aGUgY3V0dGluZyBtYXRcbiAgICB0aGlzLnJvb3QucG9zaXRpb24ueSA9IFNMQUJfVEhJQ0tORVNTICogMC41ICsgMC4wMTU7XG5cbiAgICBpZiAobGV2ZWwuc29saWRUeXBlID09PSAncmVjdGFuZ3VsYXJfcHJpc20nKSB7XG4gICAgICAvLyBCb3R0b20gYmFzZSBjZW50ZXJlZCBhdCAoMCwgMClcbiAgICAgIGFkZEZhY2VNZXNoKHRoaXMucm9vdCwgJ2JvdHRvbScsIGNyZWF0ZVJlY3RTbGFiR2VvbWV0cnkoTCwgVyksIDAsIDAsIG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAsIDApKTtcblxuICAgICAgLy8gRnJvbnQgZmFjZSBoaW5nZWQgYXQgeiA9ICtXLzIsIGV4dGVuZHMgK1ogYnkgSCwgZm9sZHMgdXAgYnkgLVBJLzIgYXJvdW5kIFhcbiAgICAgIGNvbnN0IGZyb250SGluZ2UgPSBhZGRIaW5nZSh0aGlzLnJvb3QsIDAsIFcgLyAyLCAneCcsIC1NYXRoLlBJIC8gMik7XG4gICAgICBhZGRGYWNlTWVzaChmcm9udEhpbmdlLCAnZnJvbnQnLCBjcmVhdGVSZWN0U2xhYkdlb21ldHJ5KEwsIEgpLCAwLCBIIC8gMiwgbmV3IFRIUkVFLlZlY3RvcjMoMCwgMCwgSCAvIDIpKTtcblxuICAgICAgLy8gQmFjayBmYWNlIGhpbmdlZCBhdCB6ID0gLVcvMiwgZXh0ZW5kcyAtWiBieSBILCBmb2xkcyB1cCBieSArUEkvMiBhcm91bmQgWFxuICAgICAgY29uc3QgYmFja0hpbmdlID0gYWRkSGluZ2UodGhpcy5yb290LCAwLCAtVyAvIDIsICd4JywgTWF0aC5QSSAvIDIpO1xuICAgICAgYWRkRmFjZU1lc2goYmFja0hpbmdlLCAnYmFjaycsIGNyZWF0ZVJlY3RTbGFiR2VvbWV0cnkoTCwgSCksIDAsIC1IIC8gMiwgbmV3IFRIUkVFLlZlY3RvcjMoMCwgMCwgLUggLyAyKSk7XG5cbiAgICAgIC8vIFRvcCBsaWQgaGluZ2VkIGF0IGZhciBlZGdlIG9mIEJhY2sgZmFjZSAoeiA9IC1IIGluIGJhY2tIaW5nZSBsb2NhbCBzcGFjZSksIGV4dGVuZHMgLVogYnkgVywgZm9sZHMgK1BJLzIgYXJvdW5kIFhcbiAgICAgIGNvbnN0IHRvcEhpbmdlID0gYWRkSGluZ2UoYmFja0hpbmdlLCAwLCAtSCwgJ3gnLCBNYXRoLlBJIC8gMik7XG4gICAgICBhZGRGYWNlTWVzaCh0b3BIaW5nZSwgJ3RvcCcsIGNyZWF0ZVJlY3RTbGFiR2VvbWV0cnkoTCwgVyksIDAsIC1XIC8gMiwgbmV3IFRIUkVFLlZlY3RvcjMoMCwgMCwgLVcgLyAyKSk7XG5cbiAgICAgIC8vIExlZnQgc2lkZSBoaW5nZWQgYXQgeCA9IC1MLzIsIGV4dGVuZHMgLVggYnkgSCwgZm9sZHMgdXAgYnkgLVBJLzIgYXJvdW5kIFpcbiAgICAgIGNvbnN0IGxlZnRIaW5nZSA9IGFkZEhpbmdlKHRoaXMucm9vdCwgLUwgLyAyLCAwLCAneicsIC1NYXRoLlBJIC8gMik7XG4gICAgICBhZGRGYWNlTWVzaChsZWZ0SGluZ2UsICdsZWZ0JywgY3JlYXRlUmVjdFNsYWJHZW9tZXRyeShILCBXKSwgLUggLyAyLCAwLCBuZXcgVEhSRUUuVmVjdG9yMygtSCAvIDIsIDAsIDApKTtcblxuICAgICAgLy8gUmlnaHQgc2lkZSBoaW5nZWQgYXQgeCA9ICtMLzIsIGV4dGVuZHMgK1ggYnkgSCwgZm9sZHMgdXAgYnkgK1BJLzIgYXJvdW5kIFpcbiAgICAgIGNvbnN0IHJpZ2h0SGluZ2UgPSBhZGRIaW5nZSh0aGlzLnJvb3QsIEwgLyAyLCAwLCAneicsIE1hdGguUEkgLyAyKTtcbiAgICAgIGFkZEZhY2VNZXNoKHJpZ2h0SGluZ2UsICdyaWdodCcsIGNyZWF0ZVJlY3RTbGFiR2VvbWV0cnkoSCwgVyksIEggLyAyLCAwLCBuZXcgVEhSRUUuVmVjdG9yMyhIIC8gMiwgMCwgMCkpO1xuXG4gICAgICB0aGlzLmNsb3NlZFRvcFkgPSBIICsgU0xBQl9USElDS05FU1M7XG4gICAgfSBlbHNlIGlmIChsZXZlbC5zb2xpZFR5cGUgPT09ICd0cmlhbmd1bGFyX3ByaXNtJykge1xuICAgICAgY29uc3Qgc2xhbnQgPSAobGV2ZWwuZGltcy5zbGFudCA/PyBNYXRoLmh5cG90KGxldmVsLmRpbXMubGVuZ3RoIC8gMiwgbGV2ZWwuZGltcy5oZWlnaHQpKSAqIHM7XG4gICAgICAvLyBCb3R0b20gcmVjdGFuZ2xlOiBMICh0cmlhbmdsZSBiYXNlKSBhbG9uZyBYLCBXIChwcmlzbSBkZXB0aCkgYWxvbmcgWlxuICAgICAgYWRkRmFjZU1lc2godGhpcy5yb290LCAnYm90dG9tJywgY3JlYXRlUmVjdFNsYWJHZW9tZXRyeShMLCBXKSwgMCwgMCwgbmV3IFRIUkVFLlZlY3RvcjMoMCwgMCwgMCkpO1xuXG4gICAgICAvLyBGcm9udCB0cmlhbmdsZSBoaW5nZWQgYXQgeiA9ICtXLzIsIGFwZXggYXQgK1ogPSBILCBmb2xkcyB1cCBieSAtUEkvMiBhcm91bmQgWFxuICAgICAgY29uc3QgZnJvbnRIaW5nZSA9IGFkZEhpbmdlKHRoaXMucm9vdCwgMCwgVyAvIDIsICd4JywgLU1hdGguUEkgLyAyKTtcbiAgICAgIGFkZEZhY2VNZXNoKGZyb250SGluZ2UsICdmcm9udCcsIGNyZWF0ZVRyaWFuZ2xlU2xhYkdlb21ldHJ5KEwsIEgsIDEpLCAwLCAwLCBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLCBIIC8gMykpO1xuXG4gICAgICAvLyBCYWNrIHRyaWFuZ2xlIGhpbmdlZCBhdCB6ID0gLVcvMiwgYXBleCBhdCAtWiA9IC1ILCBmb2xkcyB1cCBieSArUEkvMiBhcm91bmQgWFxuICAgICAgY29uc3QgYmFja0hpbmdlID0gYWRkSGluZ2UodGhpcy5yb290LCAwLCAtVyAvIDIsICd4JywgTWF0aC5QSSAvIDIpO1xuICAgICAgYWRkRmFjZU1lc2goYmFja0hpbmdlLCAnYmFjaycsIGNyZWF0ZVRyaWFuZ2xlU2xhYkdlb21ldHJ5KEwsIEgsIC0xKSwgMCwgMCwgbmV3IFRIUkVFLlZlY3RvcjMoMCwgMCwgLUggLyAzKSk7XG5cbiAgICAgIC8vIERpaGVkcmFsIGFuZ2xlIGFscGhhIGJldHdlZW4gYm90dG9tIGFuZCBzbGFudCByb29mXG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGguYXRhbjIoSCwgTCAvIDIpO1xuICAgICAgY29uc3QgZm9sZEFuZ2xlID0gTWF0aC5QSSAtIGFscGhhO1xuXG4gICAgICAvLyBMZWZ0IHNsYW50IHJlY3RhbmdsZSBoaW5nZWQgYXQgeCA9IC1MLzIsIGV4dGVuZHMgLVggYnkgc2xhbnQsIGZvbGRzIGlud2FyZCBhcm91bmQgWiBieSAtZm9sZEFuZ2xlXG4gICAgICBjb25zdCBsZWZ0SGluZ2UgPSBhZGRIaW5nZSh0aGlzLnJvb3QsIC1MIC8gMiwgMCwgJ3onLCAtZm9sZEFuZ2xlKTtcbiAgICAgIGFkZEZhY2VNZXNoKGxlZnRIaW5nZSwgJ2xlZnQnLCBjcmVhdGVSZWN0U2xhYkdlb21ldHJ5KHNsYW50LCBXKSwgLXNsYW50IC8gMiwgMCwgbmV3IFRIUkVFLlZlY3RvcjMoLXNsYW50IC8gMiwgMCwgMCkpO1xuXG4gICAgICAvLyBSaWdodCBzbGFudCByZWN0YW5nbGUgaGluZ2VkIGF0IHggPSArTC8yLCBleHRlbmRzICtYIGJ5IHNsYW50LCBmb2xkcyBpbndhcmQgYXJvdW5kIFogYnkgK2ZvbGRBbmdsZVxuICAgICAgY29uc3QgcmlnaHRIaW5nZSA9IGFkZEhpbmdlKHRoaXMucm9vdCwgTCAvIDIsIDAsICd6JywgZm9sZEFuZ2xlKTtcbiAgICAgIGFkZEZhY2VNZXNoKHJpZ2h0SGluZ2UsICdyaWdodCcsIGNyZWF0ZVJlY3RTbGFiR2VvbWV0cnkoc2xhbnQsIFcpLCBzbGFudCAvIDIsIDAsIG5ldyBUSFJFRS5WZWN0b3IzKHNsYW50IC8gMiwgMCwgMCkpO1xuXG4gICAgICB0aGlzLmNsb3NlZFRvcFkgPSBIICsgU0xBQl9USElDS05FU1M7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFNxdWFyZSBweXJhbWlkOiBiYXNlIEwgeCBMLCBzbGFudCBoZWlnaHQgKHRyaWFuZ2xlIGFsdGl0dWRlKSBIXG4gICAgICBhZGRGYWNlTWVzaCh0aGlzLnJvb3QsICdib3R0b20nLCBjcmVhdGVSZWN0U2xhYkdlb21ldHJ5KEwsIEwpLCAwLCAwLCBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLCAwKSk7XG5cbiAgICAgIGNvbnN0IGNvc0JldGEgPSBNYXRoLm1pbigwLjk5OSwgKEwgLyAyKSAvIEgpO1xuICAgICAgY29uc3QgYmV0YSA9IE1hdGguYWNvcyhjb3NCZXRhKTtcbiAgICAgIGNvbnN0IGZvbGRBbmdsZSA9IE1hdGguUEkgLSBiZXRhO1xuICAgICAgY29uc3QgYXBleFkgPSBNYXRoLnNxcnQoTWF0aC5tYXgoMC4wMSwgSCAqIEggLSAoTCAvIDIpICogKEwgLyAyKSkpO1xuXG4gICAgICAvLyBGcm9udCB0cmlhbmdsZSAoK1opXG4gICAgICBjb25zdCBmcm9udEhpbmdlID0gYWRkSGluZ2UodGhpcy5yb290LCAwLCBMIC8gMiwgJ3gnLCAtZm9sZEFuZ2xlKTtcbiAgICAgIGFkZEZhY2VNZXNoKGZyb250SGluZ2UsICdmcm9udCcsIGNyZWF0ZVRyaWFuZ2xlU2xhYkdlb21ldHJ5KEwsIEgsIDEpLCAwLCAwLCBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLCBIIC8gMykpO1xuXG4gICAgICAvLyBCYWNrIHRyaWFuZ2xlICgtWilcbiAgICAgIGNvbnN0IGJhY2tIaW5nZSA9IGFkZEhpbmdlKHRoaXMucm9vdCwgMCwgLUwgLyAyLCAneCcsIGZvbGRBbmdsZSk7XG4gICAgICBhZGRGYWNlTWVzaChiYWNrSGluZ2UsICdiYWNrJywgY3JlYXRlVHJpYW5nbGVTbGFiR2VvbWV0cnkoTCwgSCwgLTEpLCAwLCAwLCBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLCAtSCAvIDMpKTtcblxuICAgICAgLy8gTGVmdCB0cmlhbmdsZSAoLVgpXG4gICAgICBjb25zdCBsZWZ0SGluZ2UgPSBhZGRIaW5nZSh0aGlzLnJvb3QsIC1MIC8gMiwgMCwgJ3onLCAtZm9sZEFuZ2xlKTtcbiAgICAgIGFkZEZhY2VNZXNoKGxlZnRIaW5nZSwgJ2xlZnQnLCBjcmVhdGVUcmlhbmdsZVNsYWJYR2VvbWV0cnkoTCwgSCwgLTEpLCAwLCAwLCBuZXcgVEhSRUUuVmVjdG9yMygtSCAvIDMsIDAsIDApKTtcblxuICAgICAgLy8gUmlnaHQgdHJpYW5nbGUgKCtYKVxuICAgICAgY29uc3QgcmlnaHRIaW5nZSA9IGFkZEhpbmdlKHRoaXMucm9vdCwgTCAvIDIsIDAsICd6JywgZm9sZEFuZ2xlKTtcbiAgICAgIGFkZEZhY2VNZXNoKHJpZ2h0SGluZ2UsICdyaWdodCcsIGNyZWF0ZVRyaWFuZ2xlU2xhYlhHZW9tZXRyeShMLCBILCAxKSwgMCwgMCwgbmV3IFRIUkVFLlZlY3RvcjMoSCAvIDMsIDAsIDApKTtcblxuICAgICAgdGhpcy5jbG9zZWRUb3BZID0gYXBleFkgKyBTTEFCX1RISUNLTkVTUztcbiAgICB9XG5cbiAgICB0aGlzLnNldEZvbGQoMSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Rm9sZCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmZvbGRUO1xuICB9XG5cbiAgcHVibGljIHNldEZvbGQodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgICB0aGlzLmZvbGRUID0gY2xhbXBlZDtcbiAgICAvLyBTbGlnaHQgZWFzZS1pbi1vdXQgY3ViaWMgZm9yIHNpbGt5IG9yaWdhbWkgY3JlYXNlIGZlZWxcbiAgICBjb25zdCBlYXNlZCA9IGNsYW1wZWQgPCAwLjUgPyA0ICogY2xhbXBlZCAqIGNsYW1wZWQgKiBjbGFtcGVkIDogMSAtIE1hdGgucG93KC0yICogY2xhbXBlZCArIDIsIDMpIC8gMjtcbiAgICBmb3IgKGNvbnN0IGggb2YgdGhpcy5oaW5nZXMpIHtcbiAgICAgIGlmIChoLmF4aXMgPT09ICd4Jykge1xuICAgICAgICBoLmdyb3VwLnJvdGF0aW9uLnggPSBoLnRhcmdldEFuZ2xlICogZWFzZWQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoLmdyb3VwLnJvdGF0aW9uLnogPSBoLnRhcmdldEFuZ2xlICogZWFzZWQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldEZhY2VNZWFzdXJlZChmYWNlSWQ6IHN0cmluZywgbWVhc3VyZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGUgPSB0aGlzLmZhY2VzLmdldChmYWNlSWQpO1xuICAgIGlmICghaGFuZGxlKSByZXR1cm47XG4gICAgaGFuZGxlLm1lYXN1cmVkID0gbWVhc3VyZWQ7XG4gICAgdGhpcy5yZWZyZXNoRmFjZVZpc3VhbChoYW5kbGUpO1xuICB9XG5cbiAgcHVibGljIHNldEZhY2VIb3ZlcmVkKGZhY2VJZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgW2lkLCBoYW5kbGVdIG9mIHRoaXMuZmFjZXMpIHtcbiAgICAgIGNvbnN0IG5leHQgPSBpZCA9PT0gZmFjZUlkO1xuICAgICAgaWYgKGhhbmRsZS5ob3ZlcmVkICE9PSBuZXh0KSB7XG4gICAgICAgIGhhbmRsZS5ob3ZlcmVkID0gbmV4dDtcbiAgICAgICAgdGhpcy5yZWZyZXNoRmFjZVZpc3VhbChoYW5kbGUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBoaWdobGlnaHRNaXNzZWRGYWNlcyhtaXNzZWRJZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2VkU2V0ID0gbmV3IFNldChtaXNzZWRJZHMpO1xuICAgIGZvciAoY29uc3QgW2lkLCBoYW5kbGVdIG9mIHRoaXMuZmFjZXMpIHtcbiAgICAgIGlmIChtaXNzZWRTZXQuaGFzKGlkKSkge1xuICAgICAgICBoYW5kbGUub3V0bGluZU1hdC5jb2xvci5zZXRIZXgoMHhlNTQ4NGQpO1xuICAgICAgICBoYW5kbGUub3V0bGluZU1hdC5vcGFjaXR5ID0gMS4wO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yZWZyZXNoRmFjZVZpc3VhbChoYW5kbGUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEZhY2VWaXN1YWwoaGFuZGxlOiBGYWNlSGFuZGxlKTogdm9pZCB7XG4gICAgaGFuZGxlLm1lc2gubWF0ZXJpYWwgPSBoYW5kbGUubWVhc3VyZWQgPyB0aGlzLm1hdGVyaWFscy53cmFwIDogdGhpcy5tYXRlcmlhbHMuY2FyZGJvYXJkO1xuICAgIGlmIChoYW5kbGUuaG92ZXJlZCkge1xuICAgICAgaGFuZGxlLm91dGxpbmVNYXQuY29sb3Iuc2V0SGV4KDB4ZmY1ZDhmKTtcbiAgICAgIGhhbmRsZS5vdXRsaW5lTWF0Lm9wYWNpdHkgPSAxLjA7XG4gICAgfSBlbHNlIGlmIChoYW5kbGUubWVhc3VyZWQpIHtcbiAgICAgIGhhbmRsZS5vdXRsaW5lTWF0LmNvbG9yLnNldEhleCgweDJmOWU3Myk7XG4gICAgICBoYW5kbGUub3V0bGluZU1hdC5vcGFjaXR5ID0gMC44NTtcbiAgICB9IGVsc2Uge1xuICAgICAgaGFuZGxlLm91dGxpbmVNYXQuY29sb3Iuc2V0SGV4KDB4N2M1YzNlKTtcbiAgICAgIGhhbmRsZS5vdXRsaW5lTWF0Lm9wYWNpdHkgPSAwLjcyO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRGYWNlV29ybGRDZW50ZXIoZmFjZUlkOiBzdHJpbmcsIG91dCA9IG5ldyBUSFJFRS5WZWN0b3IzKCkpOiBUSFJFRS5WZWN0b3IzIHtcbiAgICBjb25zdCBoYW5kbGUgPSB0aGlzLmZhY2VzLmdldChmYWNlSWQpO1xuICAgIGlmICghaGFuZGxlKSByZXR1cm4gb3V0LnNldCgwLCAxLCAwKTtcbiAgICBoYW5kbGUubWVzaC51cGRhdGVXb3JsZE1hdHJpeCh0cnVlLCBmYWxzZSk7XG4gICAgcmV0dXJuIG91dC5jb3B5KGhhbmRsZS5sb2NhbENlbnRlcikuYXBwbHlNYXRyaXg0KGhhbmRsZS5tZXNoLm1hdHJpeFdvcmxkKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRpc3Bvc2FibGVzKSB7XG4gICAgICBkLmRpc3Bvc2UoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIGFjdGl2ZTogYm9vbGVhbjtcbiAgcG9zOiBUSFJFRS5WZWN0b3IzO1xuICB2ZWw6IFRIUkVFLlZlY3RvcjM7XG4gIHJvdDogVEhSRUUuRXVsZXI7XG4gIHJvdFZlbDogVEhSRUUuVmVjdG9yMztcbiAgc2NhbGU6IFRIUkVFLlZlY3RvcjM7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbn1cblxuY29uc3QgQ09ORkVUVElfQ09VTlQgPSAxMjA7XG5jb25zdCBQQVNURUxfUEFMRVRURSA9IFtcbiAgMHhmZjhmYWIsIC8vIGJsdXNoIHBpbmtcbiAgMHg3ZmQ4YmUsIC8vIG1pbnRcbiAgMHhmZmUwNjYsIC8vIGJ1dHRlcmN1cFxuICAweGI4YTlmNSwgLy8gbGF2ZW5kZXJcbiAgMHg4ZWNhZTYsIC8vIHNreSBibHVlXG4gIDB4ZmZiNWE3LCAvLyBwZWFjaFxuXTtcblxuY29uc3QgV0FTVEVfUEFMRVRURSA9IFtcbiAgMHhkOGI4OTIsIC8vIGtyYWZ0IHNjcmFwXG4gIDB4YzlhMzc4LFxuICAweGU0YzdhNCxcbl07XG5cbmV4cG9ydCBjbGFzcyBDb25mZXR0aVN5c3RlbSB7XG4gIHB1YmxpYyByZWFkb25seSBtZXNoOiBUSFJFRS5JbnN0YW5jZWRNZXNoO1xuICBwcml2YXRlIHJlYWRvbmx5IHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHJlYWRvbmx5IGR1bW15ID0gbmV3IFRIUkVFLk9iamVjdDNEKCk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC4yMiwgMC4xMik7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZmZmZixcbiAgICAgIHJvdWdobmVzczogMC40NSxcbiAgICAgIG1ldGFsbmVzczogMC4wNSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgfSk7XG4gICAgdGhpcy5tZXNoID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2goZ2VvLCBtYXQsIENPTkZFVFRJX0NPVU5UKTtcbiAgICB0aGlzLm1lc2guaW5zdGFuY2VNYXRyaXguc2V0VXNhZ2UoVEhSRUUuRHluYW1pY0RyYXdVc2FnZSk7XG4gICAgdGhpcy5tZXNoLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcblxuICAgIGNvbnN0IGNvbG9yID0gbmV3IFRIUkVFLkNvbG9yKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBDT05GRVRUSV9DT1VOVDsgaSsrKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgcG9zOiBuZXcgVEhSRUUuVmVjdG9yMygwLCAtMTAsIDApLFxuICAgICAgICB2ZWw6IG5ldyBUSFJFRS5WZWN0b3IzKCksXG4gICAgICAgIHJvdDogbmV3IFRIUkVFLkV1bGVyKCksXG4gICAgICAgIHJvdFZlbDogbmV3IFRIUkVFLlZlY3RvcjMoKSxcbiAgICAgICAgc2NhbGU6IG5ldyBUSFJFRS5WZWN0b3IzKDEsIDEsIDEpLFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIG1heEFnZTogMixcbiAgICAgIH0pO1xuICAgICAgY29sb3Iuc2V0SGV4KFBBU1RFTF9QQUxFVFRFW2kgJSBQQVNURUxfUEFMRVRURS5sZW5ndGhdKTtcbiAgICAgIHRoaXMubWVzaC5zZXRDb2xvckF0KGksIGNvbG9yKTtcbiAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uc2V0KDAsIC0xMCwgMCk7XG4gICAgICB0aGlzLmR1bW15LnNjYWxlLnNldCgwLjAwMSwgMC4wMDEsIDAuMDAxKTtcbiAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICB0aGlzLm1lc2guc2V0TWF0cml4QXQoaSwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgIH1cbiAgICB0aGlzLm1lc2guaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIGlmICh0aGlzLm1lc2guaW5zdGFuY2VDb2xvcikgdGhpcy5tZXNoLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIGJ1cnN0Q2VsZWJyYXRpb24ob3JpZ2luWSA9IDEuNik6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9yID0gbmV3IFRIUkVFLkNvbG9yKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBDT05GRVRUSV9DT1VOVDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gQ09ORkVUVElfQ09VTlQpICogTWF0aC5QSSAqIDIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjU7XG4gICAgICBjb25zdCBzcGVlZCA9IDIuNCArIE1hdGgucmFuZG9tKCkgKiA0LjI7XG4gICAgICBwLmFjdGl2ZSA9IHRydWU7XG4gICAgICBwLnBvcy5zZXQoKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC42LCBvcmlnaW5ZICsgTWF0aC5yYW5kb20oKSAqIDAuNCwgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC42KTtcbiAgICAgIHAudmVsLnNldChNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCwgMy44ICsgTWF0aC5yYW5kb20oKSAqIDQuMCwgTWF0aC5zaW4oYW5nbGUpICogc3BlZWQpO1xuICAgICAgcC5yb3Quc2V0KE1hdGgucmFuZG9tKCkgKiA2LCBNYXRoLnJhbmRvbSgpICogNiwgTWF0aC5yYW5kb20oKSAqIDYpO1xuICAgICAgcC5yb3RWZWwuc2V0KChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwLCAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCwgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTApO1xuICAgICAgY29uc3QgaXNSaWJib24gPSBpICUgNSA9PT0gMDtcbiAgICAgIHAuc2NhbGUuc2V0KGlzUmliYm9uID8gMS44IDogMS4wLCBpc1JpYmJvbiA/IDAuNjUgOiAxLjAsIDEuMCk7XG4gICAgICBwLmFnZSA9IDA7XG4gICAgICBwLm1heEFnZSA9IDIuNCArIE1hdGgucmFuZG9tKCkgKiAxLjQ7XG4gICAgICBjb2xvci5zZXRIZXgoUEFTVEVMX1BBTEVUVEVbaSAlIFBBU1RFTF9QQUxFVFRFLmxlbmd0aF0pO1xuICAgICAgdGhpcy5tZXNoLnNldENvbG9yQXQoaSwgY29sb3IpO1xuICAgIH1cbiAgICBpZiAodGhpcy5tZXNoLmluc3RhbmNlQ29sb3IpIHRoaXMubWVzaC5pbnN0YW5jZUNvbG9yLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBidXJzdFdhc3RlU2NyYXBzKGV4Y2Vzc0NvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKENPTkZFVFRJX0NPVU5ULCBNYXRoLm1heCgxNiwgZXhjZXNzQ291bnQgKiAzKSk7XG4gICAgY29uc3QgY29sb3IgPSBuZXcgVEhSRUUuQ29sb3IoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IENPTkZFVFRJX0NPVU5UOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIGlmIChpID49IGNvdW50KSB7XG4gICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uc2V0KDAsIC0xMCwgMCk7XG4gICAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0KDAuMDAxLCAwLjAwMSwgMC4wMDEpO1xuICAgICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgICB0aGlzLm1lc2guc2V0TWF0cml4QXQoaSwgdGhpcy5kdW1teS5tYXRyaXgpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAuYWN0aXZlID0gdHJ1ZTtcbiAgICAgIHAucG9zLnNldCgoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyLjgsIDIuOCArIE1hdGgucmFuZG9tKCkgKiAxLjAsIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIuOCk7XG4gICAgICBwLnZlbC5zZXQoKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS40LCAtMC40IC0gTWF0aC5yYW5kb20oKSAqIDAuOCwgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS40KTtcbiAgICAgIHAucm90LnNldChNYXRoLnJhbmRvbSgpICogNiwgTWF0aC5yYW5kb20oKSAqIDYsIE1hdGgucmFuZG9tKCkgKiA2KTtcbiAgICAgIHAucm90VmVsLnNldCgoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0LCAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0LCAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0KTtcbiAgICAgIHAuc2NhbGUuc2V0KDEuNSwgMS4yLCAxLjApO1xuICAgICAgcC5hZ2UgPSAwO1xuICAgICAgcC5tYXhBZ2UgPSAyLjY7XG4gICAgICBjb2xvci5zZXRIZXgoV0FTVEVfUEFMRVRURVtpICUgV0FTVEVfUEFMRVRURS5sZW5ndGhdKTtcbiAgICAgIHRoaXMubWVzaC5zZXRDb2xvckF0KGksIGNvbG9yKTtcbiAgICB9XG4gICAgaWYgKHRoaXMubWVzaC5pbnN0YW5jZUNvbG9yKSB0aGlzLm1lc2guaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgdGhpcy5tZXNoLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhcigpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IENPTkZFVFRJX0NPVU5UOyBpKyspIHtcbiAgICAgIHRoaXMucGFydGljbGVzW2ldLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQoMCwgLTEwLCAwKTtcbiAgICAgIHRoaXMuZHVtbXkuc2NhbGUuc2V0KDAuMDAxLCAwLjAwMSwgMC4wMDEpO1xuICAgICAgdGhpcy5kdW1teS51cGRhdGVNYXRyaXgoKTtcbiAgICAgIHRoaXMubWVzaC5zZXRNYXRyaXhBdChpLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgfVxuICAgIHRoaXMubWVzaC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgYW55RGlydHkgPSBmYWxzZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IENPTkZFVFRJX0NPVU5UOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIGlmICghcC5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgYW55RGlydHkgPSB0cnVlO1xuICAgICAgcC5hZ2UgKz0gZHQ7XG4gICAgICBpZiAocC5hZ2UgPj0gcC5tYXhBZ2UpIHtcbiAgICAgICAgcC5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kdW1teS5wb3NpdGlvbi5zZXQoMCwgLTEwLCAwKTtcbiAgICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXQoMC4wMDEsIDAuMDAxLCAwLjAwMSk7XG4gICAgICAgIHRoaXMuZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgIHRoaXMubWVzaC5zZXRNYXRyaXhBdChpLCB0aGlzLmR1bW15Lm1hdHJpeCk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBHcmF2aXR5ICsgZ2VudGxlIGFpciBmbHV0dGVyXG4gICAgICBwLnZlbC55IC09IDYuOCAqIGR0O1xuICAgICAgcC52ZWwueCAqPSBNYXRoLnBvdygwLjQ1LCBkdCk7XG4gICAgICBwLnZlbC56ICo9IE1hdGgucG93KDAuNDUsIGR0KTtcbiAgICAgIHAucG9zLmFkZFNjYWxlZFZlY3RvcihwLnZlbCwgZHQpO1xuXG4gICAgICAvLyBSZXN0IG9uIHRoZSB3b3JrYmVuY2ggbWF0XG4gICAgICBpZiAocC5wb3MueSA8IDAuMDYpIHtcbiAgICAgICAgcC5wb3MueSA9IDAuMDY7XG4gICAgICAgIHAudmVsLnNldCgwLCAwLCAwKTtcbiAgICAgICAgcC5yb3QueCA9IE1hdGguUEkgLyAyO1xuICAgICAgICBwLnJvdFZlbC5zZXQoMCwgMCwgMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnJvdC54ICs9IHAucm90VmVsLnggKiBkdDtcbiAgICAgICAgcC5yb3QueSArPSBwLnJvdFZlbC55ICogZHQ7XG4gICAgICAgIHAucm90LnogKz0gcC5yb3RWZWwueiAqIGR0O1xuICAgICAgfVxuXG4gICAgICBjb25zdCBmYWRlID0gcC5hZ2UgPiBwLm1heEFnZSAtIDAuNSA/IE1hdGgubWF4KDAuMDAxLCAocC5tYXhBZ2UgLSBwLmFnZSkgLyAwLjUpIDogMTtcbiAgICAgIHRoaXMuZHVtbXkucG9zaXRpb24uY29weShwLnBvcyk7XG4gICAgICB0aGlzLmR1bW15LnJvdGF0aW9uLmNvcHkocC5yb3QpO1xuICAgICAgdGhpcy5kdW1teS5zY2FsZS5zZXQocC5zY2FsZS54ICogZmFkZSwgcC5zY2FsZS55ICogZmFkZSwgZmFkZSk7XG4gICAgICB0aGlzLmR1bW15LnVwZGF0ZU1hdHJpeCgpO1xuICAgICAgdGhpcy5tZXNoLnNldE1hdHJpeEF0KGksIHRoaXMuZHVtbXkubWF0cml4KTtcbiAgICB9XG4gICAgaWYgKGFueURpcnR5KSB7XG4gICAgICB0aGlzLm1lc2guaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgU2NyYXBCdWRnZXRTcGVjLCBTY3JhcFRpbGVTcGVjIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGxhY2VkVGlsZSB7XG4gIHRpbGU6IFNjcmFwVGlsZVNwZWM7XG4gIGNvbDogbnVtYmVyO1xuICByb3c6IG51bWJlcjtcbiAgcm90YXRlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTY3JhcFBhY2tlckNhbGxiYWNrcyB7XG4gIG9uU25hcDogKCkgPT4gdm9pZDtcbiAgb25JbnZhbGlkOiAoKSA9PiB2b2lkO1xuICBvbkNvbXBsZXRlOiAoKSA9PiB2b2lkO1xuICBvbkNoYW5nZTogKHBsYWNlZENvdW50OiBudW1iZXIsIHRvdGFsQ291bnQ6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFNjcmFwUGFja2VyQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc3BlYzogU2NyYXBCdWRnZXRTcGVjIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGxhY2VkID0gbmV3IE1hcDxzdHJpbmcsIFBsYWNlZFRpbGU+KCk7XG4gIHByaXZhdGUgc2VsZWN0ZWRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcm90YXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGhvdmVyQ2VsbDogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZ3JpZEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0cmF5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXR1c0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByb3RhdGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNsZWFyQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjYWxsYmFja3M6IFNjcmFwUGFja2VyQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIGdyaWRFbDogSFRNTEVsZW1lbnQsXG4gICAgdHJheUVsOiBIVE1MRWxlbWVudCxcbiAgICBzdGF0dXNFbDogSFRNTEVsZW1lbnQsXG4gICAgcm90YXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBjbGVhckJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgY2FsbGJhY2tzOiBTY3JhcFBhY2tlckNhbGxiYWNrc1xuICApIHtcbiAgICB0aGlzLmdyaWRFbCA9IGdyaWRFbDtcbiAgICB0aGlzLnRyYXlFbCA9IHRyYXlFbDtcbiAgICB0aGlzLnN0YXR1c0VsID0gc3RhdHVzRWw7XG4gICAgdGhpcy5yb3RhdGVCdG4gPSByb3RhdGVCdG47XG4gICAgdGhpcy5jbGVhckJ0biA9IGNsZWFyQnRuO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy5yb3RhdGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZVJvdGF0ZSgpKTtcbiAgICB0aGlzLmNsZWFyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5yZXNldFBsYWNlbWVudHMoKSk7XG4gIH1cblxuICBwdWJsaWMgbG9hZChzcGVjOiBTY3JhcEJ1ZGdldFNwZWMpOiB2b2lkIHtcbiAgICB0aGlzLnNwZWMgPSBzcGVjO1xuICAgIHRoaXMucGxhY2VkLmNsZWFyKCk7XG4gICAgdGhpcy5yb3RhdGVkID0gZmFsc2U7XG4gICAgdGhpcy5ob3ZlckNlbGwgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWRJZCA9IHNwZWMudGlsZXNbMF0/LmlkID8/IG51bGw7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkNoYW5nZSgwLCBzcGVjLnRpbGVzLmxlbmd0aCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0UHJvZ3Jlc3MoKTogeyBwYWNrZWQ6IG51bWJlcjsgdG90YWw6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgcGFja2VkOiB0aGlzLnBsYWNlZC5zaXplLFxuICAgICAgdG90YWw6IHRoaXMuc3BlYz8udGlsZXMubGVuZ3RoID8/IDAsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVSb3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5yb3RhdGVkID0gIXRoaXMucm90YXRlZDtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNuYXAoKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0UGxhY2VtZW50cygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3BlYykgcmV0dXJuO1xuICAgIHRoaXMucGxhY2VkLmNsZWFyKCk7XG4gICAgdGhpcy5zZWxlY3RlZElkID0gdGhpcy5zcGVjLnRpbGVzWzBdPy5pZCA/PyBudWxsO1xuICAgIHRoaXMucm90YXRlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25DaGFuZ2UoMCwgdGhpcy5zcGVjLnRpbGVzLmxlbmd0aCk7XG4gIH1cblxuICBwdWJsaWMgYXV0b1BhY2soKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLnNwZWMpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnBsYWNlZC5jbGVhcigpO1xuICAgIC8vIFNpbXBsZSBkZXRlcm1pbmlzdGljIGJhY2t0cmFja2luZyBzb2x2ZXIgZm9yIGV4YWN0IHRpbGluZ1xuICAgIGNvbnN0IHRpbGVzID0gWy4uLnRoaXMuc3BlYy50aWxlc10uc29ydCgoYSwgYikgPT4gYi5hcmVhIC0gYS5hcmVhKTtcbiAgICBjb25zdCBjb2xzID0gdGhpcy5zcGVjLmdyaWRDb2xzO1xuICAgIGNvbnN0IHJvd3MgPSB0aGlzLnNwZWMuZ3JpZFJvd3M7XG4gICAgY29uc3Qgb2NjdXBpZWQgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiByb3dzIH0sICgpID0+IEFycmF5PGJvb2xlYW4+KGNvbHMpLmZpbGwoZmFsc2UpKTtcblxuICAgIGNvbnN0IGNhbkZpdCA9IChjOiBudW1iZXIsIHI6IG51bWJlciwgdzogbnVtYmVyLCBoOiBudW1iZXIpID0+IHtcbiAgICAgIGlmIChjICsgdyA+IGNvbHMgfHwgciArIGggPiByb3dzKSByZXR1cm4gZmFsc2U7XG4gICAgICBmb3IgKGxldCByciA9IHI7IHJyIDwgciArIGg7IHJyKyspIHtcbiAgICAgICAgZm9yIChsZXQgY2MgPSBjOyBjYyA8IGMgKyB3OyBjYysrKSB7XG4gICAgICAgICAgaWYgKG9jY3VwaWVkW3JyXVtjY10pIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfTtcblxuICAgIGNvbnN0IHNldE9jYyA9IChjOiBudW1iZXIsIHI6IG51bWJlciwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHZhbDogYm9vbGVhbikgPT4ge1xuICAgICAgZm9yIChsZXQgcnIgPSByOyByciA8IHIgKyBoOyBycisrKSB7XG4gICAgICAgIGZvciAobGV0IGNjID0gYzsgY2MgPCBjICsgdzsgY2MrKykge1xuICAgICAgICAgIG9jY3VwaWVkW3JyXVtjY10gPSB2YWw7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3Qgc29sdmUgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGlmIChpZHggPj0gdGlsZXMubGVuZ3RoKSByZXR1cm4gdHJ1ZTtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aWxlc1tpZHhdO1xuICAgICAgY29uc3Qgb3JpZW50YXRpb25zID0gdGlsZS53ID09PSB0aWxlLmggPyBbZmFsc2VdIDogW2ZhbHNlLCB0cnVlXTtcbiAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY29sczsgYysrKSB7XG4gICAgICAgICAgaWYgKG9jY3VwaWVkW3JdW2NdKSBjb250aW51ZTtcbiAgICAgICAgICBmb3IgKGNvbnN0IHJvdCBvZiBvcmllbnRhdGlvbnMpIHtcbiAgICAgICAgICAgIGNvbnN0IHcgPSByb3QgPyB0aWxlLmggOiB0aWxlLnc7XG4gICAgICAgICAgICBjb25zdCBoID0gcm90ID8gdGlsZS53IDogdGlsZS5oO1xuICAgICAgICAgICAgaWYgKGNhbkZpdChjLCByLCB3LCBoKSkge1xuICAgICAgICAgICAgICBzZXRPY2MoYywgciwgdywgaCwgdHJ1ZSk7XG4gICAgICAgICAgICAgIHRoaXMucGxhY2VkLnNldCh0aWxlLmlkLCB7IHRpbGUsIGNvbDogYywgcm93OiByLCByb3RhdGVkOiByb3QgfSk7XG4gICAgICAgICAgICAgIGlmIChzb2x2ZShpZHggKyAxKSkgcmV0dXJuIHRydWU7XG4gICAgICAgICAgICAgIHRoaXMucGxhY2VkLmRlbGV0ZSh0aWxlLmlkKTtcbiAgICAgICAgICAgICAgc2V0T2NjKGMsIHIsIHcsIGgsIGZhbHNlKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb2sgPSBzb2x2ZSgwKTtcbiAgICB0aGlzLnNlbGVjdGVkSWQgPSBudWxsO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25DaGFuZ2UodGhpcy5wbGFjZWQuc2l6ZSwgdGhpcy5zcGVjLnRpbGVzLmxlbmd0aCk7XG4gICAgaWYgKG9rKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbXBsZXRlKCk7XG4gICAgfVxuICAgIHJldHVybiBvaztcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RGltcyh0aWxlOiBTY3JhcFRpbGVTcGVjLCByb3RhdGVkOiBib29sZWFuKTogeyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHtcbiAgICByZXR1cm4gcm90YXRlZCA/IHsgdzogdGlsZS5oLCBoOiB0aWxlLncgfSA6IHsgdzogdGlsZS53LCBoOiB0aWxlLmggfTtcbiAgfVxuXG4gIHByaXZhdGUgY2FuUGxhY2UodGlsZTogU2NyYXBUaWxlU3BlYywgY29sOiBudW1iZXIsIHJvdzogbnVtYmVyLCByb3RhdGVkOiBib29sZWFuKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLnNwZWMpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB7IHcsIGggfSA9IHRoaXMuZ2V0RGltcyh0aWxlLCByb3RhdGVkKTtcbiAgICBpZiAoY29sIDwgMCB8fCByb3cgPCAwIHx8IGNvbCArIHcgPiB0aGlzLnNwZWMuZ3JpZENvbHMgfHwgcm93ICsgaCA+IHRoaXMuc3BlYy5ncmlkUm93cykge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGFjZWQudmFsdWVzKCkpIHtcbiAgICAgIGlmIChwLnRpbGUuaWQgPT09IHRpbGUuaWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcGQgPSB0aGlzLmdldERpbXMocC50aWxlLCBwLnJvdGF0ZWQpO1xuICAgICAgY29uc3Qgb3ZlcmxhcFggPSBjb2wgPCBwLmNvbCArIHBkLncgJiYgY29sICsgdyA+IHAuY29sO1xuICAgICAgY29uc3Qgb3ZlcmxhcFkgPSByb3cgPCBwLnJvdyArIHBkLmggJiYgcm93ICsgaCA+IHAucm93O1xuICAgICAgaWYgKG92ZXJsYXBYICYmIG92ZXJsYXBZKSByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cnlQbGFjZUF0KGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zcGVjIHx8ICF0aGlzLnNlbGVjdGVkSWQpIHJldHVybjtcbiAgICBjb25zdCB0aWxlID0gdGhpcy5zcGVjLnRpbGVzLmZpbmQoKHQpID0+IHQuaWQgPT09IHRoaXMuc2VsZWN0ZWRJZCk7XG4gICAgaWYgKCF0aWxlKSByZXR1cm47XG5cbiAgICBpZiAoIXRoaXMuY2FuUGxhY2UodGlsZSwgY29sLCByb3csIHRoaXMucm90YXRlZCkpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uSW52YWxpZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucGxhY2VkLnNldCh0aWxlLmlkLCB7IHRpbGUsIGNvbCwgcm93LCByb3RhdGVkOiB0aGlzLnJvdGF0ZWQgfSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TbmFwKCk7XG5cbiAgICAvLyBBdXRvLXNlbGVjdCBuZXh0IHVucGxhY2VkIHRpbGVcbiAgICBjb25zdCBuZXh0VW5wbGFjZWQgPSB0aGlzLnNwZWMudGlsZXMuZmluZCgodCkgPT4gIXRoaXMucGxhY2VkLmhhcyh0LmlkKSk7XG4gICAgdGhpcy5zZWxlY3RlZElkID0gbmV4dFVucGxhY2VkID8gbmV4dFVucGxhY2VkLmlkIDogbnVsbDtcbiAgICB0aGlzLnJvdGF0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2hhbmdlKHRoaXMucGxhY2VkLnNpemUsIHRoaXMuc3BlYy50aWxlcy5sZW5ndGgpO1xuXG4gICAgaWYgKHRoaXMucGxhY2VkLnNpemUgPT09IHRoaXMuc3BlYy50aWxlcy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29tcGxldGUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3BlYykgcmV0dXJuO1xuICAgIGNvbnN0IHsgZ3JpZENvbHMsIGdyaWRSb3dzLCB0aWxlcyB9ID0gdGhpcy5zcGVjO1xuICAgIGNvbnN0IHRvdGFsQXJlYSA9IGdyaWRDb2xzICogZ3JpZFJvd3M7XG4gICAgbGV0IGNvdmVyZWQgPSAwO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBsYWNlZC52YWx1ZXMoKSkgY292ZXJlZCArPSBwLnRpbGUuYXJlYTtcblxuICAgIHRoaXMuc3RhdHVzRWwudGV4dENvbnRlbnQgPSBgU2NyYXAgU2hlZXQ6ICR7Z3JpZENvbHN9IFx1MDBENyAke2dyaWRSb3dzfSBjbSAoJHt0b3RhbEFyZWF9IGNtXHUwMEIyKSBcdTIwMTQgUGFja2VkOiAke2NvdmVyZWR9LyR7dG90YWxBcmVhfSBjbVx1MDBCMiAoJHt0b3RhbEFyZWEgLSBjb3ZlcmVkfSBjbVx1MDBCMiBsZWZ0KWA7XG5cbiAgICAvLyBCdWlsZCBncmlkIGNlbGxzXG4gICAgdGhpcy5ncmlkRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5ncmlkRWwuc3R5bGUuZ3JpZFRlbXBsYXRlQ29sdW1ucyA9IGByZXBlYXQoJHtncmlkQ29sc30sIG1pbm1heCgyMnB4LCAxZnIpKWA7XG4gICAgdGhpcy5ncmlkRWwuc3R5bGUuZ3JpZFRlbXBsYXRlUm93cyA9IGByZXBlYXQoJHtncmlkUm93c30sIG1pbm1heCgyNnB4LCAxZnIpKWA7XG5cbiAgICAvLyBMb29rdXAgb2NjdXBhbmN5XG4gICAgY29uc3QgY2VsbE93bmVyID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogZ3JpZFJvd3MgfSwgKCkgPT4gQXJyYXk8UGxhY2VkVGlsZSB8IG51bGw+KGdyaWRDb2xzKS5maWxsKG51bGwpKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGFjZWQudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IHsgdywgaCB9ID0gdGhpcy5nZXREaW1zKHAudGlsZSwgcC5yb3RhdGVkKTtcbiAgICAgIGZvciAobGV0IHIgPSBwLnJvdzsgciA8IHAucm93ICsgaDsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSBwLmNvbDsgYyA8IHAuY29sICsgdzsgYysrKSB7XG4gICAgICAgICAgaWYgKHIgPj0gMCAmJiByIDwgZ3JpZFJvd3MgJiYgYyA+PSAwICYmIGMgPCBncmlkQ29scykge1xuICAgICAgICAgICAgY2VsbE93bmVyW3JdW2NdID0gcDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIb3ZlciBwcmV2aWV3IGJvdW5kc1xuICAgIGNvbnN0IHNlbGVjdGVkVGlsZSA9IHRoaXMuc2VsZWN0ZWRJZCA/IHRpbGVzLmZpbmQoKHQpID0+IHQuaWQgPT09IHRoaXMuc2VsZWN0ZWRJZCkgPz8gbnVsbCA6IG51bGw7XG4gICAgY29uc3QgcHJldmlld1ZhbGlkID1cbiAgICAgIHNlbGVjdGVkVGlsZSAmJiB0aGlzLmhvdmVyQ2VsbFxuICAgICAgICA/IHRoaXMuY2FuUGxhY2Uoc2VsZWN0ZWRUaWxlLCB0aGlzLmhvdmVyQ2VsbC5jb2wsIHRoaXMuaG92ZXJDZWxsLnJvdywgdGhpcy5yb3RhdGVkKVxuICAgICAgICA6IGZhbHNlO1xuICAgIGNvbnN0IHByZXZpZXdEaW1zID0gc2VsZWN0ZWRUaWxlID8gdGhpcy5nZXREaW1zKHNlbGVjdGVkVGlsZSwgdGhpcy5yb3RhdGVkKSA6IG51bGw7XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IGdyaWRSb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgZ3JpZENvbHM7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGNlbGwudHlwZSA9ICdidXR0b24nO1xuICAgICAgICBjZWxsLmNsYXNzTmFtZSA9ICdzY3JhcC1jZWxsJztcbiAgICAgICAgY29uc3Qgb3duZXIgPSBjZWxsT3duZXJbcl1bY107XG4gICAgICAgIGlmIChvd25lcikge1xuICAgICAgICAgIGNlbGwuc3R5bGUuYmFja2dyb3VuZCA9IG93bmVyLnRpbGUuY29sb3I7XG4gICAgICAgICAgY2VsbC5jbGFzc0xpc3QuYWRkKCdmaWxsZWQnKTtcbiAgICAgICAgICBpZiAoYyA9PT0gb3duZXIuY29sICYmIHIgPT09IG93bmVyLnJvdykge1xuICAgICAgICAgICAgY2VsbC50ZXh0Q29udGVudCA9IGAke293bmVyLnRpbGUuYXJlYX1gO1xuICAgICAgICAgICAgY2VsbC50aXRsZSA9IGAke293bmVyLnRpbGUubGFiZWx9IChjbGljayB0byByZW1vdmUpYDtcbiAgICAgICAgICB9XG4gICAgICAgICAgY2VsbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMucGxhY2VkLmRlbGV0ZShvd25lci50aWxlLmlkKTtcbiAgICAgICAgICAgIHRoaXMuc2VsZWN0ZWRJZCA9IG93bmVyLnRpbGUuaWQ7XG4gICAgICAgICAgICB0aGlzLnJvdGF0ZWQgPSBvd25lci5yb3RhdGVkO1xuICAgICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TbmFwKCk7XG4gICAgICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25DaGFuZ2UodGhpcy5wbGFjZWQuc2l6ZSwgdGlsZXMubGVuZ3RoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBpZiAoXG4gICAgICAgICAgICBzZWxlY3RlZFRpbGUgJiZcbiAgICAgICAgICAgIHRoaXMuaG92ZXJDZWxsICYmXG4gICAgICAgICAgICBwcmV2aWV3RGltcyAmJlxuICAgICAgICAgICAgYyA+PSB0aGlzLmhvdmVyQ2VsbC5jb2wgJiZcbiAgICAgICAgICAgIGMgPCB0aGlzLmhvdmVyQ2VsbC5jb2wgKyBwcmV2aWV3RGltcy53ICYmXG4gICAgICAgICAgICByID49IHRoaXMuaG92ZXJDZWxsLnJvdyAmJlxuICAgICAgICAgICAgciA8IHRoaXMuaG92ZXJDZWxsLnJvdyArIHByZXZpZXdEaW1zLmhcbiAgICAgICAgICApIHtcbiAgICAgICAgICAgIGNlbGwuY2xhc3NMaXN0LmFkZChwcmV2aWV3VmFsaWQgPyAncHJldmlldy1vaycgOiAncHJldmlldy1iYWQnKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY2VsbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhvdmVyQ2VsbCA9IHsgY29sOiBjLCByb3c6IHIgfTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgY2VsbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMudHJ5UGxhY2VBdChjLCByKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmdyaWRFbC5hcHBlbmRDaGlsZChjZWxsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBCdWlsZCB0aWxlIHRyYXlcbiAgICB0aGlzLnRyYXlFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRpbGUgb2YgdGlsZXMpIHtcbiAgICAgIGNvbnN0IGlzUGxhY2VkID0gdGhpcy5wbGFjZWQuaGFzKHRpbGUuaWQpO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2VsZWN0ZWRJZCA9PT0gdGlsZS5pZDtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgc2NyYXAtdGlsZS1jaGlwJHtpc1NlbGVjdGVkID8gJyBzZWxlY3RlZCcgOiAnJ30ke2lzUGxhY2VkID8gJyBwbGFjZWQnIDogJyd9YDtcbiAgICAgIGNvbnN0IGRpbXMgPSBpc1NlbGVjdGVkID8gdGhpcy5nZXREaW1zKHRpbGUsIHRoaXMucm90YXRlZCkgOiB7IHc6IHRpbGUudywgaDogdGlsZS5oIH07XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwic3dhdGNoXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7dGlsZS5jb2xvcn1cIj48L3NwYW4+PHNwYW4+JHt0aWxlLmxhYmVsfSBcdTIxOTIgPHN0cm9uZz4ke2RpbXMud31cdTAwRDcke2RpbXMuaH08L3N0cm9uZz48L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGlzUGxhY2VkKSB7XG4gICAgICAgICAgdGhpcy5wbGFjZWQuZGVsZXRlKHRpbGUuaWQpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2hhbmdlKHRoaXMucGxhY2VkLnNpemUsIHRpbGVzLmxlbmd0aCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zZWxlY3RlZElkID0gdGlsZS5pZDtcbiAgICAgICAgdGhpcy5yb3RhdGVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU25hcCgpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnRyYXlFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIGNvbnN0IHNlbERpbXMgPSBzZWxlY3RlZFRpbGUgPyB0aGlzLmdldERpbXMoc2VsZWN0ZWRUaWxlLCB0aGlzLnJvdGF0ZWQpIDogbnVsbDtcbiAgICB0aGlzLnJvdGF0ZUJ0bi50ZXh0Q29udGVudCA9IHNlbERpbXMgPyBgUm90YXRlIDkwXHUwMEIwICgke3NlbERpbXMud31cdTAwRDcke3NlbERpbXMuaH0pYCA6ICdSb3RhdGUgOTBcdTAwQjAnO1xuICAgIHRoaXMucm90YXRlQnRuLmRpc2Fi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QUFPLFlBQXVCO0FBQUEsTUFDOUUsaUJBQWlCLE1BQU0sUUFBUSxPQUFPLGVBQWUsSUFBSSxPQUFPLGtCQUFrQixDQUFDO0FBQUEsTUFDbkYsY0FBYyxPQUFPLGdCQUFnQixPQUFPLE9BQU8saUJBQWlCLFdBQVcsT0FBTyxlQUFlLENBQUM7QUFBQSxJQUN4RztBQUFBLEVBQ0YsUUFBUTtBQUNOLGVBQVcsZ0JBQWdCLFlBQVk7QUFBQSxFQUN6QztBQUVBLG1CQUFpQixPQUFPLEVBQUUsQ0FBQyxRQUFRLEdBQUcsU0FBUyxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFHeEUsU0FBTyxVQUFVLE9BQU8sQ0FBQyxDQUFDO0FBQzFCLG1CQUFpQjtBQUNqQixvQkFBa0I7QUFHbEIsUUFBTSxRQUFRLElBQUk7QUFBQSxJQUNoQixNQUFNLEtBQUs7QUFBQSxNQUNULEtBQUs7QUFBQSxNQUNMLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFNBQVM7QUFBQSxNQUNULE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxNQUNULE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxJQUNULENBQUM7QUFBQSxJQUNELE9BQU8sb0JBQW9CO0FBQUEsSUFDM0IsU0FBUyxRQUFRLFNBQVMsTUFBTSxRQUFRLFFBQVEsUUFBUTtBQUFBLEVBQzFELENBQUM7QUFFRCxXQUFTLFdBQVc7QUFDcEIsV0FBUyxRQUFRLE9BQU87QUFDeEIsV0FBUyxjQUFjO0FBRXZCLHdCQUFzQixPQUFPO0FBQy9CO0FBRUEsS0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJUSFJFRSIsICJ0aW1lciIsICJ0aW1lciIsICJUSFJFRSIsICJUSFJFRSIsICJjYW52YXMiXQp9Cg==
