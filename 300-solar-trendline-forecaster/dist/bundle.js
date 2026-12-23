(() => {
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

  // src/data/modules.ts
  var MODULES = [
    {
      id: "suncrest-solar",
      kind: "scatter",
      sectorNumber: 1,
      title: "Suncrest Solar Array",
      shortName: "Suncrest Solar",
      sectorTag: "SECTOR 01 \xB7 SOLAR",
      icon: "solar",
      hubPos: { x: 0.22, y: 0.36 },
      brief: "Analyze how cloud cover affects megawatt output across Suncrest photovoltaic banks.",
      xLabel: "Cloud Cover",
      xUnit: "%",
      yLabel: "Solar Output",
      yUnit: "MW",
      xMin: 0,
      xMax: 100,
      xStep: 20,
      yMin: 0,
      yMax: 100,
      yStep: 20,
      association: "negative",
      // True linear trend approx y = -0.75x + 90
      points: [
        { id: 1, x: 8, y: 86 },
        { id: 2, x: 14, y: 78 },
        { id: 3, x: 20, y: 77 },
        { id: 4, x: 26, y: 69 },
        { id: 5, x: 34, y: 66 },
        { id: 6, x: 40, y: 58 },
        { id: 7, x: 48, y: 56 },
        { id: 8, x: 54, y: 47 },
        { id: 9, x: 66, y: 42 },
        { id: 10, x: 74, y: 33 },
        { id: 11, x: 84, y: 29 },
        { id: 12, x: 92, y: 20 },
        { id: 13, x: 80, y: 78, isOutlier: true, label: "Glare Spike" }
      ],
      initialHandles: { x1: 10, y1: 35, x2: 90, y2: 65 },
      forecast: {
        mode: "interpolation",
        targetX: 60,
        prompt: "Interpolate Solar Output at 60% Cloud Cover using your fitted line.",
        hint: "Substitute x = 60 into your line y = mx + b, or read where your trendline crosses the 60% cyan forecast band.",
        expectedY: 45,
        tolerance: 7,
        choices: [32, 45, 58, 72]
      }
    },
    {
      id: "gale-ridge-wind",
      kind: "scatter",
      sectorNumber: 2,
      title: "Gale Ridge Wind Farm",
      shortName: "Gale Ridge Wind",
      sectorTag: "SECTOR 02 \xB7 WIND",
      icon: "wind",
      hubPos: { x: 0.44, y: 0.24 },
      brief: "Model wind turbine generation as coastal gusts climb, then extrapolate high-wind output.",
      xLabel: "Wind Speed",
      xUnit: "m/s",
      yLabel: "Turbine Output",
      yUnit: "MW",
      xMin: 0,
      xMax: 20,
      xStep: 4,
      yMin: 0,
      yMax: 100,
      yStep: 20,
      association: "positive",
      // True linear trend approx y = 4.5x + 6
      points: [
        { id: 1, x: 2, y: 17 },
        { id: 2, x: 3, y: 18 },
        { id: 3, x: 4.5, y: 28 },
        { id: 4, x: 5.5, y: 29 },
        { id: 5, x: 7, y: 39 },
        { id: 6, x: 8, y: 40 },
        { id: 7, x: 9.5, y: 51 },
        { id: 8, x: 10.5, y: 52 },
        { id: 9, x: 12, y: 62 },
        { id: 10, x: 13, y: 63 },
        { id: 11, x: 14, y: 18, isOutlier: true, label: "Curtailed" },
        { id: 12, x: 4, y: 74, isOutlier: true, label: "Sensor Fault" }
      ],
      initialHandles: { x1: 2, y1: 68, x2: 14, y2: 32 },
      forecast: {
        mode: "extrapolation",
        targetX: 16,
        prompt: "Extrapolate Turbine Output at 16 m/s Wind Speed beyond the cluster.",
        hint: "Follow your trendline out to x = 16 m/s (or plug x = 16 into y = mx + b).",
        expectedY: 78,
        tolerance: 8,
        choices: [54, 66, 78, 92]
      }
    },
    {
      id: "bayview-survey",
      kind: "table",
      sectorNumber: 3,
      title: "Bayview Solar Survey",
      shortName: "Bayview Survey",
      sectorTag: "SECTOR 03 \xB7 SURVEY",
      icon: "survey",
      hubPos: { x: 0.72, y: 0.32 },
      brief: "Compute row relative frequencies from community rooftop-solar surveys to balance neighborhood feeds.",
      frequencyMode: "row",
      rowHeaderTitle: "District",
      colHeaders: ["Solar Installed", "Grid Only"],
      rowLabels: ["Northside", "Southside"],
      // Row 0 total = 40 -> 24/40 = 60%, 16/40 = 40%
      // Row 1 total = 60 -> 15/60 = 25%, 45/60 = 75%
      counts: [
        [24, 16],
        [15, 45]
      ],
      targets: [
        { row: 0, col: 0, expectedPct: 60, formulaHint: "24 \xF7 40 = 0.60 \u2192 60%" },
        { row: 0, col: 1, expectedPct: 40, formulaHint: "16 \xF7 40 = 0.40 \u2192 40%" },
        { row: 1, col: 0, expectedPct: 25, formulaHint: "15 \xF7 60 = 0.25 \u2192 25%" },
        { row: 1, col: 1, expectedPct: 75, formulaHint: "45 \xF7 60 = 0.75 \u2192 75%" }
      ],
      insightQuestion: {
        prompt: "Based on the row relative frequencies, what association appears in the survey?",
        options: [
          { id: "north", label: "Northside households adopt solar at a much higher rate (60% vs. 25%)." },
          { id: "south", label: "Southside households adopt solar at a higher rate than Northside." },
          { id: "none", label: "Both districts have nearly identical solar adoption rates." }
        ],
        correctId: "north",
        explanation: "60% of Northside homes have solar compared to 25% in Southside \u2014 a clear association between district and solar adoption."
      }
    },
    {
      id: "thermal-vault",
      kind: "scatter",
      sectorNumber: 4,
      title: "Thermal Storage Vault",
      shortName: "Thermal Vault",
      sectorTag: "SECTOR 04 \xB7 STORAGE",
      icon: "battery",
      hubPos: { x: 0.34, y: 0.68 },
      brief: "Inspect lithium-thermal battery efficiency across ambient temperatures and isolate anomalies.",
      xLabel: "Ambient Temp",
      xUnit: "\xB0C",
      yLabel: "Battery Efficiency",
      yUnit: "%",
      xMin: 0,
      xMax: 40,
      xStep: 10,
      yMin: 50,
      yMax: 100,
      yStep: 10,
      association: "nonlinear",
      curveFn: (x) => 94 - 0.08 * (x - 20) * (x - 20),
      points: [
        { id: 1, x: 2, y: 69 },
        { id: 2, x: 5, y: 75 },
        { id: 3, x: 8, y: 83 },
        { id: 4, x: 11, y: 87 },
        { id: 5, x: 14, y: 92 },
        { id: 6, x: 17, y: 93 },
        { id: 7, x: 20, y: 95 },
        { id: 8, x: 23, y: 93 },
        { id: 9, x: 26, y: 90 },
        { id: 10, x: 29, y: 88 },
        { id: 11, x: 32, y: 82 },
        { id: 12, x: 35, y: 76 },
        { id: 13, x: 38, y: 68 },
        { id: 14, x: 21, y: 59, isOutlier: true, label: "Cell Fault" }
      ],
      initialHandles: { x1: 4, y1: 72, x2: 36, y2: 72 },
      forecast: {
        mode: "curve",
        targetX: 20,
        prompt: "A straight line misses this curve! Using the curved efficiency band, predict peak efficiency at 20\xB0C.",
        hint: "Check the glowing cyan curved band at x = 20\xB0C where battery efficiency peaks.",
        expectedY: 94,
        tolerance: 4,
        choices: [76, 84, 94, 68]
      }
    },
    {
      id: "metro-peak-grid",
      kind: "table",
      sectorNumber: 5,
      title: "Metro Peak Grid Load",
      shortName: "Metro Peak Grid",
      sectorTag: "SECTOR 05 \xB7 GRID LOAD",
      icon: "grid",
      hubPos: { x: 0.66, y: 0.68 },
      brief: "Calculate column relative frequencies to forecast clean-energy share during Peak vs. Off-Peak demand.",
      frequencyMode: "column",
      rowHeaderTitle: "Energy Source",
      colHeaders: ["Peak Hours", "Off-Peak"],
      rowLabels: ["Clean Microgrid", "Reserve Plant"],
      // Col 0 total = 50 -> 35/50 = 70%, 15/50 = 30%
      // Col 1 total = 50 -> 45/50 = 90%, 5/50 = 10%
      counts: [
        [35, 45],
        [15, 5]
      ],
      targets: [
        { row: 0, col: 0, expectedPct: 70, formulaHint: "35 \xF7 50 = 0.70 \u2192 70%" },
        { row: 1, col: 0, expectedPct: 30, formulaHint: "15 \xF7 50 = 0.30 \u2192 30%" },
        { row: 0, col: 1, expectedPct: 90, formulaHint: "45 \xF7 50 = 0.90 \u2192 90%" },
        { row: 1, col: 1, expectedPct: 10, formulaHint: "5 \xF7 50 = 0.10 \u2192 10%" }
      ],
      insightQuestion: {
        prompt: "For next week\u2019s grid load forecast, when is reserve power most needed?",
        options: [
          { id: "peak", label: "During Peak Hours, when Reserve Plant covers 30% vs. only 10% Off-Peak." },
          { id: "offpeak", label: "During Off-Peak Hours, when Clean Microgrid drops to 10%." },
          { id: "equal", label: "Reserve power is needed equally across both time windows." }
        ],
        correctId: "peak",
        explanation: "Column relative frequencies show Reserve Plant supplies 30% of Peak load vs. 10% Off-Peak \u2014 so battery dispatch should target Peak Hours."
      }
    }
  ];
  var HUB_LINKS = [
    [0, 1],
    [1, 2],
    [0, 3],
    [3, 4],
    [2, 4],
    [1, 4]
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

  // src/systems/audio.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "solar_trendline_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/ambient_hub.mp3",
        pop: "assets/audio/pop.wav",
        tick: "assets/audio/tick.wav",
        flag: "assets/audio/flag.wav",
        error: "assets/audio/error.wav",
        pulse_success: "assets/audio/pulse_success.wav",
        node_powerup: "assets/audio/node_powerup.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted && !this.audio.isMuted()) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        rate: opts?.rate ?? 1,
        volume: opts?.volume ?? 0.85,
        jitter: opts?.jitter ?? 0.03,
        minGapMs: key === "tick" ? 55 : 35
      });
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/systems/math.ts
  function computeLineFromHandles(x1, y1, x2, y2) {
    const dx = Math.abs(x2 - x1) < 1e-4 ? 1e-4 : x2 - x1;
    const slope = (y2 - y1) / dx;
    const intercept = y1 - slope * x1;
    return { slope, intercept };
  }
  function computeOLS(points) {
    const clean = points.filter((p) => !p.isOutlier);
    const n = clean.length;
    if (n < 2) return { slope: 0, intercept: 0 };
    let sumX = 0;
    let sumY = 0;
    for (const p of clean) {
      sumX += p.x;
      sumY += p.y;
    }
    const meanX = sumX / n;
    const meanY = sumY / n;
    let num = 0;
    let den = 0;
    for (const p of clean) {
      const dx = p.x - meanX;
      num += dx * (p.y - meanY);
      den += dx * dx;
    }
    const slope = den < 1e-6 ? 0 : num / den;
    const intercept = meanY - slope * meanX;
    return { slope, intercept };
  }
  function evaluateResiduals(points, x1, y1, x2, y2, yRange) {
    const { slope, intercept } = computeLineFromHandles(x1, y1, x2, y2);
    const ols = computeOLS(points);
    const clean = points.filter((p) => !p.isOutlier);
    let aboveCount = 0;
    let belowCount = 0;
    let onLineCount = 0;
    let sumSigned = 0;
    let sumSq = 0;
    let optSumSq = 0;
    const onLineEps = yRange * 0.012;
    for (const p of clean) {
      const pred = slope * p.x + intercept;
      const res = p.y - pred;
      sumSigned += res;
      sumSq += res * res;
      if (res > onLineEps) aboveCount++;
      else if (res < -onLineEps) belowCount++;
      else onLineCount++;
      const optPred = ols.slope * p.x + ols.intercept;
      const optRes = p.y - optPred;
      optSumSq += optRes * optRes;
    }
    const n = Math.max(1, clean.length);
    const rmse = Math.sqrt(sumSq / n);
    const optimalRmse = Math.sqrt(optSumSq / n);
    const meanSignedResidual = sumSigned / n;
    const excessRmse = Math.max(0, rmse - optimalRmse);
    const normError = excessRmse / (yRange * 0.22);
    const fitScore = Math.max(0, Math.min(100, Math.round(100 * Math.exp(-normError * normError * 2.2))));
    const splitDiff = Math.abs(aboveCount - belowCount);
    const isBalanced = fitScore >= 78 && splitDiff <= Math.max(3, Math.ceil(n * 0.35)) && Math.abs(meanSignedResidual) <= yRange * 0.065;
    return {
      slope,
      intercept,
      aboveCount,
      belowCount,
      onLineCount,
      meanSignedResidual,
      rmse,
      optimalSlope: ols.slope,
      optimalIntercept: ols.intercept,
      optimalRmse,
      fitScore,
      isBalanced
    };
  }
  function formatEquation(slope, intercept) {
    const m = Math.abs(slope) < 5e-3 ? 0 : slope;
    const b = Math.abs(intercept) < 0.05 ? 0 : intercept;
    const mStr = Math.abs(m) >= 10 ? m.toFixed(1) : m.toFixed(2);
    const bAbs = Math.abs(b).toFixed(1);
    const sign = b >= 0 ? "+" : "\u2212";
    return `y = ${mStr}x ${sign} ${bAbs}`;
  }

  // src/systems/renderer.ts
  var DashboardRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    waves = [];
    packets = [];
    plotRect = { x: 80, y: 90, w: 680, h: 480 };
    sidePanelReservedW = 360;
    topReservedH = 74;
    bottomReservedH = 28;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.initPackets();
      this.resize();
    }
    initPackets() {
      this.packets = [];
      for (let i = 0; i < 24; i++) {
        const horiz = i % 2 === 0;
        this.packets.push({
          x: Math.random() * 1400,
          y: Math.random() * 800,
          vx: horiz ? (18 + Math.random() * 28) * (Math.random() < 0.5 ? 1 : -1) : 0,
          vy: horiz ? 0 : (18 + Math.random() * 28) * (Math.random() < 0.5 ? 1 : -1),
          size: 1.5 + Math.random() * 1.8,
          alpha: 0.16 + Math.random() * 0.25
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect.width || window.innerWidth));
      this.height = Math.max(240, Math.floor(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.computePlotRect();
    }
    setReservedInsets(sidePanelW, topH, bottomH) {
      this.sidePanelReservedW = sidePanelW;
      this.topReservedH = topH;
      this.bottomReservedH = bottomH;
      this.computePlotRect();
    }
    computePlotRect() {
      const isCompact = this.width < 760;
      const availW = isCompact ? this.width - 24 : Math.max(280, this.width - this.sidePanelReservedW - 28);
      const padLeft = isCompact ? 56 : 74;
      const padRight = 28;
      const padTop = this.topReservedH + (isCompact ? 18 : 30);
      const padBottom = isCompact ? Math.max(210, this.height * 0.44) : this.bottomReservedH + 58;
      const w = Math.max(200, availW - padLeft - padRight);
      const h = Math.max(150, this.height - padTop - padBottom);
      this.plotRect = {
        x: padLeft,
        y: padTop,
        w,
        h
      };
    }
    getPlotRect() {
      return this.plotRect;
    }
    triggerEnergyWave(nx = 0.5, ny = 0.5, color = "#22f3ff") {
      const x = nx <= 1 ? nx * this.width : nx;
      const y = ny <= 1 ? ny * this.height : ny;
      const maxRadius = Math.hypot(this.width, this.height) * 1.05;
      this.waves.push({ x, y, radius: 12, maxRadius, alpha: 0.95, color });
      this.waves.push({ x, y, radius: -55, maxRadius, alpha: 0.6, color: "#5eead4" });
    }
    update(dt) {
      this.time += dt;
      const grid = 44;
      for (const p of this.packets) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < -20) {
          p.x = this.width + 20;
          p.y = Math.round(Math.random() * (this.height / grid)) * grid;
        } else if (p.x > this.width + 20) {
          p.x = -20;
          p.y = Math.round(Math.random() * (this.height / grid)) * grid;
        }
        if (p.y < -20) {
          p.y = this.height + 20;
          p.x = Math.round(Math.random() * (this.width / grid)) * grid;
        } else if (p.y > this.height + 20) {
          p.y = -20;
          p.x = Math.round(Math.random() * (this.width / grid)) * grid;
        }
      }
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const w = this.waves[i];
        w.radius += 620 * dt;
        if (w.radius > 0) {
          w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
        }
        if (w.radius >= w.maxRadius) {
          this.waves.splice(i, 1);
        }
      }
    }
    render(mode, hubState, scatterState) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawDeepTealGrid(ctx);
      if (mode === "title" || mode === "hub") {
        this.drawHubNetwork(ctx, hubState, mode === "title");
      } else if (mode === "scatter" && scatterState) {
        this.drawScatterStudio(ctx, scatterState);
      }
      this.drawEnergyWaves(ctx);
      ctx.restore();
    }
    drawDeepTealGrid(ctx) {
      const w = this.width;
      const h = this.height;
      const grad = ctx.createRadialGradient(w * 0.42, h * 0.38, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      grad.addColorStop(0, "#0b3d47");
      grad.addColorStop(0.52, "#062830");
      grad.addColorStop(1, "#03161c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const grid = 44;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(45, 212, 191, 0.075)";
      ctx.beginPath();
      for (let x = 0; x <= w; x += grid) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += grid) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(34, 243, 255, 0.11)";
      ctx.beginPath();
      for (let x = 0; x <= w; x += grid * 4) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += grid * 4) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      if (this.waves.length > 0) {
        for (const wave of this.waves) {
          if (wave.radius <= 0) continue;
          const band = 54;
          const startX = Math.max(0, Math.floor((wave.x - wave.radius - band) / grid) * grid);
          const endX = Math.min(w, Math.ceil((wave.x + wave.radius + band) / grid) * grid);
          const startY = Math.max(0, Math.floor((wave.y - wave.radius - band) / grid) * grid);
          const endY = Math.min(h, Math.ceil((wave.y + wave.radius + band) / grid) * grid);
          for (let gx = startX; gx <= endX; gx += grid) {
            for (let gy = startY; gy <= endY; gy += grid) {
              const dist = Math.hypot(gx - wave.x, gy - wave.y);
              const delta = Math.abs(dist - wave.radius);
              if (delta < band) {
                const intensity = (1 - delta / band) * wave.alpha;
                ctx.fillStyle = `rgba(34, 243, 255, ${(intensity * 0.72).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(gx, gy, 2.2 + intensity * 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      }
      for (const p of this.packets) {
        ctx.fillStyle = `rgba(94, 234, 212, ${p.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawEnergyWaves(ctx) {
      for (const wave of this.waves) {
        if (wave.radius <= 0) continue;
        ctx.save();
        ctx.strokeStyle = wave.color;
        ctx.globalAlpha = wave.alpha * 0.82;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = "#22f3ff";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = wave.alpha * 0.25;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, Math.max(2, wave.radius - 8), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    getHubNodeScreenPos(idx) {
      const mod = MODULES[idx];
      const isNarrow = this.width < 700;
      const topPad = isNarrow ? 76 : 92;
      const bottomPad = isNarrow ? 66 : 96;
      const usableW = this.width - 72;
      const usableH = Math.max(200, this.height - topPad - bottomPad);
      return {
        x: 36 + mod.hubPos.x * usableW,
        y: topPad + mod.hubPos.y * usableH
      };
    }
    drawHubNetwork(ctx, state, isTitleBg) {
      const positions = MODULES.map((_, i) => this.getHubNodeScreenPos(i));
      for (const [a, b] of HUB_LINKS) {
        const pa = positions[a];
        const pb = positions[b];
        const poweredA = state.completedIds.has(MODULES[a].id);
        const poweredB = state.completedIds.has(MODULES[b].id);
        const bothPowered = poweredA && poweredB;
        const eitherPowered = poweredA || poweredB;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineWidth = bothPowered ? 3.5 : eitherPowered ? 2.4 : 1.6;
        ctx.strokeStyle = bothPowered ? "rgba(34, 243, 255, 0.85)" : eitherPowered ? "rgba(45, 212, 191, 0.45)" : "rgba(94, 234, 212, 0.16)";
        if (bothPowered) {
          ctx.shadowColor = "#22f3ff";
          ctx.shadowBlur = 12;
        }
        ctx.stroke();
        if (eitherPowered || isTitleBg) {
          const speed = bothPowered ? 0.48 : 0.24;
          const t = (this.time * speed + (a * 0.27 + b * 0.19)) % 1;
          const px = pa.x + (pb.x - pa.x) * t;
          const py = pa.y + (pb.y - pa.y) * t;
          ctx.fillStyle = bothPowered ? "#67f9ff" : "rgba(94, 234, 212, 0.55)";
          ctx.shadowColor = "#22f3ff";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, bothPowered ? 4.2 : 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (!state.showNodes) return;
      const nodeRadius = this.width < 760 ? 28 : 36;
      MODULES.forEach((mod, idx) => {
        const pos = positions[idx];
        const isDone = state.completedIds.has(mod.id);
        const isHovered = state.hoveredModuleId === mod.id;
        const isRecommended = state.recommendedModuleId === mod.id;
        ctx.save();
        if (isRecommended || isHovered) {
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
          ctx.strokeStyle = isDone ? "rgba(52, 211, 153, 0.65)" : "rgba(34, 243, 255, 0.72)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, nodeRadius + 8 + pulse * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (isDone) {
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.rotate(this.time * 0.55);
          ctx.setLineDash([7, 6]);
          ctx.strokeStyle = "rgba(34, 243, 255, 0.78)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, nodeRadius + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        const fillGrad = ctx.createRadialGradient(pos.x - 6, pos.y - 6, 4, pos.x, pos.y, nodeRadius);
        if (isDone) {
          fillGrad.addColorStop(0, "#166f7d");
          fillGrad.addColorStop(1, "#083a44");
        } else {
          fillGrad.addColorStop(0, "#0f4552");
          fillGrad.addColorStop(1, "#05222a");
        }
        ctx.fillStyle = fillGrad;
        ctx.shadowColor = isDone ? "#22f3ff" : isHovered ? "#38bdf8" : "rgba(0,0,0,0.5)";
        ctx.shadowBlur = isDone ? 22 : isHovered ? 16 : 8;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = isHovered ? 3 : 2.2;
        ctx.strokeStyle = isDone ? "#22f3ff" : isRecommended ? "#38bdf8" : "rgba(94, 234, 212, 0.45)";
        ctx.stroke();
        ctx.shadowBlur = 0;
        this.drawSectorIcon(ctx, mod.icon, pos.x, pos.y, nodeRadius * 0.48, isDone ? "#a5f3fc" : "#5eead4");
        if (!isTitleBg) {
          const labelY = pos.y + nodeRadius + 18;
          ctx.font = `700 ${this.width < 760 ? 12 : 13}px "Chakra Petch", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const titleW = ctx.measureText(mod.shortName).width;
          const plateW = Math.max(108, titleW + 22);
          const plateH = 38;
          ctx.fillStyle = "rgba(4, 24, 30, 0.88)";
          ctx.strokeStyle = isDone ? "rgba(34, 243, 255, 0.6)" : "rgba(94, 234, 212, 0.3)";
          ctx.lineWidth = 1.2;
          this.roundRect(ctx, pos.x - plateW / 2, labelY - 12, plateW, plateH, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e6fffa";
          ctx.fillText(mod.shortName, pos.x, labelY);
          ctx.font = `700 10px "Space Mono", monospace`;
          ctx.fillStyle = isDone ? "#34d399" : "#38bdf8";
          ctx.fillText(isDone ? "ONLINE \xB7 100%" : `SECTOR 0${mod.sectorNumber}`, pos.x, labelY + 15);
        }
        ctx.restore();
      });
    }
    drawSectorIcon(ctx, icon, cx, cy, r, color) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (icon === "solar") {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68);
          ctx.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98);
          ctx.stroke();
        }
      } else if (icon === "wind") {
        ctx.beginPath();
        ctx.moveTo(cx, cy + r * 0.15);
        ctx.lineTo(cx, cy + r * 0.95);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI * 2 / 3 - Math.PI / 2 + this.time * 0.8;
          ctx.beginPath();
          ctx.moveTo(cx, cy - r * 0.05);
          ctx.lineTo(cx + Math.cos(a) * r * 0.85, cy - r * 0.05 + Math.sin(a) * r * 0.85);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.05, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (icon === "battery") {
        ctx.strokeRect(cx - r * 0.55, cy - r * 0.65, r * 1.1, r * 1.35);
        ctx.fillRect(cx - r * 0.25, cy - r * 0.88, r * 0.5, r * 0.22);
        ctx.fillRect(cx - r * 0.36, cy + r * 0.05, r * 0.72, r * 0.45);
      } else if (icon === "survey") {
        ctx.strokeRect(cx - r * 0.75, cy - r * 0.65, r * 1.5, r * 1.3);
        ctx.beginPath();
        ctx.moveTo(cx, cy - r * 0.65);
        ctx.lineTo(cx, cy + r * 0.65);
        ctx.moveTo(cx - r * 0.75, cy);
        ctx.lineTo(cx + r * 0.75, cy);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.15, cy - r * 0.9);
        ctx.lineTo(cx - r * 0.45, cy + r * 0.08);
        ctx.lineTo(cx + r * 0.05, cy + r * 0.08);
        ctx.lineTo(cx - r * 0.2, cy + r * 0.9);
        ctx.lineTo(cx + r * 0.5, cy - r * 0.12);
        ctx.lineTo(cx, cy - r * 0.12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    hitTestHubNode(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const hitR = this.width < 760 ? 42 : 48;
      for (let i = 0; i < MODULES.length; i++) {
        const pos = this.getHubNodeScreenPos(i);
        if (Math.hypot(x - pos.x, y - pos.y) <= hitR) {
          return MODULES[i].id;
        }
      }
      return null;
    }
    // --- Scatter Plot Coordinate Transforms ---
    dataToScreen(mod, dx, dy) {
      const r = this.plotRect;
      const tx = (dx - mod.xMin) / (mod.xMax - mod.xMin);
      const ty = (dy - mod.yMin) / (mod.yMax - mod.yMin);
      return {
        x: r.x + tx * r.w,
        y: r.y + (1 - ty) * r.h
      };
    }
    screenToData(mod, sx, sy) {
      const r = this.plotRect;
      const tx = (sx - r.x) / r.w;
      const ty = 1 - (sy - r.y) / r.h;
      const x = mod.xMin + tx * (mod.xMax - mod.xMin);
      const y = mod.yMin + ty * (mod.yMax - mod.yMin);
      return {
        x: Math.max(mod.xMin, Math.min(mod.xMax, x)),
        y: Math.max(mod.yMin, Math.min(mod.yMax, y))
      };
    }
    hitTestHandle(state, clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const p1 = this.dataToScreen(state.module, state.handles.x1, state.handles.y1);
      const p2 = this.dataToScreen(state.module, state.handles.x2, state.handles.y2);
      const d1 = Math.hypot(sx - p1.x, sy - p1.y);
      const d2 = Math.hypot(sx - p2.x, sy - p2.y);
      const hitR = 34;
      if (d1 <= hitR && d1 <= d2) return 1;
      if (d2 <= hitR) return 2;
      return null;
    }
    hitTestScatterPoint(mod, clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      let best = null;
      let bestD = 26;
      for (const pt of mod.points) {
        const sp = this.dataToScreen(mod, pt.x, pt.y);
        const d = Math.hypot(sx - sp.x, sy - sp.y);
        if (d < bestD) {
          bestD = d;
          best = pt;
        }
      }
      return best;
    }
    drawScatterStudio(ctx, state) {
      const { module: mod, phase, flaggedIds, handles, residuals } = state;
      const r = this.plotRect;
      ctx.save();
      ctx.fillStyle = "rgba(4, 24, 30, 0.78)";
      ctx.strokeStyle = "rgba(34, 243, 255, 0.25)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, r.x - 56, r.y - 24, r.w + 76, r.h + 74, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(5, 32, 39, 0.85)";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = "rgba(165, 243, 252, 0.75)";
      for (let xv = mod.xMin; xv <= mod.xMax + 1e-3; xv += mod.xStep) {
        const sp = this.dataToScreen(mod, xv, mod.yMin);
        ctx.strokeStyle = "rgba(94, 234, 212, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sp.x, r.y);
        ctx.lineTo(sp.x, r.y + r.h);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(`${Math.round(xv)}`, sp.x, r.y + r.h + 8);
      }
      for (let yv = mod.yMin; yv <= mod.yMax + 1e-3; yv += mod.yStep) {
        const sp = this.dataToScreen(mod, mod.xMin, yv);
        ctx.strokeStyle = "rgba(94, 234, 212, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(r.x, sp.y);
        ctx.lineTo(r.x + r.w, sp.y);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${Math.round(yv)}`, r.x - 10, sp.y);
      }
      ctx.strokeStyle = "rgba(94, 234, 212, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x, r.y + r.h);
      ctx.lineTo(r.x + r.w, r.y + r.h);
      ctx.stroke();
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#a5f3fc";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(`${mod.xLabel} (${mod.xUnit})`, r.x + r.w / 2, r.y + r.h + 28);
      ctx.save();
      ctx.translate(r.x - 42, r.y + r.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${mod.yLabel} (${mod.yUnit})`, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.clip();
      if (phase === "forecast") {
        const targetScreenX = this.dataToScreen(mod, mod.forecast.targetX, mod.yMin).x;
        const bandHalfW = Math.max(16, r.w * 0.032);
        const bandGrad = ctx.createLinearGradient(targetScreenX - bandHalfW, 0, targetScreenX + bandHalfW, 0);
        bandGrad.addColorStop(0, "rgba(34, 243, 255, 0.02)");
        bandGrad.addColorStop(0.5, "rgba(34, 243, 255, 0.24)");
        bandGrad.addColorStop(1, "rgba(34, 243, 255, 0.02)");
        ctx.fillStyle = bandGrad;
        ctx.fillRect(targetScreenX - bandHalfW, r.y, bandHalfW * 2, r.h);
        ctx.strokeStyle = "rgba(34, 243, 255, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(targetScreenX, r.y);
        ctx.lineTo(targetScreenX, r.y + r.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (mod.curveFn && phase === "forecast") {
        this.drawNonlinearBand(ctx, mod);
      }
      if (!mod.curveFn && (phase === "trendline" || phase === "forecast") && residuals) {
        this.drawLinearTrendlineAndResiduals(ctx, state, residuals);
      }
      if (phase === "forecast") {
        const predY = mod.curveFn ? mod.curveFn(mod.forecast.targetX) : residuals ? residuals.slope * mod.forecast.targetX + residuals.intercept : mod.forecast.expectedY;
        const clampedY = Math.max(mod.yMin, Math.min(mod.yMax, predY));
        const ip = this.dataToScreen(mod, mod.forecast.targetX, clampedY);
        ctx.strokeStyle = "rgba(103, 249, 255, 0.65)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(r.x, ip.y);
        ctx.lineTo(ip.x, ip.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        ctx.fillStyle = "#22f3ff";
        ctx.shadowColor = "#22f3ff";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(ip.x, ip.y, 6.5 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      for (const pt of mod.points) {
        const sp = this.dataToScreen(mod, pt.x, pt.y);
        const isFlagged = flaggedIds.has(pt.id);
        const isHovered = state.hoveredPointId === pt.id;
        ctx.save();
        if (isFlagged) {
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
          ctx.strokeStyle = "#ff9f43";
          ctx.lineWidth = 2.2;
          ctx.shadowColor = "#ff9f43";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 12 + pulse * 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#ff6b6b";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.font = '700 10px "Space Mono", monospace';
          ctx.fillStyle = "#ffd166";
          ctx.textAlign = "center";
          ctx.fillText("OUTLIER", sp.x, sp.y - 18);
        } else {
          if (isHovered && phase === "outliers") {
            ctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.shadowColor = "#22f3ff";
          ctx.shadowBlur = isHovered ? 16 : 10;
          ctx.fillStyle = isHovered ? "#ffffff" : "#38f5ff";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, isHovered ? 6.8 : 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#e0fffe";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
      if (phase === "forecast") {
        const targetScreenX = this.dataToScreen(mod, mod.forecast.targetX, mod.yMin).x;
        const badgeText = `FORECAST x = ${mod.forecast.targetX}${mod.xUnit}`;
        ctx.font = '700 11px "Space Mono", monospace';
        const bw = ctx.measureText(badgeText).width + 16;
        const bx = Math.max(r.x, Math.min(r.x + r.w - bw, targetScreenX - bw / 2));
        const by = r.y - 20;
        ctx.fillStyle = "#083a47";
        ctx.strokeStyle = "#22f3ff";
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, bx, by, bw, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#67f9ff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, bx + bw / 2, by + 10);
      }
      if (!mod.curveFn && phase === "trendline") {
        this.drawTrendlineHandle(ctx, mod, handles.x1, handles.y1, "A", state.activeHandle === 1, state.hoveredHandle === 1);
        this.drawTrendlineHandle(ctx, mod, handles.x2, handles.y2, "B", state.activeHandle === 2, state.hoveredHandle === 2);
      }
      if (state.hoveredPointId !== null) {
        const pt = mod.points.find((p) => p.id === state.hoveredPointId);
        if (pt) {
          const sp = this.dataToScreen(mod, pt.x, pt.y);
          const label = `(${pt.x}${mod.xUnit}, ${pt.y}${mod.yUnit})`;
          ctx.font = '700 11px "Space Mono", monospace';
          const tw = ctx.measureText(label).width + 14;
          const tx = Math.max(r.x + 4, Math.min(r.x + r.w - tw - 4, sp.x - tw / 2));
          const ty = sp.y > r.y + 36 ? sp.y - 34 : sp.y + 16;
          ctx.fillStyle = "rgba(4, 22, 28, 0.94)";
          ctx.strokeStyle = "rgba(34, 243, 255, 0.6)";
          ctx.lineWidth = 1;
          this.roundRect(ctx, tx, ty, tw, 22, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e0fffe";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, tx + tw / 2, ty + 11);
        }
      }
      ctx.restore();
    }
    drawNonlinearBand(ctx, mod) {
      if (!mod.curveFn) return;
      const steps = 48;
      const bandOffset = (mod.yMax - mod.yMin) * 0.065;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = mod.xMin + (mod.xMax - mod.xMin) * i / steps;
        const y = mod.curveFn(x) + bandOffset;
        const sp = this.dataToScreen(mod, x, y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      for (let i = steps; i >= 0; i--) {
        const x = mod.xMin + (mod.xMax - mod.xMin) * i / steps;
        const y = mod.curveFn(x) - bandOffset;
        const sp = this.dataToScreen(mod, x, y);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(34, 243, 255, 0.16)";
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = mod.xMin + (mod.xMax - mod.xMin) * i / steps;
        const y = mod.curveFn(x);
        const sp = this.dataToScreen(mod, x, y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.strokeStyle = "#22f3ff";
      ctx.lineWidth = 2.8;
      ctx.shadowColor = "#22f3ff";
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.restore();
    }
    drawLinearTrendlineAndResiduals(ctx, state, residuals) {
      const mod = state.module;
      const { slope, intercept, isBalanced } = residuals;
      for (const pt of mod.points) {
        if (pt.isOutlier || state.flaggedIds.has(pt.id)) continue;
        const predY = slope * pt.x + intercept;
        const spPt = this.dataToScreen(mod, pt.x, pt.y);
        const spLine = this.dataToScreen(mod, pt.x, predY);
        const isAbove = pt.y > predY;
        ctx.save();
        ctx.strokeStyle = isAbove ? "rgba(251, 191, 36, 0.65)" : "rgba(52, 211, 153, 0.65)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(spPt.x, spPt.y);
        ctx.lineTo(spLine.x, spLine.y);
        ctx.stroke();
        ctx.restore();
      }
      const yStart = slope * mod.xMin + intercept;
      const yEnd = slope * mod.xMax + intercept;
      const pStart = this.dataToScreen(mod, mod.xMin, yStart);
      const pEnd = this.dataToScreen(mod, mod.xMax, yEnd);
      const bandPx = 16;
      ctx.save();
      ctx.fillStyle = isBalanced ? "rgba(34, 243, 255, 0.14)" : "rgba(56, 189, 248, 0.09)";
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y - bandPx);
      ctx.lineTo(pEnd.x, pEnd.y - bandPx);
      ctx.lineTo(pEnd.x, pEnd.y + bandPx);
      ctx.lineTo(pStart.x, pStart.y + bandPx);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isBalanced ? "#22f3ff" : "#38bdf8";
      ctx.lineWidth = isBalanced ? 3.2 : 2.6;
      ctx.shadowColor = isBalanced ? "#22f3ff" : "#38bdf8";
      ctx.shadowBlur = isBalanced ? 16 : 8;
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
      ctx.restore();
    }
    drawTrendlineHandle(ctx, mod, dx, dy, label, isActive, isHovered) {
      const sp = this.dataToScreen(mod, dx, dy);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);
      const r = isActive ? 16 : isHovered ? 15 : 13;
      ctx.save();
      ctx.strokeStyle = isActive ? "#67f9ff" : "rgba(34, 243, 255, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r + 6 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isActive ? "#22f3ff" : "#083a47";
      ctx.strokeStyle = "#67f9ff";
      ctx.lineWidth = 2.6;
      ctx.shadowColor = "#22f3ff";
      ctx.shadowBlur = isActive ? 22 : 14;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = isActive ? "#03161c" : "#e0fffe";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, sp.x, sp.y + 0.5);
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, radius) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
    }
  };

  // src/main.ts
  var SAVE_KEY = "solar_trendline_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedModules: [],
    highScore: 0,
    totalScore: 0,
    moduleBestScores: {}
  };
  var SolarTrendlineGame = class {
    canvas;
    renderer;
    sound;
    // Game & progression state
    screen = "title";
    view = "title";
    save = structuredClone(DEFAULT_SAVE);
    completedIds = /* @__PURE__ */ new Set();
    score = 0;
    lives = 3;
    paused = false;
    // Hub interaction state
    hoveredHubId = null;
    // Active module state
    activeModule = null;
    scatterPhase = "classify";
    tablePhase = "table_fill";
    flaggedOutliers = /* @__PURE__ */ new Set();
    handles = { x1: 10, y1: 40, x2: 90, y2: 60 };
    activeHandle = null;
    hoveredHandle = null;
    hoveredPointId = null;
    residuals = null;
    moduleMistakes = 0;
    forecastSubmittedY = null;
    forecastCorrect = false;
    lastCompletedSummary = "";
    lastCompletedPoints = 0;
    // Loop timing
    lastTs = 0;
    rafId = 0;
    tickAccumulator = 0;
    // DOM Elements
    elTopHud;
    elBtnHub;
    elHudSector;
    elPowerFill;
    elPowerCount;
    elHudScore;
    elBtnMute;
    elTitleOverlay;
    elBtnStart;
    elHubDock;
    elHubStatus;
    elBtnNextMod;
    elHubStrip;
    elScatterPanel;
    elScatterTag;
    elScatterTitle;
    elScatterSteps;
    elScatterBody;
    elScatterFeedback;
    elTableStudio;
    elTableTag;
    elTableTitle;
    elTableBrief;
    elTableModeBadge;
    elRawTableWrap;
    elFreqTableHeading;
    elFreqTableWrap;
    elBtnCheckTable;
    elBtnHintTable;
    elTableInsightBox;
    elTableFeedback;
    elCompleteModal;
    elCompleteTitle;
    elCompleteSummary;
    elCompletePoints;
    elCompleteGrid;
    elBtnCompleteNext;
    elBtnCompleteHub;
    constructor() {
      this.canvas = document.getElementById("dashboard-canvas");
      this.renderer = new DashboardRenderer(this.canvas);
      this.sound = new SoundController();
      this.bindDom();
      this.bindEvents();
      this.registerWindowHandle();
    }
    async init() {
      await Promise.all([
        document.fonts?.ready.catch(() => void 0),
        this.sound.preload().catch(() => void 0),
        this.hydrateSave()
      ]);
      this.updateMuteButton();
      this.updateTopHud();
      this.renderHubStrip();
      this.handleResize();
      registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
      this.lastTs = performance.now();
      this.loop(this.lastTs);
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          const validIds = new Set(MODULES.map((m) => m.id));
          const completed = Array.isArray(loaded.completedModules) ? loaded.completedModules.filter((id) => typeof id === "string" && validIds.has(id)) : [];
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...loaded,
            completedModules: completed,
            highScore: Number.isFinite(loaded.highScore) ? loaded.highScore : 0,
            totalScore: Number.isFinite(loaded.totalScore) ? loaded.totalScore : 0,
            moduleBestScores: loaded.moduleBestScores && typeof loaded.moduleBestScores === "object" ? loaded.moduleBestScores : {}
          };
          this.completedIds = new Set(completed);
          this.score = this.save.totalScore;
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        completedModules: Array.from(this.completedIds),
        highScore: Math.max(this.save.highScore, this.score),
        totalScore: this.score,
        moduleBestScores: { ...this.save.moduleBestScores }
      };
    }
    persistSave() {
      this.save = this.buildSaveSnapshot();
      void saveState(SAVE_KEY, this.save).catch(() => void 0);
    }
    bindDom() {
      const q = (id) => document.getElementById(id);
      this.elTopHud = q("top-hud");
      this.elBtnHub = q("btn-hub");
      this.elHudSector = q("hud-sector-label");
      this.elPowerFill = q("power-fill");
      this.elPowerCount = q("power-count");
      this.elHudScore = q("hud-score");
      this.elBtnMute = q("btn-mute");
      this.elTitleOverlay = q("title-overlay");
      this.elBtnStart = q("btn-start");
      this.elHubDock = q("hub-dock");
      this.elHubStatus = q("hub-status-text");
      this.elBtnNextMod = q("btn-next-module");
      this.elHubStrip = q("hub-module-strip");
      this.elScatterPanel = q("scatter-panel");
      this.elScatterTag = q("scatter-sector-tag");
      this.elScatterTitle = q("scatter-title");
      this.elScatterSteps = q("scatter-steps");
      this.elScatterBody = q("scatter-body");
      this.elScatterFeedback = q("scatter-feedback");
      this.elTableStudio = q("table-studio");
      this.elTableTag = q("table-sector-tag");
      this.elTableTitle = q("table-title");
      this.elTableBrief = q("table-brief");
      this.elTableModeBadge = q("table-mode-badge");
      this.elRawTableWrap = q("raw-table-wrap");
      this.elFreqTableHeading = q("freq-table-heading");
      this.elFreqTableWrap = q("freq-table-wrap");
      this.elBtnCheckTable = q("btn-check-table");
      this.elBtnHintTable = q("btn-hint-table");
      this.elTableInsightBox = q("table-insight-box");
      this.elTableFeedback = q("table-feedback");
      this.elCompleteModal = q("complete-modal");
      this.elCompleteTitle = q("complete-title");
      this.elCompleteSummary = q("complete-summary");
      this.elCompletePoints = q("complete-points");
      this.elCompleteGrid = q("complete-grid");
      this.elBtnCompleteNext = q("btn-complete-next");
      this.elBtnCompleteHub = q("btn-complete-hub");
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      this.elBtnStart.addEventListener("click", () => this.startGame());
      this.elBtnHub.addEventListener("click", () => {
        this.sound.play("pop");
        this.openHub();
      });
      this.elBtnMute.addEventListener("click", () => {
        this.sound.toggleMute();
        this.updateMuteButton();
      });
      this.elBtnNextMod.addEventListener("click", () => {
        const next = this.getRecommendedModule();
        this.openModule(next.id);
      });
      this.elBtnCompleteNext.addEventListener("click", () => {
        const next = this.getRecommendedModule();
        this.openModule(next.id);
      });
      this.elBtnCompleteHub.addEventListener("click", () => {
        this.sound.play("pop");
        this.openHub();
      });
      this.elBtnCheckTable.addEventListener("click", () => this.verifyTwoWayTable());
      this.elBtnHintTable.addEventListener("click", () => this.showTableHint());
      this.canvas.addEventListener("pointerdown", (e) => this.onCanvasPointerDown(e));
      window.addEventListener("pointermove", (e) => this.onCanvasPointerMove(e));
      window.addEventListener("pointerup", () => this.onCanvasPointerUp());
      window.addEventListener("pointercancel", () => this.onCanvasPointerUp());
      window.addEventListener("keydown", (e) => {
        if (this.view === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame();
        } else if (e.key === "Escape" && (this.view === "scatter" || this.view === "table")) {
          this.openHub();
        }
      });
    }
    handleResize() {
      this.renderer.resize();
      const sideW = window.innerWidth < 760 ? 0 : window.innerWidth < 920 ? 316 : 368;
      const topH = window.innerHeight < 450 ? 54 : 72;
      this.renderer.setReservedInsets(sideW, topH, 24);
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            lives: self.lives,
            completedCount: self.completedIds.size,
            totalModules: MODULES.length,
            activeModuleId: self.activeModule?.id ?? null,
            phase: self.view === "scatter" ? self.scatterPhase : self.view === "table" ? self.tablePhase : null,
            player: {
              activeSector: self.activeModule?.sectorNumber ?? 0,
              gridPowerPct: Math.round(self.completedIds.size / MODULES.length * 100)
            }
          };
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.renderer.update(dt);
          }
          this.renderFrame();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startGame: () => this.startGame(),
        openModule: (id) => this.openModule(id),
        triggerPulse: () => this.renderer.triggerEnergyWave(0.5, 0.5)
      };
    }
    getRecommendedModule() {
      const firstIncomplete = MODULES.find((m) => !this.completedIds.has(m.id));
      return firstIncomplete ?? MODULES[0];
    }
    startGame() {
      this.sound.unlockAndStartBgm();
      this.sound.play("pop");
      this.screen = "playing";
      this.renderer.triggerEnergyWave(0.5, 0.5);
      this.openHub();
    }
    openHub() {
      this.view = "hub";
      this.activeModule = null;
      this.screen = "playing";
      this.elTitleOverlay.classList.add("hidden");
      this.elScatterPanel.classList.add("hidden");
      this.elTableStudio.classList.add("hidden");
      this.elCompleteModal.classList.add("hidden");
      this.elTopHud.classList.remove("hidden");
      this.elBtnHub.classList.add("hidden");
      this.elHubDock.classList.remove("hidden");
      this.elHudSector.textContent = "MICROGRID HUB";
      this.updateTopHud();
      this.renderHubStrip();
    }
    openModule(moduleId) {
      const mod = MODULES.find((m) => m.id === moduleId);
      if (!mod) return;
      this.sound.unlockAndStartBgm();
      this.sound.play("pop");
      this.activeModule = mod;
      this.screen = "playing";
      this.moduleMistakes = 0;
      this.elTitleOverlay.classList.add("hidden");
      this.elHubDock.classList.add("hidden");
      this.elCompleteModal.classList.add("hidden");
      this.elTopHud.classList.remove("hidden");
      this.elBtnHub.classList.remove("hidden");
      this.elHudSector.textContent = mod.sectorTag;
      if (mod.kind === "scatter") {
        this.view = "scatter";
        this.elTableStudio.classList.add("hidden");
        this.elScatterPanel.classList.remove("hidden");
        this.initScatterModule(mod);
      } else {
        this.view = "table";
        this.elScatterPanel.classList.add("hidden");
        this.elTableStudio.classList.remove("hidden");
        this.initTableModule(mod);
      }
      this.handleResize();
      this.updateTopHud();
    }
    updateMuteButton() {
      this.elBtnMute.textContent = this.sound.isMuted() ? "SFX OFF" : "SFX ON";
    }
    updateTopHud() {
      const pct = Math.round(this.completedIds.size / MODULES.length * 100);
      this.elPowerFill.style.width = `${pct}%`;
      this.elPowerCount.textContent = `${this.completedIds.size}/${MODULES.length}`;
      this.elHudScore.textContent = `${this.score}`;
    }
    renderHubStrip() {
      const rec = this.getRecommendedModule();
      const allDone = this.completedIds.size >= MODULES.length;
      this.elBtnNextMod.textContent = allDone ? "REPLAY SECTOR 01" : `LAUNCH SECTOR 0${rec.sectorNumber}`;
      this.elHubStatus.textContent = allDone ? "All 5 clean-energy microgrid sectors are online! Replay any module to improve your forecast score." : `Select any glowing microgrid node or launch ${rec.shortName}.`;
      this.elHubStrip.innerHTML = "";
      for (const mod of MODULES) {
        const done = this.completedIds.has(mod.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `module-pill${done ? " done" : ""}${mod.id === rec.id && !allDone ? " recommended" : ""}`;
        btn.innerHTML = `
        <span class="pill-num">${done ? "\u25CF ONLINE" : `SECTOR 0${mod.sectorNumber}`}</span>
        <span class="pill-name">${mod.shortName}</span>
        <span class="pill-type">${mod.kind === "scatter" ? "Scatter & Trendline" : "Two-Way Table"}</span>
      `;
        btn.addEventListener("click", () => this.openModule(mod.id));
        this.elHubStrip.appendChild(btn);
      }
    }
    // =========================================================================
    // SCATTER PLOT & TRENDLINE-FITTING STUDIO
    // =========================================================================
    initScatterModule(mod) {
      this.scatterPhase = "classify";
      this.flaggedOutliers.clear();
      this.handles = { ...mod.initialHandles };
      this.activeHandle = null;
      this.hoveredHandle = null;
      this.hoveredPointId = null;
      this.forecastSubmittedY = null;
      this.forecastCorrect = false;
      this.recalcResiduals(mod);
      this.elScatterTag.textContent = mod.sectorTag;
      this.elScatterTitle.textContent = mod.title;
      this.hideFeedback(this.elScatterFeedback);
      this.renderScatterSidePanel(mod);
    }
    recalcResiduals(mod) {
      this.residuals = evaluateResiduals(
        mod.points,
        this.handles.x1,
        this.handles.y1,
        this.handles.x2,
        this.handles.y2,
        mod.yMax - mod.yMin
      );
    }
    renderScatterStepPills(mod) {
      const steps = mod.curveFn ? [
        { id: "classify", label: "1. Pattern" },
        { id: "outliers", label: "2. Outliers" },
        { id: "forecast", label: "3. Forecast" }
      ] : [
        { id: "classify", label: "1. Pattern" },
        { id: "outliers", label: "2. Outliers" },
        { id: "trendline", label: "3. Trendline" },
        { id: "forecast", label: "4. Forecast" }
      ];
      const currentIdx = steps.findIndex((s) => s.id === this.scatterPhase);
      this.elScatterSteps.innerHTML = steps.map((s, idx) => {
        const cls = idx < currentIdx ? "done" : idx === currentIdx ? "active" : "";
        return `<span class="step-pill ${cls}">${s.label}</span>`;
      }).join("");
    }
    renderScatterSidePanel(mod) {
      this.renderScatterStepPills(mod);
      this.elScatterBody.innerHTML = "";
      if (this.scatterPhase === "classify") {
        const guide = document.createElement("p");
        guide.className = "phase-guide";
        guide.textContent = `Inspect the scatter plot (${mod.yLabel} vs. ${mod.xLabel}). What type of association do the points show?`;
        this.elScatterBody.appendChild(guide);
        const grid = document.createElement("div");
        grid.className = "choice-grid";
        const opts = [
          { id: "positive", label: "Positive Linear" },
          { id: "negative", label: "Negative Linear" },
          { id: "nonlinear", label: "Nonlinear Curve" },
          { id: "none", label: "No Association" }
        ];
        for (const opt of opts) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.textContent = opt.label;
          btn.addEventListener("click", () => this.handleAssociationChoice(mod, opt.id, btn));
          grid.appendChild(btn);
        }
        this.elScatterBody.appendChild(grid);
        return;
      }
      if (this.scatterPhase === "outliers") {
        const totalOutliers = mod.points.filter((p) => p.isOutlier).length;
        const guide = document.createElement("p");
        guide.className = "phase-guide";
        guide.textContent = `Tap or click ${totalOutliers === 1 ? "the 1 outlier point" : `the ${totalOutliers} outlier points`} lying far from the main cluster to flag ${totalOutliers === 1 ? "it" : "them"}.`;
        this.elScatterBody.appendChild(guide);
        const box = document.createElement("div");
        box.className = "telemetry-box";
        box.innerHTML = `
        <div class="fit-row">
          <span>OUTLIERS FLAGGED</span>
          <span id="outlier-count-val" class="mono-val" style="color: var(--amber)">${this.flaggedOutliers.size} / ${totalOutliers}</span>
        </div>
        <p class="phase-sub">Flagged outliers are excluded when fitting the trendline so sensor spikes don't skew your forecast.</p>
      `;
        this.elScatterBody.appendChild(box);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-primary";
        btn.textContent = "CONFIRM OUTLIERS";
        btn.addEventListener("click", () => this.confirmOutliers(mod));
        this.elScatterBody.appendChild(btn);
        return;
      }
      if (this.scatterPhase === "trendline") {
        const guide = document.createElement("p");
        guide.className = "phase-guide";
        guide.textContent = "Drag the glowing cyan handles (A & B) to pivot the line of best fit until residuals balance evenly above and below the cluster.";
        this.elScatterBody.appendChild(guide);
        const box = document.createElement("div");
        box.className = "telemetry-box";
        box.innerHTML = `
        <div class="fit-row"><span>LIVE TRENDLINE EQUATION</span></div>
        <div id="live-equation" class="equation-readout">y = 0.00x + 0.0</div>
        <div class="balance-row">
          <span id="res-above" class="tag-above">\u25B2 Above: 0</span>
          <span id="res-below" class="tag-below">\u25BC Below: 0</span>
        </div>
        <div class="balance-bar">
          <div id="bar-above" class="balance-above" style="width: 50%"></div>
          <div id="bar-below" class="balance-below" style="width: 50%"></div>
        </div>
        <div class="fit-row">
          <span>FIT ACCURACY</span>
          <span id="fit-score-badge" class="fit-badge">0% \xB7 ADJUST LINE</span>
        </div>
      `;
        this.elScatterBody.appendChild(box);
        const btnLock = document.createElement("button");
        btnLock.id = "btn-lock-trendline";
        btnLock.type = "button";
        btnLock.className = "btn-primary";
        btnLock.textContent = "LOCK TRENDLINE";
        btnLock.addEventListener("click", () => this.lockTrendline(mod));
        this.elScatterBody.appendChild(btnLock);
        const btnReset = document.createElement("button");
        btnReset.type = "button";
        btnReset.className = "btn-ghost";
        btnReset.textContent = "RESET HANDLES";
        btnReset.addEventListener("click", () => {
          this.sound.play("pop");
          this.handles = { ...mod.initialHandles };
          this.recalcResiduals(mod);
          this.updateTrendlineTelemetry();
        });
        this.elScatterBody.appendChild(btnReset);
        this.updateTrendlineTelemetry();
        return;
      }
      if (this.scatterPhase === "forecast") {
        const modeTag = mod.forecast.mode === "interpolation" ? "INTERPOLATION FORECAST" : mod.forecast.mode === "extrapolation" ? "EXTRAPOLATION FORECAST" : "NONLINEAR CURVE FORECAST";
        const guide = document.createElement("p");
        guide.className = "phase-guide";
        guide.textContent = mod.forecast.prompt;
        this.elScatterBody.appendChild(guide);
        const eqText = !mod.curveFn && this.residuals ? formatEquation(this.residuals.slope, this.residuals.intercept) : `Peak Efficiency Band at x = ${mod.forecast.targetX}${mod.xUnit}`;
        const box = document.createElement("div");
        box.className = "telemetry-box";
        box.innerHTML = `
        <div class="fit-row"><span>${modeTag}</span></div>
        <div class="equation-readout">${eqText}</div>
        <p class="phase-sub">${mod.forecast.hint}</p>
      `;
        this.elScatterBody.appendChild(box);
        const choiceGrid = document.createElement("div");
        choiceGrid.className = "choice-grid";
        for (const val of mod.forecast.choices) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn mono-val";
          btn.textContent = `${val} ${mod.yUnit}`;
          btn.addEventListener("click", () => this.submitForecast(mod, val, btn));
          choiceGrid.appendChild(btn);
        }
        this.elScatterBody.appendChild(choiceGrid);
        const inputRow = document.createElement("div");
        inputRow.className = "forecast-input-row";
        const inp = document.createElement("input");
        inp.type = "number";
        inp.step = "any";
        inp.className = "num-input";
        inp.placeholder = `Or enter ${mod.yUnit}...`;
        inp.setAttribute("aria-label", `Forecast value in ${mod.yUnit}`);
        const unit = document.createElement("span");
        unit.className = "unit-tag";
        unit.textContent = mod.yUnit;
        const submitBtn = document.createElement("button");
        submitBtn.type = "button";
        submitBtn.className = "btn-primary";
        submitBtn.textContent = "SUBMIT";
        submitBtn.addEventListener("click", () => {
          const parsed = parseFloat(inp.value);
          if (Number.isFinite(parsed)) {
            this.submitForecast(mod, parsed);
          } else {
            this.showFeedback(this.elScatterFeedback, "warn", "Pick a forecast chip or enter a number.");
          }
        });
        inputRow.append(inp, unit, submitBtn);
        this.elScatterBody.appendChild(inputRow);
      }
    }
    handleAssociationChoice(mod, choice, btn) {
      if (choice === mod.association) {
        btn.classList.add("correct");
        this.sound.play("pulse_success");
        this.score += 60;
        this.updateTopHud();
        this.renderer.triggerEnergyWave(0.38, 0.5);
        this.showFeedback(this.elScatterFeedback, "ok", "Association classified! Moving to Outlier Scan.");
        this.scatterPhase = "outliers";
        this.renderScatterSidePanel(mod);
      } else {
        btn.classList.add("wrong");
        this.moduleMistakes++;
        this.sound.play("error");
        const hint = mod.association === "negative" ? "Look closely: as X increases, Y slopes downward." : mod.association === "positive" ? "Look closely: as X increases, Y climbs upward." : "Look closely: the points rise to a peak and then curve back down.";
        this.showFeedback(this.elScatterFeedback, "err", `Not quite. ${hint}`);
      }
    }
    confirmOutliers(mod) {
      const trueIds = new Set(mod.points.filter((p) => p.isOutlier).map((p) => p.id));
      let allCorrect = true;
      for (const id of trueIds) {
        if (!this.flaggedOutliers.has(id)) allCorrect = false;
      }
      for (const id of this.flaggedOutliers) {
        if (!trueIds.has(id)) allCorrect = false;
      }
      if (allCorrect) {
        this.sound.play("pulse_success");
        this.score += 70;
        this.updateTopHud();
        this.renderer.triggerEnergyWave(0.38, 0.5);
        if (mod.curveFn) {
          this.scatterPhase = "forecast";
          this.showFeedback(this.elScatterFeedback, "ok", "Outlier isolated! Inspect the curved efficiency band to forecast.");
        } else {
          this.scatterPhase = "trendline";
          this.showFeedback(this.elScatterFeedback, "ok", "Outliers isolated! Now drag handles A & B to fit the trendline.");
        }
        this.renderScatterSidePanel(mod);
      } else {
        this.moduleMistakes++;
        this.sound.play("error");
        this.showFeedback(
          this.elScatterFeedback,
          "warn",
          `Check your flags: there ${trueIds.size === 1 ? "is 1 clear outlier" : `are ${trueIds.size} clear outliers`} far off the main trend. Tap a point again to unflag it.`
        );
      }
    }
    updateTrendlineTelemetry() {
      if (!this.residuals) return;
      const eqEl = document.getElementById("live-equation");
      const aboveEl = document.getElementById("res-above");
      const belowEl = document.getElementById("res-below");
      const barAbove = document.getElementById("bar-above");
      const barBelow = document.getElementById("bar-below");
      const badgeEl = document.getElementById("fit-score-badge");
      if (eqEl) eqEl.textContent = formatEquation(this.residuals.slope, this.residuals.intercept);
      if (aboveEl) aboveEl.textContent = `\u25B2 Above: ${this.residuals.aboveCount}`;
      if (belowEl) belowEl.textContent = `\u25BC Below: ${this.residuals.belowCount}`;
      const total = Math.max(1, this.residuals.aboveCount + this.residuals.belowCount);
      const abovePct = Math.round(this.residuals.aboveCount / total * 100);
      if (barAbove) barAbove.style.width = `${abovePct}%`;
      if (barBelow) barBelow.style.width = `${100 - abovePct}%`;
      if (badgeEl) {
        if (this.residuals.isBalanced) {
          badgeEl.className = "fit-badge ready";
          badgeEl.textContent = `${this.residuals.fitScore}% \xB7 BALANCED!`;
        } else {
          badgeEl.className = "fit-badge";
          badgeEl.textContent = `${this.residuals.fitScore}% \xB7 KEEP BALANCING`;
        }
      }
    }
    lockTrendline(mod) {
      this.recalcResiduals(mod);
      if (!this.residuals) return;
      if (this.residuals.isBalanced) {
        this.sound.play("pulse_success");
        this.score += 100 + Math.round(this.residuals.fitScore * 0.5);
        this.updateTopHud();
        this.renderer.triggerEnergyWave(0.38, 0.5);
        this.scatterPhase = "forecast";
        this.showFeedback(this.elScatterFeedback, "ok", "Trendline locked! Now forecast output along the cyan band.");
        this.renderScatterSidePanel(mod);
      } else {
        this.moduleMistakes++;
        this.sound.play("error");
        const dir = this.residuals.aboveCount > this.residuals.belowCount + 2 ? "Too many points sit above your line \u2014 shift it upward." : this.residuals.belowCount > this.residuals.aboveCount + 2 ? "Too many points sit below your line \u2014 shift it downward." : "Pivot handles A & B to hug the main cluster more closely.";
        this.showFeedback(this.elScatterFeedback, "warn", `Residuals aren't balanced yet (${this.residuals.fitScore}%). ${dir}`);
      }
    }
    submitForecast(mod, value, btn) {
      const fittedExpected = !mod.curveFn && this.residuals ? this.residuals.slope * mod.forecast.targetX + this.residuals.intercept : mod.forecast.expectedY;
      const okByModel = Math.abs(value - mod.forecast.expectedY) <= mod.forecast.tolerance;
      const okByPlayerLine = Math.abs(value - fittedExpected) <= mod.forecast.tolerance;
      if (okByModel || okByPlayerLine) {
        if (btn) btn.classList.add("correct");
        this.forecastSubmittedY = value;
        this.forecastCorrect = true;
        this.sound.play("node_powerup");
        this.renderer.triggerEnergyWave(0.38, 0.5, "#22f3ff");
        const earned = Math.max(120, 220 - this.moduleMistakes * 20);
        this.completeActiveModule(
          mod,
          earned,
          `Forecast confirmed (${value}${mod.yUnit} at ${mod.forecast.targetX}${mod.xUnit}). ${mod.title} is now feeding clean power into the microgrid!`
        );
      } else {
        if (btn) btn.classList.add("wrong");
        this.moduleMistakes++;
        this.sound.play("error");
        this.showFeedback(
          this.elScatterFeedback,
          "err",
          `Not quite! Check where the glowing cyan line crosses x = ${mod.forecast.targetX}${mod.xUnit} on the vertical forecast band.`
        );
      }
    }
    // =========================================================================
    // TWO-WAY RELATIVE-FREQUENCY TABLE STUDIO
    // =========================================================================
    initTableModule(mod) {
      this.tablePhase = "table_fill";
      this.elTableTag.textContent = mod.sectorTag;
      this.elTableTitle.textContent = mod.title;
      this.elTableBrief.textContent = mod.brief;
      this.elTableModeBadge.textContent = mod.frequencyMode === "row" ? "ROW RELATIVE FREQUENCIES" : "COLUMN RELATIVE FREQUENCIES";
      this.elFreqTableHeading.textContent = mod.frequencyMode === "row" ? "2. ROW RELATIVE FREQUENCY (EACH ROW = 100%)" : "2. COLUMN RELATIVE FREQUENCY (EACH COLUMN = 100%)";
      this.elTableInsightBox.classList.add("hidden");
      this.elTableInsightBox.innerHTML = "";
      this.hideFeedback(this.elTableFeedback);
      this.elBtnCheckTable.disabled = false;
      const r0Tot = mod.counts[0][0] + mod.counts[0][1];
      const r1Tot = mod.counts[1][0] + mod.counts[1][1];
      const c0Tot = mod.counts[0][0] + mod.counts[1][0];
      const c1Tot = mod.counts[0][1] + mod.counts[1][1];
      const grand = r0Tot + r1Tot;
      this.elRawTableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${mod.rowHeaderTitle}</th>
            <th>${mod.colHeaders[0]}</th>
            <th>${mod.colHeaders[1]}</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="row-head">${mod.rowLabels[0]}</td>
            <td class="mono-val">${mod.counts[0][0]}</td>
            <td class="mono-val">${mod.counts[0][1]}</td>
            <td class="total-cell">${r0Tot}</td>
          </tr>
          <tr>
            <td class="row-head">${mod.rowLabels[1]}</td>
            <td class="mono-val">${mod.counts[1][0]}</td>
            <td class="mono-val">${mod.counts[1][1]}</td>
            <td class="total-cell">${r1Tot}</td>
          </tr>
          <tr>
            <td class="row-head">Total</td>
            <td class="total-cell">${c0Tot}</td>
            <td class="total-cell">${c1Tot}</td>
            <td class="total-cell">${grand}</td>
          </tr>
        </tbody>
      </table>
    `;
      const isRow = mod.frequencyMode === "row";
      const inputCell = (r, c) => `
      <td>
        <span class="freq-cell-wrap">
          <input class="freq-input" type="number" min="0" max="100" data-row="${r}" data-col="${c}" placeholder="?" aria-label="${mod.rowLabels[r]} ${mod.colHeaders[c]} percentage" />
          <span class="mono-val">%</span>
        </span>
      </td>
    `;
      this.elFreqTableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${mod.rowHeaderTitle}</th>
            <th>${mod.colHeaders[0]}</th>
            <th>${mod.colHeaders[1]}</th>
            ${isRow ? "<th>Row Total</th>" : ""}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="row-head">${mod.rowLabels[0]}</td>
            ${inputCell(0, 0)}
            ${inputCell(0, 1)}
            ${isRow ? '<td class="total-cell">100%</td>' : ""}
          </tr>
          <tr>
            <td class="row-head">${mod.rowLabels[1]}</td>
            ${inputCell(1, 0)}
            ${inputCell(1, 1)}
            ${isRow ? '<td class="total-cell">100%</td>' : ""}
          </tr>
          ${!isRow ? `<tr>
                   <td class="row-head">Col Total</td>
                   <td class="total-cell">100%</td>
                   <td class="total-cell">100%</td>
                 </tr>` : ""}
        </tbody>
      </table>
    `;
      const inputs = this.elFreqTableWrap.querySelectorAll(".freq-input");
      inputs.forEach((inp) => {
        inp.addEventListener("input", () => {
          inp.classList.remove("err", "ok");
          this.sound.play("tick", { volume: 0.45 });
        });
      });
    }
    showTableHint() {
      if (!this.activeModule || this.activeModule.kind !== "table") return;
      this.sound.play("pop");
      const first = this.activeModule.targets[0];
      const modeDesc = this.activeModule.frequencyMode === "row" ? "Divide each cell count by its ROW total, then multiply by 100." : "Divide each cell count by its COLUMN total, then multiply by 100.";
      this.showFeedback(this.elTableFeedback, "warn", `Formula: ${modeDesc} Example: ${first.formulaHint}`);
    }
    verifyTwoWayTable() {
      if (!this.activeModule || this.activeModule.kind !== "table") return;
      const mod = this.activeModule;
      let allCorrect = true;
      let firstHint = "";
      for (const target of mod.targets) {
        const inp = this.elFreqTableWrap.querySelector(
          `input[data-row="${target.row}"][data-col="${target.col}"]`
        );
        if (!inp) continue;
        const val = parseFloat(inp.value);
        if (Number.isFinite(val) && Math.abs(val - target.expectedPct) <= 1) {
          inp.classList.remove("err");
          inp.classList.add("ok");
        } else {
          inp.classList.remove("ok");
          inp.classList.add("err");
          allCorrect = false;
          if (!firstHint) firstHint = target.formulaHint;
        }
      }
      if (allCorrect) {
        this.sound.play("pulse_success");
        this.score += 140;
        this.updateTopHud();
        this.renderer.triggerEnergyWave(0.5, 0.5);
        this.elBtnCheckTable.disabled = true;
        this.tablePhase = "table_insight";
        this.showFeedback(this.elTableFeedback, "ok", "All relative frequencies locked! Answer the Grid Load Insight below.");
        this.renderTableInsight(mod);
      } else {
        this.moduleMistakes++;
        this.sound.play("error");
        this.showFeedback(this.elTableFeedback, "err", `Check highlighted cells. Hint: ${firstHint}`);
      }
    }
    renderTableInsight(mod) {
      this.elTableInsightBox.classList.remove("hidden");
      this.elTableInsightBox.innerHTML = `
      <p class="insight-prompt">3. GRID LOAD FORECAST INSIGHT: ${mod.insightQuestion.prompt}</p>
      <div class="insight-options" id="insight-opts"></div>
    `;
      const wrap = document.getElementById("insight-opts");
      for (const opt of mod.insightQuestion.options) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "insight-opt";
        btn.textContent = opt.label;
        btn.addEventListener("click", () => {
          if (opt.id === mod.insightQuestion.correctId) {
            btn.style.borderColor = "var(--mint)";
            btn.style.background = "rgba(52, 211, 153, 0.22)";
            this.sound.play("node_powerup");
            this.renderer.triggerEnergyWave(0.5, 0.5, "#22f3ff");
            const earned = Math.max(120, 200 - this.moduleMistakes * 20);
            this.completeActiveModule(mod, earned, mod.insightQuestion.explanation);
          } else {
            btn.style.borderColor = "var(--coral)";
            this.moduleMistakes++;
            this.sound.play("error");
            this.showFeedback(this.elTableFeedback, "err", "Compare the percentage rows/columns carefully and try again.");
          }
        });
        wrap.appendChild(btn);
      }
    }
    // =========================================================================
    // MODULE COMPLETION
    // =========================================================================
    completeActiveModule(mod, earnedPoints, summary) {
      this.completedIds.add(mod.id);
      this.score += earnedPoints;
      this.save.moduleBestScores[mod.id] = Math.max(this.save.moduleBestScores[mod.id] ?? 0, earnedPoints);
      this.persistSave();
      this.updateTopHud();
      this.lastCompletedPoints = earnedPoints;
      this.lastCompletedSummary = summary;
      this.view = "complete";
      this.elCompleteTitle.textContent = `${mod.title} Online!`;
      this.elCompleteSummary.textContent = this.lastCompletedSummary;
      this.elCompletePoints.textContent = `+${this.lastCompletedPoints}`;
      this.elCompleteGrid.textContent = `${this.completedIds.size}/${MODULES.length}`;
      const allDone = this.completedIds.size >= MODULES.length;
      this.elBtnCompleteNext.textContent = allDone ? "REPLAY SECTOR 01" : "NEXT SECTOR";
      this.elCompleteModal.classList.remove("hidden");
    }
    // =========================================================================
    // CANVAS POINTER INTERACTION
    // =========================================================================
    onCanvasPointerDown(e) {
      this.sound.unlockAndStartBgm();
      if (this.view === "hub") {
        const hitId = this.renderer.hitTestHubNode(e.clientX, e.clientY);
        if (hitId) {
          this.openModule(hitId);
        }
        return;
      }
      if (this.view !== "scatter" || !this.activeModule || this.activeModule.kind !== "scatter") return;
      const mod = this.activeModule;
      if (this.scatterPhase === "outliers") {
        const pt = this.renderer.hitTestScatterPoint(mod, e.clientX, e.clientY);
        if (pt) {
          if (this.flaggedOutliers.has(pt.id)) {
            this.flaggedOutliers.delete(pt.id);
            this.sound.play("pop", { rate: 0.85 });
          } else {
            this.flaggedOutliers.add(pt.id);
            this.sound.play("flag");
          }
          const totalOutliers = mod.points.filter((p) => p.isOutlier).length;
          const countEl = document.getElementById("outlier-count-val");
          if (countEl) countEl.textContent = `${this.flaggedOutliers.size} / ${totalOutliers}`;
        }
        return;
      }
      if (this.scatterPhase === "trendline" && !mod.curveFn) {
        const state = this.buildScatterRenderState(mod);
        const hitH = this.renderer.hitTestHandle(state, e.clientX, e.clientY);
        if (hitH) {
          this.activeHandle = hitH;
          this.sound.play("pop", { rate: 1.15 });
          this.canvas.setPointerCapture?.(e.pointerId);
        }
      }
    }
    onCanvasPointerMove(e) {
      if (this.view === "hub") {
        this.hoveredHubId = this.renderer.hitTestHubNode(e.clientX, e.clientY);
        this.canvas.style.cursor = this.hoveredHubId ? "pointer" : "default";
        return;
      }
      if (this.view !== "scatter" || !this.activeModule || this.activeModule.kind !== "scatter") {
        this.canvas.style.cursor = "default";
        return;
      }
      const mod = this.activeModule;
      if (this.activeHandle !== null && this.scatterPhase === "trendline") {
        const rect = this.canvas.getBoundingClientRect();
        const dataPt = this.renderer.screenToData(mod, e.clientX - rect.left, e.clientY - rect.top);
        const minSep = (mod.xMax - mod.xMin) * 0.15;
        if (this.activeHandle === 1) {
          this.handles.x1 = Math.min(dataPt.x, this.handles.x2 - minSep);
          this.handles.y1 = dataPt.y;
        } else {
          this.handles.x2 = Math.max(dataPt.x, this.handles.x1 + minSep);
          this.handles.y2 = dataPt.y;
        }
        this.recalcResiduals(mod);
        this.updateTrendlineTelemetry();
        this.tickAccumulator += 1;
        if (this.tickAccumulator % 5 === 0) {
          this.sound.play("tick", { volume: 0.35 });
        }
        this.canvas.style.cursor = "grabbing";
        return;
      }
      const state = this.buildScatterRenderState(mod);
      if (this.scatterPhase === "trendline" && !mod.curveFn) {
        this.hoveredHandle = this.renderer.hitTestHandle(state, e.clientX, e.clientY);
        if (this.hoveredHandle) {
          this.canvas.style.cursor = "grab";
          this.hoveredPointId = null;
          return;
        }
      } else {
        this.hoveredHandle = null;
      }
      const pt = this.renderer.hitTestScatterPoint(mod, e.clientX, e.clientY);
      this.hoveredPointId = pt ? pt.id : null;
      this.canvas.style.cursor = pt && this.scatterPhase === "outliers" ? "pointer" : "default";
    }
    onCanvasPointerUp() {
      if (this.activeHandle !== null) {
        this.activeHandle = null;
        this.sound.play("pop", { rate: 0.95, volume: 0.65 });
        this.canvas.style.cursor = "default";
      }
    }
    // =========================================================================
    // FEEDBACK HELPERS & MAIN LOOP
    // =========================================================================
    showFeedback(el, kind, msg) {
      el.className = `feedback-bar ${kind}`;
      el.textContent = msg;
      el.classList.remove("hidden");
    }
    hideFeedback(el) {
      el.classList.add("hidden");
    }
    buildScatterRenderState(mod) {
      return {
        module: mod,
        phase: this.scatterPhase,
        flaggedIds: this.flaggedOutliers,
        handles: this.handles,
        activeHandle: this.activeHandle,
        hoveredHandle: this.hoveredHandle,
        hoveredPointId: this.hoveredPointId,
        residuals: this.residuals,
        forecastSubmittedY: this.forecastSubmittedY,
        forecastCorrect: this.forecastCorrect
      };
    }
    renderFrame() {
      const rec = this.getRecommendedModule();
      const hubState = {
        completedIds: this.completedIds,
        hoveredModuleId: this.hoveredHubId,
        recommendedModuleId: this.completedIds.size < MODULES.length ? rec.id : null,
        showNodes: this.view === "hub" || this.view === "title"
      };
      const scatterState = this.activeModule && this.activeModule.kind === "scatter" ? this.buildScatterRenderState(this.activeModule) : null;
      const mode = this.view === "title" ? "title" : this.view === "hub" ? "hub" : this.activeModule?.kind === "scatter" ? "scatter" : "table";
      this.renderer.render(mode, hubState, scatterState);
    }
    loop = (ts) => {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.renderer.update(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.sound.dispose();
    }
  };
  var game = new SolarTrendlineGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9tb2R1bGVzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvbWF0aC50cyIsICIuLi9zcmMvc3lzdGVtcy9yZW5kZXJlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBEYXRhc2V0TW9kdWxlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTU9EVUxFUzogRGF0YXNldE1vZHVsZVtdID0gW1xuICB7XG4gICAgaWQ6ICdzdW5jcmVzdC1zb2xhcicsXG4gICAga2luZDogJ3NjYXR0ZXInLFxuICAgIHNlY3Rvck51bWJlcjogMSxcbiAgICB0aXRsZTogJ1N1bmNyZXN0IFNvbGFyIEFycmF5JyxcbiAgICBzaG9ydE5hbWU6ICdTdW5jcmVzdCBTb2xhcicsXG4gICAgc2VjdG9yVGFnOiAnU0VDVE9SIDAxIFx1MDBCNyBTT0xBUicsXG4gICAgaWNvbjogJ3NvbGFyJyxcbiAgICBodWJQb3M6IHsgeDogMC4yMiwgeTogMC4zNiB9LFxuICAgIGJyaWVmOiAnQW5hbHl6ZSBob3cgY2xvdWQgY292ZXIgYWZmZWN0cyBtZWdhd2F0dCBvdXRwdXQgYWNyb3NzIFN1bmNyZXN0IHBob3Rvdm9sdGFpYyBiYW5rcy4nLFxuICAgIHhMYWJlbDogJ0Nsb3VkIENvdmVyJyxcbiAgICB4VW5pdDogJyUnLFxuICAgIHlMYWJlbDogJ1NvbGFyIE91dHB1dCcsXG4gICAgeVVuaXQ6ICdNVycsXG4gICAgeE1pbjogMCxcbiAgICB4TWF4OiAxMDAsXG4gICAgeFN0ZXA6IDIwLFxuICAgIHlNaW46IDAsXG4gICAgeU1heDogMTAwLFxuICAgIHlTdGVwOiAyMCxcbiAgICBhc3NvY2lhdGlvbjogJ25lZ2F0aXZlJyxcbiAgICAvLyBUcnVlIGxpbmVhciB0cmVuZCBhcHByb3ggeSA9IC0wLjc1eCArIDkwXG4gICAgcG9pbnRzOiBbXG4gICAgICB7IGlkOiAxLCB4OiA4LCB5OiA4NiB9LFxuICAgICAgeyBpZDogMiwgeDogMTQsIHk6IDc4IH0sXG4gICAgICB7IGlkOiAzLCB4OiAyMCwgeTogNzcgfSxcbiAgICAgIHsgaWQ6IDQsIHg6IDI2LCB5OiA2OSB9LFxuICAgICAgeyBpZDogNSwgeDogMzQsIHk6IDY2IH0sXG4gICAgICB7IGlkOiA2LCB4OiA0MCwgeTogNTggfSxcbiAgICAgIHsgaWQ6IDcsIHg6IDQ4LCB5OiA1NiB9LFxuICAgICAgeyBpZDogOCwgeDogNTQsIHk6IDQ3IH0sXG4gICAgICB7IGlkOiA5LCB4OiA2NiwgeTogNDIgfSxcbiAgICAgIHsgaWQ6IDEwLCB4OiA3NCwgeTogMzMgfSxcbiAgICAgIHsgaWQ6IDExLCB4OiA4NCwgeTogMjkgfSxcbiAgICAgIHsgaWQ6IDEyLCB4OiA5MiwgeTogMjAgfSxcbiAgICAgIHsgaWQ6IDEzLCB4OiA4MCwgeTogNzgsIGlzT3V0bGllcjogdHJ1ZSwgbGFiZWw6ICdHbGFyZSBTcGlrZScgfSxcbiAgICBdLFxuICAgIGluaXRpYWxIYW5kbGVzOiB7IHgxOiAxMCwgeTE6IDM1LCB4MjogOTAsIHkyOiA2NSB9LFxuICAgIGZvcmVjYXN0OiB7XG4gICAgICBtb2RlOiAnaW50ZXJwb2xhdGlvbicsXG4gICAgICB0YXJnZXRYOiA2MCxcbiAgICAgIHByb21wdDogJ0ludGVycG9sYXRlIFNvbGFyIE91dHB1dCBhdCA2MCUgQ2xvdWQgQ292ZXIgdXNpbmcgeW91ciBmaXR0ZWQgbGluZS4nLFxuICAgICAgaGludDogJ1N1YnN0aXR1dGUgeCA9IDYwIGludG8geW91ciBsaW5lIHkgPSBteCArIGIsIG9yIHJlYWQgd2hlcmUgeW91ciB0cmVuZGxpbmUgY3Jvc3NlcyB0aGUgNjAlIGN5YW4gZm9yZWNhc3QgYmFuZC4nLFxuICAgICAgZXhwZWN0ZWRZOiA0NSxcbiAgICAgIHRvbGVyYW5jZTogNyxcbiAgICAgIGNob2ljZXM6IFszMiwgNDUsIDU4LCA3Ml0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2FsZS1yaWRnZS13aW5kJyxcbiAgICBraW5kOiAnc2NhdHRlcicsXG4gICAgc2VjdG9yTnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnR2FsZSBSaWRnZSBXaW5kIEZhcm0nLFxuICAgIHNob3J0TmFtZTogJ0dhbGUgUmlkZ2UgV2luZCcsXG4gICAgc2VjdG9yVGFnOiAnU0VDVE9SIDAyIFx1MDBCNyBXSU5EJyxcbiAgICBpY29uOiAnd2luZCcsXG4gICAgaHViUG9zOiB7IHg6IDAuNDQsIHk6IDAuMjQgfSxcbiAgICBicmllZjogJ01vZGVsIHdpbmQgdHVyYmluZSBnZW5lcmF0aW9uIGFzIGNvYXN0YWwgZ3VzdHMgY2xpbWIsIHRoZW4gZXh0cmFwb2xhdGUgaGlnaC13aW5kIG91dHB1dC4nLFxuICAgIHhMYWJlbDogJ1dpbmQgU3BlZWQnLFxuICAgIHhVbml0OiAnbS9zJyxcbiAgICB5TGFiZWw6ICdUdXJiaW5lIE91dHB1dCcsXG4gICAgeVVuaXQ6ICdNVycsXG4gICAgeE1pbjogMCxcbiAgICB4TWF4OiAyMCxcbiAgICB4U3RlcDogNCxcbiAgICB5TWluOiAwLFxuICAgIHlNYXg6IDEwMCxcbiAgICB5U3RlcDogMjAsXG4gICAgYXNzb2NpYXRpb246ICdwb3NpdGl2ZScsXG4gICAgLy8gVHJ1ZSBsaW5lYXIgdHJlbmQgYXBwcm94IHkgPSA0LjV4ICsgNlxuICAgIHBvaW50czogW1xuICAgICAgeyBpZDogMSwgeDogMiwgeTogMTcgfSxcbiAgICAgIHsgaWQ6IDIsIHg6IDMsIHk6IDE4IH0sXG4gICAgICB7IGlkOiAzLCB4OiA0LjUsIHk6IDI4IH0sXG4gICAgICB7IGlkOiA0LCB4OiA1LjUsIHk6IDI5IH0sXG4gICAgICB7IGlkOiA1LCB4OiA3LCB5OiAzOSB9LFxuICAgICAgeyBpZDogNiwgeDogOCwgeTogNDAgfSxcbiAgICAgIHsgaWQ6IDcsIHg6IDkuNSwgeTogNTEgfSxcbiAgICAgIHsgaWQ6IDgsIHg6IDEwLjUsIHk6IDUyIH0sXG4gICAgICB7IGlkOiA5LCB4OiAxMiwgeTogNjIgfSxcbiAgICAgIHsgaWQ6IDEwLCB4OiAxMywgeTogNjMgfSxcbiAgICAgIHsgaWQ6IDExLCB4OiAxNCwgeTogMTgsIGlzT3V0bGllcjogdHJ1ZSwgbGFiZWw6ICdDdXJ0YWlsZWQnIH0sXG4gICAgICB7IGlkOiAxMiwgeDogNCwgeTogNzQsIGlzT3V0bGllcjogdHJ1ZSwgbGFiZWw6ICdTZW5zb3IgRmF1bHQnIH0sXG4gICAgXSxcbiAgICBpbml0aWFsSGFuZGxlczogeyB4MTogMiwgeTE6IDY4LCB4MjogMTQsIHkyOiAzMiB9LFxuICAgIGZvcmVjYXN0OiB7XG4gICAgICBtb2RlOiAnZXh0cmFwb2xhdGlvbicsXG4gICAgICB0YXJnZXRYOiAxNixcbiAgICAgIHByb21wdDogJ0V4dHJhcG9sYXRlIFR1cmJpbmUgT3V0cHV0IGF0IDE2IG0vcyBXaW5kIFNwZWVkIGJleW9uZCB0aGUgY2x1c3Rlci4nLFxuICAgICAgaGludDogJ0ZvbGxvdyB5b3VyIHRyZW5kbGluZSBvdXQgdG8geCA9IDE2IG0vcyAob3IgcGx1ZyB4ID0gMTYgaW50byB5ID0gbXggKyBiKS4nLFxuICAgICAgZXhwZWN0ZWRZOiA3OCxcbiAgICAgIHRvbGVyYW5jZTogOCxcbiAgICAgIGNob2ljZXM6IFs1NCwgNjYsIDc4LCA5Ml0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmF5dmlldy1zdXJ2ZXknLFxuICAgIGtpbmQ6ICd0YWJsZScsXG4gICAgc2VjdG9yTnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnQmF5dmlldyBTb2xhciBTdXJ2ZXknLFxuICAgIHNob3J0TmFtZTogJ0JheXZpZXcgU3VydmV5JyxcbiAgICBzZWN0b3JUYWc6ICdTRUNUT1IgMDMgXHUwMEI3IFNVUlZFWScsXG4gICAgaWNvbjogJ3N1cnZleScsXG4gICAgaHViUG9zOiB7IHg6IDAuNzIsIHk6IDAuMzIgfSxcbiAgICBicmllZjogJ0NvbXB1dGUgcm93IHJlbGF0aXZlIGZyZXF1ZW5jaWVzIGZyb20gY29tbXVuaXR5IHJvb2Z0b3Atc29sYXIgc3VydmV5cyB0byBiYWxhbmNlIG5laWdoYm9yaG9vZCBmZWVkcy4nLFxuICAgIGZyZXF1ZW5jeU1vZGU6ICdyb3cnLFxuICAgIHJvd0hlYWRlclRpdGxlOiAnRGlzdHJpY3QnLFxuICAgIGNvbEhlYWRlcnM6IFsnU29sYXIgSW5zdGFsbGVkJywgJ0dyaWQgT25seSddLFxuICAgIHJvd0xhYmVsczogWydOb3J0aHNpZGUnLCAnU291dGhzaWRlJ10sXG4gICAgLy8gUm93IDAgdG90YWwgPSA0MCAtPiAyNC80MCA9IDYwJSwgMTYvNDAgPSA0MCVcbiAgICAvLyBSb3cgMSB0b3RhbCA9IDYwIC0+IDE1LzYwID0gMjUlLCA0NS82MCA9IDc1JVxuICAgIGNvdW50czogW1xuICAgICAgWzI0LCAxNl0sXG4gICAgICBbMTUsIDQ1XSxcbiAgICBdLFxuICAgIHRhcmdldHM6IFtcbiAgICAgIHsgcm93OiAwLCBjb2w6IDAsIGV4cGVjdGVkUGN0OiA2MCwgZm9ybXVsYUhpbnQ6ICcyNCBcdTAwRjcgNDAgPSAwLjYwIFx1MjE5MiA2MCUnIH0sXG4gICAgICB7IHJvdzogMCwgY29sOiAxLCBleHBlY3RlZFBjdDogNDAsIGZvcm11bGFIaW50OiAnMTYgXHUwMEY3IDQwID0gMC40MCBcdTIxOTIgNDAlJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogMCwgZXhwZWN0ZWRQY3Q6IDI1LCBmb3JtdWxhSGludDogJzE1IFx1MDBGNyA2MCA9IDAuMjUgXHUyMTkyIDI1JScgfSxcbiAgICAgIHsgcm93OiAxLCBjb2w6IDEsIGV4cGVjdGVkUGN0OiA3NSwgZm9ybXVsYUhpbnQ6ICc0NSBcdTAwRjcgNjAgPSAwLjc1IFx1MjE5MiA3NSUnIH0sXG4gICAgXSxcbiAgICBpbnNpZ2h0UXVlc3Rpb246IHtcbiAgICAgIHByb21wdDogJ0Jhc2VkIG9uIHRoZSByb3cgcmVsYXRpdmUgZnJlcXVlbmNpZXMsIHdoYXQgYXNzb2NpYXRpb24gYXBwZWFycyBpbiB0aGUgc3VydmV5PycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHsgaWQ6ICdub3J0aCcsIGxhYmVsOiAnTm9ydGhzaWRlIGhvdXNlaG9sZHMgYWRvcHQgc29sYXIgYXQgYSBtdWNoIGhpZ2hlciByYXRlICg2MCUgdnMuIDI1JSkuJyB9LFxuICAgICAgICB7IGlkOiAnc291dGgnLCBsYWJlbDogJ1NvdXRoc2lkZSBob3VzZWhvbGRzIGFkb3B0IHNvbGFyIGF0IGEgaGlnaGVyIHJhdGUgdGhhbiBOb3J0aHNpZGUuJyB9LFxuICAgICAgICB7IGlkOiAnbm9uZScsIGxhYmVsOiAnQm90aCBkaXN0cmljdHMgaGF2ZSBuZWFybHkgaWRlbnRpY2FsIHNvbGFyIGFkb3B0aW9uIHJhdGVzLicgfSxcbiAgICAgIF0sXG4gICAgICBjb3JyZWN0SWQ6ICdub3J0aCcsXG4gICAgICBleHBsYW5hdGlvbjogJzYwJSBvZiBOb3J0aHNpZGUgaG9tZXMgaGF2ZSBzb2xhciBjb21wYXJlZCB0byAyNSUgaW4gU291dGhzaWRlIFx1MjAxNCBhIGNsZWFyIGFzc29jaWF0aW9uIGJldHdlZW4gZGlzdHJpY3QgYW5kIHNvbGFyIGFkb3B0aW9uLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGhlcm1hbC12YXVsdCcsXG4gICAga2luZDogJ3NjYXR0ZXInLFxuICAgIHNlY3Rvck51bWJlcjogNCxcbiAgICB0aXRsZTogJ1RoZXJtYWwgU3RvcmFnZSBWYXVsdCcsXG4gICAgc2hvcnROYW1lOiAnVGhlcm1hbCBWYXVsdCcsXG4gICAgc2VjdG9yVGFnOiAnU0VDVE9SIDA0IFx1MDBCNyBTVE9SQUdFJyxcbiAgICBpY29uOiAnYmF0dGVyeScsXG4gICAgaHViUG9zOiB7IHg6IDAuMzQsIHk6IDAuNjggfSxcbiAgICBicmllZjogJ0luc3BlY3QgbGl0aGl1bS10aGVybWFsIGJhdHRlcnkgZWZmaWNpZW5jeSBhY3Jvc3MgYW1iaWVudCB0ZW1wZXJhdHVyZXMgYW5kIGlzb2xhdGUgYW5vbWFsaWVzLicsXG4gICAgeExhYmVsOiAnQW1iaWVudCBUZW1wJyxcbiAgICB4VW5pdDogJ1x1MDBCMEMnLFxuICAgIHlMYWJlbDogJ0JhdHRlcnkgRWZmaWNpZW5jeScsXG4gICAgeVVuaXQ6ICclJyxcbiAgICB4TWluOiAwLFxuICAgIHhNYXg6IDQwLFxuICAgIHhTdGVwOiAxMCxcbiAgICB5TWluOiA1MCxcbiAgICB5TWF4OiAxMDAsXG4gICAgeVN0ZXA6IDEwLFxuICAgIGFzc29jaWF0aW9uOiAnbm9ubGluZWFyJyxcbiAgICBjdXJ2ZUZuOiAoeDogbnVtYmVyKSA9PiA5NCAtIDAuMDggKiAoeCAtIDIwKSAqICh4IC0gMjApLFxuICAgIHBvaW50czogW1xuICAgICAgeyBpZDogMSwgeDogMiwgeTogNjkgfSxcbiAgICAgIHsgaWQ6IDIsIHg6IDUsIHk6IDc1IH0sXG4gICAgICB7IGlkOiAzLCB4OiA4LCB5OiA4MyB9LFxuICAgICAgeyBpZDogNCwgeDogMTEsIHk6IDg3IH0sXG4gICAgICB7IGlkOiA1LCB4OiAxNCwgeTogOTIgfSxcbiAgICAgIHsgaWQ6IDYsIHg6IDE3LCB5OiA5MyB9LFxuICAgICAgeyBpZDogNywgeDogMjAsIHk6IDk1IH0sXG4gICAgICB7IGlkOiA4LCB4OiAyMywgeTogOTMgfSxcbiAgICAgIHsgaWQ6IDksIHg6IDI2LCB5OiA5MCB9LFxuICAgICAgeyBpZDogMTAsIHg6IDI5LCB5OiA4OCB9LFxuICAgICAgeyBpZDogMTEsIHg6IDMyLCB5OiA4MiB9LFxuICAgICAgeyBpZDogMTIsIHg6IDM1LCB5OiA3NiB9LFxuICAgICAgeyBpZDogMTMsIHg6IDM4LCB5OiA2OCB9LFxuICAgICAgeyBpZDogMTQsIHg6IDIxLCB5OiA1OSwgaXNPdXRsaWVyOiB0cnVlLCBsYWJlbDogJ0NlbGwgRmF1bHQnIH0sXG4gICAgXSxcbiAgICBpbml0aWFsSGFuZGxlczogeyB4MTogNCwgeTE6IDcyLCB4MjogMzYsIHkyOiA3MiB9LFxuICAgIGZvcmVjYXN0OiB7XG4gICAgICBtb2RlOiAnY3VydmUnLFxuICAgICAgdGFyZ2V0WDogMjAsXG4gICAgICBwcm9tcHQ6ICdBIHN0cmFpZ2h0IGxpbmUgbWlzc2VzIHRoaXMgY3VydmUhIFVzaW5nIHRoZSBjdXJ2ZWQgZWZmaWNpZW5jeSBiYW5kLCBwcmVkaWN0IHBlYWsgZWZmaWNpZW5jeSBhdCAyMFx1MDBCMEMuJyxcbiAgICAgIGhpbnQ6ICdDaGVjayB0aGUgZ2xvd2luZyBjeWFuIGN1cnZlZCBiYW5kIGF0IHggPSAyMFx1MDBCMEMgd2hlcmUgYmF0dGVyeSBlZmZpY2llbmN5IHBlYWtzLicsXG4gICAgICBleHBlY3RlZFk6IDk0LFxuICAgICAgdG9sZXJhbmNlOiA0LFxuICAgICAgY2hvaWNlczogWzc2LCA4NCwgOTQsIDY4XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZXRyby1wZWFrLWdyaWQnLFxuICAgIGtpbmQ6ICd0YWJsZScsXG4gICAgc2VjdG9yTnVtYmVyOiA1LFxuICAgIHRpdGxlOiAnTWV0cm8gUGVhayBHcmlkIExvYWQnLFxuICAgIHNob3J0TmFtZTogJ01ldHJvIFBlYWsgR3JpZCcsXG4gICAgc2VjdG9yVGFnOiAnU0VDVE9SIDA1IFx1MDBCNyBHUklEIExPQUQnLFxuICAgIGljb246ICdncmlkJyxcbiAgICBodWJQb3M6IHsgeDogMC42NiwgeTogMC42OCB9LFxuICAgIGJyaWVmOiAnQ2FsY3VsYXRlIGNvbHVtbiByZWxhdGl2ZSBmcmVxdWVuY2llcyB0byBmb3JlY2FzdCBjbGVhbi1lbmVyZ3kgc2hhcmUgZHVyaW5nIFBlYWsgdnMuIE9mZi1QZWFrIGRlbWFuZC4nLFxuICAgIGZyZXF1ZW5jeU1vZGU6ICdjb2x1bW4nLFxuICAgIHJvd0hlYWRlclRpdGxlOiAnRW5lcmd5IFNvdXJjZScsXG4gICAgY29sSGVhZGVyczogWydQZWFrIEhvdXJzJywgJ09mZi1QZWFrJ10sXG4gICAgcm93TGFiZWxzOiBbJ0NsZWFuIE1pY3JvZ3JpZCcsICdSZXNlcnZlIFBsYW50J10sXG4gICAgLy8gQ29sIDAgdG90YWwgPSA1MCAtPiAzNS81MCA9IDcwJSwgMTUvNTAgPSAzMCVcbiAgICAvLyBDb2wgMSB0b3RhbCA9IDUwIC0+IDQ1LzUwID0gOTAlLCA1LzUwID0gMTAlXG4gICAgY291bnRzOiBbXG4gICAgICBbMzUsIDQ1XSxcbiAgICAgIFsxNSwgNV0sXG4gICAgXSxcbiAgICB0YXJnZXRzOiBbXG4gICAgICB7IHJvdzogMCwgY29sOiAwLCBleHBlY3RlZFBjdDogNzAsIGZvcm11bGFIaW50OiAnMzUgXHUwMEY3IDUwID0gMC43MCBcdTIxOTIgNzAlJyB9LFxuICAgICAgeyByb3c6IDEsIGNvbDogMCwgZXhwZWN0ZWRQY3Q6IDMwLCBmb3JtdWxhSGludDogJzE1IFx1MDBGNyA1MCA9IDAuMzAgXHUyMTkyIDMwJScgfSxcbiAgICAgIHsgcm93OiAwLCBjb2w6IDEsIGV4cGVjdGVkUGN0OiA5MCwgZm9ybXVsYUhpbnQ6ICc0NSBcdTAwRjcgNTAgPSAwLjkwIFx1MjE5MiA5MCUnIH0sXG4gICAgICB7IHJvdzogMSwgY29sOiAxLCBleHBlY3RlZFBjdDogMTAsIGZvcm11bGFIaW50OiAnNSBcdTAwRjcgNTAgPSAwLjEwIFx1MjE5MiAxMCUnIH0sXG4gICAgXSxcbiAgICBpbnNpZ2h0UXVlc3Rpb246IHtcbiAgICAgIHByb21wdDogJ0ZvciBuZXh0IHdlZWtcdTIwMTlzIGdyaWQgbG9hZCBmb3JlY2FzdCwgd2hlbiBpcyByZXNlcnZlIHBvd2VyIG1vc3QgbmVlZGVkPycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHsgaWQ6ICdwZWFrJywgbGFiZWw6ICdEdXJpbmcgUGVhayBIb3Vycywgd2hlbiBSZXNlcnZlIFBsYW50IGNvdmVycyAzMCUgdnMuIG9ubHkgMTAlIE9mZi1QZWFrLicgfSxcbiAgICAgICAgeyBpZDogJ29mZnBlYWsnLCBsYWJlbDogJ0R1cmluZyBPZmYtUGVhayBIb3Vycywgd2hlbiBDbGVhbiBNaWNyb2dyaWQgZHJvcHMgdG8gMTAlLicgfSxcbiAgICAgICAgeyBpZDogJ2VxdWFsJywgbGFiZWw6ICdSZXNlcnZlIHBvd2VyIGlzIG5lZWRlZCBlcXVhbGx5IGFjcm9zcyBib3RoIHRpbWUgd2luZG93cy4nIH0sXG4gICAgICBdLFxuICAgICAgY29ycmVjdElkOiAncGVhaycsXG4gICAgICBleHBsYW5hdGlvbjogJ0NvbHVtbiByZWxhdGl2ZSBmcmVxdWVuY2llcyBzaG93IFJlc2VydmUgUGxhbnQgc3VwcGxpZXMgMzAlIG9mIFBlYWsgbG9hZCB2cy4gMTAlIE9mZi1QZWFrIFx1MjAxNCBzbyBiYXR0ZXJ5IGRpc3BhdGNoIHNob3VsZCB0YXJnZXQgUGVhayBIb3Vycy4nLFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgSFVCX0xJTktTOiBbbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gIFswLCAxXSxcbiAgWzEsIDJdLFxuICBbMCwgM10sXG4gIFszLCA0XSxcbiAgWzIsIDRdLFxuICBbMSwgNF0sXG5dO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gJ3BvcCcgfCAndGljaycgfCAnZmxhZycgfCAnZXJyb3InIHwgJ3B1bHNlX3N1Y2Nlc3MnIHwgJ25vZGVfcG93ZXJ1cCc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3NvbGFyX3RyZW5kbGluZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbWJpZW50X2h1Yi5tcDMnLFxuICAgICAgcG9wOiAnYXNzZXRzL2F1ZGlvL3BvcC53YXYnLFxuICAgICAgdGljazogJ2Fzc2V0cy9hdWRpby90aWNrLndhdicsXG4gICAgICBmbGFnOiAnYXNzZXRzL2F1ZGlvL2ZsYWcud2F2JyxcbiAgICAgIGVycm9yOiAnYXNzZXRzL2F1ZGlvL2Vycm9yLndhdicsXG4gICAgICBwdWxzZV9zdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3B1bHNlX3N1Y2Nlc3Mud2F2JyxcbiAgICAgIG5vZGVfcG93ZXJ1cDogJ2Fzc2V0cy9hdWRpby9ub2RlX3Bvd2VydXAud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQgJiYgIXRoaXMuYXVkaW8uaXNNdXRlZCgpKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgcmF0ZT86IG51bWJlcjsgdm9sdW1lPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwge1xuICAgICAgcmF0ZTogb3B0cz8ucmF0ZSA/PyAxLjAsXG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjg1LFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wMyxcbiAgICAgIG1pbkdhcE1zOiBrZXkgPT09ICd0aWNrJyA/IDU1IDogMzUsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBSZXNpZHVhbFN0YXRzLCBTY2F0dGVyUG9pbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTGluZUZyb21IYW5kbGVzKFxuICB4MTogbnVtYmVyLFxuICB5MTogbnVtYmVyLFxuICB4MjogbnVtYmVyLFxuICB5MjogbnVtYmVyXG4pOiB7IHNsb3BlOiBudW1iZXI7IGludGVyY2VwdDogbnVtYmVyIH0ge1xuICBjb25zdCBkeCA9IE1hdGguYWJzKHgyIC0geDEpIDwgMWUtNCA/IDFlLTQgOiB4MiAtIHgxO1xuICBjb25zdCBzbG9wZSA9ICh5MiAtIHkxKSAvIGR4O1xuICBjb25zdCBpbnRlcmNlcHQgPSB5MSAtIHNsb3BlICogeDE7XG4gIHJldHVybiB7IHNsb3BlLCBpbnRlcmNlcHQgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVPTFMocG9pbnRzOiBTY2F0dGVyUG9pbnRbXSk6IHsgc2xvcGU6IG51bWJlcjsgaW50ZXJjZXB0OiBudW1iZXIgfSB7XG4gIGNvbnN0IGNsZWFuID0gcG9pbnRzLmZpbHRlcigocCkgPT4gIXAuaXNPdXRsaWVyKTtcbiAgY29uc3QgbiA9IGNsZWFuLmxlbmd0aDtcbiAgaWYgKG4gPCAyKSByZXR1cm4geyBzbG9wZTogMCwgaW50ZXJjZXB0OiAwIH07XG4gIGxldCBzdW1YID0gMDtcbiAgbGV0IHN1bVkgPSAwO1xuICBmb3IgKGNvbnN0IHAgb2YgY2xlYW4pIHtcbiAgICBzdW1YICs9IHAueDtcbiAgICBzdW1ZICs9IHAueTtcbiAgfVxuICBjb25zdCBtZWFuWCA9IHN1bVggLyBuO1xuICBjb25zdCBtZWFuWSA9IHN1bVkgLyBuO1xuICBsZXQgbnVtID0gMDtcbiAgbGV0IGRlbiA9IDA7XG4gIGZvciAoY29uc3QgcCBvZiBjbGVhbikge1xuICAgIGNvbnN0IGR4ID0gcC54IC0gbWVhblg7XG4gICAgbnVtICs9IGR4ICogKHAueSAtIG1lYW5ZKTtcbiAgICBkZW4gKz0gZHggKiBkeDtcbiAgfVxuICBjb25zdCBzbG9wZSA9IGRlbiA8IDFlLTYgPyAwIDogbnVtIC8gZGVuO1xuICBjb25zdCBpbnRlcmNlcHQgPSBtZWFuWSAtIHNsb3BlICogbWVhblg7XG4gIHJldHVybiB7IHNsb3BlLCBpbnRlcmNlcHQgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlUmVzaWR1YWxzKFxuICBwb2ludHM6IFNjYXR0ZXJQb2ludFtdLFxuICB4MTogbnVtYmVyLFxuICB5MTogbnVtYmVyLFxuICB4MjogbnVtYmVyLFxuICB5MjogbnVtYmVyLFxuICB5UmFuZ2U6IG51bWJlclxuKTogUmVzaWR1YWxTdGF0cyB7XG4gIGNvbnN0IHsgc2xvcGUsIGludGVyY2VwdCB9ID0gY29tcHV0ZUxpbmVGcm9tSGFuZGxlcyh4MSwgeTEsIHgyLCB5Mik7XG4gIGNvbnN0IG9scyA9IGNvbXB1dGVPTFMocG9pbnRzKTtcbiAgY29uc3QgY2xlYW4gPSBwb2ludHMuZmlsdGVyKChwKSA9PiAhcC5pc091dGxpZXIpO1xuXG4gIGxldCBhYm92ZUNvdW50ID0gMDtcbiAgbGV0IGJlbG93Q291bnQgPSAwO1xuICBsZXQgb25MaW5lQ291bnQgPSAwO1xuICBsZXQgc3VtU2lnbmVkID0gMDtcbiAgbGV0IHN1bVNxID0gMDtcbiAgbGV0IG9wdFN1bVNxID0gMDtcbiAgY29uc3Qgb25MaW5lRXBzID0geVJhbmdlICogMC4wMTI7XG5cbiAgZm9yIChjb25zdCBwIG9mIGNsZWFuKSB7XG4gICAgY29uc3QgcHJlZCA9IHNsb3BlICogcC54ICsgaW50ZXJjZXB0O1xuICAgIGNvbnN0IHJlcyA9IHAueSAtIHByZWQ7XG4gICAgc3VtU2lnbmVkICs9IHJlcztcbiAgICBzdW1TcSArPSByZXMgKiByZXM7XG4gICAgaWYgKHJlcyA+IG9uTGluZUVwcykgYWJvdmVDb3VudCsrO1xuICAgIGVsc2UgaWYgKHJlcyA8IC1vbkxpbmVFcHMpIGJlbG93Q291bnQrKztcbiAgICBlbHNlIG9uTGluZUNvdW50Kys7XG5cbiAgICBjb25zdCBvcHRQcmVkID0gb2xzLnNsb3BlICogcC54ICsgb2xzLmludGVyY2VwdDtcbiAgICBjb25zdCBvcHRSZXMgPSBwLnkgLSBvcHRQcmVkO1xuICAgIG9wdFN1bVNxICs9IG9wdFJlcyAqIG9wdFJlcztcbiAgfVxuXG4gIGNvbnN0IG4gPSBNYXRoLm1heCgxLCBjbGVhbi5sZW5ndGgpO1xuICBjb25zdCBybXNlID0gTWF0aC5zcXJ0KHN1bVNxIC8gbik7XG4gIGNvbnN0IG9wdGltYWxSbXNlID0gTWF0aC5zcXJ0KG9wdFN1bVNxIC8gbik7XG4gIGNvbnN0IG1lYW5TaWduZWRSZXNpZHVhbCA9IHN1bVNpZ25lZCAvIG47XG5cbiAgLy8gU2NvcmUgMC4uMTAwIGJhc2VkIG9uIGhvdyBjbG9zZSBwbGF5ZXIncyBSTVNFIGlzIHRvIG9wdGltYWwgT0xTIFJNU0VcbiAgY29uc3QgZXhjZXNzUm1zZSA9IE1hdGgubWF4KDAsIHJtc2UgLSBvcHRpbWFsUm1zZSk7XG4gIGNvbnN0IG5vcm1FcnJvciA9IGV4Y2Vzc1Jtc2UgLyAoeVJhbmdlICogMC4yMik7XG4gIGNvbnN0IGZpdFNjb3JlID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKDEwMCAqIE1hdGguZXhwKC1ub3JtRXJyb3IgKiBub3JtRXJyb3IgKiAyLjIpKSkpO1xuXG4gIC8vIEJhbGFuY2VkIHdoZW4gcmVzaWR1YWxzIGFyZSByZWFzb25hYmx5IHNwbGl0IGFib3ZlL2JlbG93IEFORCBSTVNFIGlzIGNsb3NlIHRvIG9wdGltYWxcbiAgY29uc3Qgc3BsaXREaWZmID0gTWF0aC5hYnMoYWJvdmVDb3VudCAtIGJlbG93Q291bnQpO1xuICBjb25zdCBpc0JhbGFuY2VkID1cbiAgICBmaXRTY29yZSA+PSA3OCAmJlxuICAgIHNwbGl0RGlmZiA8PSBNYXRoLm1heCgzLCBNYXRoLmNlaWwobiAqIDAuMzUpKSAmJlxuICAgIE1hdGguYWJzKG1lYW5TaWduZWRSZXNpZHVhbCkgPD0geVJhbmdlICogMC4wNjU7XG5cbiAgcmV0dXJuIHtcbiAgICBzbG9wZSxcbiAgICBpbnRlcmNlcHQsXG4gICAgYWJvdmVDb3VudCxcbiAgICBiZWxvd0NvdW50LFxuICAgIG9uTGluZUNvdW50LFxuICAgIG1lYW5TaWduZWRSZXNpZHVhbCxcbiAgICBybXNlLFxuICAgIG9wdGltYWxTbG9wZTogb2xzLnNsb3BlLFxuICAgIG9wdGltYWxJbnRlcmNlcHQ6IG9scy5pbnRlcmNlcHQsXG4gICAgb3B0aW1hbFJtc2UsXG4gICAgZml0U2NvcmUsXG4gICAgaXNCYWxhbmNlZCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEVxdWF0aW9uKHNsb3BlOiBudW1iZXIsIGludGVyY2VwdDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgbSA9IE1hdGguYWJzKHNsb3BlKSA8IDAuMDA1ID8gMCA6IHNsb3BlO1xuICBjb25zdCBiID0gTWF0aC5hYnMoaW50ZXJjZXB0KSA8IDAuMDUgPyAwIDogaW50ZXJjZXB0O1xuICBjb25zdCBtU3RyID0gTWF0aC5hYnMobSkgPj0gMTAgPyBtLnRvRml4ZWQoMSkgOiBtLnRvRml4ZWQoMik7XG4gIGNvbnN0IGJBYnMgPSBNYXRoLmFicyhiKS50b0ZpeGVkKDEpO1xuICBjb25zdCBzaWduID0gYiA+PSAwID8gJysnIDogJ1x1MjIxMic7XG4gIHJldHVybiBgeSA9ICR7bVN0cn14ICR7c2lnbn0gJHtiQWJzfWA7XG59XG4iLCAiaW1wb3J0IHsgSFVCX0xJTktTLCBNT0RVTEVTIH0gZnJvbSAnLi4vZGF0YS9tb2R1bGVzJztcbmltcG9ydCB0eXBlIHsgUmVzaWR1YWxTdGF0cywgU2NhdHRlck1vZHVsZSwgU2NhdHRlclBoYXNlLCBTY2F0dGVyUG9pbnQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRW5lcmd5V2F2ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGF0YVBhY2tldCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGxvdFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NhdHRlclJlbmRlclN0YXRlIHtcbiAgbW9kdWxlOiBTY2F0dGVyTW9kdWxlO1xuICBwaGFzZTogU2NhdHRlclBoYXNlO1xuICBmbGFnZ2VkSWRzOiBTZXQ8bnVtYmVyPjtcbiAgaGFuZGxlczogeyB4MTogbnVtYmVyOyB5MTogbnVtYmVyOyB4MjogbnVtYmVyOyB5MjogbnVtYmVyIH07XG4gIGFjdGl2ZUhhbmRsZTogMSB8IDIgfCBudWxsO1xuICBob3ZlcmVkSGFuZGxlOiAxIHwgMiB8IG51bGw7XG4gIGhvdmVyZWRQb2ludElkOiBudW1iZXIgfCBudWxsO1xuICByZXNpZHVhbHM6IFJlc2lkdWFsU3RhdHMgfCBudWxsO1xuICBmb3JlY2FzdFN1Ym1pdHRlZFk6IG51bWJlciB8IG51bGw7XG4gIGZvcmVjYXN0Q29ycmVjdDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBIdWJSZW5kZXJTdGF0ZSB7XG4gIGNvbXBsZXRlZElkczogU2V0PHN0cmluZz47XG4gIGhvdmVyZWRNb2R1bGVJZDogc3RyaW5nIHwgbnVsbDtcbiAgcmVjb21tZW5kZWRNb2R1bGVJZDogc3RyaW5nIHwgbnVsbDtcbiAgc2hvd05vZGVzOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgRGFzaGJvYXJkUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHdhdmVzOiBFbmVyZ3lXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBwYWNrZXRzOiBEYXRhUGFja2V0W10gPSBbXTtcbiAgcHJpdmF0ZSBwbG90UmVjdDogUGxvdFJlY3QgPSB7IHg6IDgwLCB5OiA5MCwgdzogNjgwLCBoOiA0ODAgfTtcbiAgcHJpdmF0ZSBzaWRlUGFuZWxSZXNlcnZlZFcgPSAzNjA7XG4gIHByaXZhdGUgdG9wUmVzZXJ2ZWRIID0gNzQ7XG4gIHByaXZhdGUgYm90dG9tUmVzZXJ2ZWRIID0gMjg7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuaW5pdFBhY2tldHMoKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0UGFja2V0cygpOiB2b2lkIHtcbiAgICB0aGlzLnBhY2tldHMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGhvcml6ID0gaSAlIDIgPT09IDA7XG4gICAgICB0aGlzLnBhY2tldHMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiAxNDAwLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogODAwLFxuICAgICAgICB2eDogaG9yaXogPyAoMTggKyBNYXRoLnJhbmRvbSgpICogMjgpICogKE1hdGgucmFuZG9tKCkgPCAwLjUgPyAxIDogLTEpIDogMCxcbiAgICAgICAgdnk6IGhvcml6ID8gMCA6ICgxOCArIE1hdGgucmFuZG9tKCkgKiAyOCkgKiAoTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMSksXG4gICAgICAgIHNpemU6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAxLjgsXG4gICAgICAgIGFscGhhOiAwLjE2ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIE1hdGguZmxvb3IocmVjdC53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjQwLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNvbXB1dGVQbG90UmVjdCgpO1xuICB9XG5cbiAgc2V0UmVzZXJ2ZWRJbnNldHMoc2lkZVBhbmVsVzogbnVtYmVyLCB0b3BIOiBudW1iZXIsIGJvdHRvbUg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2lkZVBhbmVsUmVzZXJ2ZWRXID0gc2lkZVBhbmVsVztcbiAgICB0aGlzLnRvcFJlc2VydmVkSCA9IHRvcEg7XG4gICAgdGhpcy5ib3R0b21SZXNlcnZlZEggPSBib3R0b21IO1xuICAgIHRoaXMuY29tcHV0ZVBsb3RSZWN0KCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVQbG90UmVjdCgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvbXBhY3QgPSB0aGlzLndpZHRoIDwgNzYwO1xuICAgIGNvbnN0IGF2YWlsVyA9IGlzQ29tcGFjdCA/IHRoaXMud2lkdGggLSAyNCA6IE1hdGgubWF4KDI4MCwgdGhpcy53aWR0aCAtIHRoaXMuc2lkZVBhbmVsUmVzZXJ2ZWRXIC0gMjgpO1xuICAgIGNvbnN0IHBhZExlZnQgPSBpc0NvbXBhY3QgPyA1NiA6IDc0O1xuICAgIGNvbnN0IHBhZFJpZ2h0ID0gMjg7XG4gICAgY29uc3QgcGFkVG9wID0gdGhpcy50b3BSZXNlcnZlZEggKyAoaXNDb21wYWN0ID8gMTggOiAzMCk7XG4gICAgY29uc3QgcGFkQm90dG9tID0gKGlzQ29tcGFjdCA/IE1hdGgubWF4KDIxMCwgdGhpcy5oZWlnaHQgKiAwLjQ0KSA6IHRoaXMuYm90dG9tUmVzZXJ2ZWRIICsgNTgpO1xuXG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDIwMCwgYXZhaWxXIC0gcGFkTGVmdCAtIHBhZFJpZ2h0KTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMTUwLCB0aGlzLmhlaWdodCAtIHBhZFRvcCAtIHBhZEJvdHRvbSk7XG4gICAgdGhpcy5wbG90UmVjdCA9IHtcbiAgICAgIHg6IHBhZExlZnQsXG4gICAgICB5OiBwYWRUb3AsXG4gICAgICB3LFxuICAgICAgaCxcbiAgICB9O1xuICB9XG5cbiAgZ2V0UGxvdFJlY3QoKTogUGxvdFJlY3Qge1xuICAgIHJldHVybiB0aGlzLnBsb3RSZWN0O1xuICB9XG5cbiAgdHJpZ2dlckVuZXJneVdhdmUobnggPSAwLjUsIG55ID0gMC41LCBjb2xvciA9ICcjMjJmM2ZmJyk6IHZvaWQge1xuICAgIGNvbnN0IHggPSBueCA8PSAxID8gbnggKiB0aGlzLndpZHRoIDogbng7XG4gICAgY29uc3QgeSA9IG55IDw9IDEgPyBueSAqIHRoaXMuaGVpZ2h0IDogbnk7XG4gICAgY29uc3QgbWF4UmFkaXVzID0gTWF0aC5oeXBvdCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAxLjA1O1xuICAgIHRoaXMud2F2ZXMucHVzaCh7IHgsIHksIHJhZGl1czogMTIsIG1heFJhZGl1cywgYWxwaGE6IDAuOTUsIGNvbG9yIH0pO1xuICAgIC8vIFNlY29uZGFyeSBjcmlzcCB0cmFpbGluZyByaXBwbGVcbiAgICB0aGlzLndhdmVzLnB1c2goeyB4LCB5LCByYWRpdXM6IC01NSwgbWF4UmFkaXVzLCBhbHBoYTogMC42LCBjb2xvcjogJyM1ZWVhZDQnIH0pO1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG4gICAgY29uc3QgZ3JpZCA9IDQ0O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhY2tldHMpIHtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgaWYgKHAueCA8IC0yMCkge1xuICAgICAgICBwLnggPSB0aGlzLndpZHRoICsgMjA7XG4gICAgICAgIHAueSA9IE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqICh0aGlzLmhlaWdodCAvIGdyaWQpKSAqIGdyaWQ7XG4gICAgICB9IGVsc2UgaWYgKHAueCA+IHRoaXMud2lkdGggKyAyMCkge1xuICAgICAgICBwLnggPSAtMjA7XG4gICAgICAgIHAueSA9IE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqICh0aGlzLmhlaWdodCAvIGdyaWQpKSAqIGdyaWQ7XG4gICAgICB9XG4gICAgICBpZiAocC55IDwgLTIwKSB7XG4gICAgICAgIHAueSA9IHRoaXMuaGVpZ2h0ICsgMjA7XG4gICAgICAgIHAueCA9IE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqICh0aGlzLndpZHRoIC8gZ3JpZCkpICogZ3JpZDtcbiAgICAgIH0gZWxzZSBpZiAocC55ID4gdGhpcy5oZWlnaHQgKyAyMCkge1xuICAgICAgICBwLnkgPSAtMjA7XG4gICAgICAgIHAueCA9IE1hdGgucm91bmQoTWF0aC5yYW5kb20oKSAqICh0aGlzLndpZHRoIC8gZ3JpZCkpICogZ3JpZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy53YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMud2F2ZXNbaV07XG4gICAgICB3LnJhZGl1cyArPSA2MjAgKiBkdDtcbiAgICAgIGlmICh3LnJhZGl1cyA+IDApIHtcbiAgICAgICAgdy5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSB3LnJhZGl1cyAvIHcubWF4UmFkaXVzKTtcbiAgICAgIH1cbiAgICAgIGlmICh3LnJhZGl1cyA+PSB3Lm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLndhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIobW9kZTogJ3RpdGxlJyB8ICdodWInIHwgJ3NjYXR0ZXInIHwgJ3RhYmxlJywgaHViU3RhdGU6IEh1YlJlbmRlclN0YXRlLCBzY2F0dGVyU3RhdGU6IFNjYXR0ZXJSZW5kZXJTdGF0ZSB8IG51bGwpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgdGhpcy5kcmF3RGVlcFRlYWxHcmlkKGN0eCk7XG5cbiAgICBpZiAobW9kZSA9PT0gJ3RpdGxlJyB8fCBtb2RlID09PSAnaHViJykge1xuICAgICAgdGhpcy5kcmF3SHViTmV0d29yayhjdHgsIGh1YlN0YXRlLCBtb2RlID09PSAndGl0bGUnKTtcbiAgICB9IGVsc2UgaWYgKG1vZGUgPT09ICdzY2F0dGVyJyAmJiBzY2F0dGVyU3RhdGUpIHtcbiAgICAgIHRoaXMuZHJhd1NjYXR0ZXJTdHVkaW8oY3R4LCBzY2F0dGVyU3RhdGUpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0VuZXJneVdhdmVzKGN0eCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RlZXBUZWFsR3JpZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIC8vIERlZXAtdGVhbCByYWRpYWwgYW5hbHl0aWNzIGJhY2tkcm9wXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC40MiwgaCAqIDAuMzgsIDQwLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuODUpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGIzZDQ3Jyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41MiwgJyMwNjI4MzAnKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzAzMTYxYycpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBkZWVwLXRlYWwgY29vcmRpbmF0ZSBncmlkXG4gICAgY29uc3QgZ3JpZCA9IDQ0O1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC4wNzUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSBncmlkKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gaDsgeSArPSBncmlkKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkgKyAwLjUpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5ICsgMC41KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWFqb3IgZ3JpZCBhY2NlbnRzIGV2ZXJ5IDQgY2VsbHNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjQzLCAyNTUsIDAuMTEpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSBncmlkICogNCkge1xuICAgICAgY3R4Lm1vdmVUbyh4ICsgMC41LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIDAuNSwgaCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IGg7IHkgKz0gZ3JpZCAqIDQpIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBHcmlkIGludGVyc2VjdGlvbiBpbGx1bWluYXRpb24gd2hlbiBhbiBlbmVyZ3kgd2F2ZSBwYXNzZXMgb3ZlciB0aGVtXG4gICAgaWYgKHRoaXMud2F2ZXMubGVuZ3RoID4gMCkge1xuICAgICAgZm9yIChjb25zdCB3YXZlIG9mIHRoaXMud2F2ZXMpIHtcbiAgICAgICAgaWYgKHdhdmUucmFkaXVzIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBiYW5kID0gNTQ7XG4gICAgICAgIGNvbnN0IHN0YXJ0WCA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoKHdhdmUueCAtIHdhdmUucmFkaXVzIC0gYmFuZCkgLyBncmlkKSAqIGdyaWQpO1xuICAgICAgICBjb25zdCBlbmRYID0gTWF0aC5taW4odywgTWF0aC5jZWlsKCh3YXZlLnggKyB3YXZlLnJhZGl1cyArIGJhbmQpIC8gZ3JpZCkgKiBncmlkKTtcbiAgICAgICAgY29uc3Qgc3RhcnRZID0gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcigod2F2ZS55IC0gd2F2ZS5yYWRpdXMgLSBiYW5kKSAvIGdyaWQpICogZ3JpZCk7XG4gICAgICAgIGNvbnN0IGVuZFkgPSBNYXRoLm1pbihoLCBNYXRoLmNlaWwoKHdhdmUueSArIHdhdmUucmFkaXVzICsgYmFuZCkgLyBncmlkKSAqIGdyaWQpO1xuICAgICAgICBmb3IgKGxldCBneCA9IHN0YXJ0WDsgZ3ggPD0gZW5kWDsgZ3ggKz0gZ3JpZCkge1xuICAgICAgICAgIGZvciAobGV0IGd5ID0gc3RhcnRZOyBneSA8PSBlbmRZOyBneSArPSBncmlkKSB7XG4gICAgICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChneCAtIHdhdmUueCwgZ3kgLSB3YXZlLnkpO1xuICAgICAgICAgICAgY29uc3QgZGVsdGEgPSBNYXRoLmFicyhkaXN0IC0gd2F2ZS5yYWRpdXMpO1xuICAgICAgICAgICAgaWYgKGRlbHRhIDwgYmFuZCkge1xuICAgICAgICAgICAgICBjb25zdCBpbnRlbnNpdHkgPSAoMSAtIGRlbHRhIC8gYmFuZCkgKiB3YXZlLmFscGhhO1xuICAgICAgICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMzQsIDI0MywgMjU1LCAkeyhpbnRlbnNpdHkgKiAwLjcyKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICAgIGN0eC5hcmMoZ3gsIGd5LCAyLjIgKyBpbnRlbnNpdHkgKiAyLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmlmdGluZyBhbWJpZW50IGRhdGEgcGFja2V0c1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhY2tldHMpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSg5NCwgMjM0LCAyMTIsICR7cC5hbHBoYS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VuZXJneVdhdmVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB3YXZlIG9mIHRoaXMud2F2ZXMpIHtcbiAgICAgIGlmICh3YXZlLnJhZGl1cyA8PSAwKSBjb250aW51ZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB3YXZlLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gd2F2ZS5hbHBoYSAqIDAuODI7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmYzZmYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMod2F2ZS54LCB3YXZlLnksIHdhdmUucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFNvZnQgaW5uZXIgZ2xvdyByaW5nXG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSB3YXZlLmFscGhhICogMC4yNTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMod2F2ZS54LCB3YXZlLnksIE1hdGgubWF4KDIsIHdhdmUucmFkaXVzIC0gOCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRIdWJOb2RlU2NyZWVuUG9zKGlkeDogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBtb2QgPSBNT0RVTEVTW2lkeF07XG4gICAgY29uc3QgaXNOYXJyb3cgPSB0aGlzLndpZHRoIDwgNzAwO1xuICAgIGNvbnN0IHRvcFBhZCA9IGlzTmFycm93ID8gNzYgOiA5MjtcbiAgICBjb25zdCBib3R0b21QYWQgPSBpc05hcnJvdyA/IDY2IDogOTY7XG4gICAgY29uc3QgdXNhYmxlVyA9IHRoaXMud2lkdGggLSA3MjtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMjAwLCB0aGlzLmhlaWdodCAtIHRvcFBhZCAtIGJvdHRvbVBhZCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IDM2ICsgbW9kLmh1YlBvcy54ICogdXNhYmxlVyxcbiAgICAgIHk6IHRvcFBhZCArIG1vZC5odWJQb3MueSAqIHVzYWJsZUgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0h1Yk5ldHdvcmsoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBIdWJSZW5kZXJTdGF0ZSwgaXNUaXRsZUJnOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcG9zaXRpb25zID0gTU9EVUxFUy5tYXAoKF8sIGkpID0+IHRoaXMuZ2V0SHViTm9kZVNjcmVlblBvcyhpKSk7XG5cbiAgICAvLyBEcmF3IGNvbm5lY3RpbmcgcG93ZXIgY29uZHVpdHNcbiAgICBmb3IgKGNvbnN0IFthLCBiXSBvZiBIVUJfTElOS1MpIHtcbiAgICAgIGNvbnN0IHBhID0gcG9zaXRpb25zW2FdO1xuICAgICAgY29uc3QgcGIgPSBwb3NpdGlvbnNbYl07XG4gICAgICBjb25zdCBwb3dlcmVkQSA9IHN0YXRlLmNvbXBsZXRlZElkcy5oYXMoTU9EVUxFU1thXS5pZCk7XG4gICAgICBjb25zdCBwb3dlcmVkQiA9IHN0YXRlLmNvbXBsZXRlZElkcy5oYXMoTU9EVUxFU1tiXS5pZCk7XG4gICAgICBjb25zdCBib3RoUG93ZXJlZCA9IHBvd2VyZWRBICYmIHBvd2VyZWRCO1xuICAgICAgY29uc3QgZWl0aGVyUG93ZXJlZCA9IHBvd2VyZWRBIHx8IHBvd2VyZWRCO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwYS54LCBwYS55KTtcbiAgICAgIGN0eC5saW5lVG8ocGIueCwgcGIueSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gYm90aFBvd2VyZWQgPyAzLjUgOiBlaXRoZXJQb3dlcmVkID8gMi40IDogMS42O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYm90aFBvd2VyZWRcbiAgICAgICAgPyAncmdiYSgzNCwgMjQzLCAyNTUsIDAuODUpJ1xuICAgICAgICA6IGVpdGhlclBvd2VyZWRcbiAgICAgICAgICA/ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC40NSknXG4gICAgICAgICAgOiAncmdiYSg5NCwgMjM0LCAyMTIsIDAuMTYpJztcbiAgICAgIGlmIChib3RoUG93ZXJlZCkge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyZjNmZic7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFRyYXZlbGluZyBlbmVyZ3kgcGFja2V0IHB1bHNlIGFsb25nIGFjdGl2ZSBjb25kdWl0cyAoYW5kIHNvZnRseSBvbiB0aXRsZSBiZylcbiAgICAgIGlmIChlaXRoZXJQb3dlcmVkIHx8IGlzVGl0bGVCZykge1xuICAgICAgICBjb25zdCBzcGVlZCA9IGJvdGhQb3dlcmVkID8gMC40OCA6IDAuMjQ7XG4gICAgICAgIGNvbnN0IHQgPSAodGhpcy50aW1lICogc3BlZWQgKyAoYSAqIDAuMjcgKyBiICogMC4xOSkpICUgMTtcbiAgICAgICAgY29uc3QgcHggPSBwYS54ICsgKHBiLnggLSBwYS54KSAqIHQ7XG4gICAgICAgIGNvbnN0IHB5ID0gcGEueSArIChwYi55IC0gcGEueSkgKiB0O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYm90aFBvd2VyZWQgPyAnIzY3ZjlmZicgOiAncmdiYSg5NCwgMjM0LCAyMTIsIDAuNTUpJztcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmYzZmYnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCBib3RoUG93ZXJlZCA/IDQuMiA6IDIuOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICBpZiAoIXN0YXRlLnNob3dOb2RlcykgcmV0dXJuO1xuXG4gICAgLy8gRHJhdyBlYWNoIG1pY3JvZ3JpZCBzZWN0b3Igbm9kZVxuICAgIGNvbnN0IG5vZGVSYWRpdXMgPSB0aGlzLndpZHRoIDwgNzYwID8gMjggOiAzNjtcbiAgICBNT0RVTEVTLmZvckVhY2goKG1vZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBwb3MgPSBwb3NpdGlvbnNbaWR4XTtcbiAgICAgIGNvbnN0IGlzRG9uZSA9IHN0YXRlLmNvbXBsZXRlZElkcy5oYXMobW9kLmlkKTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHN0YXRlLmhvdmVyZWRNb2R1bGVJZCA9PT0gbW9kLmlkO1xuICAgICAgY29uc3QgaXNSZWNvbW1lbmRlZCA9IHN0YXRlLnJlY29tbWVuZGVkTW9kdWxlSWQgPT09IG1vZC5pZDtcblxuICAgICAgY3R4LnNhdmUoKTtcblxuICAgICAgLy8gT3V0ZXIgcHVsc2luZyByaW5nIGZvciByZWNvbW1lbmRlZCBvciBob3ZlcmVkIG5vZGVcbiAgICAgIGlmIChpc1JlY29tbWVuZGVkIHx8IGlzSG92ZXJlZCkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDQuMik7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRG9uZSA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC42NSknIDogJ3JnYmEoMzQsIDI0MywgMjU1LCAwLjcyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCBub2RlUmFkaXVzICsgOCArIHB1bHNlICogNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJvdGF0aW5nIGRhc2hlZCB0ZWxlbWV0cnkgaGFsbyBmb3IgcG93ZXJlZCBub2Rlc1xuICAgICAgaWYgKGlzRG9uZSkge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHgudHJhbnNsYXRlKHBvcy54LCBwb3MueSk7XG4gICAgICAgIGN0eC5yb3RhdGUodGhpcy50aW1lICogMC41NSk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNl0pO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjQzLCAyNTUsIDAuNzgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBub2RlUmFkaXVzICsgNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE5vZGUgY29yZSBjaXJjbGVcbiAgICAgIGNvbnN0IGZpbGxHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHBvcy54IC0gNiwgcG9zLnkgLSA2LCA0LCBwb3MueCwgcG9zLnksIG5vZGVSYWRpdXMpO1xuICAgICAgaWYgKGlzRG9uZSkge1xuICAgICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxNjZmN2QnKTtcbiAgICAgICAgZmlsbEdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDgzYTQ0Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmaWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwZjQ1NTInKTtcbiAgICAgICAgZmlsbEdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDUyMjJhJyk7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFN0eWxlID0gZmlsbEdyYWQ7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBpc0RvbmUgPyAnIzIyZjNmZicgOiBpc0hvdmVyZWQgPyAnIzM4YmRmOCcgOiAncmdiYSgwLDAsMCwwLjUpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gaXNEb25lID8gMjIgOiBpc0hvdmVyZWQgPyAxNiA6IDg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBvcy54LCBwb3MueSwgbm9kZVJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzSG92ZXJlZCA/IDMgOiAyLjI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0RvbmUgPyAnIzIyZjNmZicgOiBpc1JlY29tbWVuZGVkID8gJyMzOGJkZjgnIDogJ3JnYmEoOTQsIDIzNCwgMjEyLCAwLjQ1KSc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIEljb24gZ2x5cGggaW5zaWRlIG5vZGVcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIHRoaXMuZHJhd1NlY3Rvckljb24oY3R4LCBtb2QuaWNvbiwgcG9zLngsIHBvcy55LCBub2RlUmFkaXVzICogMC40OCwgaXNEb25lID8gJyNhNWYzZmMnIDogJyM1ZWVhZDQnKTtcblxuICAgICAgLy8gTGFiZWwgcGxhdGUgYmVuZWF0aCBub2RlIChza2lwIGluIHRpdGxlIGJhY2tncm91bmQgdG8gYXZvaWQgY2x1dHRlcmluZyB0aXRsZSBjYXJkKVxuICAgICAgaWYgKCFpc1RpdGxlQmcpIHtcbiAgICAgICAgY29uc3QgbGFiZWxZID0gcG9zLnkgKyBub2RlUmFkaXVzICsgMTg7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke3RoaXMud2lkdGggPCA3NjAgPyAxMiA6IDEzfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY29uc3QgdGl0bGVXID0gY3R4Lm1lYXN1cmVUZXh0KG1vZC5zaG9ydE5hbWUpLndpZHRoO1xuICAgICAgICBjb25zdCBwbGF0ZVcgPSBNYXRoLm1heCgxMDgsIHRpdGxlVyArIDIyKTtcbiAgICAgICAgY29uc3QgcGxhdGVIID0gMzg7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDI0LCAzMCwgMC44OCknO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0RvbmUgPyAncmdiYSgzNCwgMjQzLCAyNTUsIDAuNiknIDogJ3JnYmEoOTQsIDIzNCwgMjEyLCAwLjMpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBwb3MueCAtIHBsYXRlVyAvIDIsIGxhYmVsWSAtIDEyLCBwbGF0ZVcsIHBsYXRlSCwgOCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNlNmZmZmEnO1xuICAgICAgICBjdHguZmlsbFRleHQobW9kLnNob3J0TmFtZSwgcG9zLngsIGxhYmVsWSk7XG5cbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0RvbmUgPyAnIzM0ZDM5OScgOiAnIzM4YmRmOCc7XG4gICAgICAgIGN0eC5maWxsVGV4dChpc0RvbmUgPyAnT05MSU5FIFx1MDBCNyAxMDAlJyA6IGBTRUNUT1IgMCR7bW9kLnNlY3Rvck51bWJlcn1gLCBwb3MueCwgbGFiZWxZICsgMTUpO1xuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2VjdG9ySWNvbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBpY29uOiBzdHJpbmcsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuXG4gICAgaWYgKGljb24gPT09ICdzb2xhcicpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCByICogMC40NiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoaSAqIE1hdGguUEkpIC8gNDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGN4ICsgTWF0aC5jb3MoYSkgKiByICogMC42OCwgY3kgKyBNYXRoLnNpbihhKSAqIHIgKiAwLjY4KTtcbiAgICAgICAgY3R4LmxpbmVUbyhjeCArIE1hdGguY29zKGEpICogciAqIDAuOTgsIGN5ICsgTWF0aC5zaW4oYSkgKiByICogMC45OCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGljb24gPT09ICd3aW5kJykge1xuICAgICAgLy8gV2luZCB0dXJiaW5lIGh1YiArIDMgYmxhZGVzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSArIHIgKiAwLjE1KTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgciAqIDAuOTUpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChpICogTWF0aC5QSSAqIDIpIC8gMyAtIE1hdGguUEkgLyAyICsgdGhpcy50aW1lICogMC44O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3gsIGN5IC0gciAqIDAuMDUpO1xuICAgICAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3MoYSkgKiByICogMC44NSwgY3kgLSByICogMC4wNSArIE1hdGguc2luKGEpICogciAqIDAuODUpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSAtIHIgKiAwLjA1LCAyLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfSBlbHNlIGlmIChpY29uID09PSAnYmF0dGVyeScpIHtcbiAgICAgIGN0eC5zdHJva2VSZWN0KGN4IC0gciAqIDAuNTUsIGN5IC0gciAqIDAuNjUsIHIgKiAxLjEsIHIgKiAxLjM1KTtcbiAgICAgIGN0eC5maWxsUmVjdChjeCAtIHIgKiAwLjI1LCBjeSAtIHIgKiAwLjg4LCByICogMC41LCByICogMC4yMik7XG4gICAgICBjdHguZmlsbFJlY3QoY3ggLSByICogMC4zNiwgY3kgKyByICogMC4wNSwgciAqIDAuNzIsIHIgKiAwLjQ1KTtcbiAgICB9IGVsc2UgaWYgKGljb24gPT09ICdzdXJ2ZXknKSB7XG4gICAgICAvLyAyeDIgdGFibGUgaWNvblxuICAgICAgY3R4LnN0cm9rZVJlY3QoY3ggLSByICogMC43NSwgY3kgLSByICogMC42NSwgciAqIDEuNSwgciAqIDEuMyk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSAtIHIgKiAwLjY1KTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgciAqIDAuNjUpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCAtIHIgKiAwLjc1LCBjeSk7XG4gICAgICBjdHgubGluZVRvKGN4ICsgciAqIDAuNzUsIGN5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTGlnaHRuaW5nIGdyaWQgYm9sdFxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCArIHIgKiAwLjE1LCBjeSAtIHIgKiAwLjkpO1xuICAgICAgY3R4LmxpbmVUbyhjeCAtIHIgKiAwLjQ1LCBjeSArIHIgKiAwLjA4KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyByICogMC4wNSwgY3kgKyByICogMC4wOCk7XG4gICAgICBjdHgubGluZVRvKGN4IC0gciAqIDAuMiwgY3kgKyByICogMC45KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyByICogMC41LCBjeSAtIHIgKiAwLjEyKTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5IC0gciAqIDAuMTIpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIGhpdFRlc3RIdWJOb2RlKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogc3RyaW5nIHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgY29uc3QgaGl0UiA9IHRoaXMud2lkdGggPCA3NjAgPyA0MiA6IDQ4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgTU9EVUxFUy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRIdWJOb2RlU2NyZWVuUG9zKGkpO1xuICAgICAgaWYgKE1hdGguaHlwb3QoeCAtIHBvcy54LCB5IC0gcG9zLnkpIDw9IGhpdFIpIHtcbiAgICAgICAgcmV0dXJuIE1PRFVMRVNbaV0uaWQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgLy8gLS0tIFNjYXR0ZXIgUGxvdCBDb29yZGluYXRlIFRyYW5zZm9ybXMgLS0tXG5cbiAgZGF0YVRvU2NyZWVuKG1vZDogU2NhdHRlck1vZHVsZSwgZHg6IG51bWJlciwgZHk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgciA9IHRoaXMucGxvdFJlY3Q7XG4gICAgY29uc3QgdHggPSAoZHggLSBtb2QueE1pbikgLyAobW9kLnhNYXggLSBtb2QueE1pbik7XG4gICAgY29uc3QgdHkgPSAoZHkgLSBtb2QueU1pbikgLyAobW9kLnlNYXggLSBtb2QueU1pbik7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHIueCArIHR4ICogci53LFxuICAgICAgeTogci55ICsgKDEgLSB0eSkgKiByLmgsXG4gICAgfTtcbiAgfVxuXG4gIHNjcmVlblRvRGF0YShtb2Q6IFNjYXR0ZXJNb2R1bGUsIHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHIgPSB0aGlzLnBsb3RSZWN0O1xuICAgIGNvbnN0IHR4ID0gKHN4IC0gci54KSAvIHIudztcbiAgICBjb25zdCB0eSA9IDEgLSAoc3kgLSByLnkpIC8gci5oO1xuICAgIGNvbnN0IHggPSBtb2QueE1pbiArIHR4ICogKG1vZC54TWF4IC0gbW9kLnhNaW4pO1xuICAgIGNvbnN0IHkgPSBtb2QueU1pbiArIHR5ICogKG1vZC55TWF4IC0gbW9kLnlNaW4pO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBNYXRoLm1heChtb2QueE1pbiwgTWF0aC5taW4obW9kLnhNYXgsIHgpKSxcbiAgICAgIHk6IE1hdGgubWF4KG1vZC55TWluLCBNYXRoLm1pbihtb2QueU1heCwgeSkpLFxuICAgIH07XG4gIH1cblxuICBoaXRUZXN0SGFuZGxlKHN0YXRlOiBTY2F0dGVyUmVuZGVyU3RhdGUsIGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogMSB8IDIgfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3Qgc3ggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHN5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IHAxID0gdGhpcy5kYXRhVG9TY3JlZW4oc3RhdGUubW9kdWxlLCBzdGF0ZS5oYW5kbGVzLngxLCBzdGF0ZS5oYW5kbGVzLnkxKTtcbiAgICBjb25zdCBwMiA9IHRoaXMuZGF0YVRvU2NyZWVuKHN0YXRlLm1vZHVsZSwgc3RhdGUuaGFuZGxlcy54Miwgc3RhdGUuaGFuZGxlcy55Mik7XG4gICAgY29uc3QgZDEgPSBNYXRoLmh5cG90KHN4IC0gcDEueCwgc3kgLSBwMS55KTtcbiAgICBjb25zdCBkMiA9IE1hdGguaHlwb3Qoc3ggLSBwMi54LCBzeSAtIHAyLnkpO1xuICAgIGNvbnN0IGhpdFIgPSAzNDtcbiAgICBpZiAoZDEgPD0gaGl0UiAmJiBkMSA8PSBkMikgcmV0dXJuIDE7XG4gICAgaWYgKGQyIDw9IGhpdFIpIHJldHVybiAyO1xuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgaGl0VGVzdFNjYXR0ZXJQb2ludChtb2Q6IFNjYXR0ZXJNb2R1bGUsIGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogU2NhdHRlclBvaW50IHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHN4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBzeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBsZXQgYmVzdDogU2NhdHRlclBvaW50IHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REID0gMjY7XG4gICAgZm9yIChjb25zdCBwdCBvZiBtb2QucG9pbnRzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuZGF0YVRvU2NyZWVuKG1vZCwgcHQueCwgcHQueSk7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChzeCAtIHNwLngsIHN5IC0gc3AueSk7XG4gICAgICBpZiAoZCA8IGJlc3REKSB7XG4gICAgICAgIGJlc3REID0gZDtcbiAgICAgICAgYmVzdCA9IHB0O1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NjYXR0ZXJTdHVkaW8oY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBTY2F0dGVyUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IG1vZHVsZTogbW9kLCBwaGFzZSwgZmxhZ2dlZElkcywgaGFuZGxlcywgcmVzaWR1YWxzIH0gPSBzdGF0ZTtcbiAgICBjb25zdCByID0gdGhpcy5wbG90UmVjdDtcblxuICAgIC8vIFBsb3QgY29udGFpbmVyIGJhY2tpbmcgY2FyZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDI0LCAzMCwgMC43OCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyNDMsIDI1NSwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCByLnggLSA1Niwgci55IC0gMjQsIHIudyArIDc2LCByLmggKyA3NCwgMTQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSW5uZXIgY2hhcnQgZmllbGRcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNSwgMzIsIDM5LCAwLjg1KSc7XG4gICAgY3R4LmZpbGxSZWN0KHIueCwgci55LCByLncsIHIuaCk7XG5cbiAgICAvLyBDaGFydCBncmlkbGluZXMgJiBheGlzIHRpY2tzXG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2NSwgMjQzLCAyNTIsIDAuNzUpJztcblxuICAgIGZvciAobGV0IHh2ID0gbW9kLnhNaW47IHh2IDw9IG1vZC54TWF4ICsgMC4wMDE7IHh2ICs9IG1vZC54U3RlcCkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmRhdGFUb1NjcmVlbihtb2QsIHh2LCBtb2QueU1pbik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg5NCwgMjM0LCAyMTIsIDAuMTQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhzcC54LCByLnkpO1xuICAgICAgY3R4LmxpbmVUbyhzcC54LCByLnkgKyByLmgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7TWF0aC5yb3VuZCh4dil9YCwgc3AueCwgci55ICsgci5oICsgOCk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgeXYgPSBtb2QueU1pbjsgeXYgPD0gbW9kLnlNYXggKyAwLjAwMTsgeXYgKz0gbW9kLnlTdGVwKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuZGF0YVRvU2NyZWVuKG1vZCwgbW9kLnhNaW4sIHl2KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDk0LCAyMzQsIDIxMiwgMC4xNCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHIueCwgc3AueSk7XG4gICAgICBjdHgubGluZVRvKHIueCArIHIudywgc3AueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke01hdGgucm91bmQoeXYpfWAsIHIueCAtIDEwLCBzcC55KTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBheGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoOTQsIDIzNCwgMjEyLCAwLjY1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oci54LCByLnkpO1xuICAgIGN0eC5saW5lVG8oci54LCByLnkgKyByLmgpO1xuICAgIGN0eC5saW5lVG8oci54ICsgci53LCByLnkgKyByLmgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEF4aXMgTGFiZWxzXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjYTVmM2ZjJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dChgJHttb2QueExhYmVsfSAoJHttb2QueFVuaXR9KWAsIHIueCArIHIudyAvIDIsIHIueSArIHIuaCArIDI4KTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShyLnggLSA0Miwgci55ICsgci5oIC8gMik7XG4gICAgY3R4LnJvdGF0ZSgtTWF0aC5QSSAvIDIpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGAke21vZC55TGFiZWx9ICgke21vZC55VW5pdH0pYCwgMCwgMCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIENsaXAgaW50ZXJpb3IgcGxvdCBlbGVtZW50cyBzbyB0cmVuZGxpbmVzL2JhbmRzIHN0YXkgY2xlYW5seSBpbnNpZGUgYXhlc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KHIueCwgci55LCByLncsIHIuaCk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIFBoYXNlIDQ6IENyaXNwIEZvcmVjYXN0IEJhbmQgaGlnaGxpZ2h0XG4gICAgaWYgKHBoYXNlID09PSAnZm9yZWNhc3QnKSB7XG4gICAgICBjb25zdCB0YXJnZXRTY3JlZW5YID0gdGhpcy5kYXRhVG9TY3JlZW4obW9kLCBtb2QuZm9yZWNhc3QudGFyZ2V0WCwgbW9kLnlNaW4pLng7XG4gICAgICBjb25zdCBiYW5kSGFsZlcgPSBNYXRoLm1heCgxNiwgci53ICogMC4wMzIpO1xuICAgICAgY29uc3QgYmFuZEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQodGFyZ2V0U2NyZWVuWCAtIGJhbmRIYWxmVywgMCwgdGFyZ2V0U2NyZWVuWCArIGJhbmRIYWxmVywgMCk7XG4gICAgICBiYW5kR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMzQsIDI0MywgMjU1LCAwLjAyKScpO1xuICAgICAgYmFuZEdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMzQsIDI0MywgMjU1LCAwLjI0KScpO1xuICAgICAgYmFuZEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDM0LCAyNDMsIDI1NSwgMC4wMiknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiYW5kR3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCh0YXJnZXRTY3JlZW5YIC0gYmFuZEhhbGZXLCByLnksIGJhbmRIYWxmVyAqIDIsIHIuaCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyNDMsIDI1NSwgMC44NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh0YXJnZXRTY3JlZW5YLCByLnkpO1xuICAgICAgY3R4LmxpbmVUbyh0YXJnZXRTY3JlZW5YLCByLnkgKyByLmgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICB9XG5cbiAgICAvLyBOb25saW5lYXIgY3VydmVkIGVmZmljaWVuY3kgYmFuZCAoTW9kdWxlIDQgaW4gZm9yZWNhc3QgcGhhc2UpXG4gICAgaWYgKG1vZC5jdXJ2ZUZuICYmIHBoYXNlID09PSAnZm9yZWNhc3QnKSB7XG4gICAgICB0aGlzLmRyYXdOb25saW5lYXJCYW5kKGN0eCwgbW9kKTtcbiAgICB9XG5cbiAgICAvLyBMaW5lYXIgVHJlbmRsaW5lLCBSZXNpZHVhbHMsIGFuZCBGb3JlY2FzdCBCYW5kIEludGVyc2VjdGlvbiAoUGhhc2VzIDMgJiA0KVxuICAgIGlmICghbW9kLmN1cnZlRm4gJiYgKHBoYXNlID09PSAndHJlbmRsaW5lJyB8fCBwaGFzZSA9PT0gJ2ZvcmVjYXN0JykgJiYgcmVzaWR1YWxzKSB7XG4gICAgICB0aGlzLmRyYXdMaW5lYXJUcmVuZGxpbmVBbmRSZXNpZHVhbHMoY3R4LCBzdGF0ZSwgcmVzaWR1YWxzKTtcbiAgICB9XG5cbiAgICAvLyBGb3JlY2FzdCBpbnRlcnNlY3Rpb24gbWFya2VyIG9uIFBoYXNlIDRcbiAgICBpZiAocGhhc2UgPT09ICdmb3JlY2FzdCcpIHtcbiAgICAgIGNvbnN0IHByZWRZID0gbW9kLmN1cnZlRm5cbiAgICAgICAgPyBtb2QuY3VydmVGbihtb2QuZm9yZWNhc3QudGFyZ2V0WClcbiAgICAgICAgOiByZXNpZHVhbHNcbiAgICAgICAgICA/IHJlc2lkdWFscy5zbG9wZSAqIG1vZC5mb3JlY2FzdC50YXJnZXRYICsgcmVzaWR1YWxzLmludGVyY2VwdFxuICAgICAgICAgIDogbW9kLmZvcmVjYXN0LmV4cGVjdGVkWTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gTWF0aC5tYXgobW9kLnlNaW4sIE1hdGgubWluKG1vZC55TWF4LCBwcmVkWSkpO1xuICAgICAgY29uc3QgaXAgPSB0aGlzLmRhdGFUb1NjcmVlbihtb2QsIG1vZC5mb3JlY2FzdC50YXJnZXRYLCBjbGFtcGVkWSk7XG5cbiAgICAgIC8vIEhvcml6b250YWwgZGFzaGVkIGd1aWRlIHRvIFktYXhpc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTAzLCAyNDksIDI1NSwgMC42NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhyLngsIGlwLnkpO1xuICAgICAgY3R4LmxpbmVUbyhpcC54LCBpcC55KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIC8vIEdsb3dpbmcgaW50ZXJzZWN0aW9uIGRpYW1vbmRcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogNSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMyMmYzZmYnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmYzZmYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoaXAueCwgaXAueSwgNi41ICsgcHVsc2UgKiAyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIH1cblxuICAgIC8vIFNjYXR0ZXIgcG9pbnRzXG4gICAgZm9yIChjb25zdCBwdCBvZiBtb2QucG9pbnRzKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuZGF0YVRvU2NyZWVuKG1vZCwgcHQueCwgcHQueSk7XG4gICAgICBjb25zdCBpc0ZsYWdnZWQgPSBmbGFnZ2VkSWRzLmhhcyhwdC5pZCk7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzdGF0ZS5ob3ZlcmVkUG9pbnRJZCA9PT0gcHQuaWQ7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBpZiAoaXNGbGFnZ2VkKSB7XG4gICAgICAgIC8vIFB1bHNpbmcgYW1iZXIvY29yYWwgb3V0bGllciByZXRpY2xlXG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogNSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY5ZjQzJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZjlmNDMnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgMTIgKyBwdWxzZSAqIDIuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmY2YjZiJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHNwLngsIHNwLnksIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmQxNjYnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnT1VUTElFUicsIHNwLngsIHNwLnkgLSAxOCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBHbG93aW5nIGN5YW4tdGVhbCBzY2F0dGVyIGRvdFxuICAgICAgICBpZiAoaXNIb3ZlcmVkICYmIHBoYXNlID09PSAnb3V0bGllcnMnKSB7XG4gICAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyMDksIDEwMiwgMC44NSknO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHguYXJjKHNwLngsIHNwLnksIDEzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMjJmM2ZmJztcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSBpc0hvdmVyZWQgPyAxNiA6IDEwO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNIb3ZlcmVkID8gJyNmZmZmZmYnIDogJyMzOGY1ZmYnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgaXNIb3ZlcmVkID8gNi44IDogNS41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNlMGZmZmUnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3AueCwgc3AueSwgMi4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7IC8vIGVuZCBwbG90IGNsaXBcblxuICAgIC8vIERyYXcgUGhhc2UgNCB0YXJnZXRYIGJhZGdlIGNsZWFubHkgYXQgdG9wIG9mIGZvcmVjYXN0IGJhbmRcbiAgICBpZiAocGhhc2UgPT09ICdmb3JlY2FzdCcpIHtcbiAgICAgIGNvbnN0IHRhcmdldFNjcmVlblggPSB0aGlzLmRhdGFUb1NjcmVlbihtb2QsIG1vZC5mb3JlY2FzdC50YXJnZXRYLCBtb2QueU1pbikueDtcbiAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IGBGT1JFQ0FTVCB4ID0gJHttb2QuZm9yZWNhc3QudGFyZ2V0WH0ke21vZC54VW5pdH1gO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjb25zdCBidyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZVRleHQpLndpZHRoICsgMTY7XG4gICAgICBjb25zdCBieCA9IE1hdGgubWF4KHIueCwgTWF0aC5taW4oci54ICsgci53IC0gYncsIHRhcmdldFNjcmVlblggLSBidyAvIDIpKTtcbiAgICAgIGNvbnN0IGJ5ID0gci55IC0gMjA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwODNhNDcnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyMmYzZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYngsIGJ5LCBidywgMjAsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzY3ZjlmZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYmFkZ2VUZXh0LCBieCArIGJ3IC8gMiwgYnkgKyAxMCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBkcmFnZ2FibGUgaGFuZGxlcyBvdXRzaWRlIGNsaXAgc28gdGhlaXIgZ2xvdyByaW5ncyBuZXZlciBjbGlwIGF0IGNoYXJ0IGVkZ2VcbiAgICBpZiAoIW1vZC5jdXJ2ZUZuICYmIHBoYXNlID09PSAndHJlbmRsaW5lJykge1xuICAgICAgdGhpcy5kcmF3VHJlbmRsaW5lSGFuZGxlKGN0eCwgbW9kLCBoYW5kbGVzLngxLCBoYW5kbGVzLnkxLCAnQScsIHN0YXRlLmFjdGl2ZUhhbmRsZSA9PT0gMSwgc3RhdGUuaG92ZXJlZEhhbmRsZSA9PT0gMSk7XG4gICAgICB0aGlzLmRyYXdUcmVuZGxpbmVIYW5kbGUoY3R4LCBtb2QsIGhhbmRsZXMueDIsIGhhbmRsZXMueTIsICdCJywgc3RhdGUuYWN0aXZlSGFuZGxlID09PSAyLCBzdGF0ZS5ob3ZlcmVkSGFuZGxlID09PSAyKTtcbiAgICB9XG5cbiAgICAvLyBIb3ZlciBjb29yZGluYXRlIHRvb2x0aXBcbiAgICBpZiAoc3RhdGUuaG92ZXJlZFBvaW50SWQgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHB0ID0gbW9kLnBvaW50cy5maW5kKChwKSA9PiBwLmlkID09PSBzdGF0ZS5ob3ZlcmVkUG9pbnRJZCk7XG4gICAgICBpZiAocHQpIHtcbiAgICAgICAgY29uc3Qgc3AgPSB0aGlzLmRhdGFUb1NjcmVlbihtb2QsIHB0LngsIHB0LnkpO1xuICAgICAgICBjb25zdCBsYWJlbCA9IGAoJHtwdC54fSR7bW9kLnhVbml0fSwgJHtwdC55fSR7bW9kLnlVbml0fSlgO1xuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoICsgMTQ7XG4gICAgICAgIGNvbnN0IHR4ID0gTWF0aC5tYXgoci54ICsgNCwgTWF0aC5taW4oci54ICsgci53IC0gdHcgLSA0LCBzcC54IC0gdHcgLyAyKSk7XG4gICAgICAgIGNvbnN0IHR5ID0gc3AueSA+IHIueSArIDM2ID8gc3AueSAtIDM0IDogc3AueSArIDE2O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNCwgMjIsIDI4LCAwLjk0KSc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyNDMsIDI1NSwgMC42KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHR4LCB0eSwgdHcsIDIyLCA2KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNlMGZmZmUnO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB0eCArIHR3IC8gMiwgdHkgKyAxMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd05vbmxpbmVhckJhbmQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIG1vZDogU2NhdHRlck1vZHVsZSk6IHZvaWQge1xuICAgIGlmICghbW9kLmN1cnZlRm4pIHJldHVybjtcbiAgICBjb25zdCBzdGVwcyA9IDQ4O1xuICAgIGNvbnN0IGJhbmRPZmZzZXQgPSAobW9kLnlNYXggLSBtb2QueU1pbikgKiAwLjA2NTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSBtb2QueE1pbiArICgobW9kLnhNYXggLSBtb2QueE1pbikgKiBpKSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeSA9IG1vZC5jdXJ2ZUZuKHgpICsgYmFuZE9mZnNldDtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5kYXRhVG9TY3JlZW4obW9kLCB4LCB5KTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHNwLngsIHNwLnkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHNwLngsIHNwLnkpO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gc3RlcHM7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB4ID0gbW9kLnhNaW4gKyAoKG1vZC54TWF4IC0gbW9kLnhNaW4pICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHkgPSBtb2QuY3VydmVGbih4KSAtIGJhbmRPZmZzZXQ7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuZGF0YVRvU2NyZWVuKG1vZCwgeCwgeSk7XG4gICAgICBjdHgubGluZVRvKHNwLngsIHNwLnkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDM0LCAyNDMsIDI1NSwgMC4xNiknO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDZW50ZXIgY3VydmUgbGluZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gbW9kLnhNaW4gKyAoKG1vZC54TWF4IC0gbW9kLnhNaW4pICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHkgPSBtb2QuY3VydmVGbih4KTtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5kYXRhVG9TY3JlZW4obW9kLCB4LCB5KTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHNwLngsIHNwLnkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHNwLngsIHNwLnkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzIyZjNmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuODtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyZjNmZic7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xpbmVhclRyZW5kbGluZUFuZFJlc2lkdWFscyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogU2NhdHRlclJlbmRlclN0YXRlLFxuICAgIHJlc2lkdWFsczogUmVzaWR1YWxTdGF0c1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBtb2QgPSBzdGF0ZS5tb2R1bGU7XG4gICAgY29uc3QgeyBzbG9wZSwgaW50ZXJjZXB0LCBpc0JhbGFuY2VkIH0gPSByZXNpZHVhbHM7XG5cbiAgICAvLyAxLiBTdWJ0bGUgdmVydGljYWwgcmVzaWR1YWwgc3RlbXMgZm9yIG5vbi1vdXRsaWVyIHBvaW50c1xuICAgIGZvciAoY29uc3QgcHQgb2YgbW9kLnBvaW50cykge1xuICAgICAgaWYgKHB0LmlzT3V0bGllciB8fCBzdGF0ZS5mbGFnZ2VkSWRzLmhhcyhwdC5pZCkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcHJlZFkgPSBzbG9wZSAqIHB0LnggKyBpbnRlcmNlcHQ7XG4gICAgICBjb25zdCBzcFB0ID0gdGhpcy5kYXRhVG9TY3JlZW4obW9kLCBwdC54LCBwdC55KTtcbiAgICAgIGNvbnN0IHNwTGluZSA9IHRoaXMuZGF0YVRvU2NyZWVuKG1vZCwgcHQueCwgcHJlZFkpO1xuICAgICAgY29uc3QgaXNBYm92ZSA9IHB0LnkgPiBwcmVkWTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQWJvdmUgPyAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNjUpJyA6ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC42NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbMywgM10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhzcFB0LngsIHNwUHQueSk7XG4gICAgICBjdHgubGluZVRvKHNwTGluZS54LCBzcExpbmUueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDIuIENyaXNwIGZvcmVjYXN0IGNvbmZpZGVuY2UgYmFuZCBhcm91bmQgdGhlIGZpdHRlZCBsaW5lXG4gICAgY29uc3QgeVN0YXJ0ID0gc2xvcGUgKiBtb2QueE1pbiArIGludGVyY2VwdDtcbiAgICBjb25zdCB5RW5kID0gc2xvcGUgKiBtb2QueE1heCArIGludGVyY2VwdDtcbiAgICBjb25zdCBwU3RhcnQgPSB0aGlzLmRhdGFUb1NjcmVlbihtb2QsIG1vZC54TWluLCB5U3RhcnQpO1xuICAgIGNvbnN0IHBFbmQgPSB0aGlzLmRhdGFUb1NjcmVlbihtb2QsIG1vZC54TWF4LCB5RW5kKTtcbiAgICBjb25zdCBiYW5kUHggPSAxNjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGlzQmFsYW5jZWQgPyAncmdiYSgzNCwgMjQzLCAyNTUsIDAuMTQpJyA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wOSknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBTdGFydC54LCBwU3RhcnQueSAtIGJhbmRQeCk7XG4gICAgY3R4LmxpbmVUbyhwRW5kLngsIHBFbmQueSAtIGJhbmRQeCk7XG4gICAgY3R4LmxpbmVUbyhwRW5kLngsIHBFbmQueSArIGJhbmRQeCk7XG4gICAgY3R4LmxpbmVUbyhwU3RhcnQueCwgcFN0YXJ0LnkgKyBiYW5kUHgpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gMy4gR2xvd2luZyBtYWluIHRyZW5kbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQmFsYW5jZWQgPyAnIzIyZjNmZicgOiAnIzM4YmRmOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGlzQmFsYW5jZWQgPyAzLjIgOiAyLjY7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gaXNCYWxhbmNlZCA/ICcjMjJmM2ZmJyA6ICcjMzhiZGY4JztcbiAgICBjdHguc2hhZG93Qmx1ciA9IGlzQmFsYW5jZWQgPyAxNiA6IDg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocFN0YXJ0LngsIHBTdGFydC55KTtcbiAgICBjdHgubGluZVRvKHBFbmQueCwgcEVuZC55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RyZW5kbGluZUhhbmRsZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBtb2Q6IFNjYXR0ZXJNb2R1bGUsXG4gICAgZHg6IG51bWJlcixcbiAgICBkeTogbnVtYmVyLFxuICAgIGxhYmVsOiBzdHJpbmcsXG4gICAgaXNBY3RpdmU6IGJvb2xlYW4sXG4gICAgaXNIb3ZlcmVkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHNwID0gdGhpcy5kYXRhVG9TY3JlZW4obW9kLCBkeCwgZHkpO1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogNC41KTtcbiAgICBjb25zdCByID0gaXNBY3RpdmUgPyAxNiA6IGlzSG92ZXJlZCA/IDE1IDogMTM7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIE91dGVyIGJlY2tvbmluZyByaW5nXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNBY3RpdmUgPyAnIzY3ZjlmZicgOiAncmdiYSgzNCwgMjQzLCAyNTUsIDAuNjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhzcC54LCBzcC55LCByICsgNiArIHB1bHNlICogMywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENvcmUgZ2xvd2luZyBoYW5kbGVcbiAgICBjdHguZmlsbFN0eWxlID0gaXNBY3RpdmUgPyAnIzIyZjNmZicgOiAnIzA4M2E0Nyc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2N2Y5ZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmYzZmYnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gaXNBY3RpdmUgPyAyMiA6IDE0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHNwLngsIHNwLnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gaXNBY3RpdmUgPyAnIzAzMTYxYycgOiAnI2UwZmZmZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQobGFiZWwsIHNwLngsIHNwLnkgKyAwLjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoeCwgeSwgdywgaCwgcmFkaXVzKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBNT0RVTEVTIH0gZnJvbSAnLi9kYXRhL21vZHVsZXMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9zeXN0ZW1zL2F1ZGlvJztcbmltcG9ydCB7IGV2YWx1YXRlUmVzaWR1YWxzLCBmb3JtYXRFcXVhdGlvbiB9IGZyb20gJy4vc3lzdGVtcy9tYXRoJztcbmltcG9ydCB7IERhc2hib2FyZFJlbmRlcmVyLCB0eXBlIEh1YlJlbmRlclN0YXRlLCB0eXBlIFNjYXR0ZXJSZW5kZXJTdGF0ZSB9IGZyb20gJy4vc3lzdGVtcy9yZW5kZXJlcic7XG5pbXBvcnQgdHlwZSB7XG4gIEFzc29jaWF0aW9uVHlwZSxcbiAgRGF0YXNldE1vZHVsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFJlc2lkdWFsU3RhdHMsXG4gIFNhdmVEYXRhLFxuICBTY2F0dGVyTW9kdWxlLFxuICBTY2F0dGVyUGhhc2UsXG4gIFNjcmVlbk1vZGUsXG4gIFR3b1dheVRhYmxlTW9kdWxlLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc29sYXJfdHJlbmRsaW5lX3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRNb2R1bGVzOiBbXSxcbiAgaGlnaFNjb3JlOiAwLFxuICB0b3RhbFNjb3JlOiAwLFxuICBtb2R1bGVCZXN0U2NvcmVzOiB7fSxcbn07XG5cbmNsYXNzIFNvbGFyVHJlbmRsaW5lR2FtZSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogRGFzaGJvYXJkUmVuZGVyZXI7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcblxuICAvLyBHYW1lICYgcHJvZ3Jlc3Npb24gc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHZpZXc6ICd0aXRsZScgfCAnaHViJyB8ICdzY2F0dGVyJyB8ICd0YWJsZScgfCAnY29tcGxldGUnID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIGNvbXBsZXRlZElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gSHViIGludGVyYWN0aW9uIHN0YXRlXG4gIHByaXZhdGUgaG92ZXJlZEh1YklkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICAvLyBBY3RpdmUgbW9kdWxlIHN0YXRlXG4gIHByaXZhdGUgYWN0aXZlTW9kdWxlOiBEYXRhc2V0TW9kdWxlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NhdHRlclBoYXNlOiBTY2F0dGVyUGhhc2UgPSAnY2xhc3NpZnknO1xuICBwcml2YXRlIHRhYmxlUGhhc2U6ICd0YWJsZV9maWxsJyB8ICd0YWJsZV9pbnNpZ2h0JyA9ICd0YWJsZV9maWxsJztcbiAgcHJpdmF0ZSBmbGFnZ2VkT3V0bGllcnMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgcHJpdmF0ZSBoYW5kbGVzID0geyB4MTogMTAsIHkxOiA0MCwgeDI6IDkwLCB5MjogNjAgfTtcbiAgcHJpdmF0ZSBhY3RpdmVIYW5kbGU6IDEgfCAyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZEhhbmRsZTogMSB8IDIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkUG9pbnRJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzaWR1YWxzOiBSZXNpZHVhbFN0YXRzIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbW9kdWxlTWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIGZvcmVjYXN0U3VibWl0dGVkWTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZm9yZWNhc3RDb3JyZWN0ID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdENvbXBsZXRlZFN1bW1hcnkgPSAnJztcbiAgcHJpdmF0ZSBsYXN0Q29tcGxldGVkUG9pbnRzID0gMDtcblxuICAvLyBMb29wIHRpbWluZ1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIHRpY2tBY2N1bXVsYXRvciA9IDA7XG5cbiAgLy8gRE9NIEVsZW1lbnRzXG4gIHByaXZhdGUgZWxUb3BIdWQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkh1YiE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsSHVkU2VjdG9yITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxQb3dlckZpbGwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFBvd2VyQ291bnQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFNjb3JlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blN0YXJ0ITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWJEb2NrITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWJTdGF0dXMhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk5leHRNb2QhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1YlN0cmlwITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTY2F0dGVyUGFuZWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjYXR0ZXJUYWchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjYXR0ZXJUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NhdHRlclN0ZXBzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTY2F0dGVyQm9keSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NhdHRlckZlZWRiYWNrITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUYWJsZVN0dWRpbyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGFibGVUYWchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhYmxlVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhYmxlQnJpZWYhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhYmxlTW9kZUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSYXdUYWJsZVdyYXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEZyZXFUYWJsZUhlYWRpbmchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEZyZXFUYWJsZVdyYXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkNoZWNrVGFibGUhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkhpbnRUYWJsZSE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsVGFibGVJbnNpZ2h0Qm94ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUYWJsZUZlZWRiYWNrITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb21wbGV0ZU1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb21wbGV0ZVRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb21wbGV0ZVN1bW1hcnkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbXBsZXRlUG9pbnRzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb21wbGV0ZUdyaWQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkNvbXBsZXRlTmV4dCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuQ29tcGxldGVIdWIhOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkYXNoYm9hcmQtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBEYXNoYm9hcmRSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5zb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgICB0aGlzLmJpbmREb20oKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpLFxuICAgICAgdGhpcy5zb3VuZC5wcmVsb2FkKCkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKSxcbiAgICAgIHRoaXMuaHlkcmF0ZVNhdmUoKSxcbiAgICBdKTtcblxuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMudXBkYXRlVG9wSHVkKCk7XG4gICAgdGhpcy5yZW5kZXJIdWJTdHJpcCgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG5cbiAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMubG9vcCh0aGlzLmxhc3RUcyk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICBjb25zdCB2YWxpZElkcyA9IG5ldyBTZXQoTU9EVUxFUy5tYXAoKG0pID0+IG0uaWQpKTtcbiAgICAgICAgY29uc3QgY29tcGxldGVkID0gQXJyYXkuaXNBcnJheShsb2FkZWQuY29tcGxldGVkTW9kdWxlcylcbiAgICAgICAgICA/IGxvYWRlZC5jb21wbGV0ZWRNb2R1bGVzLmZpbHRlcigoaWQpID0+IHR5cGVvZiBpZCA9PT0gJ3N0cmluZycgJiYgdmFsaWRJZHMuaGFzKGlkKSlcbiAgICAgICAgICA6IFtdO1xuICAgICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAgICAgLi4ubG9hZGVkLFxuICAgICAgICAgIGNvbXBsZXRlZE1vZHVsZXM6IGNvbXBsZXRlZCxcbiAgICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuaGlnaFNjb3JlKSA/IGxvYWRlZC5oaWdoU2NvcmUgOiAwLFxuICAgICAgICAgIHRvdGFsU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQudG90YWxTY29yZSkgPyBsb2FkZWQudG90YWxTY29yZSA6IDAsXG4gICAgICAgICAgbW9kdWxlQmVzdFNjb3JlczpcbiAgICAgICAgICAgIGxvYWRlZC5tb2R1bGVCZXN0U2NvcmVzICYmIHR5cGVvZiBsb2FkZWQubW9kdWxlQmVzdFNjb3JlcyA9PT0gJ29iamVjdCdcbiAgICAgICAgICAgICAgPyBsb2FkZWQubW9kdWxlQmVzdFNjb3Jlc1xuICAgICAgICAgICAgICA6IHt9LFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmNvbXBsZXRlZElkcyA9IG5ldyBTZXQoY29tcGxldGVkKTtcbiAgICAgICAgdGhpcy5zY29yZSA9IHRoaXMuc2F2ZS50b3RhbFNjb3JlO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBjb21wbGV0ZWRNb2R1bGVzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkSWRzKSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICB0b3RhbFNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbW9kdWxlQmVzdFNjb3JlczogeyAuLi50aGlzLnNhdmUubW9kdWxlQmVzdFNjb3JlcyB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZSA9IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlKS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRG9tKCk6IHZvaWQge1xuICAgIGNvbnN0IHEgPSA8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKSA9PiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCkgYXMgVDtcbiAgICB0aGlzLmVsVG9wSHVkID0gcSgndG9wLWh1ZCcpO1xuICAgIHRoaXMuZWxCdG5IdWIgPSBxKCdidG4taHViJyk7XG4gICAgdGhpcy5lbEh1ZFNlY3RvciA9IHEoJ2h1ZC1zZWN0b3ItbGFiZWwnKTtcbiAgICB0aGlzLmVsUG93ZXJGaWxsID0gcSgncG93ZXItZmlsbCcpO1xuICAgIHRoaXMuZWxQb3dlckNvdW50ID0gcSgncG93ZXItY291bnQnKTtcbiAgICB0aGlzLmVsSHVkU2NvcmUgPSBxKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmVsQnRuTXV0ZSA9IHEoJ2J0bi1tdXRlJyk7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheSA9IHEoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmVsQnRuU3RhcnQgPSBxKCdidG4tc3RhcnQnKTtcbiAgICB0aGlzLmVsSHViRG9jayA9IHEoJ2h1Yi1kb2NrJyk7XG4gICAgdGhpcy5lbEh1YlN0YXR1cyA9IHEoJ2h1Yi1zdGF0dXMtdGV4dCcpO1xuICAgIHRoaXMuZWxCdG5OZXh0TW9kID0gcSgnYnRuLW5leHQtbW9kdWxlJyk7XG4gICAgdGhpcy5lbEh1YlN0cmlwID0gcSgnaHViLW1vZHVsZS1zdHJpcCcpO1xuICAgIHRoaXMuZWxTY2F0dGVyUGFuZWwgPSBxKCdzY2F0dGVyLXBhbmVsJyk7XG4gICAgdGhpcy5lbFNjYXR0ZXJUYWcgPSBxKCdzY2F0dGVyLXNlY3Rvci10YWcnKTtcbiAgICB0aGlzLmVsU2NhdHRlclRpdGxlID0gcSgnc2NhdHRlci10aXRsZScpO1xuICAgIHRoaXMuZWxTY2F0dGVyU3RlcHMgPSBxKCdzY2F0dGVyLXN0ZXBzJyk7XG4gICAgdGhpcy5lbFNjYXR0ZXJCb2R5ID0gcSgnc2NhdHRlci1ib2R5Jyk7XG4gICAgdGhpcy5lbFNjYXR0ZXJGZWVkYmFjayA9IHEoJ3NjYXR0ZXItZmVlZGJhY2snKTtcbiAgICB0aGlzLmVsVGFibGVTdHVkaW8gPSBxKCd0YWJsZS1zdHVkaW8nKTtcbiAgICB0aGlzLmVsVGFibGVUYWcgPSBxKCd0YWJsZS1zZWN0b3ItdGFnJyk7XG4gICAgdGhpcy5lbFRhYmxlVGl0bGUgPSBxKCd0YWJsZS10aXRsZScpO1xuICAgIHRoaXMuZWxUYWJsZUJyaWVmID0gcSgndGFibGUtYnJpZWYnKTtcbiAgICB0aGlzLmVsVGFibGVNb2RlQmFkZ2UgPSBxKCd0YWJsZS1tb2RlLWJhZGdlJyk7XG4gICAgdGhpcy5lbFJhd1RhYmxlV3JhcCA9IHEoJ3Jhdy10YWJsZS13cmFwJyk7XG4gICAgdGhpcy5lbEZyZXFUYWJsZUhlYWRpbmcgPSBxKCdmcmVxLXRhYmxlLWhlYWRpbmcnKTtcbiAgICB0aGlzLmVsRnJlcVRhYmxlV3JhcCA9IHEoJ2ZyZXEtdGFibGUtd3JhcCcpO1xuICAgIHRoaXMuZWxCdG5DaGVja1RhYmxlID0gcSgnYnRuLWNoZWNrLXRhYmxlJyk7XG4gICAgdGhpcy5lbEJ0bkhpbnRUYWJsZSA9IHEoJ2J0bi1oaW50LXRhYmxlJyk7XG4gICAgdGhpcy5lbFRhYmxlSW5zaWdodEJveCA9IHEoJ3RhYmxlLWluc2lnaHQtYm94Jyk7XG4gICAgdGhpcy5lbFRhYmxlRmVlZGJhY2sgPSBxKCd0YWJsZS1mZWVkYmFjaycpO1xuICAgIHRoaXMuZWxDb21wbGV0ZU1vZGFsID0gcSgnY29tcGxldGUtbW9kYWwnKTtcbiAgICB0aGlzLmVsQ29tcGxldGVUaXRsZSA9IHEoJ2NvbXBsZXRlLXRpdGxlJyk7XG4gICAgdGhpcy5lbENvbXBsZXRlU3VtbWFyeSA9IHEoJ2NvbXBsZXRlLXN1bW1hcnknKTtcbiAgICB0aGlzLmVsQ29tcGxldGVQb2ludHMgPSBxKCdjb21wbGV0ZS1wb2ludHMnKTtcbiAgICB0aGlzLmVsQ29tcGxldGVHcmlkID0gcSgnY29tcGxldGUtZ3JpZCcpO1xuICAgIHRoaXMuZWxCdG5Db21wbGV0ZU5leHQgPSBxKCdidG4tY29tcGxldGUtbmV4dCcpO1xuICAgIHRoaXMuZWxCdG5Db21wbGV0ZUh1YiA9IHEoJ2J0bi1jb21wbGV0ZS1odWInKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG5cbiAgICB0aGlzLmVsQnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpKTtcbiAgICB0aGlzLmVsQnRuSHViLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwb3AnKTtcbiAgICAgIHRoaXMub3Blbkh1YigpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsQnRuTmV4dE1vZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLmdldFJlY29tbWVuZGVkTW9kdWxlKCk7XG4gICAgICB0aGlzLm9wZW5Nb2R1bGUobmV4dC5pZCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0bkNvbXBsZXRlTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLmdldFJlY29tbWVuZGVkTW9kdWxlKCk7XG4gICAgICB0aGlzLm9wZW5Nb2R1bGUobmV4dC5pZCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0bkNvbXBsZXRlSHViLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwb3AnKTtcbiAgICAgIHRoaXMub3Blbkh1YigpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxCdG5DaGVja1RhYmxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy52ZXJpZnlUd29XYXlUYWJsZSgpKTtcbiAgICB0aGlzLmVsQnRuSGludFRhYmxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zaG93VGFibGVIaW50KCkpO1xuXG4gICAgLy8gUG9pbnRlciBldmVudHMgb24gY2FudmFzIGZvciBIdWIgbm9kZSBjbGlja3MsIE91dGxpZXIgZmxhZ2dpbmcsIGFuZCBUcmVuZGxpbmUgaGFuZGxlIGRyYWdnaW5nXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4gdGhpcy5vbkNhbnZhc1BvaW50ZXJEb3duKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4gdGhpcy5vbkNhbnZhc1BvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKCkgPT4gdGhpcy5vbkNhbnZhc1BvaW50ZXJVcCgpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsICgpID0+IHRoaXMub25DYW52YXNQb2ludGVyVXAoKSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy52aWV3ID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRXNjYXBlJyAmJiAodGhpcy52aWV3ID09PSAnc2NhdHRlcicgfHwgdGhpcy52aWV3ID09PSAndGFibGUnKSkge1xuICAgICAgICB0aGlzLm9wZW5IdWIoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgY29uc3Qgc2lkZVcgPSB3aW5kb3cuaW5uZXJXaWR0aCA8IDc2MCA/IDAgOiB3aW5kb3cuaW5uZXJXaWR0aCA8IDkyMCA/IDMxNiA6IDM2ODtcbiAgICBjb25zdCB0b3BIID0gd2luZG93LmlubmVySGVpZ2h0IDwgNDUwID8gNTQgOiA3MjtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFJlc2VydmVkSW5zZXRzKHNpZGVXLCB0b3BILCAyNCk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBzZWxmLnNjb3JlLFxuICAgICAgICAgIGxpdmVzOiBzZWxmLmxpdmVzLFxuICAgICAgICAgIGNvbXBsZXRlZENvdW50OiBzZWxmLmNvbXBsZXRlZElkcy5zaXplLFxuICAgICAgICAgIHRvdGFsTW9kdWxlczogTU9EVUxFUy5sZW5ndGgsXG4gICAgICAgICAgYWN0aXZlTW9kdWxlSWQ6IHNlbGYuYWN0aXZlTW9kdWxlPy5pZCA/PyBudWxsLFxuICAgICAgICAgIHBoYXNlOlxuICAgICAgICAgICAgc2VsZi52aWV3ID09PSAnc2NhdHRlcidcbiAgICAgICAgICAgICAgPyBzZWxmLnNjYXR0ZXJQaGFzZVxuICAgICAgICAgICAgICA6IHNlbGYudmlldyA9PT0gJ3RhYmxlJ1xuICAgICAgICAgICAgICAgID8gc2VsZi50YWJsZVBoYXNlXG4gICAgICAgICAgICAgICAgOiBudWxsLFxuICAgICAgICAgIHBsYXllcjoge1xuICAgICAgICAgICAgYWN0aXZlU2VjdG9yOiBzZWxmLmFjdGl2ZU1vZHVsZT8uc2VjdG9yTnVtYmVyID8/IDAsXG4gICAgICAgICAgICBncmlkUG93ZXJQY3Q6IE1hdGgucm91bmQoKHNlbGYuY29tcGxldGVkSWRzLnNpemUgLyBNT0RVTEVTLmxlbmd0aCkgKiAxMDApLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMucmVuZGVyZXIudXBkYXRlKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9wZW5Nb2R1bGU6IChpZDogc3RyaW5nKSA9PiB0aGlzLm9wZW5Nb2R1bGUoaWQpLFxuICAgICAgdHJpZ2dlclB1bHNlOiAoKSA9PiB0aGlzLnJlbmRlcmVyLnRyaWdnZXJFbmVyZ3lXYXZlKDAuNSwgMC41KSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRSZWNvbW1lbmRlZE1vZHVsZSgpOiBEYXRhc2V0TW9kdWxlIHtcbiAgICBjb25zdCBmaXJzdEluY29tcGxldGUgPSBNT0RVTEVTLmZpbmQoKG0pID0+ICF0aGlzLmNvbXBsZXRlZElkcy5oYXMobS5pZCkpO1xuICAgIHJldHVybiBmaXJzdEluY29tcGxldGUgPz8gTU9EVUxFU1swXTtcbiAgfVxuXG4gIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdwb3AnKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJFbmVyZ3lXYXZlKDAuNSwgMC41KTtcbiAgICB0aGlzLm9wZW5IdWIoKTtcbiAgfVxuXG4gIHByaXZhdGUgb3Blbkh1YigpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXcgPSAnaHViJztcbiAgICB0aGlzLmFjdGl2ZU1vZHVsZSA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsU2NhdHRlclBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxUYWJsZVN0dWRpby5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsQ29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVG9wSHVkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxCdG5IdWIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEh1YkRvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEh1ZFNlY3Rvci50ZXh0Q29udGVudCA9ICdNSUNST0dSSUQgSFVCJztcbiAgICB0aGlzLnVwZGF0ZVRvcEh1ZCgpO1xuICAgIHRoaXMucmVuZGVySHViU3RyaXAoKTtcbiAgfVxuXG4gIG9wZW5Nb2R1bGUobW9kdWxlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG1vZCA9IE1PRFVMRVMuZmluZCgobSkgPT4gbS5pZCA9PT0gbW9kdWxlSWQpO1xuICAgIGlmICghbW9kKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheSgncG9wJyk7XG4gICAgdGhpcy5hY3RpdmVNb2R1bGUgPSBtb2Q7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5tb2R1bGVNaXN0YWtlcyA9IDA7XG5cbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxIdWJEb2NrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxDb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxUb3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEJ0bkh1Yi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsSHVkU2VjdG9yLnRleHRDb250ZW50ID0gbW9kLnNlY3RvclRhZztcblxuICAgIGlmIChtb2Qua2luZCA9PT0gJ3NjYXR0ZXInKSB7XG4gICAgICB0aGlzLnZpZXcgPSAnc2NhdHRlcic7XG4gICAgICB0aGlzLmVsVGFibGVTdHVkaW8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsU2NhdHRlclBhbmVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5pbml0U2NhdHRlck1vZHVsZShtb2QpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnZpZXcgPSAndGFibGUnO1xuICAgICAgdGhpcy5lbFNjYXR0ZXJQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxUYWJsZVN0dWRpby5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaW5pdFRhYmxlTW9kdWxlKG1vZCk7XG4gICAgfVxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgdGhpcy51cGRhdGVUb3BIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuc291bmQuaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRvcEh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKCh0aGlzLmNvbXBsZXRlZElkcy5zaXplIC8gTU9EVUxFUy5sZW5ndGgpICogMTAwKTtcbiAgICB0aGlzLmVsUG93ZXJGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuZWxQb3dlckNvdW50LnRleHRDb250ZW50ID0gYCR7dGhpcy5jb21wbGV0ZWRJZHMuc2l6ZX0vJHtNT0RVTEVTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWxIdWRTY29yZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2NvcmV9YDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHViU3RyaXAoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjID0gdGhpcy5nZXRSZWNvbW1lbmRlZE1vZHVsZSgpO1xuICAgIGNvbnN0IGFsbERvbmUgPSB0aGlzLmNvbXBsZXRlZElkcy5zaXplID49IE1PRFVMRVMubGVuZ3RoO1xuICAgIHRoaXMuZWxCdG5OZXh0TW9kLnRleHRDb250ZW50ID0gYWxsRG9uZVxuICAgICAgPyAnUkVQTEFZIFNFQ1RPUiAwMSdcbiAgICAgIDogYExBVU5DSCBTRUNUT1IgMCR7cmVjLnNlY3Rvck51bWJlcn1gO1xuICAgIHRoaXMuZWxIdWJTdGF0dXMudGV4dENvbnRlbnQgPSBhbGxEb25lXG4gICAgICA/ICdBbGwgNSBjbGVhbi1lbmVyZ3kgbWljcm9ncmlkIHNlY3RvcnMgYXJlIG9ubGluZSEgUmVwbGF5IGFueSBtb2R1bGUgdG8gaW1wcm92ZSB5b3VyIGZvcmVjYXN0IHNjb3JlLidcbiAgICAgIDogYFNlbGVjdCBhbnkgZ2xvd2luZyBtaWNyb2dyaWQgbm9kZSBvciBsYXVuY2ggJHtyZWMuc2hvcnROYW1lfS5gO1xuXG4gICAgdGhpcy5lbEh1YlN0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbW9kIG9mIE1PRFVMRVMpIHtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLmNvbXBsZXRlZElkcy5oYXMobW9kLmlkKTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgbW9kdWxlLXBpbGwke2RvbmUgPyAnIGRvbmUnIDogJyd9JHttb2QuaWQgPT09IHJlYy5pZCAmJiAhYWxsRG9uZSA/ICcgcmVjb21tZW5kZWQnIDogJyd9YDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1udW1cIj4ke2RvbmUgPyAnXHUyNUNGIE9OTElORScgOiBgU0VDVE9SIDAke21vZC5zZWN0b3JOdW1iZXJ9YH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1uYW1lXCI+JHttb2Quc2hvcnROYW1lfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsLXR5cGVcIj4ke21vZC5raW5kID09PSAnc2NhdHRlcicgPyAnU2NhdHRlciAmIFRyZW5kbGluZScgOiAnVHdvLVdheSBUYWJsZSd9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMub3Blbk1vZHVsZShtb2QuaWQpKTtcbiAgICAgIHRoaXMuZWxIdWJTdHJpcC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gU0NBVFRFUiBQTE9UICYgVFJFTkRMSU5FLUZJVFRJTkcgU1RVRElPXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIGluaXRTY2F0dGVyTW9kdWxlKG1vZDogU2NhdHRlck1vZHVsZSk6IHZvaWQge1xuICAgIHRoaXMuc2NhdHRlclBoYXNlID0gJ2NsYXNzaWZ5JztcbiAgICB0aGlzLmZsYWdnZWRPdXRsaWVycy5jbGVhcigpO1xuICAgIHRoaXMuaGFuZGxlcyA9IHsgLi4ubW9kLmluaXRpYWxIYW5kbGVzIH07XG4gICAgdGhpcy5hY3RpdmVIYW5kbGUgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZEhhbmRsZSA9IG51bGw7XG4gICAgdGhpcy5ob3ZlcmVkUG9pbnRJZCA9IG51bGw7XG4gICAgdGhpcy5mb3JlY2FzdFN1Ym1pdHRlZFkgPSBudWxsO1xuICAgIHRoaXMuZm9yZWNhc3RDb3JyZWN0ID0gZmFsc2U7XG4gICAgdGhpcy5yZWNhbGNSZXNpZHVhbHMobW9kKTtcblxuICAgIHRoaXMuZWxTY2F0dGVyVGFnLnRleHRDb250ZW50ID0gbW9kLnNlY3RvclRhZztcbiAgICB0aGlzLmVsU2NhdHRlclRpdGxlLnRleHRDb250ZW50ID0gbW9kLnRpdGxlO1xuICAgIHRoaXMuaGlkZUZlZWRiYWNrKHRoaXMuZWxTY2F0dGVyRmVlZGJhY2spO1xuICAgIHRoaXMucmVuZGVyU2NhdHRlclNpZGVQYW5lbChtb2QpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNhbGNSZXNpZHVhbHMobW9kOiBTY2F0dGVyTW9kdWxlKTogdm9pZCB7XG4gICAgdGhpcy5yZXNpZHVhbHMgPSBldmFsdWF0ZVJlc2lkdWFscyhcbiAgICAgIG1vZC5wb2ludHMsXG4gICAgICB0aGlzLmhhbmRsZXMueDEsXG4gICAgICB0aGlzLmhhbmRsZXMueTEsXG4gICAgICB0aGlzLmhhbmRsZXMueDIsXG4gICAgICB0aGlzLmhhbmRsZXMueTIsXG4gICAgICBtb2QueU1heCAtIG1vZC55TWluXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2NhdHRlclN0ZXBQaWxscyhtb2Q6IFNjYXR0ZXJNb2R1bGUpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwczogeyBpZDogU2NhdHRlclBoYXNlOyBsYWJlbDogc3RyaW5nIH1bXSA9IG1vZC5jdXJ2ZUZuXG4gICAgICA/IFtcbiAgICAgICAgICB7IGlkOiAnY2xhc3NpZnknLCBsYWJlbDogJzEuIFBhdHRlcm4nIH0sXG4gICAgICAgICAgeyBpZDogJ291dGxpZXJzJywgbGFiZWw6ICcyLiBPdXRsaWVycycgfSxcbiAgICAgICAgICB7IGlkOiAnZm9yZWNhc3QnLCBsYWJlbDogJzMuIEZvcmVjYXN0JyB9LFxuICAgICAgICBdXG4gICAgICA6IFtcbiAgICAgICAgICB7IGlkOiAnY2xhc3NpZnknLCBsYWJlbDogJzEuIFBhdHRlcm4nIH0sXG4gICAgICAgICAgeyBpZDogJ291dGxpZXJzJywgbGFiZWw6ICcyLiBPdXRsaWVycycgfSxcbiAgICAgICAgICB7IGlkOiAndHJlbmRsaW5lJywgbGFiZWw6ICczLiBUcmVuZGxpbmUnIH0sXG4gICAgICAgICAgeyBpZDogJ2ZvcmVjYXN0JywgbGFiZWw6ICc0LiBGb3JlY2FzdCcgfSxcbiAgICAgICAgXTtcbiAgICBjb25zdCBjdXJyZW50SWR4ID0gc3RlcHMuZmluZEluZGV4KChzKSA9PiBzLmlkID09PSB0aGlzLnNjYXR0ZXJQaGFzZSk7XG4gICAgdGhpcy5lbFNjYXR0ZXJTdGVwcy5pbm5lckhUTUwgPSBzdGVwc1xuICAgICAgLm1hcCgocywgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGNscyA9IGlkeCA8IGN1cnJlbnRJZHggPyAnZG9uZScgOiBpZHggPT09IGN1cnJlbnRJZHggPyAnYWN0aXZlJyA6ICcnO1xuICAgICAgICByZXR1cm4gYDxzcGFuIGNsYXNzPVwic3RlcC1waWxsICR7Y2xzfVwiPiR7cy5sYWJlbH08L3NwYW4+YDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjYXR0ZXJTaWRlUGFuZWwobW9kOiBTY2F0dGVyTW9kdWxlKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJTY2F0dGVyU3RlcFBpbGxzKG1vZCk7XG4gICAgdGhpcy5lbFNjYXR0ZXJCb2R5LmlubmVySFRNTCA9ICcnO1xuXG4gICAgaWYgKHRoaXMuc2NhdHRlclBoYXNlID09PSAnY2xhc3NpZnknKSB7XG4gICAgICBjb25zdCBndWlkZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3AnKTtcbiAgICAgIGd1aWRlLmNsYXNzTmFtZSA9ICdwaGFzZS1ndWlkZSc7XG4gICAgICBndWlkZS50ZXh0Q29udGVudCA9IGBJbnNwZWN0IHRoZSBzY2F0dGVyIHBsb3QgKCR7bW9kLnlMYWJlbH0gdnMuICR7bW9kLnhMYWJlbH0pLiBXaGF0IHR5cGUgb2YgYXNzb2NpYXRpb24gZG8gdGhlIHBvaW50cyBzaG93P2A7XG4gICAgICB0aGlzLmVsU2NhdHRlckJvZHkuYXBwZW5kQ2hpbGQoZ3VpZGUpO1xuXG4gICAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBncmlkLmNsYXNzTmFtZSA9ICdjaG9pY2UtZ3JpZCc7XG4gICAgICBjb25zdCBvcHRzOiB7IGlkOiBBc3NvY2lhdGlvblR5cGU7IGxhYmVsOiBzdHJpbmcgfVtdID0gW1xuICAgICAgICB7IGlkOiAncG9zaXRpdmUnLCBsYWJlbDogJ1Bvc2l0aXZlIExpbmVhcicgfSxcbiAgICAgICAgeyBpZDogJ25lZ2F0aXZlJywgbGFiZWw6ICdOZWdhdGl2ZSBMaW5lYXInIH0sXG4gICAgICAgIHsgaWQ6ICdub25saW5lYXInLCBsYWJlbDogJ05vbmxpbmVhciBDdXJ2ZScgfSxcbiAgICAgICAgeyBpZDogJ25vbmUnLCBsYWJlbDogJ05vIEFzc29jaWF0aW9uJyB9LFxuICAgICAgXTtcbiAgICAgIGZvciAoY29uc3Qgb3B0IG9mIG9wdHMpIHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9IG9wdC5sYWJlbDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVBc3NvY2lhdGlvbkNob2ljZShtb2QsIG9wdC5pZCwgYnRuKSk7XG4gICAgICAgIGdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZWxTY2F0dGVyQm9keS5hcHBlbmRDaGlsZChncmlkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY2F0dGVyUGhhc2UgPT09ICdvdXRsaWVycycpIHtcbiAgICAgIGNvbnN0IHRvdGFsT3V0bGllcnMgPSBtb2QucG9pbnRzLmZpbHRlcigocCkgPT4gcC5pc091dGxpZXIpLmxlbmd0aDtcbiAgICAgIGNvbnN0IGd1aWRlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgZ3VpZGUuY2xhc3NOYW1lID0gJ3BoYXNlLWd1aWRlJztcbiAgICAgIGd1aWRlLnRleHRDb250ZW50ID0gYFRhcCBvciBjbGljayAke3RvdGFsT3V0bGllcnMgPT09IDEgPyAndGhlIDEgb3V0bGllciBwb2ludCcgOiBgdGhlICR7dG90YWxPdXRsaWVyc30gb3V0bGllciBwb2ludHNgfSBseWluZyBmYXIgZnJvbSB0aGUgbWFpbiBjbHVzdGVyIHRvIGZsYWcgJHt0b3RhbE91dGxpZXJzID09PSAxID8gJ2l0JyA6ICd0aGVtJ30uYDtcbiAgICAgIHRoaXMuZWxTY2F0dGVyQm9keS5hcHBlbmRDaGlsZChndWlkZSk7XG5cbiAgICAgIGNvbnN0IGJveCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYm94LmNsYXNzTmFtZSA9ICd0ZWxlbWV0cnktYm94JztcbiAgICAgIGJveC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmaXQtcm93XCI+XG4gICAgICAgICAgPHNwYW4+T1VUTElFUlMgRkxBR0dFRDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBpZD1cIm91dGxpZXItY291bnQtdmFsXCIgY2xhc3M9XCJtb25vLXZhbFwiIHN0eWxlPVwiY29sb3I6IHZhcigtLWFtYmVyKVwiPiR7dGhpcy5mbGFnZ2VkT3V0bGllcnMuc2l6ZX0gLyAke3RvdGFsT3V0bGllcnN9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwaGFzZS1zdWJcIj5GbGFnZ2VkIG91dGxpZXJzIGFyZSBleGNsdWRlZCB3aGVuIGZpdHRpbmcgdGhlIHRyZW5kbGluZSBzbyBzZW5zb3Igc3Bpa2VzIGRvbid0IHNrZXcgeW91ciBmb3JlY2FzdC48L3A+XG4gICAgICBgO1xuICAgICAgdGhpcy5lbFNjYXR0ZXJCb2R5LmFwcGVuZENoaWxkKGJveCk7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gJ0NPTkZJUk0gT1VUTElFUlMnO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb25maXJtT3V0bGllcnMobW9kKSk7XG4gICAgICB0aGlzLmVsU2NhdHRlckJvZHkuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY2F0dGVyUGhhc2UgPT09ICd0cmVuZGxpbmUnKSB7XG4gICAgICBjb25zdCBndWlkZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3AnKTtcbiAgICAgIGd1aWRlLmNsYXNzTmFtZSA9ICdwaGFzZS1ndWlkZSc7XG4gICAgICBndWlkZS50ZXh0Q29udGVudCA9ICdEcmFnIHRoZSBnbG93aW5nIGN5YW4gaGFuZGxlcyAoQSAmIEIpIHRvIHBpdm90IHRoZSBsaW5lIG9mIGJlc3QgZml0IHVudGlsIHJlc2lkdWFscyBiYWxhbmNlIGV2ZW5seSBhYm92ZSBhbmQgYmVsb3cgdGhlIGNsdXN0ZXIuJztcbiAgICAgIHRoaXMuZWxTY2F0dGVyQm9keS5hcHBlbmRDaGlsZChndWlkZSk7XG5cbiAgICAgIGNvbnN0IGJveCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYm94LmNsYXNzTmFtZSA9ICd0ZWxlbWV0cnktYm94JztcbiAgICAgIGJveC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmaXQtcm93XCI+PHNwYW4+TElWRSBUUkVORExJTkUgRVFVQVRJT048L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgaWQ9XCJsaXZlLWVxdWF0aW9uXCIgY2xhc3M9XCJlcXVhdGlvbi1yZWFkb3V0XCI+eSA9IDAuMDB4ICsgMC4wPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYWxhbmNlLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGlkPVwicmVzLWFib3ZlXCIgY2xhc3M9XCJ0YWctYWJvdmVcIj5cdTI1QjIgQWJvdmU6IDA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gaWQ9XCJyZXMtYmVsb3dcIiBjbGFzcz1cInRhZy1iZWxvd1wiPlx1MjVCQyBCZWxvdzogMDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYWxhbmNlLWJhclwiPlxuICAgICAgICAgIDxkaXYgaWQ9XCJiYXItYWJvdmVcIiBjbGFzcz1cImJhbGFuY2UtYWJvdmVcIiBzdHlsZT1cIndpZHRoOiA1MCVcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGlkPVwiYmFyLWJlbG93XCIgY2xhc3M9XCJiYWxhbmNlLWJlbG93XCIgc3R5bGU9XCJ3aWR0aDogNTAlXCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZml0LXJvd1wiPlxuICAgICAgICAgIDxzcGFuPkZJVCBBQ0NVUkFDWTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBpZD1cImZpdC1zY29yZS1iYWRnZVwiIGNsYXNzPVwiZml0LWJhZGdlXCI+MCUgXHUwMEI3IEFESlVTVCBMSU5FPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmVsU2NhdHRlckJvZHkuYXBwZW5kQ2hpbGQoYm94KTtcblxuICAgICAgY29uc3QgYnRuTG9jayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuTG9jay5pZCA9ICdidG4tbG9jay10cmVuZGxpbmUnO1xuICAgICAgYnRuTG9jay50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG5Mb2NrLmNsYXNzTmFtZSA9ICdidG4tcHJpbWFyeSc7XG4gICAgICBidG5Mb2NrLnRleHRDb250ZW50ID0gJ0xPQ0sgVFJFTkRMSU5FJztcbiAgICAgIGJ0bkxvY2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmxvY2tUcmVuZGxpbmUobW9kKSk7XG4gICAgICB0aGlzLmVsU2NhdHRlckJvZHkuYXBwZW5kQ2hpbGQoYnRuTG9jayk7XG5cbiAgICAgIGNvbnN0IGJ0blJlc2V0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG5SZXNldC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG5SZXNldC5jbGFzc05hbWUgPSAnYnRuLWdob3N0JztcbiAgICAgIGJ0blJlc2V0LnRleHRDb250ZW50ID0gJ1JFU0VUIEhBTkRMRVMnO1xuICAgICAgYnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmQucGxheSgncG9wJyk7XG4gICAgICAgIHRoaXMuaGFuZGxlcyA9IHsgLi4ubW9kLmluaXRpYWxIYW5kbGVzIH07XG4gICAgICAgIHRoaXMucmVjYWxjUmVzaWR1YWxzKG1vZCk7XG4gICAgICAgIHRoaXMudXBkYXRlVHJlbmRsaW5lVGVsZW1ldHJ5KCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxTY2F0dGVyQm9keS5hcHBlbmRDaGlsZChidG5SZXNldCk7XG5cbiAgICAgIHRoaXMudXBkYXRlVHJlbmRsaW5lVGVsZW1ldHJ5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NhdHRlclBoYXNlID09PSAnZm9yZWNhc3QnKSB7XG4gICAgICBjb25zdCBtb2RlVGFnID1cbiAgICAgICAgbW9kLmZvcmVjYXN0Lm1vZGUgPT09ICdpbnRlcnBvbGF0aW9uJ1xuICAgICAgICAgID8gJ0lOVEVSUE9MQVRJT04gRk9SRUNBU1QnXG4gICAgICAgICAgOiBtb2QuZm9yZWNhc3QubW9kZSA9PT0gJ2V4dHJhcG9sYXRpb24nXG4gICAgICAgICAgICA/ICdFWFRSQVBPTEFUSU9OIEZPUkVDQVNUJ1xuICAgICAgICAgICAgOiAnTk9OTElORUFSIENVUlZFIEZPUkVDQVNUJztcblxuICAgICAgY29uc3QgZ3VpZGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBndWlkZS5jbGFzc05hbWUgPSAncGhhc2UtZ3VpZGUnO1xuICAgICAgZ3VpZGUudGV4dENvbnRlbnQgPSBtb2QuZm9yZWNhc3QucHJvbXB0O1xuICAgICAgdGhpcy5lbFNjYXR0ZXJCb2R5LmFwcGVuZENoaWxkKGd1aWRlKTtcblxuICAgICAgY29uc3QgZXFUZXh0ID1cbiAgICAgICAgIW1vZC5jdXJ2ZUZuICYmIHRoaXMucmVzaWR1YWxzXG4gICAgICAgICAgPyBmb3JtYXRFcXVhdGlvbih0aGlzLnJlc2lkdWFscy5zbG9wZSwgdGhpcy5yZXNpZHVhbHMuaW50ZXJjZXB0KVxuICAgICAgICAgIDogYFBlYWsgRWZmaWNpZW5jeSBCYW5kIGF0IHggPSAke21vZC5mb3JlY2FzdC50YXJnZXRYfSR7bW9kLnhVbml0fWA7XG5cbiAgICAgIGNvbnN0IGJveCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYm94LmNsYXNzTmFtZSA9ICd0ZWxlbWV0cnktYm94JztcbiAgICAgIGJveC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmaXQtcm93XCI+PHNwYW4+JHttb2RlVGFnfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImVxdWF0aW9uLXJlYWRvdXRcIj4ke2VxVGV4dH08L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJwaGFzZS1zdWJcIj4ke21vZC5mb3JlY2FzdC5oaW50fTwvcD5cbiAgICAgIGA7XG4gICAgICB0aGlzLmVsU2NhdHRlckJvZHkuYXBwZW5kQ2hpbGQoYm94KTtcblxuICAgICAgLy8gUXVpY2stc2VsZWN0IGZvcmVjYXN0IGNoaXBzICsgZGlyZWN0IG51bWVyaWMgZW50cnlcbiAgICAgIGNvbnN0IGNob2ljZUdyaWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNob2ljZUdyaWQuY2xhc3NOYW1lID0gJ2Nob2ljZS1ncmlkJztcbiAgICAgIGZvciAoY29uc3QgdmFsIG9mIG1vZC5mb3JlY2FzdC5jaG9pY2VzKSB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4gbW9uby12YWwnO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBgJHt2YWx9ICR7bW9kLnlVbml0fWA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3VibWl0Rm9yZWNhc3QobW9kLCB2YWwsIGJ0bikpO1xuICAgICAgICBjaG9pY2VHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9XG4gICAgICB0aGlzLmVsU2NhdHRlckJvZHkuYXBwZW5kQ2hpbGQoY2hvaWNlR3JpZCk7XG5cbiAgICAgIGNvbnN0IGlucHV0Um93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpbnB1dFJvdy5jbGFzc05hbWUgPSAnZm9yZWNhc3QtaW5wdXQtcm93JztcbiAgICAgIGNvbnN0IGlucCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2lucHV0Jyk7XG4gICAgICBpbnAudHlwZSA9ICdudW1iZXInO1xuICAgICAgaW5wLnN0ZXAgPSAnYW55JztcbiAgICAgIGlucC5jbGFzc05hbWUgPSAnbnVtLWlucHV0JztcbiAgICAgIGlucC5wbGFjZWhvbGRlciA9IGBPciBlbnRlciAke21vZC55VW5pdH0uLi5gO1xuICAgICAgaW5wLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIGBGb3JlY2FzdCB2YWx1ZSBpbiAke21vZC55VW5pdH1gKTtcblxuICAgICAgY29uc3QgdW5pdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHVuaXQuY2xhc3NOYW1lID0gJ3VuaXQtdGFnJztcbiAgICAgIHVuaXQudGV4dENvbnRlbnQgPSBtb2QueVVuaXQ7XG5cbiAgICAgIGNvbnN0IHN1Ym1pdEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgc3VibWl0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIHN1Ym1pdEJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgICAgc3VibWl0QnRuLnRleHRDb250ZW50ID0gJ1NVQk1JVCc7XG4gICAgICBzdWJtaXRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHBhcnNlZCA9IHBhcnNlRmxvYXQoaW5wLnZhbHVlKTtcbiAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShwYXJzZWQpKSB7XG4gICAgICAgICAgdGhpcy5zdWJtaXRGb3JlY2FzdChtb2QsIHBhcnNlZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zaG93RmVlZGJhY2sodGhpcy5lbFNjYXR0ZXJGZWVkYmFjaywgJ3dhcm4nLCAnUGljayBhIGZvcmVjYXN0IGNoaXAgb3IgZW50ZXIgYSBudW1iZXIuJyk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBpbnB1dFJvdy5hcHBlbmQoaW5wLCB1bml0LCBzdWJtaXRCdG4pO1xuICAgICAgdGhpcy5lbFNjYXR0ZXJCb2R5LmFwcGVuZENoaWxkKGlucHV0Um93KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUFzc29jaWF0aW9uQ2hvaWNlKG1vZDogU2NhdHRlck1vZHVsZSwgY2hvaWNlOiBBc3NvY2lhdGlvblR5cGUsIGJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQpOiB2b2lkIHtcbiAgICBpZiAoY2hvaWNlID09PSBtb2QuYXNzb2NpYXRpb24pIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdjb3JyZWN0Jyk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3B1bHNlX3N1Y2Nlc3MnKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNjA7XG4gICAgICB0aGlzLnVwZGF0ZVRvcEh1ZCgpO1xuICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyRW5lcmd5V2F2ZSgwLjM4LCAwLjUpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2sodGhpcy5lbFNjYXR0ZXJGZWVkYmFjaywgJ29rJywgJ0Fzc29jaWF0aW9uIGNsYXNzaWZpZWQhIE1vdmluZyB0byBPdXRsaWVyIFNjYW4uJyk7XG4gICAgICB0aGlzLnNjYXR0ZXJQaGFzZSA9ICdvdXRsaWVycyc7XG4gICAgICB0aGlzLnJlbmRlclNjYXR0ZXJTaWRlUGFuZWwobW9kKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3dyb25nJyk7XG4gICAgICB0aGlzLm1vZHVsZU1pc3Rha2VzKys7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2Vycm9yJyk7XG4gICAgICBjb25zdCBoaW50ID1cbiAgICAgICAgbW9kLmFzc29jaWF0aW9uID09PSAnbmVnYXRpdmUnXG4gICAgICAgICAgPyAnTG9vayBjbG9zZWx5OiBhcyBYIGluY3JlYXNlcywgWSBzbG9wZXMgZG93bndhcmQuJ1xuICAgICAgICAgIDogbW9kLmFzc29jaWF0aW9uID09PSAncG9zaXRpdmUnXG4gICAgICAgICAgICA/ICdMb29rIGNsb3NlbHk6IGFzIFggaW5jcmVhc2VzLCBZIGNsaW1icyB1cHdhcmQuJ1xuICAgICAgICAgICAgOiAnTG9vayBjbG9zZWx5OiB0aGUgcG9pbnRzIHJpc2UgdG8gYSBwZWFrIGFuZCB0aGVuIGN1cnZlIGJhY2sgZG93bi4nO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2sodGhpcy5lbFNjYXR0ZXJGZWVkYmFjaywgJ2VycicsIGBOb3QgcXVpdGUuICR7aGludH1gKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbmZpcm1PdXRsaWVycyhtb2Q6IFNjYXR0ZXJNb2R1bGUpOiB2b2lkIHtcbiAgICBjb25zdCB0cnVlSWRzID0gbmV3IFNldChtb2QucG9pbnRzLmZpbHRlcigocCkgPT4gcC5pc091dGxpZXIpLm1hcCgocCkgPT4gcC5pZCkpO1xuICAgIGxldCBhbGxDb3JyZWN0ID0gdHJ1ZTtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIHRydWVJZHMpIHtcbiAgICAgIGlmICghdGhpcy5mbGFnZ2VkT3V0bGllcnMuaGFzKGlkKSkgYWxsQ29ycmVjdCA9IGZhbHNlO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGlkIG9mIHRoaXMuZmxhZ2dlZE91dGxpZXJzKSB7XG4gICAgICBpZiAoIXRydWVJZHMuaGFzKGlkKSkgYWxsQ29ycmVjdCA9IGZhbHNlO1xuICAgIH1cblxuICAgIGlmIChhbGxDb3JyZWN0KSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3B1bHNlX3N1Y2Nlc3MnKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNzA7XG4gICAgICB0aGlzLnVwZGF0ZVRvcEh1ZCgpO1xuICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyRW5lcmd5V2F2ZSgwLjM4LCAwLjUpO1xuICAgICAgaWYgKG1vZC5jdXJ2ZUZuKSB7XG4gICAgICAgIHRoaXMuc2NhdHRlclBoYXNlID0gJ2ZvcmVjYXN0JztcbiAgICAgICAgdGhpcy5zaG93RmVlZGJhY2sodGhpcy5lbFNjYXR0ZXJGZWVkYmFjaywgJ29rJywgJ091dGxpZXIgaXNvbGF0ZWQhIEluc3BlY3QgdGhlIGN1cnZlZCBlZmZpY2llbmN5IGJhbmQgdG8gZm9yZWNhc3QuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjYXR0ZXJQaGFzZSA9ICd0cmVuZGxpbmUnO1xuICAgICAgICB0aGlzLnNob3dGZWVkYmFjayh0aGlzLmVsU2NhdHRlckZlZWRiYWNrLCAnb2snLCAnT3V0bGllcnMgaXNvbGF0ZWQhIE5vdyBkcmFnIGhhbmRsZXMgQSAmIEIgdG8gZml0IHRoZSB0cmVuZGxpbmUuJyk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlclNjYXR0ZXJTaWRlUGFuZWwobW9kKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tb2R1bGVNaXN0YWtlcysrO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdlcnJvcicpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soXG4gICAgICAgIHRoaXMuZWxTY2F0dGVyRmVlZGJhY2ssXG4gICAgICAgICd3YXJuJyxcbiAgICAgICAgYENoZWNrIHlvdXIgZmxhZ3M6IHRoZXJlICR7dHJ1ZUlkcy5zaXplID09PSAxID8gJ2lzIDEgY2xlYXIgb3V0bGllcicgOiBgYXJlICR7dHJ1ZUlkcy5zaXplfSBjbGVhciBvdXRsaWVyc2B9IGZhciBvZmYgdGhlIG1haW4gdHJlbmQuIFRhcCBhIHBvaW50IGFnYWluIHRvIHVuZmxhZyBpdC5gXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHJlbmRsaW5lVGVsZW1ldHJ5KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZXNpZHVhbHMpIHJldHVybjtcbiAgICBjb25zdCBlcUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpdmUtZXF1YXRpb24nKTtcbiAgICBjb25zdCBhYm92ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlcy1hYm92ZScpO1xuICAgIGNvbnN0IGJlbG93RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzLWJlbG93Jyk7XG4gICAgY29uc3QgYmFyQWJvdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWFib3ZlJyk7XG4gICAgY29uc3QgYmFyQmVsb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFyLWJlbG93Jyk7XG4gICAgY29uc3QgYmFkZ2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaXQtc2NvcmUtYmFkZ2UnKTtcblxuICAgIGlmIChlcUVsKSBlcUVsLnRleHRDb250ZW50ID0gZm9ybWF0RXF1YXRpb24odGhpcy5yZXNpZHVhbHMuc2xvcGUsIHRoaXMucmVzaWR1YWxzLmludGVyY2VwdCk7XG4gICAgaWYgKGFib3ZlRWwpIGFib3ZlRWwudGV4dENvbnRlbnQgPSBgXHUyNUIyIEFib3ZlOiAke3RoaXMucmVzaWR1YWxzLmFib3ZlQ291bnR9YDtcbiAgICBpZiAoYmVsb3dFbCkgYmVsb3dFbC50ZXh0Q29udGVudCA9IGBcdTI1QkMgQmVsb3c6ICR7dGhpcy5yZXNpZHVhbHMuYmVsb3dDb3VudH1gO1xuXG4gICAgY29uc3QgdG90YWwgPSBNYXRoLm1heCgxLCB0aGlzLnJlc2lkdWFscy5hYm92ZUNvdW50ICsgdGhpcy5yZXNpZHVhbHMuYmVsb3dDb3VudCk7XG4gICAgY29uc3QgYWJvdmVQY3QgPSBNYXRoLnJvdW5kKCh0aGlzLnJlc2lkdWFscy5hYm92ZUNvdW50IC8gdG90YWwpICogMTAwKTtcbiAgICBpZiAoYmFyQWJvdmUpIGJhckFib3ZlLnN0eWxlLndpZHRoID0gYCR7YWJvdmVQY3R9JWA7XG4gICAgaWYgKGJhckJlbG93KSBiYXJCZWxvdy5zdHlsZS53aWR0aCA9IGAkezEwMCAtIGFib3ZlUGN0fSVgO1xuXG4gICAgaWYgKGJhZGdlRWwpIHtcbiAgICAgIGlmICh0aGlzLnJlc2lkdWFscy5pc0JhbGFuY2VkKSB7XG4gICAgICAgIGJhZGdlRWwuY2xhc3NOYW1lID0gJ2ZpdC1iYWRnZSByZWFkeSc7XG4gICAgICAgIGJhZGdlRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnJlc2lkdWFscy5maXRTY29yZX0lIFx1MDBCNyBCQUxBTkNFRCFgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYmFkZ2VFbC5jbGFzc05hbWUgPSAnZml0LWJhZGdlJztcbiAgICAgICAgYmFkZ2VFbC50ZXh0Q29udGVudCA9IGAke3RoaXMucmVzaWR1YWxzLmZpdFNjb3JlfSUgXHUwMEI3IEtFRVAgQkFMQU5DSU5HYDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvY2tUcmVuZGxpbmUobW9kOiBTY2F0dGVyTW9kdWxlKTogdm9pZCB7XG4gICAgdGhpcy5yZWNhbGNSZXNpZHVhbHMobW9kKTtcbiAgICBpZiAoIXRoaXMucmVzaWR1YWxzKSByZXR1cm47XG4gICAgaWYgKHRoaXMucmVzaWR1YWxzLmlzQmFsYW5jZWQpIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgncHVsc2Vfc3VjY2VzcycpO1xuICAgICAgdGhpcy5zY29yZSArPSAxMDAgKyBNYXRoLnJvdW5kKHRoaXMucmVzaWR1YWxzLmZpdFNjb3JlICogMC41KTtcbiAgICAgIHRoaXMudXBkYXRlVG9wSHVkKCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJFbmVyZ3lXYXZlKDAuMzgsIDAuNSk7XG4gICAgICB0aGlzLnNjYXR0ZXJQaGFzZSA9ICdmb3JlY2FzdCc7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayh0aGlzLmVsU2NhdHRlckZlZWRiYWNrLCAnb2snLCAnVHJlbmRsaW5lIGxvY2tlZCEgTm93IGZvcmVjYXN0IG91dHB1dCBhbG9uZyB0aGUgY3lhbiBiYW5kLicpO1xuICAgICAgdGhpcy5yZW5kZXJTY2F0dGVyU2lkZVBhbmVsKG1vZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9kdWxlTWlzdGFrZXMrKztcbiAgICAgIHRoaXMuc291bmQucGxheSgnZXJyb3InKTtcbiAgICAgIGNvbnN0IGRpciA9XG4gICAgICAgIHRoaXMucmVzaWR1YWxzLmFib3ZlQ291bnQgPiB0aGlzLnJlc2lkdWFscy5iZWxvd0NvdW50ICsgMlxuICAgICAgICAgID8gJ1RvbyBtYW55IHBvaW50cyBzaXQgYWJvdmUgeW91ciBsaW5lIFx1MjAxNCBzaGlmdCBpdCB1cHdhcmQuJ1xuICAgICAgICAgIDogdGhpcy5yZXNpZHVhbHMuYmVsb3dDb3VudCA+IHRoaXMucmVzaWR1YWxzLmFib3ZlQ291bnQgKyAyXG4gICAgICAgICAgICA/ICdUb28gbWFueSBwb2ludHMgc2l0IGJlbG93IHlvdXIgbGluZSBcdTIwMTQgc2hpZnQgaXQgZG93bndhcmQuJ1xuICAgICAgICAgICAgOiAnUGl2b3QgaGFuZGxlcyBBICYgQiB0byBodWcgdGhlIG1haW4gY2x1c3RlciBtb3JlIGNsb3NlbHkuJztcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKHRoaXMuZWxTY2F0dGVyRmVlZGJhY2ssICd3YXJuJywgYFJlc2lkdWFscyBhcmVuJ3QgYmFsYW5jZWQgeWV0ICgke3RoaXMucmVzaWR1YWxzLmZpdFNjb3JlfSUpLiAke2Rpcn1gKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN1Ym1pdEZvcmVjYXN0KG1vZDogU2NhdHRlck1vZHVsZSwgdmFsdWU6IG51bWJlciwgYnRuPzogSFRNTEJ1dHRvbkVsZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCBmaXR0ZWRFeHBlY3RlZCA9XG4gICAgICAhbW9kLmN1cnZlRm4gJiYgdGhpcy5yZXNpZHVhbHNcbiAgICAgICAgPyB0aGlzLnJlc2lkdWFscy5zbG9wZSAqIG1vZC5mb3JlY2FzdC50YXJnZXRYICsgdGhpcy5yZXNpZHVhbHMuaW50ZXJjZXB0XG4gICAgICAgIDogbW9kLmZvcmVjYXN0LmV4cGVjdGVkWTtcbiAgICBjb25zdCBva0J5TW9kZWwgPSBNYXRoLmFicyh2YWx1ZSAtIG1vZC5mb3JlY2FzdC5leHBlY3RlZFkpIDw9IG1vZC5mb3JlY2FzdC50b2xlcmFuY2U7XG4gICAgY29uc3Qgb2tCeVBsYXllckxpbmUgPSBNYXRoLmFicyh2YWx1ZSAtIGZpdHRlZEV4cGVjdGVkKSA8PSBtb2QuZm9yZWNhc3QudG9sZXJhbmNlO1xuXG4gICAgaWYgKG9rQnlNb2RlbCB8fCBva0J5UGxheWVyTGluZSkge1xuICAgICAgaWYgKGJ0bikgYnRuLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QnKTtcbiAgICAgIHRoaXMuZm9yZWNhc3RTdWJtaXR0ZWRZID0gdmFsdWU7XG4gICAgICB0aGlzLmZvcmVjYXN0Q29ycmVjdCA9IHRydWU7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ25vZGVfcG93ZXJ1cCcpO1xuICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyRW5lcmd5V2F2ZSgwLjM4LCAwLjUsICcjMjJmM2ZmJyk7XG4gICAgICBjb25zdCBlYXJuZWQgPSBNYXRoLm1heCgxMjAsIDIyMCAtIHRoaXMubW9kdWxlTWlzdGFrZXMgKiAyMCk7XG4gICAgICB0aGlzLmNvbXBsZXRlQWN0aXZlTW9kdWxlKFxuICAgICAgICBtb2QsXG4gICAgICAgIGVhcm5lZCxcbiAgICAgICAgYEZvcmVjYXN0IGNvbmZpcm1lZCAoJHt2YWx1ZX0ke21vZC55VW5pdH0gYXQgJHttb2QuZm9yZWNhc3QudGFyZ2V0WH0ke21vZC54VW5pdH0pLiAke21vZC50aXRsZX0gaXMgbm93IGZlZWRpbmcgY2xlYW4gcG93ZXIgaW50byB0aGUgbWljcm9ncmlkIWBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChidG4pIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgdGhpcy5tb2R1bGVNaXN0YWtlcysrO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdlcnJvcicpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soXG4gICAgICAgIHRoaXMuZWxTY2F0dGVyRmVlZGJhY2ssXG4gICAgICAgICdlcnInLFxuICAgICAgICBgTm90IHF1aXRlISBDaGVjayB3aGVyZSB0aGUgZ2xvd2luZyBjeWFuIGxpbmUgY3Jvc3NlcyB4ID0gJHttb2QuZm9yZWNhc3QudGFyZ2V0WH0ke21vZC54VW5pdH0gb24gdGhlIHZlcnRpY2FsIGZvcmVjYXN0IGJhbmQuYFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRXTy1XQVkgUkVMQVRJVkUtRlJFUVVFTkNZIFRBQkxFIFNUVURJT1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBpbml0VGFibGVNb2R1bGUobW9kOiBUd29XYXlUYWJsZU1vZHVsZSk6IHZvaWQge1xuICAgIHRoaXMudGFibGVQaGFzZSA9ICd0YWJsZV9maWxsJztcbiAgICB0aGlzLmVsVGFibGVUYWcudGV4dENvbnRlbnQgPSBtb2Quc2VjdG9yVGFnO1xuICAgIHRoaXMuZWxUYWJsZVRpdGxlLnRleHRDb250ZW50ID0gbW9kLnRpdGxlO1xuICAgIHRoaXMuZWxUYWJsZUJyaWVmLnRleHRDb250ZW50ID0gbW9kLmJyaWVmO1xuICAgIHRoaXMuZWxUYWJsZU1vZGVCYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICBtb2QuZnJlcXVlbmN5TW9kZSA9PT0gJ3JvdycgPyAnUk9XIFJFTEFUSVZFIEZSRVFVRU5DSUVTJyA6ICdDT0xVTU4gUkVMQVRJVkUgRlJFUVVFTkNJRVMnO1xuICAgIHRoaXMuZWxGcmVxVGFibGVIZWFkaW5nLnRleHRDb250ZW50ID1cbiAgICAgIG1vZC5mcmVxdWVuY3lNb2RlID09PSAncm93J1xuICAgICAgICA/ICcyLiBST1cgUkVMQVRJVkUgRlJFUVVFTkNZIChFQUNIIFJPVyA9IDEwMCUpJ1xuICAgICAgICA6ICcyLiBDT0xVTU4gUkVMQVRJVkUgRlJFUVVFTkNZIChFQUNIIENPTFVNTiA9IDEwMCUpJztcblxuICAgIHRoaXMuZWxUYWJsZUluc2lnaHRCb3guY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFRhYmxlSW5zaWdodEJveC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmhpZGVGZWVkYmFjayh0aGlzLmVsVGFibGVGZWVkYmFjayk7XG4gICAgdGhpcy5lbEJ0bkNoZWNrVGFibGUuZGlzYWJsZWQgPSBmYWxzZTtcblxuICAgIGNvbnN0IHIwVG90ID0gbW9kLmNvdW50c1swXVswXSArIG1vZC5jb3VudHNbMF1bMV07XG4gICAgY29uc3QgcjFUb3QgPSBtb2QuY291bnRzWzFdWzBdICsgbW9kLmNvdW50c1sxXVsxXTtcbiAgICBjb25zdCBjMFRvdCA9IG1vZC5jb3VudHNbMF1bMF0gKyBtb2QuY291bnRzWzFdWzBdO1xuICAgIGNvbnN0IGMxVG90ID0gbW9kLmNvdW50c1swXVsxXSArIG1vZC5jb3VudHNbMV1bMV07XG4gICAgY29uc3QgZ3JhbmQgPSByMFRvdCArIHIxVG90O1xuXG4gICAgdGhpcy5lbFJhd1RhYmxlV3JhcC5pbm5lckhUTUwgPSBgXG4gICAgICA8dGFibGUgY2xhc3M9XCJkYXRhLXRhYmxlXCI+XG4gICAgICAgIDx0aGVhZD5cbiAgICAgICAgICA8dHI+XG4gICAgICAgICAgICA8dGg+JHttb2Qucm93SGVhZGVyVGl0bGV9PC90aD5cbiAgICAgICAgICAgIDx0aD4ke21vZC5jb2xIZWFkZXJzWzBdfTwvdGg+XG4gICAgICAgICAgICA8dGg+JHttb2QuY29sSGVhZGVyc1sxXX08L3RoPlxuICAgICAgICAgICAgPHRoPlRvdGFsPC90aD5cbiAgICAgICAgICA8L3RyPlxuICAgICAgICA8L3RoZWFkPlxuICAgICAgICA8dGJvZHk+XG4gICAgICAgICAgPHRyPlxuICAgICAgICAgICAgPHRkIGNsYXNzPVwicm93LWhlYWRcIj4ke21vZC5yb3dMYWJlbHNbMF19PC90ZD5cbiAgICAgICAgICAgIDx0ZCBjbGFzcz1cIm1vbm8tdmFsXCI+JHttb2QuY291bnRzWzBdWzBdfTwvdGQ+XG4gICAgICAgICAgICA8dGQgY2xhc3M9XCJtb25vLXZhbFwiPiR7bW9kLmNvdW50c1swXVsxXX08L3RkPlxuICAgICAgICAgICAgPHRkIGNsYXNzPVwidG90YWwtY2VsbFwiPiR7cjBUb3R9PC90ZD5cbiAgICAgICAgICA8L3RyPlxuICAgICAgICAgIDx0cj5cbiAgICAgICAgICAgIDx0ZCBjbGFzcz1cInJvdy1oZWFkXCI+JHttb2Qucm93TGFiZWxzWzFdfTwvdGQ+XG4gICAgICAgICAgICA8dGQgY2xhc3M9XCJtb25vLXZhbFwiPiR7bW9kLmNvdW50c1sxXVswXX08L3RkPlxuICAgICAgICAgICAgPHRkIGNsYXNzPVwibW9uby12YWxcIj4ke21vZC5jb3VudHNbMV1bMV19PC90ZD5cbiAgICAgICAgICAgIDx0ZCBjbGFzcz1cInRvdGFsLWNlbGxcIj4ke3IxVG90fTwvdGQ+XG4gICAgICAgICAgPC90cj5cbiAgICAgICAgICA8dHI+XG4gICAgICAgICAgICA8dGQgY2xhc3M9XCJyb3ctaGVhZFwiPlRvdGFsPC90ZD5cbiAgICAgICAgICAgIDx0ZCBjbGFzcz1cInRvdGFsLWNlbGxcIj4ke2MwVG90fTwvdGQ+XG4gICAgICAgICAgICA8dGQgY2xhc3M9XCJ0b3RhbC1jZWxsXCI+JHtjMVRvdH08L3RkPlxuICAgICAgICAgICAgPHRkIGNsYXNzPVwidG90YWwtY2VsbFwiPiR7Z3JhbmR9PC90ZD5cbiAgICAgICAgICA8L3RyPlxuICAgICAgICA8L3Rib2R5PlxuICAgICAgPC90YWJsZT5cbiAgICBgO1xuXG4gICAgY29uc3QgaXNSb3cgPSBtb2QuZnJlcXVlbmN5TW9kZSA9PT0gJ3Jvdyc7XG4gICAgY29uc3QgaW5wdXRDZWxsID0gKHI6IG51bWJlciwgYzogbnVtYmVyKSA9PiBgXG4gICAgICA8dGQ+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiZnJlcS1jZWxsLXdyYXBcIj5cbiAgICAgICAgICA8aW5wdXQgY2xhc3M9XCJmcmVxLWlucHV0XCIgdHlwZT1cIm51bWJlclwiIG1pbj1cIjBcIiBtYXg9XCIxMDBcIiBkYXRhLXJvdz1cIiR7cn1cIiBkYXRhLWNvbD1cIiR7Y31cIiBwbGFjZWhvbGRlcj1cIj9cIiBhcmlhLWxhYmVsPVwiJHttb2Qucm93TGFiZWxzW3JdfSAke21vZC5jb2xIZWFkZXJzW2NdfSBwZXJjZW50YWdlXCIgLz5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vbm8tdmFsXCI+JTwvc3Bhbj5cbiAgICAgICAgPC9zcGFuPlxuICAgICAgPC90ZD5cbiAgICBgO1xuXG4gICAgdGhpcy5lbEZyZXFUYWJsZVdyYXAuaW5uZXJIVE1MID0gYFxuICAgICAgPHRhYmxlIGNsYXNzPVwiZGF0YS10YWJsZVwiPlxuICAgICAgICA8dGhlYWQ+XG4gICAgICAgICAgPHRyPlxuICAgICAgICAgICAgPHRoPiR7bW9kLnJvd0hlYWRlclRpdGxlfTwvdGg+XG4gICAgICAgICAgICA8dGg+JHttb2QuY29sSGVhZGVyc1swXX08L3RoPlxuICAgICAgICAgICAgPHRoPiR7bW9kLmNvbEhlYWRlcnNbMV19PC90aD5cbiAgICAgICAgICAgICR7aXNSb3cgPyAnPHRoPlJvdyBUb3RhbDwvdGg+JyA6ICcnfVxuICAgICAgICAgIDwvdHI+XG4gICAgICAgIDwvdGhlYWQ+XG4gICAgICAgIDx0Ym9keT5cbiAgICAgICAgICA8dHI+XG4gICAgICAgICAgICA8dGQgY2xhc3M9XCJyb3ctaGVhZFwiPiR7bW9kLnJvd0xhYmVsc1swXX08L3RkPlxuICAgICAgICAgICAgJHtpbnB1dENlbGwoMCwgMCl9XG4gICAgICAgICAgICAke2lucHV0Q2VsbCgwLCAxKX1cbiAgICAgICAgICAgICR7aXNSb3cgPyAnPHRkIGNsYXNzPVwidG90YWwtY2VsbFwiPjEwMCU8L3RkPicgOiAnJ31cbiAgICAgICAgICA8L3RyPlxuICAgICAgICAgIDx0cj5cbiAgICAgICAgICAgIDx0ZCBjbGFzcz1cInJvdy1oZWFkXCI+JHttb2Qucm93TGFiZWxzWzFdfTwvdGQ+XG4gICAgICAgICAgICAke2lucHV0Q2VsbCgxLCAwKX1cbiAgICAgICAgICAgICR7aW5wdXRDZWxsKDEsIDEpfVxuICAgICAgICAgICAgJHtpc1JvdyA/ICc8dGQgY2xhc3M9XCJ0b3RhbC1jZWxsXCI+MTAwJTwvdGQ+JyA6ICcnfVxuICAgICAgICAgIDwvdHI+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgICFpc1Jvd1xuICAgICAgICAgICAgICA/IGA8dHI+XG4gICAgICAgICAgICAgICAgICAgPHRkIGNsYXNzPVwicm93LWhlYWRcIj5Db2wgVG90YWw8L3RkPlxuICAgICAgICAgICAgICAgICAgIDx0ZCBjbGFzcz1cInRvdGFsLWNlbGxcIj4xMDAlPC90ZD5cbiAgICAgICAgICAgICAgICAgICA8dGQgY2xhc3M9XCJ0b3RhbC1jZWxsXCI+MTAwJTwvdGQ+XG4gICAgICAgICAgICAgICAgIDwvdHI+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICA8L3Rib2R5PlxuICAgICAgPC90YWJsZT5cbiAgICBgO1xuXG4gICAgY29uc3QgaW5wdXRzID0gdGhpcy5lbEZyZXFUYWJsZVdyYXAucXVlcnlTZWxlY3RvckFsbDxIVE1MSW5wdXRFbGVtZW50PignLmZyZXEtaW5wdXQnKTtcbiAgICBpbnB1dHMuZm9yRWFjaCgoaW5wKSA9PiB7XG4gICAgICBpbnAuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgIGlucC5jbGFzc0xpc3QucmVtb3ZlKCdlcnInLCAnb2snKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd0aWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RhYmxlSGludCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTW9kdWxlIHx8IHRoaXMuYWN0aXZlTW9kdWxlLmtpbmQgIT09ICd0YWJsZScpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3BvcCcpO1xuICAgIGNvbnN0IGZpcnN0ID0gdGhpcy5hY3RpdmVNb2R1bGUudGFyZ2V0c1swXTtcbiAgICBjb25zdCBtb2RlRGVzYyA9XG4gICAgICB0aGlzLmFjdGl2ZU1vZHVsZS5mcmVxdWVuY3lNb2RlID09PSAncm93J1xuICAgICAgICA/ICdEaXZpZGUgZWFjaCBjZWxsIGNvdW50IGJ5IGl0cyBST1cgdG90YWwsIHRoZW4gbXVsdGlwbHkgYnkgMTAwLidcbiAgICAgICAgOiAnRGl2aWRlIGVhY2ggY2VsbCBjb3VudCBieSBpdHMgQ09MVU1OIHRvdGFsLCB0aGVuIG11bHRpcGx5IGJ5IDEwMC4nO1xuICAgIHRoaXMuc2hvd0ZlZWRiYWNrKHRoaXMuZWxUYWJsZUZlZWRiYWNrLCAnd2FybicsIGBGb3JtdWxhOiAke21vZGVEZXNjfSBFeGFtcGxlOiAke2ZpcnN0LmZvcm11bGFIaW50fWApO1xuICB9XG5cbiAgcHJpdmF0ZSB2ZXJpZnlUd29XYXlUYWJsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTW9kdWxlIHx8IHRoaXMuYWN0aXZlTW9kdWxlLmtpbmQgIT09ICd0YWJsZScpIHJldHVybjtcbiAgICBjb25zdCBtb2QgPSB0aGlzLmFjdGl2ZU1vZHVsZTtcbiAgICBsZXQgYWxsQ29ycmVjdCA9IHRydWU7XG4gICAgbGV0IGZpcnN0SGludCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCB0YXJnZXQgb2YgbW9kLnRhcmdldHMpIHtcbiAgICAgIGNvbnN0IGlucCA9IHRoaXMuZWxGcmVxVGFibGVXcmFwLnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oXG4gICAgICAgIGBpbnB1dFtkYXRhLXJvdz1cIiR7dGFyZ2V0LnJvd31cIl1bZGF0YS1jb2w9XCIke3RhcmdldC5jb2x9XCJdYFxuICAgICAgKTtcbiAgICAgIGlmICghaW5wKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHZhbCA9IHBhcnNlRmxvYXQoaW5wLnZhbHVlKTtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodmFsKSAmJiBNYXRoLmFicyh2YWwgLSB0YXJnZXQuZXhwZWN0ZWRQY3QpIDw9IDEpIHtcbiAgICAgICAgaW5wLmNsYXNzTGlzdC5yZW1vdmUoJ2VycicpO1xuICAgICAgICBpbnAuY2xhc3NMaXN0LmFkZCgnb2snKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGlucC5jbGFzc0xpc3QucmVtb3ZlKCdvaycpO1xuICAgICAgICBpbnAuY2xhc3NMaXN0LmFkZCgnZXJyJyk7XG4gICAgICAgIGFsbENvcnJlY3QgPSBmYWxzZTtcbiAgICAgICAgaWYgKCFmaXJzdEhpbnQpIGZpcnN0SGludCA9IHRhcmdldC5mb3JtdWxhSGludDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYWxsQ29ycmVjdCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwdWxzZV9zdWNjZXNzJyk7XG4gICAgICB0aGlzLnNjb3JlICs9IDE0MDtcbiAgICAgIHRoaXMudXBkYXRlVG9wSHVkKCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJFbmVyZ3lXYXZlKDAuNSwgMC41KTtcbiAgICAgIHRoaXMuZWxCdG5DaGVja1RhYmxlLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMudGFibGVQaGFzZSA9ICd0YWJsZV9pbnNpZ2h0JztcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKHRoaXMuZWxUYWJsZUZlZWRiYWNrLCAnb2snLCAnQWxsIHJlbGF0aXZlIGZyZXF1ZW5jaWVzIGxvY2tlZCEgQW5zd2VyIHRoZSBHcmlkIExvYWQgSW5zaWdodCBiZWxvdy4nKTtcbiAgICAgIHRoaXMucmVuZGVyVGFibGVJbnNpZ2h0KG1vZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9kdWxlTWlzdGFrZXMrKztcbiAgICAgIHRoaXMuc291bmQucGxheSgnZXJyb3InKTtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKHRoaXMuZWxUYWJsZUZlZWRiYWNrLCAnZXJyJywgYENoZWNrIGhpZ2hsaWdodGVkIGNlbGxzLiBIaW50OiAke2ZpcnN0SGludH1gKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRhYmxlSW5zaWdodChtb2Q6IFR3b1dheVRhYmxlTW9kdWxlKTogdm9pZCB7XG4gICAgdGhpcy5lbFRhYmxlSW5zaWdodEJveC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsVGFibGVJbnNpZ2h0Qm94LmlubmVySFRNTCA9IGBcbiAgICAgIDxwIGNsYXNzPVwiaW5zaWdodC1wcm9tcHRcIj4zLiBHUklEIExPQUQgRk9SRUNBU1QgSU5TSUdIVDogJHttb2QuaW5zaWdodFF1ZXN0aW9uLnByb21wdH08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiaW5zaWdodC1vcHRpb25zXCIgaWQ9XCJpbnNpZ2h0LW9wdHNcIj48L2Rpdj5cbiAgICBgO1xuICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zaWdodC1vcHRzJykhO1xuICAgIGZvciAoY29uc3Qgb3B0IG9mIG1vZC5pbnNpZ2h0UXVlc3Rpb24ub3B0aW9ucykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdpbnNpZ2h0LW9wdCc7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQubGFiZWw7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChvcHQuaWQgPT09IG1vZC5pbnNpZ2h0UXVlc3Rpb24uY29ycmVjdElkKSB7XG4gICAgICAgICAgYnRuLnN0eWxlLmJvcmRlckNvbG9yID0gJ3ZhcigtLW1pbnQpJztcbiAgICAgICAgICBidG4uc3R5bGUuYmFja2dyb3VuZCA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yMiknO1xuICAgICAgICAgIHRoaXMuc291bmQucGxheSgnbm9kZV9wb3dlcnVwJyk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyRW5lcmd5V2F2ZSgwLjUsIDAuNSwgJyMyMmYzZmYnKTtcbiAgICAgICAgICBjb25zdCBlYXJuZWQgPSBNYXRoLm1heCgxMjAsIDIwMCAtIHRoaXMubW9kdWxlTWlzdGFrZXMgKiAyMCk7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUFjdGl2ZU1vZHVsZShtb2QsIGVhcm5lZCwgbW9kLmluc2lnaHRRdWVzdGlvbi5leHBsYW5hdGlvbik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYnRuLnN0eWxlLmJvcmRlckNvbG9yID0gJ3ZhcigtLWNvcmFsKSc7XG4gICAgICAgICAgdGhpcy5tb2R1bGVNaXN0YWtlcysrO1xuICAgICAgICAgIHRoaXMuc291bmQucGxheSgnZXJyb3InKTtcbiAgICAgICAgICB0aGlzLnNob3dGZWVkYmFjayh0aGlzLmVsVGFibGVGZWVkYmFjaywgJ2VycicsICdDb21wYXJlIHRoZSBwZXJjZW50YWdlIHJvd3MvY29sdW1ucyBjYXJlZnVsbHkgYW5kIHRyeSBhZ2Fpbi4nKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBNT0RVTEUgQ09NUExFVElPTlxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZUFjdGl2ZU1vZHVsZShtb2Q6IERhdGFzZXRNb2R1bGUsIGVhcm5lZFBvaW50czogbnVtYmVyLCBzdW1tYXJ5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmNvbXBsZXRlZElkcy5hZGQobW9kLmlkKTtcbiAgICB0aGlzLnNjb3JlICs9IGVhcm5lZFBvaW50cztcbiAgICB0aGlzLnNhdmUubW9kdWxlQmVzdFNjb3Jlc1ttb2QuaWRdID0gTWF0aC5tYXgodGhpcy5zYXZlLm1vZHVsZUJlc3RTY29yZXNbbW9kLmlkXSA/PyAwLCBlYXJuZWRQb2ludHMpO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB0aGlzLnVwZGF0ZVRvcEh1ZCgpO1xuXG4gICAgdGhpcy5sYXN0Q29tcGxldGVkUG9pbnRzID0gZWFybmVkUG9pbnRzO1xuICAgIHRoaXMubGFzdENvbXBsZXRlZFN1bW1hcnkgPSBzdW1tYXJ5O1xuICAgIHRoaXMudmlldyA9ICdjb21wbGV0ZSc7XG5cbiAgICB0aGlzLmVsQ29tcGxldGVUaXRsZS50ZXh0Q29udGVudCA9IGAke21vZC50aXRsZX0gT25saW5lIWA7XG4gICAgdGhpcy5lbENvbXBsZXRlU3VtbWFyeS50ZXh0Q29udGVudCA9IHRoaXMubGFzdENvbXBsZXRlZFN1bW1hcnk7XG4gICAgdGhpcy5lbENvbXBsZXRlUG9pbnRzLnRleHRDb250ZW50ID0gYCske3RoaXMubGFzdENvbXBsZXRlZFBvaW50c31gO1xuICAgIHRoaXMuZWxDb21wbGV0ZUdyaWQudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNvbXBsZXRlZElkcy5zaXplfS8ke01PRFVMRVMubGVuZ3RofWA7XG5cbiAgICBjb25zdCBhbGxEb25lID0gdGhpcy5jb21wbGV0ZWRJZHMuc2l6ZSA+PSBNT0RVTEVTLmxlbmd0aDtcbiAgICB0aGlzLmVsQnRuQ29tcGxldGVOZXh0LnRleHRDb250ZW50ID0gYWxsRG9uZSA/ICdSRVBMQVkgU0VDVE9SIDAxJyA6ICdORVhUIFNFQ1RPUic7XG4gICAgdGhpcy5lbENvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIENBTlZBUyBQT0lOVEVSIElOVEVSQUNUSU9OXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIG9uQ2FudmFzUG9pbnRlckRvd24oZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKHRoaXMudmlldyA9PT0gJ2h1YicpIHtcbiAgICAgIGNvbnN0IGhpdElkID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0SHViTm9kZShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoaGl0SWQpIHtcbiAgICAgICAgdGhpcy5vcGVuTW9kdWxlKGhpdElkKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy52aWV3ICE9PSAnc2NhdHRlcicgfHwgIXRoaXMuYWN0aXZlTW9kdWxlIHx8IHRoaXMuYWN0aXZlTW9kdWxlLmtpbmQgIT09ICdzY2F0dGVyJykgcmV0dXJuO1xuICAgIGNvbnN0IG1vZCA9IHRoaXMuYWN0aXZlTW9kdWxlO1xuXG4gICAgaWYgKHRoaXMuc2NhdHRlclBoYXNlID09PSAnb3V0bGllcnMnKSB7XG4gICAgICBjb25zdCBwdCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdFNjYXR0ZXJQb2ludChtb2QsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChwdCkge1xuICAgICAgICBpZiAodGhpcy5mbGFnZ2VkT3V0bGllcnMuaGFzKHB0LmlkKSkge1xuICAgICAgICAgIHRoaXMuZmxhZ2dlZE91dGxpZXJzLmRlbGV0ZShwdC5pZCk7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwb3AnLCB7IHJhdGU6IDAuODUgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5mbGFnZ2VkT3V0bGllcnMuYWRkKHB0LmlkKTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ2ZsYWcnKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB0b3RhbE91dGxpZXJzID0gbW9kLnBvaW50cy5maWx0ZXIoKHApID0+IHAuaXNPdXRsaWVyKS5sZW5ndGg7XG4gICAgICAgIGNvbnN0IGNvdW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0bGllci1jb3VudC12YWwnKTtcbiAgICAgICAgaWYgKGNvdW50RWwpIGNvdW50RWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLmZsYWdnZWRPdXRsaWVycy5zaXplfSAvICR7dG90YWxPdXRsaWVyc31gO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjYXR0ZXJQaGFzZSA9PT0gJ3RyZW5kbGluZScgJiYgIW1vZC5jdXJ2ZUZuKSB7XG4gICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuYnVpbGRTY2F0dGVyUmVuZGVyU3RhdGUobW9kKTtcbiAgICAgIGNvbnN0IGhpdEggPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RIYW5kbGUoc3RhdGUsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmIChoaXRIKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlSGFuZGxlID0gaGl0SDtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwb3AnLCB7IHJhdGU6IDEuMTUgfSk7XG4gICAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlPy4oZS5wb2ludGVySWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25DYW52YXNQb2ludGVyTW92ZShlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy52aWV3ID09PSAnaHViJykge1xuICAgICAgdGhpcy5ob3ZlcmVkSHViSWQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RIdWJOb2RlKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IHRoaXMuaG92ZXJlZEh1YklkID8gJ3BvaW50ZXInIDogJ2RlZmF1bHQnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnZpZXcgIT09ICdzY2F0dGVyJyB8fCAhdGhpcy5hY3RpdmVNb2R1bGUgfHwgdGhpcy5hY3RpdmVNb2R1bGUua2luZCAhPT0gJ3NjYXR0ZXInKSB7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IG1vZCA9IHRoaXMuYWN0aXZlTW9kdWxlO1xuXG4gICAgaWYgKHRoaXMuYWN0aXZlSGFuZGxlICE9PSBudWxsICYmIHRoaXMuc2NhdHRlclBoYXNlID09PSAndHJlbmRsaW5lJykge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgZGF0YVB0ID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub0RhdGEobW9kLCBlLmNsaWVudFggLSByZWN0LmxlZnQsIGUuY2xpZW50WSAtIHJlY3QudG9wKTtcbiAgICAgIC8vIEtlZXAgaGFuZGxlcyBzZXBhcmF0ZWQgaG9yaXpvbnRhbGx5IGJ5IGF0IGxlYXN0IDE1JSBvZiB4LXJhbmdlIHNvIHNsb3BlIHN0YXlzIGNyaXNwXG4gICAgICBjb25zdCBtaW5TZXAgPSAobW9kLnhNYXggLSBtb2QueE1pbikgKiAwLjE1O1xuICAgICAgaWYgKHRoaXMuYWN0aXZlSGFuZGxlID09PSAxKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlcy54MSA9IE1hdGgubWluKGRhdGFQdC54LCB0aGlzLmhhbmRsZXMueDIgLSBtaW5TZXApO1xuICAgICAgICB0aGlzLmhhbmRsZXMueTEgPSBkYXRhUHQueTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaGFuZGxlcy54MiA9IE1hdGgubWF4KGRhdGFQdC54LCB0aGlzLmhhbmRsZXMueDEgKyBtaW5TZXApO1xuICAgICAgICB0aGlzLmhhbmRsZXMueTIgPSBkYXRhUHQueTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVjYWxjUmVzaWR1YWxzKG1vZCk7XG4gICAgICB0aGlzLnVwZGF0ZVRyZW5kbGluZVRlbGVtZXRyeSgpO1xuXG4gICAgICB0aGlzLnRpY2tBY2N1bXVsYXRvciArPSAxO1xuICAgICAgaWYgKHRoaXMudGlja0FjY3VtdWxhdG9yICUgNSA9PT0gMCkge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9ICdncmFiYmluZyc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSG92ZXIgc3RhdGVzXG4gICAgY29uc3Qgc3RhdGUgPSB0aGlzLmJ1aWxkU2NhdHRlclJlbmRlclN0YXRlKG1vZCk7XG4gICAgaWYgKHRoaXMuc2NhdHRlclBoYXNlID09PSAndHJlbmRsaW5lJyAmJiAhbW9kLmN1cnZlRm4pIHtcbiAgICAgIHRoaXMuaG92ZXJlZEhhbmRsZSA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdEhhbmRsZShzdGF0ZSwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKHRoaXMuaG92ZXJlZEhhbmRsZSkge1xuICAgICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZ3JhYic7XG4gICAgICAgIHRoaXMuaG92ZXJlZFBvaW50SWQgPSBudWxsO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaG92ZXJlZEhhbmRsZSA9IG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgcHQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RTY2F0dGVyUG9pbnQobW9kLCBlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgdGhpcy5ob3ZlcmVkUG9pbnRJZCA9IHB0ID8gcHQuaWQgOiBudWxsO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IHB0ICYmIHRoaXMuc2NhdHRlclBoYXNlID09PSAnb3V0bGllcnMnID8gJ3BvaW50ZXInIDogJ2RlZmF1bHQnO1xuICB9XG5cbiAgcHJpdmF0ZSBvbkNhbnZhc1BvaW50ZXJVcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVIYW5kbGUgIT09IG51bGwpIHtcbiAgICAgIHRoaXMuYWN0aXZlSGFuZGxlID0gbnVsbDtcbiAgICAgIHRoaXMuc291bmQucGxheSgncG9wJywgeyByYXRlOiAwLjk1LCB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBGRUVEQkFDSyBIRUxQRVJTICYgTUFJTiBMT09QXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIHNob3dGZWVkYmFjayhlbDogSFRNTEVsZW1lbnQsIGtpbmQ6ICdvaycgfCAnd2FybicgfCAnZXJyJywgbXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBlbC5jbGFzc05hbWUgPSBgZmVlZGJhY2stYmFyICR7a2luZH1gO1xuICAgIGVsLnRleHRDb250ZW50ID0gbXNnO1xuICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlRmVlZGJhY2soZWw6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2NhdHRlclJlbmRlclN0YXRlKG1vZDogU2NhdHRlck1vZHVsZSk6IFNjYXR0ZXJSZW5kZXJTdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG1vZHVsZTogbW9kLFxuICAgICAgcGhhc2U6IHRoaXMuc2NhdHRlclBoYXNlLFxuICAgICAgZmxhZ2dlZElkczogdGhpcy5mbGFnZ2VkT3V0bGllcnMsXG4gICAgICBoYW5kbGVzOiB0aGlzLmhhbmRsZXMsXG4gICAgICBhY3RpdmVIYW5kbGU6IHRoaXMuYWN0aXZlSGFuZGxlLFxuICAgICAgaG92ZXJlZEhhbmRsZTogdGhpcy5ob3ZlcmVkSGFuZGxlLFxuICAgICAgaG92ZXJlZFBvaW50SWQ6IHRoaXMuaG92ZXJlZFBvaW50SWQsXG4gICAgICByZXNpZHVhbHM6IHRoaXMucmVzaWR1YWxzLFxuICAgICAgZm9yZWNhc3RTdWJtaXR0ZWRZOiB0aGlzLmZvcmVjYXN0U3VibWl0dGVkWSxcbiAgICAgIGZvcmVjYXN0Q29ycmVjdDogdGhpcy5mb3JlY2FzdENvcnJlY3QsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjID0gdGhpcy5nZXRSZWNvbW1lbmRlZE1vZHVsZSgpO1xuICAgIGNvbnN0IGh1YlN0YXRlOiBIdWJSZW5kZXJTdGF0ZSA9IHtcbiAgICAgIGNvbXBsZXRlZElkczogdGhpcy5jb21wbGV0ZWRJZHMsXG4gICAgICBob3ZlcmVkTW9kdWxlSWQ6IHRoaXMuaG92ZXJlZEh1YklkLFxuICAgICAgcmVjb21tZW5kZWRNb2R1bGVJZDogdGhpcy5jb21wbGV0ZWRJZHMuc2l6ZSA8IE1PRFVMRVMubGVuZ3RoID8gcmVjLmlkIDogbnVsbCxcbiAgICAgIHNob3dOb2RlczogdGhpcy52aWV3ID09PSAnaHViJyB8fCB0aGlzLnZpZXcgPT09ICd0aXRsZScsXG4gICAgfTtcblxuICAgIGNvbnN0IHNjYXR0ZXJTdGF0ZSA9XG4gICAgICB0aGlzLmFjdGl2ZU1vZHVsZSAmJiB0aGlzLmFjdGl2ZU1vZHVsZS5raW5kID09PSAnc2NhdHRlcidcbiAgICAgICAgPyB0aGlzLmJ1aWxkU2NhdHRlclJlbmRlclN0YXRlKHRoaXMuYWN0aXZlTW9kdWxlKVxuICAgICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBtb2RlOiAndGl0bGUnIHwgJ2h1YicgfCAnc2NhdHRlcicgfCAndGFibGUnID1cbiAgICAgIHRoaXMudmlldyA9PT0gJ3RpdGxlJ1xuICAgICAgICA/ICd0aXRsZSdcbiAgICAgICAgOiB0aGlzLnZpZXcgPT09ICdodWInXG4gICAgICAgICAgPyAnaHViJ1xuICAgICAgICAgIDogdGhpcy5hY3RpdmVNb2R1bGU/LmtpbmQgPT09ICdzY2F0dGVyJ1xuICAgICAgICAgICAgPyAnc2NhdHRlcidcbiAgICAgICAgICAgIDogJ3RhYmxlJztcblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKG1vZGUsIGh1YlN0YXRlLCBzY2F0dGVyU3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRzOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VHMgPSB0cztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB0aGlzLnNvdW5kLmRpc3Bvc2UoKTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IFNvbGFyVHJlbmRsaW5lR2FtZSgpO1xudm9pZCBnYW1lLmluaXQoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMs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
