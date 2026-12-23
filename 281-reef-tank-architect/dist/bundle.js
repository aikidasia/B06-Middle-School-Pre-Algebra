// src/main.ts
import * as THREE2 from "three";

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

// src/levels.ts
var EXHIBIT_LEVELS = [
  {
    id: 1,
    name: "Coral Cove Corner",
    clientName: "Dr. Marina Vance",
    brief: "Weld two rectangular reef tanks into an L-shape around the central concrete pillar.",
    gridWidth: 10,
    gridDepth: 8,
    pillars: [{ gx: 5, gz: 4, width: 2, depth: 2, height: 3.4 }],
    modules: [
      {
        id: "L1_A",
        label: "Main Reef Bay",
        kind: "rect",
        width: 4,
        depth: 2,
        height: 2,
        accentColor: "#38bdf8"
      },
      {
        id: "L1_B",
        label: "Side Lagoon",
        kind: "rect",
        width: 2,
        depth: 3,
        height: 2,
        accentColor: "#22d3ee"
      }
    ],
    // L1_A at (3,2) -> x:[3..7], z:[2..4]
    // L1_B at (3,4) -> x:[3..5], z:[4..7]
    // Shared seam: x:[3..5] at z=4, len=2, h=2 => 4 m² (2 sides = 8 m² saved)
    // Pillar at (5,4) -> x:[5..7], z:[4..6] tucks right into the L-corner!
    suggestedPlacements: [
      { moduleId: "L1_A", gx: 3, gz: 2, rot: 0 },
      { moduleId: "L1_B", gx: 3, gz: 4, rot: 0 }
    ],
    patienceSeconds: 240
  },
  {
    id: 2,
    name: "Reef Wedge Gallery",
    clientName: "Curator Leo Chen",
    brief: "Combine a rectangular viewing hall with a 3-4-5 right-triangular prism nose around the pillar.",
    gridWidth: 10,
    gridDepth: 8,
    pillars: [{ gx: 6, gz: 4, width: 2, depth: 2, height: 3.4 }],
    modules: [
      {
        id: "L2_A",
        label: "Viewing Hall",
        kind: "rect",
        width: 4,
        depth: 3,
        height: 2,
        accentColor: "#38bdf8"
      },
      {
        id: "L2_B",
        label: "Triangular Bow",
        kind: "tri",
        width: 3,
        depth: 4,
        height: 2,
        accentColor: "#34d399"
      }
    ],
    // L2_A at (2,3) -> x:[2..6], z:[3..6]
    // L2_B at (6,3) rot=270? Let's check:
    // For tri (w=3, d=4) local: (0,0), (3,0), (0,4).
    // With rot=0 at (2,0)? No, let's place L2_B at (6, 4) rot=180 -> (6,4), (3,4), (6,0)? That overlaps!
    // Let's check exact coordinates:
    // L2_A at (2, 4) rot=0 -> x:[2..6], z:[4..7] (width 4 along X, depth 3 along Z).
    // L2_B at (2, 4) rot=90 -> transformPoint: (gx + lz, gz - lx):
    //   (0,0)->(2,4), (3,0)->(2,1), (0,4)->(6,4).
    //   Legs: x:[2..6] at z=4 (len 4, flush with L2_A's top edge!) and z:[1..4] at x=2 (len 3)!
    //   Hypotenuse: (2,1) to (6,4), len 5! Completely avoids pillar at (6,4)-(8,6)!
    suggestedPlacements: [
      { moduleId: "L2_A", gx: 2, gz: 4, rot: 0 },
      { moduleId: "L2_B", gx: 2, gz: 4, rot: 90 }
    ],
    patienceSeconds: 260
  },
  {
    id: 3,
    name: "Twin-Pillar Atoll",
    clientName: "Director Sofia Patel",
    brief: "Weave three prism sections between two structural columns. Watch both hidden internal seams!",
    gridWidth: 12,
    gridDepth: 10,
    pillars: [
      { gx: 2, gz: 2, width: 2, depth: 2, height: 3.8 },
      { gx: 8, gz: 6, width: 2, depth: 2, height: 3.8 }
    ],
    modules: [
      {
        id: "L3_A",
        label: "North Channel",
        kind: "rect",
        width: 4,
        depth: 2,
        height: 3,
        accentColor: "#38bdf8"
      },
      {
        id: "L3_B",
        label: "Central Atoll",
        kind: "rect",
        width: 4,
        depth: 3,
        height: 3,
        accentColor: "#22d3ee"
      },
      {
        id: "L3_C",
        label: "East Reef Fin",
        kind: "tri",
        width: 3,
        depth: 4,
        height: 3,
        accentColor: "#34d399"
      }
    ],
    // L3_A at (4, 2) rot=0 -> x:[4..8], z:[2..4] (clear of pillar at (2,2)-(4,4))
    // L3_B at (4, 4) rot=0 -> x:[4..8], z:[4..7] (welds to L3_A along x:[4..8], z=4 -> 4x3 = 12 m²)
    // L3_C at (8, 2) rot=0 -> (8,2), (11,2), (8,6) -> welds to L3_A (z:[2..4]) AND L3_B (z:[4..6]) along x=8!
    //   Clear of pillar at (8,6)-(10,8)! Total welded seams along x=8: 2x3 + 2x3 = 12 m²!
    suggestedPlacements: [
      { moduleId: "L3_A", gx: 4, gz: 2, rot: 0 },
      { moduleId: "L3_B", gx: 4, gz: 4, rot: 0 },
      { moduleId: "L3_C", gx: 8, gz: 2, rot: 0 }
    ],
    patienceSeconds: 300
  },
  {
    id: 4,
    name: "Stepped Kelp Terrace",
    clientName: "Marine Biologist Kai Lin",
    brief: "Notice the different tank heights! A shorter welded section leaves an exposed upper glass strip.",
    gridWidth: 12,
    gridDepth: 10,
    pillars: [
      { gx: 2, gz: 5, width: 2, depth: 2, height: 3.8 },
      { gx: 8, gz: 2, width: 2, depth: 2, height: 3.8 }
    ],
    modules: [
      {
        id: "L4_A",
        label: "Deep Kelp Tower",
        kind: "rect",
        width: 4,
        depth: 3,
        height: 3,
        accentColor: "#0ea5e9"
      },
      {
        id: "L4_B",
        label: "Shallow Coral Shelf",
        kind: "rect",
        width: 4,
        depth: 2,
        height: 2,
        accentColor: "#22d3ee"
      },
      {
        id: "L4_C",
        label: "Sunlit Wedge",
        kind: "tri",
        width: 3,
        depth: 4,
        height: 2,
        accentColor: "#34d399"
      }
    ],
    // L4_A at (4, 2) rot=0 -> x:[4..8], z:[2..5], h=3 (clear of pillar (8,2)-(10,4) and (2,5)-(4,7))
    // L4_B at (4, 5) rot=0 -> x:[4..8], z:[5..7], h=2 (welds to L4_A along x:[4..8], z=5, minH=2 => 8 m²)
    // L4_C at (8, 7) rot=270 -> transformPoint (gx - lz, gz + lx):
    //   wait rot=270: (0,0)->(8,7), (3,0)->(8,10), (0,4)->(4,7).
    //   No, let's put L4_C at (8, 4) rot=0 -> (8,4),(11,4),(8,8)?
    //   Check: x:[8..11], z:[4..8]. Pillar is at (8,2)-(10,4) -> touches z=4, no overlap!
    //   And along x=8, z:[4..5] touches L4_A (1m * min(3,2) = 2m²), z:[5..7] touches L4_B (2m * 2 = 4m²).
    //   Let's make it even cleaner: L4_C at (4, 7) rot=270? No, rot=0 at (8, 4) touches x=8 cleanly!
    //   Even cleaner: L4_C at (8, 5) rot=90? Wait: rot=90 at (4, 2) -> (4,2), (4,-1) out.
    //   What about L4_C at (8, 4) rot=0: vertices (8,4), (11,4), (8,8). All inside 12x10!
    //   Edges: (8,4)-(8,8) length 4 along x=8 -> overlaps L4_A on z:[4..5] (1m) and L4_B on z:[5..7] (2m).
    //   Let's verify: 1m * 2m = 2 m² and 2m * 2m = 4 m² — both exact integers!
    suggestedPlacements: [
      { moduleId: "L4_A", gx: 4, gz: 2, rot: 0 },
      { moduleId: "L4_B", gx: 4, gz: 5, rot: 0 },
      { moduleId: "L4_C", gx: 8, gz: 4, rot: 0 }
    ],
    patienceSeconds: 320
  },
  {
    id: 5,
    name: "Grand Oceanarium",
    clientName: "Chief Architect Elena Brooks",
    brief: "Our flagship 4-section composite exhibit weaving around three structural pillars. Use X-Ray to audit every welded wall!",
    gridWidth: 14,
    gridDepth: 10,
    pillars: [
      { gx: 2, gz: 2, width: 2, depth: 2, height: 4 },
      { gx: 10, gz: 2, width: 2, depth: 2, height: 4 },
      { gx: 6, gz: 7, width: 2, depth: 2, height: 4 }
    ],
    modules: [
      {
        id: "L5_A",
        label: "West Sanctuary",
        kind: "rect",
        width: 3,
        depth: 3,
        height: 3,
        accentColor: "#0ea5e9"
      },
      {
        id: "L5_B",
        label: "East Sanctuary",
        kind: "rect",
        width: 3,
        depth: 3,
        height: 2,
        accentColor: "#22d3ee"
      },
      {
        id: "L5_C",
        label: "West Reef Wing",
        kind: "tri",
        width: 3,
        depth: 4,
        height: 3,
        accentColor: "#34d399"
      },
      {
        id: "L5_D",
        label: "East Reef Wing",
        kind: "tri",
        width: 3,
        depth: 4,
        height: 2,
        accentColor: "#2dd4bf"
      }
    ],
    // L5_A at (4, 3) -> x:[4..7], z:[3..6], h=3
    // L5_B at (7, 3) -> x:[7..10], z:[3..6], h=2 (welds to L5_A along x=7, z:[3..6], h=2 => 6 m²)
    // L5_C at (4, 8) rot=180 -> transform (gx - lx, gz - lz): (4,8), (1,8), (4,4)
    //   Edges: (4,4)-(4,8) along x=4 overlaps L5_A on z:[4..6] (len 2, h=3 => 6 m²). Clear of pillar (2,2)-(4,4) & (6,7)-(8,9)!
    // L5_D at (10, 4) rot=0 -> (10,4), (13,4), (10,8)
    //   Edges: (10,4)-(10,8) along x=10 overlaps L5_B on z:[4..6] (len 2, h=2 => 4 m²). Clear of pillar (10,2)-(12,4) & (6,7)-(8,9)!
    suggestedPlacements: [
      { moduleId: "L5_A", gx: 4, gz: 3, rot: 0 },
      { moduleId: "L5_B", gx: 7, gz: 3, rot: 0 },
      { moduleId: "L5_C", gx: 4, gz: 8, rot: 180 },
      { moduleId: "L5_D", gx: 10, gz: 4, rot: 0 }
    ],
    patienceSeconds: 360
  }
];

// src/math/geometry.ts
var EPS = 1e-4;
function transformPoint(lx, lz, gx, gz, rot) {
  switch (rot) {
    case 0:
      return { x: gx + lx, z: gz + lz };
    case 90:
      return { x: gx + lz, z: gz - lx };
    case 180:
      return { x: gx - lx, z: gz - lz };
    case 270:
      return { x: gx - lz, z: gz + lx };
  }
}
function getPrismPolygon(kind, width, depth, gx, gz, rot) {
  const local = kind === "rect" ? [
    { x: 0, z: 0 },
    { x: width, z: 0 },
    { x: width, z: depth },
    { x: 0, z: depth }
  ] : [
    { x: 0, z: 0 },
    { x: width, z: 0 },
    { x: 0, z: depth }
  ];
  const world = local.map((p) => transformPoint(p.x, p.z, gx, gz, rot));
  if (signedArea(world) < 0) {
    world.reverse();
  }
  return world;
}
function getPillarPolygon(pillar) {
  return [
    { x: pillar.gx, z: pillar.gz },
    { x: pillar.gx + pillar.width, z: pillar.gz },
    { x: pillar.gx + pillar.width, z: pillar.gz + pillar.depth },
    { x: pillar.gx, z: pillar.gz + pillar.depth }
  ];
}
function signedArea(poly) {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return sum * 0.5;
}
function getPolygonCentroid(poly) {
  let x = 0;
  let z = 0;
  for (const p of poly) {
    x += p.x;
    z += p.z;
  }
  return { x: x / poly.length, z: z / poly.length };
}
function getPrismHypotenuse(spec) {
  if (spec.kind === "rect") return 0;
  return Math.hypot(spec.width, spec.depth);
}
function getPrismBaseArea(spec) {
  if (spec.kind === "rect") {
    return spec.width * spec.depth;
  }
  return 0.5 * spec.width * spec.depth;
}
function getPrismPerimeter(spec) {
  if (spec.kind === "rect") {
    return 2 * (spec.width + spec.depth);
  }
  return spec.width + spec.depth + Math.hypot(spec.width, spec.depth);
}
function getPrismBreakdown(spec) {
  const baseArea = Math.round(getPrismBaseArea(spec) * 100) / 100;
  const perimeter = Math.round(getPrismPerimeter(spec) * 100) / 100;
  const hypotenuse = Math.round(getPrismHypotenuse(spec) * 100) / 100;
  const volume = Math.round(baseArea * spec.height * 100) / 100;
  const rawSurfaceArea = Math.round((2 * baseArea + perimeter * spec.height) * 100) / 100;
  return {
    id: spec.id,
    label: spec.label,
    kind: spec.kind,
    width: spec.width,
    depth: spec.depth,
    height: spec.height,
    hypotenuse,
    baseArea,
    perimeter,
    volume,
    rawSurfaceArea
  };
}
function polygonsOverlap(a, b) {
  const polys = [a, b];
  for (let pIdx = 0; pIdx < 2; pIdx++) {
    const poly = polys[pIdx];
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const nx = -(p2.z - p1.z);
      const nz = p2.x - p1.x;
      const len = Math.hypot(nx, nz);
      if (len < EPS) continue;
      const ax = nx / len;
      const az = nz / len;
      let minA = Infinity;
      let maxA = -Infinity;
      for (const v of a) {
        const proj = v.x * ax + v.z * az;
        if (proj < minA) minA = proj;
        if (proj > maxA) maxA = proj;
      }
      let minB = Infinity;
      let maxB = -Infinity;
      for (const v of b) {
        const proj = v.x * ax + v.z * az;
        if (proj < minB) minB = proj;
        if (proj > maxB) maxB = proj;
      }
      if (maxA <= minB + EPS || maxB <= minA + EPS) {
        return false;
      }
    }
  }
  return true;
}
function isPolygonInBounds(poly, gridWidth, gridDepth) {
  for (const v of poly) {
    if (v.x < -EPS || v.x > gridWidth + EPS || v.z < -EPS || v.z > gridDepth + EPS) {
      return false;
    }
  }
  return true;
}
function isPlacementValid(candidate, level, existingPrisms, ignoreModuleId) {
  const poly = getPrismPolygon(
    candidate.spec.kind,
    candidate.spec.width,
    candidate.spec.depth,
    candidate.gx,
    candidate.gz,
    candidate.rot
  );
  if (!isPolygonInBounds(poly, level.gridWidth, level.gridDepth)) {
    return { valid: false, reason: "Outside exhibit floor" };
  }
  for (const pillar of level.pillars) {
    const pillarPoly = getPillarPolygon(pillar);
    if (polygonsOverlap(poly, pillarPoly)) {
      return { valid: false, reason: "Blocked by structural pillar" };
    }
  }
  for (const other of existingPrisms) {
    if (ignoreModuleId && other.spec.id === ignoreModuleId) continue;
    const otherPoly = getPrismPolygon(
      other.spec.kind,
      other.spec.width,
      other.spec.depth,
      other.gx,
      other.gz,
      other.rot
    );
    if (polygonsOverlap(poly, otherPoly)) {
      return { valid: false, reason: "Overlaps another tank section" };
    }
  }
  return { valid: true, reason: "Ready to weld" };
}
function segmentOverlap(a0, a1, b0, b1) {
  const dax = a1.x - a0.x;
  const daz = a1.z - a0.z;
  const lenA = Math.hypot(dax, daz);
  if (lenA < EPS) return null;
  const dbx = b1.x - b0.x;
  const dbz = b1.z - b0.z;
  const lenB = Math.hypot(dbx, dbz);
  if (lenB < EPS) return null;
  const ux = dax / lenA;
  const uz = daz / lenA;
  const crossDir = Math.abs(ux * (dbz / lenB) - uz * (dbx / lenB));
  if (crossDir > 1e-3) return null;
  const distB0 = Math.abs((b0.x - a0.x) * -uz + (b0.z - a0.z) * ux);
  if (distB0 > 1e-3) return null;
  const tb0 = (b0.x - a0.x) * ux + (b0.z - a0.z) * uz;
  const tb1 = (b1.x - a0.x) * ux + (b1.z - a0.z) * uz;
  const bMin = Math.min(tb0, tb1);
  const bMax = Math.max(tb0, tb1);
  const overlapStart = Math.max(0, bMin);
  const overlapEnd = Math.min(lenA, bMax);
  const overlapLen = overlapEnd - overlapStart;
  if (overlapLen <= EPS) return null;
  return {
    p0: { x: a0.x + ux * overlapStart, z: a0.z + uz * overlapStart },
    p1: { x: a0.x + ux * overlapEnd, z: a0.z + uz * overlapEnd },
    length: Math.round(overlapLen * 1e3) / 1e3
  };
}
function computeCompositeMetrics(placedPrisms) {
  const breakdowns = placedPrisms.map((p) => getPrismBreakdown(p.spec));
  const polys = placedPrisms.map(
    (p) => getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot)
  );
  let totalVolume = 0;
  let rawSurfaceArea = 0;
  for (const b of breakdowns) {
    totalVolume += b.volume;
    rawSurfaceArea += b.rawSurfaceArea;
  }
  const seams = [];
  const adj = /* @__PURE__ */ new Map();
  for (const p of placedPrisms) {
    adj.set(p.spec.id, /* @__PURE__ */ new Set());
  }
  for (let i = 0; i < placedPrisms.length; i++) {
    for (let j = i + 1; j < placedPrisms.length; j++) {
      const pA = placedPrisms[i];
      const pB = placedPrisms[j];
      const polyA = polys[i];
      const polyB = polys[j];
      for (let ea = 0; ea < polyA.length; ea++) {
        const a0 = polyA[ea];
        const a1 = polyA[(ea + 1) % polyA.length];
        for (let eb = 0; eb < polyB.length; eb++) {
          const b0 = polyB[eb];
          const b1 = polyB[(eb + 1) % polyB.length];
          const ov = segmentOverlap(a0, a1, b0, b1);
          if (ov) {
            const seamHeight = Math.min(pA.spec.height, pB.spec.height);
            const area = Math.round(ov.length * seamHeight * 100) / 100;
            if (area > EPS) {
              seams.push({
                id: `${pA.spec.id}__${pB.spec.id}__${seams.length}`,
                prismAId: pA.spec.id,
                prismBId: pB.spec.id,
                p0: ov.p0,
                p1: ov.p1,
                length: ov.length,
                height: seamHeight,
                area
              });
              adj.get(pA.spec.id)?.add(pB.spec.id);
              adj.get(pB.spec.id)?.add(pA.spec.id);
            }
          }
        }
      }
    }
  }
  let totalSeamArea = 0;
  for (const s of seams) {
    totalSeamArea += s.area;
  }
  totalSeamArea = Math.round(totalSeamArea * 100) / 100;
  totalVolume = Math.round(totalVolume * 100) / 100;
  rawSurfaceArea = Math.round(rawSurfaceArea * 100) / 100;
  const exteriorSurfaceArea = Math.round((rawSurfaceArea - 2 * totalSeamArea) * 100) / 100;
  let isConnected = placedPrisms.length > 0;
  if (placedPrisms.length > 1) {
    const visited = /* @__PURE__ */ new Set();
    const queue = [placedPrisms[0].spec.id];
    visited.add(placedPrisms[0].spec.id);
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const next of adj.get(curr) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    isConnected = visited.size === placedPrisms.length;
  }
  return {
    totalVolume,
    rawSurfaceArea,
    totalSeamArea,
    exteriorSurfaceArea,
    seams,
    isConnected,
    breakdowns
  };
}
function pointInPolygon(x, z, poly, margin = 0.28) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const len = Math.hypot(ex, ez);
    if (len < EPS) continue;
    const cross = ex * (z - a.z) - ez * (x - a.x);
    if (cross / len < margin) {
      return false;
    }
  }
  return true;
}

// src/scene/AquariumScene.ts
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
var AquariumScene = class {
  renderer;
  scene;
  camera;
  controls;
  canvas;
  callbacks;
  // Groups
  levelGroup = new THREE.Group();
  placedGroup = new THREE.Group();
  seamGroup = new THREE.Group();
  ghostGroup = new THREE.Group();
  reefGroup = new THREE.Group();
  // Textures & Models
  floorTex = null;
  pillarTex = null;
  fishTemplates = [];
  coralTemplates = [];
  // Shared materials
  glassNormalMat;
  glassSelectedMat;
  glassXrayMat;
  frameNormalMat;
  frameXrayMat;
  seamNormalMat;
  seamXrayMat;
  ghostValidMat;
  ghostInvalidMat;
  ghostEdgeValidMat;
  ghostEdgeInvalidMat;
  // State
  currentLevel = null;
  placedPrisms = [];
  currentSeams = [];
  prismVisuals = /* @__PURE__ */ new Map();
  pillarMeshes = [];
  selectedPlacedId = null;
  hoveredPlacedId = null;
  xrayMode = false;
  // Placement ghost state
  activeModule = null;
  activeRot = 0;
  ghostPos = null;
  ghostMesh = null;
  ghostEdges = null;
  // Water & Fish celebration
  waterFillTarget = 0;
  waterFillCurrent = 0;
  fishes = [];
  bubblePoints = null;
  bubbleData = new Float32Array(0);
  elapsed = 0;
  // Raycasting
  raycaster = new THREE.Raycaster();
  pointerNdc = new THREE.Vector2();
  floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  pointerDownPos = { x: 0, y: 0 };
  isPointerDown = false;
  gridOffset = { x: 0, z: 0 };
  // Bound listeners
  onResizeBound;
  onPointerMoveBound;
  onPointerDownBound;
  onPointerUpBound;
  onContextLostBound;
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog("#0c2135", 26, 64);
    this.camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.2, 120);
    this.camera.position.set(14.5, 13.5, 14.5);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minDistance = 8.5;
    this.controls.maxDistance = 30;
    this.controls.panSpeed = 0.7;
    this.controls.rotateSpeed = 0.75;
    this.controls.target.set(0, 1, 0);
    this.glassNormalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#7dd3fc"),
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      metalness: 0.05,
      reflectivity: 0.9,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.glassSelectedMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#38bdf8"),
      emissive: new THREE.Color("#0284c7"),
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.glassXrayMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#0ea5e9"),
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.frameNormalMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#e0f2fe"),
      transparent: true,
      opacity: 0.88
    });
    this.frameXrayMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#38bdf8"),
      transparent: true,
      opacity: 0.95
    });
    this.seamNormalMat = this.createSeamShaderMaterial(false);
    this.seamXrayMat = this.createSeamShaderMaterial(true);
    this.ghostValidMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#34d399"),
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.ghostInvalidMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#f43f5e"),
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.ghostEdgeValidMat = new THREE.LineBasicMaterial({ color: "#6ee7b7" });
    this.ghostEdgeInvalidMat = new THREE.LineBasicMaterial({ color: "#fda4af" });
    this.setupEnvironmentAndLights();
    this.scene.add(this.levelGroup);
    this.scene.add(this.placedGroup);
    this.scene.add(this.seamGroup);
    this.scene.add(this.ghostGroup);
    this.scene.add(this.reefGroup);
    this.onResizeBound = () => this.handleResize();
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onContextLostBound = (e) => {
      e.preventDefault();
    };
    window.addEventListener("resize", this.onResizeBound);
    canvas.addEventListener("pointermove", this.onPointerMoveBound);
    canvas.addEventListener("pointerdown", this.onPointerDownBound);
    canvas.addEventListener("pointerup", this.onPointerUpBound);
    canvas.addEventListener("webglcontextlost", this.onContextLostBound);
    this.handleResize();
  }
  setupEnvironmentAndLights() {
    const skyGeo = new THREE.SphereGeometry(58, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color("#091c30") },
        uHorizon: { value: new THREE.Color("#133955") },
        uGround: { value: new THREE.Color("#081523") }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(mat3(modelMatrix) * position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(max(h, 1e-4), 0.55))
            : mix(uHorizon, uGround, pow(max(-h, 1e-4), 0.45));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.frustumCulled = false;
    this.scene.add(sky);
    const hemi = new THREE.HemisphereLight("#cfefff", "#1d354c", 1.35);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fff7eb", 2.4);
    sun.position.set(11, 18, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 44;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -5e-4;
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight("#38bdf8", 0.85);
    rim.position.set(-12, 8, -10);
    this.scene.add(rim);
  }
  createSeamShaderMaterial(isXray) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(isXray ? "#ff4d2e" : "#f8fafc") },
        uColorB: { value: new THREE.Color(isXray ? "#f59e0b" : "#7dd3fc") },
        uOpacity: { value: isXray ? 0.82 : 0.24 },
        uIsXray: { value: isXray ? 1 : 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        uniform float uIsXray;
        varying vec2 vUv;
        void main() {
          float stripe = sin((vUv.x * 16.0 + vUv.y * 16.0) - uTime * 3.2) * 0.5 + 0.5;
          float border = step(0.93, max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0));
          float pulse = 0.82 + 0.18 * sin(uTime * 4.0);
          vec3 col = mix(uColorA, uColorB, stripe * 0.55 + border * 0.45);
          float alpha = uIsXray > 0.5
            ? (0.36 + stripe * 0.34 + border * 0.3) * uOpacity * pulse
            : (0.14 + border * 0.55) * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `
    });
  }
  createWaterMaterials() {
    const body = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.44 },
        uShallow: { value: new THREE.Color("#22d3ee") },
        uDeep: { value: new THREE.Color("#0284c7") }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          float c1 = sin(vWorldPos.x * 3.8 + uTime * 2.1 + sin(vWorldPos.z * 3.1)) * 0.5 + 0.5;
          float c2 = cos(vWorldPos.z * 4.4 - uTime * 1.7 + vWorldPos.y * 2.5) * 0.5 + 0.5;
          float caustic = pow(c1 * c2, 2.2) * 0.45;
          vec3 col = mix(uDeep, uShallow, clamp(vWorldPos.y * 0.35 + caustic, 0.0, 1.0));
          col += vec3(0.55, 0.92, 1.0) * caustic;
          gl_FragColor = vec4(col, uOpacity);
        }
      `
    });
    const top = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.62 }
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wp.y += sin(wp.x * 2.4 + uTime * 2.8) * 0.025 + cos(wp.z * 2.9 - uTime * 2.3) * 0.025;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec3 vWorldPos;
        void main() {
          float r1 = sin(vWorldPos.x * 4.2 + uTime * 2.4) * cos(vWorldPos.z * 4.2 - uTime * 2.0);
          float shimmer = smoothstep(0.35, 0.95, r1 * 0.5 + 0.5);
          vec3 base = vec3(0.14, 0.78, 0.95);
          vec3 foam = vec3(0.84, 0.98, 1.0);
          gl_FragColor = vec4(mix(base, foam, shimmer * 0.45), uOpacity);
        }
      `
    });
    return { body, top };
  }
  async loadAssets() {
    const texLoader = new THREE.TextureLoader();
    const gltfLoader = new GLTFLoader();
    const loadTex = (url) => new Promise((resolve) => {
      texLoader.load(
        url,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          resolve(t);
        },
        void 0,
        () => resolve(null)
      );
    });
    const loadGlb = (url) => new Promise((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        void 0,
        () => resolve(null)
      );
    });
    const [floorTex, pillarTex, fishScene, coralScene] = await Promise.all([
      loadTex("assets/textures/gallery_floor.jpg"),
      loadTex("assets/textures/pillar_stone.jpg"),
      loadGlb("assets/models/reef_fish.glb"),
      loadGlb("assets/models/coral_props.glb")
    ]);
    this.floorTex = floorTex;
    this.pillarTex = pillarTex;
    if (fishScene) {
      fishScene.children.forEach((child) => {
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
          }
        });
        this.fishTemplates.push(child.clone(true));
      });
    }
    if (coralScene) {
      coralScene.children.forEach((child) => {
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        this.coralTemplates.push(child.clone(true));
      });
    }
  }
  gridToWorld(gx, gz) {
    return {
      x: gx - this.gridOffset.x,
      z: gz - this.gridOffset.z
    };
  }
  worldToGrid(wx, wz) {
    return {
      gx: Math.round(wx + this.gridOffset.x),
      gz: Math.round(wz + this.gridOffset.z)
    };
  }
  loadLevel(level) {
    this.currentLevel = level;
    this.gridOffset = { x: level.gridWidth / 2, z: level.gridDepth / 2 };
    this.pillarMeshes = [];
    this.clearGroup(this.levelGroup);
    this.clearPlacedPrisms();
    this.clearReefAndWater();
    this.setActiveModule(null, 0);
    const pad = 2.6;
    const slabW = level.gridWidth + pad * 2;
    const slabD = level.gridDepth + pad * 2;
    const floorGeo = new THREE.BoxGeometry(slabW, 0.4, slabD);
    let floorMat;
    if (this.floorTex) {
      const tex = this.floorTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(slabW / 3.5, slabD / 3.5);
      floorMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: "#b8d4e8",
        roughness: 0.65,
        metalness: 0.08
      });
    } else {
      floorMat = new THREE.MeshStandardMaterial({
        color: "#9fb8cc",
        roughness: 0.7,
        metalness: 0.05
      });
    }
    const floorSlab = new THREE.Mesh(floorGeo, floorMat);
    floorSlab.position.set(0, -0.2, 0);
    floorSlab.receiveShadow = true;
    this.levelGroup.add(floorSlab);
    const rimGeo = new THREE.BoxGeometry(slabW + 0.35, 0.28, slabD + 0.35);
    const rimMat = new THREE.MeshStandardMaterial({
      color: "#1e3a52",
      roughness: 0.45,
      metalness: 0.35
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.set(0, -0.27, 0);
    this.levelGroup.add(rimMesh);
    const bpGeo = new THREE.PlaneGeometry(level.gridWidth, level.gridDepth);
    bpGeo.rotateX(-Math.PI / 2);
    const bpMat = new THREE.MeshStandardMaterial({
      color: "#12314a",
      roughness: 0.85,
      metalness: 0.05
    });
    const bpMesh = new THREE.Mesh(bpGeo, bpMat);
    bpMesh.position.set(0, 8e-3, 0);
    bpMesh.receiveShadow = true;
    this.levelGroup.add(bpMesh);
    const gridVerts = [];
    for (let x = 0; x <= level.gridWidth; x++) {
      const wx = x - this.gridOffset.x;
      gridVerts.push(wx, 0.015, -this.gridOffset.z, wx, 0.015, this.gridOffset.z);
    }
    for (let z = 0; z <= level.gridDepth; z++) {
      const wz = z - this.gridOffset.z;
      gridVerts.push(-this.gridOffset.x, 0.015, wz, this.gridOffset.x, 0.015, wz);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridVerts, 3));
    const gridLines = new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.28 })
    );
    this.levelGroup.add(gridLines);
    for (const sug of level.suggestedPlacements) {
      const spec = level.modules.find((m) => m.id === sug.moduleId);
      if (!spec) continue;
      const poly = getPrismPolygon(spec.kind, spec.width, spec.depth, sug.gx, sug.gz, sug.rot);
      const pts = [];
      for (let i = 0; i < poly.length; i++) {
        const a = this.gridToWorld(poly[i].x, poly[i].z);
        const b = this.gridToWorld(poly[(i + 1) % poly.length].x, poly[(i + 1) % poly.length].z);
        pts.push(new THREE.Vector3(a.x, 0.025, a.z), new THREE.Vector3(b.x, 0.025, b.z));
      }
      const guideGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const guideLines = new THREE.LineSegments(
        guideGeo,
        new THREE.LineBasicMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.55 })
      );
      this.levelGroup.add(guideLines);
    }
    for (const pillar of level.pillars) {
      const pGroup = new THREE.Group();
      const cx = pillar.gx + pillar.width / 2 - this.gridOffset.x;
      const cz = pillar.gz + pillar.depth / 2 - this.gridOffset.z;
      let pillarMat;
      if (this.pillarTex) {
        const pTex = this.pillarTex.clone();
        pTex.needsUpdate = true;
        pTex.repeat.set(1.2, pillar.height / 2);
        pillarMat = new THREE.MeshStandardMaterial({
          map: pTex,
          color: "#dce4ec",
          roughness: 0.68,
          metalness: 0.06,
          transparent: true,
          opacity: 1
        });
      } else {
        pillarMat = new THREE.MeshStandardMaterial({
          color: "#cbd5e1",
          roughness: 0.72,
          metalness: 0.05,
          transparent: true,
          opacity: 1
        });
      }
      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width - 0.08, pillar.height, pillar.depth - 0.08),
        pillarMat
      );
      shaft.position.set(cx, pillar.height / 2, cz);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pGroup.add(shaft);
      this.pillarMeshes.push(shaft);
      const steelMat = new THREE.MeshStandardMaterial({
        color: "#334155",
        roughness: 0.35,
        metalness: 0.65,
        transparent: true,
        opacity: 1
      });
      const baseCollar = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width + 0.04, 0.24, pillar.depth + 0.04),
        steelMat
      );
      baseCollar.position.set(cx, 0.12, cz);
      baseCollar.castShadow = true;
      baseCollar.receiveShadow = true;
      pGroup.add(baseCollar);
      this.pillarMeshes.push(baseCollar);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width + 0.1, 0.22, pillar.depth + 0.1),
        steelMat
      );
      cap.position.set(cx, pillar.height + 0.06, cz);
      cap.castShadow = true;
      pGroup.add(cap);
      this.pillarMeshes.push(cap);
      const brassMat = new THREE.MeshStandardMaterial({
        color: "#d97706",
        roughness: 0.3,
        metalness: 0.8,
        transparent: true,
        opacity: 1
      });
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width + 0.06, 0.06, pillar.depth + 0.06),
        brassMat
      );
      band.position.set(cx, 0.27, cz);
      pGroup.add(band);
      this.pillarMeshes.push(band);
      this.levelGroup.add(pGroup);
    }
    this.resetCamera();
  }
  resetCamera() {
    const span = this.currentLevel ? Math.max(this.currentLevel.gridWidth, this.currentLevel.gridDepth) : 10;
    const dist = span * 1.38;
    this.camera.position.set(-dist * 0.78, dist * 0.84, dist * 0.92);
    this.controls.target.set(0.9, 1, 0.2);
    this.controls.update();
  }
  rotateCameraBy(deltaAngleRad) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaAngleRad);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }
  setXrayMode(enabled) {
    this.xrayMode = enabled;
    for (const vis of this.prismVisuals.values()) {
      const isSel = vis.id === this.selectedPlacedId || vis.id === this.hoveredPlacedId;
      vis.glassMesh.material = enabled ? this.glassXrayMat : isSel ? this.glassSelectedMat : this.glassNormalMat;
      vis.frameLines.material = enabled ? this.frameXrayMat : this.frameNormalMat;
      vis.wireMesh.visible = enabled;
    }
    for (const pm of this.pillarMeshes) {
      const mat = pm.material;
      mat.opacity = enabled ? 0.3 : 1;
      mat.depthWrite = !enabled;
    }
    this.rebuildSeamVisuals();
  }
  setSelectedPlaced(moduleId) {
    this.selectedPlacedId = moduleId;
    this.refreshPrismMaterials();
  }
  refreshPrismMaterials() {
    for (const vis of this.prismVisuals.values()) {
      if (this.xrayMode) {
        vis.glassMesh.material = this.glassXrayMat;
      } else {
        const isSel = vis.id === this.selectedPlacedId || vis.id === this.hoveredPlacedId;
        vis.glassMesh.material = isSel ? this.glassSelectedMat : this.glassNormalMat;
      }
    }
  }
  setActiveModule(spec, rot) {
    this.activeModule = spec;
    this.activeRot = rot;
    this.clearGroup(this.ghostGroup);
    this.ghostMesh = null;
    this.ghostEdges = null;
    this.ghostPos = null;
    if (!spec) return;
    const localPoly = getPrismPolygon(spec.kind, spec.width, spec.depth, 0, 0, rot);
    const geo = this.buildPrismGeometry(localPoly, spec.height, false);
    this.ghostMesh = new THREE.Mesh(geo, this.ghostValidMat);
    this.ghostEdges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 15), this.ghostEdgeValidMat);
    this.ghostGroup.add(this.ghostMesh);
    this.ghostGroup.add(this.ghostEdges);
    this.ghostGroup.visible = false;
  }
  syncPlacedPrisms(placed, metrics) {
    this.placedPrisms = placed;
    this.currentSeams = metrics.seams;
    this.clearPlacedPrisms();
    for (const p of placed) {
      const poly = getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot);
      const worldPoly = poly.map((pt) => this.gridToWorld(pt.x, pt.z));
      const geo = this.buildPrismGeometry(worldPoly, p.spec.height, false);
      const group = new THREE.Group();
      group.userData.moduleId = p.spec.id;
      const baseGeo = this.buildFlatPolygonGeometry(worldPoly, 0.04);
      const baseMesh = new THREE.Mesh(
        baseGeo,
        new THREE.MeshStandardMaterial({
          color: "#1e3a5f",
          roughness: 0.4,
          metalness: 0.2
        })
      );
      baseMesh.receiveShadow = true;
      group.add(baseMesh);
      const isSel = p.spec.id === this.selectedPlacedId;
      const glassMesh = new THREE.Mesh(
        geo,
        this.xrayMode ? this.glassXrayMat : isSel ? this.glassSelectedMat : this.glassNormalMat
      );
      glassMesh.userData.moduleId = p.spec.id;
      glassMesh.renderOrder = 3;
      group.add(glassMesh);
      const edgesGeo = new THREE.EdgesGeometry(geo, 12);
      const frameLines = new THREE.LineSegments(
        edgesGeo,
        this.xrayMode ? this.frameXrayMat : this.frameNormalMat
      );
      frameLines.renderOrder = 4;
      group.add(frameLines);
      const wireGeo = new THREE.WireframeGeometry(geo);
      const wireMesh = new THREE.LineSegments(
        wireGeo,
        new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.25 })
      );
      wireMesh.visible = this.xrayMode;
      group.add(wireMesh);
      const insetPoly = this.insetPolygon(worldPoly, 0.055);
      const waterMats = this.createWaterMaterials();
      const waterBodyGeo = this.buildPrismGeometry(insetPoly, p.spec.height * 0.9, true);
      const waterMesh = new THREE.Mesh(waterBodyGeo, waterMats.body);
      waterMesh.scale.y = Math.max(1e-3, this.waterFillCurrent);
      waterMesh.visible = this.waterFillCurrent > 0.01;
      waterMesh.renderOrder = 2;
      group.add(waterMesh);
      const waterTopGeo = this.buildFlatPolygonGeometry(insetPoly, 0);
      const waterTopMesh = new THREE.Mesh(waterTopGeo, waterMats.top);
      waterTopMesh.position.y = p.spec.height * 0.9 * this.waterFillCurrent;
      waterTopMesh.visible = this.waterFillCurrent > 0.01;
      waterTopMesh.renderOrder = 2;
      group.add(waterTopMesh);
      this.placedGroup.add(group);
      this.prismVisuals.set(p.spec.id, {
        id: p.spec.id,
        group,
        glassMesh,
        wireMesh,
        frameLines,
        waterMesh,
        waterTopMesh,
        waterMat: waterMats.body,
        waterTopMat: waterMats.top,
        height: p.spec.height,
        poly,
        centroid: getPolygonCentroid(poly)
      });
    }
    this.rebuildSeamVisuals();
  }
  rebuildSeamVisuals() {
    this.clearGroup(this.seamGroup);
    const mat = this.xrayMode ? this.seamXrayMat : this.seamNormalMat;
    for (const seam of this.currentSeams) {
      const a = this.gridToWorld(seam.p0.x, seam.p0.z);
      const b = this.gridToWorld(seam.p1.x, seam.p1.z);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 1e-4) continue;
      const planeGeo = new THREE.PlaneGeometry(len - 0.04, seam.height - 0.04);
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.set((a.x + b.x) * 0.5, seam.height * 0.5 + 0.02, (a.z + b.z) * 0.5);
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.renderOrder = 5;
      this.seamGroup.add(mesh);
      if (this.xrayMode) {
        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(planeGeo),
          new THREE.LineBasicMaterial({ color: "#fb923c" })
        );
        edge.position.copy(mesh.position);
        edge.rotation.copy(mesh.rotation);
        edge.renderOrder = 6;
        this.seamGroup.add(edge);
      }
    }
  }
  /**
   * Triggers the shimmering water fill, reef coral placement, bubbles, and animated swimming fish!
   */
  triggerExhibitFill(instant = false) {
    this.clearReefAndWater();
    this.waterFillTarget = 1;
    this.waterFillCurrent = instant ? 1 : 0.02;
    if (this.placedPrisms.length === 0) return;
    const polys = this.placedPrisms.map(
      (p) => getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot)
    );
    this.placedPrisms.forEach((p, idx) => {
      const poly = polys[idx];
      const centroid = getPolygonCentroid(poly);
      if (this.coralTemplates.length > 0) {
        const propCount = p.spec.kind === "rect" ? 2 : 1;
        for (let k = 0; k < propCount; k++) {
          const tpl = this.coralTemplates[(idx + k) % this.coralTemplates.length];
          const clone = tpl.clone(true);
          const offX = (k - (propCount - 1) * 0.5) * 0.9;
          const offZ = (idx + k) % 2 === 0 ? 0.35 : -0.35;
          let gx = centroid.x + offX;
          let gz = centroid.z + offZ;
          if (!pointInPolygon(gx, gz, poly, 0.35)) {
            gx = centroid.x;
            gz = centroid.z;
          }
          const wp = this.gridToWorld(gx, gz);
          clone.position.set(wp.x, 0.04, wp.z);
          clone.rotation.y = (idx * 1.7 + k * 2.3) % (Math.PI * 2);
          const sc = 0.62 + (idx + k) % 3 * 0.14;
          clone.scale.setScalar(sc);
          this.reefGroup.add(clone);
        }
      }
    });
    const totalFish = Math.min(10, Math.max(5, this.placedPrisms.length * 3));
    for (let i = 0; i < totalFish; i++) {
      const pIdx = i % this.placedPrisms.length;
      const p = this.placedPrisms[pIdx];
      const centroid = getPolygonCentroid(polys[pIdx]);
      const wp = this.gridToWorld(centroid.x, centroid.z);
      const group = new THREE.Group();
      let body;
      if (this.fishTemplates.length > 0) {
        body = this.fishTemplates[i % this.fishTemplates.length].clone(true);
      } else {
        body = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 8),
          new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.3 })
        );
      }
      const scale = 0.58 + i % 3 * 0.14;
      body.scale.setScalar(scale);
      group.add(body);
      const startY = 0.55 + i * 0.37 % Math.max(0.6, p.spec.height * 0.62);
      const pos = new THREE.Vector3(
        wp.x + (i % 3 - 1) * 0.45,
        startY,
        wp.z + (Math.floor(i / 3) - 1) * 0.35
      );
      group.position.copy(pos);
      this.reefGroup.add(group);
      this.fishes.push({
        group,
        body,
        prismIndex: pIdx,
        pos,
        vel: new THREE.Vector3(0.5, 0, 0.2),
        target: this.pickFishTarget(pIdx, polys),
        speed: 0.72 + i % 4 * 0.18,
        phase: i * 1.4,
        baseScale: scale
      });
    }
    const bubbleCount = 48;
    const positions = new Float32Array(bubbleCount * 3);
    this.bubbleData = new Float32Array(bubbleCount * 4);
    for (let i = 0; i < bubbleCount; i++) {
      const pIdx = i % this.placedPrisms.length;
      const poly = polys[pIdx];
      const c = getPolygonCentroid(poly);
      const rx = c.x + (Math.random() - 0.5) * 1.4;
      const rz = c.z + (Math.random() - 0.5) * 1.4;
      const useX = pointInPolygon(rx, rz, poly, 0.25) ? rx : c.x;
      const useZ = pointInPolygon(rx, rz, poly, 0.25) ? rz : c.z;
      const wp = this.gridToWorld(useX, useZ);
      const maxH = this.placedPrisms[pIdx].spec.height * 0.85;
      positions[i * 3] = wp.x;
      positions[i * 3 + 1] = Math.random() * maxH;
      positions[i * 3 + 2] = wp.z;
      this.bubbleData[i * 4] = wp.x;
      this.bubbleData[i * 4 + 1] = wp.z;
      this.bubbleData[i * 4 + 2] = maxH;
      this.bubbleData[i * 4 + 3] = 0.45 + Math.random() * 0.55;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const bMat = new THREE.PointsMaterial({
      color: "#e0f2fe",
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    this.bubblePoints = new THREE.Points(bGeo, bMat);
    this.bubblePoints.renderOrder = 4;
    this.reefGroup.add(this.bubblePoints);
  }
  pickFishTarget(prismIdx, polys) {
    const p = this.placedPrisms[prismIdx];
    const poly = polys[prismIdx];
    const c = getPolygonCentroid(poly);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const v of poly) {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.z < minZ) minZ = v.z;
      if (v.z > maxZ) maxZ = v.z;
    }
    for (let tries = 0; tries < 12; tries++) {
      const gx = minX + Math.random() * (maxX - minX);
      const gz = minZ + Math.random() * (maxZ - minZ);
      if (pointInPolygon(gx, gz, poly, 0.42)) {
        const wp2 = this.gridToWorld(gx, gz);
        const y = 0.45 + Math.random() * Math.max(0.4, p.spec.height * 0.74 - 0.45);
        return new THREE.Vector3(wp2.x, y, wp2.z);
      }
    }
    const wp = this.gridToWorld(c.x, c.z);
    return new THREE.Vector3(wp.x, p.spec.height * 0.5, wp.z);
  }
  clearReefAndWater() {
    this.waterFillTarget = 0;
    this.waterFillCurrent = 0;
    this.fishes = [];
    this.bubblePoints = null;
    this.clearGroup(this.reefGroup);
    for (const vis of this.prismVisuals.values()) {
      vis.waterMesh.visible = false;
      vis.waterTopMesh.visible = false;
    }
  }
  update(dt) {
    this.elapsed += dt;
    this.controls.update();
    this.seamNormalMat.uniforms.uTime.value = this.elapsed;
    this.seamXrayMat.uniforms.uTime.value = this.elapsed;
    if (Math.abs(this.waterFillCurrent - this.waterFillTarget) > 2e-3) {
      this.waterFillCurrent += (this.waterFillTarget - this.waterFillCurrent) * Math.min(1, dt * 2.8);
    } else {
      this.waterFillCurrent = this.waterFillTarget;
    }
    const showWater = this.waterFillCurrent > 0.01 && !this.xrayMode;
    for (const vis of this.prismVisuals.values()) {
      vis.waterMat.uniforms.uTime.value = this.elapsed;
      vis.waterTopMat.uniforms.uTime.value = this.elapsed;
      vis.waterMesh.visible = showWater;
      vis.waterTopMesh.visible = showWater;
      if (showWater) {
        vis.waterMesh.scale.y = Math.max(5e-3, this.waterFillCurrent);
        vis.waterTopMesh.position.y = vis.height * 0.9 * this.waterFillCurrent;
      }
    }
    if (this.fishes.length > 0 && this.placedPrisms.length > 0) {
      const polys = this.placedPrisms.map(
        (p) => getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot)
      );
      this.reefGroup.visible = !this.xrayMode;
      for (const f of this.fishes) {
        const toTarget = f.target.clone().sub(f.pos);
        const dist = toTarget.length();
        if (dist < 0.28) {
          const nextIdx = Math.random() < 0.45 ? Math.floor(Math.random() * this.placedPrisms.length) : f.prismIndex;
          f.prismIndex = nextIdx;
          f.target = this.pickFishTarget(nextIdx, polys);
        } else {
          const desired = toTarget.normalize().multiplyScalar(f.speed);
          f.vel.lerp(desired, Math.min(1, dt * 2.6));
          f.pos.addScaledVector(f.vel, dt);
          const pH = this.placedPrisms[f.prismIndex]?.spec.height ?? 2;
          const maxWaterY = Math.max(0.35, pH * 0.8 * Math.max(0.4, this.waterFillCurrent));
          f.pos.y = THREE.MathUtils.clamp(f.pos.y, 0.32, maxWaterY);
        }
        f.group.position.copy(f.pos);
        if (f.vel.lengthSq() > 1e-3) {
          const yaw = Math.atan2(-f.vel.z, f.vel.x);
          f.group.rotation.y = yaw;
          f.group.rotation.z = THREE.MathUtils.clamp(f.vel.y * 0.35, -0.25, 0.25);
        }
        f.body.rotation.y = Math.sin(this.elapsed * 7.5 + f.phase) * 0.14;
      }
    }
    if (this.bubblePoints && showWater) {
      const posAttr = this.bubblePoints.geometry.getAttribute("position");
      const count = posAttr.count;
      for (let i = 0; i < count; i++) {
        let y = posAttr.getY(i) + this.bubbleData[i * 4 + 3] * dt;
        const maxH = this.bubbleData[i * 4 + 2] * this.waterFillCurrent;
        if (y > maxH) y = 0.08;
        const bx = this.bubbleData[i * 4] + Math.sin(this.elapsed * 2.4 + i) * 0.06;
        const bz = this.bubbleData[i * 4 + 1] + Math.cos(this.elapsed * 2.1 + i) * 0.06;
        posAttr.setXYZ(i, bx, y, bz);
      }
      posAttr.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }
  /**
   * Computes 2D screen positions for floating architectural labels (prism dimensions or X-Ray seam areas).
   */
  getProjectedLabels() {
    const labels = [];
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return labels;
    const project = (worldPos) => {
      const v = worldPos.clone().project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        visible: v.z < 1 && v.x >= -1.05 && v.x <= 1.05 && v.y >= -1.05 && v.y <= 1.05
      };
    };
    if (this.xrayMode) {
      for (const seam of this.currentSeams) {
        const a = this.gridToWorld(seam.p0.x, seam.p0.z);
        const b = this.gridToWorld(seam.p1.x, seam.p1.z);
        const pos = new THREE.Vector3((a.x + b.x) * 0.5, seam.height * 0.58, (a.z + b.z) * 0.5);
        const scr = project(pos);
        labels.push({
          id: `seam_${seam.id}`,
          kind: "seam",
          text: `WELDED SEAM: ${seam.length}\xD7${seam.height} = ${seam.area} m\xB2`,
          subtext: `Subtract 2\xD7 = -${seam.area * 2} m\xB2`,
          x: scr.x,
          y: scr.y,
          visible: scr.visible,
          highlight: true
        });
      }
    }
    for (const p of this.placedPrisms) {
      const vis = this.prismVisuals.get(p.spec.id);
      if (!vis) continue;
      const isFocused = p.spec.id === this.selectedPlacedId || p.spec.id === this.hoveredPlacedId;
      if (this.xrayMode && !isFocused) continue;
      const wp = this.gridToWorld(vis.centroid.x, vis.centroid.z);
      const pos = new THREE.Vector3(wp.x, p.spec.height + 0.38, wp.z);
      const scr = project(pos);
      const dimText = p.spec.kind === "rect" ? `${p.spec.width}\xD7${p.spec.depth}\xD7${p.spec.height}m` : `\u25B3 ${p.spec.width}-${p.spec.depth}-${Math.hypot(p.spec.width, p.spec.depth)}m \xB7 h=${p.spec.height}m`;
      labels.push({
        id: `prism_${p.spec.id}`,
        kind: "prism",
        text: dimText,
        subtext: isFocused ? p.spec.label : void 0,
        x: scr.x,
        y: scr.y,
        visible: scr.visible,
        highlight: isFocused
      });
    }
    return labels;
  }
  buildPrismGeometry(poly, height, skipBottom) {
    const n = poly.length;
    const positions = [];
    for (let i = 1; i < n - 1; i++) {
      positions.push(
        poly[0].x,
        height,
        poly[0].z,
        poly[i + 1].x,
        height,
        poly[i + 1].z,
        poly[i].x,
        height,
        poly[i].z
      );
    }
    if (!skipBottom) {
      for (let i = 1; i < n - 1; i++) {
        positions.push(
          poly[0].x,
          0.02,
          poly[0].z,
          poly[i].x,
          0.02,
          poly[i].z,
          poly[i + 1].x,
          0.02,
          poly[i + 1].z
        );
      }
    }
    for (let i = 0; i < n; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      positions.push(
        a.x,
        0.02,
        a.z,
        b.x,
        0.02,
        b.z,
        b.x,
        height,
        b.z,
        a.x,
        0.02,
        a.z,
        b.x,
        height,
        b.z,
        a.x,
        height,
        a.z
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }
  buildFlatPolygonGeometry(poly, y) {
    const positions = [];
    for (let i = 1; i < poly.length - 1; i++) {
      positions.push(
        poly[0].x,
        y,
        poly[0].z,
        poly[i + 1].x,
        y,
        poly[i + 1].z,
        poly[i].x,
        y,
        poly[i].z
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }
  insetPolygon(poly, amount) {
    const c = getPolygonCentroid(poly);
    return poly.map((p) => {
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const len = Math.hypot(dx, dz) || 1;
      return { x: p.x + dx / len * amount, z: p.z + dz / len * amount };
    });
  }
  updatePointerNdc(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = (e.clientX - rect.left) / rect.width * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }
  handlePointerMove(e) {
    if (!this.currentLevel) return;
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.activeModule && this.ghostMesh && this.ghostEdges) {
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        const { gx, gz } = this.worldToGrid(hit.x, hit.z);
        this.ghostPos = { gx, gz };
        const wp = this.gridToWorld(gx, gz);
        this.ghostGroup.position.set(wp.x, 0, wp.z);
        this.ghostGroup.visible = true;
        const check = isPlacementValid(
          { spec: this.activeModule, gx, gz, rot: this.activeRot },
          this.currentLevel,
          this.placedPrisms,
          this.activeModule.id
        );
        this.ghostMesh.material = check.valid ? this.ghostValidMat : this.ghostInvalidMat;
        this.ghostEdges.material = check.valid ? this.ghostEdgeValidMat : this.ghostEdgeInvalidMat;
        this.callbacks.onGridHover(gx, gz, check.valid, check.reason);
      }
      return;
    }
    const meshes = [];
    for (const vis of this.prismVisuals.values()) {
      meshes.push(vis.glassMesh);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    const hitId = hits.length > 0 ? hits[0].object.userData.moduleId : null;
    if (hitId !== this.hoveredPlacedId) {
      this.hoveredPlacedId = hitId;
      this.refreshPrismMaterials();
      this.callbacks.onPrismHover(hitId);
    }
  }
  handlePointerDown(e) {
    this.isPointerDown = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }
  handlePointerUp(e) {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 8) return;
    if (!this.currentLevel) return;
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.activeModule) {
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        const { gx, gz } = this.worldToGrid(hit.x, hit.z);
        this.callbacks.onGridClick(gx, gz);
      }
      return;
    }
    const meshes = [];
    for (const vis of this.prismVisuals.values()) {
      meshes.push(vis.glassMesh);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    const hitId = hits.length > 0 ? hits[0].object.userData.moduleId : null;
    this.callbacks.onPrismClick(hitId);
  }
  clearPlacedPrisms() {
    this.prismVisuals.clear();
    this.clearGroup(this.placedGroup);
    this.clearGroup(this.seamGroup);
  }
  clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
        }
      });
    }
  }
  handleResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }
  dispose() {
    window.removeEventListener("resize", this.onResizeBound);
    this.canvas.removeEventListener("pointermove", this.onPointerMoveBound);
    this.canvas.removeEventListener("pointerdown", this.onPointerDownBound);
    this.canvas.removeEventListener("pointerup", this.onPointerUpBound);
    this.canvas.removeEventListener("webglcontextlost", this.onContextLostBound);
    this.controls.dispose();
    this.renderer.dispose();
  }
};

// src/ui/HudController.ts
var HudController = class {
  root;
  cb;
  // Persistent DOM sections
  titleOverlay;
  hudLayer;
  labelsLayer;
  reviewModal;
  // Top bar elements
  levelBadgeEl;
  briefEl;
  patienceBarEl;
  patiencePctEl;
  xrayBtn;
  muteBtn;
  // Bottom tray elements
  trayModulesEl;
  rotateBtn;
  statusPillEl;
  // Right spec calculator elements
  inspectorCardEl;
  volInput;
  glassInput;
  submitBtn;
  feedbackEl;
  hintToggleBtn;
  hintBodyEl;
  hintOpen = false;
  // Title level buttons container
  titleLevelsEl;
  titleStartBtn;
  // Review modal elements
  reviewStarsEl;
  reviewTitleEl;
  reviewStatsEl;
  reviewNextBtn;
  // Pooled label elements to avoid DOM churn
  labelPool = /* @__PURE__ */ new Map();
  constructor(root, cb) {
    this.root = root;
    this.cb = cb;
    this.root.innerHTML = `
      <div id="labels-layer" class="labels-layer"></div>

      <div id="title-overlay" class="title-overlay">
        <div class="title-panel">
          <div class="title-eyebrow">GRADE 7 MARINE ARCHITECTURE STUDIO</div>
          <h1 class="title-heading">REEF TANK ARCHITECT</h1>
          <p class="title-sub">
            Weld modular 3D glass prisms around structural pillars. Compute exact
            <strong>Water Volume</strong> and <strong>Exterior Glass Area</strong> \u2014 without counting hidden internal welded walls!
          </p>
          <div class="title-actions">
            <button id="btn-start-primary" class="btn-primary btn-lg" type="button">Start Exhibit 1</button>
          </div>
          <div id="title-levels" class="title-levels"></div>
          <div class="title-hint">Drag to Orbit \xB7 Scroll to Zoom \xB7 R to Rotate \xB7 X for X-Ray Seams</div>
        </div>
      </div>

      <div id="hud-layer" class="hud-layer hidden">
        <header class="hud-top">
          <div class="hud-brand-group">
            <button id="btn-menu" class="btn-icon-text" type="button" title="Exhibits Menu">Exhibits</button>
            <div class="level-meta">
              <div id="hud-level-badge" class="level-badge">EXHIBIT 1 \xB7 CORAL COVE</div>
              <div id="hud-brief" class="level-brief">Weld prisms around the pillar.</div>
            </div>
          </div>

          <div class="hud-top-right">
            <div class="patience-box" title="Client Patience">
              <div class="patience-label">
                <span>CLIENT PATIENCE</span>
                <span id="patience-pct" class="mono">100%</span>
              </div>
              <div class="patience-track">
                <div id="patience-bar" class="patience-fill" style="width: 100%"></div>
              </div>
            </div>

            <button id="btn-xray" class="btn-xray" type="button" title="Toggle X-Ray Wireframe (X)">
              <span class="dot"></span> X-RAY SEAMS
            </button>

            <div class="cam-group">
              <button id="btn-cam-left" class="btn-mini" type="button" title="Orbit Left">\u21BA</button>
              <button id="btn-cam-reset" class="btn-mini" type="button" title="Reset View">\u2302</button>
              <button id="btn-cam-right" class="btn-mini" type="button" title="Orbit Right">\u21BB</button>
              <button id="btn-mute" class="btn-mini" type="button" title="Mute / Unmute">\u{1F50A}</button>
            </div>
          </div>
        </header>

        <aside class="spec-panel">
          <div class="spec-header">
            <span class="spec-title">ENGINEERING SPEC</span>
            <button id="btn-hint-toggle" class="btn-link" type="button">Breakdown Hint</button>
          </div>

          <div id="inspector-card" class="inspector-card">
            Select a module below and tap the blueprint floor to snap &amp; weld.
          </div>

          <div id="hint-body" class="hint-body hidden"></div>

          <div class="calc-group">
            <label class="calc-label" for="input-volume">
              <span>INTERIOR WATER VOLUME</span>
              <span class="unit-tag">m\xB3</span>
            </label>
            <div class="stepper-row">
              <button class="btn-step" data-target="vol" data-delta="-1" type="button">\u2212</button>
              <input id="input-volume" class="calc-input mono" type="number" inputmode="numeric" min="0" max="999" placeholder="0" />
              <button class="btn-step" data-target="vol" data-delta="1" type="button">+</button>
            </div>
          </div>

          <div class="calc-group">
            <label class="calc-label" for="input-glass">
              <span>EXTERIOR GLASS AREA</span>
              <span class="unit-tag">m\xB2</span>
            </label>
            <div class="calc-subnote">All outer faces \xB7 Exclude welded interior seams!</div>
            <div class="stepper-row">
              <button class="btn-step" data-target="glass" data-delta="-1" type="button">\u2212</button>
              <input id="input-glass" class="calc-input mono" type="number" inputmode="numeric" min="0" max="999" placeholder="0" />
              <button class="btn-step" data-target="glass" data-delta="1" type="button">+</button>
            </div>
          </div>

          <div id="spec-feedback" class="spec-feedback hidden"></div>

          <button id="btn-submit-spec" class="btn-primary btn-submit" type="button" disabled>
            Order Glass &amp; Fill Tank
          </button>
        </aside>

        <footer class="hud-bottom">
          <div id="status-pill" class="status-pill">Place all prism modules to weld exhibit</div>
          <div class="tray-bar">
            <div id="tray-modules" class="tray-modules"></div>
            <div class="tray-tools">
              <button id="btn-rotate" class="btn-tool" type="button" title="Rotate 90\xB0 (R)">Rotate 90\xB0</button>
              <button id="btn-autosnap" class="btn-tool btn-tool-accent" type="button" title="Snap Suggested Blueprint">Blueprint Snap</button>
              <button id="btn-clear" class="btn-tool btn-tool-danger" type="button" title="Clear All Prisms">Clear</button>
            </div>
          </div>
        </footer>
      </div>

      <div id="review-modal" class="review-modal hidden">
        <div class="review-card">
          <div class="review-eyebrow">EXHIBIT INSPECTION COMPLETE</div>
          <h2 id="review-title" class="review-title">Coral Cove Corner</h2>
          <div id="review-stars" class="review-stars">\u2605\u2605\u2605</div>
          <div id="review-stats" class="review-stats"></div>
          <div class="review-actions">
            <button id="btn-review-replay" class="btn-tool" type="button">Replay</button>
            <button id="btn-review-next" class="btn-primary" type="button">Next Exhibit \u2192</button>
          </div>
        </div>
      </div>
    `;
    this.titleOverlay = this.q("#title-overlay");
    this.hudLayer = this.q("#hud-layer");
    this.labelsLayer = this.q("#labels-layer");
    this.reviewModal = this.q("#review-modal");
    this.levelBadgeEl = this.q("#hud-level-badge");
    this.briefEl = this.q("#hud-brief");
    this.patienceBarEl = this.q("#patience-bar");
    this.patiencePctEl = this.q("#patience-pct");
    this.xrayBtn = this.q("#btn-xray");
    this.muteBtn = this.q("#btn-mute");
    this.trayModulesEl = this.q("#tray-modules");
    this.rotateBtn = this.q("#btn-rotate");
    this.statusPillEl = this.q("#status-pill");
    this.inspectorCardEl = this.q("#inspector-card");
    this.volInput = this.q("#input-volume");
    this.glassInput = this.q("#input-glass");
    this.submitBtn = this.q("#btn-submit-spec");
    this.feedbackEl = this.q("#spec-feedback");
    this.hintToggleBtn = this.q("#btn-hint-toggle");
    this.hintBodyEl = this.q("#hint-body");
    this.titleLevelsEl = this.q("#title-levels");
    this.titleStartBtn = this.q("#btn-start-primary");
    this.reviewStarsEl = this.q("#review-stars");
    this.reviewTitleEl = this.q("#review-title");
    this.reviewStatsEl = this.q("#review-stats");
    this.reviewNextBtn = this.q("#btn-review-next");
    this.bindEvents();
  }
  q(sel) {
    const el = this.root.querySelector(sel);
    if (!el) throw new Error(`Missing HUD element: ${sel}`);
    return el;
  }
  bindEvents() {
    this.q("#btn-menu").addEventListener("click", () => this.cb.onOpenTitle());
    this.xrayBtn.addEventListener("click", () => this.cb.onToggleXray());
    this.q("#btn-cam-left").addEventListener("click", () => this.cb.onRotateCamera(-1));
    this.q("#btn-cam-right").addEventListener("click", () => this.cb.onRotateCamera(1));
    this.q("#btn-cam-reset").addEventListener("click", () => this.cb.onResetCamera());
    this.muteBtn.addEventListener("click", () => this.cb.onToggleMute());
    this.rotateBtn.addEventListener("click", () => this.cb.onRotate());
    this.q("#btn-autosnap").addEventListener("click", () => this.cb.onAutoSnap());
    this.q("#btn-clear").addEventListener("click", () => this.cb.onClearAll());
    this.hintToggleBtn.addEventListener("click", () => {
      this.hintOpen = !this.hintOpen;
      this.hintBodyEl.classList.toggle("hidden", !this.hintOpen);
      this.hintToggleBtn.textContent = this.hintOpen ? "Hide Hint" : "Breakdown Hint";
    });
    this.root.querySelectorAll(".btn-step").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.target === "vol" ? this.volInput : this.glassInput;
        const delta = Number(btn.dataset.delta || 0);
        const cur = Number(target.value || 0);
        target.value = String(Math.max(0, Math.round(cur + delta)));
      });
    });
    this.submitBtn.addEventListener("click", () => {
      const vol = Number(this.volInput.value);
      const glass = Number(this.glassInput.value);
      this.cb.onSubmitSpec(vol, glass);
    });
    this.q("#btn-review-replay").addEventListener("click", () => this.cb.onReplayLevel());
    this.reviewNextBtn.addEventListener("click", () => this.cb.onNextLevel());
  }
  setScreen(screen) {
    this.titleOverlay.classList.toggle("hidden", screen !== "title");
    this.hudLayer.classList.toggle("hidden", screen === "title");
    this.reviewModal.classList.toggle("hidden", screen !== "review");
    if (screen === "title") {
      this.labelsLayer.innerHTML = "";
      this.labelPool.clear();
    }
  }
  renderTitleLevels(levels, save) {
    const startId = Math.min(save.unlockedLevel, levels.length);
    this.titleStartBtn.textContent = save.unlockedLevel > 1 ? `Continue Exhibit ${startId}` : "Start Exhibit 1";
    this.titleStartBtn.onclick = () => this.cb.onStartLevel(startId);
    this.titleLevelsEl.innerHTML = "";
    for (const lvl of levels) {
      const prog = save.levels[lvl.id];
      const stars = prog?.stars ?? 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-pill";
      const starStr = stars > 0 ? "\u2605".repeat(stars) + "\u2606".repeat(3 - stars) : "NEW";
      btn.innerHTML = `<span class="lp-num">#${lvl.id}</span><span class="lp-name">${lvl.name}</span><span class="lp-stars">${starStr}</span>`;
      btn.addEventListener("click", () => this.cb.onStartLevel(lvl.id));
      this.titleLevelsEl.appendChild(btn);
    }
  }
  resetInputsForLevel(level) {
    this.levelBadgeEl.textContent = `EXHIBIT ${level.id} \xB7 ${level.name.toUpperCase()}`;
    this.briefEl.textContent = level.brief;
    this.volInput.value = "";
    this.glassInput.value = "";
    this.hintOpen = false;
    this.hintBodyEl.classList.add("hidden");
    this.hintToggleBtn.textContent = "Breakdown Hint";
    this.setFeedback("", "none");
  }
  setFeedback(message, tone) {
    if (!message || tone === "none") {
      this.feedbackEl.classList.add("hidden");
      this.feedbackEl.textContent = "";
      return;
    }
    this.feedbackEl.classList.remove("hidden", "fb-error", "fb-warn", "fb-success");
    this.feedbackEl.classList.add(`fb-${tone}`);
    this.feedbackEl.textContent = message;
  }
  setMuted(muted) {
    this.muteBtn.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
  }
  setXrayActive(active) {
    this.xrayBtn.classList.toggle("active", active);
  }
  updatePatience(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.patiencePctEl.textContent = `${clamped}%`;
    this.patienceBarEl.style.width = `${clamped}%`;
    this.patienceBarEl.classList.toggle("low", clamped < 35);
    this.patienceBarEl.classList.toggle("mid", clamped >= 35 && clamped < 65);
  }
  updateWorkspace(level, placed, activeModule, activeRot, selectedPlacedId, metrics, hoverMsg) {
    const placedIds = new Set(placed.map((p) => p.spec.id));
    this.trayModulesEl.innerHTML = "";
    for (const mod of level.modules) {
      const isPlaced = placedIds.has(mod.id);
      const isActive = activeModule?.id === mod.id;
      const isSelected = selectedPlacedId === mod.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mod-card${isPlaced ? " placed" : ""}${isActive ? " active" : ""}${isSelected ? " selected" : ""}`;
      const shapeTag = mod.kind === "rect" ? "\u25AD RECT" : "\u22BF TRI 3-4-5";
      const dims = mod.kind === "rect" ? `${mod.width}\xD7${mod.depth}\xD7${mod.height}m` : `legs ${mod.width},${mod.depth} \xB7 h=${mod.height}m`;
      btn.innerHTML = `
        <div class="mod-top">
          <span class="mod-shape" style="color:${mod.accentColor}">${shapeTag}</span>
          <span class="mod-state">${isPlaced ? "\u2713 WELDED" : isActive ? "PLACING" : "SELECT"}</span>
        </div>
        <div class="mod-name">${mod.label}</div>
        <div class="mod-dims mono">${dims}</div>
      `;
      btn.addEventListener("click", () => this.cb.onSelectModule(mod.id));
      this.trayModulesEl.appendChild(btn);
    }
    const allPlaced = placed.length === level.modules.length;
    if (activeModule) {
      this.statusPillEl.textContent = `${activeModule.label} (${activeRot}\xB0) \xB7 ${hoverMsg || "Tap blueprint grid to snap"}`;
    } else if (!allPlaced) {
      this.statusPillEl.textContent = `Placed ${placed.length}/${level.modules.length} sections \xB7 Tap a card below to place`;
    } else if (!metrics.isConnected) {
      this.statusPillEl.textContent = "Sections must touch flush to weld into one composite tank!";
    } else {
      this.statusPillEl.textContent = `All ${placed.length} sections welded (${metrics.seams.length} internal seam${metrics.seams.length === 1 ? "" : "s"}) \xB7 Enter Volume & Exterior Glass \u2192`;
    }
    this.submitBtn.disabled = !(allPlaced && metrics.isConnected);
    const focusId = activeModule?.id ?? selectedPlacedId ?? placed[placed.length - 1]?.spec.id ?? null;
    const focusSpec = level.modules.find((m) => m.id === focusId) ?? null;
    if (focusSpec) {
      const b = getPrismBreakdown(focusSpec);
      const isPlaced = placedIds.has(focusSpec.id);
      const baseFormula = focusSpec.kind === "rect" ? `Base = ${b.width} \xD7 ${b.depth} = ${b.baseArea} m\xB2` : `Base = \xBD \xD7 ${b.width} \xD7 ${b.depth} = ${b.baseArea} m\xB2 (hyp = ${b.hypotenuse} m)`;
      const perimFormula = focusSpec.kind === "rect" ? `Perimeter = 2(${b.width} + ${b.depth}) = ${b.perimeter} m` : `Perimeter = ${b.width} + ${b.depth} + ${b.hypotenuse} = ${b.perimeter} m`;
      this.inspectorCardEl.innerHTML = `
        <div class="insp-row">
          <strong>${focusSpec.label}</strong>
          ${isPlaced ? `<button id="btn-remove-insp" class="btn-mini-danger" type="button">Lift</button>` : ""}
        </div>
        <div class="insp-detail mono">${baseFormula}</div>
        <div class="insp-detail mono">${perimFormula} \xB7 Height = ${b.height} m</div>
      `;
      const removeBtn = this.inspectorCardEl.querySelector("#btn-remove-insp");
      if (removeBtn) {
        removeBtn.addEventListener("click", () => this.cb.onRemovePlaced(focusSpec.id));
      }
    } else {
      this.inspectorCardEl.textContent = "Select a module below and tap the blueprint floor to snap & weld.";
    }
    if (placed.length === 0) {
      this.hintBodyEl.innerHTML = '<div class="hint-line">Place prism modules first to inspect their formula breakdown.</div>';
    } else {
      const rows = metrics.breakdowns.map(
        (b) => `<div class="hint-line mono"><strong>${b.label}</strong>: V = ${b.baseArea}\xD7${b.height} = <b>${b.volume}</b> \xB7 Raw SA = 2(${b.baseArea})+${b.perimeter}\xD7${b.height} = <b>${b.rawSurfaceArea}</b></div>`
      ).join("");
      const seamRows = metrics.seams.length > 0 ? `<div class="hint-seam mono">Welded Internal Seams: ${metrics.seams.map((s) => `${s.length}\xD7${s.height}=${s.area}m\xB2`).join(" + ")} \u2192 Total Seam = ${metrics.totalSeamArea} m\xB2 (subtract <b>2 \xD7 ${metrics.totalSeamArea} = ${metrics.totalSeamArea * 2} m\xB2</b> from Raw SA!)</div>` : `<div class="hint-line">No welded seams yet \u2014 snap prisms flush against each other!</div>`;
      this.hintBodyEl.innerHTML = `
        ${rows}
        <div class="hint-sep"></div>
        ${seamRows}
      `;
    }
  }
  updateProjectedLabels(labels) {
    const seen = /* @__PURE__ */ new Set();
    for (const lbl of labels) {
      if (!lbl.visible) continue;
      seen.add(lbl.id);
      let el = this.labelPool.get(lbl.id);
      if (!el) {
        el = document.createElement("div");
        this.labelsLayer.appendChild(el);
        this.labelPool.set(lbl.id, el);
      }
      el.className = `world-badge wb-${lbl.kind}${lbl.highlight ? " wb-hi" : ""}`;
      el.style.transform = `translate3d(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px, 0) translate(-50%, -100%)`;
      el.innerHTML = lbl.subtext ? `<span class="wb-main">${lbl.text}</span><span class="wb-sub">${lbl.subtext}</span>` : `<span class="wb-main">${lbl.text}</span>`;
    }
    for (const [id, el] of this.labelPool.entries()) {
      if (!seen.has(id)) {
        el.remove();
        this.labelPool.delete(id);
      }
    }
  }
  showReview(level, stars, scoreEarned, metrics, patiencePct, hasNext) {
    this.reviewTitleEl.textContent = `Exhibit ${level.id}: ${level.name}`;
    this.reviewStarsEl.textContent = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
    const savedGlass = Math.round(metrics.totalSeamArea * 2 * 100) / 100;
    this.reviewStatsEl.innerHTML = `
      <div class="stat-row"><span>Interior Water Volume</span><strong class="mono">${metrics.totalVolume} m\xB3</strong></div>
      <div class="stat-row"><span>Exterior Glass Ordered</span><strong class="mono">${metrics.exteriorSurfaceArea} m\xB2</strong></div>
      <div class="stat-row"><span>Internal Seam Glass Saved</span><strong class="mono accent-green">${savedGlass} m\xB2</strong></div>
      <div class="stat-row"><span>Client Patience Left</span><strong class="mono">${Math.round(patiencePct)}%</strong></div>
      <div class="stat-row stat-total"><span>Exhibit Score</span><strong class="mono">+${scoreEarned}</strong></div>
    `;
    this.reviewNextBtn.textContent = hasNext ? "Next Exhibit \u2192" : "All Exhibits Menu";
  }
};

// src/main.ts
var DEFAULT_SAVE = {
  schemaVersion: 1,
  unlockedLevel: 1,
  totalScore: 0,
  levels: {}
};
var SAVE_KEY = "reef_tank_architect_save_v1";
var ReefTankGame = class {
  scene3d;
  hud;
  audio = createAudio({ bgmVolume: 0.36, sfxVolume: 0.72, muteStorageKey: "rta_muted" });
  audioUnlocked = false;
  audioLoaded = false;
  save = structuredClone(DEFAULT_SAVE);
  screen = "title";
  paused = false;
  currentLevel = EXHIBIT_LEVELS[0];
  placedPrisms = [];
  metrics = computeCompositeMetrics([]);
  activeModule = null;
  activeRot = 0;
  selectedPlacedId = null;
  xrayMode = false;
  hoverMsg = "";
  patienceRemaining = 240;
  mistakesCount = 0;
  wastedGlassMistake = false;
  starsEarned = 0;
  score = 0;
  solved = false;
  reviewDelayTimer = 0;
  timer = new THREE2.Timer();
  rafId = 0;
  constructor(canvas, uiRoot) {
    this.scene3d = new AquariumScene(canvas, {
      onGridHover: (_gx, _gz, _valid, reason) => {
        if (this.hoverMsg !== reason) {
          this.hoverMsg = reason;
          this.refreshHudWorkspace();
        }
      },
      onGridClick: (gx, gz) => this.tryPlaceAt(gx, gz),
      onPrismClick: (id) => {
        if (this.screen !== "playing" || this.solved) return;
        this.selectedPlacedId = id;
        this.scene3d.setSelectedPlaced(id);
        this.playSfx("click");
        this.refreshHudWorkspace();
      },
      onPrismHover: (_id) => {
      }
    });
    this.hud = new HudController(uiRoot, {
      onStartLevel: (id) => {
        this.unlockAudio();
        this.playSfx("click");
        this.startLevel(id);
      },
      onSelectModule: (modId) => {
        this.unlockAudio();
        this.handleSelectModule(modId);
      },
      onRotate: () => {
        this.unlockAudio();
        this.rotateActiveModule();
      },
      onClearAll: () => {
        this.unlockAudio();
        this.clearAllPrisms();
      },
      onRemovePlaced: (modId) => {
        this.unlockAudio();
        this.removePlaced(modId);
      },
      onAutoSnap: () => {
        this.unlockAudio();
        this.autoPlaceBlueprint();
      },
      onToggleXray: () => {
        this.unlockAudio();
        this.toggleXray();
      },
      onRotateCamera: (dir) => {
        this.unlockAudio();
        this.playSfx("click");
        this.scene3d.rotateCameraBy(dir * (Math.PI / 6));
      },
      onResetCamera: () => {
        this.unlockAudio();
        this.playSfx("click");
        this.scene3d.resetCamera();
      },
      onToggleMute: () => {
        this.unlockAudio();
        this.audio.toggleMute();
        this.hud.setMuted(this.audio.isMuted());
      },
      onOpenTitle: () => {
        this.unlockAudio();
        this.playSfx("click");
        this.showTitleScreen();
      },
      onSubmitSpec: (vol, glass) => {
        this.unlockAudio();
        this.submitValues(vol, glass);
      },
      onNextLevel: () => {
        this.unlockAudio();
        this.playSfx("click");
        const nextIdx = EXHIBIT_LEVELS.findIndex((l) => l.id === this.currentLevel.id) + 1;
        if (nextIdx < EXHIBIT_LEVELS.length) {
          this.startLevel(EXHIBIT_LEVELS[nextIdx].id);
        } else {
          this.showTitleScreen();
        }
      },
      onReplayLevel: () => {
        this.unlockAudio();
        this.playSfx("click");
        this.startLevel(this.currentLevel.id);
      }
    });
    this.bindKeyboard();
    this.registerWindowHandle();
  }
  async init() {
    const [loadedSave] = await Promise.all([
      loadState(SAVE_KEY, structuredClone(DEFAULT_SAVE)),
      this.scene3d.loadAssets()
    ]);
    if (loadedSave && typeof loadedSave === "object") {
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        ...loadedSave,
        unlockedLevel: Number.isFinite(loadedSave.unlockedLevel) ? Math.max(1, Math.min(EXHIBIT_LEVELS.length, loadedSave.unlockedLevel)) : 1,
        totalScore: Number.isFinite(loadedSave.totalScore) ? loadedSave.totalScore : 0,
        levels: loadedSave.levels && typeof loadedSave.levels === "object" ? loadedSave.levels : {}
      };
    }
    this.score = this.save.totalScore;
    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 15e3 });
    this.audio.load({
      bgm: "assets/audio/bgm_aquarium.mp3",
      snap: "assets/audio/sfx_snap.wav",
      rotate: "assets/audio/sfx_rotate.wav",
      remove: "assets/audio/sfx_remove.wav",
      xray: "assets/audio/sfx_xray.wav",
      water: "assets/audio/sfx_water_fill.wav",
      error: "assets/audio/sfx_error.wav",
      click: "assets/audio/sfx_click.wav",
      star: "assets/audio/sfx_star.wav"
    }).then(() => {
      this.audioLoaded = true;
      if (this.audioUnlocked && !this.audio.isMuted()) {
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    });
    this.hud.setMuted(this.audio.isMuted());
    this.showTitleScreen();
    this.startLoop();
  }
  unlockAudio() {
    if (this.audioUnlocked) return;
    this.audioUnlocked = true;
    this.audio.unlock();
    if (this.audioLoaded && !this.audio.isMuted()) {
      this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }
  playSfx(key) {
    if (!this.audioUnlocked || !this.audioLoaded) return;
    this.audio.playSfx(key, { volume: 0.72, jitter: 0.04 });
  }
  showTitleScreen() {
    this.screen = "title";
    this.solved = false;
    this.xrayMode = false;
    this.hud.setXrayActive(false);
    this.hud.renderTitleLevels(EXHIBIT_LEVELS, this.save);
    this.hud.setScreen("title");
    const demoLevel = EXHIBIT_LEVELS[1];
    this.currentLevel = demoLevel;
    this.scene3d.loadLevel(demoLevel);
    this.placedPrisms = demoLevel.suggestedPlacements.map((sp) => {
      const spec = demoLevel.modules.find((m) => m.id === sp.moduleId);
      return spec ? { spec, gx: sp.gx, gz: sp.gz, rot: sp.rot } : null;
    }).filter((x) => x !== null);
    this.metrics = computeCompositeMetrics(this.placedPrisms);
    this.scene3d.syncPlacedPrisms(this.placedPrisms, this.metrics);
    this.scene3d.setXrayMode(false);
    this.scene3d.triggerExhibitFill(true);
    this.syncWindowState();
  }
  startLevel(levelId = 1) {
    const level = EXHIBIT_LEVELS.find((l) => l.id === levelId) ?? EXHIBIT_LEVELS[0];
    this.currentLevel = level;
    this.screen = "playing";
    this.solved = false;
    this.reviewDelayTimer = 0;
    this.placedPrisms = [];
    this.metrics = computeCompositeMetrics([]);
    this.activeModule = level.modules[0] ?? null;
    this.activeRot = 0;
    this.selectedPlacedId = null;
    this.xrayMode = false;
    this.patienceRemaining = level.patienceSeconds;
    this.mistakesCount = 0;
    this.wastedGlassMistake = false;
    this.starsEarned = 0;
    this.hoverMsg = "Tap blueprint floor to snap";
    this.scene3d.loadLevel(level);
    this.scene3d.setXrayMode(false);
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.hud.setScreen("playing");
    this.hud.setXrayActive(false);
    this.hud.resetInputsForLevel(level);
    this.hud.updatePatience(100);
    this.refreshHudWorkspace();
    this.syncWindowState();
  }
  handleSelectModule(modId) {
    if (this.screen !== "playing" || this.solved) return;
    const spec = this.currentLevel.modules.find((m) => m.id === modId);
    if (!spec) return;
    const existing = this.placedPrisms.find((p) => p.spec.id === modId);
    if (existing) {
      if (this.selectedPlacedId === modId) {
        this.removePlaced(modId);
        this.activeModule = spec;
        this.activeRot = existing.rot;
        this.scene3d.setActiveModule(this.activeModule, this.activeRot);
      } else {
        this.activeModule = null;
        this.scene3d.setActiveModule(null, 0);
        this.selectedPlacedId = modId;
        this.scene3d.setSelectedPlaced(modId);
        this.playSfx("click");
      }
    } else {
      this.activeModule = this.activeModule?.id === modId ? null : spec;
      this.activeRot = 0;
      this.selectedPlacedId = null;
      this.scene3d.setSelectedPlaced(null);
      this.scene3d.setActiveModule(this.activeModule, this.activeRot);
      this.playSfx("click");
    }
    this.refreshHudWorkspace();
  }
  rotateActiveModule() {
    if (this.screen !== "playing" || this.solved) return;
    if (!this.activeModule) {
      if (this.selectedPlacedId) {
        const idx = this.placedPrisms.findIndex((p) => p.spec.id === this.selectedPlacedId);
        if (idx >= 0) {
          const cur = this.placedPrisms[idx];
          const nextRot = (cur.rot + 90) % 360;
          const candidate = { ...cur, rot: nextRot };
          const check = isPlacementValid(candidate, this.currentLevel, this.placedPrisms, cur.spec.id);
          if (check.valid) {
            this.placedPrisms[idx] = candidate;
            this.recomputeAndSync();
            this.playSfx("rotate");
          } else {
            this.playSfx("error");
            this.hud.setFeedback(`Cannot rotate in place: ${check.reason}`, "warn");
          }
        }
      }
      return;
    }
    this.activeRot = (this.activeRot + 90) % 360;
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx("rotate");
    this.refreshHudWorkspace();
  }
  tryPlaceAt(gx, gz) {
    if (this.screen !== "playing" || this.solved || !this.activeModule) return;
    const candidate = {
      spec: this.activeModule,
      gx,
      gz,
      rot: this.activeRot
    };
    const check = isPlacementValid(candidate, this.currentLevel, this.placedPrisms, this.activeModule.id);
    if (!check.valid) {
      this.playSfx("error");
      this.hud.setFeedback(check.reason, "warn");
      return;
    }
    this.placedPrisms = this.placedPrisms.filter((p) => p.spec.id !== candidate.spec.id);
    this.placedPrisms.push(candidate);
    this.selectedPlacedId = candidate.spec.id;
    this.scene3d.setSelectedPlaced(candidate.spec.id);
    const placedIds = new Set(this.placedPrisms.map((p) => p.spec.id));
    const nextUnplaced = this.currentLevel.modules.find((m) => !placedIds.has(m.id)) ?? null;
    this.activeModule = nextUnplaced;
    this.activeRot = 0;
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx("snap");
    this.hud.setFeedback("", "none");
    this.recomputeAndSync();
  }
  removePlaced(modId) {
    if (this.screen !== "playing" || this.solved) return;
    this.placedPrisms = this.placedPrisms.filter((p) => p.spec.id !== modId);
    if (this.selectedPlacedId === modId) {
      this.selectedPlacedId = null;
      this.scene3d.setSelectedPlaced(null);
    }
    const spec = this.currentLevel.modules.find((m) => m.id === modId) ?? null;
    this.activeModule = spec;
    this.activeRot = 0;
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx("remove");
    this.recomputeAndSync();
  }
  clearAllPrisms() {
    if (this.screen !== "playing" || this.solved) return;
    this.placedPrisms = [];
    this.selectedPlacedId = null;
    this.activeModule = this.currentLevel.modules[0] ?? null;
    this.activeRot = 0;
    this.scene3d.setSelectedPlaced(null);
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx("remove");
    this.hud.setFeedback("", "none");
    this.recomputeAndSync();
  }
  autoPlaceBlueprint() {
    if (this.screen !== "playing" || this.solved) return;
    this.placedPrisms = this.currentLevel.suggestedPlacements.map((sp) => {
      const spec = this.currentLevel.modules.find((m) => m.id === sp.moduleId);
      return spec ? { spec, gx: sp.gx, gz: sp.gz, rot: sp.rot } : null;
    }).filter((x) => x !== null);
    this.activeModule = null;
    this.selectedPlacedId = this.placedPrisms[0]?.spec.id ?? null;
    this.scene3d.setActiveModule(null, 0);
    this.scene3d.setSelectedPlaced(this.selectedPlacedId);
    this.playSfx("snap");
    this.hud.setFeedback("Blueprint modules welded! Now compute Volume & Exterior Glass Area.", "success");
    this.recomputeAndSync();
  }
  toggleXray() {
    if (this.screen !== "playing") return;
    this.xrayMode = !this.xrayMode;
    this.scene3d.setXrayMode(this.xrayMode);
    this.hud.setXrayActive(this.xrayMode);
    this.playSfx("xray");
    this.syncWindowState();
  }
  submitValues(volume, glassArea) {
    if (this.screen !== "playing" || this.solved) {
      return { ok: false, reason: "Not in active exhibit" };
    }
    if (this.placedPrisms.length < this.currentLevel.modules.length) {
      const msg = "Place all required tank prism sections first!";
      this.hud.setFeedback(msg, "warn");
      this.playSfx("error");
      return { ok: false, reason: msg };
    }
    if (!this.metrics.isConnected) {
      const msg = "All tank sections must touch flush to weld into one connected aquarium!";
      this.hud.setFeedback(msg, "warn");
      this.playSfx("error");
      return { ok: false, reason: msg };
    }
    if (!Number.isFinite(volume) || !Number.isFinite(glassArea) || volume <= 0 || glassArea <= 0) {
      const msg = "Enter positive numbers for both Volume and Exterior Glass Area.";
      this.hud.setFeedback(msg, "warn");
      this.playSfx("error");
      return { ok: false, reason: msg };
    }
    const volOk = Math.abs(volume - this.metrics.totalVolume) < 0.05;
    const glassOk = Math.abs(glassArea - this.metrics.exteriorSurfaceArea) < 0.05;
    if (volOk && glassOk) {
      this.solved = true;
      this.activeModule = null;
      this.scene3d.setActiveModule(null, 0);
      if (this.xrayMode) {
        this.xrayMode = false;
        this.scene3d.setXrayMode(false);
        this.hud.setXrayActive(false);
      }
      const patiencePct = this.patienceRemaining / this.currentLevel.patienceSeconds * 100;
      let stars = 3;
      if (this.wastedGlassMistake || this.mistakesCount >= 1 || patiencePct < 55) stars = 2;
      if (this.mistakesCount >= 3 || patiencePct < 25) stars = 1;
      this.starsEarned = stars;
      const earnedScore = Math.round(stars * 300 + patiencePct * 3);
      this.score += earnedScore;
      const prev = this.save.levels[this.currentLevel.id];
      this.save.levels[this.currentLevel.id] = {
        stars: Math.max(prev?.stars ?? 0, stars),
        bestScore: Math.max(prev?.bestScore ?? 0, earnedScore)
      };
      this.save.unlockedLevel = Math.max(
        this.save.unlockedLevel,
        Math.min(EXHIBIT_LEVELS.length, this.currentLevel.id + 1)
      );
      this.save.totalScore = this.score;
      saveState(SAVE_KEY, this.save);
      this.hud.setFeedback("Spec Approved! Filling exhibit with reef water & fish\u2026", "success");
      this.scene3d.triggerExhibitFill(false);
      this.playSfx("water");
      this.reviewDelayTimer = 1.65;
      this.syncWindowState();
      return { ok: true, reason: "Spec approved!" };
    }
    this.mistakesCount += 1;
    this.patienceRemaining = Math.max(5, this.patienceRemaining - this.currentLevel.patienceSeconds * 0.14);
    this.hud.updatePatience(this.patienceRemaining / this.currentLevel.patienceSeconds * 100);
    this.playSfx("error");
    let reason = "";
    const countedInternalBothSides = this.metrics.totalSeamArea > 0 && Math.abs(glassArea - this.metrics.rawSurfaceArea) < 0.05;
    const countedInternalOneSide = this.metrics.totalSeamArea > 0 && Math.abs(glassArea - (this.metrics.rawSurfaceArea - this.metrics.totalSeamArea)) < 0.05;
    if (!volOk && !glassOk) {
      reason = `Check both values: sum Base\xD7Height for Volume, and subtract 2\xD7 welded seams for Exterior Glass.`;
    } else if (!volOk) {
      reason = volume > this.metrics.totalVolume ? `Water Volume (${volume} m\xB3) is too high \u2014 remember right triangles use \xBD \xD7 base \xD7 height!` : `Water Volume (${volume} m\xB3) is too low \u2014 sum (Base Area \xD7 Height) for every section.`;
    } else if (countedInternalBothSides) {
      this.wastedGlassMistake = true;
      reason = `Over glass budget! You counted the hidden internal welded walls (+${this.metrics.totalSeamArea * 2} m\xB2 wasted). Toggle X-RAY SEAMS and subtract BOTH sides of each red wall!`;
    } else if (countedInternalOneSide) {
      this.wastedGlassMistake = true;
      reason = `Almost! Each welded seam removes TWO touching walls (one from each prism). Subtract 2 \xD7 ${this.metrics.totalSeamArea} = ${this.metrics.totalSeamArea * 2} m\xB2!`;
    } else {
      reason = glassArea > this.metrics.exteriorSurfaceArea ? `Exterior Glass (${glassArea} m\xB2) is too high \u2014 check X-RAY SEAMS so you don't pay for hidden interior walls!` : `Exterior Glass (${glassArea} m\xB2) is too low \u2014 include top, bottom, and all outer side panels!`;
    }
    this.hud.setFeedback(reason, countedInternalBothSides || countedInternalOneSide ? "error" : "warn");
    this.syncWindowState();
    return { ok: false, reason };
  }
  recomputeAndSync() {
    this.metrics = computeCompositeMetrics(this.placedPrisms);
    this.scene3d.syncPlacedPrisms(this.placedPrisms, this.metrics);
    this.refreshHudWorkspace();
    this.syncWindowState();
  }
  refreshHudWorkspace() {
    this.hud.updateWorkspace(
      this.currentLevel,
      this.placedPrisms,
      this.activeModule,
      this.activeRot,
      this.selectedPlacedId,
      this.metrics,
      this.hoverMsg
    );
  }
  bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      if (this.screen !== "playing") return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") {
        if (e.key === "Enter") {
          const vol = Number(document.getElementById("input-volume")?.value);
          const glass = Number(document.getElementById("input-glass")?.value);
          this.unlockAudio();
          this.submitValues(vol, glass);
        }
        return;
      }
      if (e.key === "r" || e.key === "R" || e.key === " ") {
        e.preventDefault();
        this.unlockAudio();
        this.rotateActiveModule();
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        this.scene3d.rotateCameraBy(-Math.PI / 16);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        this.scene3d.rotateCameraBy(Math.PI / 16);
      } else if (e.key === "x" || e.key === "X") {
        this.unlockAudio();
        this.toggleXray();
      } else if (e.key === "Escape") {
        this.activeModule = null;
        this.scene3d.setActiveModule(null, 0);
        this.refreshHudWorkspace();
      } else if ((e.key === "Delete" || e.key === "Backspace") && this.selectedPlacedId) {
        this.unlockAudio();
        this.removePlaced(this.selectedPlacedId);
      }
    });
  }
  stepSimulation(dt) {
    if (this.paused) return;
    if (this.screen === "playing" && !this.solved) {
      this.patienceRemaining = Math.max(0, this.patienceRemaining - dt);
      const pct = this.patienceRemaining / this.currentLevel.patienceSeconds * 100;
      this.hud.updatePatience(pct);
    }
    if (this.solved && this.reviewDelayTimer > 0) {
      this.reviewDelayTimer -= dt;
      if (this.reviewDelayTimer <= 0) {
        this.screen = "review";
        const patiencePct = this.patienceRemaining / this.currentLevel.patienceSeconds * 100;
        const hasNext = EXHIBIT_LEVELS.findIndex((l) => l.id === this.currentLevel.id) < EXHIBIT_LEVELS.length - 1;
        const earnedScore = Math.round(this.starsEarned * 300 + patiencePct * 3);
        this.hud.showReview(
          this.currentLevel,
          this.starsEarned,
          earnedScore,
          this.metrics,
          patiencePct,
          hasNext
        );
        this.hud.setScreen("review");
        this.playSfx("star");
        this.syncWindowState();
      }
    }
  }
  startLoop() {
    const tick = (time) => {
      this.rafId = requestAnimationFrame(tick);
      this.timer.update(time);
      const dt = Math.min(this.timer.getDelta(), 0.05);
      this.stepSimulation(dt);
      this.scene3d.update(dt);
      if (this.screen === "playing") {
        this.hud.updateProjectedLabels(this.scene3d.getProjectedLabels());
      }
      this.syncWindowState();
    };
    this.rafId = requestAnimationFrame(tick);
  }
  syncWindowState() {
    if (!window.game) return;
    const patiencePct = Math.round(this.patienceRemaining / this.currentLevel.patienceSeconds * 100);
    window.game.state = {
      screen: this.screen,
      score: this.score,
      lives: Math.max(1, 3 - this.mistakesCount),
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      placedCount: this.placedPrisms.length,
      requiredCount: this.currentLevel.modules.length,
      isConnected: this.metrics.isConnected,
      xrayMode: this.xrayMode,
      patiencePct,
      totalVolume: this.metrics.totalVolume,
      exteriorSurfaceArea: this.metrics.exteriorSurfaceArea,
      rawSurfaceArea: this.metrics.rawSurfaceArea,
      totalSeamArea: this.metrics.totalSeamArea,
      seamCount: this.metrics.seams.length,
      starsEarned: this.starsEarned,
      player: {
        x: Math.round(this.scene3d.camera.position.x * 100) / 100,
        y: Math.round(this.scene3d.camera.position.y * 100) / 100,
        z: Math.round(this.scene3d.camera.position.z * 100) / 100
      }
    };
  }
  registerWindowHandle() {
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 3,
        levelId: 1,
        levelName: EXHIBIT_LEVELS[0].name,
        placedCount: 0,
        requiredCount: EXHIBIT_LEVELS[0].modules.length,
        isConnected: false,
        xrayMode: false,
        patiencePct: 100,
        totalVolume: 0,
        exteriorSurfaceArea: 0,
        rawSurfaceArea: 0,
        totalSeamArea: 0,
        seamCount: 0,
        starsEarned: 0,
        player: { x: 0, y: 0, z: 0 }
      },
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
          this.scene3d.update(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startLevel: (id) => this.startLevel(id ?? 1),
      toggleXray: () => this.toggleXray(),
      autoPlaceBlueprint: () => this.autoPlaceBlueprint(),
      submitValues: (vol, glass) => this.submitValues(vol, glass)
    };
  }
  dispose() {
    cancelAnimationFrame(this.rafId);
    this.scene3d.dispose();
    this.audio.dispose();
  }
};
async function boot() {
  const canvas = document.getElementById("game-canvas");
  const uiRoot = document.getElementById("ui-root");
  if (!canvas || !uiRoot) return;
  const game = new ReefTankGame(canvas, uiRoot);
  await game.init();
}
boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL21hdGgvZ2VvbWV0cnkudHMiLCAiLi4vc3JjL3NjZW5lL0FxdWFyaXVtU2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRVhISUJJVF9MRVZFTFMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBjb21wdXRlQ29tcG9zaXRlTWV0cmljcywgaXNQbGFjZW1lbnRWYWxpZCB9IGZyb20gJy4vbWF0aC9nZW9tZXRyeSc7XG5pbXBvcnQgeyBBcXVhcml1bVNjZW5lIH0gZnJvbSAnLi9zY2VuZS9BcXVhcml1bVNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHR5cGUge1xuICBDb21wb3NpdGVNZXRyaWNzLFxuICBFeGhpYml0TGV2ZWwsXG4gIEdhbWVTY3JlZW4sXG4gIFBsYWNlZFByaXNtLFxuICBQcmlzbU1vZHVsZVNwZWMsXG4gIFJvdGF0aW9uRGVnLFxuICBTYXZlRGF0YSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkTGV2ZWw6IDEsXG4gIHRvdGFsU2NvcmU6IDAsXG4gIGxldmVsczoge30sXG59O1xuXG5jb25zdCBTQVZFX0tFWSA9ICdyZWVmX3RhbmtfYXJjaGl0ZWN0X3NhdmVfdjEnO1xuXG5jbGFzcyBSZWVmVGFua0dhbWUge1xuICBwcml2YXRlIHNjZW5lM2Q6IEFxdWFyaXVtU2NlbmU7XG4gIHByaXZhdGUgaHVkOiBIdWRDb250cm9sbGVyO1xuICBwcml2YXRlIGF1ZGlvID0gY3JlYXRlQXVkaW8oeyBiZ21Wb2x1bWU6IDAuMzYsIHNmeFZvbHVtZTogMC43MiwgbXV0ZVN0b3JhZ2VLZXk6ICdydGFfbXV0ZWQnIH0pO1xuICBwcml2YXRlIGF1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhdWRpb0xvYWRlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgY3VycmVudExldmVsOiBFeGhpYml0TGV2ZWwgPSBFWEhJQklUX0xFVkVMU1swXTtcbiAgcHJpdmF0ZSBwbGFjZWRQcmlzbXM6IFBsYWNlZFByaXNtW10gPSBbXTtcbiAgcHJpdmF0ZSBtZXRyaWNzOiBDb21wb3NpdGVNZXRyaWNzID0gY29tcHV0ZUNvbXBvc2l0ZU1ldHJpY3MoW10pO1xuICBwcml2YXRlIGFjdGl2ZU1vZHVsZTogUHJpc21Nb2R1bGVTcGVjIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlUm90OiBSb3RhdGlvbkRlZyA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWRQbGFjZWRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgeHJheU1vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBob3Zlck1zZyA9ICcnO1xuXG4gIHByaXZhdGUgcGF0aWVuY2VSZW1haW5pbmcgPSAyNDA7XG4gIHByaXZhdGUgbWlzdGFrZXNDb3VudCA9IDA7XG4gIHByaXZhdGUgd2FzdGVkR2xhc3NNaXN0YWtlID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhcnNFYXJuZWQgPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzb2x2ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZXZpZXdEZWxheVRpbWVyID0gMDtcblxuICBwcml2YXRlIHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIHVpUm9vdDogSFRNTEVsZW1lbnQpIHtcbiAgICB0aGlzLnNjZW5lM2QgPSBuZXcgQXF1YXJpdW1TY2VuZShjYW52YXMsIHtcbiAgICAgIG9uR3JpZEhvdmVyOiAoX2d4LCBfZ3osIF92YWxpZCwgcmVhc29uKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmhvdmVyTXNnICE9PSByZWFzb24pIHtcbiAgICAgICAgICB0aGlzLmhvdmVyTXNnID0gcmVhc29uO1xuICAgICAgICAgIHRoaXMucmVmcmVzaEh1ZFdvcmtzcGFjZSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25HcmlkQ2xpY2s6IChneCwgZ3opID0+IHRoaXMudHJ5UGxhY2VBdChneCwgZ3opLFxuICAgICAgb25QcmlzbUNsaWNrOiAoaWQpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zb2x2ZWQpIHJldHVybjtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFBsYWNlZElkID0gaWQ7XG4gICAgICAgIHRoaXMuc2NlbmUzZC5zZXRTZWxlY3RlZFBsYWNlZChpZCk7XG4gICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5yZWZyZXNoSHVkV29ya3NwYWNlKCk7XG4gICAgICB9LFxuICAgICAgb25QcmlzbUhvdmVyOiAoX2lkKSA9PiB7XG4gICAgICAgIC8vIEhpZ2hsaWdodCBoYW5kbGVkIGluIEFxdWFyaXVtU2NlbmVcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHVpUm9vdCwge1xuICAgICAgb25TdGFydExldmVsOiAoaWQpID0+IHtcbiAgICAgICAgdGhpcy51bmxvY2tBdWRpbygpO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc3RhcnRMZXZlbChpZCk7XG4gICAgICB9LFxuICAgICAgb25TZWxlY3RNb2R1bGU6IChtb2RJZCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlU2VsZWN0TW9kdWxlKG1vZElkKTtcbiAgICAgIH0sXG4gICAgICBvblJvdGF0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMucm90YXRlQWN0aXZlTW9kdWxlKCk7XG4gICAgICB9LFxuICAgICAgb25DbGVhckFsbDogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMuY2xlYXJBbGxQcmlzbXMoKTtcbiAgICAgIH0sXG4gICAgICBvblJlbW92ZVBsYWNlZDogKG1vZElkKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5yZW1vdmVQbGFjZWQobW9kSWQpO1xuICAgICAgfSxcbiAgICAgIG9uQXV0b1NuYXA6ICgpID0+IHtcbiAgICAgICAgdGhpcy51bmxvY2tBdWRpbygpO1xuICAgICAgICB0aGlzLmF1dG9QbGFjZUJsdWVwcmludCgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlWHJheTogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMudG9nZ2xlWHJheSgpO1xuICAgICAgfSxcbiAgICAgIG9uUm90YXRlQ2FtZXJhOiAoZGlyKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNjZW5lM2Qucm90YXRlQ2FtZXJhQnkoZGlyICogKE1hdGguUEkgLyA2KSk7XG4gICAgICB9LFxuICAgICAgb25SZXNldENhbWVyYTogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zY2VuZTNkLnJlc2V0Q2FtZXJhKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuaHVkLnNldE11dGVkKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICAgIH0sXG4gICAgICBvbk9wZW5UaXRsZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zaG93VGl0bGVTY3JlZW4oKTtcbiAgICAgIH0sXG4gICAgICBvblN1Ym1pdFNwZWM6ICh2b2wsIGdsYXNzKSA9PiB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5zdWJtaXRWYWx1ZXModm9sLCBnbGFzcyk7XG4gICAgICB9LFxuICAgICAgb25OZXh0TGV2ZWw6ICgpID0+IHtcbiAgICAgICAgdGhpcy51bmxvY2tBdWRpbygpO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIGNvbnN0IG5leHRJZHggPSBFWEhJQklUX0xFVkVMUy5maW5kSW5kZXgoKGwpID0+IGwuaWQgPT09IHRoaXMuY3VycmVudExldmVsLmlkKSArIDE7XG4gICAgICAgIGlmIChuZXh0SWR4IDwgRVhISUJJVF9MRVZFTFMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5zdGFydExldmVsKEVYSElCSVRfTEVWRUxTW25leHRJZHhdLmlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dUaXRsZVNjcmVlbigpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25SZXBsYXlMZXZlbDogKCkgPT4ge1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zdGFydExldmVsKHRoaXMuY3VycmVudExldmVsLmlkKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgW2xvYWRlZFNhdmVdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZFN0YXRlPFNhdmVEYXRhPihTQVZFX0tFWSwgc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSkpLFxuICAgICAgdGhpcy5zY2VuZTNkLmxvYWRBc3NldHMoKSxcbiAgICBdKTtcblxuICAgIGlmIChsb2FkZWRTYXZlICYmIHR5cGVvZiBsb2FkZWRTYXZlID09PSAnb2JqZWN0Jykge1xuICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgLi4ubG9hZGVkU2F2ZSxcbiAgICAgICAgdW5sb2NrZWRMZXZlbDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZFNhdmUudW5sb2NrZWRMZXZlbClcbiAgICAgICAgICA/IE1hdGgubWF4KDEsIE1hdGgubWluKEVYSElCSVRfTEVWRUxTLmxlbmd0aCwgbG9hZGVkU2F2ZS51bmxvY2tlZExldmVsKSlcbiAgICAgICAgICA6IDEsXG4gICAgICAgIHRvdGFsU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWRTYXZlLnRvdGFsU2NvcmUpID8gbG9hZGVkU2F2ZS50b3RhbFNjb3JlIDogMCxcbiAgICAgICAgbGV2ZWxzOiBsb2FkZWRTYXZlLmxldmVscyAmJiB0eXBlb2YgbG9hZGVkU2F2ZS5sZXZlbHMgPT09ICdvYmplY3QnID8gbG9hZGVkU2F2ZS5sZXZlbHMgOiB7fSxcbiAgICAgIH07XG4gICAgfVxuICAgIHRoaXMuc2NvcmUgPSB0aGlzLnNhdmUudG90YWxTY29yZTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlIH0pLCB7IGludGVydmFsTXM6IDE1MDAwIH0pO1xuXG4gICAgLy8gUHJlbG9hZCBhdWRpbyBidWZmZXJzXG4gICAgdGhpcy5hdWRpb1xuICAgICAgLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2FxdWFyaXVtLm1wMycsXG4gICAgICAgIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgICAgICAgcm90YXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb3RhdGUud2F2JyxcbiAgICAgICAgcmVtb3ZlOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZW1vdmUud2F2JyxcbiAgICAgICAgeHJheTogJ2Fzc2V0cy9hdWRpby9zZnhfeHJheS53YXYnLFxuICAgICAgICB3YXRlcjogJ2Fzc2V0cy9hdWRpby9zZnhfd2F0ZXJfZmlsbC53YXYnLFxuICAgICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICAgIHN0YXI6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YXIud2F2JyxcbiAgICAgIH0pXG4gICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW9Mb2FkZWQgPSB0cnVlO1xuICAgICAgICBpZiAodGhpcy5hdWRpb1VubG9ja2VkICYmICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgIHRoaXMuaHVkLnNldE11dGVkKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB0aGlzLnNob3dUaXRsZVNjcmVlbigpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIHVubG9ja0F1ZGlvKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmF1ZGlvVW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYXVkaW9Mb2FkZWQgJiYgIXRoaXMuYXVkaW8uaXNNdXRlZCgpKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlTZngoa2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYXVkaW9VbmxvY2tlZCB8fCAhdGhpcy5hdWRpb0xvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUaXRsZVNjcmVlbigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnhyYXlNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5odWQuc2V0WHJheUFjdGl2ZShmYWxzZSk7XG4gICAgdGhpcy5odWQucmVuZGVyVGl0bGVMZXZlbHMoRVhISUJJVF9MRVZFTFMsIHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5odWQuc2V0U2NyZWVuKCd0aXRsZScpO1xuXG4gICAgLy8gU2hvd2Nhc2UgYSBsaXZlbHkgZmlsbGVkIGNvbXBvc2l0ZSByZWVmIGV4aGliaXQgaW4gdGhlIGJhY2tncm91bmQhXG4gICAgY29uc3QgZGVtb0xldmVsID0gRVhISUJJVF9MRVZFTFNbMV07XG4gICAgdGhpcy5jdXJyZW50TGV2ZWwgPSBkZW1vTGV2ZWw7XG4gICAgdGhpcy5zY2VuZTNkLmxvYWRMZXZlbChkZW1vTGV2ZWwpO1xuICAgIHRoaXMucGxhY2VkUHJpc21zID0gZGVtb0xldmVsLnN1Z2dlc3RlZFBsYWNlbWVudHNcbiAgICAgIC5tYXAoKHNwKSA9PiB7XG4gICAgICAgIGNvbnN0IHNwZWMgPSBkZW1vTGV2ZWwubW9kdWxlcy5maW5kKChtKSA9PiBtLmlkID09PSBzcC5tb2R1bGVJZCk7XG4gICAgICAgIHJldHVybiBzcGVjID8geyBzcGVjLCBneDogc3AuZ3gsIGd6OiBzcC5neiwgcm90OiBzcC5yb3QgfSA6IG51bGw7XG4gICAgICB9KVxuICAgICAgLmZpbHRlcigoeCk6IHggaXMgUGxhY2VkUHJpc20gPT4geCAhPT0gbnVsbCk7XG4gICAgdGhpcy5tZXRyaWNzID0gY29tcHV0ZUNvbXBvc2l0ZU1ldHJpY3ModGhpcy5wbGFjZWRQcmlzbXMpO1xuICAgIHRoaXMuc2NlbmUzZC5zeW5jUGxhY2VkUHJpc21zKHRoaXMucGxhY2VkUHJpc21zLCB0aGlzLm1ldHJpY3MpO1xuICAgIHRoaXMuc2NlbmUzZC5zZXRYcmF5TW9kZShmYWxzZSk7XG4gICAgdGhpcy5zY2VuZTNkLnRyaWdnZXJFeGhpYml0RmlsbCh0cnVlKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgc3RhcnRMZXZlbChsZXZlbElkID0gMSk6IHZvaWQge1xuICAgIGNvbnN0IGxldmVsID0gRVhISUJJVF9MRVZFTFMuZmluZCgobCkgPT4gbC5pZCA9PT0gbGV2ZWxJZCkgPz8gRVhISUJJVF9MRVZFTFNbMF07XG4gICAgdGhpcy5jdXJyZW50TGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNvbHZlZCA9IGZhbHNlO1xuICAgIHRoaXMucmV2aWV3RGVsYXlUaW1lciA9IDA7XG4gICAgdGhpcy5wbGFjZWRQcmlzbXMgPSBbXTtcbiAgICB0aGlzLm1ldHJpY3MgPSBjb21wdXRlQ29tcG9zaXRlTWV0cmljcyhbXSk7XG4gICAgdGhpcy5hY3RpdmVNb2R1bGUgPSBsZXZlbC5tb2R1bGVzWzBdID8/IG51bGw7XG4gICAgdGhpcy5hY3RpdmVSb3QgPSAwO1xuICAgIHRoaXMuc2VsZWN0ZWRQbGFjZWRJZCA9IG51bGw7XG4gICAgdGhpcy54cmF5TW9kZSA9IGZhbHNlO1xuICAgIHRoaXMucGF0aWVuY2VSZW1haW5pbmcgPSBsZXZlbC5wYXRpZW5jZVNlY29uZHM7XG4gICAgdGhpcy5taXN0YWtlc0NvdW50ID0gMDtcbiAgICB0aGlzLndhc3RlZEdsYXNzTWlzdGFrZSA9IGZhbHNlO1xuICAgIHRoaXMuc3RhcnNFYXJuZWQgPSAwO1xuICAgIHRoaXMuaG92ZXJNc2cgPSAnVGFwIGJsdWVwcmludCBmbG9vciB0byBzbmFwJztcblxuICAgIHRoaXMuc2NlbmUzZC5sb2FkTGV2ZWwobGV2ZWwpO1xuICAgIHRoaXMuc2NlbmUzZC5zZXRYcmF5TW9kZShmYWxzZSk7XG4gICAgdGhpcy5zY2VuZTNkLnNldEFjdGl2ZU1vZHVsZSh0aGlzLmFjdGl2ZU1vZHVsZSwgdGhpcy5hY3RpdmVSb3QpO1xuXG4gICAgdGhpcy5odWQuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5odWQuc2V0WHJheUFjdGl2ZShmYWxzZSk7XG4gICAgdGhpcy5odWQucmVzZXRJbnB1dHNGb3JMZXZlbChsZXZlbCk7XG4gICAgdGhpcy5odWQudXBkYXRlUGF0aWVuY2UoMTAwKTtcbiAgICB0aGlzLnJlZnJlc2hIdWRXb3Jrc3BhY2UoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTZWxlY3RNb2R1bGUobW9kSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc29sdmVkKSByZXR1cm47XG4gICAgY29uc3Qgc3BlYyA9IHRoaXMuY3VycmVudExldmVsLm1vZHVsZXMuZmluZCgobSkgPT4gbS5pZCA9PT0gbW9kSWQpO1xuICAgIGlmICghc3BlYykgcmV0dXJuO1xuXG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLnBsYWNlZFByaXNtcy5maW5kKChwKSA9PiBwLnNwZWMuaWQgPT09IG1vZElkKTtcbiAgICBpZiAoZXhpc3RpbmcpIHtcbiAgICAgIC8vIExpZnQgaXQgYmFjayB1cCBmb3IgcmVwb3NpdGlvbmluZyBvciBzZWxlY3QgaXRcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkUGxhY2VkSWQgPT09IG1vZElkKSB7XG4gICAgICAgIHRoaXMucmVtb3ZlUGxhY2VkKG1vZElkKTtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2R1bGUgPSBzcGVjO1xuICAgICAgICB0aGlzLmFjdGl2ZVJvdCA9IGV4aXN0aW5nLnJvdDtcbiAgICAgICAgdGhpcy5zY2VuZTNkLnNldEFjdGl2ZU1vZHVsZSh0aGlzLmFjdGl2ZU1vZHVsZSwgdGhpcy5hY3RpdmVSb3QpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2R1bGUgPSBudWxsO1xuICAgICAgICB0aGlzLnNjZW5lM2Quc2V0QWN0aXZlTW9kdWxlKG51bGwsIDApO1xuICAgICAgICB0aGlzLnNlbGVjdGVkUGxhY2VkSWQgPSBtb2RJZDtcbiAgICAgICAgdGhpcy5zY2VuZTNkLnNldFNlbGVjdGVkUGxhY2VkKG1vZElkKTtcbiAgICAgICAgdGhpcy5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZU1vZHVsZSA9IHRoaXMuYWN0aXZlTW9kdWxlPy5pZCA9PT0gbW9kSWQgPyBudWxsIDogc3BlYztcbiAgICAgIHRoaXMuYWN0aXZlUm90ID0gMDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQbGFjZWRJZCA9IG51bGw7XG4gICAgICB0aGlzLnNjZW5lM2Quc2V0U2VsZWN0ZWRQbGFjZWQobnVsbCk7XG4gICAgICB0aGlzLnNjZW5lM2Quc2V0QWN0aXZlTW9kdWxlKHRoaXMuYWN0aXZlTW9kdWxlLCB0aGlzLmFjdGl2ZVJvdCk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgfVxuICAgIHRoaXMucmVmcmVzaEh1ZFdvcmtzcGFjZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3RhdGVBY3RpdmVNb2R1bGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zb2x2ZWQpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTW9kdWxlKSB7XG4gICAgICAvLyBJZiBhIHBsYWNlZCBwcmlzbSBpcyBzZWxlY3RlZCwgdHJ5IHJvdGF0aW5nIGl0IGluIHBsYWNlXG4gICAgICBpZiAodGhpcy5zZWxlY3RlZFBsYWNlZElkKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHRoaXMucGxhY2VkUHJpc21zLmZpbmRJbmRleCgocCkgPT4gcC5zcGVjLmlkID09PSB0aGlzLnNlbGVjdGVkUGxhY2VkSWQpO1xuICAgICAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgICAgICBjb25zdCBjdXIgPSB0aGlzLnBsYWNlZFByaXNtc1tpZHhdO1xuICAgICAgICAgIGNvbnN0IG5leHRSb3QgPSAoKChjdXIucm90ICsgOTApICUgMzYwKSBhcyBSb3RhdGlvbkRlZyk7XG4gICAgICAgICAgY29uc3QgY2FuZGlkYXRlOiBQbGFjZWRQcmlzbSA9IHsgLi4uY3VyLCByb3Q6IG5leHRSb3QgfTtcbiAgICAgICAgICBjb25zdCBjaGVjayA9IGlzUGxhY2VtZW50VmFsaWQoY2FuZGlkYXRlLCB0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5wbGFjZWRQcmlzbXMsIGN1ci5zcGVjLmlkKTtcbiAgICAgICAgICBpZiAoY2hlY2sudmFsaWQpIHtcbiAgICAgICAgICAgIHRoaXMucGxhY2VkUHJpc21zW2lkeF0gPSBjYW5kaWRhdGU7XG4gICAgICAgICAgICB0aGlzLnJlY29tcHV0ZUFuZFN5bmMoKTtcbiAgICAgICAgICAgIHRoaXMucGxheVNmeCgncm90YXRlJyk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMucGxheVNmeCgnZXJyb3InKTtcbiAgICAgICAgICAgIHRoaXMuaHVkLnNldEZlZWRiYWNrKGBDYW5ub3Qgcm90YXRlIGluIHBsYWNlOiAke2NoZWNrLnJlYXNvbn1gLCAnd2FybicpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZVJvdCA9ICgoKHRoaXMuYWN0aXZlUm90ICsgOTApICUgMzYwKSBhcyBSb3RhdGlvbkRlZyk7XG4gICAgdGhpcy5zY2VuZTNkLnNldEFjdGl2ZU1vZHVsZSh0aGlzLmFjdGl2ZU1vZHVsZSwgdGhpcy5hY3RpdmVSb3QpO1xuICAgIHRoaXMucGxheVNmeCgncm90YXRlJyk7XG4gICAgdGhpcy5yZWZyZXNoSHVkV29ya3NwYWNlKCk7XG4gIH1cblxuICBwcml2YXRlIHRyeVBsYWNlQXQoZ3g6IG51bWJlciwgZ3o6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc29sdmVkIHx8ICF0aGlzLmFjdGl2ZU1vZHVsZSkgcmV0dXJuO1xuICAgIGNvbnN0IGNhbmRpZGF0ZTogUGxhY2VkUHJpc20gPSB7XG4gICAgICBzcGVjOiB0aGlzLmFjdGl2ZU1vZHVsZSxcbiAgICAgIGd4LFxuICAgICAgZ3osXG4gICAgICByb3Q6IHRoaXMuYWN0aXZlUm90LFxuICAgIH07XG4gICAgY29uc3QgY2hlY2sgPSBpc1BsYWNlbWVudFZhbGlkKGNhbmRpZGF0ZSwgdGhpcy5jdXJyZW50TGV2ZWwsIHRoaXMucGxhY2VkUHJpc21zLCB0aGlzLmFjdGl2ZU1vZHVsZS5pZCk7XG4gICAgaWYgKCFjaGVjay52YWxpZCkge1xuICAgICAgdGhpcy5wbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgdGhpcy5odWQuc2V0RmVlZGJhY2soY2hlY2sucmVhc29uLCAnd2FybicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucGxhY2VkUHJpc21zID0gdGhpcy5wbGFjZWRQcmlzbXMuZmlsdGVyKChwKSA9PiBwLnNwZWMuaWQgIT09IGNhbmRpZGF0ZS5zcGVjLmlkKTtcbiAgICB0aGlzLnBsYWNlZFByaXNtcy5wdXNoKGNhbmRpZGF0ZSk7XG4gICAgdGhpcy5zZWxlY3RlZFBsYWNlZElkID0gY2FuZGlkYXRlLnNwZWMuaWQ7XG4gICAgdGhpcy5zY2VuZTNkLnNldFNlbGVjdGVkUGxhY2VkKGNhbmRpZGF0ZS5zcGVjLmlkKTtcblxuICAgIC8vIEF1dG8tc2VsZWN0IG5leHQgdW5wbGFjZWQgbW9kdWxlIGZvciBzbW9vdGggZmxvd1xuICAgIGNvbnN0IHBsYWNlZElkcyA9IG5ldyBTZXQodGhpcy5wbGFjZWRQcmlzbXMubWFwKChwKSA9PiBwLnNwZWMuaWQpKTtcbiAgICBjb25zdCBuZXh0VW5wbGFjZWQgPSB0aGlzLmN1cnJlbnRMZXZlbC5tb2R1bGVzLmZpbmQoKG0pID0+ICFwbGFjZWRJZHMuaGFzKG0uaWQpKSA/PyBudWxsO1xuICAgIHRoaXMuYWN0aXZlTW9kdWxlID0gbmV4dFVucGxhY2VkO1xuICAgIHRoaXMuYWN0aXZlUm90ID0gMDtcbiAgICB0aGlzLnNjZW5lM2Quc2V0QWN0aXZlTW9kdWxlKHRoaXMuYWN0aXZlTW9kdWxlLCB0aGlzLmFjdGl2ZVJvdCk7XG5cbiAgICB0aGlzLnBsYXlTZngoJ3NuYXAnKTtcbiAgICB0aGlzLmh1ZC5zZXRGZWVkYmFjaygnJywgJ25vbmUnKTtcbiAgICB0aGlzLnJlY29tcHV0ZUFuZFN5bmMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlUGxhY2VkKG1vZElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNvbHZlZCkgcmV0dXJuO1xuICAgIHRoaXMucGxhY2VkUHJpc21zID0gdGhpcy5wbGFjZWRQcmlzbXMuZmlsdGVyKChwKSA9PiBwLnNwZWMuaWQgIT09IG1vZElkKTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZFBsYWNlZElkID09PSBtb2RJZCkge1xuICAgICAgdGhpcy5zZWxlY3RlZFBsYWNlZElkID0gbnVsbDtcbiAgICAgIHRoaXMuc2NlbmUzZC5zZXRTZWxlY3RlZFBsYWNlZChudWxsKTtcbiAgICB9XG4gICAgY29uc3Qgc3BlYyA9IHRoaXMuY3VycmVudExldmVsLm1vZHVsZXMuZmluZCgobSkgPT4gbS5pZCA9PT0gbW9kSWQpID8/IG51bGw7XG4gICAgdGhpcy5hY3RpdmVNb2R1bGUgPSBzcGVjO1xuICAgIHRoaXMuYWN0aXZlUm90ID0gMDtcbiAgICB0aGlzLnNjZW5lM2Quc2V0QWN0aXZlTW9kdWxlKHRoaXMuYWN0aXZlTW9kdWxlLCB0aGlzLmFjdGl2ZVJvdCk7XG4gICAgdGhpcy5wbGF5U2Z4KCdyZW1vdmUnKTtcbiAgICB0aGlzLnJlY29tcHV0ZUFuZFN5bmMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJBbGxQcmlzbXMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zb2x2ZWQpIHJldHVybjtcbiAgICB0aGlzLnBsYWNlZFByaXNtcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRQbGFjZWRJZCA9IG51bGw7XG4gICAgdGhpcy5hY3RpdmVNb2R1bGUgPSB0aGlzLmN1cnJlbnRMZXZlbC5tb2R1bGVzWzBdID8/IG51bGw7XG4gICAgdGhpcy5hY3RpdmVSb3QgPSAwO1xuICAgIHRoaXMuc2NlbmUzZC5zZXRTZWxlY3RlZFBsYWNlZChudWxsKTtcbiAgICB0aGlzLnNjZW5lM2Quc2V0QWN0aXZlTW9kdWxlKHRoaXMuYWN0aXZlTW9kdWxlLCB0aGlzLmFjdGl2ZVJvdCk7XG4gICAgdGhpcy5wbGF5U2Z4KCdyZW1vdmUnKTtcbiAgICB0aGlzLmh1ZC5zZXRGZWVkYmFjaygnJywgJ25vbmUnKTtcbiAgICB0aGlzLnJlY29tcHV0ZUFuZFN5bmMoKTtcbiAgfVxuXG4gIGF1dG9QbGFjZUJsdWVwcmludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNvbHZlZCkgcmV0dXJuO1xuICAgIHRoaXMucGxhY2VkUHJpc21zID0gdGhpcy5jdXJyZW50TGV2ZWwuc3VnZ2VzdGVkUGxhY2VtZW50c1xuICAgICAgLm1hcCgoc3ApID0+IHtcbiAgICAgICAgY29uc3Qgc3BlYyA9IHRoaXMuY3VycmVudExldmVsLm1vZHVsZXMuZmluZCgobSkgPT4gbS5pZCA9PT0gc3AubW9kdWxlSWQpO1xuICAgICAgICByZXR1cm4gc3BlYyA/IHsgc3BlYywgZ3g6IHNwLmd4LCBnejogc3AuZ3osIHJvdDogc3Aucm90IH0gOiBudWxsO1xuICAgICAgfSlcbiAgICAgIC5maWx0ZXIoKHgpOiB4IGlzIFBsYWNlZFByaXNtID0+IHggIT09IG51bGwpO1xuICAgIHRoaXMuYWN0aXZlTW9kdWxlID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkUGxhY2VkSWQgPSB0aGlzLnBsYWNlZFByaXNtc1swXT8uc3BlYy5pZCA/PyBudWxsO1xuICAgIHRoaXMuc2NlbmUzZC5zZXRBY3RpdmVNb2R1bGUobnVsbCwgMCk7XG4gICAgdGhpcy5zY2VuZTNkLnNldFNlbGVjdGVkUGxhY2VkKHRoaXMuc2VsZWN0ZWRQbGFjZWRJZCk7XG4gICAgdGhpcy5wbGF5U2Z4KCdzbmFwJyk7XG4gICAgdGhpcy5odWQuc2V0RmVlZGJhY2soJ0JsdWVwcmludCBtb2R1bGVzIHdlbGRlZCEgTm93IGNvbXB1dGUgVm9sdW1lICYgRXh0ZXJpb3IgR2xhc3MgQXJlYS4nLCAnc3VjY2VzcycpO1xuICAgIHRoaXMucmVjb21wdXRlQW5kU3luYygpO1xuICB9XG5cbiAgdG9nZ2xlWHJheSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMueHJheU1vZGUgPSAhdGhpcy54cmF5TW9kZTtcbiAgICB0aGlzLnNjZW5lM2Quc2V0WHJheU1vZGUodGhpcy54cmF5TW9kZSk7XG4gICAgdGhpcy5odWQuc2V0WHJheUFjdGl2ZSh0aGlzLnhyYXlNb2RlKTtcbiAgICB0aGlzLnBsYXlTZngoJ3hyYXknKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgc3VibWl0VmFsdWVzKHZvbHVtZTogbnVtYmVyLCBnbGFzc0FyZWE6IG51bWJlcik6IHsgb2s6IGJvb2xlYW47IHJlYXNvbjogc3RyaW5nIH0ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc29sdmVkKSB7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogJ05vdCBpbiBhY3RpdmUgZXhoaWJpdCcgfTtcbiAgICB9XG4gICAgaWYgKHRoaXMucGxhY2VkUHJpc21zLmxlbmd0aCA8IHRoaXMuY3VycmVudExldmVsLm1vZHVsZXMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBtc2cgPSAnUGxhY2UgYWxsIHJlcXVpcmVkIHRhbmsgcHJpc20gc2VjdGlvbnMgZmlyc3QhJztcbiAgICAgIHRoaXMuaHVkLnNldEZlZWRiYWNrKG1zZywgJ3dhcm4nKTtcbiAgICAgIHRoaXMucGxheVNmeCgnZXJyb3InKTtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiBtc2cgfTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLm1ldHJpY3MuaXNDb25uZWN0ZWQpIHtcbiAgICAgIGNvbnN0IG1zZyA9ICdBbGwgdGFuayBzZWN0aW9ucyBtdXN0IHRvdWNoIGZsdXNoIHRvIHdlbGQgaW50byBvbmUgY29ubmVjdGVkIGFxdWFyaXVtISc7XG4gICAgICB0aGlzLmh1ZC5zZXRGZWVkYmFjayhtc2csICd3YXJuJyk7XG4gICAgICB0aGlzLnBsYXlTZngoJ2Vycm9yJyk7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogbXNnIH07XG4gICAgfVxuICAgIGlmICghTnVtYmVyLmlzRmluaXRlKHZvbHVtZSkgfHwgIU51bWJlci5pc0Zpbml0ZShnbGFzc0FyZWEpIHx8IHZvbHVtZSA8PSAwIHx8IGdsYXNzQXJlYSA8PSAwKSB7XG4gICAgICBjb25zdCBtc2cgPSAnRW50ZXIgcG9zaXRpdmUgbnVtYmVycyBmb3IgYm90aCBWb2x1bWUgYW5kIEV4dGVyaW9yIEdsYXNzIEFyZWEuJztcbiAgICAgIHRoaXMuaHVkLnNldEZlZWRiYWNrKG1zZywgJ3dhcm4nKTtcbiAgICAgIHRoaXMucGxheVNmeCgnZXJyb3InKTtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiBtc2cgfTtcbiAgICB9XG5cbiAgICBjb25zdCB2b2xPayA9IE1hdGguYWJzKHZvbHVtZSAtIHRoaXMubWV0cmljcy50b3RhbFZvbHVtZSkgPCAwLjA1O1xuICAgIGNvbnN0IGdsYXNzT2sgPSBNYXRoLmFicyhnbGFzc0FyZWEgLSB0aGlzLm1ldHJpY3MuZXh0ZXJpb3JTdXJmYWNlQXJlYSkgPCAwLjA1O1xuXG4gICAgaWYgKHZvbE9rICYmIGdsYXNzT2spIHtcbiAgICAgIHRoaXMuc29sdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYWN0aXZlTW9kdWxlID0gbnVsbDtcbiAgICAgIHRoaXMuc2NlbmUzZC5zZXRBY3RpdmVNb2R1bGUobnVsbCwgMCk7XG4gICAgICBpZiAodGhpcy54cmF5TW9kZSkge1xuICAgICAgICB0aGlzLnhyYXlNb2RlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc2NlbmUzZC5zZXRYcmF5TW9kZShmYWxzZSk7XG4gICAgICAgIHRoaXMuaHVkLnNldFhyYXlBY3RpdmUoZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICAvLyBBd2FyZCAxLTMgc3RhcnMgYmFzZWQgb24gYWNjdXJhY3ksIGF2b2lkaW5nIHdhc3RlZCBpbnRlcm5hbCBzZWFtIGdsYXNzLCBhbmQgY2xpZW50IHBhdGllbmNlXG4gICAgICBjb25zdCBwYXRpZW5jZVBjdCA9ICh0aGlzLnBhdGllbmNlUmVtYWluaW5nIC8gdGhpcy5jdXJyZW50TGV2ZWwucGF0aWVuY2VTZWNvbmRzKSAqIDEwMDtcbiAgICAgIGxldCBzdGFycyA9IDM7XG4gICAgICBpZiAodGhpcy53YXN0ZWRHbGFzc01pc3Rha2UgfHwgdGhpcy5taXN0YWtlc0NvdW50ID49IDEgfHwgcGF0aWVuY2VQY3QgPCA1NSkgc3RhcnMgPSAyO1xuICAgICAgaWYgKHRoaXMubWlzdGFrZXNDb3VudCA+PSAzIHx8IHBhdGllbmNlUGN0IDwgMjUpIHN0YXJzID0gMTtcbiAgICAgIHRoaXMuc3RhcnNFYXJuZWQgPSBzdGFycztcblxuICAgICAgY29uc3QgZWFybmVkU2NvcmUgPSBNYXRoLnJvdW5kKHN0YXJzICogMzAwICsgcGF0aWVuY2VQY3QgKiAzKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkU2NvcmU7XG5cbiAgICAgIGNvbnN0IHByZXYgPSB0aGlzLnNhdmUubGV2ZWxzW3RoaXMuY3VycmVudExldmVsLmlkXTtcbiAgICAgIHRoaXMuc2F2ZS5sZXZlbHNbdGhpcy5jdXJyZW50TGV2ZWwuaWRdID0ge1xuICAgICAgICBzdGFyczogTWF0aC5tYXgocHJldj8uc3RhcnMgPz8gMCwgc3RhcnMpLFxuICAgICAgICBiZXN0U2NvcmU6IE1hdGgubWF4KHByZXY/LmJlc3RTY29yZSA/PyAwLCBlYXJuZWRTY29yZSksXG4gICAgICB9O1xuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heChcbiAgICAgICAgdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwsXG4gICAgICAgIE1hdGgubWluKEVYSElCSVRfTEVWRUxTLmxlbmd0aCwgdGhpcy5jdXJyZW50TGV2ZWwuaWQgKyAxKSxcbiAgICAgICk7XG4gICAgICB0aGlzLnNhdmUudG90YWxTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG5cbiAgICAgIHRoaXMuaHVkLnNldEZlZWRiYWNrKCdTcGVjIEFwcHJvdmVkISBGaWxsaW5nIGV4aGliaXQgd2l0aCByZWVmIHdhdGVyICYgZmlzaFx1MjAyNicsICdzdWNjZXNzJyk7XG4gICAgICB0aGlzLnNjZW5lM2QudHJpZ2dlckV4aGliaXRGaWxsKGZhbHNlKTtcbiAgICAgIHRoaXMucGxheVNmeCgnd2F0ZXInKTtcbiAgICAgIHRoaXMucmV2aWV3RGVsYXlUaW1lciA9IDEuNjU7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgcmV0dXJuIHsgb2s6IHRydWUsIHJlYXNvbjogJ1NwZWMgYXBwcm92ZWQhJyB9O1xuICAgIH1cblxuICAgIC8vIFdyb25nIGNhbGN1bGF0aW9uIFx1MjAxNCBnaXZlIHNtYXJ0IGVkdWNhdGlvbmFsIGZlZWRiYWNrIVxuICAgIHRoaXMubWlzdGFrZXNDb3VudCArPSAxO1xuICAgIHRoaXMucGF0aWVuY2VSZW1haW5pbmcgPSBNYXRoLm1heCg1LCB0aGlzLnBhdGllbmNlUmVtYWluaW5nIC0gdGhpcy5jdXJyZW50TGV2ZWwucGF0aWVuY2VTZWNvbmRzICogMC4xNCk7XG4gICAgdGhpcy5odWQudXBkYXRlUGF0aWVuY2UoKHRoaXMucGF0aWVuY2VSZW1haW5pbmcgLyB0aGlzLmN1cnJlbnRMZXZlbC5wYXRpZW5jZVNlY29uZHMpICogMTAwKTtcbiAgICB0aGlzLnBsYXlTZngoJ2Vycm9yJyk7XG5cbiAgICBsZXQgcmVhc29uID0gJyc7XG4gICAgY29uc3QgY291bnRlZEludGVybmFsQm90aFNpZGVzID1cbiAgICAgIHRoaXMubWV0cmljcy50b3RhbFNlYW1BcmVhID4gMCAmJiBNYXRoLmFicyhnbGFzc0FyZWEgLSB0aGlzLm1ldHJpY3MucmF3U3VyZmFjZUFyZWEpIDwgMC4wNTtcbiAgICBjb25zdCBjb3VudGVkSW50ZXJuYWxPbmVTaWRlID1cbiAgICAgIHRoaXMubWV0cmljcy50b3RhbFNlYW1BcmVhID4gMCAmJlxuICAgICAgTWF0aC5hYnMoZ2xhc3NBcmVhIC0gKHRoaXMubWV0cmljcy5yYXdTdXJmYWNlQXJlYSAtIHRoaXMubWV0cmljcy50b3RhbFNlYW1BcmVhKSkgPCAwLjA1O1xuXG4gICAgaWYgKCF2b2xPayAmJiAhZ2xhc3NPaykge1xuICAgICAgcmVhc29uID0gYENoZWNrIGJvdGggdmFsdWVzOiBzdW0gQmFzZVx1MDBEN0hlaWdodCBmb3IgVm9sdW1lLCBhbmQgc3VidHJhY3QgMlx1MDBENyB3ZWxkZWQgc2VhbXMgZm9yIEV4dGVyaW9yIEdsYXNzLmA7XG4gICAgfSBlbHNlIGlmICghdm9sT2spIHtcbiAgICAgIHJlYXNvbiA9XG4gICAgICAgIHZvbHVtZSA+IHRoaXMubWV0cmljcy50b3RhbFZvbHVtZVxuICAgICAgICAgID8gYFdhdGVyIFZvbHVtZSAoJHt2b2x1bWV9IG1cdTAwQjMpIGlzIHRvbyBoaWdoIFx1MjAxNCByZW1lbWJlciByaWdodCB0cmlhbmdsZXMgdXNlIFx1MDBCRCBcdTAwRDcgYmFzZSBcdTAwRDcgaGVpZ2h0IWBcbiAgICAgICAgICA6IGBXYXRlciBWb2x1bWUgKCR7dm9sdW1lfSBtXHUwMEIzKSBpcyB0b28gbG93IFx1MjAxNCBzdW0gKEJhc2UgQXJlYSBcdTAwRDcgSGVpZ2h0KSBmb3IgZXZlcnkgc2VjdGlvbi5gO1xuICAgIH0gZWxzZSBpZiAoY291bnRlZEludGVybmFsQm90aFNpZGVzKSB7XG4gICAgICB0aGlzLndhc3RlZEdsYXNzTWlzdGFrZSA9IHRydWU7XG4gICAgICByZWFzb24gPSBgT3ZlciBnbGFzcyBidWRnZXQhIFlvdSBjb3VudGVkIHRoZSBoaWRkZW4gaW50ZXJuYWwgd2VsZGVkIHdhbGxzICgrJHt0aGlzLm1ldHJpY3MudG90YWxTZWFtQXJlYSAqIDJ9IG1cdTAwQjIgd2FzdGVkKS4gVG9nZ2xlIFgtUkFZIFNFQU1TIGFuZCBzdWJ0cmFjdCBCT1RIIHNpZGVzIG9mIGVhY2ggcmVkIHdhbGwhYDtcbiAgICB9IGVsc2UgaWYgKGNvdW50ZWRJbnRlcm5hbE9uZVNpZGUpIHtcbiAgICAgIHRoaXMud2FzdGVkR2xhc3NNaXN0YWtlID0gdHJ1ZTtcbiAgICAgIHJlYXNvbiA9IGBBbG1vc3QhIEVhY2ggd2VsZGVkIHNlYW0gcmVtb3ZlcyBUV08gdG91Y2hpbmcgd2FsbHMgKG9uZSBmcm9tIGVhY2ggcHJpc20pLiBTdWJ0cmFjdCAyIFx1MDBENyAke3RoaXMubWV0cmljcy50b3RhbFNlYW1BcmVhfSA9ICR7dGhpcy5tZXRyaWNzLnRvdGFsU2VhbUFyZWEgKiAyfSBtXHUwMEIyIWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHJlYXNvbiA9XG4gICAgICAgIGdsYXNzQXJlYSA+IHRoaXMubWV0cmljcy5leHRlcmlvclN1cmZhY2VBcmVhXG4gICAgICAgICAgPyBgRXh0ZXJpb3IgR2xhc3MgKCR7Z2xhc3NBcmVhfSBtXHUwMEIyKSBpcyB0b28gaGlnaCBcdTIwMTQgY2hlY2sgWC1SQVkgU0VBTVMgc28geW91IGRvbid0IHBheSBmb3IgaGlkZGVuIGludGVyaW9yIHdhbGxzIWBcbiAgICAgICAgICA6IGBFeHRlcmlvciBHbGFzcyAoJHtnbGFzc0FyZWF9IG1cdTAwQjIpIGlzIHRvbyBsb3cgXHUyMDE0IGluY2x1ZGUgdG9wLCBib3R0b20sIGFuZCBhbGwgb3V0ZXIgc2lkZSBwYW5lbHMhYDtcbiAgICB9XG5cbiAgICB0aGlzLmh1ZC5zZXRGZWVkYmFjayhyZWFzb24sIGNvdW50ZWRJbnRlcm5hbEJvdGhTaWRlcyB8fCBjb3VudGVkSW50ZXJuYWxPbmVTaWRlID8gJ2Vycm9yJyA6ICd3YXJuJyk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbiB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVBbmRTeW5jKCk6IHZvaWQge1xuICAgIHRoaXMubWV0cmljcyA9IGNvbXB1dGVDb21wb3NpdGVNZXRyaWNzKHRoaXMucGxhY2VkUHJpc21zKTtcbiAgICB0aGlzLnNjZW5lM2Quc3luY1BsYWNlZFByaXNtcyh0aGlzLnBsYWNlZFByaXNtcywgdGhpcy5tZXRyaWNzKTtcbiAgICB0aGlzLnJlZnJlc2hIdWRXb3Jrc3BhY2UoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSHVkV29ya3NwYWNlKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkLnVwZGF0ZVdvcmtzcGFjZShcbiAgICAgIHRoaXMuY3VycmVudExldmVsLFxuICAgICAgdGhpcy5wbGFjZWRQcmlzbXMsXG4gICAgICB0aGlzLmFjdGl2ZU1vZHVsZSxcbiAgICAgIHRoaXMuYWN0aXZlUm90LFxuICAgICAgdGhpcy5zZWxlY3RlZFBsYWNlZElkLFxuICAgICAgdGhpcy5tZXRyaWNzLFxuICAgICAgdGhpcy5ob3Zlck1zZyxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHRhZyA9IChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCB8IG51bGwpPy50YWdOYW1lO1xuICAgICAgaWYgKHRhZyA9PT0gJ0lOUFVUJyB8fCB0YWcgPT09ICdURVhUQVJFQScpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgY29uc3Qgdm9sID0gTnVtYmVyKChkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5wdXQtdm9sdW1lJykgYXMgSFRNTElucHV0RWxlbWVudCk/LnZhbHVlKTtcbiAgICAgICAgICBjb25zdCBnbGFzcyA9IE51bWJlcigoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2lucHV0LWdsYXNzJykgYXMgSFRNTElucHV0RWxlbWVudCk/LnZhbHVlKTtcbiAgICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgICAgdGhpcy5zdWJtaXRWYWx1ZXModm9sLCBnbGFzcyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnVubG9ja0F1ZGlvKCk7XG4gICAgICAgIHRoaXMucm90YXRlQWN0aXZlTW9kdWxlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgdGhpcy5zY2VuZTNkLnJvdGF0ZUNhbWVyYUJ5KC1NYXRoLlBJIC8gMTYpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICB0aGlzLnNjZW5lM2Qucm90YXRlQ2FtZXJhQnkoTWF0aC5QSSAvIDE2KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICd4JyB8fCBlLmtleSA9PT0gJ1gnKSB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy50b2dnbGVYcmF5KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZHVsZSA9IG51bGw7XG4gICAgICAgIHRoaXMuc2NlbmUzZC5zZXRBY3RpdmVNb2R1bGUobnVsbCwgMCk7XG4gICAgICAgIHRoaXMucmVmcmVzaEh1ZFdvcmtzcGFjZSgpO1xuICAgICAgfSBlbHNlIGlmICgoZS5rZXkgPT09ICdEZWxldGUnIHx8IGUua2V5ID09PSAnQmFja3NwYWNlJykgJiYgdGhpcy5zZWxlY3RlZFBsYWNlZElkKSB7XG4gICAgICAgIHRoaXMudW5sb2NrQXVkaW8oKTtcbiAgICAgICAgdGhpcy5yZW1vdmVQbGFjZWQodGhpcy5zZWxlY3RlZFBsYWNlZElkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuc29sdmVkKSB7XG4gICAgICB0aGlzLnBhdGllbmNlUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5wYXRpZW5jZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGNvbnN0IHBjdCA9ICh0aGlzLnBhdGllbmNlUmVtYWluaW5nIC8gdGhpcy5jdXJyZW50TGV2ZWwucGF0aWVuY2VTZWNvbmRzKSAqIDEwMDtcbiAgICAgIHRoaXMuaHVkLnVwZGF0ZVBhdGllbmNlKHBjdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc29sdmVkICYmIHRoaXMucmV2aWV3RGVsYXlUaW1lciA+IDApIHtcbiAgICAgIHRoaXMucmV2aWV3RGVsYXlUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnJldmlld0RlbGF5VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdyZXZpZXcnO1xuICAgICAgICBjb25zdCBwYXRpZW5jZVBjdCA9ICh0aGlzLnBhdGllbmNlUmVtYWluaW5nIC8gdGhpcy5jdXJyZW50TGV2ZWwucGF0aWVuY2VTZWNvbmRzKSAqIDEwMDtcbiAgICAgICAgY29uc3QgaGFzTmV4dCA9XG4gICAgICAgICAgRVhISUJJVF9MRVZFTFMuZmluZEluZGV4KChsKSA9PiBsLmlkID09PSB0aGlzLmN1cnJlbnRMZXZlbC5pZCkgPCBFWEhJQklUX0xFVkVMUy5sZW5ndGggLSAxO1xuICAgICAgICBjb25zdCBlYXJuZWRTY29yZSA9IE1hdGgucm91bmQodGhpcy5zdGFyc0Vhcm5lZCAqIDMwMCArIHBhdGllbmNlUGN0ICogMyk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dSZXZpZXcoXG4gICAgICAgICAgdGhpcy5jdXJyZW50TGV2ZWwsXG4gICAgICAgICAgdGhpcy5zdGFyc0Vhcm5lZCxcbiAgICAgICAgICBlYXJuZWRTY29yZSxcbiAgICAgICAgICB0aGlzLm1ldHJpY3MsXG4gICAgICAgICAgcGF0aWVuY2VQY3QsXG4gICAgICAgICAgaGFzTmV4dCxcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5odWQuc2V0U2NyZWVuKCdyZXZpZXcnKTtcbiAgICAgICAgdGhpcy5wbGF5U2Z4KCdzdGFyJyk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgY29uc3QgdGljayA9ICh0aW1lOiBudW1iZXIpID0+IHtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgICB0aGlzLnRpbWVyLnVwZGF0ZSh0aW1lKTtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4odGhpcy50aW1lci5nZXREZWx0YSgpLCAwLjA1KTtcblxuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB0aGlzLnNjZW5lM2QudXBkYXRlKGR0KTtcblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5odWQudXBkYXRlUHJvamVjdGVkTGFiZWxzKHRoaXMuc2NlbmUzZC5nZXRQcm9qZWN0ZWRMYWJlbHMoKSk7XG4gICAgICB9XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICBjb25zdCBwYXRpZW5jZVBjdCA9IE1hdGgucm91bmQoKHRoaXMucGF0aWVuY2VSZW1haW5pbmcgLyB0aGlzLmN1cnJlbnRMZXZlbC5wYXRpZW5jZVNlY29uZHMpICogMTAwKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgxLCAzIC0gdGhpcy5taXN0YWtlc0NvdW50KSxcbiAgICAgIGxldmVsSWQ6IHRoaXMuY3VycmVudExldmVsLmlkLFxuICAgICAgbGV2ZWxOYW1lOiB0aGlzLmN1cnJlbnRMZXZlbC5uYW1lLFxuICAgICAgcGxhY2VkQ291bnQ6IHRoaXMucGxhY2VkUHJpc21zLmxlbmd0aCxcbiAgICAgIHJlcXVpcmVkQ291bnQ6IHRoaXMuY3VycmVudExldmVsLm1vZHVsZXMubGVuZ3RoLFxuICAgICAgaXNDb25uZWN0ZWQ6IHRoaXMubWV0cmljcy5pc0Nvbm5lY3RlZCxcbiAgICAgIHhyYXlNb2RlOiB0aGlzLnhyYXlNb2RlLFxuICAgICAgcGF0aWVuY2VQY3QsXG4gICAgICB0b3RhbFZvbHVtZTogdGhpcy5tZXRyaWNzLnRvdGFsVm9sdW1lLFxuICAgICAgZXh0ZXJpb3JTdXJmYWNlQXJlYTogdGhpcy5tZXRyaWNzLmV4dGVyaW9yU3VyZmFjZUFyZWEsXG4gICAgICByYXdTdXJmYWNlQXJlYTogdGhpcy5tZXRyaWNzLnJhd1N1cmZhY2VBcmVhLFxuICAgICAgdG90YWxTZWFtQXJlYTogdGhpcy5tZXRyaWNzLnRvdGFsU2VhbUFyZWEsXG4gICAgICBzZWFtQ291bnQ6IHRoaXMubWV0cmljcy5zZWFtcy5sZW5ndGgsXG4gICAgICBzdGFyc0Vhcm5lZDogdGhpcy5zdGFyc0Vhcm5lZCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuc2NlbmUzZC5jYW1lcmEucG9zaXRpb24ueCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5zY2VuZTNkLmNhbWVyYS5wb3NpdGlvbi55ICogMTAwKSAvIDEwMCxcbiAgICAgICAgejogTWF0aC5yb3VuZCh0aGlzLnNjZW5lM2QuY2FtZXJhLnBvc2l0aW9uLnogKiAxMDApIC8gMTAwLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBsZXZlbElkOiAxLFxuICAgICAgICBsZXZlbE5hbWU6IEVYSElCSVRfTEVWRUxTWzBdLm5hbWUsXG4gICAgICAgIHBsYWNlZENvdW50OiAwLFxuICAgICAgICByZXF1aXJlZENvdW50OiBFWEhJQklUX0xFVkVMU1swXS5tb2R1bGVzLmxlbmd0aCxcbiAgICAgICAgaXNDb25uZWN0ZWQ6IGZhbHNlLFxuICAgICAgICB4cmF5TW9kZTogZmFsc2UsXG4gICAgICAgIHBhdGllbmNlUGN0OiAxMDAsXG4gICAgICAgIHRvdGFsVm9sdW1lOiAwLFxuICAgICAgICBleHRlcmlvclN1cmZhY2VBcmVhOiAwLFxuICAgICAgICByYXdTdXJmYWNlQXJlYTogMCxcbiAgICAgICAgdG90YWxTZWFtQXJlYTogMCxcbiAgICAgICAgc2VhbUNvdW50OiAwLFxuICAgICAgICBzdGFyc0Vhcm5lZDogMCxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAsIHo6IDAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgICAgdGhpcy5zY2VuZTNkLnVwZGF0ZShkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRMZXZlbDogKGlkPzogbnVtYmVyKSA9PiB0aGlzLnN0YXJ0TGV2ZWwoaWQgPz8gMSksXG4gICAgICB0b2dnbGVYcmF5OiAoKSA9PiB0aGlzLnRvZ2dsZVhyYXkoKSxcbiAgICAgIGF1dG9QbGFjZUJsdWVwcmludDogKCkgPT4gdGhpcy5hdXRvUGxhY2VCbHVlcHJpbnQoKSxcbiAgICAgIHN1Ym1pdFZhbHVlczogKHZvbDogbnVtYmVyLCBnbGFzczogbnVtYmVyKSA9PiB0aGlzLnN1Ym1pdFZhbHVlcyh2b2wsIGdsYXNzKSxcbiAgICB9O1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB0aGlzLnNjZW5lM2QuZGlzcG9zZSgpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgaWYgKCFjYW52YXMgfHwgIXVpUm9vdCkgcmV0dXJuO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUmVlZlRhbmtHYW1lKGNhbnZhcywgdWlSb290KTtcbiAgYXdhaXQgZ2FtZS5pbml0KCk7XG59XG5cbmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBFeGhpYml0TGV2ZWwgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEVYSElCSVRfTEVWRUxTOiBFeGhpYml0TGV2ZWxbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdDb3JhbCBDb3ZlIENvcm5lcicsXG4gICAgY2xpZW50TmFtZTogJ0RyLiBNYXJpbmEgVmFuY2UnLFxuICAgIGJyaWVmOiAnV2VsZCB0d28gcmVjdGFuZ3VsYXIgcmVlZiB0YW5rcyBpbnRvIGFuIEwtc2hhcGUgYXJvdW5kIHRoZSBjZW50cmFsIGNvbmNyZXRlIHBpbGxhci4nLFxuICAgIGdyaWRXaWR0aDogMTAsXG4gICAgZ3JpZERlcHRoOiA4LFxuICAgIHBpbGxhcnM6IFt7IGd4OiA1LCBnejogNCwgd2lkdGg6IDIsIGRlcHRoOiAyLCBoZWlnaHQ6IDMuNCB9XSxcbiAgICBtb2R1bGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnTDFfQScsXG4gICAgICAgIGxhYmVsOiAnTWFpbiBSZWVmIEJheScsXG4gICAgICAgIGtpbmQ6ICdyZWN0JyxcbiAgICAgICAgd2lkdGg6IDQsXG4gICAgICAgIGRlcHRoOiAyLFxuICAgICAgICBoZWlnaHQ6IDIsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzM4YmRmOCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0wxX0InLFxuICAgICAgICBsYWJlbDogJ1NpZGUgTGFnb29uJyxcbiAgICAgICAga2luZDogJ3JlY3QnLFxuICAgICAgICB3aWR0aDogMixcbiAgICAgICAgZGVwdGg6IDMsXG4gICAgICAgIGhlaWdodDogMixcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMjJkM2VlJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICAvLyBMMV9BIGF0ICgzLDIpIC0+IHg6WzMuLjddLCB6OlsyLi40XVxuICAgIC8vIEwxX0IgYXQgKDMsNCkgLT4geDpbMy4uNV0sIHo6WzQuLjddXG4gICAgLy8gU2hhcmVkIHNlYW06IHg6WzMuLjVdIGF0IHo9NCwgbGVuPTIsIGg9MiA9PiA0IG1cdTAwQjIgKDIgc2lkZXMgPSA4IG1cdTAwQjIgc2F2ZWQpXG4gICAgLy8gUGlsbGFyIGF0ICg1LDQpIC0+IHg6WzUuLjddLCB6Ols0Li42XSB0dWNrcyByaWdodCBpbnRvIHRoZSBMLWNvcm5lciFcbiAgICBzdWdnZXN0ZWRQbGFjZW1lbnRzOiBbXG4gICAgICB7IG1vZHVsZUlkOiAnTDFfQScsIGd4OiAzLCBnejogMiwgcm90OiAwIH0sXG4gICAgICB7IG1vZHVsZUlkOiAnTDFfQicsIGd4OiAzLCBnejogNCwgcm90OiAwIH0sXG4gICAgXSxcbiAgICBwYXRpZW5jZVNlY29uZHM6IDI0MCxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIG5hbWU6ICdSZWVmIFdlZGdlIEdhbGxlcnknLFxuICAgIGNsaWVudE5hbWU6ICdDdXJhdG9yIExlbyBDaGVuJyxcbiAgICBicmllZjogJ0NvbWJpbmUgYSByZWN0YW5ndWxhciB2aWV3aW5nIGhhbGwgd2l0aCBhIDMtNC01IHJpZ2h0LXRyaWFuZ3VsYXIgcHJpc20gbm9zZSBhcm91bmQgdGhlIHBpbGxhci4nLFxuICAgIGdyaWRXaWR0aDogMTAsXG4gICAgZ3JpZERlcHRoOiA4LFxuICAgIHBpbGxhcnM6IFt7IGd4OiA2LCBnejogNCwgd2lkdGg6IDIsIGRlcHRoOiAyLCBoZWlnaHQ6IDMuNCB9XSxcbiAgICBtb2R1bGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnTDJfQScsXG4gICAgICAgIGxhYmVsOiAnVmlld2luZyBIYWxsJyxcbiAgICAgICAga2luZDogJ3JlY3QnLFxuICAgICAgICB3aWR0aDogNCxcbiAgICAgICAgZGVwdGg6IDMsXG4gICAgICAgIGhlaWdodDogMixcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMzhiZGY4JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnTDJfQicsXG4gICAgICAgIGxhYmVsOiAnVHJpYW5ndWxhciBCb3cnLFxuICAgICAgICBraW5kOiAndHJpJyxcbiAgICAgICAgd2lkdGg6IDMsXG4gICAgICAgIGRlcHRoOiA0LFxuICAgICAgICBoZWlnaHQ6IDIsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzM0ZDM5OScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgLy8gTDJfQSBhdCAoMiwzKSAtPiB4OlsyLi42XSwgejpbMy4uNl1cbiAgICAvLyBMMl9CIGF0ICg2LDMpIHJvdD0yNzA/IExldCdzIGNoZWNrOlxuICAgIC8vIEZvciB0cmkgKHc9MywgZD00KSBsb2NhbDogKDAsMCksICgzLDApLCAoMCw0KS5cbiAgICAvLyBXaXRoIHJvdD0wIGF0ICgyLDApPyBObywgbGV0J3MgcGxhY2UgTDJfQiBhdCAoNiwgNCkgcm90PTE4MCAtPiAoNiw0KSwgKDMsNCksICg2LDApPyBUaGF0IG92ZXJsYXBzIVxuICAgIC8vIExldCdzIGNoZWNrIGV4YWN0IGNvb3JkaW5hdGVzOlxuICAgIC8vIEwyX0EgYXQgKDIsIDQpIHJvdD0wIC0+IHg6WzIuLjZdLCB6Ols0Li43XSAod2lkdGggNCBhbG9uZyBYLCBkZXB0aCAzIGFsb25nIFopLlxuICAgIC8vIEwyX0IgYXQgKDIsIDQpIHJvdD05MCAtPiB0cmFuc2Zvcm1Qb2ludDogKGd4ICsgbHosIGd6IC0gbHgpOlxuICAgIC8vICAgKDAsMCktPigyLDQpLCAoMywwKS0+KDIsMSksICgwLDQpLT4oNiw0KS5cbiAgICAvLyAgIExlZ3M6IHg6WzIuLjZdIGF0IHo9NCAobGVuIDQsIGZsdXNoIHdpdGggTDJfQSdzIHRvcCBlZGdlISkgYW5kIHo6WzEuLjRdIGF0IHg9MiAobGVuIDMpIVxuICAgIC8vICAgSHlwb3RlbnVzZTogKDIsMSkgdG8gKDYsNCksIGxlbiA1ISBDb21wbGV0ZWx5IGF2b2lkcyBwaWxsYXIgYXQgKDYsNCktKDgsNikhXG4gICAgc3VnZ2VzdGVkUGxhY2VtZW50czogW1xuICAgICAgeyBtb2R1bGVJZDogJ0wyX0EnLCBneDogMiwgZ3o6IDQsIHJvdDogMCB9LFxuICAgICAgeyBtb2R1bGVJZDogJ0wyX0InLCBneDogMiwgZ3o6IDQsIHJvdDogOTAgfSxcbiAgICBdLFxuICAgIHBhdGllbmNlU2Vjb25kczogMjYwLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgbmFtZTogJ1R3aW4tUGlsbGFyIEF0b2xsJyxcbiAgICBjbGllbnROYW1lOiAnRGlyZWN0b3IgU29maWEgUGF0ZWwnLFxuICAgIGJyaWVmOiAnV2VhdmUgdGhyZWUgcHJpc20gc2VjdGlvbnMgYmV0d2VlbiB0d28gc3RydWN0dXJhbCBjb2x1bW5zLiBXYXRjaCBib3RoIGhpZGRlbiBpbnRlcm5hbCBzZWFtcyEnLFxuICAgIGdyaWRXaWR0aDogMTIsXG4gICAgZ3JpZERlcHRoOiAxMCxcbiAgICBwaWxsYXJzOiBbXG4gICAgICB7IGd4OiAyLCBnejogMiwgd2lkdGg6IDIsIGRlcHRoOiAyLCBoZWlnaHQ6IDMuOCB9LFxuICAgICAgeyBneDogOCwgZ3o6IDYsIHdpZHRoOiAyLCBkZXB0aDogMiwgaGVpZ2h0OiAzLjggfSxcbiAgICBdLFxuICAgIG1vZHVsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdMM19BJyxcbiAgICAgICAgbGFiZWw6ICdOb3J0aCBDaGFubmVsJyxcbiAgICAgICAga2luZDogJ3JlY3QnLFxuICAgICAgICB3aWR0aDogNCxcbiAgICAgICAgZGVwdGg6IDIsXG4gICAgICAgIGhlaWdodDogMyxcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMzhiZGY4JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnTDNfQicsXG4gICAgICAgIGxhYmVsOiAnQ2VudHJhbCBBdG9sbCcsXG4gICAgICAgIGtpbmQ6ICdyZWN0JyxcbiAgICAgICAgd2lkdGg6IDQsXG4gICAgICAgIGRlcHRoOiAzLFxuICAgICAgICBoZWlnaHQ6IDMsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzIyZDNlZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0wzX0MnLFxuICAgICAgICBsYWJlbDogJ0Vhc3QgUmVlZiBGaW4nLFxuICAgICAgICBraW5kOiAndHJpJyxcbiAgICAgICAgd2lkdGg6IDMsXG4gICAgICAgIGRlcHRoOiA0LFxuICAgICAgICBoZWlnaHQ6IDMsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzM0ZDM5OScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgLy8gTDNfQSBhdCAoNCwgMikgcm90PTAgLT4geDpbNC4uOF0sIHo6WzIuLjRdIChjbGVhciBvZiBwaWxsYXIgYXQgKDIsMiktKDQsNCkpXG4gICAgLy8gTDNfQiBhdCAoNCwgNCkgcm90PTAgLT4geDpbNC4uOF0sIHo6WzQuLjddICh3ZWxkcyB0byBMM19BIGFsb25nIHg6WzQuLjhdLCB6PTQgLT4gNHgzID0gMTIgbVx1MDBCMilcbiAgICAvLyBMM19DIGF0ICg4LCAyKSByb3Q9MCAtPiAoOCwyKSwgKDExLDIpLCAoOCw2KSAtPiB3ZWxkcyB0byBMM19BICh6OlsyLi40XSkgQU5EIEwzX0IgKHo6WzQuLjZdKSBhbG9uZyB4PTghXG4gICAgLy8gICBDbGVhciBvZiBwaWxsYXIgYXQgKDgsNiktKDEwLDgpISBUb3RhbCB3ZWxkZWQgc2VhbXMgYWxvbmcgeD04OiAyeDMgKyAyeDMgPSAxMiBtXHUwMEIyIVxuICAgIHN1Z2dlc3RlZFBsYWNlbWVudHM6IFtcbiAgICAgIHsgbW9kdWxlSWQ6ICdMM19BJywgZ3g6IDQsIGd6OiAyLCByb3Q6IDAgfSxcbiAgICAgIHsgbW9kdWxlSWQ6ICdMM19CJywgZ3g6IDQsIGd6OiA0LCByb3Q6IDAgfSxcbiAgICAgIHsgbW9kdWxlSWQ6ICdMM19DJywgZ3g6IDgsIGd6OiAyLCByb3Q6IDAgfSxcbiAgICBdLFxuICAgIHBhdGllbmNlU2Vjb25kczogMzAwLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgbmFtZTogJ1N0ZXBwZWQgS2VscCBUZXJyYWNlJyxcbiAgICBjbGllbnROYW1lOiAnTWFyaW5lIEJpb2xvZ2lzdCBLYWkgTGluJyxcbiAgICBicmllZjogJ05vdGljZSB0aGUgZGlmZmVyZW50IHRhbmsgaGVpZ2h0cyEgQSBzaG9ydGVyIHdlbGRlZCBzZWN0aW9uIGxlYXZlcyBhbiBleHBvc2VkIHVwcGVyIGdsYXNzIHN0cmlwLicsXG4gICAgZ3JpZFdpZHRoOiAxMixcbiAgICBncmlkRGVwdGg6IDEwLFxuICAgIHBpbGxhcnM6IFtcbiAgICAgIHsgZ3g6IDIsIGd6OiA1LCB3aWR0aDogMiwgZGVwdGg6IDIsIGhlaWdodDogMy44IH0sXG4gICAgICB7IGd4OiA4LCBnejogMiwgd2lkdGg6IDIsIGRlcHRoOiAyLCBoZWlnaHQ6IDMuOCB9LFxuICAgIF0sXG4gICAgbW9kdWxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ0w0X0EnLFxuICAgICAgICBsYWJlbDogJ0RlZXAgS2VscCBUb3dlcicsXG4gICAgICAgIGtpbmQ6ICdyZWN0JyxcbiAgICAgICAgd2lkdGg6IDQsXG4gICAgICAgIGRlcHRoOiAzLFxuICAgICAgICBoZWlnaHQ6IDMsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzBlYTVlOScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0w0X0InLFxuICAgICAgICBsYWJlbDogJ1NoYWxsb3cgQ29yYWwgU2hlbGYnLFxuICAgICAgICBraW5kOiAncmVjdCcsXG4gICAgICAgIHdpZHRoOiA0LFxuICAgICAgICBkZXB0aDogMixcbiAgICAgICAgaGVpZ2h0OiAyLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyMyMmQzZWUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdMNF9DJyxcbiAgICAgICAgbGFiZWw6ICdTdW5saXQgV2VkZ2UnLFxuICAgICAgICBraW5kOiAndHJpJyxcbiAgICAgICAgd2lkdGg6IDMsXG4gICAgICAgIGRlcHRoOiA0LFxuICAgICAgICBoZWlnaHQ6IDIsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzM0ZDM5OScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgLy8gTDRfQSBhdCAoNCwgMikgcm90PTAgLT4geDpbNC4uOF0sIHo6WzIuLjVdLCBoPTMgKGNsZWFyIG9mIHBpbGxhciAoOCwyKS0oMTAsNCkgYW5kICgyLDUpLSg0LDcpKVxuICAgIC8vIEw0X0IgYXQgKDQsIDUpIHJvdD0wIC0+IHg6WzQuLjhdLCB6Ols1Li43XSwgaD0yICh3ZWxkcyB0byBMNF9BIGFsb25nIHg6WzQuLjhdLCB6PTUsIG1pbkg9MiA9PiA4IG1cdTAwQjIpXG4gICAgLy8gTDRfQyBhdCAoOCwgNykgcm90PTI3MCAtPiB0cmFuc2Zvcm1Qb2ludCAoZ3ggLSBseiwgZ3ogKyBseCk6XG4gICAgLy8gICB3YWl0IHJvdD0yNzA6ICgwLDApLT4oOCw3KSwgKDMsMCktPig4LDEwKSwgKDAsNCktPig0LDcpLlxuICAgIC8vICAgTm8sIGxldCdzIHB1dCBMNF9DIGF0ICg4LCA0KSByb3Q9MCAtPiAoOCw0KSwoMTEsNCksKDgsOCk/XG4gICAgLy8gICBDaGVjazogeDpbOC4uMTFdLCB6Ols0Li44XS4gUGlsbGFyIGlzIGF0ICg4LDIpLSgxMCw0KSAtPiB0b3VjaGVzIHo9NCwgbm8gb3ZlcmxhcCFcbiAgICAvLyAgIEFuZCBhbG9uZyB4PTgsIHo6WzQuLjVdIHRvdWNoZXMgTDRfQSAoMW0gKiBtaW4oMywyKSA9IDJtXHUwMEIyKSwgejpbNS4uN10gdG91Y2hlcyBMNF9CICgybSAqIDIgPSA0bVx1MDBCMikuXG4gICAgLy8gICBMZXQncyBtYWtlIGl0IGV2ZW4gY2xlYW5lcjogTDRfQyBhdCAoNCwgNykgcm90PTI3MD8gTm8sIHJvdD0wIGF0ICg4LCA0KSB0b3VjaGVzIHg9OCBjbGVhbmx5IVxuICAgIC8vICAgRXZlbiBjbGVhbmVyOiBMNF9DIGF0ICg4LCA1KSByb3Q9OTA/IFdhaXQ6IHJvdD05MCBhdCAoNCwgMikgLT4gKDQsMiksICg0LC0xKSBvdXQuXG4gICAgLy8gICBXaGF0IGFib3V0IEw0X0MgYXQgKDgsIDQpIHJvdD0wOiB2ZXJ0aWNlcyAoOCw0KSwgKDExLDQpLCAoOCw4KS4gQWxsIGluc2lkZSAxMngxMCFcbiAgICAvLyAgIEVkZ2VzOiAoOCw0KS0oOCw4KSBsZW5ndGggNCBhbG9uZyB4PTggLT4gb3ZlcmxhcHMgTDRfQSBvbiB6Ols0Li41XSAoMW0pIGFuZCBMNF9CIG9uIHo6WzUuLjddICgybSkuXG4gICAgLy8gICBMZXQncyB2ZXJpZnk6IDFtICogMm0gPSAyIG1cdTAwQjIgYW5kIDJtICogMm0gPSA0IG1cdTAwQjIgXHUyMDE0IGJvdGggZXhhY3QgaW50ZWdlcnMhXG4gICAgc3VnZ2VzdGVkUGxhY2VtZW50czogW1xuICAgICAgeyBtb2R1bGVJZDogJ0w0X0EnLCBneDogNCwgZ3o6IDIsIHJvdDogMCB9LFxuICAgICAgeyBtb2R1bGVJZDogJ0w0X0InLCBneDogNCwgZ3o6IDUsIHJvdDogMCB9LFxuICAgICAgeyBtb2R1bGVJZDogJ0w0X0MnLCBneDogOCwgZ3o6IDQsIHJvdDogMCB9LFxuICAgIF0sXG4gICAgcGF0aWVuY2VTZWNvbmRzOiAzMjAsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBuYW1lOiAnR3JhbmQgT2NlYW5hcml1bScsXG4gICAgY2xpZW50TmFtZTogJ0NoaWVmIEFyY2hpdGVjdCBFbGVuYSBCcm9va3MnLFxuICAgIGJyaWVmOiAnT3VyIGZsYWdzaGlwIDQtc2VjdGlvbiBjb21wb3NpdGUgZXhoaWJpdCB3ZWF2aW5nIGFyb3VuZCB0aHJlZSBzdHJ1Y3R1cmFsIHBpbGxhcnMuIFVzZSBYLVJheSB0byBhdWRpdCBldmVyeSB3ZWxkZWQgd2FsbCEnLFxuICAgIGdyaWRXaWR0aDogMTQsXG4gICAgZ3JpZERlcHRoOiAxMCxcbiAgICBwaWxsYXJzOiBbXG4gICAgICB7IGd4OiAyLCBnejogMiwgd2lkdGg6IDIsIGRlcHRoOiAyLCBoZWlnaHQ6IDQuMCB9LFxuICAgICAgeyBneDogMTAsIGd6OiAyLCB3aWR0aDogMiwgZGVwdGg6IDIsIGhlaWdodDogNC4wIH0sXG4gICAgICB7IGd4OiA2LCBnejogNywgd2lkdGg6IDIsIGRlcHRoOiAyLCBoZWlnaHQ6IDQuMCB9LFxuICAgIF0sXG4gICAgbW9kdWxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ0w1X0EnLFxuICAgICAgICBsYWJlbDogJ1dlc3QgU2FuY3R1YXJ5JyxcbiAgICAgICAga2luZDogJ3JlY3QnLFxuICAgICAgICB3aWR0aDogMyxcbiAgICAgICAgZGVwdGg6IDMsXG4gICAgICAgIGhlaWdodDogMyxcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMGVhNWU5JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnTDVfQicsXG4gICAgICAgIGxhYmVsOiAnRWFzdCBTYW5jdHVhcnknLFxuICAgICAgICBraW5kOiAncmVjdCcsXG4gICAgICAgIHdpZHRoOiAzLFxuICAgICAgICBkZXB0aDogMyxcbiAgICAgICAgaGVpZ2h0OiAyLFxuICAgICAgICBhY2NlbnRDb2xvcjogJyMyMmQzZWUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdMNV9DJyxcbiAgICAgICAgbGFiZWw6ICdXZXN0IFJlZWYgV2luZycsXG4gICAgICAgIGtpbmQ6ICd0cmknLFxuICAgICAgICB3aWR0aDogMyxcbiAgICAgICAgZGVwdGg6IDQsXG4gICAgICAgIGhlaWdodDogMyxcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMzRkMzk5JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnTDVfRCcsXG4gICAgICAgIGxhYmVsOiAnRWFzdCBSZWVmIFdpbmcnLFxuICAgICAgICBraW5kOiAndHJpJyxcbiAgICAgICAgd2lkdGg6IDMsXG4gICAgICAgIGRlcHRoOiA0LFxuICAgICAgICBoZWlnaHQ6IDIsXG4gICAgICAgIGFjY2VudENvbG9yOiAnIzJkZDRiZicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgLy8gTDVfQSBhdCAoNCwgMykgLT4geDpbNC4uN10sIHo6WzMuLjZdLCBoPTNcbiAgICAvLyBMNV9CIGF0ICg3LCAzKSAtPiB4Ols3Li4xMF0sIHo6WzMuLjZdLCBoPTIgKHdlbGRzIHRvIEw1X0EgYWxvbmcgeD03LCB6OlszLi42XSwgaD0yID0+IDYgbVx1MDBCMilcbiAgICAvLyBMNV9DIGF0ICg0LCA4KSByb3Q9MTgwIC0+IHRyYW5zZm9ybSAoZ3ggLSBseCwgZ3ogLSBseik6ICg0LDgpLCAoMSw4KSwgKDQsNClcbiAgICAvLyAgIEVkZ2VzOiAoNCw0KS0oNCw4KSBhbG9uZyB4PTQgb3ZlcmxhcHMgTDVfQSBvbiB6Ols0Li42XSAobGVuIDIsIGg9MyA9PiA2IG1cdTAwQjIpLiBDbGVhciBvZiBwaWxsYXIgKDIsMiktKDQsNCkgJiAoNiw3KS0oOCw5KSFcbiAgICAvLyBMNV9EIGF0ICgxMCwgNCkgcm90PTAgLT4gKDEwLDQpLCAoMTMsNCksICgxMCw4KVxuICAgIC8vICAgRWRnZXM6ICgxMCw0KS0oMTAsOCkgYWxvbmcgeD0xMCBvdmVybGFwcyBMNV9CIG9uIHo6WzQuLjZdIChsZW4gMiwgaD0yID0+IDQgbVx1MDBCMikuIENsZWFyIG9mIHBpbGxhciAoMTAsMiktKDEyLDQpICYgKDYsNyktKDgsOSkhXG4gICAgc3VnZ2VzdGVkUGxhY2VtZW50czogW1xuICAgICAgeyBtb2R1bGVJZDogJ0w1X0EnLCBneDogNCwgZ3o6IDMsIHJvdDogMCB9LFxuICAgICAgeyBtb2R1bGVJZDogJ0w1X0InLCBneDogNywgZ3o6IDMsIHJvdDogMCB9LFxuICAgICAgeyBtb2R1bGVJZDogJ0w1X0MnLCBneDogNCwgZ3o6IDgsIHJvdDogMTgwIH0sXG4gICAgICB7IG1vZHVsZUlkOiAnTDVfRCcsIGd4OiAxMCwgZ3o6IDQsIHJvdDogMCB9LFxuICAgIF0sXG4gICAgcGF0aWVuY2VTZWNvbmRzOiAzNjAsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHtcbiAgQ29tcG9zaXRlTWV0cmljcyxcbiAgRXhoaWJpdExldmVsLFxuICBQaWxsYXJTcGVjLFxuICBQbGFjZWRQcmlzbSxcbiAgUHJpc21CcmVha2Rvd24sXG4gIFByaXNtS2luZCxcbiAgUHJpc21Nb2R1bGVTcGVjLFxuICBSb3RhdGlvbkRlZyxcbiAgVmVjMixcbiAgV2VsZGVkU2VhbSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBFUFMgPSAxZS00O1xuXG4vKipcbiAqIFJvdGF0ZSBhIGxvY2FsIHBvaW50IChseCwgbHopIGFyb3VuZCAoMCwgMCkgaW4gOTAtZGVncmVlIGNsb2Nrd2lzZSBzdGVwcyBvbiB0aGUgWFogZ3JpZCxcbiAqIHRoZW4gdHJhbnNsYXRlIGJ5IChneCwgZ3opLlxuICovXG5mdW5jdGlvbiB0cmFuc2Zvcm1Qb2ludChseDogbnVtYmVyLCBsejogbnVtYmVyLCBneDogbnVtYmVyLCBnejogbnVtYmVyLCByb3Q6IFJvdGF0aW9uRGVnKTogVmVjMiB7XG4gIHN3aXRjaCAocm90KSB7XG4gICAgY2FzZSAwOlxuICAgICAgcmV0dXJuIHsgeDogZ3ggKyBseCwgejogZ3ogKyBseiB9O1xuICAgIGNhc2UgOTA6XG4gICAgICByZXR1cm4geyB4OiBneCArIGx6LCB6OiBneiAtIGx4IH07XG4gICAgY2FzZSAxODA6XG4gICAgICByZXR1cm4geyB4OiBneCAtIGx4LCB6OiBneiAtIGx6IH07XG4gICAgY2FzZSAyNzA6XG4gICAgICByZXR1cm4geyB4OiBneCAtIGx6LCB6OiBneiArIGx4IH07XG4gIH1cbn1cblxuLyoqXG4gKiBSZXR1cm5zIHRoZSAyRCBiYXNlIHBvbHlnb24gdmVydGljZXMgaW4gY29uc2lzdGVudCBjb3VudGVyLWNsb2Nrd2lzZSAoQ0NXKSBvcmRlclxuICogaW4gWFogcGxhbmUgKHdoZXJlICtYIGlzIHJpZ2h0LCArWiBpcyBkb3duL2ZvcndhcmQ7IHNpZ25lZCBhcmVhID4gMCBpbiBzdGFuZGFyZCAoeCwgeikpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0UHJpc21Qb2x5Z29uKFxuICBraW5kOiBQcmlzbUtpbmQsXG4gIHdpZHRoOiBudW1iZXIsXG4gIGRlcHRoOiBudW1iZXIsXG4gIGd4OiBudW1iZXIsXG4gIGd6OiBudW1iZXIsXG4gIHJvdDogUm90YXRpb25EZWcsXG4pOiBWZWMyW10ge1xuICBjb25zdCBsb2NhbDogVmVjMltdID1cbiAgICBraW5kID09PSAncmVjdCdcbiAgICAgID8gW1xuICAgICAgICAgIHsgeDogMCwgejogMCB9LFxuICAgICAgICAgIHsgeDogd2lkdGgsIHo6IDAgfSxcbiAgICAgICAgICB7IHg6IHdpZHRoLCB6OiBkZXB0aCB9LFxuICAgICAgICAgIHsgeDogMCwgejogZGVwdGggfSxcbiAgICAgICAgXVxuICAgICAgOiBbXG4gICAgICAgICAgeyB4OiAwLCB6OiAwIH0sXG4gICAgICAgICAgeyB4OiB3aWR0aCwgejogMCB9LFxuICAgICAgICAgIHsgeDogMCwgejogZGVwdGggfSxcbiAgICAgICAgXTtcblxuICBjb25zdCB3b3JsZCA9IGxvY2FsLm1hcCgocCkgPT4gdHJhbnNmb3JtUG9pbnQocC54LCBwLnosIGd4LCBneiwgcm90KSk7XG4gIC8vIEVuc3VyZSBjb25zaXN0ZW50IHdpbmRpbmcgKHBvc2l0aXZlIHNpZ25lZCBhcmVhIGluIFhaKVxuICBpZiAoc2lnbmVkQXJlYSh3b3JsZCkgPCAwKSB7XG4gICAgd29ybGQucmV2ZXJzZSgpO1xuICB9XG4gIHJldHVybiB3b3JsZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFBpbGxhclBvbHlnb24ocGlsbGFyOiBQaWxsYXJTcGVjKTogVmVjMltdIHtcbiAgcmV0dXJuIFtcbiAgICB7IHg6IHBpbGxhci5neCwgejogcGlsbGFyLmd6IH0sXG4gICAgeyB4OiBwaWxsYXIuZ3ggKyBwaWxsYXIud2lkdGgsIHo6IHBpbGxhci5neiB9LFxuICAgIHsgeDogcGlsbGFyLmd4ICsgcGlsbGFyLndpZHRoLCB6OiBwaWxsYXIuZ3ogKyBwaWxsYXIuZGVwdGggfSxcbiAgICB7IHg6IHBpbGxhci5neCwgejogcGlsbGFyLmd6ICsgcGlsbGFyLmRlcHRoIH0sXG4gIF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzaWduZWRBcmVhKHBvbHk6IFZlYzJbXSk6IG51bWJlciB7XG4gIGxldCBzdW0gPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHBvbHkubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBhID0gcG9seVtpXTtcbiAgICBjb25zdCBiID0gcG9seVsoaSArIDEpICUgcG9seS5sZW5ndGhdO1xuICAgIHN1bSArPSBhLnggKiBiLnogLSBiLnggKiBhLno7XG4gIH1cbiAgcmV0dXJuIHN1bSAqIDAuNTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFBvbHlnb25DZW50cm9pZChwb2x5OiBWZWMyW10pOiBWZWMyIHtcbiAgbGV0IHggPSAwO1xuICBsZXQgeiA9IDA7XG4gIGZvciAoY29uc3QgcCBvZiBwb2x5KSB7XG4gICAgeCArPSBwLng7XG4gICAgeiArPSBwLno7XG4gIH1cbiAgcmV0dXJuIHsgeDogeCAvIHBvbHkubGVuZ3RoLCB6OiB6IC8gcG9seS5sZW5ndGggfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFByaXNtSHlwb3RlbnVzZShzcGVjOiBQcmlzbU1vZHVsZVNwZWMpOiBudW1iZXIge1xuICBpZiAoc3BlYy5raW5kID09PSAncmVjdCcpIHJldHVybiAwO1xuICByZXR1cm4gTWF0aC5oeXBvdChzcGVjLndpZHRoLCBzcGVjLmRlcHRoKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFByaXNtQmFzZUFyZWEoc3BlYzogUHJpc21Nb2R1bGVTcGVjKTogbnVtYmVyIHtcbiAgaWYgKHNwZWMua2luZCA9PT0gJ3JlY3QnKSB7XG4gICAgcmV0dXJuIHNwZWMud2lkdGggKiBzcGVjLmRlcHRoO1xuICB9XG4gIHJldHVybiAwLjUgKiBzcGVjLndpZHRoICogc3BlYy5kZXB0aDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFByaXNtUGVyaW1ldGVyKHNwZWM6IFByaXNtTW9kdWxlU3BlYyk6IG51bWJlciB7XG4gIGlmIChzcGVjLmtpbmQgPT09ICdyZWN0Jykge1xuICAgIHJldHVybiAyICogKHNwZWMud2lkdGggKyBzcGVjLmRlcHRoKTtcbiAgfVxuICByZXR1cm4gc3BlYy53aWR0aCArIHNwZWMuZGVwdGggKyBNYXRoLmh5cG90KHNwZWMud2lkdGgsIHNwZWMuZGVwdGgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UHJpc21CcmVha2Rvd24oc3BlYzogUHJpc21Nb2R1bGVTcGVjKTogUHJpc21CcmVha2Rvd24ge1xuICBjb25zdCBiYXNlQXJlYSA9IE1hdGgucm91bmQoZ2V0UHJpc21CYXNlQXJlYShzcGVjKSAqIDEwMCkgLyAxMDA7XG4gIGNvbnN0IHBlcmltZXRlciA9IE1hdGgucm91bmQoZ2V0UHJpc21QZXJpbWV0ZXIoc3BlYykgKiAxMDApIC8gMTAwO1xuICBjb25zdCBoeXBvdGVudXNlID0gTWF0aC5yb3VuZChnZXRQcmlzbUh5cG90ZW51c2Uoc3BlYykgKiAxMDApIC8gMTAwO1xuICBjb25zdCB2b2x1bWUgPSBNYXRoLnJvdW5kKGJhc2VBcmVhICogc3BlYy5oZWlnaHQgKiAxMDApIC8gMTAwO1xuICBjb25zdCByYXdTdXJmYWNlQXJlYSA9IE1hdGgucm91bmQoKDIgKiBiYXNlQXJlYSArIHBlcmltZXRlciAqIHNwZWMuaGVpZ2h0KSAqIDEwMCkgLyAxMDA7XG4gIHJldHVybiB7XG4gICAgaWQ6IHNwZWMuaWQsXG4gICAgbGFiZWw6IHNwZWMubGFiZWwsXG4gICAga2luZDogc3BlYy5raW5kLFxuICAgIHdpZHRoOiBzcGVjLndpZHRoLFxuICAgIGRlcHRoOiBzcGVjLmRlcHRoLFxuICAgIGhlaWdodDogc3BlYy5oZWlnaHQsXG4gICAgaHlwb3RlbnVzZSxcbiAgICBiYXNlQXJlYSxcbiAgICBwZXJpbWV0ZXIsXG4gICAgdm9sdW1lLFxuICAgIHJhd1N1cmZhY2VBcmVhLFxuICB9O1xufVxuXG4vKipcbiAqIEV4YWN0IDJEIGNvbnZleCBwb2x5Z29uIGludGVyaW9yIG92ZXJsYXAgdGVzdCB2aWEgU2VwYXJhdGluZyBBeGlzIFRoZW9yZW0gKFNBVCkuXG4gKiBSZXR1cm5zIHRydWUgT05MWSBpZiBpbnRlcmlvcnMgb3ZlcmxhcCBzdHJpY3RseSAoPiBFUFMpLCBzbyBmbHVzaCB0b3VjaGluZyBlZGdlcyByZXR1cm4gZmFsc2UuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwb2x5Z29uc092ZXJsYXAoYTogVmVjMltdLCBiOiBWZWMyW10pOiBib29sZWFuIHtcbiAgY29uc3QgcG9seXMgPSBbYSwgYl07XG4gIGZvciAobGV0IHBJZHggPSAwOyBwSWR4IDwgMjsgcElkeCsrKSB7XG4gICAgY29uc3QgcG9seSA9IHBvbHlzW3BJZHhdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9seS5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcDEgPSBwb2x5W2ldO1xuICAgICAgY29uc3QgcDIgPSBwb2x5WyhpICsgMSkgJSBwb2x5Lmxlbmd0aF07XG4gICAgICBjb25zdCBueCA9IC0ocDIueiAtIHAxLnopO1xuICAgICAgY29uc3QgbnogPSBwMi54IC0gcDEueDtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QobngsIG56KTtcbiAgICAgIGlmIChsZW4gPCBFUFMpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYXggPSBueCAvIGxlbjtcbiAgICAgIGNvbnN0IGF6ID0gbnogLyBsZW47XG5cbiAgICAgIGxldCBtaW5BID0gSW5maW5pdHk7XG4gICAgICBsZXQgbWF4QSA9IC1JbmZpbml0eTtcbiAgICAgIGZvciAoY29uc3QgdiBvZiBhKSB7XG4gICAgICAgIGNvbnN0IHByb2ogPSB2LnggKiBheCArIHYueiAqIGF6O1xuICAgICAgICBpZiAocHJvaiA8IG1pbkEpIG1pbkEgPSBwcm9qO1xuICAgICAgICBpZiAocHJvaiA+IG1heEEpIG1heEEgPSBwcm9qO1xuICAgICAgfVxuXG4gICAgICBsZXQgbWluQiA9IEluZmluaXR5O1xuICAgICAgbGV0IG1heEIgPSAtSW5maW5pdHk7XG4gICAgICBmb3IgKGNvbnN0IHYgb2YgYikge1xuICAgICAgICBjb25zdCBwcm9qID0gdi54ICogYXggKyB2LnogKiBhejtcbiAgICAgICAgaWYgKHByb2ogPCBtaW5CKSBtaW5CID0gcHJvajtcbiAgICAgICAgaWYgKHByb2ogPiBtYXhCKSBtYXhCID0gcHJvajtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgc2VwYXJhdGVkIG9yIG1lcmVseSB0b3VjaGluZyBhbG9uZyBhbiBlZGdlLCBubyBpbnRlcmlvciBvdmVybGFwXG4gICAgICBpZiAobWF4QSA8PSBtaW5CICsgRVBTIHx8IG1heEIgPD0gbWluQSArIEVQUykge1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiB0cnVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNQb2x5Z29uSW5Cb3VuZHMocG9seTogVmVjMltdLCBncmlkV2lkdGg6IG51bWJlciwgZ3JpZERlcHRoOiBudW1iZXIpOiBib29sZWFuIHtcbiAgZm9yIChjb25zdCB2IG9mIHBvbHkpIHtcbiAgICBpZiAodi54IDwgLUVQUyB8fCB2LnggPiBncmlkV2lkdGggKyBFUFMgfHwgdi56IDwgLUVQUyB8fCB2LnogPiBncmlkRGVwdGggKyBFUFMpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHRydWU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc1BsYWNlbWVudFZhbGlkKFxuICBjYW5kaWRhdGU6IFBsYWNlZFByaXNtLFxuICBsZXZlbDogRXhoaWJpdExldmVsLFxuICBleGlzdGluZ1ByaXNtczogUGxhY2VkUHJpc21bXSxcbiAgaWdub3JlTW9kdWxlSWQ/OiBzdHJpbmcsXG4pOiB7IHZhbGlkOiBib29sZWFuOyByZWFzb246IHN0cmluZyB9IHtcbiAgY29uc3QgcG9seSA9IGdldFByaXNtUG9seWdvbihcbiAgICBjYW5kaWRhdGUuc3BlYy5raW5kLFxuICAgIGNhbmRpZGF0ZS5zcGVjLndpZHRoLFxuICAgIGNhbmRpZGF0ZS5zcGVjLmRlcHRoLFxuICAgIGNhbmRpZGF0ZS5neCxcbiAgICBjYW5kaWRhdGUuZ3osXG4gICAgY2FuZGlkYXRlLnJvdCxcbiAgKTtcblxuICBpZiAoIWlzUG9seWdvbkluQm91bmRzKHBvbHksIGxldmVsLmdyaWRXaWR0aCwgbGV2ZWwuZ3JpZERlcHRoKSkge1xuICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmVhc29uOiAnT3V0c2lkZSBleGhpYml0IGZsb29yJyB9O1xuICB9XG5cbiAgZm9yIChjb25zdCBwaWxsYXIgb2YgbGV2ZWwucGlsbGFycykge1xuICAgIGNvbnN0IHBpbGxhclBvbHkgPSBnZXRQaWxsYXJQb2x5Z29uKHBpbGxhcik7XG4gICAgaWYgKHBvbHlnb25zT3ZlcmxhcChwb2x5LCBwaWxsYXJQb2x5KSkge1xuICAgICAgcmV0dXJuIHsgdmFsaWQ6IGZhbHNlLCByZWFzb246ICdCbG9ja2VkIGJ5IHN0cnVjdHVyYWwgcGlsbGFyJyB9O1xuICAgIH1cbiAgfVxuXG4gIGZvciAoY29uc3Qgb3RoZXIgb2YgZXhpc3RpbmdQcmlzbXMpIHtcbiAgICBpZiAoaWdub3JlTW9kdWxlSWQgJiYgb3RoZXIuc3BlYy5pZCA9PT0gaWdub3JlTW9kdWxlSWQpIGNvbnRpbnVlO1xuICAgIGNvbnN0IG90aGVyUG9seSA9IGdldFByaXNtUG9seWdvbihcbiAgICAgIG90aGVyLnNwZWMua2luZCxcbiAgICAgIG90aGVyLnNwZWMud2lkdGgsXG4gICAgICBvdGhlci5zcGVjLmRlcHRoLFxuICAgICAgb3RoZXIuZ3gsXG4gICAgICBvdGhlci5neixcbiAgICAgIG90aGVyLnJvdCxcbiAgICApO1xuICAgIGlmIChwb2x5Z29uc092ZXJsYXAocG9seSwgb3RoZXJQb2x5KSkge1xuICAgICAgcmV0dXJuIHsgdmFsaWQ6IGZhbHNlLCByZWFzb246ICdPdmVybGFwcyBhbm90aGVyIHRhbmsgc2VjdGlvbicgfTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4geyB2YWxpZDogdHJ1ZSwgcmVhc29uOiAnUmVhZHkgdG8gd2VsZCcgfTtcbn1cblxuLyoqXG4gKiBDaGVja3MgaWYgdHdvIDJEIGxpbmUgc2VnbWVudHMgKGEwLT5hMSkgYW5kIChiMC0+YjEpIGFyZSBjb2xsaW5lYXIgYW5kIG92ZXJsYXAgd2l0aCBsZW5ndGggPiBFUFMuXG4gKiBSZXR1cm5zIHRoZSBvdmVybGFwcGluZyBzdWItc2VnbWVudCBbcDAsIHAxXSBhbmQgaXRzIGxlbmd0aCwgb3IgbnVsbC5cbiAqL1xuZnVuY3Rpb24gc2VnbWVudE92ZXJsYXAoYTA6IFZlYzIsIGExOiBWZWMyLCBiMDogVmVjMiwgYjE6IFZlYzIpOiB7IHAwOiBWZWMyOyBwMTogVmVjMjsgbGVuZ3RoOiBudW1iZXIgfSB8IG51bGwge1xuICBjb25zdCBkYXggPSBhMS54IC0gYTAueDtcbiAgY29uc3QgZGF6ID0gYTEueiAtIGEwLno7XG4gIGNvbnN0IGxlbkEgPSBNYXRoLmh5cG90KGRheCwgZGF6KTtcbiAgaWYgKGxlbkEgPCBFUFMpIHJldHVybiBudWxsO1xuXG4gIGNvbnN0IGRieCA9IGIxLnggLSBiMC54O1xuICBjb25zdCBkYnogPSBiMS56IC0gYjAuejtcbiAgY29uc3QgbGVuQiA9IE1hdGguaHlwb3QoZGJ4LCBkYnopO1xuICBpZiAobGVuQiA8IEVQUykgcmV0dXJuIG51bGw7XG5cbiAgY29uc3QgdXggPSBkYXggLyBsZW5BO1xuICBjb25zdCB1eiA9IGRheiAvIGxlbkE7XG5cbiAgLy8gQ2hlY2sgcGFyYWxsZWwgKGNyb3NzIHByb2R1Y3QgbmVhciAwKVxuICBjb25zdCBjcm9zc0RpciA9IE1hdGguYWJzKHV4ICogKGRieiAvIGxlbkIpIC0gdXogKiAoZGJ4IC8gbGVuQikpO1xuICBpZiAoY3Jvc3NEaXIgPiAxZS0zKSByZXR1cm4gbnVsbDtcblxuICAvLyBDaGVjayBjb2xsaW5lYXJpdHkgKGRpc3RhbmNlIGZyb20gYjAgdG8gbGluZSB0aHJvdWdoIGEwKVxuICBjb25zdCBkaXN0QjAgPSBNYXRoLmFicygoYjAueCAtIGEwLngpICogKC11eikgKyAoYjAueiAtIGEwLnopICogdXgpO1xuICBpZiAoZGlzdEIwID4gMWUtMykgcmV0dXJuIG51bGw7XG5cbiAgLy8gUHJvamVjdCBvbnRvIGF4aXMgdSBmcm9tIG9yaWdpbiBhMFxuICBjb25zdCB0YjAgPSAoYjAueCAtIGEwLngpICogdXggKyAoYjAueiAtIGEwLnopICogdXo7XG4gIGNvbnN0IHRiMSA9IChiMS54IC0gYTAueCkgKiB1eCArIChiMS56IC0gYTAueikgKiB1ejtcbiAgY29uc3QgYk1pbiA9IE1hdGgubWluKHRiMCwgdGIxKTtcbiAgY29uc3QgYk1heCA9IE1hdGgubWF4KHRiMCwgdGIxKTtcblxuICBjb25zdCBvdmVybGFwU3RhcnQgPSBNYXRoLm1heCgwLCBiTWluKTtcbiAgY29uc3Qgb3ZlcmxhcEVuZCA9IE1hdGgubWluKGxlbkEsIGJNYXgpO1xuICBjb25zdCBvdmVybGFwTGVuID0gb3ZlcmxhcEVuZCAtIG92ZXJsYXBTdGFydDtcblxuICBpZiAob3ZlcmxhcExlbiA8PSBFUFMpIHJldHVybiBudWxsO1xuXG4gIHJldHVybiB7XG4gICAgcDA6IHsgeDogYTAueCArIHV4ICogb3ZlcmxhcFN0YXJ0LCB6OiBhMC56ICsgdXogKiBvdmVybGFwU3RhcnQgfSxcbiAgICBwMTogeyB4OiBhMC54ICsgdXggKiBvdmVybGFwRW5kLCB6OiBhMC56ICsgdXogKiBvdmVybGFwRW5kIH0sXG4gICAgbGVuZ3RoOiBNYXRoLnJvdW5kKG92ZXJsYXBMZW4gKiAxMDAwKSAvIDEwMDAsXG4gIH07XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgZXhhY3QgY29tcG9zaXRlIHZvbHVtZSwgcmF3IHN1cmZhY2UgYXJlYSwgc2hhcmVkIGludGVybmFsIHdlbGRlZCB3YWxscyxcbiAqIHRydWUgZXh0ZXJpb3IgZ2xhc3Mgc3VyZmFjZSBhcmVhLCBhbmQgY29ubmVjdGVkbmVzcyBhY3Jvc3MgYWxsIHBsYWNlZCBwcmlzbXMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQ29tcG9zaXRlTWV0cmljcyhwbGFjZWRQcmlzbXM6IFBsYWNlZFByaXNtW10pOiBDb21wb3NpdGVNZXRyaWNzIHtcbiAgY29uc3QgYnJlYWtkb3ducyA9IHBsYWNlZFByaXNtcy5tYXAoKHApID0+IGdldFByaXNtQnJlYWtkb3duKHAuc3BlYykpO1xuICBjb25zdCBwb2x5cyA9IHBsYWNlZFByaXNtcy5tYXAoKHApID0+XG4gICAgZ2V0UHJpc21Qb2x5Z29uKHAuc3BlYy5raW5kLCBwLnNwZWMud2lkdGgsIHAuc3BlYy5kZXB0aCwgcC5neCwgcC5neiwgcC5yb3QpLFxuICApO1xuXG4gIGxldCB0b3RhbFZvbHVtZSA9IDA7XG4gIGxldCByYXdTdXJmYWNlQXJlYSA9IDA7XG4gIGZvciAoY29uc3QgYiBvZiBicmVha2Rvd25zKSB7XG4gICAgdG90YWxWb2x1bWUgKz0gYi52b2x1bWU7XG4gICAgcmF3U3VyZmFjZUFyZWEgKz0gYi5yYXdTdXJmYWNlQXJlYTtcbiAgfVxuXG4gIGNvbnN0IHNlYW1zOiBXZWxkZWRTZWFtW10gPSBbXTtcbiAgY29uc3QgYWRqID0gbmV3IE1hcDxzdHJpbmcsIFNldDxzdHJpbmc+PigpO1xuICBmb3IgKGNvbnN0IHAgb2YgcGxhY2VkUHJpc21zKSB7XG4gICAgYWRqLnNldChwLnNwZWMuaWQsIG5ldyBTZXQoKSk7XG4gIH1cblxuICBmb3IgKGxldCBpID0gMDsgaSA8IHBsYWNlZFByaXNtcy5sZW5ndGg7IGkrKykge1xuICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IHBsYWNlZFByaXNtcy5sZW5ndGg7IGorKykge1xuICAgICAgY29uc3QgcEEgPSBwbGFjZWRQcmlzbXNbaV07XG4gICAgICBjb25zdCBwQiA9IHBsYWNlZFByaXNtc1tqXTtcbiAgICAgIGNvbnN0IHBvbHlBID0gcG9seXNbaV07XG4gICAgICBjb25zdCBwb2x5QiA9IHBvbHlzW2pdO1xuXG4gICAgICBmb3IgKGxldCBlYSA9IDA7IGVhIDwgcG9seUEubGVuZ3RoOyBlYSsrKSB7XG4gICAgICAgIGNvbnN0IGEwID0gcG9seUFbZWFdO1xuICAgICAgICBjb25zdCBhMSA9IHBvbHlBWyhlYSArIDEpICUgcG9seUEubGVuZ3RoXTtcbiAgICAgICAgZm9yIChsZXQgZWIgPSAwOyBlYiA8IHBvbHlCLmxlbmd0aDsgZWIrKykge1xuICAgICAgICAgIGNvbnN0IGIwID0gcG9seUJbZWJdO1xuICAgICAgICAgIGNvbnN0IGIxID0gcG9seUJbKGViICsgMSkgJSBwb2x5Qi5sZW5ndGhdO1xuICAgICAgICAgIGNvbnN0IG92ID0gc2VnbWVudE92ZXJsYXAoYTAsIGExLCBiMCwgYjEpO1xuICAgICAgICAgIGlmIChvdikge1xuICAgICAgICAgICAgY29uc3Qgc2VhbUhlaWdodCA9IE1hdGgubWluKHBBLnNwZWMuaGVpZ2h0LCBwQi5zcGVjLmhlaWdodCk7XG4gICAgICAgICAgICBjb25zdCBhcmVhID0gTWF0aC5yb3VuZChvdi5sZW5ndGggKiBzZWFtSGVpZ2h0ICogMTAwKSAvIDEwMDtcbiAgICAgICAgICAgIGlmIChhcmVhID4gRVBTKSB7XG4gICAgICAgICAgICAgIHNlYW1zLnB1c2goe1xuICAgICAgICAgICAgICAgIGlkOiBgJHtwQS5zcGVjLmlkfV9fJHtwQi5zcGVjLmlkfV9fJHtzZWFtcy5sZW5ndGh9YCxcbiAgICAgICAgICAgICAgICBwcmlzbUFJZDogcEEuc3BlYy5pZCxcbiAgICAgICAgICAgICAgICBwcmlzbUJJZDogcEIuc3BlYy5pZCxcbiAgICAgICAgICAgICAgICBwMDogb3YucDAsXG4gICAgICAgICAgICAgICAgcDE6IG92LnAxLFxuICAgICAgICAgICAgICAgIGxlbmd0aDogb3YubGVuZ3RoLFxuICAgICAgICAgICAgICAgIGhlaWdodDogc2VhbUhlaWdodCxcbiAgICAgICAgICAgICAgICBhcmVhLFxuICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgYWRqLmdldChwQS5zcGVjLmlkKT8uYWRkKHBCLnNwZWMuaWQpO1xuICAgICAgICAgICAgICBhZGouZ2V0KHBCLnNwZWMuaWQpPy5hZGQocEEuc3BlYy5pZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgbGV0IHRvdGFsU2VhbUFyZWEgPSAwO1xuICBmb3IgKGNvbnN0IHMgb2Ygc2VhbXMpIHtcbiAgICB0b3RhbFNlYW1BcmVhICs9IHMuYXJlYTtcbiAgfVxuICB0b3RhbFNlYW1BcmVhID0gTWF0aC5yb3VuZCh0b3RhbFNlYW1BcmVhICogMTAwKSAvIDEwMDtcbiAgdG90YWxWb2x1bWUgPSBNYXRoLnJvdW5kKHRvdGFsVm9sdW1lICogMTAwKSAvIDEwMDtcbiAgcmF3U3VyZmFjZUFyZWEgPSBNYXRoLnJvdW5kKHJhd1N1cmZhY2VBcmVhICogMTAwKSAvIDEwMDtcbiAgY29uc3QgZXh0ZXJpb3JTdXJmYWNlQXJlYSA9IE1hdGgucm91bmQoKHJhd1N1cmZhY2VBcmVhIC0gMiAqIHRvdGFsU2VhbUFyZWEpICogMTAwKSAvIDEwMDtcblxuICAvLyBDaGVjayBjb25uZWN0aXZpdHkgdmlhIEJGU1xuICBsZXQgaXNDb25uZWN0ZWQgPSBwbGFjZWRQcmlzbXMubGVuZ3RoID4gMDtcbiAgaWYgKHBsYWNlZFByaXNtcy5sZW5ndGggPiAxKSB7XG4gICAgY29uc3QgdmlzaXRlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGNvbnN0IHF1ZXVlID0gW3BsYWNlZFByaXNtc1swXS5zcGVjLmlkXTtcbiAgICB2aXNpdGVkLmFkZChwbGFjZWRQcmlzbXNbMF0uc3BlYy5pZCk7XG4gICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGN1cnIgPSBxdWV1ZS5zaGlmdCgpITtcbiAgICAgIGZvciAoY29uc3QgbmV4dCBvZiBhZGouZ2V0KGN1cnIpID8/IFtdKSB7XG4gICAgICAgIGlmICghdmlzaXRlZC5oYXMobmV4dCkpIHtcbiAgICAgICAgICB2aXNpdGVkLmFkZChuZXh0KTtcbiAgICAgICAgICBxdWV1ZS5wdXNoKG5leHQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGlzQ29ubmVjdGVkID0gdmlzaXRlZC5zaXplID09PSBwbGFjZWRQcmlzbXMubGVuZ3RoO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICB0b3RhbFZvbHVtZSxcbiAgICByYXdTdXJmYWNlQXJlYSxcbiAgICB0b3RhbFNlYW1BcmVhLFxuICAgIGV4dGVyaW9yU3VyZmFjZUFyZWEsXG4gICAgc2VhbXMsXG4gICAgaXNDb25uZWN0ZWQsXG4gICAgYnJlYWtkb3ducyxcbiAgfTtcbn1cblxuLyoqXG4gKiBQb2ludC1pbi1jb252ZXgtcG9seWdvbiB0ZXN0ICh1c2VkIHRvIGtlZXAgZmlzaCBzd2ltbWluZyBzYWZlbHkgaW5zaWRlIHBsYWNlZCB0YW5rIHZvbHVtZXMpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcG9pbnRJblBvbHlnb24oeDogbnVtYmVyLCB6OiBudW1iZXIsIHBvbHk6IFZlYzJbXSwgbWFyZ2luID0gMC4yOCk6IGJvb2xlYW4ge1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHBvbHkubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBhID0gcG9seVtpXTtcbiAgICBjb25zdCBiID0gcG9seVsoaSArIDEpICUgcG9seS5sZW5ndGhdO1xuICAgIGNvbnN0IGV4ID0gYi54IC0gYS54O1xuICAgIGNvbnN0IGV6ID0gYi56IC0gYS56O1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZXgsIGV6KTtcbiAgICBpZiAobGVuIDwgRVBTKSBjb250aW51ZTtcbiAgICAvLyBJbndhcmQgbm9ybWFsIGZvciBwb3NpdGl2ZS1zaWduZWQtYXJlYSBwb2x5Z29uXG4gICAgY29uc3QgY3Jvc3MgPSBleCAqICh6IC0gYS56KSAtIGV6ICogKHggLSBhLngpO1xuICAgIGlmIChjcm9zcyAvIGxlbiA8IG1hcmdpbikge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgfVxuICByZXR1cm4gdHJ1ZTtcbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmJpdENvbnRyb2xzIH0gZnJvbSAndGhyZWUvYWRkb25zL2NvbnRyb2xzL09yYml0Q29udHJvbHMuanMnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHtcbiAgZ2V0UGlsbGFyUG9seWdvbixcbiAgZ2V0UG9seWdvbkNlbnRyb2lkLFxuICBnZXRQcmlzbVBvbHlnb24sXG4gIGlzUGxhY2VtZW50VmFsaWQsXG4gIHBvaW50SW5Qb2x5Z29uLFxufSBmcm9tICcuLi9tYXRoL2dlb21ldHJ5JztcbmltcG9ydCB0eXBlIHtcbiAgQ29tcG9zaXRlTWV0cmljcyxcbiAgRXhoaWJpdExldmVsLFxuICBQbGFjZWRQcmlzbSxcbiAgUHJpc21Nb2R1bGVTcGVjLFxuICBSb3RhdGlvbkRlZyxcbiAgVmVjMixcbiAgV2VsZGVkU2VhbSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFByb2plY3RlZExhYmVsIHtcbiAgaWQ6IHN0cmluZztcbiAga2luZDogJ3ByaXNtJyB8ICdzZWFtJyB8ICdwaWxsYXInO1xuICB0ZXh0OiBzdHJpbmc7XG4gIHN1YnRleHQ/OiBzdHJpbmc7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2aXNpYmxlOiBib29sZWFuO1xuICBoaWdobGlnaHQ/OiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgU3dpbW1pbmdGaXNoIHtcbiAgZ3JvdXA6IFRIUkVFLkdyb3VwO1xuICBib2R5OiBUSFJFRS5PYmplY3QzRDtcbiAgcHJpc21JbmRleDogbnVtYmVyO1xuICBwb3M6IFRIUkVFLlZlY3RvcjM7XG4gIHZlbDogVEhSRUUuVmVjdG9yMztcbiAgdGFyZ2V0OiBUSFJFRS5WZWN0b3IzO1xuICBzcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFByaXNtVmlzdWFsIHtcbiAgaWQ6IHN0cmluZztcbiAgZ3JvdXA6IFRIUkVFLkdyb3VwO1xuICBnbGFzc01lc2g6IFRIUkVFLk1lc2g7XG4gIHdpcmVNZXNoOiBUSFJFRS5MaW5lU2VnbWVudHM7XG4gIGZyYW1lTGluZXM6IFRIUkVFLkxpbmVTZWdtZW50cztcbiAgd2F0ZXJNZXNoOiBUSFJFRS5NZXNoO1xuICB3YXRlclRvcE1lc2g6IFRIUkVFLk1lc2g7XG4gIHdhdGVyTWF0OiBUSFJFRS5TaGFkZXJNYXRlcmlhbDtcbiAgd2F0ZXJUb3BNYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgcG9seTogVmVjMltdO1xuICBjZW50cm9pZDogVmVjMjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTY2VuZUNhbGxiYWNrcyB7XG4gIG9uR3JpZEhvdmVyOiAoZ3g6IG51bWJlciwgZ3o6IG51bWJlciwgdmFsaWQ6IGJvb2xlYW4sIHJlYXNvbjogc3RyaW5nKSA9PiB2b2lkO1xuICBvbkdyaWRDbGljazogKGd4OiBudW1iZXIsIGd6OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUHJpc21DbGljazogKG1vZHVsZUlkOiBzdHJpbmcgfCBudWxsKSA9PiB2b2lkO1xuICBvblByaXNtSG92ZXI6IChtb2R1bGVJZDogc3RyaW5nIHwgbnVsbCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEFxdWFyaXVtU2NlbmUge1xuICByZWFkb25seSByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcbiAgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICByZWFkb25seSBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICByZWFkb25seSBjb250cm9sczogT3JiaXRDb250cm9scztcblxuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTY2VuZUNhbGxiYWNrcztcblxuICAvLyBHcm91cHNcbiAgcHJpdmF0ZSBsZXZlbEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcGxhY2VkR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBzZWFtR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBnaG9zdEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVlZkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgLy8gVGV4dHVyZXMgJiBNb2RlbHNcbiAgcHJpdmF0ZSBmbG9vclRleDogVEhSRUUuVGV4dHVyZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBpbGxhclRleDogVEhSRUUuVGV4dHVyZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZpc2hUZW1wbGF0ZXM6IFRIUkVFLk9iamVjdDNEW10gPSBbXTtcbiAgcHJpdmF0ZSBjb3JhbFRlbXBsYXRlczogVEhSRUUuT2JqZWN0M0RbXSA9IFtdO1xuXG4gIC8vIFNoYXJlZCBtYXRlcmlhbHNcbiAgcHJpdmF0ZSBnbGFzc05vcm1hbE1hdDogVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWw7XG4gIHByaXZhdGUgZ2xhc3NTZWxlY3RlZE1hdDogVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWw7XG4gIHByaXZhdGUgZ2xhc3NYcmF5TWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgcHJpdmF0ZSBmcmFtZU5vcm1hbE1hdDogVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgZnJhbWVYcmF5TWF0OiBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbDtcbiAgcHJpdmF0ZSBzZWFtTm9ybWFsTWF0OiBUSFJFRS5TaGFkZXJNYXRlcmlhbDtcbiAgcHJpdmF0ZSBzZWFtWHJheU1hdDogVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gIHByaXZhdGUgZ2hvc3RWYWxpZE1hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgZ2hvc3RJbnZhbGlkTWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgcHJpdmF0ZSBnaG9zdEVkZ2VWYWxpZE1hdDogVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgZ2hvc3RFZGdlSW52YWxpZE1hdDogVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWw7XG5cbiAgLy8gU3RhdGVcbiAgcHJpdmF0ZSBjdXJyZW50TGV2ZWw6IEV4aGliaXRMZXZlbCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBsYWNlZFByaXNtczogUGxhY2VkUHJpc21bXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRTZWFtczogV2VsZGVkU2VhbVtdID0gW107XG4gIHByaXZhdGUgcHJpc21WaXN1YWxzID0gbmV3IE1hcDxzdHJpbmcsIFByaXNtVmlzdWFsPigpO1xuICBwcml2YXRlIHBpbGxhck1lc2hlczogVEhSRUUuTWVzaFtdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRQbGFjZWRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZFBsYWNlZElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB4cmF5TW9kZSA9IGZhbHNlO1xuXG4gIC8vIFBsYWNlbWVudCBnaG9zdCBzdGF0ZVxuICBwcml2YXRlIGFjdGl2ZU1vZHVsZTogUHJpc21Nb2R1bGVTcGVjIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlUm90OiBSb3RhdGlvbkRlZyA9IDA7XG4gIHByaXZhdGUgZ2hvc3RQb3M6IHsgZ3g6IG51bWJlcjsgZ3o6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2hvc3RNZXNoOiBUSFJFRS5NZXNoIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2hvc3RFZGdlczogVEhSRUUuTGluZVNlZ21lbnRzIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gV2F0ZXIgJiBGaXNoIGNlbGVicmF0aW9uXG4gIHByaXZhdGUgd2F0ZXJGaWxsVGFyZ2V0ID0gMDtcbiAgcHJpdmF0ZSB3YXRlckZpbGxDdXJyZW50ID0gMDtcbiAgcHJpdmF0ZSBmaXNoZXM6IFN3aW1taW5nRmlzaFtdID0gW107XG4gIHByaXZhdGUgYnViYmxlUG9pbnRzOiBUSFJFRS5Qb2ludHMgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBidWJibGVEYXRhOiBGbG9hdDMyQXJyYXkgPSBuZXcgRmxvYXQzMkFycmF5KDApO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIC8vIFJheWNhc3RpbmdcbiAgcHJpdmF0ZSByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG4gIHByaXZhdGUgcG9pbnRlck5kYyA9IG5ldyBUSFJFRS5WZWN0b3IyKCk7XG4gIHByaXZhdGUgZmxvb3JQbGFuZSA9IG5ldyBUSFJFRS5QbGFuZShuZXcgVEhSRUUuVmVjdG9yMygwLCAxLCAwKSwgMCk7XG4gIHByaXZhdGUgcG9pbnRlckRvd25Qb3MgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBpc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gIHByaXZhdGUgZ3JpZE9mZnNldCA9IHsgeDogMCwgejogMCB9O1xuXG4gIC8vIEJvdW5kIGxpc3RlbmVyc1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQ6ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Qb2ludGVyTW92ZUJvdW5kOiAoZTogUG9pbnRlckV2ZW50KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUG9pbnRlckRvd25Cb3VuZDogKGU6IFBvaW50ZXJFdmVudCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblBvaW50ZXJVcEJvdW5kOiAoZTogUG9pbnRlckV2ZW50KSA9PiB2b2lkO1xuICBwcml2YXRlIG9uQ29udGV4dExvc3RCb3VuZDogKGU6IEV2ZW50KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7XG4gICAgICBjYW52YXMsXG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyxcbiAgICB9KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMikpO1xuICAgIHRoaXMucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BZ1hUb25lTWFwcGluZztcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA4O1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLmVuYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLnR5cGUgPSBUSFJFRS5QQ0ZTaGFkb3dNYXA7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nKCcjMGMyMTM1JywgMjYsIDY0KTtcblxuICAgIC8vIENsZWFuIGlzb21ldHJpYy1mZWVsaW5nIGxvdy1GT1YgM0QgcGVyc3BlY3RpdmUgY2FtZXJhXG4gICAgdGhpcy5jYW1lcmEgPSBuZXcgVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmEoMzIsIHdpbmRvdy5pbm5lcldpZHRoIC8gd2luZG93LmlubmVySGVpZ2h0LCAwLjIsIDEyMCk7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KDE0LjUsIDEzLjUsIDE0LjUpO1xuXG4gICAgdGhpcy5jb250cm9scyA9IG5ldyBPcmJpdENvbnRyb2xzKHRoaXMuY2FtZXJhLCBjYW52YXMpO1xuICAgIHRoaXMuY29udHJvbHMuZW5hYmxlRGFtcGluZyA9IHRydWU7XG4gICAgdGhpcy5jb250cm9scy5kYW1waW5nRmFjdG9yID0gMC4wODtcbiAgICB0aGlzLmNvbnRyb2xzLm1pblBvbGFyQW5nbGUgPSAwLjI4O1xuICAgIHRoaXMuY29udHJvbHMubWF4UG9sYXJBbmdsZSA9IE1hdGguUEkgKiAwLjQ0O1xuICAgIHRoaXMuY29udHJvbHMubWluRGlzdGFuY2UgPSA4LjU7XG4gICAgdGhpcy5jb250cm9scy5tYXhEaXN0YW5jZSA9IDMwO1xuICAgIHRoaXMuY29udHJvbHMucGFuU3BlZWQgPSAwLjc7XG4gICAgdGhpcy5jb250cm9scy5yb3RhdGVTcGVlZCA9IDAuNzU7XG4gICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuMCwgMCk7XG5cbiAgICAvLyBTaGFyZWQgbWF0ZXJpYWxzXG4gICAgdGhpcy5nbGFzc05vcm1hbE1hdCA9IG5ldyBUSFJFRS5NZXNoUGh5c2ljYWxNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjN2RkM2ZjJyksXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMjYsXG4gICAgICByb3VnaG5lc3M6IDAuMDgsXG4gICAgICBtZXRhbG5lc3M6IDAuMDUsXG4gICAgICByZWZsZWN0aXZpdHk6IDAuOSxcbiAgICAgIGNsZWFyY29hdDogMS4wLFxuICAgICAgY2xlYXJjb2F0Um91Z2huZXNzOiAwLjA2LFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuXG4gICAgdGhpcy5nbGFzc1NlbGVjdGVkTWF0ID0gbmV3IFRIUkVFLk1lc2hQaHlzaWNhbE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyMzOGJkZjgnKSxcbiAgICAgIGVtaXNzaXZlOiBuZXcgVEhSRUUuQ29sb3IoJyMwMjg0YzcnKSxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjMyLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjM0LFxuICAgICAgcm91Z2huZXNzOiAwLjA4LFxuICAgICAgbWV0YWxuZXNzOiAwLjA4LFxuICAgICAgY2xlYXJjb2F0OiAxLjAsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG5cbiAgICB0aGlzLmdsYXNzWHJheU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjMGVhNWU5JyksXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMTEsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG5cbiAgICB0aGlzLmZyYW1lTm9ybWFsTWF0ID0gbmV3IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyNlMGYyZmUnKSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC44OCxcbiAgICB9KTtcblxuICAgIHRoaXMuZnJhbWVYcmF5TWF0ID0gbmV3IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyMzOGJkZjgnKSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC45NSxcbiAgICB9KTtcblxuICAgIHRoaXMuc2VhbU5vcm1hbE1hdCA9IHRoaXMuY3JlYXRlU2VhbVNoYWRlck1hdGVyaWFsKGZhbHNlKTtcbiAgICB0aGlzLnNlYW1YcmF5TWF0ID0gdGhpcy5jcmVhdGVTZWFtU2hhZGVyTWF0ZXJpYWwodHJ1ZSk7XG5cbiAgICB0aGlzLmdob3N0VmFsaWRNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignIzM0ZDM5OScpLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjM0LFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuXG4gICAgdGhpcy5naG9zdEludmFsaWRNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2Y0M2Y1ZScpLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjM4LFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuXG4gICAgdGhpcy5naG9zdEVkZ2VWYWxpZE1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAnIzZlZTdiNycgfSk7XG4gICAgdGhpcy5naG9zdEVkZ2VJbnZhbGlkTWF0ID0gbmV3IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKHsgY29sb3I6ICcjZmRhNGFmJyB9KTtcblxuICAgIHRoaXMuc2V0dXBFbnZpcm9ubWVudEFuZExpZ2h0cygpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMubGV2ZWxHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5wbGFjZWRHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zZWFtR3JvdXApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuZ2hvc3RHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5yZWVmR3JvdXApO1xuXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLm9uUG9pbnRlck1vdmVCb3VuZCA9IChlKSA9PiB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKGUpO1xuICAgIHRoaXMub25Qb2ludGVyRG93bkJvdW5kID0gKGUpID0+IHRoaXMuaGFuZGxlUG9pbnRlckRvd24oZSk7XG4gICAgdGhpcy5vblBvaW50ZXJVcEJvdW5kID0gKGUpID0+IHRoaXMuaGFuZGxlUG9pbnRlclVwKGUpO1xuICAgIHRoaXMub25Db250ZXh0TG9zdEJvdW5kID0gKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9O1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5vblBvaW50ZXJNb3ZlQm91bmQpO1xuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMub25Qb2ludGVyRG93bkJvdW5kKTtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJVcEJvdW5kKTtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIHRoaXMub25Db250ZXh0TG9zdEJvdW5kKTtcblxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwRW52aXJvbm1lbnRBbmRMaWdodHMoKTogdm9pZCB7XG4gICAgLy8gQXRtb3NwaGVyaWMgTWFyaW5lIE11c2V1bSBHcmFkaWVudCBTa3kgRG9tZVxuICAgIGNvbnN0IHNreUdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSg1OCwgMjQsIDE2KTtcbiAgICBjb25zdCBza3lNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgc2lkZTogVEhSRUUuQmFja1NpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVaZW5pdGg6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzA5MWMzMCcpIH0sXG4gICAgICAgIHVIb3Jpem9uOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMxMzM5NTUnKSB9LFxuICAgICAgICB1R3JvdW5kOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMwODE1MjMnKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkRGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdmVjNCB3cCA9IG1vZGVsTWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgICB2V29ybGREaXIgPSBub3JtYWxpemUobWF0Myhtb2RlbE1hdHJpeCkgKiBwb3NpdGlvbik7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogdmlld01hdHJpeCAqIHdwO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVaZW5pdGg7XG4gICAgICAgIHVuaWZvcm0gdmVjMyB1SG9yaXpvbjtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVHcm91bmQ7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGREaXI7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICBmbG9hdCBoID0gY2xhbXAodldvcmxkRGlyLnksIC0xLjAsIDEuMCk7XG4gICAgICAgICAgdmVjMyBjb2wgPSBoID49IDAuMFxuICAgICAgICAgICAgPyBtaXgodUhvcml6b24sIHVaZW5pdGgsIHBvdyhtYXgoaCwgMWUtNCksIDAuNTUpKVxuICAgICAgICAgICAgOiBtaXgodUhvcml6b24sIHVHcm91bmQsIHBvdyhtYXgoLWgsIDFlLTQpLCAwLjQ1KSk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIDEuMCk7XG4gICAgICAgICAgI2luY2x1ZGUgPHRvbmVtYXBwaW5nX2ZyYWdtZW50PlxuICAgICAgICAgICNpbmNsdWRlIDxjb2xvcnNwYWNlX2ZyYWdtZW50PlxuICAgICAgICB9XG4gICAgICBgLFxuICAgIH0pO1xuICAgIGNvbnN0IHNreSA9IG5ldyBUSFJFRS5NZXNoKHNreUdlbywgc2t5TWF0KTtcbiAgICBza3kuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuYWRkKHNreSk7XG5cbiAgICAvLyAzLXBvaW50IGJhbGFuY2VkIGFyY2hpdGVjdHVyYWwgZ2FsbGVyeSBsaWdodGluZ1xuICAgIGNvbnN0IGhlbWkgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KCcjY2ZlZmZmJywgJyMxZDM1NGMnLCAxLjM1KTtcbiAgICB0aGlzLnNjZW5lLmFkZChoZW1pKTtcblxuICAgIGNvbnN0IHN1biA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KCcjZmZmN2ViJywgMi40KTtcbiAgICBzdW4ucG9zaXRpb24uc2V0KDExLCAxOCwgOSk7XG4gICAgc3VuLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIHN1bi5zaGFkb3cubWFwU2l6ZS5zZXQoMTAyNCwgMTAyNCk7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEuZmFyID0gNDQ7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEubGVmdCA9IC0xMjtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5yaWdodCA9IDEyO1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLnRvcCA9IDEyO1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC0xMjtcbiAgICBzdW4uc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICAgIHRoaXMuc2NlbmUuYWRkKHN1bik7XG5cbiAgICBjb25zdCByaW0gPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgnIzM4YmRmOCcsIDAuODUpO1xuICAgIHJpbS5wb3NpdGlvbi5zZXQoLTEyLCA4LCAtMTApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNlYW1TaGFkZXJNYXRlcmlhbChpc1hyYXk6IGJvb2xlYW4pOiBUSFJFRS5TaGFkZXJNYXRlcmlhbCB7XG4gICAgcmV0dXJuIG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIHBvbHlnb25PZmZzZXQ6IHRydWUsXG4gICAgICBwb2x5Z29uT2Zmc2V0RmFjdG9yOiAtMixcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVUaW1lOiB7IHZhbHVlOiAwIH0sXG4gICAgICAgIHVDb2xvckE6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcihpc1hyYXkgPyAnI2ZmNGQyZScgOiAnI2Y4ZmFmYycpIH0sXG4gICAgICAgIHVDb2xvckI6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcihpc1hyYXkgPyAnI2Y1OWUwYicgOiAnIzdkZDNmYycpIH0sXG4gICAgICAgIHVPcGFjaXR5OiB7IHZhbHVlOiBpc1hyYXkgPyAwLjgyIDogMC4yNCB9LFxuICAgICAgICB1SXNYcmF5OiB7IHZhbHVlOiBpc1hyYXkgPyAxLjAgOiAwLjAgfSxcbiAgICAgIH0sXG4gICAgICB2ZXJ0ZXhTaGFkZXI6IGBcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZVdiA9IHV2O1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIGZsb2F0IHVUaW1lO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdUNvbG9yQTtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVDb2xvckI7XG4gICAgICAgIHVuaWZvcm0gZmxvYXQgdU9wYWNpdHk7XG4gICAgICAgIHVuaWZvcm0gZmxvYXQgdUlzWHJheTtcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IHN0cmlwZSA9IHNpbigodlV2LnggKiAxNi4wICsgdlV2LnkgKiAxNi4wKSAtIHVUaW1lICogMy4yKSAqIDAuNSArIDAuNTtcbiAgICAgICAgICBmbG9hdCBib3JkZXIgPSBzdGVwKDAuOTMsIG1heChhYnModlV2LnggLSAwLjUpICogMi4wLCBhYnModlV2LnkgLSAwLjUpICogMi4wKSk7XG4gICAgICAgICAgZmxvYXQgcHVsc2UgPSAwLjgyICsgMC4xOCAqIHNpbih1VGltZSAqIDQuMCk7XG4gICAgICAgICAgdmVjMyBjb2wgPSBtaXgodUNvbG9yQSwgdUNvbG9yQiwgc3RyaXBlICogMC41NSArIGJvcmRlciAqIDAuNDUpO1xuICAgICAgICAgIGZsb2F0IGFscGhhID0gdUlzWHJheSA+IDAuNVxuICAgICAgICAgICAgPyAoMC4zNiArIHN0cmlwZSAqIDAuMzQgKyBib3JkZXIgKiAwLjMpICogdU9wYWNpdHkgKiBwdWxzZVxuICAgICAgICAgICAgOiAoMC4xNCArIGJvcmRlciAqIDAuNTUpICogdU9wYWNpdHk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIGNsYW1wKGFscGhhLCAwLjAsIDAuOTIpKTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlV2F0ZXJNYXRlcmlhbHMoKTogeyBib2R5OiBUSFJFRS5TaGFkZXJNYXRlcmlhbDsgdG9wOiBUSFJFRS5TaGFkZXJNYXRlcmlhbCB9IHtcbiAgICBjb25zdCBib2R5ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdVRpbWU6IHsgdmFsdWU6IDAgfSxcbiAgICAgICAgdU9wYWNpdHk6IHsgdmFsdWU6IDAuNDQgfSxcbiAgICAgICAgdVNoYWxsb3c6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzIyZDNlZScpIH0sXG4gICAgICAgIHVEZWVwOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMwMjg0YzcnKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkUG9zO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdlV2ID0gdXY7XG4gICAgICAgICAgdmVjNCB3cCA9IG1vZGVsTWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgICB2V29ybGRQb3MgPSB3cC54eXo7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogdmlld01hdHJpeCAqIHdwO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1T3BhY2l0eTtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVTaGFsbG93O1xuICAgICAgICB1bmlmb3JtIHZlYzMgdURlZXA7XG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICBmbG9hdCBjMSA9IHNpbih2V29ybGRQb3MueCAqIDMuOCArIHVUaW1lICogMi4xICsgc2luKHZXb3JsZFBvcy56ICogMy4xKSkgKiAwLjUgKyAwLjU7XG4gICAgICAgICAgZmxvYXQgYzIgPSBjb3ModldvcmxkUG9zLnogKiA0LjQgLSB1VGltZSAqIDEuNyArIHZXb3JsZFBvcy55ICogMi41KSAqIDAuNSArIDAuNTtcbiAgICAgICAgICBmbG9hdCBjYXVzdGljID0gcG93KGMxICogYzIsIDIuMikgKiAwLjQ1O1xuICAgICAgICAgIHZlYzMgY29sID0gbWl4KHVEZWVwLCB1U2hhbGxvdywgY2xhbXAodldvcmxkUG9zLnkgKiAwLjM1ICsgY2F1c3RpYywgMC4wLCAxLjApKTtcbiAgICAgICAgICBjb2wgKz0gdmVjMygwLjU1LCAwLjkyLCAxLjApICogY2F1c3RpYztcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgdU9wYWNpdHkpO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgIH0pO1xuXG4gICAgY29uc3QgdG9wID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdVRpbWU6IHsgdmFsdWU6IDAgfSxcbiAgICAgICAgdU9wYWNpdHk6IHsgdmFsdWU6IDAuNjIgfSxcbiAgICAgIH0sXG4gICAgICB2ZXJ0ZXhTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZXb3JsZFBvcztcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZlYzQgd3AgPSBtb2RlbE1hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgICAgd3AueSArPSBzaW4od3AueCAqIDIuNCArIHVUaW1lICogMi44KSAqIDAuMDI1ICsgY29zKHdwLnogKiAyLjkgLSB1VGltZSAqIDIuMykgKiAwLjAyNTtcbiAgICAgICAgICB2V29ybGRQb3MgPSB3cC54eXo7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogdmlld01hdHJpeCAqIHdwO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1T3BhY2l0eTtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZXb3JsZFBvcztcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IHIxID0gc2luKHZXb3JsZFBvcy54ICogNC4yICsgdVRpbWUgKiAyLjQpICogY29zKHZXb3JsZFBvcy56ICogNC4yIC0gdVRpbWUgKiAyLjApO1xuICAgICAgICAgIGZsb2F0IHNoaW1tZXIgPSBzbW9vdGhzdGVwKDAuMzUsIDAuOTUsIHIxICogMC41ICsgMC41KTtcbiAgICAgICAgICB2ZWMzIGJhc2UgPSB2ZWMzKDAuMTQsIDAuNzgsIDAuOTUpO1xuICAgICAgICAgIHZlYzMgZm9hbSA9IHZlYzMoMC44NCwgMC45OCwgMS4wKTtcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KG1peChiYXNlLCBmb2FtLCBzaGltbWVyICogMC40NSksIHVPcGFjaXR5KTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcblxuICAgIHJldHVybiB7IGJvZHksIHRvcCB9O1xuICB9XG5cbiAgYXN5bmMgbG9hZEFzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCB0ZXhMb2FkZXIgPSBuZXcgVEhSRUUuVGV4dHVyZUxvYWRlcigpO1xuICAgIGNvbnN0IGdsdGZMb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuXG4gICAgY29uc3QgbG9hZFRleCA9ICh1cmw6IHN0cmluZyk6IFByb21pc2U8VEhSRUUuVGV4dHVyZSB8IG51bGw+ID0+XG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgICB0ZXhMb2FkZXIubG9hZChcbiAgICAgICAgICB1cmwsXG4gICAgICAgICAgKHQpID0+IHtcbiAgICAgICAgICAgIHQuY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgICAgICAgICAgdC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgICAgICAgdC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgICAgICAgcmVzb2x2ZSh0KTtcbiAgICAgICAgICB9LFxuICAgICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgICAoKSA9PiByZXNvbHZlKG51bGwpLFxuICAgICAgICApO1xuICAgICAgfSk7XG5cbiAgICBjb25zdCBsb2FkR2xiID0gKHVybDogc3RyaW5nKTogUHJvbWlzZTxUSFJFRS5Hcm91cCB8IG51bGw+ID0+XG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgICBnbHRmTG9hZGVyLmxvYWQoXG4gICAgICAgICAgdXJsLFxuICAgICAgICAgIChnbHRmKSA9PiByZXNvbHZlKGdsdGYuc2NlbmUpLFxuICAgICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgICAoKSA9PiByZXNvbHZlKG51bGwpLFxuICAgICAgICApO1xuICAgICAgfSk7XG5cbiAgICBjb25zdCBbZmxvb3JUZXgsIHBpbGxhclRleCwgZmlzaFNjZW5lLCBjb3JhbFNjZW5lXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9nYWxsZXJ5X2Zsb29yLmpwZycpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3BpbGxhcl9zdG9uZS5qcGcnKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvcmVlZl9maXNoLmdsYicpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9jb3JhbF9wcm9wcy5nbGInKSxcbiAgICBdKTtcblxuICAgIHRoaXMuZmxvb3JUZXggPSBmbG9vclRleDtcbiAgICB0aGlzLnBpbGxhclRleCA9IHBpbGxhclRleDtcblxuICAgIGlmIChmaXNoU2NlbmUpIHtcbiAgICAgIGZpc2hTY2VuZS5jaGlsZHJlbi5mb3JFYWNoKChjaGlsZCkgPT4ge1xuICAgICAgICBjaGlsZC50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgICAgIG9iai5jYXN0U2hhZG93ID0gZmFsc2U7XG4gICAgICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZmlzaFRlbXBsYXRlcy5wdXNoKGNoaWxkLmNsb25lKHRydWUpKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmIChjb3JhbFNjZW5lKSB7XG4gICAgICBjb3JhbFNjZW5lLmNoaWxkcmVuLmZvckVhY2goKGNoaWxkKSA9PiB7XG4gICAgICAgIGNoaWxkLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTWVzaCkge1xuICAgICAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgICAgb2JqLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuY29yYWxUZW1wbGF0ZXMucHVzaChjaGlsZC5jbG9uZSh0cnVlKSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdyaWRUb1dvcmxkKGd4OiBudW1iZXIsIGd6OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgejogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiBneCAtIHRoaXMuZ3JpZE9mZnNldC54LFxuICAgICAgejogZ3ogLSB0aGlzLmdyaWRPZmZzZXQueixcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSB3b3JsZFRvR3JpZCh3eDogbnVtYmVyLCB3ejogbnVtYmVyKTogeyBneDogbnVtYmVyOyBnejogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICBneDogTWF0aC5yb3VuZCh3eCArIHRoaXMuZ3JpZE9mZnNldC54KSxcbiAgICAgIGd6OiBNYXRoLnJvdW5kKHd6ICsgdGhpcy5ncmlkT2Zmc2V0LnopLFxuICAgIH07XG4gIH1cblxuICBsb2FkTGV2ZWwobGV2ZWw6IEV4aGliaXRMZXZlbCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudExldmVsID0gbGV2ZWw7XG4gICAgdGhpcy5ncmlkT2Zmc2V0ID0geyB4OiBsZXZlbC5ncmlkV2lkdGggLyAyLCB6OiBsZXZlbC5ncmlkRGVwdGggLyAyIH07XG4gICAgdGhpcy5waWxsYXJNZXNoZXMgPSBbXTtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5sZXZlbEdyb3VwKTtcbiAgICB0aGlzLmNsZWFyUGxhY2VkUHJpc21zKCk7XG4gICAgdGhpcy5jbGVhclJlZWZBbmRXYXRlcigpO1xuICAgIHRoaXMuc2V0QWN0aXZlTW9kdWxlKG51bGwsIDApO1xuXG4gICAgLy8gR2FsbGVyeSBmbG9vciBzbGFiXG4gICAgY29uc3QgcGFkID0gMi42O1xuICAgIGNvbnN0IHNsYWJXID0gbGV2ZWwuZ3JpZFdpZHRoICsgcGFkICogMjtcbiAgICBjb25zdCBzbGFiRCA9IGxldmVsLmdyaWREZXB0aCArIHBhZCAqIDI7XG4gICAgY29uc3QgZmxvb3JHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoc2xhYlcsIDAuNCwgc2xhYkQpO1xuXG4gICAgbGV0IGZsb29yTWF0OiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgICBpZiAodGhpcy5mbG9vclRleCkge1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy5mbG9vclRleC5jbG9uZSgpO1xuICAgICAgdGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIHRleC5yZXBlYXQuc2V0KHNsYWJXIC8gMy41LCBzbGFiRCAvIDMuNSk7XG4gICAgICBmbG9vck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgIG1hcDogdGV4LFxuICAgICAgICBjb2xvcjogJyNiOGQ0ZTgnLFxuICAgICAgICByb3VnaG5lc3M6IDAuNjUsXG4gICAgICAgIG1ldGFsbmVzczogMC4wOCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBmbG9vck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAnIzlmYjhjYycsXG4gICAgICAgIHJvdWdobmVzczogMC43LFxuICAgICAgICBtZXRhbG5lc3M6IDAuMDUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgY29uc3QgZmxvb3JTbGFiID0gbmV3IFRIUkVFLk1lc2goZmxvb3JHZW8sIGZsb29yTWF0KTtcbiAgICBmbG9vclNsYWIucG9zaXRpb24uc2V0KDAsIC0wLjIsIDApO1xuICAgIGZsb29yU2xhYi5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmxldmVsR3JvdXAuYWRkKGZsb29yU2xhYik7XG5cbiAgICAvLyBPdXRlciBhcmNoaXRlY3R1cmFsIGJvcmRlciByaW1cbiAgICBjb25zdCByaW1HZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoc2xhYlcgKyAwLjM1LCAwLjI4LCBzbGFiRCArIDAuMzUpO1xuICAgIGNvbnN0IHJpbU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyMxZTNhNTInLFxuICAgICAgcm91Z2huZXNzOiAwLjQ1LFxuICAgICAgbWV0YWxuZXNzOiAwLjM1LFxuICAgIH0pO1xuICAgIGNvbnN0IHJpbU1lc2ggPSBuZXcgVEhSRUUuTWVzaChyaW1HZW8sIHJpbU1hdCk7XG4gICAgcmltTWVzaC5wb3NpdGlvbi5zZXQoMCwgLTAuMjcsIDApO1xuICAgIHRoaXMubGV2ZWxHcm91cC5hZGQocmltTWVzaCk7XG5cbiAgICAvLyBBY3RpdmUgYmx1ZXByaW50IGZsb29yIHpvbmUgKHN1YnRsZSByZWNlc3NlZCBibHVlIGJsdWVwcmludCBtYXQpXG4gICAgY29uc3QgYnBHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeShsZXZlbC5ncmlkV2lkdGgsIGxldmVsLmdyaWREZXB0aCk7XG4gICAgYnBHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIGNvbnN0IGJwTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnIzEyMzE0YScsXG4gICAgICByb3VnaG5lc3M6IDAuODUsXG4gICAgICBtZXRhbG5lc3M6IDAuMDUsXG4gICAgfSk7XG4gICAgY29uc3QgYnBNZXNoID0gbmV3IFRIUkVFLk1lc2goYnBHZW8sIGJwTWF0KTtcbiAgICBicE1lc2gucG9zaXRpb24uc2V0KDAsIDAuMDA4LCAwKTtcbiAgICBicE1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5sZXZlbEdyb3VwLmFkZChicE1lc2gpO1xuXG4gICAgLy8gQ3Jpc3AgMS1tZXRlciBibHVlcHJpbnQgZ3JpZCBsaW5lc1xuICAgIGNvbnN0IGdyaWRWZXJ0czogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSBsZXZlbC5ncmlkV2lkdGg7IHgrKykge1xuICAgICAgY29uc3Qgd3ggPSB4IC0gdGhpcy5ncmlkT2Zmc2V0Lng7XG4gICAgICBncmlkVmVydHMucHVzaCh3eCwgMC4wMTUsIC10aGlzLmdyaWRPZmZzZXQueiwgd3gsIDAuMDE1LCB0aGlzLmdyaWRPZmZzZXQueik7XG4gICAgfVxuICAgIGZvciAobGV0IHogPSAwOyB6IDw9IGxldmVsLmdyaWREZXB0aDsgeisrKSB7XG4gICAgICBjb25zdCB3eiA9IHogLSB0aGlzLmdyaWRPZmZzZXQuejtcbiAgICAgIGdyaWRWZXJ0cy5wdXNoKC10aGlzLmdyaWRPZmZzZXQueCwgMC4wMTUsIHd6LCB0aGlzLmdyaWRPZmZzZXQueCwgMC4wMTUsIHd6KTtcbiAgICB9XG4gICAgY29uc3QgZ3JpZEdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGdyaWRHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5GbG9hdDMyQnVmZmVyQXR0cmlidXRlKGdyaWRWZXJ0cywgMykpO1xuICAgIGNvbnN0IGdyaWRMaW5lcyA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoXG4gICAgICBncmlkR2VvLFxuICAgICAgbmV3IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsKHsgY29sb3I6ICcjMzhiZGY4JywgdHJhbnNwYXJlbnQ6IHRydWUsIG9wYWNpdHk6IDAuMjggfSksXG4gICAgKTtcbiAgICB0aGlzLmxldmVsR3JvdXAuYWRkKGdyaWRMaW5lcyk7XG5cbiAgICAvLyBTdWJ0bGUgc3VnZ2VzdGVkIGJsdWVwcmludCBmb290cHJpbnRzIG9uIHRoZSBmbG9vciAoc29mdCBhcmNoaXRlY3R1cmFsIGNoYWxrIGxpbmVzKVxuICAgIGZvciAoY29uc3Qgc3VnIG9mIGxldmVsLnN1Z2dlc3RlZFBsYWNlbWVudHMpIHtcbiAgICAgIGNvbnN0IHNwZWMgPSBsZXZlbC5tb2R1bGVzLmZpbmQoKG0pID0+IG0uaWQgPT09IHN1Zy5tb2R1bGVJZCk7XG4gICAgICBpZiAoIXNwZWMpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcG9seSA9IGdldFByaXNtUG9seWdvbihzcGVjLmtpbmQsIHNwZWMud2lkdGgsIHNwZWMuZGVwdGgsIHN1Zy5neCwgc3VnLmd6LCBzdWcucm90KTtcbiAgICAgIGNvbnN0IHB0czogVEhSRUUuVmVjdG9yM1tdID0gW107XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvbHkubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IHRoaXMuZ3JpZFRvV29ybGQocG9seVtpXS54LCBwb2x5W2ldLnopO1xuICAgICAgICBjb25zdCBiID0gdGhpcy5ncmlkVG9Xb3JsZChwb2x5WyhpICsgMSkgJSBwb2x5Lmxlbmd0aF0ueCwgcG9seVsoaSArIDEpICUgcG9seS5sZW5ndGhdLnopO1xuICAgICAgICBwdHMucHVzaChuZXcgVEhSRUUuVmVjdG9yMyhhLngsIDAuMDI1LCBhLnopLCBuZXcgVEhSRUUuVmVjdG9yMyhiLngsIDAuMDI1LCBiLnopKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGd1aWRlR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCkuc2V0RnJvbVBvaW50cyhwdHMpO1xuICAgICAgY29uc3QgZ3VpZGVMaW5lcyA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoXG4gICAgICAgIGd1aWRlR2VvLFxuICAgICAgICBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogJyM3ZGQzZmMnLCB0cmFuc3BhcmVudDogdHJ1ZSwgb3BhY2l0eTogMC41NSB9KSxcbiAgICAgICk7XG4gICAgICB0aGlzLmxldmVsR3JvdXAuYWRkKGd1aWRlTGluZXMpO1xuICAgIH1cblxuICAgIC8vIE1hc3NpdmUgYXJjaGl0ZWN0dXJhbCBzdHJ1Y3R1cmFsIHBpbGxhcnNcbiAgICBmb3IgKGNvbnN0IHBpbGxhciBvZiBsZXZlbC5waWxsYXJzKSB7XG4gICAgICBjb25zdCBwR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGNvbnN0IGN4ID0gcGlsbGFyLmd4ICsgcGlsbGFyLndpZHRoIC8gMiAtIHRoaXMuZ3JpZE9mZnNldC54O1xuICAgICAgY29uc3QgY3ogPSBwaWxsYXIuZ3ogKyBwaWxsYXIuZGVwdGggLyAyIC0gdGhpcy5ncmlkT2Zmc2V0Lno7XG5cbiAgICAgIGxldCBwaWxsYXJNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgaWYgKHRoaXMucGlsbGFyVGV4KSB7XG4gICAgICAgIGNvbnN0IHBUZXggPSB0aGlzLnBpbGxhclRleC5jbG9uZSgpO1xuICAgICAgICBwVGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgICAgcFRleC5yZXBlYXQuc2V0KDEuMiwgcGlsbGFyLmhlaWdodCAvIDIuMCk7XG4gICAgICAgIHBpbGxhck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgICAgbWFwOiBwVGV4LFxuICAgICAgICAgIGNvbG9yOiAnI2RjZTRlYycsXG4gICAgICAgICAgcm91Z2huZXNzOiAwLjY4LFxuICAgICAgICAgIG1ldGFsbmVzczogMC4wNixcbiAgICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgICBvcGFjaXR5OiAxLjAsXG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcGlsbGFyTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgICBjb2xvcjogJyNjYmQ1ZTEnLFxuICAgICAgICAgIHJvdWdobmVzczogMC43MixcbiAgICAgICAgICBtZXRhbG5lc3M6IDAuMDUsXG4gICAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgICAgb3BhY2l0eTogMS4wLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgc2hhZnQgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgbmV3IFRIUkVFLkJveEdlb21ldHJ5KHBpbGxhci53aWR0aCAtIDAuMDgsIHBpbGxhci5oZWlnaHQsIHBpbGxhci5kZXB0aCAtIDAuMDgpLFxuICAgICAgICBwaWxsYXJNYXQsXG4gICAgICApO1xuICAgICAgc2hhZnQucG9zaXRpb24uc2V0KGN4LCBwaWxsYXIuaGVpZ2h0IC8gMiwgY3opO1xuICAgICAgc2hhZnQuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBzaGFmdC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHBHcm91cC5hZGQoc2hhZnQpO1xuICAgICAgdGhpcy5waWxsYXJNZXNoZXMucHVzaChzaGFmdCk7XG5cbiAgICAgIC8vIERhcmsgYnJ1c2hlZCBzdGVlbCBiYXNlIGNvbGxhciAmIHRvcCBjYXBpdGFsXG4gICAgICBjb25zdCBzdGVlbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAnIzMzNDE1NScsXG4gICAgICAgIHJvdWdobmVzczogMC4zNSxcbiAgICAgICAgbWV0YWxuZXNzOiAwLjY1LFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMS4wLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBiYXNlQ29sbGFyID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeShwaWxsYXIud2lkdGggKyAwLjA0LCAwLjI0LCBwaWxsYXIuZGVwdGggKyAwLjA0KSxcbiAgICAgICAgc3RlZWxNYXQsXG4gICAgICApO1xuICAgICAgYmFzZUNvbGxhci5wb3NpdGlvbi5zZXQoY3gsIDAuMTIsIGN6KTtcbiAgICAgIGJhc2VDb2xsYXIuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBiYXNlQ29sbGFyLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgcEdyb3VwLmFkZChiYXNlQ29sbGFyKTtcbiAgICAgIHRoaXMucGlsbGFyTWVzaGVzLnB1c2goYmFzZUNvbGxhcik7XG5cbiAgICAgIGNvbnN0IGNhcCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkocGlsbGFyLndpZHRoICsgMC4xLCAwLjIyLCBwaWxsYXIuZGVwdGggKyAwLjEpLFxuICAgICAgICBzdGVlbE1hdCxcbiAgICAgICk7XG4gICAgICBjYXAucG9zaXRpb24uc2V0KGN4LCBwaWxsYXIuaGVpZ2h0ICsgMC4wNiwgY3opO1xuICAgICAgY2FwLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgcEdyb3VwLmFkZChjYXApO1xuICAgICAgdGhpcy5waWxsYXJNZXNoZXMucHVzaChjYXApO1xuXG4gICAgICAvLyBTdWJ0bGUgYnJhc3MgYWNjZW50IGJhbmQgbmVhciBiYXNlXG4gICAgICBjb25zdCBicmFzc01hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAnI2Q5NzcwNicsXG4gICAgICAgIHJvdWdobmVzczogMC4zLFxuICAgICAgICBtZXRhbG5lc3M6IDAuOCxcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDEuMCxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgYmFuZCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkocGlsbGFyLndpZHRoICsgMC4wNiwgMC4wNiwgcGlsbGFyLmRlcHRoICsgMC4wNiksXG4gICAgICAgIGJyYXNzTWF0LFxuICAgICAgKTtcbiAgICAgIGJhbmQucG9zaXRpb24uc2V0KGN4LCAwLjI3LCBjeik7XG4gICAgICBwR3JvdXAuYWRkKGJhbmQpO1xuICAgICAgdGhpcy5waWxsYXJNZXNoZXMucHVzaChiYW5kKTtcblxuICAgICAgdGhpcy5sZXZlbEdyb3VwLmFkZChwR3JvdXApO1xuICAgIH1cblxuICAgIHRoaXMucmVzZXRDYW1lcmEoKTtcbiAgfVxuXG4gIHJlc2V0Q2FtZXJhKCk6IHZvaWQge1xuICAgIGNvbnN0IHNwYW4gPSB0aGlzLmN1cnJlbnRMZXZlbCA/IE1hdGgubWF4KHRoaXMuY3VycmVudExldmVsLmdyaWRXaWR0aCwgdGhpcy5jdXJyZW50TGV2ZWwuZ3JpZERlcHRoKSA6IDEwO1xuICAgIGNvbnN0IGRpc3QgPSBzcGFuICogMS4zODtcbiAgICAvLyBGcmFtZSBmcm9tIGZyb250LWxlZnQgaXNvbWV0cmljIGFuZ2xlIHNvIHRhbmtzICYgd2VsZGVkIHNlYW1zIHNpdCB1bm9ic3RydWN0ZWQgaW4gY2VudGVyLWxlZnRcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoLWRpc3QgKiAwLjc4LCBkaXN0ICogMC44NCwgZGlzdCAqIDAuOTIpO1xuICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLjksIDEuMCwgMC4yKTtcbiAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICB9XG5cbiAgcm90YXRlQ2FtZXJhQnkoZGVsdGFBbmdsZVJhZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgb2Zmc2V0ID0gdGhpcy5jYW1lcmEucG9zaXRpb24uY2xvbmUoKS5zdWIodGhpcy5jb250cm9scy50YXJnZXQpO1xuICAgIG9mZnNldC5hcHBseUF4aXNBbmdsZShuZXcgVEhSRUUuVmVjdG9yMygwLCAxLCAwKSwgZGVsdGFBbmdsZVJhZCk7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weSh0aGlzLmNvbnRyb2xzLnRhcmdldCkuYWRkKG9mZnNldCk7XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgfVxuXG4gIHNldFhyYXlNb2RlKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnhyYXlNb2RlID0gZW5hYmxlZDtcbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnByaXNtVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgaXNTZWwgPSB2aXMuaWQgPT09IHRoaXMuc2VsZWN0ZWRQbGFjZWRJZCB8fCB2aXMuaWQgPT09IHRoaXMuaG92ZXJlZFBsYWNlZElkO1xuICAgICAgdmlzLmdsYXNzTWVzaC5tYXRlcmlhbCA9IGVuYWJsZWRcbiAgICAgICAgPyB0aGlzLmdsYXNzWHJheU1hdFxuICAgICAgICA6IGlzU2VsXG4gICAgICAgICAgPyB0aGlzLmdsYXNzU2VsZWN0ZWRNYXRcbiAgICAgICAgICA6IHRoaXMuZ2xhc3NOb3JtYWxNYXQ7XG4gICAgICB2aXMuZnJhbWVMaW5lcy5tYXRlcmlhbCA9IGVuYWJsZWQgPyB0aGlzLmZyYW1lWHJheU1hdCA6IHRoaXMuZnJhbWVOb3JtYWxNYXQ7XG4gICAgICB2aXMud2lyZU1lc2gudmlzaWJsZSA9IGVuYWJsZWQ7XG4gICAgfVxuICAgIGZvciAoY29uc3QgcG0gb2YgdGhpcy5waWxsYXJNZXNoZXMpIHtcbiAgICAgIGNvbnN0IG1hdCA9IHBtLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgbWF0Lm9wYWNpdHkgPSBlbmFibGVkID8gMC4zIDogMS4wO1xuICAgICAgbWF0LmRlcHRoV3JpdGUgPSAhZW5hYmxlZDtcbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkU2VhbVZpc3VhbHMoKTtcbiAgfVxuXG4gIHNldFNlbGVjdGVkUGxhY2VkKG1vZHVsZUlkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZFBsYWNlZElkID0gbW9kdWxlSWQ7XG4gICAgdGhpcy5yZWZyZXNoUHJpc21NYXRlcmlhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFByaXNtTWF0ZXJpYWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMucHJpc21WaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICBpZiAodGhpcy54cmF5TW9kZSkge1xuICAgICAgICB2aXMuZ2xhc3NNZXNoLm1hdGVyaWFsID0gdGhpcy5nbGFzc1hyYXlNYXQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBpc1NlbCA9IHZpcy5pZCA9PT0gdGhpcy5zZWxlY3RlZFBsYWNlZElkIHx8IHZpcy5pZCA9PT0gdGhpcy5ob3ZlcmVkUGxhY2VkSWQ7XG4gICAgICAgIHZpcy5nbGFzc01lc2gubWF0ZXJpYWwgPSBpc1NlbCA/IHRoaXMuZ2xhc3NTZWxlY3RlZE1hdCA6IHRoaXMuZ2xhc3NOb3JtYWxNYXQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc2V0QWN0aXZlTW9kdWxlKHNwZWM6IFByaXNtTW9kdWxlU3BlYyB8IG51bGwsIHJvdDogUm90YXRpb25EZWcpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZHVsZSA9IHNwZWM7XG4gICAgdGhpcy5hY3RpdmVSb3QgPSByb3Q7XG4gICAgdGhpcy5jbGVhckdyb3VwKHRoaXMuZ2hvc3RHcm91cCk7XG4gICAgdGhpcy5naG9zdE1lc2ggPSBudWxsO1xuICAgIHRoaXMuZ2hvc3RFZGdlcyA9IG51bGw7XG4gICAgdGhpcy5naG9zdFBvcyA9IG51bGw7XG5cbiAgICBpZiAoIXNwZWMpIHJldHVybjtcbiAgICBjb25zdCBsb2NhbFBvbHkgPSBnZXRQcmlzbVBvbHlnb24oc3BlYy5raW5kLCBzcGVjLndpZHRoLCBzcGVjLmRlcHRoLCAwLCAwLCByb3QpO1xuICAgIGNvbnN0IGdlbyA9IHRoaXMuYnVpbGRQcmlzbUdlb21ldHJ5KGxvY2FsUG9seSwgc3BlYy5oZWlnaHQsIGZhbHNlKTtcbiAgICB0aGlzLmdob3N0TWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgdGhpcy5naG9zdFZhbGlkTWF0KTtcbiAgICB0aGlzLmdob3N0RWRnZXMgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKG5ldyBUSFJFRS5FZGdlc0dlb21ldHJ5KGdlbywgMTUpLCB0aGlzLmdob3N0RWRnZVZhbGlkTWF0KTtcbiAgICB0aGlzLmdob3N0R3JvdXAuYWRkKHRoaXMuZ2hvc3RNZXNoKTtcbiAgICB0aGlzLmdob3N0R3JvdXAuYWRkKHRoaXMuZ2hvc3RFZGdlcyk7XG4gICAgdGhpcy5naG9zdEdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgfVxuXG4gIHN5bmNQbGFjZWRQcmlzbXMocGxhY2VkOiBQbGFjZWRQcmlzbVtdLCBtZXRyaWNzOiBDb21wb3NpdGVNZXRyaWNzKTogdm9pZCB7XG4gICAgdGhpcy5wbGFjZWRQcmlzbXMgPSBwbGFjZWQ7XG4gICAgdGhpcy5jdXJyZW50U2VhbXMgPSBtZXRyaWNzLnNlYW1zO1xuXG4gICAgdGhpcy5jbGVhclBsYWNlZFByaXNtcygpO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHBsYWNlZCkge1xuICAgICAgY29uc3QgcG9seSA9IGdldFByaXNtUG9seWdvbihwLnNwZWMua2luZCwgcC5zcGVjLndpZHRoLCBwLnNwZWMuZGVwdGgsIHAuZ3gsIHAuZ3osIHAucm90KTtcbiAgICAgIGNvbnN0IHdvcmxkUG9seSA9IHBvbHkubWFwKChwdCkgPT4gdGhpcy5ncmlkVG9Xb3JsZChwdC54LCBwdC56KSk7XG4gICAgICBjb25zdCBnZW8gPSB0aGlzLmJ1aWxkUHJpc21HZW9tZXRyeSh3b3JsZFBvbHksIHAuc3BlYy5oZWlnaHQsIGZhbHNlKTtcblxuICAgICAgY29uc3QgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGdyb3VwLnVzZXJEYXRhLm1vZHVsZUlkID0gcC5zcGVjLmlkO1xuXG4gICAgICAvLyBTdWJ0bGUgYXJjaGl0ZWN0dXJhbCBzaWxpY29uZSBiYXNlcGxhdGUgb24gZmxvb3JcbiAgICAgIGNvbnN0IGJhc2VHZW8gPSB0aGlzLmJ1aWxkRmxhdFBvbHlnb25HZW9tZXRyeSh3b3JsZFBvbHksIDAuMDQpO1xuICAgICAgY29uc3QgYmFzZU1lc2ggPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgYmFzZUdlbyxcbiAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgICBjb2xvcjogJyMxZTNhNWYnLFxuICAgICAgICAgIHJvdWdobmVzczogMC40LFxuICAgICAgICAgIG1ldGFsbmVzczogMC4yLFxuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICBiYXNlTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIGdyb3VwLmFkZChiYXNlTWVzaCk7XG5cbiAgICAgIC8vIE1haW4gdHJhbnNsdWNlbnQgZ2xhc3MgYm9keVxuICAgICAgY29uc3QgaXNTZWwgPSBwLnNwZWMuaWQgPT09IHRoaXMuc2VsZWN0ZWRQbGFjZWRJZDtcbiAgICAgIGNvbnN0IGdsYXNzTWVzaCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBnZW8sXG4gICAgICAgIHRoaXMueHJheU1vZGUgPyB0aGlzLmdsYXNzWHJheU1hdCA6IGlzU2VsID8gdGhpcy5nbGFzc1NlbGVjdGVkTWF0IDogdGhpcy5nbGFzc05vcm1hbE1hdCxcbiAgICAgICk7XG4gICAgICBnbGFzc01lc2gudXNlckRhdGEubW9kdWxlSWQgPSBwLnNwZWMuaWQ7XG4gICAgICBnbGFzc01lc2gucmVuZGVyT3JkZXIgPSAzO1xuICAgICAgZ3JvdXAuYWRkKGdsYXNzTWVzaCk7XG5cbiAgICAgIC8vIENyaXNwIGFyY2hpdGVjdHVyYWwgZWRnZSBmcmFtZVxuICAgICAgY29uc3QgZWRnZXNHZW8gPSBuZXcgVEhSRUUuRWRnZXNHZW9tZXRyeShnZW8sIDEyKTtcbiAgICAgIGNvbnN0IGZyYW1lTGluZXMgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKFxuICAgICAgICBlZGdlc0dlbyxcbiAgICAgICAgdGhpcy54cmF5TW9kZSA/IHRoaXMuZnJhbWVYcmF5TWF0IDogdGhpcy5mcmFtZU5vcm1hbE1hdCxcbiAgICAgICk7XG4gICAgICBmcmFtZUxpbmVzLnJlbmRlck9yZGVyID0gNDtcbiAgICAgIGdyb3VwLmFkZChmcmFtZUxpbmVzKTtcblxuICAgICAgLy8gRXh0cmEgZGlhZ29uYWwgd2lyZWZyYW1lIGZvciBYLXJheSBtb2RlXG4gICAgICBjb25zdCB3aXJlR2VvID0gbmV3IFRIUkVFLldpcmVmcmFtZUdlb21ldHJ5KGdlbyk7XG4gICAgICBjb25zdCB3aXJlTWVzaCA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoXG4gICAgICAgIHdpcmVHZW8sXG4gICAgICAgIG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAnIzM4YmRmOCcsIHRyYW5zcGFyZW50OiB0cnVlLCBvcGFjaXR5OiAwLjI1IH0pLFxuICAgICAgKTtcbiAgICAgIHdpcmVNZXNoLnZpc2libGUgPSB0aGlzLnhyYXlNb2RlO1xuICAgICAgZ3JvdXAuYWRkKHdpcmVNZXNoKTtcblxuICAgICAgLy8gSW5uZXIgd2F0ZXIgdm9sdW1lIChpbml0aWFsbHkgc2NhbGVkIFkgPSAwIHVudGlsIGZpbGxlZCEpXG4gICAgICBjb25zdCBpbnNldFBvbHkgPSB0aGlzLmluc2V0UG9seWdvbih3b3JsZFBvbHksIDAuMDU1KTtcbiAgICAgIGNvbnN0IHdhdGVyTWF0cyA9IHRoaXMuY3JlYXRlV2F0ZXJNYXRlcmlhbHMoKTtcbiAgICAgIGNvbnN0IHdhdGVyQm9keUdlbyA9IHRoaXMuYnVpbGRQcmlzbUdlb21ldHJ5KGluc2V0UG9seSwgcC5zcGVjLmhlaWdodCAqIDAuOSwgdHJ1ZSk7XG4gICAgICBjb25zdCB3YXRlck1lc2ggPSBuZXcgVEhSRUUuTWVzaCh3YXRlckJvZHlHZW8sIHdhdGVyTWF0cy5ib2R5KTtcbiAgICAgIHdhdGVyTWVzaC5zY2FsZS55ID0gTWF0aC5tYXgoMC4wMDEsIHRoaXMud2F0ZXJGaWxsQ3VycmVudCk7XG4gICAgICB3YXRlck1lc2gudmlzaWJsZSA9IHRoaXMud2F0ZXJGaWxsQ3VycmVudCA+IDAuMDE7XG4gICAgICB3YXRlck1lc2gucmVuZGVyT3JkZXIgPSAyO1xuICAgICAgZ3JvdXAuYWRkKHdhdGVyTWVzaCk7XG5cbiAgICAgIGNvbnN0IHdhdGVyVG9wR2VvID0gdGhpcy5idWlsZEZsYXRQb2x5Z29uR2VvbWV0cnkoaW5zZXRQb2x5LCAwKTtcbiAgICAgIGNvbnN0IHdhdGVyVG9wTWVzaCA9IG5ldyBUSFJFRS5NZXNoKHdhdGVyVG9wR2VvLCB3YXRlck1hdHMudG9wKTtcbiAgICAgIHdhdGVyVG9wTWVzaC5wb3NpdGlvbi55ID0gcC5zcGVjLmhlaWdodCAqIDAuOSAqIHRoaXMud2F0ZXJGaWxsQ3VycmVudDtcbiAgICAgIHdhdGVyVG9wTWVzaC52aXNpYmxlID0gdGhpcy53YXRlckZpbGxDdXJyZW50ID4gMC4wMTtcbiAgICAgIHdhdGVyVG9wTWVzaC5yZW5kZXJPcmRlciA9IDI7XG4gICAgICBncm91cC5hZGQod2F0ZXJUb3BNZXNoKTtcblxuICAgICAgdGhpcy5wbGFjZWRHcm91cC5hZGQoZ3JvdXApO1xuICAgICAgdGhpcy5wcmlzbVZpc3VhbHMuc2V0KHAuc3BlYy5pZCwge1xuICAgICAgICBpZDogcC5zcGVjLmlkLFxuICAgICAgICBncm91cCxcbiAgICAgICAgZ2xhc3NNZXNoLFxuICAgICAgICB3aXJlTWVzaCxcbiAgICAgICAgZnJhbWVMaW5lcyxcbiAgICAgICAgd2F0ZXJNZXNoLFxuICAgICAgICB3YXRlclRvcE1lc2gsXG4gICAgICAgIHdhdGVyTWF0OiB3YXRlck1hdHMuYm9keSxcbiAgICAgICAgd2F0ZXJUb3BNYXQ6IHdhdGVyTWF0cy50b3AsXG4gICAgICAgIGhlaWdodDogcC5zcGVjLmhlaWdodCxcbiAgICAgICAgcG9seSxcbiAgICAgICAgY2VudHJvaWQ6IGdldFBvbHlnb25DZW50cm9pZChwb2x5KSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVidWlsZFNlYW1WaXN1YWxzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRTZWFtVmlzdWFscygpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5zZWFtR3JvdXApO1xuICAgIGNvbnN0IG1hdCA9IHRoaXMueHJheU1vZGUgPyB0aGlzLnNlYW1YcmF5TWF0IDogdGhpcy5zZWFtTm9ybWFsTWF0O1xuXG4gICAgZm9yIChjb25zdCBzZWFtIG9mIHRoaXMuY3VycmVudFNlYW1zKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5ncmlkVG9Xb3JsZChzZWFtLnAwLngsIHNlYW0ucDAueik7XG4gICAgICBjb25zdCBiID0gdGhpcy5ncmlkVG9Xb3JsZChzZWFtLnAxLngsIHNlYW0ucDEueik7XG4gICAgICBjb25zdCBkeCA9IGIueCAtIGEueDtcbiAgICAgIGNvbnN0IGR6ID0gYi56IC0gYS56O1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHopO1xuICAgICAgaWYgKGxlbiA8IDFlLTQpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBwbGFuZUdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KGxlbiAtIDAuMDQsIHNlYW0uaGVpZ2h0IC0gMC4wNCk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2gocGxhbmVHZW8sIG1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldCgoYS54ICsgYi54KSAqIDAuNSwgc2VhbS5oZWlnaHQgKiAwLjUgKyAwLjAyLCAoYS56ICsgYi56KSAqIDAuNSk7XG4gICAgICBtZXNoLnJvdGF0aW9uLnkgPSAtTWF0aC5hdGFuMihkeiwgZHgpO1xuICAgICAgbWVzaC5yZW5kZXJPcmRlciA9IDU7XG4gICAgICB0aGlzLnNlYW1Hcm91cC5hZGQobWVzaCk7XG5cbiAgICAgIGlmICh0aGlzLnhyYXlNb2RlKSB7XG4gICAgICAgIGNvbnN0IGVkZ2UgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKFxuICAgICAgICAgIG5ldyBUSFJFRS5FZGdlc0dlb21ldHJ5KHBsYW5lR2VvKSxcbiAgICAgICAgICBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogJyNmYjkyM2MnIH0pLFxuICAgICAgICApO1xuICAgICAgICBlZGdlLnBvc2l0aW9uLmNvcHkobWVzaC5wb3NpdGlvbik7XG4gICAgICAgIGVkZ2Uucm90YXRpb24uY29weShtZXNoLnJvdGF0aW9uKTtcbiAgICAgICAgZWRnZS5yZW5kZXJPcmRlciA9IDY7XG4gICAgICAgIHRoaXMuc2VhbUdyb3VwLmFkZChlZGdlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogVHJpZ2dlcnMgdGhlIHNoaW1tZXJpbmcgd2F0ZXIgZmlsbCwgcmVlZiBjb3JhbCBwbGFjZW1lbnQsIGJ1YmJsZXMsIGFuZCBhbmltYXRlZCBzd2ltbWluZyBmaXNoIVxuICAgKi9cbiAgdHJpZ2dlckV4aGliaXRGaWxsKGluc3RhbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJSZWVmQW5kV2F0ZXIoKTtcbiAgICB0aGlzLndhdGVyRmlsbFRhcmdldCA9IDEuMDtcbiAgICB0aGlzLndhdGVyRmlsbEN1cnJlbnQgPSBpbnN0YW50ID8gMS4wIDogMC4wMjtcblxuICAgIGlmICh0aGlzLnBsYWNlZFByaXNtcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IHBvbHlzID0gdGhpcy5wbGFjZWRQcmlzbXMubWFwKChwKSA9PlxuICAgICAgZ2V0UHJpc21Qb2x5Z29uKHAuc3BlYy5raW5kLCBwLnNwZWMud2lkdGgsIHAuc3BlYy5kZXB0aCwgcC5neCwgcC5neiwgcC5yb3QpLFxuICAgICk7XG5cbiAgICAvLyBQbGFjZSBjb3JhbCAmIGtlbHAgcHJvcHMgb24gZmxvb3Igb2YgZWFjaCBwcmlzbVxuICAgIHRoaXMucGxhY2VkUHJpc21zLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgcG9seSA9IHBvbHlzW2lkeF07XG4gICAgICBjb25zdCBjZW50cm9pZCA9IGdldFBvbHlnb25DZW50cm9pZChwb2x5KTtcbiAgICAgIGlmICh0aGlzLmNvcmFsVGVtcGxhdGVzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgcHJvcENvdW50ID0gcC5zcGVjLmtpbmQgPT09ICdyZWN0JyA/IDIgOiAxO1xuICAgICAgICBmb3IgKGxldCBrID0gMDsgayA8IHByb3BDb3VudDsgaysrKSB7XG4gICAgICAgICAgY29uc3QgdHBsID0gdGhpcy5jb3JhbFRlbXBsYXRlc1soaWR4ICsgaykgJSB0aGlzLmNvcmFsVGVtcGxhdGVzLmxlbmd0aF07XG4gICAgICAgICAgY29uc3QgY2xvbmUgPSB0cGwuY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3Qgb2ZmWCA9IChrIC0gKHByb3BDb3VudCAtIDEpICogMC41KSAqIDAuOTtcbiAgICAgICAgICBjb25zdCBvZmZaID0gKChpZHggKyBrKSAlIDIgPT09IDAgPyAwLjM1IDogLTAuMzUpO1xuICAgICAgICAgIGxldCBneCA9IGNlbnRyb2lkLnggKyBvZmZYO1xuICAgICAgICAgIGxldCBneiA9IGNlbnRyb2lkLnogKyBvZmZaO1xuICAgICAgICAgIGlmICghcG9pbnRJblBvbHlnb24oZ3gsIGd6LCBwb2x5LCAwLjM1KSkge1xuICAgICAgICAgICAgZ3ggPSBjZW50cm9pZC54O1xuICAgICAgICAgICAgZ3ogPSBjZW50cm9pZC56O1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCB3cCA9IHRoaXMuZ3JpZFRvV29ybGQoZ3gsIGd6KTtcbiAgICAgICAgICBjbG9uZS5wb3NpdGlvbi5zZXQod3AueCwgMC4wNCwgd3Aueik7XG4gICAgICAgICAgY2xvbmUucm90YXRpb24ueSA9IChpZHggKiAxLjcgKyBrICogMi4zKSAlIChNYXRoLlBJICogMik7XG4gICAgICAgICAgY29uc3Qgc2MgPSAwLjYyICsgKChpZHggKyBrKSAlIDMpICogMC4xNDtcbiAgICAgICAgICBjbG9uZS5zY2FsZS5zZXRTY2FsYXIoc2MpO1xuICAgICAgICAgIHRoaXMucmVlZkdyb3VwLmFkZChjbG9uZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFNwYXduIDYtMTAgcGxheWZ1bCByZWVmIGZpc2ggc3dpbW1pbmcgdGhyb3VnaCB0aGUgY29tcG9zaXRlIHRhbmshXG4gICAgY29uc3QgdG90YWxGaXNoID0gTWF0aC5taW4oMTAsIE1hdGgubWF4KDUsIHRoaXMucGxhY2VkUHJpc21zLmxlbmd0aCAqIDMpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRvdGFsRmlzaDsgaSsrKSB7XG4gICAgICBjb25zdCBwSWR4ID0gaSAlIHRoaXMucGxhY2VkUHJpc21zLmxlbmd0aDtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBsYWNlZFByaXNtc1twSWR4XTtcbiAgICAgIGNvbnN0IGNlbnRyb2lkID0gZ2V0UG9seWdvbkNlbnRyb2lkKHBvbHlzW3BJZHhdKTtcbiAgICAgIGNvbnN0IHdwID0gdGhpcy5ncmlkVG9Xb3JsZChjZW50cm9pZC54LCBjZW50cm9pZC56KTtcblxuICAgICAgY29uc3QgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGxldCBib2R5OiBUSFJFRS5PYmplY3QzRDtcbiAgICAgIGlmICh0aGlzLmZpc2hUZW1wbGF0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgICBib2R5ID0gdGhpcy5maXNoVGVtcGxhdGVzW2kgJSB0aGlzLmZpc2hUZW1wbGF0ZXMubGVuZ3RoXS5jbG9uZSh0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJvZHkgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgICBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoMC4xOCwgMTAsIDgpLFxuICAgICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAnI2Y5NzMxNicsIHJvdWdobmVzczogMC4zIH0pLFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgY29uc3Qgc2NhbGUgPSAwLjU4ICsgKGkgJSAzKSAqIDAuMTQ7XG4gICAgICBib2R5LnNjYWxlLnNldFNjYWxhcihzY2FsZSk7XG4gICAgICBncm91cC5hZGQoYm9keSk7XG5cbiAgICAgIGNvbnN0IHN0YXJ0WSA9IDAuNTUgKyAoKGkgKiAwLjM3KSAlIE1hdGgubWF4KDAuNiwgcC5zcGVjLmhlaWdodCAqIDAuNjIpKTtcbiAgICAgIGNvbnN0IHBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgICB3cC54ICsgKChpICUgMykgLSAxKSAqIDAuNDUsXG4gICAgICAgIHN0YXJ0WSxcbiAgICAgICAgd3AueiArIChNYXRoLmZsb29yKGkgLyAzKSAtIDEpICogMC4zNSxcbiAgICAgICk7XG4gICAgICBncm91cC5wb3NpdGlvbi5jb3B5KHBvcyk7XG4gICAgICB0aGlzLnJlZWZHcm91cC5hZGQoZ3JvdXApO1xuXG4gICAgICB0aGlzLmZpc2hlcy5wdXNoKHtcbiAgICAgICAgZ3JvdXAsXG4gICAgICAgIGJvZHksXG4gICAgICAgIHByaXNtSW5kZXg6IHBJZHgsXG4gICAgICAgIHBvcyxcbiAgICAgICAgdmVsOiBuZXcgVEhSRUUuVmVjdG9yMygwLjUsIDAsIDAuMiksXG4gICAgICAgIHRhcmdldDogdGhpcy5waWNrRmlzaFRhcmdldChwSWR4LCBwb2x5cyksXG4gICAgICAgIHNwZWVkOiAwLjcyICsgKGkgJSA0KSAqIDAuMTgsXG4gICAgICAgIHBoYXNlOiBpICogMS40LFxuICAgICAgICBiYXNlU2NhbGU6IHNjYWxlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gUmlzaW5nIHRyYW5zbHVjZW50IGJ1YmJsZSBwYXJ0aWNsZXNcbiAgICBjb25zdCBidWJibGVDb3VudCA9IDQ4O1xuICAgIGNvbnN0IHBvc2l0aW9ucyA9IG5ldyBGbG9hdDMyQXJyYXkoYnViYmxlQ291bnQgKiAzKTtcbiAgICB0aGlzLmJ1YmJsZURhdGEgPSBuZXcgRmxvYXQzMkFycmF5KGJ1YmJsZUNvdW50ICogNCk7IC8vIHgsIHosIG1heEgsIHNwZWVkXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWJibGVDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBwSWR4ID0gaSAlIHRoaXMucGxhY2VkUHJpc21zLmxlbmd0aDtcbiAgICAgIGNvbnN0IHBvbHkgPSBwb2x5c1twSWR4XTtcbiAgICAgIGNvbnN0IGMgPSBnZXRQb2x5Z29uQ2VudHJvaWQocG9seSk7XG4gICAgICBjb25zdCByeCA9IGMueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuNDtcbiAgICAgIGNvbnN0IHJ6ID0gYy56ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS40O1xuICAgICAgY29uc3QgdXNlWCA9IHBvaW50SW5Qb2x5Z29uKHJ4LCByeiwgcG9seSwgMC4yNSkgPyByeCA6IGMueDtcbiAgICAgIGNvbnN0IHVzZVogPSBwb2ludEluUG9seWdvbihyeCwgcnosIHBvbHksIDAuMjUpID8gcnogOiBjLno7XG4gICAgICBjb25zdCB3cCA9IHRoaXMuZ3JpZFRvV29ybGQodXNlWCwgdXNlWik7XG4gICAgICBjb25zdCBtYXhIID0gdGhpcy5wbGFjZWRQcmlzbXNbcElkeF0uc3BlYy5oZWlnaHQgKiAwLjg1O1xuICAgICAgcG9zaXRpb25zW2kgKiAzXSA9IHdwLng7XG4gICAgICBwb3NpdGlvbnNbaSAqIDMgKyAxXSA9IE1hdGgucmFuZG9tKCkgKiBtYXhIO1xuICAgICAgcG9zaXRpb25zW2kgKiAzICsgMl0gPSB3cC56O1xuICAgICAgdGhpcy5idWJibGVEYXRhW2kgKiA0XSA9IHdwLng7XG4gICAgICB0aGlzLmJ1YmJsZURhdGFbaSAqIDQgKyAxXSA9IHdwLno7XG4gICAgICB0aGlzLmJ1YmJsZURhdGFbaSAqIDQgKyAyXSA9IG1heEg7XG4gICAgICB0aGlzLmJ1YmJsZURhdGFbaSAqIDQgKyAzXSA9IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC41NTtcbiAgICB9XG4gICAgY29uc3QgYkdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGJHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUocG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgYk1hdCA9IG5ldyBUSFJFRS5Qb2ludHNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyNlMGYyZmUnLFxuICAgICAgc2l6ZTogMC4xNCxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC43MixcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuYnViYmxlUG9pbnRzID0gbmV3IFRIUkVFLlBvaW50cyhiR2VvLCBiTWF0KTtcbiAgICB0aGlzLmJ1YmJsZVBvaW50cy5yZW5kZXJPcmRlciA9IDQ7XG4gICAgdGhpcy5yZWVmR3JvdXAuYWRkKHRoaXMuYnViYmxlUG9pbnRzKTtcbiAgfVxuXG4gIHByaXZhdGUgcGlja0Zpc2hUYXJnZXQocHJpc21JZHg6IG51bWJlciwgcG9seXM6IFZlYzJbXVtdKTogVEhSRUUuVmVjdG9yMyB7XG4gICAgY29uc3QgcCA9IHRoaXMucGxhY2VkUHJpc21zW3ByaXNtSWR4XTtcbiAgICBjb25zdCBwb2x5ID0gcG9seXNbcHJpc21JZHhdO1xuICAgIGNvbnN0IGMgPSBnZXRQb2x5Z29uQ2VudHJvaWQocG9seSk7XG4gICAgbGV0IG1pblggPSBJbmZpbml0eTtcbiAgICBsZXQgbWF4WCA9IC1JbmZpbml0eTtcbiAgICBsZXQgbWluWiA9IEluZmluaXR5O1xuICAgIGxldCBtYXhaID0gLUluZmluaXR5O1xuICAgIGZvciAoY29uc3QgdiBvZiBwb2x5KSB7XG4gICAgICBpZiAodi54IDwgbWluWCkgbWluWCA9IHYueDtcbiAgICAgIGlmICh2LnggPiBtYXhYKSBtYXhYID0gdi54O1xuICAgICAgaWYgKHYueiA8IG1pblopIG1pblogPSB2Lno7XG4gICAgICBpZiAodi56ID4gbWF4WikgbWF4WiA9IHYuejtcbiAgICB9XG4gICAgZm9yIChsZXQgdHJpZXMgPSAwOyB0cmllcyA8IDEyOyB0cmllcysrKSB7XG4gICAgICBjb25zdCBneCA9IG1pblggKyBNYXRoLnJhbmRvbSgpICogKG1heFggLSBtaW5YKTtcbiAgICAgIGNvbnN0IGd6ID0gbWluWiArIE1hdGgucmFuZG9tKCkgKiAobWF4WiAtIG1pblopO1xuICAgICAgaWYgKHBvaW50SW5Qb2x5Z29uKGd4LCBneiwgcG9seSwgMC40MikpIHtcbiAgICAgICAgY29uc3Qgd3AgPSB0aGlzLmdyaWRUb1dvcmxkKGd4LCBneik7XG4gICAgICAgIGNvbnN0IHkgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIE1hdGgubWF4KDAuNCwgcC5zcGVjLmhlaWdodCAqIDAuNzQgLSAwLjQ1KTtcbiAgICAgICAgcmV0dXJuIG5ldyBUSFJFRS5WZWN0b3IzKHdwLngsIHksIHdwLnopO1xuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCB3cCA9IHRoaXMuZ3JpZFRvV29ybGQoYy54LCBjLnopO1xuICAgIHJldHVybiBuZXcgVEhSRUUuVmVjdG9yMyh3cC54LCBwLnNwZWMuaGVpZ2h0ICogMC41LCB3cC56KTtcbiAgfVxuXG4gIGNsZWFyUmVlZkFuZFdhdGVyKCk6IHZvaWQge1xuICAgIHRoaXMud2F0ZXJGaWxsVGFyZ2V0ID0gMDtcbiAgICB0aGlzLndhdGVyRmlsbEN1cnJlbnQgPSAwO1xuICAgIHRoaXMuZmlzaGVzID0gW107XG4gICAgdGhpcy5idWJibGVQb2ludHMgPSBudWxsO1xuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLnJlZWZHcm91cCk7XG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5wcmlzbVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIHZpcy53YXRlck1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdmlzLndhdGVyVG9wTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcblxuICAgIHRoaXMuc2VhbU5vcm1hbE1hdC51bmlmb3Jtcy51VGltZS52YWx1ZSA9IHRoaXMuZWxhcHNlZDtcbiAgICB0aGlzLnNlYW1YcmF5TWF0LnVuaWZvcm1zLnVUaW1lLnZhbHVlID0gdGhpcy5lbGFwc2VkO1xuXG4gICAgLy8gU21vb3RoIHdhdGVyIGZpbGwgYW5pbWF0aW9uXG4gICAgaWYgKE1hdGguYWJzKHRoaXMud2F0ZXJGaWxsQ3VycmVudCAtIHRoaXMud2F0ZXJGaWxsVGFyZ2V0KSA+IDAuMDAyKSB7XG4gICAgICB0aGlzLndhdGVyRmlsbEN1cnJlbnQgKz0gKHRoaXMud2F0ZXJGaWxsVGFyZ2V0IC0gdGhpcy53YXRlckZpbGxDdXJyZW50KSAqIE1hdGgubWluKDEsIGR0ICogMi44KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53YXRlckZpbGxDdXJyZW50ID0gdGhpcy53YXRlckZpbGxUYXJnZXQ7XG4gICAgfVxuXG4gICAgY29uc3Qgc2hvd1dhdGVyID0gdGhpcy53YXRlckZpbGxDdXJyZW50ID4gMC4wMSAmJiAhdGhpcy54cmF5TW9kZTtcbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnByaXNtVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgdmlzLndhdGVyTWF0LnVuaWZvcm1zLnVUaW1lLnZhbHVlID0gdGhpcy5lbGFwc2VkO1xuICAgICAgdmlzLndhdGVyVG9wTWF0LnVuaWZvcm1zLnVUaW1lLnZhbHVlID0gdGhpcy5lbGFwc2VkO1xuICAgICAgdmlzLndhdGVyTWVzaC52aXNpYmxlID0gc2hvd1dhdGVyO1xuICAgICAgdmlzLndhdGVyVG9wTWVzaC52aXNpYmxlID0gc2hvd1dhdGVyO1xuICAgICAgaWYgKHNob3dXYXRlcikge1xuICAgICAgICB2aXMud2F0ZXJNZXNoLnNjYWxlLnkgPSBNYXRoLm1heCgwLjAwNSwgdGhpcy53YXRlckZpbGxDdXJyZW50KTtcbiAgICAgICAgdmlzLndhdGVyVG9wTWVzaC5wb3NpdGlvbi55ID0gdmlzLmhlaWdodCAqIDAuOSAqIHRoaXMud2F0ZXJGaWxsQ3VycmVudDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlIGZpc2ggc3dpbW1pbmcgdGhyb3VnaCBjb25uZWN0ZWQgY2hhbWJlcnNcbiAgICBpZiAodGhpcy5maXNoZXMubGVuZ3RoID4gMCAmJiB0aGlzLnBsYWNlZFByaXNtcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBwb2x5cyA9IHRoaXMucGxhY2VkUHJpc21zLm1hcCgocCkgPT5cbiAgICAgICAgZ2V0UHJpc21Qb2x5Z29uKHAuc3BlYy5raW5kLCBwLnNwZWMud2lkdGgsIHAuc3BlYy5kZXB0aCwgcC5neCwgcC5neiwgcC5yb3QpLFxuICAgICAgKTtcbiAgICAgIHRoaXMucmVlZkdyb3VwLnZpc2libGUgPSAhdGhpcy54cmF5TW9kZTtcblxuICAgICAgZm9yIChjb25zdCBmIG9mIHRoaXMuZmlzaGVzKSB7XG4gICAgICAgIGNvbnN0IHRvVGFyZ2V0ID0gZi50YXJnZXQuY2xvbmUoKS5zdWIoZi5wb3MpO1xuICAgICAgICBjb25zdCBkaXN0ID0gdG9UYXJnZXQubGVuZ3RoKCk7XG4gICAgICAgIGlmIChkaXN0IDwgMC4yOCkge1xuICAgICAgICAgIC8vIFBpY2sgYSBuZXcgdGFyZ2V0LCBvY2Nhc2lvbmFsbHkgc3dpbW1pbmcgaW50byBhbm90aGVyIGNvbm5lY3RlZCBwcmlzbSFcbiAgICAgICAgICBjb25zdCBuZXh0SWR4ID1cbiAgICAgICAgICAgIE1hdGgucmFuZG9tKCkgPCAwLjQ1XG4gICAgICAgICAgICAgID8gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogdGhpcy5wbGFjZWRQcmlzbXMubGVuZ3RoKVxuICAgICAgICAgICAgICA6IGYucHJpc21JbmRleDtcbiAgICAgICAgICBmLnByaXNtSW5kZXggPSBuZXh0SWR4O1xuICAgICAgICAgIGYudGFyZ2V0ID0gdGhpcy5waWNrRmlzaFRhcmdldChuZXh0SWR4LCBwb2x5cyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgZGVzaXJlZCA9IHRvVGFyZ2V0Lm5vcm1hbGl6ZSgpLm11bHRpcGx5U2NhbGFyKGYuc3BlZWQpO1xuICAgICAgICAgIGYudmVsLmxlcnAoZGVzaXJlZCwgTWF0aC5taW4oMSwgZHQgKiAyLjYpKTtcbiAgICAgICAgICBmLnBvcy5hZGRTY2FsZWRWZWN0b3IoZi52ZWwsIGR0KTtcbiAgICAgICAgICAvLyBDbGFtcCBZIGJlbG93IGN1cnJlbnQgd2F0ZXIgc3VyZmFjZVxuICAgICAgICAgIGNvbnN0IHBIID0gdGhpcy5wbGFjZWRQcmlzbXNbZi5wcmlzbUluZGV4XT8uc3BlYy5oZWlnaHQgPz8gMjtcbiAgICAgICAgICBjb25zdCBtYXhXYXRlclkgPSBNYXRoLm1heCgwLjM1LCBwSCAqIDAuOCAqIE1hdGgubWF4KDAuNCwgdGhpcy53YXRlckZpbGxDdXJyZW50KSk7XG4gICAgICAgICAgZi5wb3MueSA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChmLnBvcy55LCAwLjMyLCBtYXhXYXRlclkpO1xuICAgICAgICB9XG5cbiAgICAgICAgZi5ncm91cC5wb3NpdGlvbi5jb3B5KGYucG9zKTtcbiAgICAgICAgLy8gT3JpZW50IGZpc2ggbm9zZSAoK1ggaW4gQmxlbmRlciBtb2RlbCkgYWxvbmcgdmVsb2NpdHlcbiAgICAgICAgaWYgKGYudmVsLmxlbmd0aFNxKCkgPiAwLjAwMSkge1xuICAgICAgICAgIGNvbnN0IHlhdyA9IE1hdGguYXRhbjIoLWYudmVsLnosIGYudmVsLngpO1xuICAgICAgICAgIGYuZ3JvdXAucm90YXRpb24ueSA9IHlhdztcbiAgICAgICAgICBmLmdyb3VwLnJvdGF0aW9uLnogPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoZi52ZWwueSAqIDAuMzUsIC0wLjI1LCAwLjI1KTtcbiAgICAgICAgfVxuICAgICAgICAvLyBHZW50bGUgc3dpbW1pbmcgdGFpbC13YWcgd2lnZ2xlXG4gICAgICAgIGYuYm9keS5yb3RhdGlvbi55ID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNy41ICsgZi5waGFzZSkgKiAwLjE0O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFuaW1hdGUgcmlzaW5nIGJ1YmJsZXNcbiAgICBpZiAodGhpcy5idWJibGVQb2ludHMgJiYgc2hvd1dhdGVyKSB7XG4gICAgICBjb25zdCBwb3NBdHRyID0gdGhpcy5idWJibGVQb2ludHMuZ2VvbWV0cnkuZ2V0QXR0cmlidXRlKCdwb3NpdGlvbicpIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgIGNvbnN0IGNvdW50ID0gcG9zQXR0ci5jb3VudDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgICBsZXQgeSA9IHBvc0F0dHIuZ2V0WShpKSArIHRoaXMuYnViYmxlRGF0YVtpICogNCArIDNdICogZHQ7XG4gICAgICAgIGNvbnN0IG1heEggPSB0aGlzLmJ1YmJsZURhdGFbaSAqIDQgKyAyXSAqIHRoaXMud2F0ZXJGaWxsQ3VycmVudDtcbiAgICAgICAgaWYgKHkgPiBtYXhIKSB5ID0gMC4wODtcbiAgICAgICAgY29uc3QgYnggPSB0aGlzLmJ1YmJsZURhdGFbaSAqIDRdICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi40ICsgaSkgKiAwLjA2O1xuICAgICAgICBjb25zdCBieiA9IHRoaXMuYnViYmxlRGF0YVtpICogNCArIDFdICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMi4xICsgaSkgKiAwLjA2O1xuICAgICAgICBwb3NBdHRyLnNldFhZWihpLCBieCwgeSwgYnopO1xuICAgICAgfVxuICAgICAgcG9zQXR0ci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zY2VuZSwgdGhpcy5jYW1lcmEpO1xuICB9XG5cbiAgLyoqXG4gICAqIENvbXB1dGVzIDJEIHNjcmVlbiBwb3NpdGlvbnMgZm9yIGZsb2F0aW5nIGFyY2hpdGVjdHVyYWwgbGFiZWxzIChwcmlzbSBkaW1lbnNpb25zIG9yIFgtUmF5IHNlYW0gYXJlYXMpLlxuICAgKi9cbiAgZ2V0UHJvamVjdGVkTGFiZWxzKCk6IFByb2plY3RlZExhYmVsW10ge1xuICAgIGNvbnN0IGxhYmVsczogUHJvamVjdGVkTGFiZWxbXSA9IFtdO1xuICAgIGNvbnN0IHcgPSB0aGlzLmNhbnZhcy5jbGllbnRXaWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5jYW52YXMuY2xpZW50SGVpZ2h0O1xuICAgIGlmICh3IDw9IDAgfHwgaCA8PSAwKSByZXR1cm4gbGFiZWxzO1xuXG4gICAgY29uc3QgcHJvamVjdCA9ICh3b3JsZFBvczogVEhSRUUuVmVjdG9yMyk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHZpc2libGU6IGJvb2xlYW4gfSA9PiB7XG4gICAgICBjb25zdCB2ID0gd29ybGRQb3MuY2xvbmUoKS5wcm9qZWN0KHRoaXMuY2FtZXJhKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHg6ICh2LnggKiAwLjUgKyAwLjUpICogdyxcbiAgICAgICAgeTogKC12LnkgKiAwLjUgKyAwLjUpICogaCxcbiAgICAgICAgdmlzaWJsZTogdi56IDwgMSAmJiB2LnggPj0gLTEuMDUgJiYgdi54IDw9IDEuMDUgJiYgdi55ID49IC0xLjA1ICYmIHYueSA8PSAxLjA1LFxuICAgICAgfTtcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMueHJheU1vZGUpIHtcbiAgICAgIC8vIFNob3cgZ2xvd2luZyBpbnRlcm5hbCB3ZWxkZWQgc2VhbSBhcmVhIGJhZGdlcyFcbiAgICAgIGZvciAoY29uc3Qgc2VhbSBvZiB0aGlzLmN1cnJlbnRTZWFtcykge1xuICAgICAgICBjb25zdCBhID0gdGhpcy5ncmlkVG9Xb3JsZChzZWFtLnAwLngsIHNlYW0ucDAueik7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLmdyaWRUb1dvcmxkKHNlYW0ucDEueCwgc2VhbS5wMS56KTtcbiAgICAgICAgY29uc3QgcG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoKGEueCArIGIueCkgKiAwLjUsIHNlYW0uaGVpZ2h0ICogMC41OCwgKGEueiArIGIueikgKiAwLjUpO1xuICAgICAgICBjb25zdCBzY3IgPSBwcm9qZWN0KHBvcyk7XG4gICAgICAgIGxhYmVscy5wdXNoKHtcbiAgICAgICAgICBpZDogYHNlYW1fJHtzZWFtLmlkfWAsXG4gICAgICAgICAga2luZDogJ3NlYW0nLFxuICAgICAgICAgIHRleHQ6IGBXRUxERUQgU0VBTTogJHtzZWFtLmxlbmd0aH1cdTAwRDcke3NlYW0uaGVpZ2h0fSA9ICR7c2VhbS5hcmVhfSBtXHUwMEIyYCxcbiAgICAgICAgICBzdWJ0ZXh0OiBgU3VidHJhY3QgMlx1MDBENyA9IC0ke3NlYW0uYXJlYSAqIDJ9IG1cdTAwQjJgLFxuICAgICAgICAgIHg6IHNjci54LFxuICAgICAgICAgIHk6IHNjci55LFxuICAgICAgICAgIHZpc2libGU6IHNjci52aXNpYmxlLFxuICAgICAgICAgIGhpZ2hsaWdodDogdHJ1ZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU2hvdyBwcmlzbSBkaW1lbnNpb24gdGFncyBvbiBob3ZlcmVkL3NlbGVjdGVkIHByaXNtIChvciBhbGwgcHJpc21zIGluIGNvbXBhY3QgZm9ybSlcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGFjZWRQcmlzbXMpIHtcbiAgICAgIGNvbnN0IHZpcyA9IHRoaXMucHJpc21WaXN1YWxzLmdldChwLnNwZWMuaWQpO1xuICAgICAgaWYgKCF2aXMpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaXNGb2N1c2VkID0gcC5zcGVjLmlkID09PSB0aGlzLnNlbGVjdGVkUGxhY2VkSWQgfHwgcC5zcGVjLmlkID09PSB0aGlzLmhvdmVyZWRQbGFjZWRJZDtcbiAgICAgIGlmICh0aGlzLnhyYXlNb2RlICYmICFpc0ZvY3VzZWQpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB3cCA9IHRoaXMuZ3JpZFRvV29ybGQodmlzLmNlbnRyb2lkLngsIHZpcy5jZW50cm9pZC56KTtcbiAgICAgIGNvbnN0IHBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKHdwLngsIHAuc3BlYy5oZWlnaHQgKyAwLjM4LCB3cC56KTtcbiAgICAgIGNvbnN0IHNjciA9IHByb2plY3QocG9zKTtcbiAgICAgIGNvbnN0IGRpbVRleHQgPVxuICAgICAgICBwLnNwZWMua2luZCA9PT0gJ3JlY3QnXG4gICAgICAgICAgPyBgJHtwLnNwZWMud2lkdGh9XHUwMEQ3JHtwLnNwZWMuZGVwdGh9XHUwMEQ3JHtwLnNwZWMuaGVpZ2h0fW1gXG4gICAgICAgICAgOiBgXHUyNUIzICR7cC5zcGVjLndpZHRofS0ke3Auc3BlYy5kZXB0aH0tJHtNYXRoLmh5cG90KHAuc3BlYy53aWR0aCwgcC5zcGVjLmRlcHRoKX1tIFx1MDBCNyBoPSR7cC5zcGVjLmhlaWdodH1tYDtcbiAgICAgIGxhYmVscy5wdXNoKHtcbiAgICAgICAgaWQ6IGBwcmlzbV8ke3Auc3BlYy5pZH1gLFxuICAgICAgICBraW5kOiAncHJpc20nLFxuICAgICAgICB0ZXh0OiBkaW1UZXh0LFxuICAgICAgICBzdWJ0ZXh0OiBpc0ZvY3VzZWQgPyBwLnNwZWMubGFiZWwgOiB1bmRlZmluZWQsXG4gICAgICAgIHg6IHNjci54LFxuICAgICAgICB5OiBzY3IueSxcbiAgICAgICAgdmlzaWJsZTogc2NyLnZpc2libGUsXG4gICAgICAgIGhpZ2hsaWdodDogaXNGb2N1c2VkLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGxhYmVscztcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRQcmlzbUdlb21ldHJ5KHBvbHk6IFZlYzJbXSwgaGVpZ2h0OiBudW1iZXIsIHNraXBCb3R0b206IGJvb2xlYW4pOiBUSFJFRS5CdWZmZXJHZW9tZXRyeSB7XG4gICAgY29uc3QgbiA9IHBvbHkubGVuZ3RoO1xuICAgIGNvbnN0IHBvc2l0aW9uczogbnVtYmVyW10gPSBbXTtcblxuICAgIC8vIFRvcCBmYWNlIChDQ1cgd2hlbiB2aWV3ZWQgZnJvbSArWSlcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IG4gLSAxOyBpKyspIHtcbiAgICAgIHBvc2l0aW9ucy5wdXNoKFxuICAgICAgICBwb2x5WzBdLngsIGhlaWdodCwgcG9seVswXS56LFxuICAgICAgICBwb2x5W2kgKyAxXS54LCBoZWlnaHQsIHBvbHlbaSArIDFdLnosXG4gICAgICAgIHBvbHlbaV0ueCwgaGVpZ2h0LCBwb2x5W2ldLnosXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIEJvdHRvbSBmYWNlXG4gICAgaWYgKCFza2lwQm90dG9tKSB7XG4gICAgICBmb3IgKGxldCBpID0gMTsgaSA8IG4gLSAxOyBpKyspIHtcbiAgICAgICAgcG9zaXRpb25zLnB1c2goXG4gICAgICAgICAgcG9seVswXS54LCAwLjAyLCBwb2x5WzBdLnosXG4gICAgICAgICAgcG9seVtpXS54LCAwLjAyLCBwb2x5W2ldLnosXG4gICAgICAgICAgcG9seVtpICsgMV0ueCwgMC4wMiwgcG9seVtpICsgMV0ueixcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMYXRlcmFsIHdhbGxzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBwb2x5W2ldO1xuICAgICAgY29uc3QgYiA9IHBvbHlbKGkgKyAxKSAlIG5dO1xuICAgICAgcG9zaXRpb25zLnB1c2goXG4gICAgICAgIGEueCwgMC4wMiwgYS56LFxuICAgICAgICBiLngsIDAuMDIsIGIueixcbiAgICAgICAgYi54LCBoZWlnaHQsIGIueixcblxuICAgICAgICBhLngsIDAuMDIsIGEueixcbiAgICAgICAgYi54LCBoZWlnaHQsIGIueixcbiAgICAgICAgYS54LCBoZWlnaHQsIGEueixcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCk7XG4gICAgZ2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShwb3NpdGlvbnMsIDMpKTtcbiAgICBnZW8uY29tcHV0ZVZlcnRleE5vcm1hbHMoKTtcbiAgICByZXR1cm4gZ2VvO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEZsYXRQb2x5Z29uR2VvbWV0cnkocG9seTogVmVjMltdLCB5OiBudW1iZXIpOiBUSFJFRS5CdWZmZXJHZW9tZXRyeSB7XG4gICAgY29uc3QgcG9zaXRpb25zOiBudW1iZXJbXSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcG9seS5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIHBvc2l0aW9ucy5wdXNoKFxuICAgICAgICBwb2x5WzBdLngsIHksIHBvbHlbMF0ueixcbiAgICAgICAgcG9seVtpICsgMV0ueCwgeSwgcG9seVtpICsgMV0ueixcbiAgICAgICAgcG9seVtpXS54LCB5LCBwb2x5W2ldLnosXG4gICAgICApO1xuICAgIH1cbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgICBnZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5GbG9hdDMyQnVmZmVyQXR0cmlidXRlKHBvc2l0aW9ucywgMykpO1xuICAgIGdlby5jb21wdXRlVmVydGV4Tm9ybWFscygpO1xuICAgIHJldHVybiBnZW87XG4gIH1cblxuICBwcml2YXRlIGluc2V0UG9seWdvbihwb2x5OiBWZWMyW10sIGFtb3VudDogbnVtYmVyKTogVmVjMltdIHtcbiAgICBjb25zdCBjID0gZ2V0UG9seWdvbkNlbnRyb2lkKHBvbHkpO1xuICAgIHJldHVybiBwb2x5Lm1hcCgocCkgPT4ge1xuICAgICAgY29uc3QgZHggPSBjLnggLSBwLng7XG4gICAgICBjb25zdCBkeiA9IGMueiAtIHAuejtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR6KSB8fCAxO1xuICAgICAgcmV0dXJuIHsgeDogcC54ICsgKGR4IC8gbGVuKSAqIGFtb3VudCwgejogcC56ICsgKGR6IC8gbGVuKSAqIGFtb3VudCB9O1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQb2ludGVyTmRjKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLnBvaW50ZXJOZGMueCA9ICgoZS5jbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpICogMiAtIDE7XG4gICAgdGhpcy5wb2ludGVyTmRjLnkgPSAtKChlLmNsaWVudFkgLSByZWN0LnRvcCkgLyByZWN0LmhlaWdodCkgKiAyICsgMTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRMZXZlbCkgcmV0dXJuO1xuICAgIHRoaXMudXBkYXRlUG9pbnRlck5kYyhlKTtcbiAgICB0aGlzLnJheWNhc3Rlci5zZXRGcm9tQ2FtZXJhKHRoaXMucG9pbnRlck5kYywgdGhpcy5jYW1lcmEpO1xuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kdWxlICYmIHRoaXMuZ2hvc3RNZXNoICYmIHRoaXMuZ2hvc3RFZGdlcykge1xuICAgICAgY29uc3QgaGl0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICAgIGlmICh0aGlzLnJheWNhc3Rlci5yYXkuaW50ZXJzZWN0UGxhbmUodGhpcy5mbG9vclBsYW5lLCBoaXQpKSB7XG4gICAgICAgIGNvbnN0IHsgZ3gsIGd6IH0gPSB0aGlzLndvcmxkVG9HcmlkKGhpdC54LCBoaXQueik7XG4gICAgICAgIHRoaXMuZ2hvc3RQb3MgPSB7IGd4LCBneiB9O1xuICAgICAgICBjb25zdCB3cCA9IHRoaXMuZ3JpZFRvV29ybGQoZ3gsIGd6KTtcbiAgICAgICAgdGhpcy5naG9zdEdyb3VwLnBvc2l0aW9uLnNldCh3cC54LCAwLCB3cC56KTtcbiAgICAgICAgdGhpcy5naG9zdEdyb3VwLnZpc2libGUgPSB0cnVlO1xuXG4gICAgICAgIGNvbnN0IGNoZWNrID0gaXNQbGFjZW1lbnRWYWxpZChcbiAgICAgICAgICB7IHNwZWM6IHRoaXMuYWN0aXZlTW9kdWxlLCBneCwgZ3osIHJvdDogdGhpcy5hY3RpdmVSb3QgfSxcbiAgICAgICAgICB0aGlzLmN1cnJlbnRMZXZlbCxcbiAgICAgICAgICB0aGlzLnBsYWNlZFByaXNtcyxcbiAgICAgICAgICB0aGlzLmFjdGl2ZU1vZHVsZS5pZCxcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5naG9zdE1lc2gubWF0ZXJpYWwgPSBjaGVjay52YWxpZCA/IHRoaXMuZ2hvc3RWYWxpZE1hdCA6IHRoaXMuZ2hvc3RJbnZhbGlkTWF0O1xuICAgICAgICB0aGlzLmdob3N0RWRnZXMubWF0ZXJpYWwgPSBjaGVjay52YWxpZCA/IHRoaXMuZ2hvc3RFZGdlVmFsaWRNYXQgOiB0aGlzLmdob3N0RWRnZUludmFsaWRNYXQ7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uR3JpZEhvdmVyKGd4LCBneiwgY2hlY2sudmFsaWQsIGNoZWNrLnJlYXNvbik7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSG92ZXIgZXhpc3RpbmcgcGxhY2VkIHByaXNtc1xuICAgIGNvbnN0IG1lc2hlczogVEhSRUUuT2JqZWN0M0RbXSA9IFtdO1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMucHJpc21WaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICBtZXNoZXMucHVzaCh2aXMuZ2xhc3NNZXNoKTtcbiAgICB9XG4gICAgY29uc3QgaGl0cyA9IHRoaXMucmF5Y2FzdGVyLmludGVyc2VjdE9iamVjdHMobWVzaGVzLCBmYWxzZSk7XG4gICAgY29uc3QgaGl0SWQgPSBoaXRzLmxlbmd0aCA+IDAgPyAoaGl0c1swXS5vYmplY3QudXNlckRhdGEubW9kdWxlSWQgYXMgc3RyaW5nKSA6IG51bGw7XG4gICAgaWYgKGhpdElkICE9PSB0aGlzLmhvdmVyZWRQbGFjZWRJZCkge1xuICAgICAgdGhpcy5ob3ZlcmVkUGxhY2VkSWQgPSBoaXRJZDtcbiAgICAgIHRoaXMucmVmcmVzaFByaXNtTWF0ZXJpYWxzKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblByaXNtSG92ZXIoaGl0SWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24oZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5pc1BvaW50ZXJEb3duID0gdHJ1ZTtcbiAgICB0aGlzLnBvaW50ZXJEb3duUG9zID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyVXAoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzUG9pbnRlckRvd24pIHJldHVybjtcbiAgICB0aGlzLmlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChlLmNsaWVudFggLSB0aGlzLnBvaW50ZXJEb3duUG9zLngsIGUuY2xpZW50WSAtIHRoaXMucG9pbnRlckRvd25Qb3MueSk7XG4gICAgaWYgKGRpc3QgPiA4KSByZXR1cm47IC8vIFdhcyBhbiBvcmJpdCBkcmFnLCBub3QgYSBjbGljay90YXBcblxuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwpIHJldHVybjtcbiAgICB0aGlzLnVwZGF0ZVBvaW50ZXJOZGMoZSk7XG4gICAgdGhpcy5yYXljYXN0ZXIuc2V0RnJvbUNhbWVyYSh0aGlzLnBvaW50ZXJOZGMsIHRoaXMuY2FtZXJhKTtcblxuICAgIGlmICh0aGlzLmFjdGl2ZU1vZHVsZSkge1xuICAgICAgY29uc3QgaGl0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICAgIGlmICh0aGlzLnJheWNhc3Rlci5yYXkuaW50ZXJzZWN0UGxhbmUodGhpcy5mbG9vclBsYW5lLCBoaXQpKSB7XG4gICAgICAgIGNvbnN0IHsgZ3gsIGd6IH0gPSB0aGlzLndvcmxkVG9HcmlkKGhpdC54LCBoaXQueik7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uR3JpZENsaWNrKGd4LCBneik7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbWVzaGVzOiBUSFJFRS5PYmplY3QzRFtdID0gW107XG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5wcmlzbVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIG1lc2hlcy5wdXNoKHZpcy5nbGFzc01lc2gpO1xuICAgIH1cbiAgICBjb25zdCBoaXRzID0gdGhpcy5yYXljYXN0ZXIuaW50ZXJzZWN0T2JqZWN0cyhtZXNoZXMsIGZhbHNlKTtcbiAgICBjb25zdCBoaXRJZCA9IGhpdHMubGVuZ3RoID4gMCA/IChoaXRzWzBdLm9iamVjdC51c2VyRGF0YS5tb2R1bGVJZCBhcyBzdHJpbmcpIDogbnVsbDtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblByaXNtQ2xpY2soaGl0SWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclBsYWNlZFByaXNtcygpOiB2b2lkIHtcbiAgICB0aGlzLnByaXNtVmlzdWFscy5jbGVhcigpO1xuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLnBsYWNlZEdyb3VwKTtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5zZWFtR3JvdXApO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckdyb3VwKGdyb3VwOiBUSFJFRS5Hcm91cCk6IHZvaWQge1xuICAgIHdoaWxlIChncm91cC5jaGlsZHJlbi5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjaGlsZCA9IGdyb3VwLmNoaWxkcmVuWzBdO1xuICAgICAgZ3JvdXAucmVtb3ZlKGNoaWxkKTtcbiAgICAgIGNoaWxkLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2ggfHwgb2JqIGluc3RhbmNlb2YgVEhSRUUuTGluZVNlZ21lbnRzIHx8IG9iaiBpbnN0YW5jZW9mIFRIUkVFLlBvaW50cykge1xuICAgICAgICAgIG9iai5nZW9tZXRyeT8uZGlzcG9zZSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3Qgd2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgaWYgKHdpZHRoIDw9IDAgfHwgaGVpZ2h0IDw9IDApIHJldHVybjtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSB3aWR0aCAvIGhlaWdodDtcbiAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHdpZHRoLCBoZWlnaHQsIGZhbHNlKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLm9uUG9pbnRlck1vdmVCb3VuZCk7XG4gICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLm9uUG9pbnRlckRvd25Cb3VuZCk7XG4gICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5vblBvaW50ZXJVcEJvdW5kKTtcbiAgICB0aGlzLmNhbnZhcy5yZW1vdmVFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgdGhpcy5vbkNvbnRleHRMb3N0Qm91bmQpO1xuICAgIHRoaXMuY29udHJvbHMuZGlzcG9zZSgpO1xuICAgIHRoaXMucmVuZGVyZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb21wb3NpdGVNZXRyaWNzLFxuICBFeGhpYml0TGV2ZWwsXG4gIEdhbWVTY3JlZW4sXG4gIFBsYWNlZFByaXNtLFxuICBQcmlzbU1vZHVsZVNwZWMsXG4gIFJvdGF0aW9uRGVnLFxuICBTYXZlRGF0YSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBQcm9qZWN0ZWRMYWJlbCB9IGZyb20gJy4uL3NjZW5lL0FxdWFyaXVtU2NlbmUnO1xuaW1wb3J0IHsgZ2V0UHJpc21CcmVha2Rvd24gfSBmcm9tICcuLi9tYXRoL2dlb21ldHJ5JztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0TGV2ZWw6IChsZXZlbElkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2VsZWN0TW9kdWxlOiAobW9kdWxlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Sb3RhdGU6ICgpID0+IHZvaWQ7XG4gIG9uQ2xlYXJBbGw6ICgpID0+IHZvaWQ7XG4gIG9uUmVtb3ZlUGxhY2VkOiAobW9kdWxlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25BdXRvU25hcDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVYcmF5OiAoKSA9PiB2b2lkO1xuICBvblJvdGF0ZUNhbWVyYTogKGRpcjogLTEgfCAxKSA9PiB2b2lkO1xuICBvblJlc2V0Q2FtZXJhOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uT3BlblRpdGxlOiAoKSA9PiB2b2lkO1xuICBvblN1Ym1pdFNwZWM6ICh2b2x1bWU6IG51bWJlciwgZ2xhc3NBcmVhOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uTmV4dExldmVsOiAoKSA9PiB2b2lkO1xuICBvblJlcGxheUxldmVsOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcztcblxuICAvLyBQZXJzaXN0ZW50IERPTSBzZWN0aW9uc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGF5ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxhYmVsc0xheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXZpZXdNb2RhbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gVG9wIGJhciBlbGVtZW50c1xuICBwcml2YXRlIGxldmVsQmFkZ2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJpZWZFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGF0aWVuY2VCYXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGF0aWVuY2VQY3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgeHJheUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gQm90dG9tIHRyYXkgZWxlbWVudHNcbiAgcHJpdmF0ZSB0cmF5TW9kdWxlc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByb3RhdGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN0YXR1c1BpbGxFbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gUmlnaHQgc3BlYyBjYWxjdWxhdG9yIGVsZW1lbnRzXG4gIHByaXZhdGUgaW5zcGVjdG9yQ2FyZEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2b2xJbnB1dDogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBnbGFzc0lucHV0OiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHN1Ym1pdEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGludFRvZ2dsZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaGludEJvZHlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGludE9wZW4gPSBmYWxzZTtcblxuICAvLyBUaXRsZSBsZXZlbCBidXR0b25zIGNvbnRhaW5lclxuICBwcml2YXRlIHRpdGxlTGV2ZWxzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlU3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFJldmlldyBtb2RhbCBlbGVtZW50c1xuICBwcml2YXRlIHJldmlld1N0YXJzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJldmlld1RpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJldmlld1N0YXRzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJldmlld05leHRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFBvb2xlZCBsYWJlbCBlbGVtZW50cyB0byBhdm9pZCBET00gY2h1cm5cbiAgcHJpdmF0ZSBsYWJlbFBvb2wgPSBuZXcgTWFwPHN0cmluZywgSFRNTEVsZW1lbnQ+KCk7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNiOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuY2IgPSBjYjtcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGlkPVwibGFiZWxzLWxheWVyXCIgY2xhc3M9XCJsYWJlbHMtbGF5ZXJcIj48L2Rpdj5cblxuICAgICAgPGRpdiBpZD1cInRpdGxlLW92ZXJsYXlcIiBjbGFzcz1cInRpdGxlLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5HUkFERSA3IE1BUklORSBBUkNISVRFQ1RVUkUgU1RVRElPPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlJFRUYgVEFOSyBBUkNISVRFQ1Q8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBXZWxkIG1vZHVsYXIgM0QgZ2xhc3MgcHJpc21zIGFyb3VuZCBzdHJ1Y3R1cmFsIHBpbGxhcnMuIENvbXB1dGUgZXhhY3RcbiAgICAgICAgICAgIDxzdHJvbmc+V2F0ZXIgVm9sdW1lPC9zdHJvbmc+IGFuZCA8c3Ryb25nPkV4dGVyaW9yIEdsYXNzIEFyZWE8L3N0cm9uZz4gXHUyMDE0IHdpdGhvdXQgY291bnRpbmcgaGlkZGVuIGludGVybmFsIHdlbGRlZCB3YWxscyFcbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3RhcnQtcHJpbWFyeVwiIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLWxnXCIgdHlwZT1cImJ1dHRvblwiPlN0YXJ0IEV4aGliaXQgMTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgaWQ9XCJ0aXRsZS1sZXZlbHNcIiBjbGFzcz1cInRpdGxlLWxldmVsc1wiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1oaW50XCI+RHJhZyB0byBPcmJpdCBcdTAwQjcgU2Nyb2xsIHRvIFpvb20gXHUwMEI3IFIgdG8gUm90YXRlIFx1MDBCNyBYIGZvciBYLVJheSBTZWFtczwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGlkPVwiaHVkLWxheWVyXCIgY2xhc3M9XCJodWQtbGF5ZXIgaGlkZGVuXCI+XG4gICAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtdG9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1icmFuZC1ncm91cFwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tZW51XCIgY2xhc3M9XCJidG4taWNvbi10ZXh0XCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiRXhoaWJpdHMgTWVudVwiPkV4aGliaXRzPC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGV2ZWwtbWV0YVwiPlxuICAgICAgICAgICAgICA8ZGl2IGlkPVwiaHVkLWxldmVsLWJhZGdlXCIgY2xhc3M9XCJsZXZlbC1iYWRnZVwiPkVYSElCSVQgMSBcdTAwQjcgQ09SQUwgQ09WRTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGlkPVwiaHVkLWJyaWVmXCIgY2xhc3M9XCJsZXZlbC1icmllZlwiPldlbGQgcHJpc21zIGFyb3VuZCB0aGUgcGlsbGFyLjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRvcC1yaWdodFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhdGllbmNlLWJveFwiIHRpdGxlPVwiQ2xpZW50IFBhdGllbmNlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYXRpZW5jZS1sYWJlbFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPkNMSUVOVCBQQVRJRU5DRTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBpZD1cInBhdGllbmNlLXBjdFwiIGNsYXNzPVwibW9ub1wiPjEwMCU8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGF0aWVuY2UtdHJhY2tcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGlkPVwicGF0aWVuY2UtYmFyXCIgY2xhc3M9XCJwYXRpZW5jZS1maWxsXCIgc3R5bGU9XCJ3aWR0aDogMTAwJVwiPjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXhyYXlcIiBjbGFzcz1cImJ0bi14cmF5XCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiVG9nZ2xlIFgtUmF5IFdpcmVmcmFtZSAoWClcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkb3RcIj48L3NwYW4+IFgtUkFZIFNFQU1TXG4gICAgICAgICAgICA8L2J1dHRvbj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbS1ncm91cFwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNhbS1sZWZ0XCIgY2xhc3M9XCJidG4tbWluaVwiIHR5cGU9XCJidXR0b25cIiB0aXRsZT1cIk9yYml0IExlZnRcIj5cdTIxQkE8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jYW0tcmVzZXRcIiBjbGFzcz1cImJ0bi1taW5pXCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiUmVzZXQgVmlld1wiPlx1MjMwMjwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNhbS1yaWdodFwiIGNsYXNzPVwiYnRuLW1pbmlcIiB0eXBlPVwiYnV0dG9uXCIgdGl0bGU9XCJPcmJpdCBSaWdodFwiPlx1MjFCQjwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW11dGVcIiBjbGFzcz1cImJ0bi1taW5pXCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiTXV0ZSAvIFVubXV0ZVwiPlx1RDgzRFx1REQwQTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvaGVhZGVyPlxuXG4gICAgICAgIDxhc2lkZSBjbGFzcz1cInNwZWMtcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3BlYy1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3BlYy10aXRsZVwiPkVOR0lORUVSSU5HIFNQRUM8L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWhpbnQtdG9nZ2xlXCIgY2xhc3M9XCJidG4tbGlua1wiIHR5cGU9XCJidXR0b25cIj5CcmVha2Rvd24gSGludDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBpZD1cImluc3BlY3Rvci1jYXJkXCIgY2xhc3M9XCJpbnNwZWN0b3ItY2FyZFwiPlxuICAgICAgICAgICAgU2VsZWN0IGEgbW9kdWxlIGJlbG93IGFuZCB0YXAgdGhlIGJsdWVwcmludCBmbG9vciB0byBzbmFwICZhbXA7IHdlbGQuXG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGlkPVwiaGludC1ib2R5XCIgY2xhc3M9XCJoaW50LWJvZHkgaGlkZGVuXCI+PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1ncm91cFwiPlxuICAgICAgICAgICAgPGxhYmVsIGNsYXNzPVwiY2FsYy1sYWJlbFwiIGZvcj1cImlucHV0LXZvbHVtZVwiPlxuICAgICAgICAgICAgICA8c3Bhbj5JTlRFUklPUiBXQVRFUiBWT0xVTUU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidW5pdC10YWdcIj5tXHUwMEIzPC9zcGFuPlxuICAgICAgICAgICAgPC9sYWJlbD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwcGVyLXJvd1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXN0ZXBcIiBkYXRhLXRhcmdldD1cInZvbFwiIGRhdGEtZGVsdGE9XCItMVwiIHR5cGU9XCJidXR0b25cIj5cdTIyMTI8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGlucHV0IGlkPVwiaW5wdXQtdm9sdW1lXCIgY2xhc3M9XCJjYWxjLWlucHV0IG1vbm9cIiB0eXBlPVwibnVtYmVyXCIgaW5wdXRtb2RlPVwibnVtZXJpY1wiIG1pbj1cIjBcIiBtYXg9XCI5OTlcIiBwbGFjZWhvbGRlcj1cIjBcIiAvPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXN0ZXBcIiBkYXRhLXRhcmdldD1cInZvbFwiIGRhdGEtZGVsdGE9XCIxXCIgdHlwZT1cImJ1dHRvblwiPis8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhbGMtZ3JvdXBcIj5cbiAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImNhbGMtbGFiZWxcIiBmb3I9XCJpbnB1dC1nbGFzc1wiPlxuICAgICAgICAgICAgICA8c3Bhbj5FWFRFUklPUiBHTEFTUyBBUkVBPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInVuaXQtdGFnXCI+bVx1MDBCMjwvc3Bhbj5cbiAgICAgICAgICAgIDwvbGFiZWw+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsYy1zdWJub3RlXCI+QWxsIG91dGVyIGZhY2VzIFx1MDBCNyBFeGNsdWRlIHdlbGRlZCBpbnRlcmlvciBzZWFtcyE8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwcGVyLXJvd1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXN0ZXBcIiBkYXRhLXRhcmdldD1cImdsYXNzXCIgZGF0YS1kZWx0YT1cIi0xXCIgdHlwZT1cImJ1dHRvblwiPlx1MjIxMjwvYnV0dG9uPlxuICAgICAgICAgICAgICA8aW5wdXQgaWQ9XCJpbnB1dC1nbGFzc1wiIGNsYXNzPVwiY2FsYy1pbnB1dCBtb25vXCIgdHlwZT1cIm51bWJlclwiIGlucHV0bW9kZT1cIm51bWVyaWNcIiBtaW49XCIwXCIgbWF4PVwiOTk5XCIgcGxhY2Vob2xkZXI9XCIwXCIgLz5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zdGVwXCIgZGF0YS10YXJnZXQ9XCJnbGFzc1wiIGRhdGEtZGVsdGE9XCIxXCIgdHlwZT1cImJ1dHRvblwiPis8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBpZD1cInNwZWMtZmVlZGJhY2tcIiBjbGFzcz1cInNwZWMtZmVlZGJhY2sgaGlkZGVuXCI+PC9kaXY+XG5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN1Ym1pdC1zcGVjXCIgY2xhc3M9XCJidG4tcHJpbWFyeSBidG4tc3VibWl0XCIgdHlwZT1cImJ1dHRvblwiIGRpc2FibGVkPlxuICAgICAgICAgICAgT3JkZXIgR2xhc3MgJmFtcDsgRmlsbCBUYW5rXG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvYXNpZGU+XG5cbiAgICAgICAgPGZvb3RlciBjbGFzcz1cImh1ZC1ib3R0b21cIj5cbiAgICAgICAgICA8ZGl2IGlkPVwic3RhdHVzLXBpbGxcIiBjbGFzcz1cInN0YXR1cy1waWxsXCI+UGxhY2UgYWxsIHByaXNtIG1vZHVsZXMgdG8gd2VsZCBleGhpYml0PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRyYXktYmFyXCI+XG4gICAgICAgICAgICA8ZGl2IGlkPVwidHJheS1tb2R1bGVzXCIgY2xhc3M9XCJ0cmF5LW1vZHVsZXNcIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmF5LXRvb2xzXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tcm90YXRlXCIgY2xhc3M9XCJidG4tdG9vbFwiIHR5cGU9XCJidXR0b25cIiB0aXRsZT1cIlJvdGF0ZSA5MFx1MDBCMCAoUilcIj5Sb3RhdGUgOTBcdTAwQjA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1hdXRvc25hcFwiIGNsYXNzPVwiYnRuLXRvb2wgYnRuLXRvb2wtYWNjZW50XCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiU25hcCBTdWdnZXN0ZWQgQmx1ZXByaW50XCI+Qmx1ZXByaW50IFNuYXA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jbGVhclwiIGNsYXNzPVwiYnRuLXRvb2wgYnRuLXRvb2wtZGFuZ2VyXCIgdHlwZT1cImJ1dHRvblwiIHRpdGxlPVwiQ2xlYXIgQWxsIFByaXNtc1wiPkNsZWFyPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9mb290ZXI+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBpZD1cInJldmlldy1tb2RhbFwiIGNsYXNzPVwicmV2aWV3LW1vZGFsIGhpZGRlblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicmV2aWV3LWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2aWV3LWV5ZWJyb3dcIj5FWEhJQklUIElOU1BFQ1RJT04gQ09NUExFVEU8L2Rpdj5cbiAgICAgICAgICA8aDIgaWQ9XCJyZXZpZXctdGl0bGVcIiBjbGFzcz1cInJldmlldy10aXRsZVwiPkNvcmFsIENvdmUgQ29ybmVyPC9oMj5cbiAgICAgICAgICA8ZGl2IGlkPVwicmV2aWV3LXN0YXJzXCIgY2xhc3M9XCJyZXZpZXctc3RhcnNcIj5cdTI2MDVcdTI2MDVcdTI2MDU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGlkPVwicmV2aWV3LXN0YXRzXCIgY2xhc3M9XCJyZXZpZXctc3RhdHNcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2aWV3LWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tcmV2aWV3LXJlcGxheVwiIGNsYXNzPVwiYnRuLXRvb2xcIiB0eXBlPVwiYnV0dG9uXCI+UmVwbGF5PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXJldmlldy1uZXh0XCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIj5OZXh0IEV4aGliaXQgXHUyMTkyPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5xKCcjdGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuaHVkTGF5ZXIgPSB0aGlzLnEoJyNodWQtbGF5ZXInKTtcbiAgICB0aGlzLmxhYmVsc0xheWVyID0gdGhpcy5xKCcjbGFiZWxzLWxheWVyJyk7XG4gICAgdGhpcy5yZXZpZXdNb2RhbCA9IHRoaXMucSgnI3Jldmlldy1tb2RhbCcpO1xuXG4gICAgdGhpcy5sZXZlbEJhZGdlRWwgPSB0aGlzLnEoJyNodWQtbGV2ZWwtYmFkZ2UnKTtcbiAgICB0aGlzLmJyaWVmRWwgPSB0aGlzLnEoJyNodWQtYnJpZWYnKTtcbiAgICB0aGlzLnBhdGllbmNlQmFyRWwgPSB0aGlzLnEoJyNwYXRpZW5jZS1iYXInKTtcbiAgICB0aGlzLnBhdGllbmNlUGN0RWwgPSB0aGlzLnEoJyNwYXRpZW5jZS1wY3QnKTtcbiAgICB0aGlzLnhyYXlCdG4gPSB0aGlzLnEoJyNidG4teHJheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMucSgnI2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRyYXlNb2R1bGVzRWwgPSB0aGlzLnEoJyN0cmF5LW1vZHVsZXMnKTtcbiAgICB0aGlzLnJvdGF0ZUJ0biA9IHRoaXMucSgnI2J0bi1yb3RhdGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnN0YXR1c1BpbGxFbCA9IHRoaXMucSgnI3N0YXR1cy1waWxsJyk7XG5cbiAgICB0aGlzLmluc3BlY3RvckNhcmRFbCA9IHRoaXMucSgnI2luc3BlY3Rvci1jYXJkJyk7XG4gICAgdGhpcy52b2xJbnB1dCA9IHRoaXMucSgnI2lucHV0LXZvbHVtZScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5nbGFzc0lucHV0ID0gdGhpcy5xKCcjaW5wdXQtZ2xhc3MnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc3VibWl0QnRuID0gdGhpcy5xKCcjYnRuLXN1Ym1pdC1zcGVjJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5mZWVkYmFja0VsID0gdGhpcy5xKCcjc3BlYy1mZWVkYmFjaycpO1xuICAgIHRoaXMuaGludFRvZ2dsZUJ0biA9IHRoaXMucSgnI2J0bi1oaW50LXRvZ2dsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaGludEJvZHlFbCA9IHRoaXMucSgnI2hpbnQtYm9keScpO1xuXG4gICAgdGhpcy50aXRsZUxldmVsc0VsID0gdGhpcy5xKCcjdGl0bGUtbGV2ZWxzJyk7XG4gICAgdGhpcy50aXRsZVN0YXJ0QnRuID0gdGhpcy5xKCcjYnRuLXN0YXJ0LXByaW1hcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMucmV2aWV3U3RhcnNFbCA9IHRoaXMucSgnI3Jldmlldy1zdGFycycpO1xuICAgIHRoaXMucmV2aWV3VGl0bGVFbCA9IHRoaXMucSgnI3Jldmlldy10aXRsZScpO1xuICAgIHRoaXMucmV2aWV3U3RhdHNFbCA9IHRoaXMucSgnI3Jldmlldy1zdGF0cycpO1xuICAgIHRoaXMucmV2aWV3TmV4dEJ0biA9IHRoaXMucSgnI2J0bi1yZXZpZXctbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIHEoc2VsOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcihzZWwpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBIVUQgZWxlbWVudDogJHtzZWx9YCk7XG4gICAgcmV0dXJuIGVsIGFzIEhUTUxFbGVtZW50O1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMucSgnI2J0bi1tZW51JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3BlblRpdGxlKCkpO1xuICAgIHRoaXMueHJheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVYcmF5KCkpO1xuICAgIHRoaXMucSgnI2J0bi1jYW0tbGVmdCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJvdGF0ZUNhbWVyYSgtMSkpO1xuICAgIHRoaXMucSgnI2J0bi1jYW0tcmlnaHQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Sb3RhdGVDYW1lcmEoMSkpO1xuICAgIHRoaXMucSgnI2J0bi1jYW0tcmVzZXQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SZXNldENhbWVyYSgpKTtcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpKTtcblxuICAgIHRoaXMucm90YXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJvdGF0ZSgpKTtcbiAgICB0aGlzLnEoJyNidG4tYXV0b3NuYXAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25BdXRvU25hcCgpKTtcbiAgICB0aGlzLnEoJyNidG4tY2xlYXInKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbGVhckFsbCgpKTtcblxuICAgIHRoaXMuaGludFRvZ2dsZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGludE9wZW4gPSAhdGhpcy5oaW50T3BlbjtcbiAgICAgIHRoaXMuaGludEJvZHlFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdGhpcy5oaW50T3Blbik7XG4gICAgICB0aGlzLmhpbnRUb2dnbGVCdG4udGV4dENvbnRlbnQgPSB0aGlzLmhpbnRPcGVuID8gJ0hpZGUgSGludCcgOiAnQnJlYWtkb3duIEhpbnQnO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuYnRuLXN0ZXAnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gYnRuLmRhdGFzZXQudGFyZ2V0ID09PSAndm9sJyA/IHRoaXMudm9sSW5wdXQgOiB0aGlzLmdsYXNzSW5wdXQ7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmRlbHRhIHx8IDApO1xuICAgICAgICBjb25zdCBjdXIgPSBOdW1iZXIodGFyZ2V0LnZhbHVlIHx8IDApO1xuICAgICAgICB0YXJnZXQudmFsdWUgPSBTdHJpbmcoTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChjdXIgKyBkZWx0YSkpKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zdWJtaXRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCB2b2wgPSBOdW1iZXIodGhpcy52b2xJbnB1dC52YWx1ZSk7XG4gICAgICBjb25zdCBnbGFzcyA9IE51bWJlcih0aGlzLmdsYXNzSW5wdXQudmFsdWUpO1xuICAgICAgdGhpcy5jYi5vblN1Ym1pdFNwZWModm9sLCBnbGFzcyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnEoJyNidG4tcmV2aWV3LXJlcGxheScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlcGxheUxldmVsKCkpO1xuICAgIHRoaXMucmV2aWV3TmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25OZXh0TGV2ZWwoKSk7XG4gIH1cblxuICBzZXRTY3JlZW4oc2NyZWVuOiBHYW1lU2NyZWVuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmh1ZExheWVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5yZXZpZXdNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdyZXZpZXcnKTtcbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmxhYmVsc0xheWVyLmlubmVySFRNTCA9ICcnO1xuICAgICAgdGhpcy5sYWJlbFBvb2wuY2xlYXIoKTtcbiAgICB9XG4gIH1cblxuICByZW5kZXJUaXRsZUxldmVscyhsZXZlbHM6IEV4aGliaXRMZXZlbFtdLCBzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0SWQgPSBNYXRoLm1pbihzYXZlLnVubG9ja2VkTGV2ZWwsIGxldmVscy5sZW5ndGgpO1xuICAgIHRoaXMudGl0bGVTdGFydEJ0bi50ZXh0Q29udGVudCA9XG4gICAgICBzYXZlLnVubG9ja2VkTGV2ZWwgPiAxID8gYENvbnRpbnVlIEV4aGliaXQgJHtzdGFydElkfWAgOiAnU3RhcnQgRXhoaWJpdCAxJztcbiAgICB0aGlzLnRpdGxlU3RhcnRCdG4ub25jbGljayA9ICgpID0+IHRoaXMuY2Iub25TdGFydExldmVsKHN0YXJ0SWQpO1xuXG4gICAgdGhpcy50aXRsZUxldmVsc0VsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbHZsIG9mIGxldmVscykge1xuICAgICAgY29uc3QgcHJvZyA9IHNhdmUubGV2ZWxzW2x2bC5pZF07XG4gICAgICBjb25zdCBzdGFycyA9IHByb2c/LnN0YXJzID8/IDA7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2xldmVsLXBpbGwnO1xuICAgICAgY29uc3Qgc3RhclN0ciA9IHN0YXJzID4gMCA/ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKSA6ICdORVcnO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImxwLW51bVwiPiMke2x2bC5pZH08L3NwYW4+PHNwYW4gY2xhc3M9XCJscC1uYW1lXCI+JHtsdmwubmFtZX08L3NwYW4+PHNwYW4gY2xhc3M9XCJscC1zdGFyc1wiPiR7c3RhclN0cn08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydExldmVsKGx2bC5pZCkpO1xuICAgICAgdGhpcy50aXRsZUxldmVsc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcmVzZXRJbnB1dHNGb3JMZXZlbChsZXZlbDogRXhoaWJpdExldmVsKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlbEJhZGdlRWwudGV4dENvbnRlbnQgPSBgRVhISUJJVCAke2xldmVsLmlkfSBcdTAwQjcgJHtsZXZlbC5uYW1lLnRvVXBwZXJDYXNlKCl9YDtcbiAgICB0aGlzLmJyaWVmRWwudGV4dENvbnRlbnQgPSBsZXZlbC5icmllZjtcbiAgICB0aGlzLnZvbElucHV0LnZhbHVlID0gJyc7XG4gICAgdGhpcy5nbGFzc0lucHV0LnZhbHVlID0gJyc7XG4gICAgdGhpcy5oaW50T3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuaGludEJvZHlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhpbnRUb2dnbGVCdG4udGV4dENvbnRlbnQgPSAnQnJlYWtkb3duIEhpbnQnO1xuICAgIHRoaXMuc2V0RmVlZGJhY2soJycsICdub25lJyk7XG4gIH1cblxuICBzZXRGZWVkYmFjayhtZXNzYWdlOiBzdHJpbmcsIHRvbmU6ICdub25lJyB8ICdlcnJvcicgfCAnd2FybicgfCAnc3VjY2VzcycpOiB2b2lkIHtcbiAgICBpZiAoIW1lc3NhZ2UgfHwgdG9uZSA9PT0gJ25vbmUnKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmZlZWRiYWNrRWwudGV4dENvbnRlbnQgPSAnJztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5mZWVkYmFja0VsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicsICdmYi1lcnJvcicsICdmYi13YXJuJywgJ2ZiLXN1Y2Nlc3MnKTtcbiAgICB0aGlzLmZlZWRiYWNrRWwuY2xhc3NMaXN0LmFkZChgZmItJHt0b25lfWApO1xuICAgIHRoaXMuZmVlZGJhY2tFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gIH1cblxuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHNldFhyYXlBY3RpdmUoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy54cmF5QnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGFjdGl2ZSk7XG4gIH1cblxuICB1cGRhdGVQYXRpZW5jZShwY3Q6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQocGN0KSkpO1xuICAgIHRoaXMucGF0aWVuY2VQY3RFbC50ZXh0Q29udGVudCA9IGAke2NsYW1wZWR9JWA7XG4gICAgdGhpcy5wYXRpZW5jZUJhckVsLnN0eWxlLndpZHRoID0gYCR7Y2xhbXBlZH0lYDtcbiAgICB0aGlzLnBhdGllbmNlQmFyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnbG93JywgY2xhbXBlZCA8IDM1KTtcbiAgICB0aGlzLnBhdGllbmNlQmFyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnbWlkJywgY2xhbXBlZCA+PSAzNSAmJiBjbGFtcGVkIDwgNjUpO1xuICB9XG5cbiAgdXBkYXRlV29ya3NwYWNlKFxuICAgIGxldmVsOiBFeGhpYml0TGV2ZWwsXG4gICAgcGxhY2VkOiBQbGFjZWRQcmlzbVtdLFxuICAgIGFjdGl2ZU1vZHVsZTogUHJpc21Nb2R1bGVTcGVjIHwgbnVsbCxcbiAgICBhY3RpdmVSb3Q6IFJvdGF0aW9uRGVnLFxuICAgIHNlbGVjdGVkUGxhY2VkSWQ6IHN0cmluZyB8IG51bGwsXG4gICAgbWV0cmljczogQ29tcG9zaXRlTWV0cmljcyxcbiAgICBob3Zlck1zZzogc3RyaW5nLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwbGFjZWRJZHMgPSBuZXcgU2V0KHBsYWNlZC5tYXAoKHApID0+IHAuc3BlYy5pZCkpO1xuXG4gICAgLy8gUmVuZGVyIGJvdHRvbSB0cmF5IG1vZHVsZSBjYXJkc1xuICAgIHRoaXMudHJheU1vZHVsZXNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG1vZCBvZiBsZXZlbC5tb2R1bGVzKSB7XG4gICAgICBjb25zdCBpc1BsYWNlZCA9IHBsYWNlZElkcy5oYXMobW9kLmlkKTtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gYWN0aXZlTW9kdWxlPy5pZCA9PT0gbW9kLmlkO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNlbGVjdGVkUGxhY2VkSWQgPT09IG1vZC5pZDtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgbW9kLWNhcmQke2lzUGxhY2VkID8gJyBwbGFjZWQnIDogJyd9JHtpc0FjdGl2ZSA/ICcgYWN0aXZlJyA6ICcnfSR7aXNTZWxlY3RlZCA/ICcgc2VsZWN0ZWQnIDogJyd9YDtcbiAgICAgIGNvbnN0IHNoYXBlVGFnID0gbW9kLmtpbmQgPT09ICdyZWN0JyA/ICdcdTI1QUQgUkVDVCcgOiAnXHUyMkJGIFRSSSAzLTQtNSc7XG4gICAgICBjb25zdCBkaW1zID1cbiAgICAgICAgbW9kLmtpbmQgPT09ICdyZWN0J1xuICAgICAgICAgID8gYCR7bW9kLndpZHRofVx1MDBENyR7bW9kLmRlcHRofVx1MDBENyR7bW9kLmhlaWdodH1tYFxuICAgICAgICAgIDogYGxlZ3MgJHttb2Qud2lkdGh9LCR7bW9kLmRlcHRofSBcdTAwQjcgaD0ke21vZC5oZWlnaHR9bWA7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kLXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9kLXNoYXBlXCIgc3R5bGU9XCJjb2xvcjoke21vZC5hY2NlbnRDb2xvcn1cIj4ke3NoYXBlVGFnfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vZC1zdGF0ZVwiPiR7aXNQbGFjZWQgPyAnXHUyNzEzIFdFTERFRCcgOiBpc0FjdGl2ZSA/ICdQTEFDSU5HJyA6ICdTRUxFQ1QnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2QtbmFtZVwiPiR7bW9kLmxhYmVsfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kLWRpbXMgbW9ub1wiPiR7ZGltc308L2Rpdj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2VsZWN0TW9kdWxlKG1vZC5pZCkpO1xuICAgICAgdGhpcy50cmF5TW9kdWxlc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgLy8gU3RhdHVzIHBpbGxcbiAgICBjb25zdCBhbGxQbGFjZWQgPSBwbGFjZWQubGVuZ3RoID09PSBsZXZlbC5tb2R1bGVzLmxlbmd0aDtcbiAgICBpZiAoYWN0aXZlTW9kdWxlKSB7XG4gICAgICB0aGlzLnN0YXR1c1BpbGxFbC50ZXh0Q29udGVudCA9IGAke2FjdGl2ZU1vZHVsZS5sYWJlbH0gKCR7YWN0aXZlUm90fVx1MDBCMCkgXHUwMEI3ICR7aG92ZXJNc2cgfHwgJ1RhcCBibHVlcHJpbnQgZ3JpZCB0byBzbmFwJ31gO1xuICAgIH0gZWxzZSBpZiAoIWFsbFBsYWNlZCkge1xuICAgICAgdGhpcy5zdGF0dXNQaWxsRWwudGV4dENvbnRlbnQgPSBgUGxhY2VkICR7cGxhY2VkLmxlbmd0aH0vJHtsZXZlbC5tb2R1bGVzLmxlbmd0aH0gc2VjdGlvbnMgXHUwMEI3IFRhcCBhIGNhcmQgYmVsb3cgdG8gcGxhY2VgO1xuICAgIH0gZWxzZSBpZiAoIW1ldHJpY3MuaXNDb25uZWN0ZWQpIHtcbiAgICAgIHRoaXMuc3RhdHVzUGlsbEVsLnRleHRDb250ZW50ID0gJ1NlY3Rpb25zIG11c3QgdG91Y2ggZmx1c2ggdG8gd2VsZCBpbnRvIG9uZSBjb21wb3NpdGUgdGFuayEnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXR1c1BpbGxFbC50ZXh0Q29udGVudCA9IGBBbGwgJHtwbGFjZWQubGVuZ3RofSBzZWN0aW9ucyB3ZWxkZWQgKCR7bWV0cmljcy5zZWFtcy5sZW5ndGh9IGludGVybmFsIHNlYW0ke21ldHJpY3Muc2VhbXMubGVuZ3RoID09PSAxID8gJycgOiAncyd9KSBcdTAwQjcgRW50ZXIgVm9sdW1lICYgRXh0ZXJpb3IgR2xhc3MgXHUyMTkyYDtcbiAgICB9XG5cbiAgICAvLyBTdWJtaXQgYnV0dG9uIGVuYWJsZWQgb25seSB3aGVuIGFsbCBzZWN0aW9ucyBwbGFjZWQgJiB3ZWxkZWRcbiAgICB0aGlzLnN1Ym1pdEJ0bi5kaXNhYmxlZCA9ICEoYWxsUGxhY2VkICYmIG1ldHJpY3MuaXNDb25uZWN0ZWQpO1xuXG4gICAgLy8gSW5zcGVjdG9yIGNhcmQgZm9yIGZvY3VzZWQgcHJpc21cbiAgICBjb25zdCBmb2N1c0lkID0gYWN0aXZlTW9kdWxlPy5pZCA/PyBzZWxlY3RlZFBsYWNlZElkID8/IHBsYWNlZFtwbGFjZWQubGVuZ3RoIC0gMV0/LnNwZWMuaWQgPz8gbnVsbDtcbiAgICBjb25zdCBmb2N1c1NwZWMgPSBsZXZlbC5tb2R1bGVzLmZpbmQoKG0pID0+IG0uaWQgPT09IGZvY3VzSWQpID8/IG51bGw7XG4gICAgaWYgKGZvY3VzU3BlYykge1xuICAgICAgY29uc3QgYiA9IGdldFByaXNtQnJlYWtkb3duKGZvY3VzU3BlYyk7XG4gICAgICBjb25zdCBpc1BsYWNlZCA9IHBsYWNlZElkcy5oYXMoZm9jdXNTcGVjLmlkKTtcbiAgICAgIGNvbnN0IGJhc2VGb3JtdWxhID1cbiAgICAgICAgZm9jdXNTcGVjLmtpbmQgPT09ICdyZWN0J1xuICAgICAgICAgID8gYEJhc2UgPSAke2Iud2lkdGh9IFx1MDBENyAke2IuZGVwdGh9ID0gJHtiLmJhc2VBcmVhfSBtXHUwMEIyYFxuICAgICAgICAgIDogYEJhc2UgPSBcdTAwQkQgXHUwMEQ3ICR7Yi53aWR0aH0gXHUwMEQ3ICR7Yi5kZXB0aH0gPSAke2IuYmFzZUFyZWF9IG1cdTAwQjIgKGh5cCA9ICR7Yi5oeXBvdGVudXNlfSBtKWA7XG4gICAgICBjb25zdCBwZXJpbUZvcm11bGEgPVxuICAgICAgICBmb2N1c1NwZWMua2luZCA9PT0gJ3JlY3QnXG4gICAgICAgICAgPyBgUGVyaW1ldGVyID0gMigke2Iud2lkdGh9ICsgJHtiLmRlcHRofSkgPSAke2IucGVyaW1ldGVyfSBtYFxuICAgICAgICAgIDogYFBlcmltZXRlciA9ICR7Yi53aWR0aH0gKyAke2IuZGVwdGh9ICsgJHtiLmh5cG90ZW51c2V9ID0gJHtiLnBlcmltZXRlcn0gbWA7XG5cbiAgICAgIHRoaXMuaW5zcGVjdG9yQ2FyZEVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImluc3Atcm93XCI+XG4gICAgICAgICAgPHN0cm9uZz4ke2ZvY3VzU3BlYy5sYWJlbH08L3N0cm9uZz5cbiAgICAgICAgICAke2lzUGxhY2VkID8gYDxidXR0b24gaWQ9XCJidG4tcmVtb3ZlLWluc3BcIiBjbGFzcz1cImJ0bi1taW5pLWRhbmdlclwiIHR5cGU9XCJidXR0b25cIj5MaWZ0PC9idXR0b24+YCA6ICcnfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImluc3AtZGV0YWlsIG1vbm9cIj4ke2Jhc2VGb3JtdWxhfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcC1kZXRhaWwgbW9ub1wiPiR7cGVyaW1Gb3JtdWxhfSBcdTAwQjcgSGVpZ2h0ID0gJHtiLmhlaWdodH0gbTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGNvbnN0IHJlbW92ZUJ0biA9IHRoaXMuaW5zcGVjdG9yQ2FyZEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVtb3ZlLWluc3AnKTtcbiAgICAgIGlmIChyZW1vdmVCdG4pIHtcbiAgICAgICAgcmVtb3ZlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlbW92ZVBsYWNlZChmb2N1c1NwZWMuaWQpKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbnNwZWN0b3JDYXJkRWwudGV4dENvbnRlbnQgPSAnU2VsZWN0IGEgbW9kdWxlIGJlbG93IGFuZCB0YXAgdGhlIGJsdWVwcmludCBmbG9vciB0byBzbmFwICYgd2VsZC4nO1xuICAgIH1cblxuICAgIC8vIEJyZWFrZG93biBIaW50IGRyYXdlciBjb250ZW50XG4gICAgaWYgKHBsYWNlZC5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuaGludEJvZHlFbC5pbm5lckhUTUwgPSAnPGRpdiBjbGFzcz1cImhpbnQtbGluZVwiPlBsYWNlIHByaXNtIG1vZHVsZXMgZmlyc3QgdG8gaW5zcGVjdCB0aGVpciBmb3JtdWxhIGJyZWFrZG93bi48L2Rpdj4nO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByb3dzID0gbWV0cmljcy5icmVha2Rvd25zXG4gICAgICAgIC5tYXAoXG4gICAgICAgICAgKGIpID0+XG4gICAgICAgICAgICBgPGRpdiBjbGFzcz1cImhpbnQtbGluZSBtb25vXCI+PHN0cm9uZz4ke2IubGFiZWx9PC9zdHJvbmc+OiBWID0gJHtiLmJhc2VBcmVhfVx1MDBENyR7Yi5oZWlnaHR9ID0gPGI+JHtiLnZvbHVtZX08L2I+IFx1MDBCNyBSYXcgU0EgPSAyKCR7Yi5iYXNlQXJlYX0pKyR7Yi5wZXJpbWV0ZXJ9XHUwMEQ3JHtiLmhlaWdodH0gPSA8Yj4ke2IucmF3U3VyZmFjZUFyZWF9PC9iPjwvZGl2PmAsXG4gICAgICAgIClcbiAgICAgICAgLmpvaW4oJycpO1xuICAgICAgY29uc3Qgc2VhbVJvd3MgPVxuICAgICAgICBtZXRyaWNzLnNlYW1zLmxlbmd0aCA+IDBcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiaGludC1zZWFtIG1vbm9cIj5XZWxkZWQgSW50ZXJuYWwgU2VhbXM6ICR7bWV0cmljcy5zZWFtcy5tYXAoKHMpID0+IGAke3MubGVuZ3RofVx1MDBENyR7cy5oZWlnaHR9PSR7cy5hcmVhfW1cdTAwQjJgKS5qb2luKCcgKyAnKX0gXHUyMTkyIFRvdGFsIFNlYW0gPSAke21ldHJpY3MudG90YWxTZWFtQXJlYX0gbVx1MDBCMiAoc3VidHJhY3QgPGI+MiBcdTAwRDcgJHttZXRyaWNzLnRvdGFsU2VhbUFyZWF9ID0gJHttZXRyaWNzLnRvdGFsU2VhbUFyZWEgKiAyfSBtXHUwMEIyPC9iPiBmcm9tIFJhdyBTQSEpPC9kaXY+YFxuICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJoaW50LWxpbmVcIj5ObyB3ZWxkZWQgc2VhbXMgeWV0IFx1MjAxNCBzbmFwIHByaXNtcyBmbHVzaCBhZ2FpbnN0IGVhY2ggb3RoZXIhPC9kaXY+YDtcbiAgICAgIHRoaXMuaGludEJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgICR7cm93c31cbiAgICAgICAgPGRpdiBjbGFzcz1cImhpbnQtc2VwXCI+PC9kaXY+XG4gICAgICAgICR7c2VhbVJvd3N9XG4gICAgICBgO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVByb2plY3RlZExhYmVscyhsYWJlbHM6IFByb2plY3RlZExhYmVsW10pOiB2b2lkIHtcbiAgICBjb25zdCBzZWVuID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgZm9yIChjb25zdCBsYmwgb2YgbGFiZWxzKSB7XG4gICAgICBpZiAoIWxibC52aXNpYmxlKSBjb250aW51ZTtcbiAgICAgIHNlZW4uYWRkKGxibC5pZCk7XG4gICAgICBsZXQgZWwgPSB0aGlzLmxhYmVsUG9vbC5nZXQobGJsLmlkKTtcbiAgICAgIGlmICghZWwpIHtcbiAgICAgICAgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgdGhpcy5sYWJlbHNMYXllci5hcHBlbmRDaGlsZChlbCk7XG4gICAgICAgIHRoaXMubGFiZWxQb29sLnNldChsYmwuaWQsIGVsKTtcbiAgICAgIH1cbiAgICAgIGVsLmNsYXNzTmFtZSA9IGB3b3JsZC1iYWRnZSB3Yi0ke2xibC5raW5kfSR7bGJsLmhpZ2hsaWdodCA/ICcgd2ItaGknIDogJyd9YDtcbiAgICAgIGVsLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGUzZCgke01hdGgucm91bmQobGJsLngpfXB4LCAke01hdGgucm91bmQobGJsLnkpfXB4LCAwKSB0cmFuc2xhdGUoLTUwJSwgLTEwMCUpYDtcbiAgICAgIGVsLmlubmVySFRNTCA9IGxibC5zdWJ0ZXh0XG4gICAgICAgID8gYDxzcGFuIGNsYXNzPVwid2ItbWFpblwiPiR7bGJsLnRleHR9PC9zcGFuPjxzcGFuIGNsYXNzPVwid2Itc3ViXCI+JHtsYmwuc3VidGV4dH08L3NwYW4+YFxuICAgICAgICA6IGA8c3BhbiBjbGFzcz1cIndiLW1haW5cIj4ke2xibC50ZXh0fTwvc3Bhbj5gO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2lkLCBlbF0gb2YgdGhpcy5sYWJlbFBvb2wuZW50cmllcygpKSB7XG4gICAgICBpZiAoIXNlZW4uaGFzKGlkKSkge1xuICAgICAgICBlbC5yZW1vdmUoKTtcbiAgICAgICAgdGhpcy5sYWJlbFBvb2wuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzaG93UmV2aWV3KFxuICAgIGxldmVsOiBFeGhpYml0TGV2ZWwsXG4gICAgc3RhcnM6IG51bWJlcixcbiAgICBzY29yZUVhcm5lZDogbnVtYmVyLFxuICAgIG1ldHJpY3M6IENvbXBvc2l0ZU1ldHJpY3MsXG4gICAgcGF0aWVuY2VQY3Q6IG51bWJlcixcbiAgICBoYXNOZXh0OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnJldmlld1RpdGxlRWwudGV4dENvbnRlbnQgPSBgRXhoaWJpdCAke2xldmVsLmlkfTogJHtsZXZlbC5uYW1lfWA7XG4gICAgdGhpcy5yZXZpZXdTdGFyc0VsLnRleHRDb250ZW50ID0gJ1x1MjYwNScucmVwZWF0KHN0YXJzKSArICdcdTI2MDYnLnJlcGVhdCgzIC0gc3RhcnMpO1xuICAgIGNvbnN0IHNhdmVkR2xhc3MgPSBNYXRoLnJvdW5kKG1ldHJpY3MudG90YWxTZWFtQXJlYSAqIDIgKiAxMDApIC8gMTAwO1xuICAgIHRoaXMucmV2aWV3U3RhdHNFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3dcIj48c3Bhbj5JbnRlcmlvciBXYXRlciBWb2x1bWU8L3NwYW4+PHN0cm9uZyBjbGFzcz1cIm1vbm9cIj4ke21ldHJpY3MudG90YWxWb2x1bWV9IG1cdTAwQjM8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkV4dGVyaW9yIEdsYXNzIE9yZGVyZWQ8L3NwYW4+PHN0cm9uZyBjbGFzcz1cIm1vbm9cIj4ke21ldHJpY3MuZXh0ZXJpb3JTdXJmYWNlQXJlYX0gbVx1MDBCMjwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcm93XCI+PHNwYW4+SW50ZXJuYWwgU2VhbSBHbGFzcyBTYXZlZDwvc3Bhbj48c3Ryb25nIGNsYXNzPVwibW9ubyBhY2NlbnQtZ3JlZW5cIj4ke3NhdmVkR2xhc3N9IG1cdTAwQjI8L3N0cm9uZz48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPjxzcGFuPkNsaWVudCBQYXRpZW5jZSBMZWZ0PC9zcGFuPjxzdHJvbmcgY2xhc3M9XCJtb25vXCI+JHtNYXRoLnJvdW5kKHBhdGllbmNlUGN0KX0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1yb3cgc3RhdC10b3RhbFwiPjxzcGFuPkV4aGliaXQgU2NvcmU8L3NwYW4+PHN0cm9uZyBjbGFzcz1cIm1vbm9cIj4rJHtzY29yZUVhcm5lZH08L3N0cm9uZz48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMucmV2aWV3TmV4dEJ0bi50ZXh0Q29udGVudCA9IGhhc05leHQgPyAnTmV4dCBFeGhpYml0IFx1MjE5MicgOiAnQWxsIEV4aGliaXRzIE1lbnUnO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQUEsWUFBWUEsWUFBVzs7O0FDNER2QixJQUFNLDBCQUEwQjtBQUdoQyxJQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxTQUFTLGdCQUE4QztBQUNyRCxTQUFRLFdBQStDO0FBQ3pEO0FBRUEsU0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixNQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxXQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxFQUMzRDtBQUNBLFNBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFFBQUksVUFBVTtBQUNkLFVBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsVUFBSSxRQUFTO0FBQ2IsZ0JBQVU7QUFDVix1QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGNBQVE7QUFBQSxRQUNOO0FBQUEsTUFDRjtBQUNBLGFBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsWUFBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxNQUNDLENBQUMsVUFBVTtBQUNULHFCQUFhLEtBQUs7QUFDbEIsWUFBSSxDQUFDLFNBQVM7QUFDWixvQkFBVTtBQUNWLGtCQUFRLEtBQUs7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLE1BQ0EsQ0FBQyxRQUFRO0FBQ1AscUJBQWEsS0FBSztBQUNsQixZQUFJLENBQUMsU0FBUztBQUNaLG9CQUFVO0FBQ1YsaUJBQU8sR0FBRztBQUFBLFFBQ1o7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0osQ0FBQztBQUNIO0FBRUEsU0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxNQUFJO0FBQ0YsVUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsV0FBTyxLQUFLLE1BQU0sR0FBRztBQUFBLEVBQ3ZCLFFBQVE7QUFDTixXQUFPO0FBQUEsRUFDVDtBQUNGO0FBRUEsU0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxNQUFJO0FBQ0YsUUFBSSxVQUFVLFFBQVc7QUFDdkIsaUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxJQUNGO0FBQ0EsVUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFFBQUksZUFBZSxRQUFXO0FBQzVCLGlCQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxJQUNsRDtBQUFBLEVBQ0YsUUFBUTtBQUFBLEVBRVI7QUFDRjtBQU1BLGVBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxRQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLE1BQUksU0FBUyxLQUFLO0FBQ2hCLFFBQUk7QUFDRixZQUFNLFFBQVEsTUFBTTtBQUFBLFFBQWdCO0FBQUEsUUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsTUFDbEM7QUFDQSxhQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLElBQ2hFLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQUNBLFNBQU8saUJBQWlCLEtBQUssWUFBWTtBQUMzQztBQU1BLGVBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxRQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLE1BQUksU0FBUyxLQUFLO0FBQ2hCLFFBQUk7QUFDRixhQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxJQUNyRSxRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFDQSxvQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFNBQU87QUFDVDtBQW9CQSxTQUFTLDZCQUNQLE1BQ0EsU0FDTTtBQUNOLE1BQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxNQUFJLFFBQVEsS0FBSztBQUNmLHNCQUFrQixRQUFRLEtBQUssSUFBSTtBQUFBLEVBQ3JDLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELGVBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxVQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsSUFDN0M7QUFBQSxFQUNGO0FBQ0Y7QUFFQSxlQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLE1BQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxNQUFJLFFBQVEsS0FBSztBQUNmLFVBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLEVBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFVBQU0sUUFBUTtBQUFBLE1BQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsSUFDcEM7QUFBQSxFQUNGO0FBQ0Y7QUFPTyxTQUFTLGlCQUNkLFVBQ0EsVUFBMkIsQ0FBQyxHQUNoQjtBQUNaLFFBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsTUFBSSxTQUFTLGNBQWMsQ0FBQyxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDekQsV0FBTyxRQUFRLFdBQVcsT0FBTyxXQUFXO0FBQzFDLFlBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxVQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsZUFBTztBQUFBLE1BQ1Q7QUFJQSxtQ0FBNkIsTUFBTSxPQUFPO0FBQzFDLGFBQU87QUFBQSxJQUNULEdBQUcsT0FBTztBQUFBLEVBQ1o7QUFFQSxNQUFJLFdBQVc7QUFDZixRQUFNLE1BQU0sT0FBTyxXQUFtQjtBQUNwQyxRQUFJLFNBQVU7QUFDZCxRQUFJO0FBQ0YsWUFBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUFBLElBQzNDLFNBQVMsT0FBTztBQUNkLGNBQVEsTUFBTSx3QkFBd0IsS0FBSztBQUFBLElBQzdDO0FBQUEsRUFDRjtBQUVBLFFBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxRQUFNLGVBQWUsRUFBQyxRQUFRLE1BQU0sT0FBTTtBQUMxQyxRQUFNLE1BQU8sV0FBcUM7QUFDbEQsUUFBTSxNQUFPLFdBQWlDO0FBQzlDLE9BQUs7QUFBQSxJQUNIO0FBQUEsSUFDQSxNQUFNO0FBQ0osVUFBSSxLQUFLLG9CQUFvQixTQUFVLE1BQUssSUFBSSxrQkFBa0I7QUFBQSxJQUNwRTtBQUFBLElBQ0E7QUFBQSxFQUNGO0FBQ0EsT0FBSyxpQkFBaUIsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsWUFBWTtBQUUxRSxRQUFNLGNBQWMsUUFBUSxjQUFjO0FBQzFDLE1BQUksUUFBK0M7QUFDbkQsTUFBSSxPQUFPLFNBQVMsV0FBVyxLQUFLLGNBQWMsR0FBRztBQUNuRCxVQUFNLFlBQVksS0FBSyxJQUFJLEtBQU0sV0FBVztBQUM1QyxZQUFRLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFNBQVM7QUFBQSxFQUMzRDtBQUVBLFNBQU8sTUFBTTtBQUNYLGVBQVc7QUFDWCxVQUFNLE1BQU07QUFDWixRQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxFQUN6QztBQUNGOzs7QUN2TUEsU0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFNBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUM1RDtBQUVBLGVBQWUsY0FBYyxLQUFzQztBQUNqRSxRQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsU0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQzFDO0FBRUEsU0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsT0FBSyxVQUFVLEtBQUssS0FBSztBQUMzQjtBQUdPLFNBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLE1BQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELE1BQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELE1BQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFFBQU0saUJBQWlCLFFBQVE7QUFDL0IsUUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxRQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELE1BQUksTUFBMkI7QUFDL0IsTUFBSSxhQUE4QjtBQUNsQyxNQUFJLFVBQTJCO0FBQy9CLE1BQUksVUFBMkI7QUFDL0IsTUFBSSxXQUFXO0FBQ2YsTUFBSSxvQkFBb0I7QUFFeEIsUUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFFBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxRQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsUUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxRQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxRQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsTUFBSSxhQUlPO0FBQ1gsTUFBSSxhQUF5RDtBQUM3RCxNQUFJLGdCQUErQjtBQUNuQyxNQUFJLGdCQUFnQjtBQUVwQixNQUFJLGdCQUFnQjtBQUNsQixTQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFVBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxnQkFBUTtBQUNSLGtCQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLFlBQWtCO0FBQ3pCLFFBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsUUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFFBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLEVBQ3BDO0FBRUEsV0FBUyxnQkFBcUM7QUFDNUMsUUFBSSxTQUFVLFFBQU87QUFDckIsUUFBSSxJQUFLLFFBQU87QUFDaEIsVUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLFlBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxVQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsYUFBTyxJQUFJLFNBQVM7QUFBQSxJQUN0QjtBQUNGLFFBQUk7QUFDRixZQUFNLEtBQUs7QUFDWCxtQkFBYSxJQUFJLFdBQVc7QUFDNUIsZ0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFVLElBQUksV0FBVztBQUN6QixjQUFRLFFBQVEsVUFBVTtBQUMxQixjQUFRLFFBQVEsVUFBVTtBQUMxQixpQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxnQkFBVTtBQUNWLGFBQU87QUFBQSxJQUNULFFBQVE7QUFDTixZQUFNO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsaUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxRQUFJO0FBRUYsWUFBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxVQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsYUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLElBQy9CLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxjQUFjLFVBQStDO0FBQzFFLFFBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxRQUFJLE9BQVEsUUFBTztBQUNuQixVQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsUUFBSSxTQUFVLFFBQU87QUFFckIsVUFBTSxRQUFRLFlBQVk7QUFDeEIsVUFBSTtBQUNGLGNBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxZQUFJLGFBQWE7QUFDZixnQkFBTTtBQUNOLGNBQUksU0FBVSxRQUFPO0FBQ3JCLGdCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsY0FBSSxVQUFXLFFBQU87QUFBQSxRQUN4QjtBQUNBLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsWUFBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLFlBQUksQ0FBQyxPQUFPO0FBQ1YsY0FBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsZ0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxjQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsa0JBQVE7QUFBQSxRQUNWO0FBRUEsY0FBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxZQUFJLFNBQVUsUUFBTztBQUNyQixpQkFBUyxPQUFPLFFBQVE7QUFDeEIsZ0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGlCQUFTLE9BQU8sUUFBUTtBQUN4QixlQUFPO0FBQUEsTUFDVCxVQUFFO0FBQ0EsdUJBQWUsT0FBTyxRQUFRO0FBQUEsTUFDaEM7QUFBQSxJQUNGLEdBQUc7QUFDSCxtQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxXQUFPO0FBQUEsRUFDVDtBQUVBLFdBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxpQkFBYTtBQUNiLG9CQUFnQjtBQUNoQixRQUFJLENBQUMsV0FBWTtBQUNqQixVQUFNLFNBQVM7QUFDZixpQkFBYTtBQUNiLFFBQUk7QUFDRixVQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxjQUFNLElBQUksSUFBSTtBQUNkLGVBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGVBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsZUFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsZUFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxNQUN0QyxPQUFPO0FBQ0wsZUFBTyxPQUFPLEtBQUs7QUFBQSxNQUNyQjtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBRUEsV0FBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsb0JBQWdCO0FBQ2hCLFNBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsVUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCx3QkFBZ0I7QUFBQSxNQUNsQjtBQUNBLFVBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLE1BQ0Y7QUFDQSxVQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHFCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsTUFDRjtBQUNBLFlBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFlBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGFBQU8sU0FBUztBQUNoQixhQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGFBQU8sUUFBUSxJQUFJO0FBQ25CLFdBQUssUUFBUSxPQUFPO0FBQ3BCLFlBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxVQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGNBQU0sSUFBSSxJQUFJO0FBQ2QsYUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsYUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsTUFDaEUsT0FBTztBQUNMLGFBQUssS0FBSyxRQUFRO0FBQUEsTUFDcEI7QUFDQSxhQUFPLFVBQVUsTUFBTTtBQUNyQixZQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHVCQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLE1BQU07QUFDYixtQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsSUFDakMsQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFFBQUksU0FBVTtBQUNkLFFBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsWUFBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixVQUFNLE1BQU0sRUFBRTtBQUNkLFVBQU0sV0FBVyxjQUFjO0FBQy9CLFFBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLG1CQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxJQUNGO0FBQ0EsZ0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxFQUNqQztBQUVBLGlCQUFlLFNBQXdCO0FBQ3JDLFFBQUksU0FBVTtBQUNkLFVBQU0sV0FBVyxjQUFjO0FBQy9CLFFBQUksQ0FBQyxTQUFVO0FBQ2YsUUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxVQUFJO0FBQ0YsY0FBTSxTQUFTLE9BQU87QUFBQSxNQUN4QixRQUFRO0FBQ047QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLFFBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsWUFBTSxNQUFNO0FBQ1osVUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixjQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIscUJBQWE7QUFDYixvQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLE1BQ3RDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxRQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsUUFBTSxNQUFPLFdBQWlDO0FBQzlDLE1BQUksS0FBSyxrQkFBa0I7QUFDekIsVUFBTSxZQUFZLE1BQU07QUFDdEIsV0FBSyxPQUFPO0FBQUEsSUFDZDtBQUNBLFFBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsUUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLEVBQ25FO0FBRUEsU0FBTztBQUFBLElBQ0wsSUFBSSxVQUFVO0FBQ1osYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUNBLElBQUksVUFBVTtBQUNaLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFDQSxJQUFJLFVBQVU7QUFDWixhQUFPO0FBQUEsSUFDVDtBQUFBLElBQ0E7QUFBQSxJQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFVBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELFlBQU0sU0FBbUIsQ0FBQztBQUMxQixZQUFNLFNBQW1CLENBQUM7QUFDMUIsWUFBTSxRQUFRO0FBQUEsUUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLHlCQUFlLElBQUksR0FBRztBQUN0QixnQkFBTSxRQUFRLFlBQVk7QUFDeEIsa0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxnQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0QixxQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLFlBQ0Y7QUFDQSxnQkFBSSxLQUFLO0FBQ1Asa0JBQUk7QUFDRixzQkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxvQkFBSSxVQUFVO0FBQ1oseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUNBLHdCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRixRQUFRO0FBQ04sdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQUEsWUFDRjtBQUNBLHFCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLG1CQUFPLEtBQUssR0FBRztBQUFBLFVBQ2pCLEdBQUc7QUFDSCxnQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGdCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQywyQkFBYSxPQUFPLEdBQUc7QUFBQSxZQUN6QjtBQUFBLFVBQ0YsQ0FBQztBQUNELHVCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLGlCQUFPO0FBQUEsUUFDVCxDQUFDO0FBQUEsTUFDSDtBQUNBLGFBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxJQUN4QjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsVUFBSSxZQUFZLE1BQU87QUFDdkIsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELFlBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsWUFBTSxJQUFJLElBQUk7QUFDZCxZQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGdCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLFdBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsWUFBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsZUFBTyxTQUFTO0FBQ2hCLGNBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsY0FBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixZQUFJLE9BQU8sY0FBYztBQUN2QixpQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsUUFDUjtBQUNBLGFBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsZUFBTyxNQUFNO0FBQUEsTUFDZixDQUFDO0FBQUEsSUFDSDtBQUFBLElBQ0EsU0FBUyxNQUFNO0FBQ2IsMEJBQW9CO0FBQ3BCLGNBQVEsUUFBUSxJQUFJO0FBQ3BCLGdCQUFVO0FBQ1YsVUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLElBQzFEO0FBQUEsSUFDQSxhQUFhO0FBQ1gsMEJBQW9CO0FBQ3BCLGNBQVEsQ0FBQztBQUNULGdCQUFVO0FBQ1YsVUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxhQUFPO0FBQUEsSUFDVDtBQUFBLElBQ0EsU0FBUyxNQUFNO0FBQUEsSUFDZixhQUFhLFFBQVE7QUFDbkIsa0JBQVksUUFBUSxNQUFNO0FBQzFCLGdCQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsYUFBYSxRQUFRO0FBQ25CLGtCQUFZLFFBQVEsTUFBTTtBQUMxQixnQkFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBLFVBQVU7QUFDUixpQkFBVztBQUNYLGNBQVE7QUFDUixZQUFNLE1BQU07QUFDWixZQUFNLFVBQVU7QUFDaEIsWUFBTTtBQUNOLG1CQUFhO0FBQ2IsZ0JBQVU7QUFDVixnQkFBVTtBQUNWLFdBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsTUFBQyxDQUFDO0FBQUEsSUFDeEM7QUFBQSxFQUNGO0FBQ0Y7OztBQzFiTyxJQUFNLGlCQUFpQztBQUFBLEVBQzVDO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixZQUFZO0FBQUEsSUFDWixPQUFPO0FBQUEsSUFDUCxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsSUFDWCxTQUFTLENBQUMsRUFBRSxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsUUFBUSxJQUFJLENBQUM7QUFBQSxJQUMzRCxTQUFTO0FBQUEsTUFDUDtBQUFBLFFBQ0UsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixhQUFhO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS0EscUJBQXFCO0FBQUEsTUFDbkIsRUFBRSxVQUFVLFFBQVEsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUN6QyxFQUFFLFVBQVUsUUFBUSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssRUFBRTtBQUFBLElBQzNDO0FBQUEsSUFDQSxpQkFBaUI7QUFBQSxFQUNuQjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLFlBQVk7QUFBQSxJQUNaLE9BQU87QUFBQSxJQUNQLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYLFNBQVMsQ0FBQyxFQUFFLElBQUksR0FBRyxJQUFJLEdBQUcsT0FBTyxHQUFHLE9BQU8sR0FBRyxRQUFRLElBQUksQ0FBQztBQUFBLElBQzNELFNBQVM7QUFBQSxNQUNQO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0E7QUFBQSxRQUNFLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLE1BQU07QUFBQSxRQUNOLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFXQSxxQkFBcUI7QUFBQSxNQUNuQixFQUFFLFVBQVUsUUFBUSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ3pDLEVBQUUsVUFBVSxRQUFRLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHO0FBQUEsSUFDNUM7QUFBQSxJQUNBLGlCQUFpQjtBQUFBLEVBQ25CO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLElBQ1osT0FBTztBQUFBLElBQ1AsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLElBQ1gsU0FBUztBQUFBLE1BQ1AsRUFBRSxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsUUFBUSxJQUFJO0FBQUEsTUFDaEQsRUFBRSxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsUUFBUSxJQUFJO0FBQUEsSUFDbEQ7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0E7QUFBQSxRQUNFLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLE1BQU07QUFBQSxRQUNOLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGFBQWE7QUFBQSxNQUNmO0FBQUEsTUFDQTtBQUFBLFFBQ0UsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxJQUNGO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUtBLHFCQUFxQjtBQUFBLE1BQ25CLEVBQUUsVUFBVSxRQUFRLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDekMsRUFBRSxVQUFVLFFBQVEsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUN6QyxFQUFFLFVBQVUsUUFBUSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssRUFBRTtBQUFBLElBQzNDO0FBQUEsSUFDQSxpQkFBaUI7QUFBQSxFQUNuQjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLFlBQVk7QUFBQSxJQUNaLE9BQU87QUFBQSxJQUNQLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYLFNBQVM7QUFBQSxNQUNQLEVBQUUsSUFBSSxHQUFHLElBQUksR0FBRyxPQUFPLEdBQUcsT0FBTyxHQUFHLFFBQVEsSUFBSTtBQUFBLE1BQ2hELEVBQUUsSUFBSSxHQUFHLElBQUksR0FBRyxPQUFPLEdBQUcsT0FBTyxHQUFHLFFBQVEsSUFBSTtBQUFBLElBQ2xEO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUDtBQUFBLFFBQ0UsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0E7QUFBQSxRQUNFLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLE1BQU07QUFBQSxRQUNOLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBYUEscUJBQXFCO0FBQUEsTUFDbkIsRUFBRSxVQUFVLFFBQVEsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUN6QyxFQUFFLFVBQVUsUUFBUSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssRUFBRTtBQUFBLE1BQ3pDLEVBQUUsVUFBVSxRQUFRLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxFQUFFO0FBQUEsSUFDM0M7QUFBQSxJQUNBLGlCQUFpQjtBQUFBLEVBQ25CO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLElBQ1osT0FBTztBQUFBLElBQ1AsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLElBQ1gsU0FBUztBQUFBLE1BQ1AsRUFBRSxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsUUFBUSxFQUFJO0FBQUEsTUFDaEQsRUFBRSxJQUFJLElBQUksSUFBSSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsUUFBUSxFQUFJO0FBQUEsTUFDakQsRUFBRSxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sR0FBRyxPQUFPLEdBQUcsUUFBUSxFQUFJO0FBQUEsSUFDbEQ7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0E7QUFBQSxRQUNFLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLE1BQU07QUFBQSxRQUNOLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGFBQWE7QUFBQSxNQUNmO0FBQUEsTUFDQTtBQUFBLFFBQ0UsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixhQUFhO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQU9BLHFCQUFxQjtBQUFBLE1BQ25CLEVBQUUsVUFBVSxRQUFRLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxFQUFFO0FBQUEsTUFDekMsRUFBRSxVQUFVLFFBQVEsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLEVBQUU7QUFBQSxNQUN6QyxFQUFFLFVBQVUsUUFBUSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssSUFBSTtBQUFBLE1BQzNDLEVBQUUsVUFBVSxRQUFRLElBQUksSUFBSSxJQUFJLEdBQUcsS0FBSyxFQUFFO0FBQUEsSUFDNUM7QUFBQSxJQUNBLGlCQUFpQjtBQUFBLEVBQ25CO0FBQ0Y7OztBQ3RQQSxJQUFNLE1BQU07QUFNWixTQUFTLGVBQWUsSUFBWSxJQUFZLElBQVksSUFBWSxLQUF3QjtBQUM5RixVQUFRLEtBQUs7QUFBQSxJQUNYLEtBQUs7QUFDSCxhQUFPLEVBQUUsR0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLEdBQUc7QUFBQSxJQUNsQyxLQUFLO0FBQ0gsYUFBTyxFQUFFLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxHQUFHO0FBQUEsSUFDbEMsS0FBSztBQUNILGFBQU8sRUFBRSxHQUFHLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRztBQUFBLElBQ2xDLEtBQUs7QUFDSCxhQUFPLEVBQUUsR0FBRyxLQUFLLElBQUksR0FBRyxLQUFLLEdBQUc7QUFBQSxFQUNwQztBQUNGO0FBTU8sU0FBUyxnQkFDZCxNQUNBLE9BQ0EsT0FDQSxJQUNBLElBQ0EsS0FDUTtBQUNSLFFBQU0sUUFDSixTQUFTLFNBQ0w7QUFBQSxJQUNFLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLElBQ2IsRUFBRSxHQUFHLE9BQU8sR0FBRyxFQUFFO0FBQUEsSUFDakIsRUFBRSxHQUFHLE9BQU8sR0FBRyxNQUFNO0FBQUEsSUFDckIsRUFBRSxHQUFHLEdBQUcsR0FBRyxNQUFNO0FBQUEsRUFDbkIsSUFDQTtBQUFBLElBQ0UsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsSUFDYixFQUFFLEdBQUcsT0FBTyxHQUFHLEVBQUU7QUFBQSxJQUNqQixFQUFFLEdBQUcsR0FBRyxHQUFHLE1BQU07QUFBQSxFQUNuQjtBQUVOLFFBQU0sUUFBUSxNQUFNLElBQUksQ0FBQyxNQUFNLGVBQWUsRUFBRSxHQUFHLEVBQUUsR0FBRyxJQUFJLElBQUksR0FBRyxDQUFDO0FBRXBFLE1BQUksV0FBVyxLQUFLLElBQUksR0FBRztBQUN6QixVQUFNLFFBQVE7QUFBQSxFQUNoQjtBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsaUJBQWlCLFFBQTRCO0FBQzNELFNBQU87QUFBQSxJQUNMLEVBQUUsR0FBRyxPQUFPLElBQUksR0FBRyxPQUFPLEdBQUc7QUFBQSxJQUM3QixFQUFFLEdBQUcsT0FBTyxLQUFLLE9BQU8sT0FBTyxHQUFHLE9BQU8sR0FBRztBQUFBLElBQzVDLEVBQUUsR0FBRyxPQUFPLEtBQUssT0FBTyxPQUFPLEdBQUcsT0FBTyxLQUFLLE9BQU8sTUFBTTtBQUFBLElBQzNELEVBQUUsR0FBRyxPQUFPLElBQUksR0FBRyxPQUFPLEtBQUssT0FBTyxNQUFNO0FBQUEsRUFDOUM7QUFDRjtBQUVPLFNBQVMsV0FBVyxNQUFzQjtBQUMvQyxNQUFJLE1BQU07QUFDVixXQUFTLElBQUksR0FBRyxJQUFJLEtBQUssUUFBUSxLQUFLO0FBQ3BDLFVBQU0sSUFBSSxLQUFLLENBQUM7QUFDaEIsVUFBTSxJQUFJLE1BQU0sSUFBSSxLQUFLLEtBQUssTUFBTTtBQUNwQyxXQUFPLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUU7QUFBQSxFQUM3QjtBQUNBLFNBQU8sTUFBTTtBQUNmO0FBRU8sU0FBUyxtQkFBbUIsTUFBb0I7QUFDckQsTUFBSSxJQUFJO0FBQ1IsTUFBSSxJQUFJO0FBQ1IsYUFBVyxLQUFLLE1BQU07QUFDcEIsU0FBSyxFQUFFO0FBQ1AsU0FBSyxFQUFFO0FBQUEsRUFDVDtBQUNBLFNBQU8sRUFBRSxHQUFHLElBQUksS0FBSyxRQUFRLEdBQUcsSUFBSSxLQUFLLE9BQU87QUFDbEQ7QUFFTyxTQUFTLG1CQUFtQixNQUErQjtBQUNoRSxNQUFJLEtBQUssU0FBUyxPQUFRLFFBQU87QUFDakMsU0FBTyxLQUFLLE1BQU0sS0FBSyxPQUFPLEtBQUssS0FBSztBQUMxQztBQUVPLFNBQVMsaUJBQWlCLE1BQStCO0FBQzlELE1BQUksS0FBSyxTQUFTLFFBQVE7QUFDeEIsV0FBTyxLQUFLLFFBQVEsS0FBSztBQUFBLEVBQzNCO0FBQ0EsU0FBTyxNQUFNLEtBQUssUUFBUSxLQUFLO0FBQ2pDO0FBRU8sU0FBUyxrQkFBa0IsTUFBK0I7QUFDL0QsTUFBSSxLQUFLLFNBQVMsUUFBUTtBQUN4QixXQUFPLEtBQUssS0FBSyxRQUFRLEtBQUs7QUFBQSxFQUNoQztBQUNBLFNBQU8sS0FBSyxRQUFRLEtBQUssUUFBUSxLQUFLLE1BQU0sS0FBSyxPQUFPLEtBQUssS0FBSztBQUNwRTtBQUVPLFNBQVMsa0JBQWtCLE1BQXVDO0FBQ3ZFLFFBQU0sV0FBVyxLQUFLLE1BQU0saUJBQWlCLElBQUksSUFBSSxHQUFHLElBQUk7QUFDNUQsUUFBTSxZQUFZLEtBQUssTUFBTSxrQkFBa0IsSUFBSSxJQUFJLEdBQUcsSUFBSTtBQUM5RCxRQUFNLGFBQWEsS0FBSyxNQUFNLG1CQUFtQixJQUFJLElBQUksR0FBRyxJQUFJO0FBQ2hFLFFBQU0sU0FBUyxLQUFLLE1BQU0sV0FBVyxLQUFLLFNBQVMsR0FBRyxJQUFJO0FBQzFELFFBQU0saUJBQWlCLEtBQUssT0FBTyxJQUFJLFdBQVcsWUFBWSxLQUFLLFVBQVUsR0FBRyxJQUFJO0FBQ3BGLFNBQU87QUFBQSxJQUNMLElBQUksS0FBSztBQUFBLElBQ1QsT0FBTyxLQUFLO0FBQUEsSUFDWixNQUFNLEtBQUs7QUFBQSxJQUNYLE9BQU8sS0FBSztBQUFBLElBQ1osT0FBTyxLQUFLO0FBQUEsSUFDWixRQUFRLEtBQUs7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLEVBQ0Y7QUFDRjtBQU1PLFNBQVMsZ0JBQWdCLEdBQVcsR0FBb0I7QUFDN0QsUUFBTSxRQUFRLENBQUMsR0FBRyxDQUFDO0FBQ25CLFdBQVMsT0FBTyxHQUFHLE9BQU8sR0FBRyxRQUFRO0FBQ25DLFVBQU0sT0FBTyxNQUFNLElBQUk7QUFDdkIsYUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFFBQVEsS0FBSztBQUNwQyxZQUFNLEtBQUssS0FBSyxDQUFDO0FBQ2pCLFlBQU0sS0FBSyxNQUFNLElBQUksS0FBSyxLQUFLLE1BQU07QUFDckMsWUFBTSxLQUFLLEVBQUUsR0FBRyxJQUFJLEdBQUc7QUFDdkIsWUFBTSxLQUFLLEdBQUcsSUFBSSxHQUFHO0FBQ3JCLFlBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQzdCLFVBQUksTUFBTSxJQUFLO0FBQ2YsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxLQUFLLEtBQUs7QUFFaEIsVUFBSSxPQUFPO0FBQ1gsVUFBSSxPQUFPO0FBQ1gsaUJBQVcsS0FBSyxHQUFHO0FBQ2pCLGNBQU0sT0FBTyxFQUFFLElBQUksS0FBSyxFQUFFLElBQUk7QUFDOUIsWUFBSSxPQUFPLEtBQU0sUUFBTztBQUN4QixZQUFJLE9BQU8sS0FBTSxRQUFPO0FBQUEsTUFDMUI7QUFFQSxVQUFJLE9BQU87QUFDWCxVQUFJLE9BQU87QUFDWCxpQkFBVyxLQUFLLEdBQUc7QUFDakIsY0FBTSxPQUFPLEVBQUUsSUFBSSxLQUFLLEVBQUUsSUFBSTtBQUM5QixZQUFJLE9BQU8sS0FBTSxRQUFPO0FBQ3hCLFlBQUksT0FBTyxLQUFNLFFBQU87QUFBQSxNQUMxQjtBQUdBLFVBQUksUUFBUSxPQUFPLE9BQU8sUUFBUSxPQUFPLEtBQUs7QUFDNUMsZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsa0JBQWtCLE1BQWMsV0FBbUIsV0FBNEI7QUFDN0YsYUFBVyxLQUFLLE1BQU07QUFDcEIsUUFBSSxFQUFFLElBQUksQ0FBQyxPQUFPLEVBQUUsSUFBSSxZQUFZLE9BQU8sRUFBRSxJQUFJLENBQUMsT0FBTyxFQUFFLElBQUksWUFBWSxLQUFLO0FBQzlFLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsaUJBQ2QsV0FDQSxPQUNBLGdCQUNBLGdCQUNvQztBQUNwQyxRQUFNLE9BQU87QUFBQSxJQUNYLFVBQVUsS0FBSztBQUFBLElBQ2YsVUFBVSxLQUFLO0FBQUEsSUFDZixVQUFVLEtBQUs7QUFBQSxJQUNmLFVBQVU7QUFBQSxJQUNWLFVBQVU7QUFBQSxJQUNWLFVBQVU7QUFBQSxFQUNaO0FBRUEsTUFBSSxDQUFDLGtCQUFrQixNQUFNLE1BQU0sV0FBVyxNQUFNLFNBQVMsR0FBRztBQUM5RCxXQUFPLEVBQUUsT0FBTyxPQUFPLFFBQVEsd0JBQXdCO0FBQUEsRUFDekQ7QUFFQSxhQUFXLFVBQVUsTUFBTSxTQUFTO0FBQ2xDLFVBQU0sYUFBYSxpQkFBaUIsTUFBTTtBQUMxQyxRQUFJLGdCQUFnQixNQUFNLFVBQVUsR0FBRztBQUNyQyxhQUFPLEVBQUUsT0FBTyxPQUFPLFFBQVEsK0JBQStCO0FBQUEsSUFDaEU7QUFBQSxFQUNGO0FBRUEsYUFBVyxTQUFTLGdCQUFnQjtBQUNsQyxRQUFJLGtCQUFrQixNQUFNLEtBQUssT0FBTyxlQUFnQjtBQUN4RCxVQUFNLFlBQVk7QUFBQSxNQUNoQixNQUFNLEtBQUs7QUFBQSxNQUNYLE1BQU0sS0FBSztBQUFBLE1BQ1gsTUFBTSxLQUFLO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsSUFDUjtBQUNBLFFBQUksZ0JBQWdCLE1BQU0sU0FBUyxHQUFHO0FBQ3BDLGFBQU8sRUFBRSxPQUFPLE9BQU8sUUFBUSxnQ0FBZ0M7QUFBQSxJQUNqRTtBQUFBLEVBQ0Y7QUFFQSxTQUFPLEVBQUUsT0FBTyxNQUFNLFFBQVEsZ0JBQWdCO0FBQ2hEO0FBTUEsU0FBUyxlQUFlLElBQVUsSUFBVSxJQUFVLElBQXlEO0FBQzdHLFFBQU0sTUFBTSxHQUFHLElBQUksR0FBRztBQUN0QixRQUFNLE1BQU0sR0FBRyxJQUFJLEdBQUc7QUFDdEIsUUFBTSxPQUFPLEtBQUssTUFBTSxLQUFLLEdBQUc7QUFDaEMsTUFBSSxPQUFPLElBQUssUUFBTztBQUV2QixRQUFNLE1BQU0sR0FBRyxJQUFJLEdBQUc7QUFDdEIsUUFBTSxNQUFNLEdBQUcsSUFBSSxHQUFHO0FBQ3RCLFFBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxHQUFHO0FBQ2hDLE1BQUksT0FBTyxJQUFLLFFBQU87QUFFdkIsUUFBTSxLQUFLLE1BQU07QUFDakIsUUFBTSxLQUFLLE1BQU07QUFHakIsUUFBTSxXQUFXLEtBQUssSUFBSSxNQUFNLE1BQU0sUUFBUSxNQUFNLE1BQU0sS0FBSztBQUMvRCxNQUFJLFdBQVcsS0FBTSxRQUFPO0FBRzVCLFFBQU0sU0FBUyxLQUFLLEtBQUssR0FBRyxJQUFJLEdBQUcsS0FBTSxDQUFDLE1BQU8sR0FBRyxJQUFJLEdBQUcsS0FBSyxFQUFFO0FBQ2xFLE1BQUksU0FBUyxLQUFNLFFBQU87QUFHMUIsUUFBTSxPQUFPLEdBQUcsSUFBSSxHQUFHLEtBQUssTUFBTSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQ2pELFFBQU0sT0FBTyxHQUFHLElBQUksR0FBRyxLQUFLLE1BQU0sR0FBRyxJQUFJLEdBQUcsS0FBSztBQUNqRCxRQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssR0FBRztBQUM5QixRQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssR0FBRztBQUU5QixRQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUNyQyxRQUFNLGFBQWEsS0FBSyxJQUFJLE1BQU0sSUFBSTtBQUN0QyxRQUFNLGFBQWEsYUFBYTtBQUVoQyxNQUFJLGNBQWMsSUFBSyxRQUFPO0FBRTlCLFNBQU87QUFBQSxJQUNMLElBQUksRUFBRSxHQUFHLEdBQUcsSUFBSSxLQUFLLGNBQWMsR0FBRyxHQUFHLElBQUksS0FBSyxhQUFhO0FBQUEsSUFDL0QsSUFBSSxFQUFFLEdBQUcsR0FBRyxJQUFJLEtBQUssWUFBWSxHQUFHLEdBQUcsSUFBSSxLQUFLLFdBQVc7QUFBQSxJQUMzRCxRQUFRLEtBQUssTUFBTSxhQUFhLEdBQUksSUFBSTtBQUFBLEVBQzFDO0FBQ0Y7QUFNTyxTQUFTLHdCQUF3QixjQUErQztBQUNyRixRQUFNLGFBQWEsYUFBYSxJQUFJLENBQUMsTUFBTSxrQkFBa0IsRUFBRSxJQUFJLENBQUM7QUFDcEUsUUFBTSxRQUFRLGFBQWE7QUFBQSxJQUFJLENBQUMsTUFDOUIsZ0JBQWdCLEVBQUUsS0FBSyxNQUFNLEVBQUUsS0FBSyxPQUFPLEVBQUUsS0FBSyxPQUFPLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxHQUFHO0FBQUEsRUFDNUU7QUFFQSxNQUFJLGNBQWM7QUFDbEIsTUFBSSxpQkFBaUI7QUFDckIsYUFBVyxLQUFLLFlBQVk7QUFDMUIsbUJBQWUsRUFBRTtBQUNqQixzQkFBa0IsRUFBRTtBQUFBLEVBQ3RCO0FBRUEsUUFBTSxRQUFzQixDQUFDO0FBQzdCLFFBQU0sTUFBTSxvQkFBSSxJQUF5QjtBQUN6QyxhQUFXLEtBQUssY0FBYztBQUM1QixRQUFJLElBQUksRUFBRSxLQUFLLElBQUksb0JBQUksSUFBSSxDQUFDO0FBQUEsRUFDOUI7QUFFQSxXQUFTLElBQUksR0FBRyxJQUFJLGFBQWEsUUFBUSxLQUFLO0FBQzVDLGFBQVMsSUFBSSxJQUFJLEdBQUcsSUFBSSxhQUFhLFFBQVEsS0FBSztBQUNoRCxZQUFNLEtBQUssYUFBYSxDQUFDO0FBQ3pCLFlBQU0sS0FBSyxhQUFhLENBQUM7QUFDekIsWUFBTSxRQUFRLE1BQU0sQ0FBQztBQUNyQixZQUFNLFFBQVEsTUFBTSxDQUFDO0FBRXJCLGVBQVMsS0FBSyxHQUFHLEtBQUssTUFBTSxRQUFRLE1BQU07QUFDeEMsY0FBTSxLQUFLLE1BQU0sRUFBRTtBQUNuQixjQUFNLEtBQUssT0FBTyxLQUFLLEtBQUssTUFBTSxNQUFNO0FBQ3hDLGlCQUFTLEtBQUssR0FBRyxLQUFLLE1BQU0sUUFBUSxNQUFNO0FBQ3hDLGdCQUFNLEtBQUssTUFBTSxFQUFFO0FBQ25CLGdCQUFNLEtBQUssT0FBTyxLQUFLLEtBQUssTUFBTSxNQUFNO0FBQ3hDLGdCQUFNLEtBQUssZUFBZSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ3hDLGNBQUksSUFBSTtBQUNOLGtCQUFNLGFBQWEsS0FBSyxJQUFJLEdBQUcsS0FBSyxRQUFRLEdBQUcsS0FBSyxNQUFNO0FBQzFELGtCQUFNLE9BQU8sS0FBSyxNQUFNLEdBQUcsU0FBUyxhQUFhLEdBQUcsSUFBSTtBQUN4RCxnQkFBSSxPQUFPLEtBQUs7QUFDZCxvQkFBTSxLQUFLO0FBQUEsZ0JBQ1QsSUFBSSxHQUFHLEdBQUcsS0FBSyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsS0FBSyxNQUFNLE1BQU07QUFBQSxnQkFDakQsVUFBVSxHQUFHLEtBQUs7QUFBQSxnQkFDbEIsVUFBVSxHQUFHLEtBQUs7QUFBQSxnQkFDbEIsSUFBSSxHQUFHO0FBQUEsZ0JBQ1AsSUFBSSxHQUFHO0FBQUEsZ0JBQ1AsUUFBUSxHQUFHO0FBQUEsZ0JBQ1gsUUFBUTtBQUFBLGdCQUNSO0FBQUEsY0FDRixDQUFDO0FBQ0Qsa0JBQUksSUFBSSxHQUFHLEtBQUssRUFBRSxHQUFHLElBQUksR0FBRyxLQUFLLEVBQUU7QUFDbkMsa0JBQUksSUFBSSxHQUFHLEtBQUssRUFBRSxHQUFHLElBQUksR0FBRyxLQUFLLEVBQUU7QUFBQSxZQUNyQztBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsTUFBSSxnQkFBZ0I7QUFDcEIsYUFBVyxLQUFLLE9BQU87QUFDckIscUJBQWlCLEVBQUU7QUFBQSxFQUNyQjtBQUNBLGtCQUFnQixLQUFLLE1BQU0sZ0JBQWdCLEdBQUcsSUFBSTtBQUNsRCxnQkFBYyxLQUFLLE1BQU0sY0FBYyxHQUFHLElBQUk7QUFDOUMsbUJBQWlCLEtBQUssTUFBTSxpQkFBaUIsR0FBRyxJQUFJO0FBQ3BELFFBQU0sc0JBQXNCLEtBQUssT0FBTyxpQkFBaUIsSUFBSSxpQkFBaUIsR0FBRyxJQUFJO0FBR3JGLE1BQUksY0FBYyxhQUFhLFNBQVM7QUFDeEMsTUFBSSxhQUFhLFNBQVMsR0FBRztBQUMzQixVQUFNLFVBQVUsb0JBQUksSUFBWTtBQUNoQyxVQUFNLFFBQVEsQ0FBQyxhQUFhLENBQUMsRUFBRSxLQUFLLEVBQUU7QUFDdEMsWUFBUSxJQUFJLGFBQWEsQ0FBQyxFQUFFLEtBQUssRUFBRTtBQUNuQyxXQUFPLE1BQU0sU0FBUyxHQUFHO0FBQ3ZCLFlBQU0sT0FBTyxNQUFNLE1BQU07QUFDekIsaUJBQVcsUUFBUSxJQUFJLElBQUksSUFBSSxLQUFLLENBQUMsR0FBRztBQUN0QyxZQUFJLENBQUMsUUFBUSxJQUFJLElBQUksR0FBRztBQUN0QixrQkFBUSxJQUFJLElBQUk7QUFDaEIsZ0JBQU0sS0FBSyxJQUFJO0FBQUEsUUFDakI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUNBLGtCQUFjLFFBQVEsU0FBUyxhQUFhO0FBQUEsRUFDOUM7QUFFQSxTQUFPO0FBQUEsSUFDTDtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLEVBQ0Y7QUFDRjtBQUtPLFNBQVMsZUFBZSxHQUFXLEdBQVcsTUFBYyxTQUFTLE1BQWU7QUFDekYsV0FBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFFBQVEsS0FBSztBQUNwQyxVQUFNLElBQUksS0FBSyxDQUFDO0FBQ2hCLFVBQU0sSUFBSSxNQUFNLElBQUksS0FBSyxLQUFLLE1BQU07QUFDcEMsVUFBTSxLQUFLLEVBQUUsSUFBSSxFQUFFO0FBQ25CLFVBQU0sS0FBSyxFQUFFLElBQUksRUFBRTtBQUNuQixVQUFNLE1BQU0sS0FBSyxNQUFNLElBQUksRUFBRTtBQUM3QixRQUFJLE1BQU0sSUFBSztBQUVmLFVBQU0sUUFBUSxNQUFNLElBQUksRUFBRSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQzNDLFFBQUksUUFBUSxNQUFNLFFBQVE7QUFDeEIsYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBQ0EsU0FBTztBQUNUOzs7QUN4WUEsWUFBWSxXQUFXO0FBQ3ZCLFNBQVMscUJBQXFCO0FBQzlCLFNBQVMsa0JBQWtCO0FBK0RwQixJQUFNLGdCQUFOLE1BQW9CO0FBQUEsRUFDaEI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUVEO0FBQUEsRUFDQTtBQUFBO0FBQUEsRUFHQSxhQUFhLElBQVUsWUFBTTtBQUFBLEVBQzdCLGNBQWMsSUFBVSxZQUFNO0FBQUEsRUFDOUIsWUFBWSxJQUFVLFlBQU07QUFBQSxFQUM1QixhQUFhLElBQVUsWUFBTTtBQUFBLEVBQzdCLFlBQVksSUFBVSxZQUFNO0FBQUE7QUFBQSxFQUc1QixXQUFpQztBQUFBLEVBQ2pDLFlBQWtDO0FBQUEsRUFDbEMsZ0JBQWtDLENBQUM7QUFBQSxFQUNuQyxpQkFBbUMsQ0FBQztBQUFBO0FBQUEsRUFHcEM7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUE7QUFBQSxFQUdBLGVBQW9DO0FBQUEsRUFDcEMsZUFBOEIsQ0FBQztBQUFBLEVBQy9CLGVBQTZCLENBQUM7QUFBQSxFQUM5QixlQUFlLG9CQUFJLElBQXlCO0FBQUEsRUFDNUMsZUFBNkIsQ0FBQztBQUFBLEVBQzlCLG1CQUFrQztBQUFBLEVBQ2xDLGtCQUFpQztBQUFBLEVBQ2pDLFdBQVc7QUFBQTtBQUFBLEVBR1gsZUFBdUM7QUFBQSxFQUN2QyxZQUF5QjtBQUFBLEVBQ3pCLFdBQThDO0FBQUEsRUFDOUMsWUFBK0I7QUFBQSxFQUMvQixhQUF3QztBQUFBO0FBQUEsRUFHeEMsa0JBQWtCO0FBQUEsRUFDbEIsbUJBQW1CO0FBQUEsRUFDbkIsU0FBeUIsQ0FBQztBQUFBLEVBQzFCLGVBQW9DO0FBQUEsRUFDcEMsYUFBMkIsSUFBSSxhQUFhLENBQUM7QUFBQSxFQUM3QyxVQUFVO0FBQUE7QUFBQSxFQUdWLFlBQVksSUFBVSxnQkFBVTtBQUFBLEVBQ2hDLGFBQWEsSUFBVSxjQUFRO0FBQUEsRUFDL0IsYUFBYSxJQUFVLFlBQU0sSUFBVSxjQUFRLEdBQUcsR0FBRyxDQUFDLEdBQUcsQ0FBQztBQUFBLEVBQzFELGlCQUFpQixFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxFQUM5QixnQkFBZ0I7QUFBQSxFQUNoQixhQUFhLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBO0FBQUEsRUFHMUI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFFUixZQUFZLFFBQTJCLFdBQTJCO0FBQ2hFLFNBQUssU0FBUztBQUNkLFNBQUssWUFBWTtBQUVqQixTQUFLLFdBQVcsSUFBVSxvQkFBYztBQUFBLE1BQ3RDO0FBQUEsTUFDQSxXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxJQUNuQixDQUFDO0FBQ0QsU0FBSyxTQUFTLGNBQWMsS0FBSyxJQUFJLE9BQU8sb0JBQW9CLEdBQUcsQ0FBQyxDQUFDO0FBQ3JFLFNBQUssU0FBUyxtQkFBeUI7QUFDdkMsU0FBSyxTQUFTLGNBQW9CO0FBQ2xDLFNBQUssU0FBUyxzQkFBc0I7QUFDcEMsU0FBSyxTQUFTLFVBQVUsVUFBVTtBQUNsQyxTQUFLLFNBQVMsVUFBVSxPQUFhO0FBRXJDLFNBQUssUUFBUSxJQUFVLFlBQU07QUFDN0IsU0FBSyxNQUFNLE1BQU0sSUFBVSxVQUFJLFdBQVcsSUFBSSxFQUFFO0FBR2hELFNBQUssU0FBUyxJQUFVLHdCQUFrQixJQUFJLE9BQU8sYUFBYSxPQUFPLGFBQWEsS0FBSyxHQUFHO0FBQzlGLFNBQUssT0FBTyxTQUFTLElBQUksTUFBTSxNQUFNLElBQUk7QUFFekMsU0FBSyxXQUFXLElBQUksY0FBYyxLQUFLLFFBQVEsTUFBTTtBQUNyRCxTQUFLLFNBQVMsZ0JBQWdCO0FBQzlCLFNBQUssU0FBUyxnQkFBZ0I7QUFDOUIsU0FBSyxTQUFTLGdCQUFnQjtBQUM5QixTQUFLLFNBQVMsZ0JBQWdCLEtBQUssS0FBSztBQUN4QyxTQUFLLFNBQVMsY0FBYztBQUM1QixTQUFLLFNBQVMsY0FBYztBQUM1QixTQUFLLFNBQVMsV0FBVztBQUN6QixTQUFLLFNBQVMsY0FBYztBQUM1QixTQUFLLFNBQVMsT0FBTyxJQUFJLEdBQUcsR0FBSyxDQUFDO0FBR2xDLFNBQUssaUJBQWlCLElBQVUsMkJBQXFCO0FBQUEsTUFDbkQsT0FBTyxJQUFVLFlBQU0sU0FBUztBQUFBLE1BQ2hDLGFBQWE7QUFBQSxNQUNiLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLGNBQWM7QUFBQSxNQUNkLFdBQVc7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLE1BQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxJQUNkLENBQUM7QUFFRCxTQUFLLG1CQUFtQixJQUFVLDJCQUFxQjtBQUFBLE1BQ3JELE9BQU8sSUFBVSxZQUFNLFNBQVM7QUFBQSxNQUNoQyxVQUFVLElBQVUsWUFBTSxTQUFTO0FBQUEsTUFDbkMsbUJBQW1CO0FBQUEsTUFDbkIsYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsTUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLElBQ2QsQ0FBQztBQUVELFNBQUssZUFBZSxJQUFVLHdCQUFrQjtBQUFBLE1BQzlDLE9BQU8sSUFBVSxZQUFNLFNBQVM7QUFBQSxNQUNoQyxhQUFhO0FBQUEsTUFDYixTQUFTO0FBQUEsTUFDVCxNQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsSUFDZCxDQUFDO0FBRUQsU0FBSyxpQkFBaUIsSUFBVSx3QkFBa0I7QUFBQSxNQUNoRCxPQUFPLElBQVUsWUFBTSxTQUFTO0FBQUEsTUFDaEMsYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLElBQ1gsQ0FBQztBQUVELFNBQUssZUFBZSxJQUFVLHdCQUFrQjtBQUFBLE1BQzlDLE9BQU8sSUFBVSxZQUFNLFNBQVM7QUFBQSxNQUNoQyxhQUFhO0FBQUEsTUFDYixTQUFTO0FBQUEsSUFDWCxDQUFDO0FBRUQsU0FBSyxnQkFBZ0IsS0FBSyx5QkFBeUIsS0FBSztBQUN4RCxTQUFLLGNBQWMsS0FBSyx5QkFBeUIsSUFBSTtBQUVyRCxTQUFLLGdCQUFnQixJQUFVLHdCQUFrQjtBQUFBLE1BQy9DLE9BQU8sSUFBVSxZQUFNLFNBQVM7QUFBQSxNQUNoQyxhQUFhO0FBQUEsTUFDYixTQUFTO0FBQUEsTUFDVCxNQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsSUFDZCxDQUFDO0FBRUQsU0FBSyxrQkFBa0IsSUFBVSx3QkFBa0I7QUFBQSxNQUNqRCxPQUFPLElBQVUsWUFBTSxTQUFTO0FBQUEsTUFDaEMsYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLE1BQ1QsTUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLElBQ2QsQ0FBQztBQUVELFNBQUssb0JBQW9CLElBQVUsd0JBQWtCLEVBQUUsT0FBTyxVQUFVLENBQUM7QUFDekUsU0FBSyxzQkFBc0IsSUFBVSx3QkFBa0IsRUFBRSxPQUFPLFVBQVUsQ0FBQztBQUUzRSxTQUFLLDBCQUEwQjtBQUMvQixTQUFLLE1BQU0sSUFBSSxLQUFLLFVBQVU7QUFDOUIsU0FBSyxNQUFNLElBQUksS0FBSyxXQUFXO0FBQy9CLFNBQUssTUFBTSxJQUFJLEtBQUssU0FBUztBQUM3QixTQUFLLE1BQU0sSUFBSSxLQUFLLFVBQVU7QUFDOUIsU0FBSyxNQUFNLElBQUksS0FBSyxTQUFTO0FBRTdCLFNBQUssZ0JBQWdCLE1BQU0sS0FBSyxhQUFhO0FBQzdDLFNBQUsscUJBQXFCLENBQUMsTUFBTSxLQUFLLGtCQUFrQixDQUFDO0FBQ3pELFNBQUsscUJBQXFCLENBQUMsTUFBTSxLQUFLLGtCQUFrQixDQUFDO0FBQ3pELFNBQUssbUJBQW1CLENBQUMsTUFBTSxLQUFLLGdCQUFnQixDQUFDO0FBQ3JELFNBQUsscUJBQXFCLENBQUMsTUFBTTtBQUMvQixRQUFFLGVBQWU7QUFBQSxJQUNuQjtBQUVBLFdBQU8saUJBQWlCLFVBQVUsS0FBSyxhQUFhO0FBQ3BELFdBQU8saUJBQWlCLGVBQWUsS0FBSyxrQkFBa0I7QUFDOUQsV0FBTyxpQkFBaUIsZUFBZSxLQUFLLGtCQUFrQjtBQUM5RCxXQUFPLGlCQUFpQixhQUFhLEtBQUssZ0JBQWdCO0FBQzFELFdBQU8saUJBQWlCLG9CQUFvQixLQUFLLGtCQUFrQjtBQUVuRSxTQUFLLGFBQWE7QUFBQSxFQUNwQjtBQUFBLEVBRVEsNEJBQWtDO0FBRXhDLFVBQU0sU0FBUyxJQUFVLHFCQUFlLElBQUksSUFBSSxFQUFFO0FBQ2xELFVBQU0sU0FBUyxJQUFVLHFCQUFlO0FBQUEsTUFDdEMsTUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLFFBQ1IsU0FBUyxFQUFFLE9BQU8sSUFBVSxZQUFNLFNBQVMsRUFBRTtBQUFBLFFBQzdDLFVBQVUsRUFBRSxPQUFPLElBQVUsWUFBTSxTQUFTLEVBQUU7QUFBQSxRQUM5QyxTQUFTLEVBQUUsT0FBTyxJQUFVLFlBQU0sU0FBUyxFQUFFO0FBQUEsTUFDL0M7QUFBQSxNQUNBLGNBQWM7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLE1BUWQsZ0JBQWdCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBZWxCLENBQUM7QUFDRCxVQUFNLE1BQU0sSUFBVSxXQUFLLFFBQVEsTUFBTTtBQUN6QyxRQUFJLGdCQUFnQjtBQUNwQixTQUFLLE1BQU0sSUFBSSxHQUFHO0FBR2xCLFVBQU0sT0FBTyxJQUFVLHNCQUFnQixXQUFXLFdBQVcsSUFBSTtBQUNqRSxTQUFLLE1BQU0sSUFBSSxJQUFJO0FBRW5CLFVBQU0sTUFBTSxJQUFVLHVCQUFpQixXQUFXLEdBQUc7QUFDckQsUUFBSSxTQUFTLElBQUksSUFBSSxJQUFJLENBQUM7QUFDMUIsUUFBSSxhQUFhO0FBQ2pCLFFBQUksT0FBTyxRQUFRLElBQUksTUFBTSxJQUFJO0FBQ2pDLFFBQUksT0FBTyxPQUFPLE9BQU87QUFDekIsUUFBSSxPQUFPLE9BQU8sTUFBTTtBQUN4QixRQUFJLE9BQU8sT0FBTyxPQUFPO0FBQ3pCLFFBQUksT0FBTyxPQUFPLFFBQVE7QUFDMUIsUUFBSSxPQUFPLE9BQU8sTUFBTTtBQUN4QixRQUFJLE9BQU8sT0FBTyxTQUFTO0FBQzNCLFFBQUksT0FBTyxPQUFPO0FBQ2xCLFNBQUssTUFBTSxJQUFJLEdBQUc7QUFFbEIsVUFBTSxNQUFNLElBQVUsdUJBQWlCLFdBQVcsSUFBSTtBQUN0RCxRQUFJLFNBQVMsSUFBSSxLQUFLLEdBQUcsR0FBRztBQUM1QixTQUFLLE1BQU0sSUFBSSxHQUFHO0FBQUEsRUFDcEI7QUFBQSxFQUVRLHlCQUF5QixRQUF1QztBQUN0RSxXQUFPLElBQVUscUJBQWU7QUFBQSxNQUM5QixhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixNQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixxQkFBcUI7QUFBQSxNQUNyQixVQUFVO0FBQUEsUUFDUixPQUFPLEVBQUUsT0FBTyxFQUFFO0FBQUEsUUFDbEIsU0FBUyxFQUFFLE9BQU8sSUFBVSxZQUFNLFNBQVMsWUFBWSxTQUFTLEVBQUU7QUFBQSxRQUNsRSxTQUFTLEVBQUUsT0FBTyxJQUFVLFlBQU0sU0FBUyxZQUFZLFNBQVMsRUFBRTtBQUFBLFFBQ2xFLFVBQVUsRUFBRSxPQUFPLFNBQVMsT0FBTyxLQUFLO0FBQUEsUUFDeEMsU0FBUyxFQUFFLE9BQU8sU0FBUyxJQUFNLEVBQUk7QUFBQSxNQUN2QztBQUFBLE1BQ0EsY0FBYztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLE1BT2QsZ0JBQWdCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBa0JsQixDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRVEsdUJBQWtGO0FBQ3hGLFVBQU0sT0FBTyxJQUFVLHFCQUFlO0FBQUEsTUFDcEMsYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osTUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLFFBQ1IsT0FBTyxFQUFFLE9BQU8sRUFBRTtBQUFBLFFBQ2xCLFVBQVUsRUFBRSxPQUFPLEtBQUs7QUFBQSxRQUN4QixVQUFVLEVBQUUsT0FBTyxJQUFVLFlBQU0sU0FBUyxFQUFFO0FBQUEsUUFDOUMsT0FBTyxFQUFFLE9BQU8sSUFBVSxZQUFNLFNBQVMsRUFBRTtBQUFBLE1BQzdDO0FBQUEsTUFDQSxjQUFjO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsTUFVZCxnQkFBZ0I7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQWdCbEIsQ0FBQztBQUVELFVBQU0sTUFBTSxJQUFVLHFCQUFlO0FBQUEsTUFDbkMsYUFBYTtBQUFBLE1BQ2IsWUFBWTtBQUFBLE1BQ1osTUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLFFBQ1IsT0FBTyxFQUFFLE9BQU8sRUFBRTtBQUFBLFFBQ2xCLFVBQVUsRUFBRSxPQUFPLEtBQUs7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsY0FBYztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLE1BVWQsZ0JBQWdCO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBWWxCLENBQUM7QUFFRCxXQUFPLEVBQUUsTUFBTSxJQUFJO0FBQUEsRUFDckI7QUFBQSxFQUVBLE1BQU0sYUFBNEI7QUFDaEMsVUFBTSxZQUFZLElBQVUsb0JBQWM7QUFDMUMsVUFBTSxhQUFhLElBQUksV0FBVztBQUVsQyxVQUFNLFVBQVUsQ0FBQyxRQUNmLElBQUksUUFBUSxDQUFDLFlBQVk7QUFDdkIsZ0JBQVU7QUFBQSxRQUNSO0FBQUEsUUFDQSxDQUFDLE1BQU07QUFDTCxZQUFFLGFBQW1CO0FBQ3JCLFlBQUUsUUFBYztBQUNoQixZQUFFLFFBQWM7QUFDaEIsa0JBQVEsQ0FBQztBQUFBLFFBQ1g7QUFBQSxRQUNBO0FBQUEsUUFDQSxNQUFNLFFBQVEsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsSUFDRixDQUFDO0FBRUgsVUFBTSxVQUFVLENBQUMsUUFDZixJQUFJLFFBQVEsQ0FBQyxZQUFZO0FBQ3ZCLGlCQUFXO0FBQUEsUUFDVDtBQUFBLFFBQ0EsQ0FBQyxTQUFTLFFBQVEsS0FBSyxLQUFLO0FBQUEsUUFDNUI7QUFBQSxRQUNBLE1BQU0sUUFBUSxJQUFJO0FBQUEsTUFDcEI7QUFBQSxJQUNGLENBQUM7QUFFSCxVQUFNLENBQUMsVUFBVSxXQUFXLFdBQVcsVUFBVSxJQUFJLE1BQU0sUUFBUSxJQUFJO0FBQUEsTUFDckUsUUFBUSxtQ0FBbUM7QUFBQSxNQUMzQyxRQUFRLGtDQUFrQztBQUFBLE1BQzFDLFFBQVEsNkJBQTZCO0FBQUEsTUFDckMsUUFBUSwrQkFBK0I7QUFBQSxJQUN6QyxDQUFDO0FBRUQsU0FBSyxXQUFXO0FBQ2hCLFNBQUssWUFBWTtBQUVqQixRQUFJLFdBQVc7QUFDYixnQkFBVSxTQUFTLFFBQVEsQ0FBQyxVQUFVO0FBQ3BDLGNBQU0sU0FBUyxDQUFDLFFBQVE7QUFDdEIsY0FBSSxlQUFxQixZQUFNO0FBQzdCLGdCQUFJLGFBQWE7QUFDakIsZ0JBQUksZ0JBQWdCO0FBQUEsVUFDdEI7QUFBQSxRQUNGLENBQUM7QUFDRCxhQUFLLGNBQWMsS0FBSyxNQUFNLE1BQU0sSUFBSSxDQUFDO0FBQUEsTUFDM0MsQ0FBQztBQUFBLElBQ0g7QUFFQSxRQUFJLFlBQVk7QUFDZCxpQkFBVyxTQUFTLFFBQVEsQ0FBQyxVQUFVO0FBQ3JDLGNBQU0sU0FBUyxDQUFDLFFBQVE7QUFDdEIsY0FBSSxlQUFxQixZQUFNO0FBQzdCLGdCQUFJLGFBQWE7QUFDakIsZ0JBQUksZ0JBQWdCO0FBQUEsVUFDdEI7QUFBQSxRQUNGLENBQUM7QUFDRCxhQUFLLGVBQWUsS0FBSyxNQUFNLE1BQU0sSUFBSSxDQUFDO0FBQUEsTUFDNUMsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQUEsRUFFUSxZQUFZLElBQVksSUFBc0M7QUFDcEUsV0FBTztBQUFBLE1BQ0wsR0FBRyxLQUFLLEtBQUssV0FBVztBQUFBLE1BQ3hCLEdBQUcsS0FBSyxLQUFLLFdBQVc7QUFBQSxJQUMxQjtBQUFBLEVBQ0Y7QUFBQSxFQUVRLFlBQVksSUFBWSxJQUF3QztBQUN0RSxXQUFPO0FBQUEsTUFDTCxJQUFJLEtBQUssTUFBTSxLQUFLLEtBQUssV0FBVyxDQUFDO0FBQUEsTUFDckMsSUFBSSxLQUFLLE1BQU0sS0FBSyxLQUFLLFdBQVcsQ0FBQztBQUFBLElBQ3ZDO0FBQUEsRUFDRjtBQUFBLEVBRUEsVUFBVSxPQUEyQjtBQUNuQyxTQUFLLGVBQWU7QUFDcEIsU0FBSyxhQUFhLEVBQUUsR0FBRyxNQUFNLFlBQVksR0FBRyxHQUFHLE1BQU0sWUFBWSxFQUFFO0FBQ25FLFNBQUssZUFBZSxDQUFDO0FBQ3JCLFNBQUssV0FBVyxLQUFLLFVBQVU7QUFDL0IsU0FBSyxrQkFBa0I7QUFDdkIsU0FBSyxrQkFBa0I7QUFDdkIsU0FBSyxnQkFBZ0IsTUFBTSxDQUFDO0FBRzVCLFVBQU0sTUFBTTtBQUNaLFVBQU0sUUFBUSxNQUFNLFlBQVksTUFBTTtBQUN0QyxVQUFNLFFBQVEsTUFBTSxZQUFZLE1BQU07QUFDdEMsVUFBTSxXQUFXLElBQVUsa0JBQVksT0FBTyxLQUFLLEtBQUs7QUFFeEQsUUFBSTtBQUNKLFFBQUksS0FBSyxVQUFVO0FBQ2pCLFlBQU0sTUFBTSxLQUFLLFNBQVMsTUFBTTtBQUNoQyxVQUFJLGNBQWM7QUFDbEIsVUFBSSxPQUFPLElBQUksUUFBUSxLQUFLLFFBQVEsR0FBRztBQUN2QyxpQkFBVyxJQUFVLDJCQUFxQjtBQUFBLFFBQ3hDLEtBQUs7QUFBQSxRQUNMLE9BQU87QUFBQSxRQUNQLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxNQUNiLENBQUM7QUFBQSxJQUNILE9BQU87QUFDTCxpQkFBVyxJQUFVLDJCQUFxQjtBQUFBLFFBQ3hDLE9BQU87QUFBQSxRQUNQLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxNQUNiLENBQUM7QUFBQSxJQUNIO0FBQ0EsVUFBTSxZQUFZLElBQVUsV0FBSyxVQUFVLFFBQVE7QUFDbkQsY0FBVSxTQUFTLElBQUksR0FBRyxNQUFNLENBQUM7QUFDakMsY0FBVSxnQkFBZ0I7QUFDMUIsU0FBSyxXQUFXLElBQUksU0FBUztBQUc3QixVQUFNLFNBQVMsSUFBVSxrQkFBWSxRQUFRLE1BQU0sTUFBTSxRQUFRLElBQUk7QUFDckUsVUFBTSxTQUFTLElBQVUsMkJBQXFCO0FBQUEsTUFDNUMsT0FBTztBQUFBLE1BQ1AsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLElBQ2IsQ0FBQztBQUNELFVBQU0sVUFBVSxJQUFVLFdBQUssUUFBUSxNQUFNO0FBQzdDLFlBQVEsU0FBUyxJQUFJLEdBQUcsT0FBTyxDQUFDO0FBQ2hDLFNBQUssV0FBVyxJQUFJLE9BQU87QUFHM0IsVUFBTSxRQUFRLElBQVUsb0JBQWMsTUFBTSxXQUFXLE1BQU0sU0FBUztBQUN0RSxVQUFNLFFBQVEsQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUMxQixVQUFNLFFBQVEsSUFBVSwyQkFBcUI7QUFBQSxNQUMzQyxPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsSUFDYixDQUFDO0FBQ0QsVUFBTSxTQUFTLElBQVUsV0FBSyxPQUFPLEtBQUs7QUFDMUMsV0FBTyxTQUFTLElBQUksR0FBRyxNQUFPLENBQUM7QUFDL0IsV0FBTyxnQkFBZ0I7QUFDdkIsU0FBSyxXQUFXLElBQUksTUFBTTtBQUcxQixVQUFNLFlBQXNCLENBQUM7QUFDN0IsYUFBUyxJQUFJLEdBQUcsS0FBSyxNQUFNLFdBQVcsS0FBSztBQUN6QyxZQUFNLEtBQUssSUFBSSxLQUFLLFdBQVc7QUFDL0IsZ0JBQVUsS0FBSyxJQUFJLE9BQU8sQ0FBQyxLQUFLLFdBQVcsR0FBRyxJQUFJLE9BQU8sS0FBSyxXQUFXLENBQUM7QUFBQSxJQUM1RTtBQUNBLGFBQVMsSUFBSSxHQUFHLEtBQUssTUFBTSxXQUFXLEtBQUs7QUFDekMsWUFBTSxLQUFLLElBQUksS0FBSyxXQUFXO0FBQy9CLGdCQUFVLEtBQUssQ0FBQyxLQUFLLFdBQVcsR0FBRyxPQUFPLElBQUksS0FBSyxXQUFXLEdBQUcsT0FBTyxFQUFFO0FBQUEsSUFDNUU7QUFDQSxVQUFNLFVBQVUsSUFBVSxxQkFBZTtBQUN6QyxZQUFRLGFBQWEsWUFBWSxJQUFVLDZCQUF1QixXQUFXLENBQUMsQ0FBQztBQUMvRSxVQUFNLFlBQVksSUFBVTtBQUFBLE1BQzFCO0FBQUEsTUFDQSxJQUFVLHdCQUFrQixFQUFFLE9BQU8sV0FBVyxhQUFhLE1BQU0sU0FBUyxLQUFLLENBQUM7QUFBQSxJQUNwRjtBQUNBLFNBQUssV0FBVyxJQUFJLFNBQVM7QUFHN0IsZUFBVyxPQUFPLE1BQU0scUJBQXFCO0FBQzNDLFlBQU0sT0FBTyxNQUFNLFFBQVEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLElBQUksUUFBUTtBQUM1RCxVQUFJLENBQUMsS0FBTTtBQUNYLFlBQU0sT0FBTyxnQkFBZ0IsS0FBSyxNQUFNLEtBQUssT0FBTyxLQUFLLE9BQU8sSUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLEdBQUc7QUFDdkYsWUFBTSxNQUF1QixDQUFDO0FBQzlCLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLEtBQUs7QUFDcEMsY0FBTSxJQUFJLEtBQUssWUFBWSxLQUFLLENBQUMsRUFBRSxHQUFHLEtBQUssQ0FBQyxFQUFFLENBQUM7QUFDL0MsY0FBTSxJQUFJLEtBQUssWUFBWSxNQUFNLElBQUksS0FBSyxLQUFLLE1BQU0sRUFBRSxHQUFHLE1BQU0sSUFBSSxLQUFLLEtBQUssTUFBTSxFQUFFLENBQUM7QUFDdkYsWUFBSSxLQUFLLElBQVUsY0FBUSxFQUFFLEdBQUcsT0FBTyxFQUFFLENBQUMsR0FBRyxJQUFVLGNBQVEsRUFBRSxHQUFHLE9BQU8sRUFBRSxDQUFDLENBQUM7QUFBQSxNQUNqRjtBQUNBLFlBQU0sV0FBVyxJQUFVLHFCQUFlLEVBQUUsY0FBYyxHQUFHO0FBQzdELFlBQU0sYUFBYSxJQUFVO0FBQUEsUUFDM0I7QUFBQSxRQUNBLElBQVUsd0JBQWtCLEVBQUUsT0FBTyxXQUFXLGFBQWEsTUFBTSxTQUFTLEtBQUssQ0FBQztBQUFBLE1BQ3BGO0FBQ0EsV0FBSyxXQUFXLElBQUksVUFBVTtBQUFBLElBQ2hDO0FBR0EsZUFBVyxVQUFVLE1BQU0sU0FBUztBQUNsQyxZQUFNLFNBQVMsSUFBVSxZQUFNO0FBQy9CLFlBQU0sS0FBSyxPQUFPLEtBQUssT0FBTyxRQUFRLElBQUksS0FBSyxXQUFXO0FBQzFELFlBQU0sS0FBSyxPQUFPLEtBQUssT0FBTyxRQUFRLElBQUksS0FBSyxXQUFXO0FBRTFELFVBQUk7QUFDSixVQUFJLEtBQUssV0FBVztBQUNsQixjQUFNLE9BQU8sS0FBSyxVQUFVLE1BQU07QUFDbEMsYUFBSyxjQUFjO0FBQ25CLGFBQUssT0FBTyxJQUFJLEtBQUssT0FBTyxTQUFTLENBQUc7QUFDeEMsb0JBQVksSUFBVSwyQkFBcUI7QUFBQSxVQUN6QyxLQUFLO0FBQUEsVUFDTCxPQUFPO0FBQUEsVUFDUCxXQUFXO0FBQUEsVUFDWCxXQUFXO0FBQUEsVUFDWCxhQUFhO0FBQUEsVUFDYixTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsTUFDSCxPQUFPO0FBQ0wsb0JBQVksSUFBVSwyQkFBcUI7QUFBQSxVQUN6QyxPQUFPO0FBQUEsVUFDUCxXQUFXO0FBQUEsVUFDWCxXQUFXO0FBQUEsVUFDWCxhQUFhO0FBQUEsVUFDYixTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsTUFDSDtBQUVBLFlBQU0sUUFBUSxJQUFVO0FBQUEsUUFDdEIsSUFBVSxrQkFBWSxPQUFPLFFBQVEsTUFBTSxPQUFPLFFBQVEsT0FBTyxRQUFRLElBQUk7QUFBQSxRQUM3RTtBQUFBLE1BQ0Y7QUFDQSxZQUFNLFNBQVMsSUFBSSxJQUFJLE9BQU8sU0FBUyxHQUFHLEVBQUU7QUFDNUMsWUFBTSxhQUFhO0FBQ25CLFlBQU0sZ0JBQWdCO0FBQ3RCLGFBQU8sSUFBSSxLQUFLO0FBQ2hCLFdBQUssYUFBYSxLQUFLLEtBQUs7QUFHNUIsWUFBTSxXQUFXLElBQVUsMkJBQXFCO0FBQUEsUUFDOUMsT0FBTztBQUFBLFFBQ1AsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsYUFBYTtBQUFBLFFBQ2IsU0FBUztBQUFBLE1BQ1gsQ0FBQztBQUNELFlBQU0sYUFBYSxJQUFVO0FBQUEsUUFDM0IsSUFBVSxrQkFBWSxPQUFPLFFBQVEsTUFBTSxNQUFNLE9BQU8sUUFBUSxJQUFJO0FBQUEsUUFDcEU7QUFBQSxNQUNGO0FBQ0EsaUJBQVcsU0FBUyxJQUFJLElBQUksTUFBTSxFQUFFO0FBQ3BDLGlCQUFXLGFBQWE7QUFDeEIsaUJBQVcsZ0JBQWdCO0FBQzNCLGFBQU8sSUFBSSxVQUFVO0FBQ3JCLFdBQUssYUFBYSxLQUFLLFVBQVU7QUFFakMsWUFBTSxNQUFNLElBQVU7QUFBQSxRQUNwQixJQUFVLGtCQUFZLE9BQU8sUUFBUSxLQUFLLE1BQU0sT0FBTyxRQUFRLEdBQUc7QUFBQSxRQUNsRTtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsSUFBSSxJQUFJLE9BQU8sU0FBUyxNQUFNLEVBQUU7QUFDN0MsVUFBSSxhQUFhO0FBQ2pCLGFBQU8sSUFBSSxHQUFHO0FBQ2QsV0FBSyxhQUFhLEtBQUssR0FBRztBQUcxQixZQUFNLFdBQVcsSUFBVSwyQkFBcUI7QUFBQSxRQUM5QyxPQUFPO0FBQUEsUUFDUCxXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxhQUFhO0FBQUEsUUFDYixTQUFTO0FBQUEsTUFDWCxDQUFDO0FBQ0QsWUFBTSxPQUFPLElBQVU7QUFBQSxRQUNyQixJQUFVLGtCQUFZLE9BQU8sUUFBUSxNQUFNLE1BQU0sT0FBTyxRQUFRLElBQUk7QUFBQSxRQUNwRTtBQUFBLE1BQ0Y7QUFDQSxXQUFLLFNBQVMsSUFBSSxJQUFJLE1BQU0sRUFBRTtBQUM5QixhQUFPLElBQUksSUFBSTtBQUNmLFdBQUssYUFBYSxLQUFLLElBQUk7QUFFM0IsV0FBSyxXQUFXLElBQUksTUFBTTtBQUFBLElBQzVCO0FBRUEsU0FBSyxZQUFZO0FBQUEsRUFDbkI7QUFBQSxFQUVBLGNBQW9CO0FBQ2xCLFVBQU0sT0FBTyxLQUFLLGVBQWUsS0FBSyxJQUFJLEtBQUssYUFBYSxXQUFXLEtBQUssYUFBYSxTQUFTLElBQUk7QUFDdEcsVUFBTSxPQUFPLE9BQU87QUFFcEIsU0FBSyxPQUFPLFNBQVMsSUFBSSxDQUFDLE9BQU8sTUFBTSxPQUFPLE1BQU0sT0FBTyxJQUFJO0FBQy9ELFNBQUssU0FBUyxPQUFPLElBQUksS0FBSyxHQUFLLEdBQUc7QUFDdEMsU0FBSyxTQUFTLE9BQU87QUFBQSxFQUN2QjtBQUFBLEVBRUEsZUFBZSxlQUE2QjtBQUMxQyxVQUFNLFNBQVMsS0FBSyxPQUFPLFNBQVMsTUFBTSxFQUFFLElBQUksS0FBSyxTQUFTLE1BQU07QUFDcEUsV0FBTyxlQUFlLElBQVUsY0FBUSxHQUFHLEdBQUcsQ0FBQyxHQUFHLGFBQWE7QUFDL0QsU0FBSyxPQUFPLFNBQVMsS0FBSyxLQUFLLFNBQVMsTUFBTSxFQUFFLElBQUksTUFBTTtBQUMxRCxTQUFLLFNBQVMsT0FBTztBQUFBLEVBQ3ZCO0FBQUEsRUFFQSxZQUFZLFNBQXdCO0FBQ2xDLFNBQUssV0FBVztBQUNoQixlQUFXLE9BQU8sS0FBSyxhQUFhLE9BQU8sR0FBRztBQUM1QyxZQUFNLFFBQVEsSUFBSSxPQUFPLEtBQUssb0JBQW9CLElBQUksT0FBTyxLQUFLO0FBQ2xFLFVBQUksVUFBVSxXQUFXLFVBQ3JCLEtBQUssZUFDTCxRQUNFLEtBQUssbUJBQ0wsS0FBSztBQUNYLFVBQUksV0FBVyxXQUFXLFVBQVUsS0FBSyxlQUFlLEtBQUs7QUFDN0QsVUFBSSxTQUFTLFVBQVU7QUFBQSxJQUN6QjtBQUNBLGVBQVcsTUFBTSxLQUFLLGNBQWM7QUFDbEMsWUFBTSxNQUFNLEdBQUc7QUFDZixVQUFJLFVBQVUsVUFBVSxNQUFNO0FBQzlCLFVBQUksYUFBYSxDQUFDO0FBQUEsSUFDcEI7QUFDQSxTQUFLLG1CQUFtQjtBQUFBLEVBQzFCO0FBQUEsRUFFQSxrQkFBa0IsVUFBK0I7QUFDL0MsU0FBSyxtQkFBbUI7QUFDeEIsU0FBSyxzQkFBc0I7QUFBQSxFQUM3QjtBQUFBLEVBRVEsd0JBQThCO0FBQ3BDLGVBQVcsT0FBTyxLQUFLLGFBQWEsT0FBTyxHQUFHO0FBQzVDLFVBQUksS0FBSyxVQUFVO0FBQ2pCLFlBQUksVUFBVSxXQUFXLEtBQUs7QUFBQSxNQUNoQyxPQUFPO0FBQ0wsY0FBTSxRQUFRLElBQUksT0FBTyxLQUFLLG9CQUFvQixJQUFJLE9BQU8sS0FBSztBQUNsRSxZQUFJLFVBQVUsV0FBVyxRQUFRLEtBQUssbUJBQW1CLEtBQUs7QUFBQSxNQUNoRTtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFQSxnQkFBZ0IsTUFBOEIsS0FBd0I7QUFDcEUsU0FBSyxlQUFlO0FBQ3BCLFNBQUssWUFBWTtBQUNqQixTQUFLLFdBQVcsS0FBSyxVQUFVO0FBQy9CLFNBQUssWUFBWTtBQUNqQixTQUFLLGFBQWE7QUFDbEIsU0FBSyxXQUFXO0FBRWhCLFFBQUksQ0FBQyxLQUFNO0FBQ1gsVUFBTSxZQUFZLGdCQUFnQixLQUFLLE1BQU0sS0FBSyxPQUFPLEtBQUssT0FBTyxHQUFHLEdBQUcsR0FBRztBQUM5RSxVQUFNLE1BQU0sS0FBSyxtQkFBbUIsV0FBVyxLQUFLLFFBQVEsS0FBSztBQUNqRSxTQUFLLFlBQVksSUFBVSxXQUFLLEtBQUssS0FBSyxhQUFhO0FBQ3ZELFNBQUssYUFBYSxJQUFVLG1CQUFhLElBQVUsb0JBQWMsS0FBSyxFQUFFLEdBQUcsS0FBSyxpQkFBaUI7QUFDakcsU0FBSyxXQUFXLElBQUksS0FBSyxTQUFTO0FBQ2xDLFNBQUssV0FBVyxJQUFJLEtBQUssVUFBVTtBQUNuQyxTQUFLLFdBQVcsVUFBVTtBQUFBLEVBQzVCO0FBQUEsRUFFQSxpQkFBaUIsUUFBdUIsU0FBaUM7QUFDdkUsU0FBSyxlQUFlO0FBQ3BCLFNBQUssZUFBZSxRQUFRO0FBRTVCLFNBQUssa0JBQWtCO0FBRXZCLGVBQVcsS0FBSyxRQUFRO0FBQ3RCLFlBQU0sT0FBTyxnQkFBZ0IsRUFBRSxLQUFLLE1BQU0sRUFBRSxLQUFLLE9BQU8sRUFBRSxLQUFLLE9BQU8sRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLEdBQUc7QUFDdkYsWUFBTSxZQUFZLEtBQUssSUFBSSxDQUFDLE9BQU8sS0FBSyxZQUFZLEdBQUcsR0FBRyxHQUFHLENBQUMsQ0FBQztBQUMvRCxZQUFNLE1BQU0sS0FBSyxtQkFBbUIsV0FBVyxFQUFFLEtBQUssUUFBUSxLQUFLO0FBRW5FLFlBQU0sUUFBUSxJQUFVLFlBQU07QUFDOUIsWUFBTSxTQUFTLFdBQVcsRUFBRSxLQUFLO0FBR2pDLFlBQU0sVUFBVSxLQUFLLHlCQUF5QixXQUFXLElBQUk7QUFDN0QsWUFBTSxXQUFXLElBQVU7QUFBQSxRQUN6QjtBQUFBLFFBQ0EsSUFBVSwyQkFBcUI7QUFBQSxVQUM3QixPQUFPO0FBQUEsVUFDUCxXQUFXO0FBQUEsVUFDWCxXQUFXO0FBQUEsUUFDYixDQUFDO0FBQUEsTUFDSDtBQUNBLGVBQVMsZ0JBQWdCO0FBQ3pCLFlBQU0sSUFBSSxRQUFRO0FBR2xCLFlBQU0sUUFBUSxFQUFFLEtBQUssT0FBTyxLQUFLO0FBQ2pDLFlBQU0sWUFBWSxJQUFVO0FBQUEsUUFDMUI7QUFBQSxRQUNBLEtBQUssV0FBVyxLQUFLLGVBQWUsUUFBUSxLQUFLLG1CQUFtQixLQUFLO0FBQUEsTUFDM0U7QUFDQSxnQkFBVSxTQUFTLFdBQVcsRUFBRSxLQUFLO0FBQ3JDLGdCQUFVLGNBQWM7QUFDeEIsWUFBTSxJQUFJLFNBQVM7QUFHbkIsWUFBTSxXQUFXLElBQVUsb0JBQWMsS0FBSyxFQUFFO0FBQ2hELFlBQU0sYUFBYSxJQUFVO0FBQUEsUUFDM0I7QUFBQSxRQUNBLEtBQUssV0FBVyxLQUFLLGVBQWUsS0FBSztBQUFBLE1BQzNDO0FBQ0EsaUJBQVcsY0FBYztBQUN6QixZQUFNLElBQUksVUFBVTtBQUdwQixZQUFNLFVBQVUsSUFBVSx3QkFBa0IsR0FBRztBQUMvQyxZQUFNLFdBQVcsSUFBVTtBQUFBLFFBQ3pCO0FBQUEsUUFDQSxJQUFVLHdCQUFrQixFQUFFLE9BQU8sV0FBVyxhQUFhLE1BQU0sU0FBUyxLQUFLLENBQUM7QUFBQSxNQUNwRjtBQUNBLGVBQVMsVUFBVSxLQUFLO0FBQ3hCLFlBQU0sSUFBSSxRQUFRO0FBR2xCLFlBQU0sWUFBWSxLQUFLLGFBQWEsV0FBVyxLQUFLO0FBQ3BELFlBQU0sWUFBWSxLQUFLLHFCQUFxQjtBQUM1QyxZQUFNLGVBQWUsS0FBSyxtQkFBbUIsV0FBVyxFQUFFLEtBQUssU0FBUyxLQUFLLElBQUk7QUFDakYsWUFBTSxZQUFZLElBQVUsV0FBSyxjQUFjLFVBQVUsSUFBSTtBQUM3RCxnQkFBVSxNQUFNLElBQUksS0FBSyxJQUFJLE1BQU8sS0FBSyxnQkFBZ0I7QUFDekQsZ0JBQVUsVUFBVSxLQUFLLG1CQUFtQjtBQUM1QyxnQkFBVSxjQUFjO0FBQ3hCLFlBQU0sSUFBSSxTQUFTO0FBRW5CLFlBQU0sY0FBYyxLQUFLLHlCQUF5QixXQUFXLENBQUM7QUFDOUQsWUFBTSxlQUFlLElBQVUsV0FBSyxhQUFhLFVBQVUsR0FBRztBQUM5RCxtQkFBYSxTQUFTLElBQUksRUFBRSxLQUFLLFNBQVMsTUFBTSxLQUFLO0FBQ3JELG1CQUFhLFVBQVUsS0FBSyxtQkFBbUI7QUFDL0MsbUJBQWEsY0FBYztBQUMzQixZQUFNLElBQUksWUFBWTtBQUV0QixXQUFLLFlBQVksSUFBSSxLQUFLO0FBQzFCLFdBQUssYUFBYSxJQUFJLEVBQUUsS0FBSyxJQUFJO0FBQUEsUUFDL0IsSUFBSSxFQUFFLEtBQUs7QUFBQSxRQUNYO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLFVBQVUsVUFBVTtBQUFBLFFBQ3BCLGFBQWEsVUFBVTtBQUFBLFFBQ3ZCLFFBQVEsRUFBRSxLQUFLO0FBQUEsUUFDZjtBQUFBLFFBQ0EsVUFBVSxtQkFBbUIsSUFBSTtBQUFBLE1BQ25DLENBQUM7QUFBQSxJQUNIO0FBRUEsU0FBSyxtQkFBbUI7QUFBQSxFQUMxQjtBQUFBLEVBRVEscUJBQTJCO0FBQ2pDLFNBQUssV0FBVyxLQUFLLFNBQVM7QUFDOUIsVUFBTSxNQUFNLEtBQUssV0FBVyxLQUFLLGNBQWMsS0FBSztBQUVwRCxlQUFXLFFBQVEsS0FBSyxjQUFjO0FBQ3BDLFlBQU0sSUFBSSxLQUFLLFlBQVksS0FBSyxHQUFHLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFDL0MsWUFBTSxJQUFJLEtBQUssWUFBWSxLQUFLLEdBQUcsR0FBRyxLQUFLLEdBQUcsQ0FBQztBQUMvQyxZQUFNLEtBQUssRUFBRSxJQUFJLEVBQUU7QUFDbkIsWUFBTSxLQUFLLEVBQUUsSUFBSSxFQUFFO0FBQ25CLFlBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQzdCLFVBQUksTUFBTSxLQUFNO0FBRWhCLFlBQU0sV0FBVyxJQUFVLG9CQUFjLE1BQU0sTUFBTSxLQUFLLFNBQVMsSUFBSTtBQUN2RSxZQUFNLE9BQU8sSUFBVSxXQUFLLFVBQVUsR0FBRztBQUN6QyxXQUFLLFNBQVMsS0FBSyxFQUFFLElBQUksRUFBRSxLQUFLLEtBQUssS0FBSyxTQUFTLE1BQU0sT0FBTyxFQUFFLElBQUksRUFBRSxLQUFLLEdBQUc7QUFDaEYsV0FBSyxTQUFTLElBQUksQ0FBQyxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQ3BDLFdBQUssY0FBYztBQUNuQixXQUFLLFVBQVUsSUFBSSxJQUFJO0FBRXZCLFVBQUksS0FBSyxVQUFVO0FBQ2pCLGNBQU0sT0FBTyxJQUFVO0FBQUEsVUFDckIsSUFBVSxvQkFBYyxRQUFRO0FBQUEsVUFDaEMsSUFBVSx3QkFBa0IsRUFBRSxPQUFPLFVBQVUsQ0FBQztBQUFBLFFBQ2xEO0FBQ0EsYUFBSyxTQUFTLEtBQUssS0FBSyxRQUFRO0FBQ2hDLGFBQUssU0FBUyxLQUFLLEtBQUssUUFBUTtBQUNoQyxhQUFLLGNBQWM7QUFDbkIsYUFBSyxVQUFVLElBQUksSUFBSTtBQUFBLE1BQ3pCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQSxFQUtBLG1CQUFtQixVQUFVLE9BQWE7QUFDeEMsU0FBSyxrQkFBa0I7QUFDdkIsU0FBSyxrQkFBa0I7QUFDdkIsU0FBSyxtQkFBbUIsVUFBVSxJQUFNO0FBRXhDLFFBQUksS0FBSyxhQUFhLFdBQVcsRUFBRztBQUVwQyxVQUFNLFFBQVEsS0FBSyxhQUFhO0FBQUEsTUFBSSxDQUFDLE1BQ25DLGdCQUFnQixFQUFFLEtBQUssTUFBTSxFQUFFLEtBQUssT0FBTyxFQUFFLEtBQUssT0FBTyxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsR0FBRztBQUFBLElBQzVFO0FBR0EsU0FBSyxhQUFhLFFBQVEsQ0FBQyxHQUFHLFFBQVE7QUFDcEMsWUFBTSxPQUFPLE1BQU0sR0FBRztBQUN0QixZQUFNLFdBQVcsbUJBQW1CLElBQUk7QUFDeEMsVUFBSSxLQUFLLGVBQWUsU0FBUyxHQUFHO0FBQ2xDLGNBQU0sWUFBWSxFQUFFLEtBQUssU0FBUyxTQUFTLElBQUk7QUFDL0MsaUJBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLGdCQUFNLE1BQU0sS0FBSyxnQkFBZ0IsTUFBTSxLQUFLLEtBQUssZUFBZSxNQUFNO0FBQ3RFLGdCQUFNLFFBQVEsSUFBSSxNQUFNLElBQUk7QUFDNUIsZ0JBQU0sUUFBUSxLQUFLLFlBQVksS0FBSyxPQUFPO0FBQzNDLGdCQUFNLFFBQVMsTUFBTSxLQUFLLE1BQU0sSUFBSSxPQUFPO0FBQzNDLGNBQUksS0FBSyxTQUFTLElBQUk7QUFDdEIsY0FBSSxLQUFLLFNBQVMsSUFBSTtBQUN0QixjQUFJLENBQUMsZUFBZSxJQUFJLElBQUksTUFBTSxJQUFJLEdBQUc7QUFDdkMsaUJBQUssU0FBUztBQUNkLGlCQUFLLFNBQVM7QUFBQSxVQUNoQjtBQUNBLGdCQUFNLEtBQUssS0FBSyxZQUFZLElBQUksRUFBRTtBQUNsQyxnQkFBTSxTQUFTLElBQUksR0FBRyxHQUFHLE1BQU0sR0FBRyxDQUFDO0FBQ25DLGdCQUFNLFNBQVMsS0FBSyxNQUFNLE1BQU0sSUFBSSxRQUFRLEtBQUssS0FBSztBQUN0RCxnQkFBTSxLQUFLLFFBQVMsTUFBTSxLQUFLLElBQUs7QUFDcEMsZ0JBQU0sTUFBTSxVQUFVLEVBQUU7QUFDeEIsZUFBSyxVQUFVLElBQUksS0FBSztBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUFBLElBQ0YsQ0FBQztBQUdELFVBQU0sWUFBWSxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLGFBQWEsU0FBUyxDQUFDLENBQUM7QUFDeEUsYUFBUyxJQUFJLEdBQUcsSUFBSSxXQUFXLEtBQUs7QUFDbEMsWUFBTSxPQUFPLElBQUksS0FBSyxhQUFhO0FBQ25DLFlBQU0sSUFBSSxLQUFLLGFBQWEsSUFBSTtBQUNoQyxZQUFNLFdBQVcsbUJBQW1CLE1BQU0sSUFBSSxDQUFDO0FBQy9DLFlBQU0sS0FBSyxLQUFLLFlBQVksU0FBUyxHQUFHLFNBQVMsQ0FBQztBQUVsRCxZQUFNLFFBQVEsSUFBVSxZQUFNO0FBQzlCLFVBQUk7QUFDSixVQUFJLEtBQUssY0FBYyxTQUFTLEdBQUc7QUFDakMsZUFBTyxLQUFLLGNBQWMsSUFBSSxLQUFLLGNBQWMsTUFBTSxFQUFFLE1BQU0sSUFBSTtBQUFBLE1BQ3JFLE9BQU87QUFDTCxlQUFPLElBQVU7QUFBQSxVQUNmLElBQVUscUJBQWUsTUFBTSxJQUFJLENBQUM7QUFBQSxVQUNwQyxJQUFVLDJCQUFxQixFQUFFLE9BQU8sV0FBVyxXQUFXLElBQUksQ0FBQztBQUFBLFFBQ3JFO0FBQUEsTUFDRjtBQUNBLFlBQU0sUUFBUSxPQUFRLElBQUksSUFBSztBQUMvQixXQUFLLE1BQU0sVUFBVSxLQUFLO0FBQzFCLFlBQU0sSUFBSSxJQUFJO0FBRWQsWUFBTSxTQUFTLE9BQVMsSUFBSSxPQUFRLEtBQUssSUFBSSxLQUFLLEVBQUUsS0FBSyxTQUFTLElBQUk7QUFDdEUsWUFBTSxNQUFNLElBQVU7QUFBQSxRQUNwQixHQUFHLEtBQU0sSUFBSSxJQUFLLEtBQUs7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsR0FBRyxLQUFLLEtBQUssTUFBTSxJQUFJLENBQUMsSUFBSSxLQUFLO0FBQUEsTUFDbkM7QUFDQSxZQUFNLFNBQVMsS0FBSyxHQUFHO0FBQ3ZCLFdBQUssVUFBVSxJQUFJLEtBQUs7QUFFeEIsV0FBSyxPQUFPLEtBQUs7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFFBQ0EsWUFBWTtBQUFBLFFBQ1o7QUFBQSxRQUNBLEtBQUssSUFBVSxjQUFRLEtBQUssR0FBRyxHQUFHO0FBQUEsUUFDbEMsUUFBUSxLQUFLLGVBQWUsTUFBTSxLQUFLO0FBQUEsUUFDdkMsT0FBTyxPQUFRLElBQUksSUFBSztBQUFBLFFBQ3hCLE9BQU8sSUFBSTtBQUFBLFFBQ1gsV0FBVztBQUFBLE1BQ2IsQ0FBQztBQUFBLElBQ0g7QUFHQSxVQUFNLGNBQWM7QUFDcEIsVUFBTSxZQUFZLElBQUksYUFBYSxjQUFjLENBQUM7QUFDbEQsU0FBSyxhQUFhLElBQUksYUFBYSxjQUFjLENBQUM7QUFDbEQsYUFBUyxJQUFJLEdBQUcsSUFBSSxhQUFhLEtBQUs7QUFDcEMsWUFBTSxPQUFPLElBQUksS0FBSyxhQUFhO0FBQ25DLFlBQU0sT0FBTyxNQUFNLElBQUk7QUFDdkIsWUFBTSxJQUFJLG1CQUFtQixJQUFJO0FBQ2pDLFlBQU0sS0FBSyxFQUFFLEtBQUssS0FBSyxPQUFPLElBQUksT0FBTztBQUN6QyxZQUFNLEtBQUssRUFBRSxLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU87QUFDekMsWUFBTSxPQUFPLGVBQWUsSUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFJLEtBQUssRUFBRTtBQUN6RCxZQUFNLE9BQU8sZUFBZSxJQUFJLElBQUksTUFBTSxJQUFJLElBQUksS0FBSyxFQUFFO0FBQ3pELFlBQU0sS0FBSyxLQUFLLFlBQVksTUFBTSxJQUFJO0FBQ3RDLFlBQU0sT0FBTyxLQUFLLGFBQWEsSUFBSSxFQUFFLEtBQUssU0FBUztBQUNuRCxnQkFBVSxJQUFJLENBQUMsSUFBSSxHQUFHO0FBQ3RCLGdCQUFVLElBQUksSUFBSSxDQUFDLElBQUksS0FBSyxPQUFPLElBQUk7QUFDdkMsZ0JBQVUsSUFBSSxJQUFJLENBQUMsSUFBSSxHQUFHO0FBQzFCLFdBQUssV0FBVyxJQUFJLENBQUMsSUFBSSxHQUFHO0FBQzVCLFdBQUssV0FBVyxJQUFJLElBQUksQ0FBQyxJQUFJLEdBQUc7QUFDaEMsV0FBSyxXQUFXLElBQUksSUFBSSxDQUFDLElBQUk7QUFDN0IsV0FBSyxXQUFXLElBQUksSUFBSSxDQUFDLElBQUksT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLElBQ3REO0FBQ0EsVUFBTSxPQUFPLElBQVUscUJBQWU7QUFDdEMsU0FBSyxhQUFhLFlBQVksSUFBVSxzQkFBZ0IsV0FBVyxDQUFDLENBQUM7QUFDckUsVUFBTSxPQUFPLElBQVUscUJBQWU7QUFBQSxNQUNwQyxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsSUFDZCxDQUFDO0FBQ0QsU0FBSyxlQUFlLElBQVUsYUFBTyxNQUFNLElBQUk7QUFDL0MsU0FBSyxhQUFhLGNBQWM7QUFDaEMsU0FBSyxVQUFVLElBQUksS0FBSyxZQUFZO0FBQUEsRUFDdEM7QUFBQSxFQUVRLGVBQWUsVUFBa0IsT0FBZ0M7QUFDdkUsVUFBTSxJQUFJLEtBQUssYUFBYSxRQUFRO0FBQ3BDLFVBQU0sT0FBTyxNQUFNLFFBQVE7QUFDM0IsVUFBTSxJQUFJLG1CQUFtQixJQUFJO0FBQ2pDLFFBQUksT0FBTztBQUNYLFFBQUksT0FBTztBQUNYLFFBQUksT0FBTztBQUNYLFFBQUksT0FBTztBQUNYLGVBQVcsS0FBSyxNQUFNO0FBQ3BCLFVBQUksRUFBRSxJQUFJLEtBQU0sUUFBTyxFQUFFO0FBQ3pCLFVBQUksRUFBRSxJQUFJLEtBQU0sUUFBTyxFQUFFO0FBQ3pCLFVBQUksRUFBRSxJQUFJLEtBQU0sUUFBTyxFQUFFO0FBQ3pCLFVBQUksRUFBRSxJQUFJLEtBQU0sUUFBTyxFQUFFO0FBQUEsSUFDM0I7QUFDQSxhQUFTLFFBQVEsR0FBRyxRQUFRLElBQUksU0FBUztBQUN2QyxZQUFNLEtBQUssT0FBTyxLQUFLLE9BQU8sS0FBSyxPQUFPO0FBQzFDLFlBQU0sS0FBSyxPQUFPLEtBQUssT0FBTyxLQUFLLE9BQU87QUFDMUMsVUFBSSxlQUFlLElBQUksSUFBSSxNQUFNLElBQUksR0FBRztBQUN0QyxjQUFNQyxNQUFLLEtBQUssWUFBWSxJQUFJLEVBQUU7QUFDbEMsY0FBTSxJQUFJLE9BQU8sS0FBSyxPQUFPLElBQUksS0FBSyxJQUFJLEtBQUssRUFBRSxLQUFLLFNBQVMsT0FBTyxJQUFJO0FBQzFFLGVBQU8sSUFBVSxjQUFRQSxJQUFHLEdBQUcsR0FBR0EsSUFBRyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQ0EsVUFBTSxLQUFLLEtBQUssWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ3BDLFdBQU8sSUFBVSxjQUFRLEdBQUcsR0FBRyxFQUFFLEtBQUssU0FBUyxLQUFLLEdBQUcsQ0FBQztBQUFBLEVBQzFEO0FBQUEsRUFFQSxvQkFBMEI7QUFDeEIsU0FBSyxrQkFBa0I7QUFDdkIsU0FBSyxtQkFBbUI7QUFDeEIsU0FBSyxTQUFTLENBQUM7QUFDZixTQUFLLGVBQWU7QUFDcEIsU0FBSyxXQUFXLEtBQUssU0FBUztBQUM5QixlQUFXLE9BQU8sS0FBSyxhQUFhLE9BQU8sR0FBRztBQUM1QyxVQUFJLFVBQVUsVUFBVTtBQUN4QixVQUFJLGFBQWEsVUFBVTtBQUFBLElBQzdCO0FBQUEsRUFDRjtBQUFBLEVBRUEsT0FBTyxJQUFrQjtBQUN2QixTQUFLLFdBQVc7QUFDaEIsU0FBSyxTQUFTLE9BQU87QUFFckIsU0FBSyxjQUFjLFNBQVMsTUFBTSxRQUFRLEtBQUs7QUFDL0MsU0FBSyxZQUFZLFNBQVMsTUFBTSxRQUFRLEtBQUs7QUFHN0MsUUFBSSxLQUFLLElBQUksS0FBSyxtQkFBbUIsS0FBSyxlQUFlLElBQUksTUFBTztBQUNsRSxXQUFLLHFCQUFxQixLQUFLLGtCQUFrQixLQUFLLG9CQUFvQixLQUFLLElBQUksR0FBRyxLQUFLLEdBQUc7QUFBQSxJQUNoRyxPQUFPO0FBQ0wsV0FBSyxtQkFBbUIsS0FBSztBQUFBLElBQy9CO0FBRUEsVUFBTSxZQUFZLEtBQUssbUJBQW1CLFFBQVEsQ0FBQyxLQUFLO0FBQ3hELGVBQVcsT0FBTyxLQUFLLGFBQWEsT0FBTyxHQUFHO0FBQzVDLFVBQUksU0FBUyxTQUFTLE1BQU0sUUFBUSxLQUFLO0FBQ3pDLFVBQUksWUFBWSxTQUFTLE1BQU0sUUFBUSxLQUFLO0FBQzVDLFVBQUksVUFBVSxVQUFVO0FBQ3hCLFVBQUksYUFBYSxVQUFVO0FBQzNCLFVBQUksV0FBVztBQUNiLFlBQUksVUFBVSxNQUFNLElBQUksS0FBSyxJQUFJLE1BQU8sS0FBSyxnQkFBZ0I7QUFDN0QsWUFBSSxhQUFhLFNBQVMsSUFBSSxJQUFJLFNBQVMsTUFBTSxLQUFLO0FBQUEsTUFDeEQ7QUFBQSxJQUNGO0FBR0EsUUFBSSxLQUFLLE9BQU8sU0FBUyxLQUFLLEtBQUssYUFBYSxTQUFTLEdBQUc7QUFDMUQsWUFBTSxRQUFRLEtBQUssYUFBYTtBQUFBLFFBQUksQ0FBQyxNQUNuQyxnQkFBZ0IsRUFBRSxLQUFLLE1BQU0sRUFBRSxLQUFLLE9BQU8sRUFBRSxLQUFLLE9BQU8sRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLEdBQUc7QUFBQSxNQUM1RTtBQUNBLFdBQUssVUFBVSxVQUFVLENBQUMsS0FBSztBQUUvQixpQkFBVyxLQUFLLEtBQUssUUFBUTtBQUMzQixjQUFNLFdBQVcsRUFBRSxPQUFPLE1BQU0sRUFBRSxJQUFJLEVBQUUsR0FBRztBQUMzQyxjQUFNLE9BQU8sU0FBUyxPQUFPO0FBQzdCLFlBQUksT0FBTyxNQUFNO0FBRWYsZ0JBQU0sVUFDSixLQUFLLE9BQU8sSUFBSSxPQUNaLEtBQUssTUFBTSxLQUFLLE9BQU8sSUFBSSxLQUFLLGFBQWEsTUFBTSxJQUNuRCxFQUFFO0FBQ1IsWUFBRSxhQUFhO0FBQ2YsWUFBRSxTQUFTLEtBQUssZUFBZSxTQUFTLEtBQUs7QUFBQSxRQUMvQyxPQUFPO0FBQ0wsZ0JBQU0sVUFBVSxTQUFTLFVBQVUsRUFBRSxlQUFlLEVBQUUsS0FBSztBQUMzRCxZQUFFLElBQUksS0FBSyxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQ3pDLFlBQUUsSUFBSSxnQkFBZ0IsRUFBRSxLQUFLLEVBQUU7QUFFL0IsZ0JBQU0sS0FBSyxLQUFLLGFBQWEsRUFBRSxVQUFVLEdBQUcsS0FBSyxVQUFVO0FBQzNELGdCQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sS0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLEtBQUssZ0JBQWdCLENBQUM7QUFDaEYsWUFBRSxJQUFJLElBQVUsZ0JBQVUsTUFBTSxFQUFFLElBQUksR0FBRyxNQUFNLFNBQVM7QUFBQSxRQUMxRDtBQUVBLFVBQUUsTUFBTSxTQUFTLEtBQUssRUFBRSxHQUFHO0FBRTNCLFlBQUksRUFBRSxJQUFJLFNBQVMsSUFBSSxNQUFPO0FBQzVCLGdCQUFNLE1BQU0sS0FBSyxNQUFNLENBQUMsRUFBRSxJQUFJLEdBQUcsRUFBRSxJQUFJLENBQUM7QUFDeEMsWUFBRSxNQUFNLFNBQVMsSUFBSTtBQUNyQixZQUFFLE1BQU0sU0FBUyxJQUFVLGdCQUFVLE1BQU0sRUFBRSxJQUFJLElBQUksTUFBTSxPQUFPLElBQUk7QUFBQSxRQUN4RTtBQUVBLFVBQUUsS0FBSyxTQUFTLElBQUksS0FBSyxJQUFJLEtBQUssVUFBVSxNQUFNLEVBQUUsS0FBSyxJQUFJO0FBQUEsTUFDL0Q7QUFBQSxJQUNGO0FBR0EsUUFBSSxLQUFLLGdCQUFnQixXQUFXO0FBQ2xDLFlBQU0sVUFBVSxLQUFLLGFBQWEsU0FBUyxhQUFhLFVBQVU7QUFDbEUsWUFBTSxRQUFRLFFBQVE7QUFDdEIsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsWUFBSSxJQUFJLFFBQVEsS0FBSyxDQUFDLElBQUksS0FBSyxXQUFXLElBQUksSUFBSSxDQUFDLElBQUk7QUFDdkQsY0FBTSxPQUFPLEtBQUssV0FBVyxJQUFJLElBQUksQ0FBQyxJQUFJLEtBQUs7QUFDL0MsWUFBSSxJQUFJLEtBQU0sS0FBSTtBQUNsQixjQUFNLEtBQUssS0FBSyxXQUFXLElBQUksQ0FBQyxJQUFJLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxDQUFDLElBQUk7QUFDdkUsY0FBTSxLQUFLLEtBQUssV0FBVyxJQUFJLElBQUksQ0FBQyxJQUFJLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxDQUFDLElBQUk7QUFDM0UsZ0JBQVEsT0FBTyxHQUFHLElBQUksR0FBRyxFQUFFO0FBQUEsTUFDN0I7QUFDQSxjQUFRLGNBQWM7QUFBQSxJQUN4QjtBQUVBLFNBQUssU0FBUyxPQUFPLEtBQUssT0FBTyxLQUFLLE1BQU07QUFBQSxFQUM5QztBQUFBO0FBQUE7QUFBQTtBQUFBLEVBS0EscUJBQXVDO0FBQ3JDLFVBQU0sU0FBMkIsQ0FBQztBQUNsQyxVQUFNLElBQUksS0FBSyxPQUFPO0FBQ3RCLFVBQU0sSUFBSSxLQUFLLE9BQU87QUFDdEIsUUFBSSxLQUFLLEtBQUssS0FBSyxFQUFHLFFBQU87QUFFN0IsVUFBTSxVQUFVLENBQUMsYUFBd0U7QUFDdkYsWUFBTSxJQUFJLFNBQVMsTUFBTSxFQUFFLFFBQVEsS0FBSyxNQUFNO0FBQzlDLGFBQU87QUFBQSxRQUNMLElBQUksRUFBRSxJQUFJLE1BQU0sT0FBTztBQUFBLFFBQ3ZCLElBQUksQ0FBQyxFQUFFLElBQUksTUFBTSxPQUFPO0FBQUEsUUFDeEIsU0FBUyxFQUFFLElBQUksS0FBSyxFQUFFLEtBQUssU0FBUyxFQUFFLEtBQUssUUFBUSxFQUFFLEtBQUssU0FBUyxFQUFFLEtBQUs7QUFBQSxNQUM1RTtBQUFBLElBQ0Y7QUFFQSxRQUFJLEtBQUssVUFBVTtBQUVqQixpQkFBVyxRQUFRLEtBQUssY0FBYztBQUNwQyxjQUFNLElBQUksS0FBSyxZQUFZLEtBQUssR0FBRyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQy9DLGNBQU0sSUFBSSxLQUFLLFlBQVksS0FBSyxHQUFHLEdBQUcsS0FBSyxHQUFHLENBQUM7QUFDL0MsY0FBTSxNQUFNLElBQVUsZUFBUyxFQUFFLElBQUksRUFBRSxLQUFLLEtBQUssS0FBSyxTQUFTLE9BQU8sRUFBRSxJQUFJLEVBQUUsS0FBSyxHQUFHO0FBQ3RGLGNBQU0sTUFBTSxRQUFRLEdBQUc7QUFDdkIsZUFBTyxLQUFLO0FBQUEsVUFDVixJQUFJLFFBQVEsS0FBSyxFQUFFO0FBQUEsVUFDbkIsTUFBTTtBQUFBLFVBQ04sTUFBTSxnQkFBZ0IsS0FBSyxNQUFNLE9BQUksS0FBSyxNQUFNLE1BQU0sS0FBSyxJQUFJO0FBQUEsVUFDL0QsU0FBUyxxQkFBa0IsS0FBSyxPQUFPLENBQUM7QUFBQSxVQUN4QyxHQUFHLElBQUk7QUFBQSxVQUNQLEdBQUcsSUFBSTtBQUFBLFVBQ1AsU0FBUyxJQUFJO0FBQUEsVUFDYixXQUFXO0FBQUEsUUFDYixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFHQSxlQUFXLEtBQUssS0FBSyxjQUFjO0FBQ2pDLFlBQU0sTUFBTSxLQUFLLGFBQWEsSUFBSSxFQUFFLEtBQUssRUFBRTtBQUMzQyxVQUFJLENBQUMsSUFBSztBQUNWLFlBQU0sWUFBWSxFQUFFLEtBQUssT0FBTyxLQUFLLG9CQUFvQixFQUFFLEtBQUssT0FBTyxLQUFLO0FBQzVFLFVBQUksS0FBSyxZQUFZLENBQUMsVUFBVztBQUVqQyxZQUFNLEtBQUssS0FBSyxZQUFZLElBQUksU0FBUyxHQUFHLElBQUksU0FBUyxDQUFDO0FBQzFELFlBQU0sTUFBTSxJQUFVLGNBQVEsR0FBRyxHQUFHLEVBQUUsS0FBSyxTQUFTLE1BQU0sR0FBRyxDQUFDO0FBQzlELFlBQU0sTUFBTSxRQUFRLEdBQUc7QUFDdkIsWUFBTSxVQUNKLEVBQUUsS0FBSyxTQUFTLFNBQ1osR0FBRyxFQUFFLEtBQUssS0FBSyxPQUFJLEVBQUUsS0FBSyxLQUFLLE9BQUksRUFBRSxLQUFLLE1BQU0sTUFDaEQsVUFBSyxFQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsS0FBSyxLQUFLLElBQUksS0FBSyxNQUFNLEVBQUUsS0FBSyxPQUFPLEVBQUUsS0FBSyxLQUFLLENBQUMsWUFBUyxFQUFFLEtBQUssTUFBTTtBQUN2RyxhQUFPLEtBQUs7QUFBQSxRQUNWLElBQUksU0FBUyxFQUFFLEtBQUssRUFBRTtBQUFBLFFBQ3RCLE1BQU07QUFBQSxRQUNOLE1BQU07QUFBQSxRQUNOLFNBQVMsWUFBWSxFQUFFLEtBQUssUUFBUTtBQUFBLFFBQ3BDLEdBQUcsSUFBSTtBQUFBLFFBQ1AsR0FBRyxJQUFJO0FBQUEsUUFDUCxTQUFTLElBQUk7QUFBQSxRQUNiLFdBQVc7QUFBQSxNQUNiLENBQUM7QUFBQSxJQUNIO0FBRUEsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVRLG1CQUFtQixNQUFjLFFBQWdCLFlBQTJDO0FBQ2xHLFVBQU0sSUFBSSxLQUFLO0FBQ2YsVUFBTSxZQUFzQixDQUFDO0FBRzdCLGFBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxHQUFHLEtBQUs7QUFDOUIsZ0JBQVU7QUFBQSxRQUNSLEtBQUssQ0FBQyxFQUFFO0FBQUEsUUFBRztBQUFBLFFBQVEsS0FBSyxDQUFDLEVBQUU7QUFBQSxRQUMzQixLQUFLLElBQUksQ0FBQyxFQUFFO0FBQUEsUUFBRztBQUFBLFFBQVEsS0FBSyxJQUFJLENBQUMsRUFBRTtBQUFBLFFBQ25DLEtBQUssQ0FBQyxFQUFFO0FBQUEsUUFBRztBQUFBLFFBQVEsS0FBSyxDQUFDLEVBQUU7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFHQSxRQUFJLENBQUMsWUFBWTtBQUNmLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxHQUFHLEtBQUs7QUFDOUIsa0JBQVU7QUFBQSxVQUNSLEtBQUssQ0FBQyxFQUFFO0FBQUEsVUFBRztBQUFBLFVBQU0sS0FBSyxDQUFDLEVBQUU7QUFBQSxVQUN6QixLQUFLLENBQUMsRUFBRTtBQUFBLFVBQUc7QUFBQSxVQUFNLEtBQUssQ0FBQyxFQUFFO0FBQUEsVUFDekIsS0FBSyxJQUFJLENBQUMsRUFBRTtBQUFBLFVBQUc7QUFBQSxVQUFNLEtBQUssSUFBSSxDQUFDLEVBQUU7QUFBQSxRQUNuQztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBR0EsYUFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsWUFBTSxJQUFJLEtBQUssQ0FBQztBQUNoQixZQUFNLElBQUksTUFBTSxJQUFJLEtBQUssQ0FBQztBQUMxQixnQkFBVTtBQUFBLFFBQ1IsRUFBRTtBQUFBLFFBQUc7QUFBQSxRQUFNLEVBQUU7QUFBQSxRQUNiLEVBQUU7QUFBQSxRQUFHO0FBQUEsUUFBTSxFQUFFO0FBQUEsUUFDYixFQUFFO0FBQUEsUUFBRztBQUFBLFFBQVEsRUFBRTtBQUFBLFFBRWYsRUFBRTtBQUFBLFFBQUc7QUFBQSxRQUFNLEVBQUU7QUFBQSxRQUNiLEVBQUU7QUFBQSxRQUFHO0FBQUEsUUFBUSxFQUFFO0FBQUEsUUFDZixFQUFFO0FBQUEsUUFBRztBQUFBLFFBQVEsRUFBRTtBQUFBLE1BQ2pCO0FBQUEsSUFDRjtBQUVBLFVBQU0sTUFBTSxJQUFVLHFCQUFlO0FBQ3JDLFFBQUksYUFBYSxZQUFZLElBQVUsNkJBQXVCLFdBQVcsQ0FBQyxDQUFDO0FBQzNFLFFBQUkscUJBQXFCO0FBQ3pCLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFUSx5QkFBeUIsTUFBYyxHQUFpQztBQUM5RSxVQUFNLFlBQXNCLENBQUM7QUFDN0IsYUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFNBQVMsR0FBRyxLQUFLO0FBQ3hDLGdCQUFVO0FBQUEsUUFDUixLQUFLLENBQUMsRUFBRTtBQUFBLFFBQUc7QUFBQSxRQUFHLEtBQUssQ0FBQyxFQUFFO0FBQUEsUUFDdEIsS0FBSyxJQUFJLENBQUMsRUFBRTtBQUFBLFFBQUc7QUFBQSxRQUFHLEtBQUssSUFBSSxDQUFDLEVBQUU7QUFBQSxRQUM5QixLQUFLLENBQUMsRUFBRTtBQUFBLFFBQUc7QUFBQSxRQUFHLEtBQUssQ0FBQyxFQUFFO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBQ0EsVUFBTSxNQUFNLElBQVUscUJBQWU7QUFDckMsUUFBSSxhQUFhLFlBQVksSUFBVSw2QkFBdUIsV0FBVyxDQUFDLENBQUM7QUFDM0UsUUFBSSxxQkFBcUI7QUFDekIsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVRLGFBQWEsTUFBYyxRQUF3QjtBQUN6RCxVQUFNLElBQUksbUJBQW1CLElBQUk7QUFDakMsV0FBTyxLQUFLLElBQUksQ0FBQyxNQUFNO0FBQ3JCLFlBQU0sS0FBSyxFQUFFLElBQUksRUFBRTtBQUNuQixZQUFNLEtBQUssRUFBRSxJQUFJLEVBQUU7QUFDbkIsWUFBTSxNQUFNLEtBQUssTUFBTSxJQUFJLEVBQUUsS0FBSztBQUNsQyxhQUFPLEVBQUUsR0FBRyxFQUFFLElBQUssS0FBSyxNQUFPLFFBQVEsR0FBRyxFQUFFLElBQUssS0FBSyxNQUFPLE9BQU87QUFBQSxJQUN0RSxDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRVEsaUJBQWlCLEdBQXVCO0FBQzlDLFVBQU0sT0FBTyxLQUFLLE9BQU8sc0JBQXNCO0FBQy9DLFNBQUssV0FBVyxLQUFNLEVBQUUsVUFBVSxLQUFLLFFBQVEsS0FBSyxRQUFTLElBQUk7QUFDakUsU0FBSyxXQUFXLElBQUksR0FBRyxFQUFFLFVBQVUsS0FBSyxPQUFPLEtBQUssVUFBVSxJQUFJO0FBQUEsRUFDcEU7QUFBQSxFQUVRLGtCQUFrQixHQUF1QjtBQUMvQyxRQUFJLENBQUMsS0FBSyxhQUFjO0FBQ3hCLFNBQUssaUJBQWlCLENBQUM7QUFDdkIsU0FBSyxVQUFVLGNBQWMsS0FBSyxZQUFZLEtBQUssTUFBTTtBQUV6RCxRQUFJLEtBQUssZ0JBQWdCLEtBQUssYUFBYSxLQUFLLFlBQVk7QUFDMUQsWUFBTSxNQUFNLElBQVUsY0FBUTtBQUM5QixVQUFJLEtBQUssVUFBVSxJQUFJLGVBQWUsS0FBSyxZQUFZLEdBQUcsR0FBRztBQUMzRCxjQUFNLEVBQUUsSUFBSSxHQUFHLElBQUksS0FBSyxZQUFZLElBQUksR0FBRyxJQUFJLENBQUM7QUFDaEQsYUFBSyxXQUFXLEVBQUUsSUFBSSxHQUFHO0FBQ3pCLGNBQU0sS0FBSyxLQUFLLFlBQVksSUFBSSxFQUFFO0FBQ2xDLGFBQUssV0FBVyxTQUFTLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQzFDLGFBQUssV0FBVyxVQUFVO0FBRTFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osRUFBRSxNQUFNLEtBQUssY0FBYyxJQUFJLElBQUksS0FBSyxLQUFLLFVBQVU7QUFBQSxVQUN2RCxLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxLQUFLLGFBQWE7QUFBQSxRQUNwQjtBQUNBLGFBQUssVUFBVSxXQUFXLE1BQU0sUUFBUSxLQUFLLGdCQUFnQixLQUFLO0FBQ2xFLGFBQUssV0FBVyxXQUFXLE1BQU0sUUFBUSxLQUFLLG9CQUFvQixLQUFLO0FBQ3ZFLGFBQUssVUFBVSxZQUFZLElBQUksSUFBSSxNQUFNLE9BQU8sTUFBTSxNQUFNO0FBQUEsTUFDOUQ7QUFDQTtBQUFBLElBQ0Y7QUFHQSxVQUFNLFNBQTJCLENBQUM7QUFDbEMsZUFBVyxPQUFPLEtBQUssYUFBYSxPQUFPLEdBQUc7QUFDNUMsYUFBTyxLQUFLLElBQUksU0FBUztBQUFBLElBQzNCO0FBQ0EsVUFBTSxPQUFPLEtBQUssVUFBVSxpQkFBaUIsUUFBUSxLQUFLO0FBQzFELFVBQU0sUUFBUSxLQUFLLFNBQVMsSUFBSyxLQUFLLENBQUMsRUFBRSxPQUFPLFNBQVMsV0FBc0I7QUFDL0UsUUFBSSxVQUFVLEtBQUssaUJBQWlCO0FBQ2xDLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssVUFBVSxhQUFhLEtBQUs7QUFBQSxJQUNuQztBQUFBLEVBQ0Y7QUFBQSxFQUVRLGtCQUFrQixHQUF1QjtBQUMvQyxTQUFLLGdCQUFnQjtBQUNyQixTQUFLLGlCQUFpQixFQUFFLEdBQUcsRUFBRSxTQUFTLEdBQUcsRUFBRSxRQUFRO0FBQUEsRUFDckQ7QUFBQSxFQUVRLGdCQUFnQixHQUF1QjtBQUM3QyxRQUFJLENBQUMsS0FBSyxjQUFlO0FBQ3pCLFNBQUssZ0JBQWdCO0FBQ3JCLFVBQU0sT0FBTyxLQUFLLE1BQU0sRUFBRSxVQUFVLEtBQUssZUFBZSxHQUFHLEVBQUUsVUFBVSxLQUFLLGVBQWUsQ0FBQztBQUM1RixRQUFJLE9BQU8sRUFBRztBQUVkLFFBQUksQ0FBQyxLQUFLLGFBQWM7QUFDeEIsU0FBSyxpQkFBaUIsQ0FBQztBQUN2QixTQUFLLFVBQVUsY0FBYyxLQUFLLFlBQVksS0FBSyxNQUFNO0FBRXpELFFBQUksS0FBSyxjQUFjO0FBQ3JCLFlBQU0sTUFBTSxJQUFVLGNBQVE7QUFDOUIsVUFBSSxLQUFLLFVBQVUsSUFBSSxlQUFlLEtBQUssWUFBWSxHQUFHLEdBQUc7QUFDM0QsY0FBTSxFQUFFLElBQUksR0FBRyxJQUFJLEtBQUssWUFBWSxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ2hELGFBQUssVUFBVSxZQUFZLElBQUksRUFBRTtBQUFBLE1BQ25DO0FBQ0E7QUFBQSxJQUNGO0FBRUEsVUFBTSxTQUEyQixDQUFDO0FBQ2xDLGVBQVcsT0FBTyxLQUFLLGFBQWEsT0FBTyxHQUFHO0FBQzVDLGFBQU8sS0FBSyxJQUFJLFNBQVM7QUFBQSxJQUMzQjtBQUNBLFVBQU0sT0FBTyxLQUFLLFVBQVUsaUJBQWlCLFFBQVEsS0FBSztBQUMxRCxVQUFNLFFBQVEsS0FBSyxTQUFTLElBQUssS0FBSyxDQUFDLEVBQUUsT0FBTyxTQUFTLFdBQXNCO0FBQy9FLFNBQUssVUFBVSxhQUFhLEtBQUs7QUFBQSxFQUNuQztBQUFBLEVBRVEsb0JBQTBCO0FBQ2hDLFNBQUssYUFBYSxNQUFNO0FBQ3hCLFNBQUssV0FBVyxLQUFLLFdBQVc7QUFDaEMsU0FBSyxXQUFXLEtBQUssU0FBUztBQUFBLEVBQ2hDO0FBQUEsRUFFUSxXQUFXLE9BQTBCO0FBQzNDLFdBQU8sTUFBTSxTQUFTLFNBQVMsR0FBRztBQUNoQyxZQUFNLFFBQVEsTUFBTSxTQUFTLENBQUM7QUFDOUIsWUFBTSxPQUFPLEtBQUs7QUFDbEIsWUFBTSxTQUFTLENBQUMsUUFBUTtBQUN0QixZQUFJLGVBQXFCLGNBQVEsZUFBcUIsc0JBQWdCLGVBQXFCLGNBQVE7QUFDakcsY0FBSSxVQUFVLFFBQVE7QUFBQSxRQUN4QjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQUEsRUFFQSxlQUFxQjtBQUNuQixVQUFNLFFBQVEsT0FBTztBQUNyQixVQUFNLFNBQVMsT0FBTztBQUN0QixRQUFJLFNBQVMsS0FBSyxVQUFVLEVBQUc7QUFDL0IsU0FBSyxPQUFPLFNBQVMsUUFBUTtBQUM3QixTQUFLLE9BQU8sdUJBQXVCO0FBQ25DLFNBQUssU0FBUyxRQUFRLE9BQU8sUUFBUSxLQUFLO0FBQUEsRUFDNUM7QUFBQSxFQUVBLFVBQWdCO0FBQ2QsV0FBTyxvQkFBb0IsVUFBVSxLQUFLLGFBQWE7QUFDdkQsU0FBSyxPQUFPLG9CQUFvQixlQUFlLEtBQUssa0JBQWtCO0FBQ3RFLFNBQUssT0FBTyxvQkFBb0IsZUFBZSxLQUFLLGtCQUFrQjtBQUN0RSxTQUFLLE9BQU8sb0JBQW9CLGFBQWEsS0FBSyxnQkFBZ0I7QUFDbEUsU0FBSyxPQUFPLG9CQUFvQixvQkFBb0IsS0FBSyxrQkFBa0I7QUFDM0UsU0FBSyxTQUFTLFFBQVE7QUFDdEIsU0FBSyxTQUFTLFFBQVE7QUFBQSxFQUN4QjtBQUNGOzs7QUMzMUNPLElBQU0sZ0JBQU4sTUFBb0I7QUFBQSxFQUNqQjtBQUFBLEVBQ0E7QUFBQTtBQUFBLEVBR0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQTtBQUFBLEVBR0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBO0FBQUEsRUFHQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUE7QUFBQSxFQUdBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQSxXQUFXO0FBQUE7QUFBQSxFQUdYO0FBQUEsRUFDQTtBQUFBO0FBQUEsRUFHQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBO0FBQUEsRUFHQSxZQUFZLG9CQUFJLElBQXlCO0FBQUEsRUFFakQsWUFBWSxNQUFtQixJQUFrQjtBQUMvQyxTQUFLLE9BQU87QUFDWixTQUFLLEtBQUs7QUFFVixTQUFLLEtBQUssWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUE0SHRCLFNBQUssZUFBZSxLQUFLLEVBQUUsZ0JBQWdCO0FBQzNDLFNBQUssV0FBVyxLQUFLLEVBQUUsWUFBWTtBQUNuQyxTQUFLLGNBQWMsS0FBSyxFQUFFLGVBQWU7QUFDekMsU0FBSyxjQUFjLEtBQUssRUFBRSxlQUFlO0FBRXpDLFNBQUssZUFBZSxLQUFLLEVBQUUsa0JBQWtCO0FBQzdDLFNBQUssVUFBVSxLQUFLLEVBQUUsWUFBWTtBQUNsQyxTQUFLLGdCQUFnQixLQUFLLEVBQUUsZUFBZTtBQUMzQyxTQUFLLGdCQUFnQixLQUFLLEVBQUUsZUFBZTtBQUMzQyxTQUFLLFVBQVUsS0FBSyxFQUFFLFdBQVc7QUFDakMsU0FBSyxVQUFVLEtBQUssRUFBRSxXQUFXO0FBRWpDLFNBQUssZ0JBQWdCLEtBQUssRUFBRSxlQUFlO0FBQzNDLFNBQUssWUFBWSxLQUFLLEVBQUUsYUFBYTtBQUNyQyxTQUFLLGVBQWUsS0FBSyxFQUFFLGNBQWM7QUFFekMsU0FBSyxrQkFBa0IsS0FBSyxFQUFFLGlCQUFpQjtBQUMvQyxTQUFLLFdBQVcsS0FBSyxFQUFFLGVBQWU7QUFDdEMsU0FBSyxhQUFhLEtBQUssRUFBRSxjQUFjO0FBQ3ZDLFNBQUssWUFBWSxLQUFLLEVBQUUsa0JBQWtCO0FBQzFDLFNBQUssYUFBYSxLQUFLLEVBQUUsZ0JBQWdCO0FBQ3pDLFNBQUssZ0JBQWdCLEtBQUssRUFBRSxrQkFBa0I7QUFDOUMsU0FBSyxhQUFhLEtBQUssRUFBRSxZQUFZO0FBRXJDLFNBQUssZ0JBQWdCLEtBQUssRUFBRSxlQUFlO0FBQzNDLFNBQUssZ0JBQWdCLEtBQUssRUFBRSxvQkFBb0I7QUFFaEQsU0FBSyxnQkFBZ0IsS0FBSyxFQUFFLGVBQWU7QUFDM0MsU0FBSyxnQkFBZ0IsS0FBSyxFQUFFLGVBQWU7QUFDM0MsU0FBSyxnQkFBZ0IsS0FBSyxFQUFFLGVBQWU7QUFDM0MsU0FBSyxnQkFBZ0IsS0FBSyxFQUFFLGtCQUFrQjtBQUU5QyxTQUFLLFdBQVc7QUFBQSxFQUNsQjtBQUFBLEVBRVEsRUFBRSxLQUEwQjtBQUNsQyxVQUFNLEtBQUssS0FBSyxLQUFLLGNBQWMsR0FBRztBQUN0QyxRQUFJLENBQUMsR0FBSSxPQUFNLElBQUksTUFBTSx3QkFBd0IsR0FBRyxFQUFFO0FBQ3RELFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFUSxhQUFtQjtBQUN6QixTQUFLLEVBQUUsV0FBVyxFQUFFLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLFlBQVksQ0FBQztBQUN6RSxTQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsYUFBYSxDQUFDO0FBQ25FLFNBQUssRUFBRSxlQUFlLEVBQUUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsZUFBZSxFQUFFLENBQUM7QUFDbEYsU0FBSyxFQUFFLGdCQUFnQixFQUFFLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLGVBQWUsQ0FBQyxDQUFDO0FBQ2xGLFNBQUssRUFBRSxnQkFBZ0IsRUFBRSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxjQUFjLENBQUM7QUFDaEYsU0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLGFBQWEsQ0FBQztBQUVuRSxTQUFLLFVBQVUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsU0FBUyxDQUFDO0FBQ2pFLFNBQUssRUFBRSxlQUFlLEVBQUUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsV0FBVyxDQUFDO0FBQzVFLFNBQUssRUFBRSxZQUFZLEVBQUUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsV0FBVyxDQUFDO0FBRXpFLFNBQUssY0FBYyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELFdBQUssV0FBVyxDQUFDLEtBQUs7QUFDdEIsV0FBSyxXQUFXLFVBQVUsT0FBTyxVQUFVLENBQUMsS0FBSyxRQUFRO0FBQ3pELFdBQUssY0FBYyxjQUFjLEtBQUssV0FBVyxjQUFjO0FBQUEsSUFDakUsQ0FBQztBQUVELFNBQUssS0FBSyxpQkFBb0MsV0FBVyxFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQzFFLFVBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxjQUFNLFNBQVMsSUFBSSxRQUFRLFdBQVcsUUFBUSxLQUFLLFdBQVcsS0FBSztBQUNuRSxjQUFNLFFBQVEsT0FBTyxJQUFJLFFBQVEsU0FBUyxDQUFDO0FBQzNDLGNBQU0sTUFBTSxPQUFPLE9BQU8sU0FBUyxDQUFDO0FBQ3BDLGVBQU8sUUFBUSxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxNQUFNLEtBQUssQ0FBQyxDQUFDO0FBQUEsTUFDNUQsQ0FBQztBQUFBLElBQ0gsQ0FBQztBQUVELFNBQUssVUFBVSxpQkFBaUIsU0FBUyxNQUFNO0FBQzdDLFlBQU0sTUFBTSxPQUFPLEtBQUssU0FBUyxLQUFLO0FBQ3RDLFlBQU0sUUFBUSxPQUFPLEtBQUssV0FBVyxLQUFLO0FBQzFDLFdBQUssR0FBRyxhQUFhLEtBQUssS0FBSztBQUFBLElBQ2pDLENBQUM7QUFFRCxTQUFLLEVBQUUsb0JBQW9CLEVBQUUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsY0FBYyxDQUFDO0FBQ3BGLFNBQUssY0FBYyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssR0FBRyxZQUFZLENBQUM7QUFBQSxFQUMxRTtBQUFBLEVBRUEsVUFBVSxRQUEwQjtBQUNsQyxTQUFLLGFBQWEsVUFBVSxPQUFPLFVBQVUsV0FBVyxPQUFPO0FBQy9ELFNBQUssU0FBUyxVQUFVLE9BQU8sVUFBVSxXQUFXLE9BQU87QUFDM0QsU0FBSyxZQUFZLFVBQVUsT0FBTyxVQUFVLFdBQVcsUUFBUTtBQUMvRCxRQUFJLFdBQVcsU0FBUztBQUN0QixXQUFLLFlBQVksWUFBWTtBQUM3QixXQUFLLFVBQVUsTUFBTTtBQUFBLElBQ3ZCO0FBQUEsRUFDRjtBQUFBLEVBRUEsa0JBQWtCLFFBQXdCLE1BQXNCO0FBQzlELFVBQU0sVUFBVSxLQUFLLElBQUksS0FBSyxlQUFlLE9BQU8sTUFBTTtBQUMxRCxTQUFLLGNBQWMsY0FDakIsS0FBSyxnQkFBZ0IsSUFBSSxvQkFBb0IsT0FBTyxLQUFLO0FBQzNELFNBQUssY0FBYyxVQUFVLE1BQU0sS0FBSyxHQUFHLGFBQWEsT0FBTztBQUUvRCxTQUFLLGNBQWMsWUFBWTtBQUMvQixlQUFXLE9BQU8sUUFBUTtBQUN4QixZQUFNLE9BQU8sS0FBSyxPQUFPLElBQUksRUFBRTtBQUMvQixZQUFNLFFBQVEsTUFBTSxTQUFTO0FBQzdCLFlBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxVQUFJLE9BQU87QUFDWCxVQUFJLFlBQVk7QUFDaEIsWUFBTSxVQUFVLFFBQVEsSUFBSSxTQUFJLE9BQU8sS0FBSyxJQUFJLFNBQUksT0FBTyxJQUFJLEtBQUssSUFBSTtBQUN4RSxVQUFJLFlBQVkseUJBQXlCLElBQUksRUFBRSxnQ0FBZ0MsSUFBSSxJQUFJLGlDQUFpQyxPQUFPO0FBQy9ILFVBQUksaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsYUFBYSxJQUFJLEVBQUUsQ0FBQztBQUNoRSxXQUFLLGNBQWMsWUFBWSxHQUFHO0FBQUEsSUFDcEM7QUFBQSxFQUNGO0FBQUEsRUFFQSxvQkFBb0IsT0FBMkI7QUFDN0MsU0FBSyxhQUFhLGNBQWMsV0FBVyxNQUFNLEVBQUUsU0FBTSxNQUFNLEtBQUssWUFBWSxDQUFDO0FBQ2pGLFNBQUssUUFBUSxjQUFjLE1BQU07QUFDakMsU0FBSyxTQUFTLFFBQVE7QUFDdEIsU0FBSyxXQUFXLFFBQVE7QUFDeEIsU0FBSyxXQUFXO0FBQ2hCLFNBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxTQUFLLGNBQWMsY0FBYztBQUNqQyxTQUFLLFlBQVksSUFBSSxNQUFNO0FBQUEsRUFDN0I7QUFBQSxFQUVBLFlBQVksU0FBaUIsTUFBbUQ7QUFDOUUsUUFBSSxDQUFDLFdBQVcsU0FBUyxRQUFRO0FBQy9CLFdBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxXQUFLLFdBQVcsY0FBYztBQUM5QjtBQUFBLElBQ0Y7QUFDQSxTQUFLLFdBQVcsVUFBVSxPQUFPLFVBQVUsWUFBWSxXQUFXLFlBQVk7QUFDOUUsU0FBSyxXQUFXLFVBQVUsSUFBSSxNQUFNLElBQUksRUFBRTtBQUMxQyxTQUFLLFdBQVcsY0FBYztBQUFBLEVBQ2hDO0FBQUEsRUFFQSxTQUFTLE9BQXNCO0FBQzdCLFNBQUssUUFBUSxjQUFjLFFBQVEsY0FBTztBQUFBLEVBQzVDO0FBQUEsRUFFQSxjQUFjLFFBQXVCO0FBQ25DLFNBQUssUUFBUSxVQUFVLE9BQU8sVUFBVSxNQUFNO0FBQUEsRUFDaEQ7QUFBQSxFQUVBLGVBQWUsS0FBbUI7QUFDaEMsVUFBTSxVQUFVLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxHQUFHLENBQUMsQ0FBQztBQUMxRCxTQUFLLGNBQWMsY0FBYyxHQUFHLE9BQU87QUFDM0MsU0FBSyxjQUFjLE1BQU0sUUFBUSxHQUFHLE9BQU87QUFDM0MsU0FBSyxjQUFjLFVBQVUsT0FBTyxPQUFPLFVBQVUsRUFBRTtBQUN2RCxTQUFLLGNBQWMsVUFBVSxPQUFPLE9BQU8sV0FBVyxNQUFNLFVBQVUsRUFBRTtBQUFBLEVBQzFFO0FBQUEsRUFFQSxnQkFDRSxPQUNBLFFBQ0EsY0FDQSxXQUNBLGtCQUNBLFNBQ0EsVUFDTTtBQUNOLFVBQU0sWUFBWSxJQUFJLElBQUksT0FBTyxJQUFJLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxDQUFDO0FBR3RELFNBQUssY0FBYyxZQUFZO0FBQy9CLGVBQVcsT0FBTyxNQUFNLFNBQVM7QUFDL0IsWUFBTSxXQUFXLFVBQVUsSUFBSSxJQUFJLEVBQUU7QUFDckMsWUFBTSxXQUFXLGNBQWMsT0FBTyxJQUFJO0FBQzFDLFlBQU0sYUFBYSxxQkFBcUIsSUFBSTtBQUM1QyxZQUFNLE1BQU0sU0FBUyxjQUFjLFFBQVE7QUFDM0MsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZLFdBQVcsV0FBVyxZQUFZLEVBQUUsR0FBRyxXQUFXLFlBQVksRUFBRSxHQUFHLGFBQWEsY0FBYyxFQUFFO0FBQ2hILFlBQU0sV0FBVyxJQUFJLFNBQVMsU0FBUyxnQkFBVztBQUNsRCxZQUFNLE9BQ0osSUFBSSxTQUFTLFNBQ1QsR0FBRyxJQUFJLEtBQUssT0FBSSxJQUFJLEtBQUssT0FBSSxJQUFJLE1BQU0sTUFDdkMsUUFBUSxJQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssV0FBUSxJQUFJLE1BQU07QUFDdEQsVUFBSSxZQUFZO0FBQUE7QUFBQSxpREFFMkIsSUFBSSxXQUFXLEtBQUssUUFBUTtBQUFBLG9DQUN6QyxXQUFXLGtCQUFhLFdBQVcsWUFBWSxRQUFRO0FBQUE7QUFBQSxnQ0FFM0QsSUFBSSxLQUFLO0FBQUEscUNBQ0osSUFBSTtBQUFBO0FBRW5DLFVBQUksaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsZUFBZSxJQUFJLEVBQUUsQ0FBQztBQUNsRSxXQUFLLGNBQWMsWUFBWSxHQUFHO0FBQUEsSUFDcEM7QUFHQSxVQUFNLFlBQVksT0FBTyxXQUFXLE1BQU0sUUFBUTtBQUNsRCxRQUFJLGNBQWM7QUFDaEIsV0FBSyxhQUFhLGNBQWMsR0FBRyxhQUFhLEtBQUssS0FBSyxTQUFTLGNBQVEsWUFBWSw0QkFBNEI7QUFBQSxJQUNySCxXQUFXLENBQUMsV0FBVztBQUNyQixXQUFLLGFBQWEsY0FBYyxVQUFVLE9BQU8sTUFBTSxJQUFJLE1BQU0sUUFBUSxNQUFNO0FBQUEsSUFDakYsV0FBVyxDQUFDLFFBQVEsYUFBYTtBQUMvQixXQUFLLGFBQWEsY0FBYztBQUFBLElBQ2xDLE9BQU87QUFDTCxXQUFLLGFBQWEsY0FBYyxPQUFPLE9BQU8sTUFBTSxxQkFBcUIsUUFBUSxNQUFNLE1BQU0saUJBQWlCLFFBQVEsTUFBTSxXQUFXLElBQUksS0FBSyxHQUFHO0FBQUEsSUFDcko7QUFHQSxTQUFLLFVBQVUsV0FBVyxFQUFFLGFBQWEsUUFBUTtBQUdqRCxVQUFNLFVBQVUsY0FBYyxNQUFNLG9CQUFvQixPQUFPLE9BQU8sU0FBUyxDQUFDLEdBQUcsS0FBSyxNQUFNO0FBQzlGLFVBQU0sWUFBWSxNQUFNLFFBQVEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLE9BQU8sS0FBSztBQUNqRSxRQUFJLFdBQVc7QUFDYixZQUFNLElBQUksa0JBQWtCLFNBQVM7QUFDckMsWUFBTSxXQUFXLFVBQVUsSUFBSSxVQUFVLEVBQUU7QUFDM0MsWUFBTSxjQUNKLFVBQVUsU0FBUyxTQUNmLFVBQVUsRUFBRSxLQUFLLFNBQU0sRUFBRSxLQUFLLE1BQU0sRUFBRSxRQUFRLFdBQzlDLG9CQUFjLEVBQUUsS0FBSyxTQUFNLEVBQUUsS0FBSyxNQUFNLEVBQUUsUUFBUSxpQkFBYyxFQUFFLFVBQVU7QUFDbEYsWUFBTSxlQUNKLFVBQVUsU0FBUyxTQUNmLGlCQUFpQixFQUFFLEtBQUssTUFBTSxFQUFFLEtBQUssT0FBTyxFQUFFLFNBQVMsT0FDdkQsZUFBZSxFQUFFLEtBQUssTUFBTSxFQUFFLEtBQUssTUFBTSxFQUFFLFVBQVUsTUFBTSxFQUFFLFNBQVM7QUFFNUUsV0FBSyxnQkFBZ0IsWUFBWTtBQUFBO0FBQUEsb0JBRW5CLFVBQVUsS0FBSztBQUFBLFlBQ3ZCLFdBQVcscUZBQXFGLEVBQUU7QUFBQTtBQUFBLHdDQUV0RSxXQUFXO0FBQUEsd0NBQ1gsWUFBWSxrQkFBZSxFQUFFLE1BQU07QUFBQTtBQUVyRSxZQUFNLFlBQVksS0FBSyxnQkFBZ0IsY0FBYyxrQkFBa0I7QUFDdkUsVUFBSSxXQUFXO0FBQ2Isa0JBQVUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEdBQUcsZUFBZSxVQUFVLEVBQUUsQ0FBQztBQUFBLE1BQ2hGO0FBQUEsSUFDRixPQUFPO0FBQ0wsV0FBSyxnQkFBZ0IsY0FBYztBQUFBLElBQ3JDO0FBR0EsUUFBSSxPQUFPLFdBQVcsR0FBRztBQUN2QixXQUFLLFdBQVcsWUFBWTtBQUFBLElBQzlCLE9BQU87QUFDTCxZQUFNLE9BQU8sUUFBUSxXQUNsQjtBQUFBLFFBQ0MsQ0FBQyxNQUNDLHVDQUF1QyxFQUFFLEtBQUssa0JBQWtCLEVBQUUsUUFBUSxPQUFJLEVBQUUsTUFBTSxTQUFTLEVBQUUsTUFBTSx3QkFBcUIsRUFBRSxRQUFRLEtBQUssRUFBRSxTQUFTLE9BQUksRUFBRSxNQUFNLFNBQVMsRUFBRSxjQUFjO0FBQUEsTUFDL0wsRUFDQyxLQUFLLEVBQUU7QUFDVixZQUFNLFdBQ0osUUFBUSxNQUFNLFNBQVMsSUFDbkIsc0RBQXNELFFBQVEsTUFBTSxJQUFJLENBQUMsTUFBTSxHQUFHLEVBQUUsTUFBTSxPQUFJLEVBQUUsTUFBTSxJQUFJLEVBQUUsSUFBSSxPQUFJLEVBQUUsS0FBSyxLQUFLLENBQUMsd0JBQW1CLFFBQVEsYUFBYSw4QkFBd0IsUUFBUSxhQUFhLE1BQU0sUUFBUSxnQkFBZ0IsQ0FBQyxtQ0FDclA7QUFDTixXQUFLLFdBQVcsWUFBWTtBQUFBLFVBQ3hCLElBQUk7QUFBQTtBQUFBLFVBRUosUUFBUTtBQUFBO0FBQUEsSUFFZDtBQUFBLEVBQ0Y7QUFBQSxFQUVBLHNCQUFzQixRQUFnQztBQUNwRCxVQUFNLE9BQU8sb0JBQUksSUFBWTtBQUM3QixlQUFXLE9BQU8sUUFBUTtBQUN4QixVQUFJLENBQUMsSUFBSSxRQUFTO0FBQ2xCLFdBQUssSUFBSSxJQUFJLEVBQUU7QUFDZixVQUFJLEtBQUssS0FBSyxVQUFVLElBQUksSUFBSSxFQUFFO0FBQ2xDLFVBQUksQ0FBQyxJQUFJO0FBQ1AsYUFBSyxTQUFTLGNBQWMsS0FBSztBQUNqQyxhQUFLLFlBQVksWUFBWSxFQUFFO0FBQy9CLGFBQUssVUFBVSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQUEsTUFDL0I7QUFDQSxTQUFHLFlBQVksa0JBQWtCLElBQUksSUFBSSxHQUFHLElBQUksWUFBWSxXQUFXLEVBQUU7QUFDekUsU0FBRyxNQUFNLFlBQVksZUFBZSxLQUFLLE1BQU0sSUFBSSxDQUFDLENBQUMsT0FBTyxLQUFLLE1BQU0sSUFBSSxDQUFDLENBQUM7QUFDN0UsU0FBRyxZQUFZLElBQUksVUFDZix5QkFBeUIsSUFBSSxJQUFJLCtCQUErQixJQUFJLE9BQU8sWUFDM0UseUJBQXlCLElBQUksSUFBSTtBQUFBLElBQ3ZDO0FBRUEsZUFBVyxDQUFDLElBQUksRUFBRSxLQUFLLEtBQUssVUFBVSxRQUFRLEdBQUc7QUFDL0MsVUFBSSxDQUFDLEtBQUssSUFBSSxFQUFFLEdBQUc7QUFDakIsV0FBRyxPQUFPO0FBQ1YsYUFBSyxVQUFVLE9BQU8sRUFBRTtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVBLFdBQ0UsT0FDQSxPQUNBLGFBQ0EsU0FDQSxhQUNBLFNBQ007QUFDTixTQUFLLGNBQWMsY0FBYyxXQUFXLE1BQU0sRUFBRSxLQUFLLE1BQU0sSUFBSTtBQUNuRSxTQUFLLGNBQWMsY0FBYyxTQUFJLE9BQU8sS0FBSyxJQUFJLFNBQUksT0FBTyxJQUFJLEtBQUs7QUFDekUsVUFBTSxhQUFhLEtBQUssTUFBTSxRQUFRLGdCQUFnQixJQUFJLEdBQUcsSUFBSTtBQUNqRSxTQUFLLGNBQWMsWUFBWTtBQUFBLHFGQUNrRCxRQUFRLFdBQVc7QUFBQSxzRkFDbEIsUUFBUSxtQkFBbUI7QUFBQSxzR0FDWCxVQUFVO0FBQUEsb0ZBQzVCLEtBQUssTUFBTSxXQUFXLENBQUM7QUFBQSx5RkFDbEIsV0FBVztBQUFBO0FBRWhHLFNBQUssY0FBYyxjQUFjLFVBQVUsd0JBQW1CO0FBQUEsRUFDaEU7QUFDRjs7O0FObmVBLElBQU0sZUFBeUI7QUFBQSxFQUM3QixlQUFlO0FBQUEsRUFDZixlQUFlO0FBQUEsRUFDZixZQUFZO0FBQUEsRUFDWixRQUFRLENBQUM7QUFDWDtBQUVBLElBQU0sV0FBVztBQUVqQixJQUFNLGVBQU4sTUFBbUI7QUFBQSxFQUNUO0FBQUEsRUFDQTtBQUFBLEVBQ0EsUUFBUSxZQUFZLEVBQUUsV0FBVyxNQUFNLFdBQVcsTUFBTSxnQkFBZ0IsWUFBWSxDQUFDO0FBQUEsRUFDckYsZ0JBQWdCO0FBQUEsRUFDaEIsY0FBYztBQUFBLEVBRWQsT0FBaUIsZ0JBQWdCLFlBQVk7QUFBQSxFQUM3QyxTQUFxQjtBQUFBLEVBQ3JCLFNBQVM7QUFBQSxFQUVULGVBQTZCLGVBQWUsQ0FBQztBQUFBLEVBQzdDLGVBQThCLENBQUM7QUFBQSxFQUMvQixVQUE0Qix3QkFBd0IsQ0FBQyxDQUFDO0FBQUEsRUFDdEQsZUFBdUM7QUFBQSxFQUN2QyxZQUF5QjtBQUFBLEVBQ3pCLG1CQUFrQztBQUFBLEVBQ2xDLFdBQVc7QUFBQSxFQUNYLFdBQVc7QUFBQSxFQUVYLG9CQUFvQjtBQUFBLEVBQ3BCLGdCQUFnQjtBQUFBLEVBQ2hCLHFCQUFxQjtBQUFBLEVBQ3JCLGNBQWM7QUFBQSxFQUNkLFFBQVE7QUFBQSxFQUNSLFNBQVM7QUFBQSxFQUNULG1CQUFtQjtBQUFBLEVBRW5CLFFBQVEsSUFBVSxhQUFNO0FBQUEsRUFDeEIsUUFBUTtBQUFBLEVBRWhCLFlBQVksUUFBMkIsUUFBcUI7QUFDMUQsU0FBSyxVQUFVLElBQUksY0FBYyxRQUFRO0FBQUEsTUFDdkMsYUFBYSxDQUFDLEtBQUssS0FBSyxRQUFRLFdBQVc7QUFDekMsWUFBSSxLQUFLLGFBQWEsUUFBUTtBQUM1QixlQUFLLFdBQVc7QUFDaEIsZUFBSyxvQkFBb0I7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWEsQ0FBQyxJQUFJLE9BQU8sS0FBSyxXQUFXLElBQUksRUFBRTtBQUFBLE1BQy9DLGNBQWMsQ0FBQyxPQUFPO0FBQ3BCLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRO0FBQzlDLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssUUFBUSxrQkFBa0IsRUFBRTtBQUNqQyxhQUFLLFFBQVEsT0FBTztBQUNwQixhQUFLLG9CQUFvQjtBQUFBLE1BQzNCO0FBQUEsTUFDQSxjQUFjLENBQUMsUUFBUTtBQUFBLE1BRXZCO0FBQUEsSUFDRixDQUFDO0FBRUQsU0FBSyxNQUFNLElBQUksY0FBYyxRQUFRO0FBQUEsTUFDbkMsY0FBYyxDQUFDLE9BQU87QUFDcEIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssV0FBVyxFQUFFO0FBQUEsTUFDcEI7QUFBQSxNQUNBLGdCQUFnQixDQUFDLFVBQVU7QUFDekIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssbUJBQW1CLEtBQUs7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsVUFBVSxNQUFNO0FBQ2QsYUFBSyxZQUFZO0FBQ2pCLGFBQUssbUJBQW1CO0FBQUEsTUFDMUI7QUFBQSxNQUNBLFlBQVksTUFBTTtBQUNoQixhQUFLLFlBQVk7QUFDakIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFBQSxNQUNBLGdCQUFnQixDQUFDLFVBQVU7QUFDekIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssYUFBYSxLQUFLO0FBQUEsTUFDekI7QUFBQSxNQUNBLFlBQVksTUFBTTtBQUNoQixhQUFLLFlBQVk7QUFDakIsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsY0FBYyxNQUFNO0FBQ2xCLGFBQUssWUFBWTtBQUNqQixhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsZ0JBQWdCLENBQUMsUUFBUTtBQUN2QixhQUFLLFlBQVk7QUFDakIsYUFBSyxRQUFRLE9BQU87QUFDcEIsYUFBSyxRQUFRLGVBQWUsT0FBTyxLQUFLLEtBQUssRUFBRTtBQUFBLE1BQ2pEO0FBQUEsTUFDQSxlQUFlLE1BQU07QUFDbkIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssUUFBUSxZQUFZO0FBQUEsTUFDM0I7QUFBQSxNQUNBLGNBQWMsTUFBTTtBQUNsQixhQUFLLFlBQVk7QUFDakIsYUFBSyxNQUFNLFdBQVc7QUFDdEIsYUFBSyxJQUFJLFNBQVMsS0FBSyxNQUFNLFFBQVEsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsTUFDQSxhQUFhLE1BQU07QUFDakIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkI7QUFBQSxNQUNBLGNBQWMsQ0FBQyxLQUFLLFVBQVU7QUFDNUIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssYUFBYSxLQUFLLEtBQUs7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsYUFBYSxNQUFNO0FBQ2pCLGFBQUssWUFBWTtBQUNqQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFVBQVUsZUFBZSxVQUFVLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxhQUFhLEVBQUUsSUFBSTtBQUNqRixZQUFJLFVBQVUsZUFBZSxRQUFRO0FBQ25DLGVBQUssV0FBVyxlQUFlLE9BQU8sRUFBRSxFQUFFO0FBQUEsUUFDNUMsT0FBTztBQUNMLGVBQUssZ0JBQWdCO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBQUEsTUFDQSxlQUFlLE1BQU07QUFDbkIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQUssV0FBVyxLQUFLLGFBQWEsRUFBRTtBQUFBLE1BQ3RDO0FBQUEsSUFDRixDQUFDO0FBRUQsU0FBSyxhQUFhO0FBQ2xCLFNBQUsscUJBQXFCO0FBQUEsRUFDNUI7QUFBQSxFQUVBLE1BQU0sT0FBc0I7QUFDMUIsVUFBTSxDQUFDLFVBQVUsSUFBSSxNQUFNLFFBQVEsSUFBSTtBQUFBLE1BQ3JDLFVBQW9CLFVBQVUsZ0JBQWdCLFlBQVksQ0FBQztBQUFBLE1BQzNELEtBQUssUUFBUSxXQUFXO0FBQUEsSUFDMUIsQ0FBQztBQUVELFFBQUksY0FBYyxPQUFPLGVBQWUsVUFBVTtBQUNoRCxXQUFLLE9BQU87QUFBQSxRQUNWLEdBQUcsZ0JBQWdCLFlBQVk7QUFBQSxRQUMvQixHQUFHO0FBQUEsUUFDSCxlQUFlLE9BQU8sU0FBUyxXQUFXLGFBQWEsSUFDbkQsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLGVBQWUsUUFBUSxXQUFXLGFBQWEsQ0FBQyxJQUNyRTtBQUFBLFFBQ0osWUFBWSxPQUFPLFNBQVMsV0FBVyxVQUFVLElBQUksV0FBVyxhQUFhO0FBQUEsUUFDN0UsUUFBUSxXQUFXLFVBQVUsT0FBTyxXQUFXLFdBQVcsV0FBVyxXQUFXLFNBQVMsQ0FBQztBQUFBLE1BQzVGO0FBQUEsSUFDRjtBQUNBLFNBQUssUUFBUSxLQUFLLEtBQUs7QUFFdkIscUJBQWlCLE9BQU8sRUFBRSxDQUFDLFFBQVEsR0FBRyxLQUFLLEtBQUssSUFBSSxFQUFFLFlBQVksS0FBTSxDQUFDO0FBR3pFLFNBQUssTUFDRixLQUFLO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsSUFDUixDQUFDLEVBQ0EsS0FBSyxNQUFNO0FBQ1YsV0FBSyxjQUFjO0FBQ25CLFVBQUksS0FBSyxpQkFBaUIsQ0FBQyxLQUFLLE1BQU0sUUFBUSxHQUFHO0FBQy9DLGFBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDckU7QUFBQSxJQUNGLENBQUM7QUFFSCxTQUFLLElBQUksU0FBUyxLQUFLLE1BQU0sUUFBUSxDQUFDO0FBQ3RDLFNBQUssZ0JBQWdCO0FBQ3JCLFNBQUssVUFBVTtBQUFBLEVBQ2pCO0FBQUEsRUFFUSxjQUFvQjtBQUMxQixRQUFJLEtBQUssY0FBZTtBQUN4QixTQUFLLGdCQUFnQjtBQUNyQixTQUFLLE1BQU0sT0FBTztBQUNsQixRQUFJLEtBQUssZUFBZSxDQUFDLEtBQUssTUFBTSxRQUFRLEdBQUc7QUFDN0MsV0FBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxJQUNyRTtBQUFBLEVBQ0Y7QUFBQSxFQUVRLFFBQVEsS0FBbUI7QUFDakMsUUFBSSxDQUFDLEtBQUssaUJBQWlCLENBQUMsS0FBSyxZQUFhO0FBQzlDLFNBQUssTUFBTSxRQUFRLEtBQUssRUFBRSxRQUFRLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFBQSxFQUN4RDtBQUFBLEVBRVEsa0JBQXdCO0FBQzlCLFNBQUssU0FBUztBQUNkLFNBQUssU0FBUztBQUNkLFNBQUssV0FBVztBQUNoQixTQUFLLElBQUksY0FBYyxLQUFLO0FBQzVCLFNBQUssSUFBSSxrQkFBa0IsZ0JBQWdCLEtBQUssSUFBSTtBQUNwRCxTQUFLLElBQUksVUFBVSxPQUFPO0FBRzFCLFVBQU0sWUFBWSxlQUFlLENBQUM7QUFDbEMsU0FBSyxlQUFlO0FBQ3BCLFNBQUssUUFBUSxVQUFVLFNBQVM7QUFDaEMsU0FBSyxlQUFlLFVBQVUsb0JBQzNCLElBQUksQ0FBQyxPQUFPO0FBQ1gsWUFBTSxPQUFPLFVBQVUsUUFBUSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sR0FBRyxRQUFRO0FBQy9ELGFBQU8sT0FBTyxFQUFFLE1BQU0sSUFBSSxHQUFHLElBQUksSUFBSSxHQUFHLElBQUksS0FBSyxHQUFHLElBQUksSUFBSTtBQUFBLElBQzlELENBQUMsRUFDQSxPQUFPLENBQUMsTUFBd0IsTUFBTSxJQUFJO0FBQzdDLFNBQUssVUFBVSx3QkFBd0IsS0FBSyxZQUFZO0FBQ3hELFNBQUssUUFBUSxpQkFBaUIsS0FBSyxjQUFjLEtBQUssT0FBTztBQUM3RCxTQUFLLFFBQVEsWUFBWSxLQUFLO0FBQzlCLFNBQUssUUFBUSxtQkFBbUIsSUFBSTtBQUNwQyxTQUFLLGdCQUFnQjtBQUFBLEVBQ3ZCO0FBQUEsRUFFQSxXQUFXLFVBQVUsR0FBUztBQUM1QixVQUFNLFFBQVEsZUFBZSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sT0FBTyxLQUFLLGVBQWUsQ0FBQztBQUM5RSxTQUFLLGVBQWU7QUFDcEIsU0FBSyxTQUFTO0FBQ2QsU0FBSyxTQUFTO0FBQ2QsU0FBSyxtQkFBbUI7QUFDeEIsU0FBSyxlQUFlLENBQUM7QUFDckIsU0FBSyxVQUFVLHdCQUF3QixDQUFDLENBQUM7QUFDekMsU0FBSyxlQUFlLE1BQU0sUUFBUSxDQUFDLEtBQUs7QUFDeEMsU0FBSyxZQUFZO0FBQ2pCLFNBQUssbUJBQW1CO0FBQ3hCLFNBQUssV0FBVztBQUNoQixTQUFLLG9CQUFvQixNQUFNO0FBQy9CLFNBQUssZ0JBQWdCO0FBQ3JCLFNBQUsscUJBQXFCO0FBQzFCLFNBQUssY0FBYztBQUNuQixTQUFLLFdBQVc7QUFFaEIsU0FBSyxRQUFRLFVBQVUsS0FBSztBQUM1QixTQUFLLFFBQVEsWUFBWSxLQUFLO0FBQzlCLFNBQUssUUFBUSxnQkFBZ0IsS0FBSyxjQUFjLEtBQUssU0FBUztBQUU5RCxTQUFLLElBQUksVUFBVSxTQUFTO0FBQzVCLFNBQUssSUFBSSxjQUFjLEtBQUs7QUFDNUIsU0FBSyxJQUFJLG9CQUFvQixLQUFLO0FBQ2xDLFNBQUssSUFBSSxlQUFlLEdBQUc7QUFDM0IsU0FBSyxvQkFBb0I7QUFDekIsU0FBSyxnQkFBZ0I7QUFBQSxFQUN2QjtBQUFBLEVBRVEsbUJBQW1CLE9BQXFCO0FBQzlDLFFBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRO0FBQzlDLFVBQU0sT0FBTyxLQUFLLGFBQWEsUUFBUSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSztBQUNqRSxRQUFJLENBQUMsS0FBTTtBQUVYLFVBQU0sV0FBVyxLQUFLLGFBQWEsS0FBSyxDQUFDLE1BQU0sRUFBRSxLQUFLLE9BQU8sS0FBSztBQUNsRSxRQUFJLFVBQVU7QUFFWixVQUFJLEtBQUsscUJBQXFCLE9BQU87QUFDbkMsYUFBSyxhQUFhLEtBQUs7QUFDdkIsYUFBSyxlQUFlO0FBQ3BCLGFBQUssWUFBWSxTQUFTO0FBQzFCLGFBQUssUUFBUSxnQkFBZ0IsS0FBSyxjQUFjLEtBQUssU0FBUztBQUFBLE1BQ2hFLE9BQU87QUFDTCxhQUFLLGVBQWU7QUFDcEIsYUFBSyxRQUFRLGdCQUFnQixNQUFNLENBQUM7QUFDcEMsYUFBSyxtQkFBbUI7QUFDeEIsYUFBSyxRQUFRLGtCQUFrQixLQUFLO0FBQ3BDLGFBQUssUUFBUSxPQUFPO0FBQUEsTUFDdEI7QUFBQSxJQUNGLE9BQU87QUFDTCxXQUFLLGVBQWUsS0FBSyxjQUFjLE9BQU8sUUFBUSxPQUFPO0FBQzdELFdBQUssWUFBWTtBQUNqQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFFBQVEsa0JBQWtCLElBQUk7QUFDbkMsV0FBSyxRQUFRLGdCQUFnQixLQUFLLGNBQWMsS0FBSyxTQUFTO0FBQzlELFdBQUssUUFBUSxPQUFPO0FBQUEsSUFDdEI7QUFDQSxTQUFLLG9CQUFvQjtBQUFBLEVBQzNCO0FBQUEsRUFFUSxxQkFBMkI7QUFDakMsUUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLE9BQVE7QUFDOUMsUUFBSSxDQUFDLEtBQUssY0FBYztBQUV0QixVQUFJLEtBQUssa0JBQWtCO0FBQ3pCLGNBQU0sTUFBTSxLQUFLLGFBQWEsVUFBVSxDQUFDLE1BQU0sRUFBRSxLQUFLLE9BQU8sS0FBSyxnQkFBZ0I7QUFDbEYsWUFBSSxPQUFPLEdBQUc7QUFDWixnQkFBTSxNQUFNLEtBQUssYUFBYSxHQUFHO0FBQ2pDLGdCQUFNLFdBQWEsSUFBSSxNQUFNLE1BQU07QUFDbkMsZ0JBQU0sWUFBeUIsRUFBRSxHQUFHLEtBQUssS0FBSyxRQUFRO0FBQ3RELGdCQUFNLFFBQVEsaUJBQWlCLFdBQVcsS0FBSyxjQUFjLEtBQUssY0FBYyxJQUFJLEtBQUssRUFBRTtBQUMzRixjQUFJLE1BQU0sT0FBTztBQUNmLGlCQUFLLGFBQWEsR0FBRyxJQUFJO0FBQ3pCLGlCQUFLLGlCQUFpQjtBQUN0QixpQkFBSyxRQUFRLFFBQVE7QUFBQSxVQUN2QixPQUFPO0FBQ0wsaUJBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFLLElBQUksWUFBWSwyQkFBMkIsTUFBTSxNQUFNLElBQUksTUFBTTtBQUFBLFVBQ3hFO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGFBQWUsS0FBSyxZQUFZLE1BQU07QUFDM0MsU0FBSyxRQUFRLGdCQUFnQixLQUFLLGNBQWMsS0FBSyxTQUFTO0FBQzlELFNBQUssUUFBUSxRQUFRO0FBQ3JCLFNBQUssb0JBQW9CO0FBQUEsRUFDM0I7QUFBQSxFQUVRLFdBQVcsSUFBWSxJQUFrQjtBQUMvQyxRQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssVUFBVSxDQUFDLEtBQUssYUFBYztBQUNwRSxVQUFNLFlBQXlCO0FBQUEsTUFDN0IsTUFBTSxLQUFLO0FBQUEsTUFDWDtBQUFBLE1BQ0E7QUFBQSxNQUNBLEtBQUssS0FBSztBQUFBLElBQ1o7QUFDQSxVQUFNLFFBQVEsaUJBQWlCLFdBQVcsS0FBSyxjQUFjLEtBQUssY0FBYyxLQUFLLGFBQWEsRUFBRTtBQUNwRyxRQUFJLENBQUMsTUFBTSxPQUFPO0FBQ2hCLFdBQUssUUFBUSxPQUFPO0FBQ3BCLFdBQUssSUFBSSxZQUFZLE1BQU0sUUFBUSxNQUFNO0FBQ3pDO0FBQUEsSUFDRjtBQUVBLFNBQUssZUFBZSxLQUFLLGFBQWEsT0FBTyxDQUFDLE1BQU0sRUFBRSxLQUFLLE9BQU8sVUFBVSxLQUFLLEVBQUU7QUFDbkYsU0FBSyxhQUFhLEtBQUssU0FBUztBQUNoQyxTQUFLLG1CQUFtQixVQUFVLEtBQUs7QUFDdkMsU0FBSyxRQUFRLGtCQUFrQixVQUFVLEtBQUssRUFBRTtBQUdoRCxVQUFNLFlBQVksSUFBSSxJQUFJLEtBQUssYUFBYSxJQUFJLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxDQUFDO0FBQ2pFLFVBQU0sZUFBZSxLQUFLLGFBQWEsUUFBUSxLQUFLLENBQUMsTUFBTSxDQUFDLFVBQVUsSUFBSSxFQUFFLEVBQUUsQ0FBQyxLQUFLO0FBQ3BGLFNBQUssZUFBZTtBQUNwQixTQUFLLFlBQVk7QUFDakIsU0FBSyxRQUFRLGdCQUFnQixLQUFLLGNBQWMsS0FBSyxTQUFTO0FBRTlELFNBQUssUUFBUSxNQUFNO0FBQ25CLFNBQUssSUFBSSxZQUFZLElBQUksTUFBTTtBQUMvQixTQUFLLGlCQUFpQjtBQUFBLEVBQ3hCO0FBQUEsRUFFUSxhQUFhLE9BQXFCO0FBQ3hDLFFBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRO0FBQzlDLFNBQUssZUFBZSxLQUFLLGFBQWEsT0FBTyxDQUFDLE1BQU0sRUFBRSxLQUFLLE9BQU8sS0FBSztBQUN2RSxRQUFJLEtBQUsscUJBQXFCLE9BQU87QUFDbkMsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxRQUFRLGtCQUFrQixJQUFJO0FBQUEsSUFDckM7QUFDQSxVQUFNLE9BQU8sS0FBSyxhQUFhLFFBQVEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLEtBQUssS0FBSztBQUN0RSxTQUFLLGVBQWU7QUFDcEIsU0FBSyxZQUFZO0FBQ2pCLFNBQUssUUFBUSxnQkFBZ0IsS0FBSyxjQUFjLEtBQUssU0FBUztBQUM5RCxTQUFLLFFBQVEsUUFBUTtBQUNyQixTQUFLLGlCQUFpQjtBQUFBLEVBQ3hCO0FBQUEsRUFFUSxpQkFBdUI7QUFDN0IsUUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLE9BQVE7QUFDOUMsU0FBSyxlQUFlLENBQUM7QUFDckIsU0FBSyxtQkFBbUI7QUFDeEIsU0FBSyxlQUFlLEtBQUssYUFBYSxRQUFRLENBQUMsS0FBSztBQUNwRCxTQUFLLFlBQVk7QUFDakIsU0FBSyxRQUFRLGtCQUFrQixJQUFJO0FBQ25DLFNBQUssUUFBUSxnQkFBZ0IsS0FBSyxjQUFjLEtBQUssU0FBUztBQUM5RCxTQUFLLFFBQVEsUUFBUTtBQUNyQixTQUFLLElBQUksWUFBWSxJQUFJLE1BQU07QUFDL0IsU0FBSyxpQkFBaUI7QUFBQSxFQUN4QjtBQUFBLEVBRUEscUJBQTJCO0FBQ3pCLFFBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRO0FBQzlDLFNBQUssZUFBZSxLQUFLLGFBQWEsb0JBQ25DLElBQUksQ0FBQyxPQUFPO0FBQ1gsWUFBTSxPQUFPLEtBQUssYUFBYSxRQUFRLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxHQUFHLFFBQVE7QUFDdkUsYUFBTyxPQUFPLEVBQUUsTUFBTSxJQUFJLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxLQUFLLEdBQUcsSUFBSSxJQUFJO0FBQUEsSUFDOUQsQ0FBQyxFQUNBLE9BQU8sQ0FBQyxNQUF3QixNQUFNLElBQUk7QUFDN0MsU0FBSyxlQUFlO0FBQ3BCLFNBQUssbUJBQW1CLEtBQUssYUFBYSxDQUFDLEdBQUcsS0FBSyxNQUFNO0FBQ3pELFNBQUssUUFBUSxnQkFBZ0IsTUFBTSxDQUFDO0FBQ3BDLFNBQUssUUFBUSxrQkFBa0IsS0FBSyxnQkFBZ0I7QUFDcEQsU0FBSyxRQUFRLE1BQU07QUFDbkIsU0FBSyxJQUFJLFlBQVksdUVBQXVFLFNBQVM7QUFDckcsU0FBSyxpQkFBaUI7QUFBQSxFQUN4QjtBQUFBLEVBRUEsYUFBbUI7QUFDakIsUUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixTQUFLLFdBQVcsQ0FBQyxLQUFLO0FBQ3RCLFNBQUssUUFBUSxZQUFZLEtBQUssUUFBUTtBQUN0QyxTQUFLLElBQUksY0FBYyxLQUFLLFFBQVE7QUFDcEMsU0FBSyxRQUFRLE1BQU07QUFDbkIsU0FBSyxnQkFBZ0I7QUFBQSxFQUN2QjtBQUFBLEVBRUEsYUFBYSxRQUFnQixXQUFvRDtBQUMvRSxRQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssUUFBUTtBQUM1QyxhQUFPLEVBQUUsSUFBSSxPQUFPLFFBQVEsd0JBQXdCO0FBQUEsSUFDdEQ7QUFDQSxRQUFJLEtBQUssYUFBYSxTQUFTLEtBQUssYUFBYSxRQUFRLFFBQVE7QUFDL0QsWUFBTSxNQUFNO0FBQ1osV0FBSyxJQUFJLFlBQVksS0FBSyxNQUFNO0FBQ2hDLFdBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQU8sRUFBRSxJQUFJLE9BQU8sUUFBUSxJQUFJO0FBQUEsSUFDbEM7QUFDQSxRQUFJLENBQUMsS0FBSyxRQUFRLGFBQWE7QUFDN0IsWUFBTSxNQUFNO0FBQ1osV0FBSyxJQUFJLFlBQVksS0FBSyxNQUFNO0FBQ2hDLFdBQUssUUFBUSxPQUFPO0FBQ3BCLGFBQU8sRUFBRSxJQUFJLE9BQU8sUUFBUSxJQUFJO0FBQUEsSUFDbEM7QUFDQSxRQUFJLENBQUMsT0FBTyxTQUFTLE1BQU0sS0FBSyxDQUFDLE9BQU8sU0FBUyxTQUFTLEtBQUssVUFBVSxLQUFLLGFBQWEsR0FBRztBQUM1RixZQUFNLE1BQU07QUFDWixXQUFLLElBQUksWUFBWSxLQUFLLE1BQU07QUFDaEMsV0FBSyxRQUFRLE9BQU87QUFDcEIsYUFBTyxFQUFFLElBQUksT0FBTyxRQUFRLElBQUk7QUFBQSxJQUNsQztBQUVBLFVBQU0sUUFBUSxLQUFLLElBQUksU0FBUyxLQUFLLFFBQVEsV0FBVyxJQUFJO0FBQzVELFVBQU0sVUFBVSxLQUFLLElBQUksWUFBWSxLQUFLLFFBQVEsbUJBQW1CLElBQUk7QUFFekUsUUFBSSxTQUFTLFNBQVM7QUFDcEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxlQUFlO0FBQ3BCLFdBQUssUUFBUSxnQkFBZ0IsTUFBTSxDQUFDO0FBQ3BDLFVBQUksS0FBSyxVQUFVO0FBQ2pCLGFBQUssV0FBVztBQUNoQixhQUFLLFFBQVEsWUFBWSxLQUFLO0FBQzlCLGFBQUssSUFBSSxjQUFjLEtBQUs7QUFBQSxNQUM5QjtBQUdBLFlBQU0sY0FBZSxLQUFLLG9CQUFvQixLQUFLLGFBQWEsa0JBQW1CO0FBQ25GLFVBQUksUUFBUTtBQUNaLFVBQUksS0FBSyxzQkFBc0IsS0FBSyxpQkFBaUIsS0FBSyxjQUFjLEdBQUksU0FBUTtBQUNwRixVQUFJLEtBQUssaUJBQWlCLEtBQUssY0FBYyxHQUFJLFNBQVE7QUFDekQsV0FBSyxjQUFjO0FBRW5CLFlBQU0sY0FBYyxLQUFLLE1BQU0sUUFBUSxNQUFNLGNBQWMsQ0FBQztBQUM1RCxXQUFLLFNBQVM7QUFFZCxZQUFNLE9BQU8sS0FBSyxLQUFLLE9BQU8sS0FBSyxhQUFhLEVBQUU7QUFDbEQsV0FBSyxLQUFLLE9BQU8sS0FBSyxhQUFhLEVBQUUsSUFBSTtBQUFBLFFBQ3ZDLE9BQU8sS0FBSyxJQUFJLE1BQU0sU0FBUyxHQUFHLEtBQUs7QUFBQSxRQUN2QyxXQUFXLEtBQUssSUFBSSxNQUFNLGFBQWEsR0FBRyxXQUFXO0FBQUEsTUFDdkQ7QUFDQSxXQUFLLEtBQUssZ0JBQWdCLEtBQUs7QUFBQSxRQUM3QixLQUFLLEtBQUs7QUFBQSxRQUNWLEtBQUssSUFBSSxlQUFlLFFBQVEsS0FBSyxhQUFhLEtBQUssQ0FBQztBQUFBLE1BQzFEO0FBQ0EsV0FBSyxLQUFLLGFBQWEsS0FBSztBQUM1QixnQkFBVSxVQUFVLEtBQUssSUFBSTtBQUU3QixXQUFLLElBQUksWUFBWSwrREFBMEQsU0FBUztBQUN4RixXQUFLLFFBQVEsbUJBQW1CLEtBQUs7QUFDckMsV0FBSyxRQUFRLE9BQU87QUFDcEIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxnQkFBZ0I7QUFDckIsYUFBTyxFQUFFLElBQUksTUFBTSxRQUFRLGlCQUFpQjtBQUFBLElBQzlDO0FBR0EsU0FBSyxpQkFBaUI7QUFDdEIsU0FBSyxvQkFBb0IsS0FBSyxJQUFJLEdBQUcsS0FBSyxvQkFBb0IsS0FBSyxhQUFhLGtCQUFrQixJQUFJO0FBQ3RHLFNBQUssSUFBSSxlQUFnQixLQUFLLG9CQUFvQixLQUFLLGFBQWEsa0JBQW1CLEdBQUc7QUFDMUYsU0FBSyxRQUFRLE9BQU87QUFFcEIsUUFBSSxTQUFTO0FBQ2IsVUFBTSwyQkFDSixLQUFLLFFBQVEsZ0JBQWdCLEtBQUssS0FBSyxJQUFJLFlBQVksS0FBSyxRQUFRLGNBQWMsSUFBSTtBQUN4RixVQUFNLHlCQUNKLEtBQUssUUFBUSxnQkFBZ0IsS0FDN0IsS0FBSyxJQUFJLGFBQWEsS0FBSyxRQUFRLGlCQUFpQixLQUFLLFFBQVEsY0FBYyxJQUFJO0FBRXJGLFFBQUksQ0FBQyxTQUFTLENBQUMsU0FBUztBQUN0QixlQUFTO0FBQUEsSUFDWCxXQUFXLENBQUMsT0FBTztBQUNqQixlQUNFLFNBQVMsS0FBSyxRQUFRLGNBQ2xCLGlCQUFpQixNQUFNLHdGQUN2QixpQkFBaUIsTUFBTTtBQUFBLElBQy9CLFdBQVcsMEJBQTBCO0FBQ25DLFdBQUsscUJBQXFCO0FBQzFCLGVBQVMscUVBQXFFLEtBQUssUUFBUSxnQkFBZ0IsQ0FBQztBQUFBLElBQzlHLFdBQVcsd0JBQXdCO0FBQ2pDLFdBQUsscUJBQXFCO0FBQzFCLGVBQVMsOEZBQTJGLEtBQUssUUFBUSxhQUFhLE1BQU0sS0FBSyxRQUFRLGdCQUFnQixDQUFDO0FBQUEsSUFDcEssT0FBTztBQUNMLGVBQ0UsWUFBWSxLQUFLLFFBQVEsc0JBQ3JCLG1CQUFtQixTQUFTLDZGQUM1QixtQkFBbUIsU0FBUztBQUFBLElBQ3BDO0FBRUEsU0FBSyxJQUFJLFlBQVksUUFBUSw0QkFBNEIseUJBQXlCLFVBQVUsTUFBTTtBQUNsRyxTQUFLLGdCQUFnQjtBQUNyQixXQUFPLEVBQUUsSUFBSSxPQUFPLE9BQU87QUFBQSxFQUM3QjtBQUFBLEVBRVEsbUJBQXlCO0FBQy9CLFNBQUssVUFBVSx3QkFBd0IsS0FBSyxZQUFZO0FBQ3hELFNBQUssUUFBUSxpQkFBaUIsS0FBSyxjQUFjLEtBQUssT0FBTztBQUM3RCxTQUFLLG9CQUFvQjtBQUN6QixTQUFLLGdCQUFnQjtBQUFBLEVBQ3ZCO0FBQUEsRUFFUSxzQkFBNEI7QUFDbEMsU0FBSyxJQUFJO0FBQUEsTUFDUCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsSUFDUDtBQUFBLEVBQ0Y7QUFBQSxFQUVRLGVBQXFCO0FBQzNCLFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsWUFBTSxNQUFPLEVBQUUsUUFBK0I7QUFDOUMsVUFBSSxRQUFRLFdBQVcsUUFBUSxZQUFZO0FBQ3pDLFlBQUksRUFBRSxRQUFRLFNBQVM7QUFDckIsZ0JBQU0sTUFBTSxPQUFRLFNBQVMsZUFBZSxjQUFjLEdBQXdCLEtBQUs7QUFDdkYsZ0JBQU0sUUFBUSxPQUFRLFNBQVMsZUFBZSxhQUFhLEdBQXdCLEtBQUs7QUFDeEYsZUFBSyxZQUFZO0FBQ2pCLGVBQUssYUFBYSxLQUFLLEtBQUs7QUFBQSxRQUM5QjtBQUNBO0FBQUEsTUFDRjtBQUVBLFVBQUksRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDbkQsVUFBRSxlQUFlO0FBQ2pCLGFBQUssWUFBWTtBQUNqQixhQUFLLG1CQUFtQjtBQUFBLE1BQzFCLFdBQVcsRUFBRSxRQUFRLGVBQWUsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDbEUsYUFBSyxRQUFRLGVBQWUsQ0FBQyxLQUFLLEtBQUssRUFBRTtBQUFBLE1BQzNDLFdBQVcsRUFBRSxRQUFRLGdCQUFnQixFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSztBQUNuRSxhQUFLLFFBQVEsZUFBZSxLQUFLLEtBQUssRUFBRTtBQUFBLE1BQzFDLFdBQVcsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDekMsYUFBSyxZQUFZO0FBQ2pCLGFBQUssV0FBVztBQUFBLE1BQ2xCLFdBQVcsRUFBRSxRQUFRLFVBQVU7QUFDN0IsYUFBSyxlQUFlO0FBQ3BCLGFBQUssUUFBUSxnQkFBZ0IsTUFBTSxDQUFDO0FBQ3BDLGFBQUssb0JBQW9CO0FBQUEsTUFDM0IsWUFBWSxFQUFFLFFBQVEsWUFBWSxFQUFFLFFBQVEsZ0JBQWdCLEtBQUssa0JBQWtCO0FBQ2pGLGFBQUssWUFBWTtBQUNqQixhQUFLLGFBQWEsS0FBSyxnQkFBZ0I7QUFBQSxNQUN6QztBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFBQSxFQUVRLGVBQWUsSUFBa0I7QUFDdkMsUUFBSSxLQUFLLE9BQVE7QUFFakIsUUFBSSxLQUFLLFdBQVcsYUFBYSxDQUFDLEtBQUssUUFBUTtBQUM3QyxXQUFLLG9CQUFvQixLQUFLLElBQUksR0FBRyxLQUFLLG9CQUFvQixFQUFFO0FBQ2hFLFlBQU0sTUFBTyxLQUFLLG9CQUFvQixLQUFLLGFBQWEsa0JBQW1CO0FBQzNFLFdBQUssSUFBSSxlQUFlLEdBQUc7QUFBQSxJQUM3QjtBQUVBLFFBQUksS0FBSyxVQUFVLEtBQUssbUJBQW1CLEdBQUc7QUFDNUMsV0FBSyxvQkFBb0I7QUFDekIsVUFBSSxLQUFLLG9CQUFvQixHQUFHO0FBQzlCLGFBQUssU0FBUztBQUNkLGNBQU0sY0FBZSxLQUFLLG9CQUFvQixLQUFLLGFBQWEsa0JBQW1CO0FBQ25GLGNBQU0sVUFDSixlQUFlLFVBQVUsQ0FBQyxNQUFNLEVBQUUsT0FBTyxLQUFLLGFBQWEsRUFBRSxJQUFJLGVBQWUsU0FBUztBQUMzRixjQUFNLGNBQWMsS0FBSyxNQUFNLEtBQUssY0FBYyxNQUFNLGNBQWMsQ0FBQztBQUN2RSxhQUFLLElBQUk7QUFBQSxVQUNQLEtBQUs7QUFBQSxVQUNMLEtBQUs7QUFBQSxVQUNMO0FBQUEsVUFDQSxLQUFLO0FBQUEsVUFDTDtBQUFBLFVBQ0E7QUFBQSxRQUNGO0FBQ0EsYUFBSyxJQUFJLFVBQVUsUUFBUTtBQUMzQixhQUFLLFFBQVEsTUFBTTtBQUNuQixhQUFLLGdCQUFnQjtBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVRLFlBQWtCO0FBQ3hCLFVBQU0sT0FBTyxDQUFDLFNBQWlCO0FBQzdCLFdBQUssUUFBUSxzQkFBc0IsSUFBSTtBQUN2QyxXQUFLLE1BQU0sT0FBTyxJQUFJO0FBQ3RCLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxNQUFNLFNBQVMsR0FBRyxJQUFJO0FBRS9DLFdBQUssZUFBZSxFQUFFO0FBQ3RCLFdBQUssUUFBUSxPQUFPLEVBQUU7QUFFdEIsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixhQUFLLElBQUksc0JBQXNCLEtBQUssUUFBUSxtQkFBbUIsQ0FBQztBQUFBLE1BQ2xFO0FBQ0EsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUNBLFNBQUssUUFBUSxzQkFBc0IsSUFBSTtBQUFBLEVBQ3pDO0FBQUEsRUFFUSxrQkFBd0I7QUFDOUIsUUFBSSxDQUFDLE9BQU8sS0FBTTtBQUNsQixVQUFNLGNBQWMsS0FBSyxNQUFPLEtBQUssb0JBQW9CLEtBQUssYUFBYSxrQkFBbUIsR0FBRztBQUNqRyxXQUFPLEtBQUssUUFBUTtBQUFBLE1BQ2xCLFFBQVEsS0FBSztBQUFBLE1BQ2IsT0FBTyxLQUFLO0FBQUEsTUFDWixPQUFPLEtBQUssSUFBSSxHQUFHLElBQUksS0FBSyxhQUFhO0FBQUEsTUFDekMsU0FBUyxLQUFLLGFBQWE7QUFBQSxNQUMzQixXQUFXLEtBQUssYUFBYTtBQUFBLE1BQzdCLGFBQWEsS0FBSyxhQUFhO0FBQUEsTUFDL0IsZUFBZSxLQUFLLGFBQWEsUUFBUTtBQUFBLE1BQ3pDLGFBQWEsS0FBSyxRQUFRO0FBQUEsTUFDMUIsVUFBVSxLQUFLO0FBQUEsTUFDZjtBQUFBLE1BQ0EsYUFBYSxLQUFLLFFBQVE7QUFBQSxNQUMxQixxQkFBcUIsS0FBSyxRQUFRO0FBQUEsTUFDbEMsZ0JBQWdCLEtBQUssUUFBUTtBQUFBLE1BQzdCLGVBQWUsS0FBSyxRQUFRO0FBQUEsTUFDNUIsV0FBVyxLQUFLLFFBQVEsTUFBTTtBQUFBLE1BQzlCLGFBQWEsS0FBSztBQUFBLE1BQ2xCLFFBQVE7QUFBQSxRQUNOLEdBQUcsS0FBSyxNQUFNLEtBQUssUUFBUSxPQUFPLFNBQVMsSUFBSSxHQUFHLElBQUk7QUFBQSxRQUN0RCxHQUFHLEtBQUssTUFBTSxLQUFLLFFBQVEsT0FBTyxTQUFTLElBQUksR0FBRyxJQUFJO0FBQUEsUUFDdEQsR0FBRyxLQUFLLE1BQU0sS0FBSyxRQUFRLE9BQU8sU0FBUyxJQUFJLEdBQUcsSUFBSTtBQUFBLE1BQ3hEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVRLHVCQUE2QjtBQUNuQyxXQUFPLE9BQU87QUFBQSxNQUNaLE9BQU87QUFBQSxRQUNMLFFBQVE7QUFBQSxRQUNSLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFNBQVM7QUFBQSxRQUNULFdBQVcsZUFBZSxDQUFDLEVBQUU7QUFBQSxRQUM3QixhQUFhO0FBQUEsUUFDYixlQUFlLGVBQWUsQ0FBQyxFQUFFLFFBQVE7QUFBQSxRQUN6QyxhQUFhO0FBQUEsUUFDYixVQUFVO0FBQUEsUUFDVixhQUFhO0FBQUEsUUFDYixhQUFhO0FBQUEsUUFDYixxQkFBcUI7QUFBQSxRQUNyQixnQkFBZ0I7QUFBQSxRQUNoQixlQUFlO0FBQUEsUUFDZixXQUFXO0FBQUEsUUFDWCxhQUFhO0FBQUEsUUFDYixRQUFRLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsS0FBSyxDQUFDLFlBQW9CO0FBQ3hCLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGVBQUssZUFBZSxFQUFFO0FBQ3RCLGVBQUssUUFBUSxPQUFPLEVBQUU7QUFBQSxRQUN4QjtBQUNBLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkI7QUFBQSxNQUNBLE9BQU8sTUFBTTtBQUNYLGFBQUssU0FBUztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxRQUFRLE1BQU07QUFDWixhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsWUFBWSxDQUFDLE9BQWdCLEtBQUssV0FBVyxNQUFNLENBQUM7QUFBQSxNQUNwRCxZQUFZLE1BQU0sS0FBSyxXQUFXO0FBQUEsTUFDbEMsb0JBQW9CLE1BQU0sS0FBSyxtQkFBbUI7QUFBQSxNQUNsRCxjQUFjLENBQUMsS0FBYSxVQUFrQixLQUFLLGFBQWEsS0FBSyxLQUFLO0FBQUEsSUFDNUU7QUFBQSxFQUNGO0FBQUEsRUFFQSxVQUFnQjtBQUNkLHlCQUFxQixLQUFLLEtBQUs7QUFDL0IsU0FBSyxRQUFRLFFBQVE7QUFDckIsU0FBSyxNQUFNLFFBQVE7QUFBQSxFQUNyQjtBQUNGO0FBRUEsZUFBZSxPQUFzQjtBQUNuQyxRQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsUUFBTSxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQ2hELE1BQUksQ0FBQyxVQUFVLENBQUMsT0FBUTtBQUV4QixRQUFNLE9BQU8sSUFBSSxhQUFhLFFBQVEsTUFBTTtBQUM1QyxRQUFNLEtBQUssS0FBSztBQUNsQjtBQUVBLEtBQUs7IiwKICAibmFtZXMiOiBbIlRIUkVFIiwgIndwIl0KfQo=
