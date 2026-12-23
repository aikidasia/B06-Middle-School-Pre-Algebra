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
  var StageAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "neon_grid_choreography_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_synthwave.mp3",
        click: "assets/audio/sfx_click.wav",
        add: "assets/audio/sfx_add.wav",
        remove: "assets/audio/sfx_remove.wav",
        slide: "assets/audio/sfx_slide.wav",
        flip: "assets/audio/sfx_flip.wav",
        rotate: "assets/audio/sfx_rotate.wav",
        rewind: "assets/audio/sfx_rewind.wav",
        miss: "assets/audio/sfx_miss.wav",
        win: "assets/audio/sfx_win.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(sfx, opts) {
      this.manager.playSfx(sfx, {
        volume: opts?.volume ?? 0.85,
        rate: opts?.rate ?? 1,
        jitter: sfx === "click" ? 0.03 : 0
      });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var stageAudio = new StageAudio();

  // src/math.ts
  var GRID_MIN = -8;
  var GRID_MAX = 8;
  function applyPointTransform(p, cmd) {
    switch (cmd.type) {
      case "translate":
        return { x: p.x + cmd.dx, y: p.y + cmd.dy };
      case "reflect":
        if (cmd.axis === "x") {
          return { x: p.x, y: -p.y };
        }
        return { x: -p.x, y: p.y };
      case "rotate":
        if (cmd.angle === 90) {
          return { x: -p.y, y: p.x };
        }
        if (cmd.angle === -90) {
          return { x: p.y, y: -p.x };
        }
        return { x: -p.x, y: -p.y };
    }
  }
  function applyPolygonTransform(vertices, cmd) {
    return vertices.map((p) => applyPointTransform(p, cmd));
  }
  function applySequence(vertices, commands) {
    let current = vertices.map((p) => ({ x: p.x, y: p.y }));
    for (const cmd of commands) {
      current = applyPolygonTransform(current, cmd);
    }
    return current;
  }
  function easeInOutCubic(t) {
    const c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  }
  function interpolateTransform(startVertices, cmd, rawT) {
    const t = easeInOutCubic(rawT);
    switch (cmd.type) {
      case "translate":
        return startVertices.map((p) => ({
          x: p.x + cmd.dx * t,
          y: p.y + cmd.dy * t
        }));
      case "reflect": {
        const scale = Math.cos(Math.PI * t);
        if (cmd.axis === "x") {
          return startVertices.map((p) => ({
            x: p.x,
            y: p.y * scale
          }));
        }
        return startVertices.map((p) => ({
          x: p.x * scale,
          y: p.y
        }));
      }
      case "rotate": {
        const rad = cmd.angle * Math.PI / 180 * t;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return startVertices.map((p) => ({
          x: p.x * cos - p.y * sin,
          y: p.x * sin + p.y * cos
        }));
      }
    }
  }
  function polygonsMatch(a, b) {
    if (a.length !== b.length) return false;
    const key = (p) => `${Math.round(p.x)},${Math.round(p.y)}`;
    const setA = new Set(a.map(key));
    if (setA.size !== a.length) return false;
    for (const p of b) {
      if (!setA.has(key(p))) return false;
    }
    return true;
  }
  function getCentroid(vertices) {
    if (vertices.length === 0) return { x: 0, y: 0 };
    let sx = 0;
    let sy = 0;
    for (const p of vertices) {
      sx += p.x;
      sy += p.y;
    }
    return { x: sx / vertices.length, y: sy / vertices.length };
  }
  function formatSigned(n) {
    if (n > 0) return `+ ${n}`;
    if (n < 0) return `- ${Math.abs(n)}`;
    return "";
  }
  function formatCommandLabel(cmd) {
    switch (cmd.type) {
      case "translate": {
        const xExpr = cmd.dx === 0 ? "x" : `x ${formatSigned(cmd.dx)}`;
        const yExpr = cmd.dy === 0 ? "y" : `y ${formatSigned(cmd.dy)}`;
        return `(x, y) \u2192 (${xExpr}, ${yExpr})`;
      }
      case "reflect":
        return cmd.axis === "x" ? "Reflect over x-axis" : "Reflect over y-axis";
      case "rotate":
        if (cmd.angle === 90) return "Rotate 90\xB0 CCW";
        if (cmd.angle === -90) return "Rotate 90\xB0 CW";
        return "Rotate 180\xB0";
    }
  }
  function formatCommandShortTag(cmd) {
    switch (cmd.type) {
      case "translate":
        return "SLIDE";
      case "reflect":
        return "FLIP";
      case "rotate":
        return "TURN";
    }
  }
  function getCommandAccentColor(cmd) {
    switch (cmd.type) {
      case "translate":
        return "#00f5ff";
      case "reflect":
        return "#ff2bd6";
      case "rotate":
        return "#ffd166";
    }
  }

  // src/levels.ts
  function makeLevel(id, name, subtitle, budget, start, solution, hint) {
    return {
      id,
      name,
      subtitle,
      budget,
      start,
      target: applySequence(start, solution),
      solution,
      hint
    };
  }
  var LEVELS = [
    makeLevel(
      1,
      "Opening Slide",
      "Single Translation",
      1,
      [
        { x: -6, y: -3 },
        { x: -2, y: -3 },
        { x: -5, y: 0 }
      ],
      [{ type: "translate", dx: 7, dy: 5 }],
      "Compare vertex A at (-6, -3) with its target corner at (1, 2): slide +7 in x and +5 in y."
    ),
    makeLevel(
      2,
      "Mirror Stage",
      "Reflection over Y-Axis",
      1,
      [
        { x: -6, y: 1 },
        { x: -3, y: 1 },
        { x: -3, y: 3 },
        { x: -5, y: 3 },
        { x: -5, y: 6 },
        { x: -6, y: 6 }
      ],
      [{ type: "reflect", axis: "y" }],
      "The L-frame faces the opposite direction across the vertical axis. Try Reflect over y-axis."
    ),
    makeLevel(
      3,
      "Quarter Spin",
      "90\xB0 CCW Rotation",
      1,
      [
        { x: 2, y: 1 },
        { x: 6, y: 1 },
        { x: 6, y: 3 },
        { x: 3, y: 4 }
      ],
      [{ type: "rotate", angle: 90 }],
      "A 90\xB0 CCW turn about the origin maps (x, y) \u2192 (-y, x), swinging Quadrant I into Quadrant II."
    ),
    makeLevel(
      4,
      "Flip & Glide",
      "2-Step Reflection + Slide",
      2,
      [
        { x: -6, y: 2 },
        { x: -2, y: 2 },
        { x: -5, y: 6 }
      ],
      [
        { type: "reflect", axis: "x" },
        { type: "translate", dx: 7, dy: 1 }
      ],
      "First flip upside-down across the x-axis, then slide right into Quadrant IV."
    ),
    makeLevel(
      5,
      "Origin Half-Turn",
      "2-Step 180\xB0 Turn + Slide",
      2,
      [
        { x: 2, y: 2 },
        { x: 6, y: 2 },
        { x: 6, y: 4 },
        { x: 4, y: 4 },
        { x: 4, y: 6 },
        { x: 2, y: 6 }
      ],
      [
        { type: "rotate", angle: 180 },
        { type: "translate", dx: 2, dy: 7 }
      ],
      "Spin 180\xB0 about the origin so the L-frame points upside-down, then translate up to dock."
    ),
    makeLevel(
      6,
      "Clockwise Encore",
      "2-Step 90\xB0 CW + Reflection",
      2,
      [
        { x: -5, y: 2 },
        { x: -1, y: 3 },
        { x: -2, y: 6 },
        { x: -4, y: 5 }
      ],
      [
        { type: "rotate", angle: -90 },
        { type: "reflect", axis: "y" }
      ],
      "Rotate 90\xB0 CW into Quadrant I, then reflect across the y-axis back into Quadrant II."
    ),
    makeLevel(
      7,
      "Triple Spotlight",
      "3-Step Slide + Turn + Flip",
      3,
      [
        { x: -6, y: -5 },
        { x: -3, y: -5 },
        { x: -3, y: -4 },
        { x: -5, y: -4 },
        { x: -5, y: -1 },
        { x: -6, y: -1 }
      ],
      [
        { type: "translate", dx: 7, dy: 6 },
        { type: "rotate", angle: 90 },
        { type: "reflect", axis: "x" }
      ],
      "Slide into Quadrant I (+7, +6), rotate 90\xB0 CCW, then reflect across the x-axis."
    ),
    makeLevel(
      8,
      "Grand Finale",
      "3-Step Flip + Turn + Slide",
      3,
      [
        { x: -6, y: 1 },
        { x: -2, y: 1 },
        { x: -3, y: 4 },
        { x: -5, y: 5 }
      ],
      [
        { type: "reflect", axis: "y" },
        { type: "rotate", angle: -90 },
        { type: "translate", dx: -6, dy: 8 }
      ],
      "Reflect over the y-axis, turn 90\xB0 CW into Quadrant IV, then slide (-6, +8) to the finale."
    )
  ];

  // src/stageRenderer.ts
  var StageRenderer = class {
    canvas;
    ctx;
    width = 600;
    height = 600;
    dpr = 1;
    // Grid pixel geometry
    originX = 300;
    originY = 300;
    cellSize = 30;
    gridLeft = 60;
    gridTop = 60;
    gridSize = 480;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
    }
    resize(cssWidth, cssHeight) {
      const w = Math.max(240, Math.floor(cssWidth));
      const h = Math.max(240, Math.floor(cssHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      const pad = Math.max(26, Math.min(44, Math.min(w, h) * 0.065));
      const avail = Math.max(160, Math.min(w, h) - pad * 2);
      this.cellSize = avail / (GRID_MAX - GRID_MIN);
      this.gridSize = this.cellSize * (GRID_MAX - GRID_MIN);
      this.gridLeft = (w - this.gridSize) * 0.5;
      this.gridTop = (h - this.gridSize) * 0.5;
      this.originX = this.gridLeft + (0 - GRID_MIN) * this.cellSize;
      this.originY = this.gridTop + (GRID_MAX - 0) * this.cellSize;
    }
    gridToScreen(p) {
      return {
        x: this.originX + p.x * this.cellSize,
        y: this.originY - p.y * this.cellSize
      };
    }
    screenToGrid(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const gx = Math.round((x - this.originX) / this.cellSize);
      const gy = Math.round((this.originY - y) / this.cellSize);
      if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) {
        return null;
      }
      return { x: gx, y: gy };
    }
    findNearestVertex(clientX, clientY, vertices, maxDistPx = 22) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestIdx = null;
      let bestD = maxDistPx * maxDistPx;
      for (let i = 0; i < vertices.length; i++) {
        const sp = this.gridToScreen(vertices[i]);
        const dx = sp.x - px;
        const dy = sp.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestD) {
          bestD = d2;
          bestIdx = i;
        }
      }
      return bestIdx;
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (state.missTimer > 0) {
        const mag = Math.min(1, state.missTimer / 0.35) * 5;
        const sx = Math.sin(state.time * 65) * mag;
        const sy = Math.cos(state.time * 55) * mag * 0.6;
        ctx.translate(sx, sy);
      }
      this.drawBackdrop(ctx, state.time);
      this.drawFloorTiles(ctx, state.time);
      this.drawGridAndAxes(ctx, state.time);
      if (state.status === "playing" && state.activeCommand && state.stepStartVertices && state.stepEndVertices) {
        this.drawTransformGuide(
          ctx,
          state.activeCommand,
          state.stepStartVertices,
          state.stepEndVertices,
          state.time
        );
      }
      this.drawTargetPolygon(ctx, state);
      for (const ghost of state.stepGhosts) {
        this.drawStepGhost(ctx, ghost);
      }
      for (const trail of state.trailGhosts) {
        this.drawTrailGhost(ctx, trail);
      }
      this.drawActivePolygon(ctx, state);
      if (!state.isTitleDemo && state.hoveredGridPoint && state.hoveredActiveVertex === null && state.hoveredTargetVertex === null) {
        this.drawHoverGridCursor(ctx, state.hoveredGridPoint);
      }
      if (state.status === "won" || state.winTimer > 0) {
        this.drawWinSpotlights(ctx, state.activeVertices, state.time, state.winTimer);
      }
      if (state.sparks.length > 0) {
        this.drawSparks(ctx, state.sparks);
      }
      ctx.restore();
    }
    drawBackdrop(ctx, time) {
      const grad = ctx.createRadialGradient(
        this.originX,
        this.originY,
        this.gridSize * 0.08,
        this.originX,
        this.originY,
        Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, "#101531");
      grad.addColorStop(0.55, "#090c1d");
      grad.addColorStop(1, "#04050d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      const pulse = 0.06 + 0.03 * Math.sin(time * 2.2);
      const glow = ctx.createRadialGradient(
        this.originX,
        this.originY,
        10,
        this.originX,
        this.originY,
        this.gridSize * 0.65
      );
      glow.addColorStop(0, `rgba(0, 245, 255, ${pulse})`);
      glow.addColorStop(0.6, `rgba(255, 43, 214, ${pulse * 0.45})`);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawFloorTiles(ctx, time) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 28, 0.85)";
      ctx.fillRect(this.gridLeft, this.gridTop, this.gridSize, this.gridSize);
      const beat = 0.5 + 0.5 * Math.sin(time * 3.8);
      for (let gx = GRID_MIN; gx < GRID_MAX; gx++) {
        for (let gy = GRID_MIN; gy < GRID_MAX; gy++) {
          const isEven = (gx + gy) % 2 === 0;
          const sx = this.originX + gx * this.cellSize;
          const sy = this.originY - (gy + 1) * this.cellSize;
          const dist = Math.hypot(gx + 0.5, gy + 0.5) / 11.5;
          if (isEven) {
            const alpha = 0.055 + (1 - dist) * 0.03 * beat;
            ctx.fillStyle = `rgba(60, 125, 255, ${alpha.toFixed(3)})`;
            ctx.fillRect(sx + 1, sy + 1, this.cellSize - 2, this.cellSize - 2);
          } else {
            ctx.fillStyle = "rgba(18, 22, 48, 0.25)";
            ctx.fillRect(sx + 1, sy + 1, this.cellSize - 2, this.cellSize - 2);
          }
        }
      }
      const qFont = Math.max(13, Math.floor(this.cellSize * 0.62));
      ctx.font = `700 ${qFont}px "Audiowide", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(120, 180, 255, 0.09)";
      const qOffset = 6.2;
      const quads = [
        ["Q I", qOffset, qOffset],
        ["Q II", -qOffset, qOffset],
        ["Q III", -qOffset, -qOffset],
        ["Q IV", qOffset, -qOffset]
      ];
      for (const [label, qx, qy] of quads) {
        const pt = this.gridToScreen({ x: qx, y: qy });
        ctx.fillText(label, pt.x, pt.y);
      }
      ctx.strokeStyle = "rgba(0, 245, 255, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(this.gridLeft, this.gridTop, this.gridSize, this.gridSize);
      ctx.restore();
    }
    drawGridAndAxes(ctx, time) {
      ctx.save();
      for (let i = GRID_MIN; i <= GRID_MAX; i++) {
        if (i === 0) continue;
        const isMajor = i % 2 === 0;
        const vx = this.originX + i * this.cellSize;
        const hy = this.originY - i * this.cellSize;
        ctx.strokeStyle = isMajor ? "rgba(0, 245, 255, 0.16)" : "rgba(110, 140, 210, 0.09)";
        ctx.lineWidth = isMajor ? 1 : 0.75;
        ctx.beginPath();
        ctx.moveTo(vx, this.gridTop);
        ctx.lineTo(vx, this.gridTop + this.gridSize);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(this.gridLeft, hy);
        ctx.lineTo(this.gridLeft + this.gridSize, hy);
        ctx.stroke();
      }
      ctx.shadowColor = "rgba(0, 245, 255, 0.65)";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "rgba(140, 245, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.gridLeft - 6, this.originY);
      ctx.lineTo(this.gridLeft + this.gridSize + 6, this.originY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.originX, this.gridTop - 6);
      ctx.lineTo(this.originX, this.gridTop + this.gridSize + 6);
      ctx.stroke();
      ctx.shadowBlur = 0;
      const arrow = 6;
      ctx.fillStyle = "#8cf5ff";
      ctx.beginPath();
      ctx.moveTo(this.gridLeft + this.gridSize + 10, this.originY);
      ctx.lineTo(this.gridLeft + this.gridSize + 2, this.originY - arrow * 0.65);
      ctx.lineTo(this.gridLeft + this.gridSize + 2, this.originY + arrow * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(this.originX, this.gridTop - 10);
      ctx.lineTo(this.originX - arrow * 0.65, this.gridTop - 2);
      ctx.lineTo(this.originX + arrow * 0.65, this.gridTop - 2);
      ctx.closePath();
      ctx.fill();
      const axisLabelSize = Math.max(11, Math.min(14, Math.floor(this.cellSize * 0.44)));
      ctx.font = `700 ${axisLabelSize}px "Audiowide", sans-serif`;
      ctx.fillStyle = "#00f5ff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("X", this.gridLeft + this.gridSize + 13, this.originY);
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("Y", this.originX, this.gridTop - 12);
      const tickFont = Math.max(9, Math.min(11, Math.floor(this.cellSize * 0.34)));
      ctx.font = `700 ${tickFont}px "SpaceMono", monospace`;
      ctx.fillStyle = "rgba(185, 215, 255, 0.72)";
      const step = this.cellSize < 18 ? 4 : 2;
      for (let i = GRID_MIN; i <= GRID_MAX; i += step) {
        if (i === 0) continue;
        const vx = this.originX + i * this.cellSize;
        const hy = this.originY - i * this.cellSize;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(String(i), vx, this.originY + 5);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), this.originX - 6, hy);
      }
      const pulseR = 5 + Math.sin(time * 4.5) * 1.6;
      ctx.beginPath();
      ctx.arc(this.originX, this.originY, pulseR + 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.originX, this.originY, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd166";
      ctx.fill();
      ctx.font = `700 ${tickFont}px "SpaceMono", monospace`;
      ctx.fillStyle = "rgba(255, 209, 102, 0.9)";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText("(0,0)", this.originX - 6, this.originY + 5);
      ctx.restore();
    }
    drawTransformGuide(ctx, cmd, startVerts, endVerts, time) {
      ctx.save();
      if (cmd.type === "translate") {
        const c1 = this.gridToScreen(getCentroid(startVerts));
        const c2 = this.gridToScreen(getCentroid(endVerts));
        ctx.strokeStyle = "rgba(0, 245, 255, 0.7)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const angle = Math.atan2(c2.y - c1.y, c2.x - c1.x);
        const len = 10;
        ctx.fillStyle = "#00f5ff";
        ctx.beginPath();
        ctx.moveTo(c2.x, c2.y);
        ctx.lineTo(c2.x - len * Math.cos(angle - 0.45), c2.y - len * Math.sin(angle - 0.45));
        ctx.lineTo(c2.x - len * Math.cos(angle + 0.45), c2.y - len * Math.sin(angle + 0.45));
        ctx.closePath();
        ctx.fill();
      } else if (cmd.type === "reflect") {
        const glow = 0.75 + 0.25 * Math.sin(time * 12);
        ctx.shadowColor = "#ff2bd6";
        ctx.shadowBlur = 18;
        ctx.strokeStyle = `rgba(255, 43, 214, ${glow})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        if (cmd.axis === "x") {
          ctx.moveTo(this.gridLeft, this.originY);
          ctx.lineTo(this.gridLeft + this.gridSize, this.originY);
        } else {
          ctx.moveTo(this.originX, this.gridTop);
          ctx.lineTo(this.originX, this.gridTop + this.gridSize);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (cmd.type === "rotate") {
        ctx.strokeStyle = "rgba(255, 209, 102, 0.32)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        for (const p of startVerts) {
          const sp = this.gridToScreen(p);
          const r = Math.hypot(sp.x - this.originX, sp.y - this.originY);
          if (r < 2) continue;
          const startAng = Math.atan2(sp.y - this.originY, sp.x - this.originX);
          const endAng = startAng - cmd.angle * Math.PI / 180;
          const anticlockwise = cmd.angle > 0;
          ctx.beginPath();
          ctx.arc(this.originX, this.originY, r, startAng, endAng, anticlockwise);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.shadowColor = "#ffd166";
        ctx.shadowBlur = 14;
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(this.originX, this.originY, 11 + Math.sin(time * 10) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }
    drawTargetPolygon(ctx, state) {
      const verts = state.targetVertices;
      if (verts.length < 3) return;
      const pts = verts.map((v) => this.gridToScreen(v));
      const pulse = 0.65 + 0.35 * Math.sin(state.time * 3.6);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(180, 255, 57, ${(0.09 + 0.05 * pulse).toFixed(3)})`;
      ctx.fill();
      ctx.shadowColor = "rgba(180, 255, 57, 0.75)";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = `rgba(180, 255, 57, ${(0.72 + 0.25 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -state.time * 18;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const isHovered = state.hoveredTargetVertex === i;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isHovered ? 6.5 : 4.2, 0, Math.PI * 2);
        ctx.strokeStyle = "#b4ff39";
        ctx.lineWidth = isHovered ? 2.4 : 1.6;
        ctx.stroke();
        if (i === 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(180, 255, 57, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      if (!state.isTitleDemo) {
        const centroid = getCentroid(verts);
        if (state.hoveredTargetVertex !== null) {
          const idx = state.hoveredTargetVertex;
          this.drawCoordBadge(
            ctx,
            verts[idx],
            centroid,
            `(${Math.round(verts[idx].x)}, ${Math.round(verts[idx].y)})`,
            "#b4ff39",
            "#0d1a06"
          );
        } else if (state.showAllTargetCoords) {
          for (let i = 0; i < verts.length; i++) {
            this.drawCoordBadge(
              ctx,
              verts[i],
              centroid,
              `(${Math.round(verts[i].x)}, ${Math.round(verts[i].y)})`,
              "#b4ff39",
              "#0d1a06"
            );
          }
        }
      }
      ctx.restore();
    }
    drawStepGhost(ctx, ghost) {
      const pts = ghost.vertices.map((v) => this.gridToScreen(v));
      if (pts.length < 3) return;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 43, 214, 0.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 43, 214, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      const c = this.gridToScreen(getCentroid(ghost.vertices));
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.fillStyle = "rgba(255, 160, 238, 0.8)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ghost.label, c.x, c.y);
      ctx.restore();
    }
    drawTrailGhost(ctx, trail) {
      const pts = trail.vertices.map((v) => this.gridToScreen(v));
      if (pts.length < 3) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(0.65, trail.alpha));
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.strokeStyle = trail.color;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = trail.color;
      ctx.globalAlpha = Math.max(0, Math.min(0.12, trail.alpha * 0.25));
      ctx.fill();
      ctx.restore();
    }
    drawActivePolygon(ctx, state) {
      const verts = state.activeVertices;
      if (verts.length < 3) return;
      const pts = verts.map((v) => this.gridToScreen(v));
      let mainColor = "#00f5ff";
      let fillRgba = "rgba(0, 245, 255, 0.20)";
      if (state.status === "won") {
        mainColor = "#b4ff39";
        fillRgba = "rgba(180, 255, 57, 0.30)";
      } else if (state.status === "missed") {
        mainColor = "#ff2bd6";
        fillRgba = "rgba(255, 43, 214, 0.24)";
      } else if (state.status === "playing" && state.activeCommand) {
        mainColor = getCommandAccentColor(state.activeCommand);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = fillRgba;
      ctx.fill();
      ctx.shadowColor = mainColor;
      ctx.shadowBlur = state.status === "won" ? 22 : 14;
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const isLeader = i === 0;
        const isHovered = state.hoveredActiveVertex === i;
        if (isLeader) {
          const r = isHovered ? 7.5 : 6;
          ctx.fillStyle = "#ffd166";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r);
          ctx.lineTo(p.x + r, p.y);
          ctx.lineTo(p.x, p.y + r);
          ctx.lineTo(p.x - r, p.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, isHovered ? 6 : 4.2, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = mainColor;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      if (!state.isTitleDemo && state.status !== "playing") {
        const centroid = getCentroid(verts);
        for (let i = 0; i < verts.length; i++) {
          const isHovered = state.hoveredActiveVertex === i;
          const rx = Math.round(verts[i].x);
          const ry = Math.round(verts[i].y);
          const prefix = i === 0 ? "A " : "";
          this.drawCoordBadge(
            ctx,
            verts[i],
            centroid,
            `${prefix}(${rx},${ry})`,
            isHovered ? "#ffd166" : mainColor,
            "rgba(5, 10, 24, 0.88)",
            isHovered
          );
        }
      }
      ctx.restore();
    }
    drawCoordBadge(ctx, vertex, centroid, text, borderColor, bgColor, emphasize = false) {
      const sp = this.gridToScreen(vertex);
      const sc = this.gridToScreen(centroid);
      let dx = sp.x - sc.x;
      let dy = sp.y - sc.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const offset = Math.max(16, Math.min(24, this.cellSize * 0.72));
      let bx = sp.x + dx * offset;
      let by = sp.y + dy * offset;
      const fontSize = emphasize ? 11 : 10;
      ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
      const tw = ctx.measureText(text).width;
      const padX = 5;
      const bw = tw + padX * 2;
      const bh = fontSize + 6;
      bx = Math.max(bw * 0.5 + 4, Math.min(this.width - bw * 0.5 - 4, bx));
      by = Math.max(bh * 0.5 + 4, Math.min(this.height - bh * 0.5 - 4, by));
      ctx.save();
      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = emphasize ? 1.8 : 1.1;
      const rx = bx - bw * 0.5;
      const ry = by - bh * 0.5;
      const rad = 4;
      ctx.beginPath();
      ctx.roundRect(rx, ry, bw, bh, rad);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = emphasize ? "#ffd166" : "#f0f7ff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx, by + 0.5);
      ctx.restore();
    }
    drawHoverGridCursor(ctx, gp) {
      const sp = this.gridToScreen(gp);
      ctx.save();
      ctx.strokeStyle = "rgba(0, 245, 255, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      const text = `(${gp.x}, ${gp.y})`;
      ctx.font = '700 10px "SpaceMono", monospace';
      const tw = ctx.measureText(text).width;
      const bw = tw + 10;
      const bh = 18;
      const bx = Math.min(this.width - bw - 6, Math.max(6, sp.x + 10));
      const by = Math.max(6, sp.y - bh - 8);
      ctx.fillStyle = "rgba(7, 11, 26, 0.9)";
      ctx.strokeStyle = "rgba(0, 245, 255, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9ff8ff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx + bw * 0.5, by + bh * 0.5 + 0.5);
      ctx.restore();
    }
    drawWinSpotlights(ctx, targetVerts, time, winTimer) {
      const c = this.gridToScreen(getCentroid(targetVerts));
      const intensity = Math.min(1, winTimer * 2.5);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const sources = [
        { x: this.gridLeft, y: 0, color: `rgba(0, 245, 255, ${(0.22 * intensity).toFixed(3)})`, sway: 18 },
        { x: this.gridLeft + this.gridSize, y: 0, color: `rgba(255, 43, 214, ${(0.22 * intensity).toFixed(3)})`, sway: -18 },
        { x: this.originX, y: 0, color: `rgba(180, 255, 57, ${(0.18 * intensity).toFixed(3)})`, sway: 10 }
      ];
      for (let i = 0; i < sources.length; i++) {
        const s = sources[i];
        const tx = c.x + Math.sin(time * 3.1 + i * 2.1) * s.sway;
        const ty = c.y + Math.cos(time * 2.4 + i) * 10;
        const spread = 68;
        const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
        grad.addColorStop(0, s.color);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tx - spread, ty + 20);
        ctx.lineTo(tx + spread, ty + 20);
        ctx.closePath();
        ctx.fill();
      }
      const halo = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 90);
      halo.addColorStop(0, `rgba(180, 255, 57, ${(0.35 * intensity).toFixed(3)})`);
      halo.addColorStop(0.6, `rgba(0, 245, 255, ${(0.14 * intensity).toFixed(3)})`);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawSparks(ctx, sparks) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const sp of sparks) {
        const pt = this.gridToScreen({ x: sp.x, y: sp.y });
        const alpha = Math.max(0, sp.life / sp.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, sp.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  // src/main.ts
  var SAVE_KEY = "neon_grid_choreography_save_v1";
  var STEP_DURATION = 0.85;
  var STEP_PAUSE = 0.16;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    currentLevelIndex: 0,
    completedLevels: [],
    bestScore: 0
  };
  function clonePoints(pts) {
    return pts.map((p) => ({ x: p.x, y: p.y }));
  }
  var NeonGridGame = class {
    renderer;
    canvas;
    stageWrap;
    // Game state
    screen = "title";
    levelIndex = 0;
    completedLevels = /* @__PURE__ */ new Set();
    score = 0;
    bestScore = 0;
    commands = [];
    status = "editing";
    // Animation state
    time = 0;
    paused = false;
    activeVertices = [];
    stepGhosts = [];
    trailGhosts = [];
    sparks = [];
    playStepIdx = 0;
    playStepTimer = 0;
    stepStartVertices = [];
    stepEndVertices = [];
    trailEmitTimer = 0;
    winTimer = 0;
    missTimer = 0;
    // Hover & inspection
    hoveredGridPoint = null;
    hoveredActiveVertex = null;
    hoveredTargetVertex = null;
    showTargetCoords = false;
    // Translate builder values
    dxValue = 2;
    dyValue = 0;
    // Title demo animation state
    demoTimer = 0;
    demoStart = [
      { x: -5, y: -2 },
      { x: -1, y: -2 },
      { x: -2, y: 1 },
      { x: -4, y: 2 }
    ];
    demoCmds = [
      { type: "rotate", angle: 90 },
      { type: "reflect", axis: "y" },
      { type: "translate", dx: 2, dy: -4 },
      { type: "rotate", angle: 180 }
    ];
    // Gamepad edge detection
    prevGamepadButtons = [];
    // DOM elements
    titleOverlay;
    startBtn;
    hudLevelLabel;
    hudSubtitle;
    hudBudgetPill;
    hudScoreVal;
    muteBtn;
    targetCoordsBtn;
    hintBtn;
    hintBox;
    levelDotsEl;
    dxReadout;
    dyReadout;
    slideFormulaPreview;
    queueListEl;
    queueCountEl;
    playBtn;
    rewindBtn;
    clearBtn;
    bannerEl;
    bannerTitle;
    bannerDesc;
    bannerNextBtn;
    bannerReplayBtn;
    allClearOverlay;
    allClearScore;
    allClearRestartBtn;
    controlTipEl;
    lastRafTime = 0;
    rafId = 0;
    resizeObserver = null;
    unsubscribeAutoSave = null;
    constructor() {
      this.canvas = document.getElementById("stage-canvas");
      this.stageWrap = document.getElementById("stage-wrap");
      this.renderer = new StageRenderer(this.canvas);
      this.titleOverlay = document.getElementById("title-overlay");
      this.startBtn = document.getElementById("start-btn");
      this.hudLevelLabel = document.getElementById("hud-level-label");
      this.hudSubtitle = document.getElementById("hud-subtitle");
      this.hudBudgetPill = document.getElementById("hud-budget-pill");
      this.hudScoreVal = document.getElementById("hud-score-val");
      this.muteBtn = document.getElementById("mute-btn");
      this.targetCoordsBtn = document.getElementById("target-coords-btn");
      this.hintBtn = document.getElementById("hint-btn");
      this.hintBox = document.getElementById("hint-box");
      this.levelDotsEl = document.getElementById("level-dots");
      this.dxReadout = document.getElementById("dx-val");
      this.dyReadout = document.getElementById("dy-val");
      this.slideFormulaPreview = document.getElementById("slide-formula-preview");
      this.queueListEl = document.getElementById("queue-list");
      this.queueCountEl = document.getElementById("queue-count");
      this.playBtn = document.getElementById("play-btn");
      this.rewindBtn = document.getElementById("rewind-btn");
      this.clearBtn = document.getElementById("clear-btn");
      this.bannerEl = document.getElementById("status-banner");
      this.bannerTitle = document.getElementById("banner-title");
      this.bannerDesc = document.getElementById("banner-desc");
      this.bannerNextBtn = document.getElementById("banner-next-btn");
      this.bannerReplayBtn = document.getElementById("banner-replay-btn");
      this.allClearOverlay = document.getElementById("all-clear-overlay");
      this.allClearScore = document.getElementById("all-clear-score");
      this.allClearRestartBtn = document.getElementById("all-clear-restart-btn");
      this.controlTipEl = document.getElementById("control-tip");
      this.bindUI();
      this.bindCanvasPointer();
      this.bindKeyboard();
      this.setupResize();
      this.loadLevel(0, false);
      this.registerWindowHandle();
    }
    async init() {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      void stageAudio.init();
      this.updateMuteUI();
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        if (Array.isArray(raw.completedLevels)) {
          for (const id of raw.completedLevels) {
            if (Number.isFinite(id) && id >= 1 && id <= LEVELS.length) {
              this.completedLevels.add(id);
            }
          }
        }
        if (Number.isFinite(raw.bestScore)) {
          this.bestScore = Math.max(0, Number(raw.bestScore));
        }
        this.score = this.completedLevels.size * 100;
        const savedIdx = Number.isFinite(raw.currentLevelIndex) ? Math.max(0, Math.min(LEVELS.length - 1, Math.floor(Number(raw.currentLevelIndex)))) : 0;
        this.loadLevel(savedIdx, false);
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => this.buildSaveData(),
        { intervalMs: 12e3, key: SAVE_KEY }
      );
      this.updateControlTip();
      this.resizeCanvas();
      this.lastRafTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    buildSaveData() {
      return {
        schemaVersion: 1,
        currentLevelIndex: this.levelIndex,
        completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b),
        bestScore: Math.max(this.bestScore, this.score)
      };
    }
    persistSave() {
      void saveState(SAVE_KEY, this.buildSaveData());
    }
    currentLevel() {
      return LEVELS[this.levelIndex] ?? LEVELS[0];
    }
    updateControlTip() {
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      this.controlTipEl.textContent = isTouch ? "Tap commands to build sequence \xB7 Tap grid vertices to inspect (x, y)" : "Hover vertices for (x, y) \xB7 Space: Play/Rewind \xB7 R: Rewind \xB7 C: Clear";
    }
    setupResize() {
      const onResize = () => this.resizeCanvas();
      window.addEventListener("resize", onResize);
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
        this.resizeObserver.observe(this.stageWrap);
      }
    }
    resizeCanvas() {
      const rect = this.stageWrap.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.resize(rect.width, rect.height);
      }
    }
    bindUI() {
      const unlock = () => stageAudio.unlockAndStartBgm();
      this.startBtn.addEventListener("click", () => {
        unlock();
        stageAudio.play("add");
        this.startGame();
      });
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) {
          unlock();
          stageAudio.play("add");
          this.startGame();
        }
      });
      this.muteBtn.addEventListener("click", () => {
        stageAudio.toggleMute();
        this.updateMuteUI();
      });
      this.targetCoordsBtn.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        this.showTargetCoords = !this.showTargetCoords;
        this.targetCoordsBtn.classList.toggle("active", this.showTargetCoords);
        this.targetCoordsBtn.setAttribute("aria-pressed", String(this.showTargetCoords));
      });
      this.hintBtn.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        const showing = !this.hintBox.classList.contains("visible");
        this.hintBox.classList.toggle("visible", showing);
        this.hintBtn.classList.toggle("active", showing);
      });
      document.getElementById("dx-dec")?.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        this.dxValue = Math.max(-8, this.dxValue - 1);
        this.updateTranslateBuilderUI();
      });
      document.getElementById("dx-inc")?.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        this.dxValue = Math.min(8, this.dxValue + 1);
        this.updateTranslateBuilderUI();
      });
      document.getElementById("dy-dec")?.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        this.dyValue = Math.max(-8, this.dyValue - 1);
        this.updateTranslateBuilderUI();
      });
      document.getElementById("dy-inc")?.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        this.dyValue = Math.min(8, this.dyValue + 1);
        this.updateTranslateBuilderUI();
      });
      document.getElementById("add-translate-btn")?.addEventListener("click", () => {
        unlock();
        if (this.dxValue === 0 && this.dyValue === 0) {
          stageAudio.play("miss", { volume: 0.4 });
          return;
        }
        this.addCommand({ type: "translate", dx: this.dxValue, dy: this.dyValue });
      });
      document.getElementById("add-reflect-x")?.addEventListener("click", () => {
        unlock();
        this.addCommand({ type: "reflect", axis: "x" });
      });
      document.getElementById("add-reflect-y")?.addEventListener("click", () => {
        unlock();
        this.addCommand({ type: "reflect", axis: "y" });
      });
      document.getElementById("add-rot-ccw")?.addEventListener("click", () => {
        unlock();
        this.addCommand({ type: "rotate", angle: 90 });
      });
      document.getElementById("add-rot-cw")?.addEventListener("click", () => {
        unlock();
        this.addCommand({ type: "rotate", angle: -90 });
      });
      document.getElementById("add-rot-180")?.addEventListener("click", () => {
        unlock();
        this.addCommand({ type: "rotate", angle: 180 });
      });
      this.playBtn.addEventListener("click", () => {
        unlock();
        this.playSequence();
      });
      this.rewindBtn.addEventListener("click", () => {
        unlock();
        this.rewind();
      });
      this.clearBtn.addEventListener("click", () => {
        unlock();
        this.clearCommands();
      });
      this.bannerNextBtn.addEventListener("click", () => {
        unlock();
        stageAudio.play("click");
        if (this.levelIndex + 1 < LEVELS.length) {
          this.loadLevel(this.levelIndex + 1, true);
        } else {
          this.showAllClear();
        }
      });
      this.bannerReplayBtn.addEventListener("click", () => {
        unlock();
        stageAudio.play("rewind");
        this.rewind();
      });
      this.allClearRestartBtn.addEventListener("click", () => {
        unlock();
        stageAudio.play("add");
        this.allClearOverlay.classList.remove("visible");
        this.screen = "playing";
        this.loadLevel(0, true);
      });
      this.updateTranslateBuilderUI();
    }
    bindCanvasPointer() {
      const inspectAt = (clientX, clientY) => {
        if (this.screen !== "playing") return;
        const lvl = this.currentLevel();
        this.hoveredActiveVertex = this.renderer.findNearestVertex(
          clientX,
          clientY,
          this.activeVertices,
          24
        );
        this.hoveredTargetVertex = this.hoveredActiveVertex === null ? this.renderer.findNearestVertex(clientX, clientY, lvl.target, 24) : null;
        this.hoveredGridPoint = this.renderer.screenToGrid(clientX, clientY);
      };
      this.canvas.addEventListener("pointermove", (e) => {
        inspectAt(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        stageAudio.unlockAndStartBgm();
        inspectAt(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoveredActiveVertex = null;
        this.hoveredTargetVertex = null;
        this.hoveredGridPoint = null;
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            stageAudio.unlockAndStartBgm();
            stageAudio.play("add");
            this.startGame();
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          stageAudio.unlockAndStartBgm();
          if (this.status === "won") {
            if (this.levelIndex + 1 < LEVELS.length) {
              this.loadLevel(this.levelIndex + 1, true);
            } else {
              this.showAllClear();
            }
          } else if (this.status === "missed") {
            this.rewind();
          } else if (this.status === "editing") {
            this.playSequence();
          }
        } else if (e.key === "r" || e.key === "R") {
          this.rewind();
        } else if (e.key === "c" || e.key === "C") {
          this.clearCommands();
        } else if (e.key === "m" || e.key === "M") {
          stageAudio.toggleMute();
          this.updateMuteUI();
        }
      });
    }
    pollGamepad() {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads && pads[0];
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => pressed[idx] && !this.prevGamepadButtons[idx];
      if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
        stageAudio.unlockAndStartBgm();
        this.startGame();
      } else if (this.screen === "playing") {
        if (justPressed(0)) {
          if (this.status === "won" && this.levelIndex + 1 < LEVELS.length) {
            this.loadLevel(this.levelIndex + 1, true);
          } else if (this.status === "missed") {
            this.rewind();
          } else if (this.status === "editing") {
            this.playSequence();
          }
        } else if (justPressed(1)) {
          this.rewind();
        } else if (justPressed(3)) {
          this.clearCommands();
        }
      }
      this.prevGamepadButtons = pressed;
    }
    startGame() {
      this.screen = "playing";
      document.body.classList.remove("on-title");
      this.titleOverlay.classList.add("hidden");
      this.allClearOverlay.classList.remove("visible");
      this.resizeCanvas();
    }
    loadLevel(index, playSfx = true) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = clamped;
      const lvl = this.currentLevel();
      this.commands = [];
      this.status = "editing";
      this.activeVertices = clonePoints(lvl.start);
      this.stepGhosts = [];
      this.trailGhosts = [];
      this.sparks = [];
      this.winTimer = 0;
      this.missTimer = 0;
      this.playStepIdx = 0;
      this.playStepTimer = 0;
      this.hintBox.classList.remove("visible");
      this.hintBtn.classList.remove("active");
      this.hintBox.textContent = lvl.hint;
      if (playSfx) {
        stageAudio.play("click");
      }
      this.updateHUD();
      this.renderLevelDots();
      this.renderQueueUI();
      this.updateBannerUI();
      this.persistSave();
    }
    addCommand(cmd) {
      const lvl = this.currentLevel();
      if (this.status !== "editing") {
        this.rewind(false);
      }
      if (this.commands.length >= lvl.budget) {
        stageAudio.play("miss", { volume: 0.45 });
        this.hudBudgetPill.classList.remove("shake");
        void this.hudBudgetPill.offsetWidth;
        this.hudBudgetPill.classList.add("shake");
        return false;
      }
      this.commands.push(cmd);
      stageAudio.play("add");
      this.renderQueueUI();
      this.updateHUD();
      return true;
    }
    removeCommand(index) {
      if (index < 0 || index >= this.commands.length) return;
      if (this.status !== "editing") {
        this.rewind(false);
      }
      this.commands.splice(index, 1);
      stageAudio.play("remove");
      this.renderQueueUI();
      this.updateHUD();
    }
    clearCommands() {
      if (this.commands.length === 0 && this.status === "editing") return;
      this.commands = [];
      this.rewind(false);
      stageAudio.play("remove");
      this.renderQueueUI();
      this.updateHUD();
    }
    rewind(playSfx = true) {
      const lvl = this.currentLevel();
      this.status = "editing";
      this.activeVertices = clonePoints(lvl.start);
      this.stepGhosts = [];
      this.trailGhosts = [];
      this.sparks = [];
      this.winTimer = 0;
      this.missTimer = 0;
      this.playStepIdx = 0;
      this.playStepTimer = 0;
      if (playSfx) {
        stageAudio.play("rewind");
      }
      this.renderQueueUI();
      this.updateBannerUI();
    }
    playSequence() {
      if (this.commands.length === 0) {
        stageAudio.play("miss", { volume: 0.45 });
        return;
      }
      const lvl = this.currentLevel();
      this.status = "playing";
      this.activeVertices = clonePoints(lvl.start);
      this.stepGhosts = [
        {
          vertices: clonePoints(lvl.start),
          stepIndex: 0,
          label: "START"
        }
      ];
      this.trailGhosts = [];
      this.sparks = [];
      this.winTimer = 0;
      this.missTimer = 0;
      this.playStepIdx = 0;
      this.playStepTimer = 0;
      this.trailEmitTimer = 0;
      this.beginStep(0);
      this.renderQueueUI();
      this.updateBannerUI();
    }
    beginStep(idx) {
      const cmd = this.commands[idx];
      this.stepStartVertices = clonePoints(this.activeVertices);
      this.stepEndVertices = applyPolygonTransform(this.stepStartVertices, cmd);
      this.playStepTimer = 0;
      this.trailEmitTimer = 0;
      if (cmd.type === "translate") stageAudio.play("slide");
      else if (cmd.type === "reflect") stageAudio.play("flip");
      else stageAudio.play("rotate");
      this.renderQueueUI();
    }
    finishSequence() {
      const lvl = this.currentLevel();
      const matched = polygonsMatch(this.activeVertices, lvl.target);
      if (matched) {
        this.status = "won";
        this.winTimer = 0.01;
        const wasCompleted = this.completedLevels.has(lvl.id);
        this.completedLevels.add(lvl.id);
        if (!wasCompleted) {
          this.score += 100;
          this.bestScore = Math.max(this.bestScore, this.score);
        }
        stageAudio.play("win");
        navigator.vibrate?.([20, 40, 30]);
        this.spawnWinSparks(this.activeVertices);
        this.renderLevelDots();
        this.updateHUD();
        this.persistSave();
      } else {
        this.status = "missed";
        this.missTimer = 0.45;
        stageAudio.play("miss");
        navigator.vibrate?.(35);
      }
      this.renderQueueUI();
      this.updateBannerUI();
    }
    spawnWinSparks(verts) {
      const colors = ["#00f5ff", "#b4ff39", "#ff2bd6", "#ffd166", "#ffffff"];
      for (const v of verts) {
        for (let i = 0; i < 14; i++) {
          const ang = Math.PI * 2 * i / 14 + Math.random() * 0.4;
          const speed = 1.4 + Math.random() * 3.8;
          this.sparks.push({
            x: v.x,
            y: v.y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            life: 0.7 + Math.random() * 0.65,
            maxLife: 1.35,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 2.2 + Math.random() * 2.8
          });
        }
      }
    }
    showAllClear() {
      this.screen = "gameover";
      this.allClearScore.textContent = `${this.completedLevels.size} / ${LEVELS.length} Stages Lit \xB7 Score ${this.score}`;
      this.allClearOverlay.classList.add("visible");
    }
    updateTranslateBuilderUI() {
      this.dxReadout.textContent = this.dxValue > 0 ? `+${this.dxValue}` : String(this.dxValue);
      this.dyReadout.textContent = this.dyValue > 0 ? `+${this.dyValue}` : String(this.dyValue);
      this.slideFormulaPreview.textContent = formatCommandLabel({
        type: "translate",
        dx: this.dxValue,
        dy: this.dyValue
      });
    }
    updateMuteUI() {
      const muted = stageAudio.isMuted();
      this.muteBtn.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.muteBtn.classList.toggle("muted", muted);
    }
    updateHUD() {
      const lvl = this.currentLevel();
      this.hudLevelLabel.textContent = `STAGE ${lvl.id} \xB7 ${lvl.name}`;
      this.hudSubtitle.textContent = lvl.subtitle;
      const used = this.commands.length;
      this.hudBudgetPill.textContent = `SLOTS ${used} / ${lvl.budget}`;
      this.hudBudgetPill.classList.toggle("full", used >= lvl.budget);
      this.hudScoreVal.textContent = String(this.score);
    }
    renderLevelDots() {
      this.levelDotsEl.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lvl-chip";
        if (idx === this.levelIndex) btn.classList.add("current");
        if (this.completedLevels.has(lvl.id)) btn.classList.add("done");
        btn.textContent = String(lvl.id);
        btn.title = `Stage ${lvl.id}: ${lvl.name}`;
        btn.addEventListener("click", () => {
          stageAudio.unlockAndStartBgm();
          this.loadLevel(idx, true);
        });
        this.levelDotsEl.appendChild(btn);
      });
    }
    renderQueueUI() {
      const lvl = this.currentLevel();
      this.queueCountEl.textContent = `${this.commands.length} / ${lvl.budget}`;
      this.queueListEl.innerHTML = "";
      if (this.commands.length === 0) {
        const empty = document.createElement("div");
        empty.className = "queue-empty";
        empty.textContent = "Add Slide, Flip, or Turn commands above to choreograph your polygon.";
        this.queueListEl.appendChild(empty);
      } else {
        this.commands.forEach((cmd, idx) => {
          const item = document.createElement("div");
          item.className = `queue-item type-${cmd.type}`;
          if (this.status === "playing" && idx === this.playStepIdx) {
            item.classList.add("running");
          }
          const num = document.createElement("span");
          num.className = "queue-step-num";
          num.textContent = `${idx + 1}`;
          const tag = document.createElement("span");
          tag.className = "queue-tag";
          tag.textContent = formatCommandShortTag(cmd);
          const label = document.createElement("span");
          label.className = "queue-label";
          label.textContent = formatCommandLabel(cmd);
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "queue-rm";
          rm.textContent = "\xD7";
          rm.title = "Remove step";
          rm.setAttribute("aria-label", `Remove step ${idx + 1}`);
          rm.addEventListener("click", () => this.removeCommand(idx));
          item.append(num, tag, label, rm);
          this.queueListEl.appendChild(item);
        });
      }
      this.playBtn.disabled = this.commands.length === 0 || this.status === "playing";
      this.rewindBtn.disabled = this.status === "editing" && this.stepGhosts.length === 0;
    }
    updateBannerUI() {
      if (this.status === "won") {
        const isLast = this.levelIndex + 1 >= LEVELS.length;
        this.bannerEl.className = "status-banner visible win";
        this.bannerTitle.textContent = isLast ? "FINALE DOCKED!" : "STAGE LIT!";
        this.bannerDesc.textContent = "Exact vertex-for-vertex congruence achieved.";
        this.bannerNextBtn.textContent = isLast ? "FINISH SHOW" : "NEXT STAGE";
        this.bannerNextBtn.style.display = "inline-flex";
      } else if (this.status === "missed") {
        this.bannerEl.className = "status-banner visible miss";
        this.bannerTitle.textContent = "OFF TARGET";
        this.bannerDesc.textContent = "Check vertex coordinates, then Rewind to adjust.";
        this.bannerNextBtn.style.display = "none";
      } else {
        this.bannerEl.className = "status-banner";
      }
    }
    stepSimulation(dt) {
      this.time += dt;
      for (let i = this.trailGhosts.length - 1; i >= 0; i--) {
        this.trailGhosts[i].alpha -= dt * 1.1;
        if (this.trailGhosts[i].alpha <= 0) {
          this.trailGhosts.splice(i, 1);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.25, dt);
        sp.vy *= Math.pow(0.25, dt);
        sp.life -= dt;
        if (sp.life <= 0) {
          this.sparks.splice(i, 1);
        }
      }
      if (this.winTimer > 0) {
        this.winTimer += dt;
      }
      if (this.missTimer > 0) {
        this.missTimer = Math.max(0, this.missTimer - dt);
      }
      if (this.screen === "title") {
        this.demoTimer += dt;
        return;
      }
      if (this.status === "playing") {
        this.playStepTimer += dt;
        const cmd = this.commands[this.playStepIdx];
        if (!cmd) {
          this.finishSequence();
          return;
        }
        const t = Math.min(1, this.playStepTimer / STEP_DURATION);
        this.activeVertices = interpolateTransform(this.stepStartVertices, cmd, t);
        this.trailEmitTimer += dt;
        if (this.trailEmitTimer >= 0.085 && t < 0.98) {
          this.trailEmitTimer = 0;
          this.trailGhosts.push({
            vertices: clonePoints(this.activeVertices),
            alpha: 0.52,
            color: getCommandAccentColor(cmd),
            stepIndex: this.playStepIdx
          });
        }
        if (this.playStepTimer >= STEP_DURATION + STEP_PAUSE) {
          this.activeVertices = clonePoints(this.stepEndVertices);
          this.stepGhosts.push({
            vertices: clonePoints(this.activeVertices),
            stepIndex: this.playStepIdx + 1,
            label: `S${this.playStepIdx + 1}`
          });
          this.playStepIdx += 1;
          if (this.playStepIdx < this.commands.length) {
            this.beginStep(this.playStepIdx);
          } else {
            this.finishSequence();
          }
        }
      }
    }
    renderFrame() {
      const lvl = this.currentLevel();
      if (this.screen === "title") {
        const segDur = 1.4;
        const total = this.demoCmds.length;
        const cycle = this.demoTimer / segDur % total;
        const segIdx = Math.floor(cycle);
        const localT = cycle - segIdx;
        let startV = clonePoints(this.demoStart);
        for (let i = 0; i < segIdx; i++) {
          startV = applyPolygonTransform(startV, this.demoCmds[i]);
        }
        const cmd = this.demoCmds[segIdx];
        const endV = applyPolygonTransform(startV, cmd);
        const currV = interpolateTransform(startV, cmd, Math.min(1, localT * 1.15));
        this.renderer.render({
          time: this.time,
          activeVertices: currV,
          targetVertices: endV,
          stepGhosts: [{ vertices: startV, stepIndex: 0, label: "" }],
          trailGhosts: [],
          sparks: [],
          status: "playing",
          activeCommand: cmd,
          stepStartVertices: startV,
          stepEndVertices: endV,
          stepProgress: localT,
          winTimer: 0,
          missTimer: 0,
          hoveredGridPoint: null,
          hoveredActiveVertex: null,
          hoveredTargetVertex: null,
          showAllTargetCoords: false,
          isTitleDemo: true
        });
        return;
      }
      this.renderer.render({
        time: this.time,
        activeVertices: this.activeVertices,
        targetVertices: lvl.target,
        stepGhosts: this.stepGhosts,
        trailGhosts: this.trailGhosts,
        sparks: this.sparks,
        status: this.status,
        activeCommand: this.status === "playing" ? this.commands[this.playStepIdx] ?? null : null,
        stepStartVertices: this.stepStartVertices,
        stepEndVertices: this.stepEndVertices,
        stepProgress: Math.min(1, this.playStepTimer / STEP_DURATION),
        winTimer: this.winTimer,
        missTimer: this.missTimer,
        hoveredGridPoint: this.hoveredGridPoint,
        hoveredActiveVertex: this.hoveredActiveVertex,
        hoveredTargetVertex: this.hoveredTargetVertex,
        showAllTargetCoords: this.showTargetCoords,
        isTitleDemo: false
      });
    }
    loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.pollGamepad();
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
    }
    getSnapshot() {
      const lvl = this.currentLevel();
      const c = getCentroid(this.activeVertices);
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        levelIndex: this.levelIndex,
        levelId: lvl.id,
        levelName: lvl.name,
        totalLevels: LEVELS.length,
        budget: lvl.budget,
        status: this.status,
        commandsCount: this.commands.length,
        completedCount: this.completedLevels.size,
        muted: stageAudio.isMuted(),
        player: {
          x: Math.round(c.x * 100) / 100,
          y: Math.round(c.y * 100) / 100,
          vertices: clonePoints(this.activeVertices)
        },
        targetVertices: clonePoints(lvl.target)
      };
    }
    registerWindowHandle() {
      const handle = {
        get state() {
          return game.getSnapshot();
        },
        sim: (seconds) => this.sim(seconds),
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startGame: () => this.startGame(),
        loadLevel: (idx) => this.loadLevel(idx, false),
        addCommand: (cmd) => this.addCommand(cmd),
        removeCommand: (idx) => this.removeCommand(idx),
        clearCommands: () => this.clearCommands(),
        playSequence: () => this.playSequence(),
        rewind: () => this.rewind(false)
      };
      const game = this;
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.resizeObserver?.disconnect();
      this.unsubscribeAutoSave?.();
    }
  };
  var app = new NeonGridGame();
  void app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvbWF0aC50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy9zdGFnZVJlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeE5hbWUgPVxuICB8ICdjbGljaydcbiAgfCAnYWRkJ1xuICB8ICdyZW1vdmUnXG4gIHwgJ3NsaWRlJ1xuICB8ICdmbGlwJ1xuICB8ICdyb3RhdGUnXG4gIHwgJ3Jld2luZCdcbiAgfCAnbWlzcydcbiAgfCAnd2luJztcblxuY2xhc3MgU3RhZ2VBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ25lb25fZ3JpZF9jaG9yZW9ncmFwaHlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3ludGh3YXZlLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGFkZDogJ2Fzc2V0cy9hdWRpby9zZnhfYWRkLndhdicsXG4gICAgICByZW1vdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3JlbW92ZS53YXYnLFxuICAgICAgc2xpZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NsaWRlLndhdicsXG4gICAgICBmbGlwOiAnYXNzZXRzL2F1ZGlvL3NmeF9mbGlwLndhdicsXG4gICAgICByb3RhdGU6ICdhc3NldHMvYXVkaW8vc2Z4X3JvdGF0ZS53YXYnLFxuICAgICAgcmV3aW5kOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZXdpbmQud2F2JyxcbiAgICAgIG1pc3M6ICdhc3NldHMvYXVkaW8vc2Z4X21pc3Mud2F2JyxcbiAgICAgIHdpbjogJ2Fzc2V0cy9hdWRpby9zZnhfd2luLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoc2Z4OiBTZnhOYW1lLCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KHNmeCwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC44NSxcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjogc2Z4ID09PSAnY2xpY2snID8gMC4wMyA6IDAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3Qgc3RhZ2VBdWRpbyA9IG5ldyBTdGFnZUF1ZGlvKCk7XG4iLCAiaW1wb3J0IHR5cGUgeyBQb2ludCwgVHJhbnNmb3JtQ29tbWFuZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR1JJRF9NSU4gPSAtODtcbmV4cG9ydCBjb25zdCBHUklEX01BWCA9IDg7XG5cbmV4cG9ydCBmdW5jdGlvbiBhcHBseVBvaW50VHJhbnNmb3JtKHA6IFBvaW50LCBjbWQ6IFRyYW5zZm9ybUNvbW1hbmQpOiBQb2ludCB7XG4gIHN3aXRjaCAoY21kLnR5cGUpIHtcbiAgICBjYXNlICd0cmFuc2xhdGUnOlxuICAgICAgcmV0dXJuIHsgeDogcC54ICsgY21kLmR4LCB5OiBwLnkgKyBjbWQuZHkgfTtcbiAgICBjYXNlICdyZWZsZWN0JzpcbiAgICAgIGlmIChjbWQuYXhpcyA9PT0gJ3gnKSB7XG4gICAgICAgIHJldHVybiB7IHg6IHAueCwgeTogLXAueSB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHsgeDogLXAueCwgeTogcC55IH07XG4gICAgY2FzZSAncm90YXRlJzpcbiAgICAgIGlmIChjbWQuYW5nbGUgPT09IDkwKSB7XG4gICAgICAgIC8vIDkwXHUwMEIwIENDVyBhYm91dCBvcmlnaW46ICh4LCB5KSAtPiAoLXksIHgpXG4gICAgICAgIHJldHVybiB7IHg6IC1wLnksIHk6IHAueCB9O1xuICAgICAgfVxuICAgICAgaWYgKGNtZC5hbmdsZSA9PT0gLTkwKSB7XG4gICAgICAgIC8vIDkwXHUwMEIwIENXIGFib3V0IG9yaWdpbjogKHgsIHkpIC0+ICh5LCAteClcbiAgICAgICAgcmV0dXJuIHsgeDogcC55LCB5OiAtcC54IH07XG4gICAgICB9XG4gICAgICAvLyAxODBcdTAwQjAgYWJvdXQgb3JpZ2luOiAoeCwgeSkgLT4gKC14LCAteSlcbiAgICAgIHJldHVybiB7IHg6IC1wLngsIHk6IC1wLnkgfTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gYXBwbHlQb2x5Z29uVHJhbnNmb3JtKHZlcnRpY2VzOiBQb2ludFtdLCBjbWQ6IFRyYW5zZm9ybUNvbW1hbmQpOiBQb2ludFtdIHtcbiAgcmV0dXJuIHZlcnRpY2VzLm1hcCgocCkgPT4gYXBwbHlQb2ludFRyYW5zZm9ybShwLCBjbWQpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFwcGx5U2VxdWVuY2UodmVydGljZXM6IFBvaW50W10sIGNvbW1hbmRzOiBUcmFuc2Zvcm1Db21tYW5kW10pOiBQb2ludFtdIHtcbiAgbGV0IGN1cnJlbnQgPSB2ZXJ0aWNlcy5tYXAoKHApID0+ICh7IHg6IHAueCwgeTogcC55IH0pKTtcbiAgZm9yIChjb25zdCBjbWQgb2YgY29tbWFuZHMpIHtcbiAgICBjdXJyZW50ID0gYXBwbHlQb2x5Z29uVHJhbnNmb3JtKGN1cnJlbnQsIGNtZCk7XG4gIH1cbiAgcmV0dXJuIGN1cnJlbnQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBlYXNlSW5PdXRDdWJpYyh0OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdCkpO1xuICByZXR1cm4gYyA8IDAuNSA/IDQgKiBjICogYyAqIGMgOiAxIC0gTWF0aC5wb3coLTIgKiBjICsgMiwgMykgLyAyO1xufVxuXG4vKipcbiAqIEludGVycG9sYXRlcyBhIHNpbmdsZSByaWdpZCBtb3Rpb24gc3RlcCBmcm9tIHN0YXJ0VmVydGljZXMgdXNpbmcgdCBpbiBbMCwgMV0uXG4gKiAtIFRyYW5zbGF0aW9uOiBsaW5lYXIgZGlzcGxhY2VtZW50IChleGFjdCBjb25ncnVlbmNlIGF0IGV2ZXJ5IGZyYW1lKVxuICogLSBSb3RhdGlvbjogZXhhY3QgY2lyY3VsYXIgYXJjIGFyb3VuZCBvcmlnaW4gKDAsIDApIChleGFjdCBjb25ncnVlbmNlIGF0IGV2ZXJ5IGZyYW1lKVxuICogLSBSZWZsZWN0aW9uOiBzbW9vdGggM0Qtc3R5bGUgZmxpcCBhY3Jvc3MgdGhlIG1pcnJvciBheGlzIHVzaW5nIGNvcyhwaSAqIHQpXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBpbnRlcnBvbGF0ZVRyYW5zZm9ybShcbiAgc3RhcnRWZXJ0aWNlczogUG9pbnRbXSxcbiAgY21kOiBUcmFuc2Zvcm1Db21tYW5kLFxuICByYXdUOiBudW1iZXJcbik6IFBvaW50W10ge1xuICBjb25zdCB0ID0gZWFzZUluT3V0Q3ViaWMocmF3VCk7XG4gIHN3aXRjaCAoY21kLnR5cGUpIHtcbiAgICBjYXNlICd0cmFuc2xhdGUnOlxuICAgICAgcmV0dXJuIHN0YXJ0VmVydGljZXMubWFwKChwKSA9PiAoe1xuICAgICAgICB4OiBwLnggKyBjbWQuZHggKiB0LFxuICAgICAgICB5OiBwLnkgKyBjbWQuZHkgKiB0LFxuICAgICAgfSkpO1xuICAgIGNhc2UgJ3JlZmxlY3QnOiB7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGguY29zKE1hdGguUEkgKiB0KTsgLy8gMSAtPiAwIC0+IC0xXG4gICAgICBpZiAoY21kLmF4aXMgPT09ICd4Jykge1xuICAgICAgICByZXR1cm4gc3RhcnRWZXJ0aWNlcy5tYXAoKHApID0+ICh7XG4gICAgICAgICAgeDogcC54LFxuICAgICAgICAgIHk6IHAueSAqIHNjYWxlLFxuICAgICAgICB9KSk7XG4gICAgICB9XG4gICAgICByZXR1cm4gc3RhcnRWZXJ0aWNlcy5tYXAoKHApID0+ICh7XG4gICAgICAgIHg6IHAueCAqIHNjYWxlLFxuICAgICAgICB5OiBwLnksXG4gICAgICB9KSk7XG4gICAgfVxuICAgIGNhc2UgJ3JvdGF0ZSc6IHtcbiAgICAgIGNvbnN0IHJhZCA9IChjbWQuYW5nbGUgKiBNYXRoLlBJKSAvIDE4MCAqIHQ7XG4gICAgICBjb25zdCBjb3MgPSBNYXRoLmNvcyhyYWQpO1xuICAgICAgY29uc3Qgc2luID0gTWF0aC5zaW4ocmFkKTtcbiAgICAgIHJldHVybiBzdGFydFZlcnRpY2VzLm1hcCgocCkgPT4gKHtcbiAgICAgICAgeDogcC54ICogY29zIC0gcC55ICogc2luLFxuICAgICAgICB5OiBwLnggKiBzaW4gKyBwLnkgKiBjb3MsXG4gICAgICB9KSk7XG4gICAgfVxuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwb2x5Z29uc01hdGNoKGE6IFBvaW50W10sIGI6IFBvaW50W10pOiBib29sZWFuIHtcbiAgaWYgKGEubGVuZ3RoICE9PSBiLmxlbmd0aCkgcmV0dXJuIGZhbHNlO1xuICBjb25zdCBrZXkgPSAocDogUG9pbnQpID0+IGAke01hdGgucm91bmQocC54KX0sJHtNYXRoLnJvdW5kKHAueSl9YDtcbiAgY29uc3Qgc2V0QSA9IG5ldyBTZXQoYS5tYXAoa2V5KSk7XG4gIGlmIChzZXRBLnNpemUgIT09IGEubGVuZ3RoKSByZXR1cm4gZmFsc2U7XG4gIGZvciAoY29uc3QgcCBvZiBiKSB7XG4gICAgaWYgKCFzZXRBLmhhcyhrZXkocCkpKSByZXR1cm4gZmFsc2U7XG4gIH1cbiAgcmV0dXJuIHRydWU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDZW50cm9pZCh2ZXJ0aWNlczogUG9pbnRbXSk6IFBvaW50IHtcbiAgaWYgKHZlcnRpY2VzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIHsgeDogMCwgeTogMCB9O1xuICBsZXQgc3ggPSAwO1xuICBsZXQgc3kgPSAwO1xuICBmb3IgKGNvbnN0IHAgb2YgdmVydGljZXMpIHtcbiAgICBzeCArPSBwLng7XG4gICAgc3kgKz0gcC55O1xuICB9XG4gIHJldHVybiB7IHg6IHN4IC8gdmVydGljZXMubGVuZ3RoLCB5OiBzeSAvIHZlcnRpY2VzLmxlbmd0aCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U2lnbmVkKG46IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChuID4gMCkgcmV0dXJuIGArICR7bn1gO1xuICBpZiAobiA8IDApIHJldHVybiBgLSAke01hdGguYWJzKG4pfWA7XG4gIHJldHVybiAnJztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdENvbW1hbmRMYWJlbChjbWQ6IFRyYW5zZm9ybUNvbW1hbmQpOiBzdHJpbmcge1xuICBzd2l0Y2ggKGNtZC50eXBlKSB7XG4gICAgY2FzZSAndHJhbnNsYXRlJzoge1xuICAgICAgY29uc3QgeEV4cHIgPSBjbWQuZHggPT09IDAgPyAneCcgOiBgeCAke2Zvcm1hdFNpZ25lZChjbWQuZHgpfWA7XG4gICAgICBjb25zdCB5RXhwciA9IGNtZC5keSA9PT0gMCA/ICd5JyA6IGB5ICR7Zm9ybWF0U2lnbmVkKGNtZC5keSl9YDtcbiAgICAgIHJldHVybiBgKHgsIHkpIFx1MjE5MiAoJHt4RXhwcn0sICR7eUV4cHJ9KWA7XG4gICAgfVxuICAgIGNhc2UgJ3JlZmxlY3QnOlxuICAgICAgcmV0dXJuIGNtZC5heGlzID09PSAneCcgPyAnUmVmbGVjdCBvdmVyIHgtYXhpcycgOiAnUmVmbGVjdCBvdmVyIHktYXhpcyc7XG4gICAgY2FzZSAncm90YXRlJzpcbiAgICAgIGlmIChjbWQuYW5nbGUgPT09IDkwKSByZXR1cm4gJ1JvdGF0ZSA5MFx1MDBCMCBDQ1cnO1xuICAgICAgaWYgKGNtZC5hbmdsZSA9PT0gLTkwKSByZXR1cm4gJ1JvdGF0ZSA5MFx1MDBCMCBDVyc7XG4gICAgICByZXR1cm4gJ1JvdGF0ZSAxODBcdTAwQjAnO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDb21tYW5kU2hvcnRUYWcoY21kOiBUcmFuc2Zvcm1Db21tYW5kKTogc3RyaW5nIHtcbiAgc3dpdGNoIChjbWQudHlwZSkge1xuICAgIGNhc2UgJ3RyYW5zbGF0ZSc6XG4gICAgICByZXR1cm4gJ1NMSURFJztcbiAgICBjYXNlICdyZWZsZWN0JzpcbiAgICAgIHJldHVybiAnRkxJUCc7XG4gICAgY2FzZSAncm90YXRlJzpcbiAgICAgIHJldHVybiAnVFVSTic7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldENvbW1hbmRBY2NlbnRDb2xvcihjbWQ6IFRyYW5zZm9ybUNvbW1hbmQpOiBzdHJpbmcge1xuICBzd2l0Y2ggKGNtZC50eXBlKSB7XG4gICAgY2FzZSAndHJhbnNsYXRlJzpcbiAgICAgIHJldHVybiAnIzAwZjVmZic7XG4gICAgY2FzZSAncmVmbGVjdCc6XG4gICAgICByZXR1cm4gJyNmZjJiZDYnO1xuICAgIGNhc2UgJ3JvdGF0ZSc6XG4gICAgICByZXR1cm4gJyNmZmQxNjYnO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgYXBwbHlTZXF1ZW5jZSB9IGZyb20gJy4vbWF0aCc7XG5pbXBvcnQgdHlwZSB7IExldmVsRGVmLCBQb2ludCwgVHJhbnNmb3JtQ29tbWFuZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBtYWtlTGV2ZWwoXG4gIGlkOiBudW1iZXIsXG4gIG5hbWU6IHN0cmluZyxcbiAgc3VidGl0bGU6IHN0cmluZyxcbiAgYnVkZ2V0OiBudW1iZXIsXG4gIHN0YXJ0OiBQb2ludFtdLFxuICBzb2x1dGlvbjogVHJhbnNmb3JtQ29tbWFuZFtdLFxuICBoaW50OiBzdHJpbmdcbik6IExldmVsRGVmIHtcbiAgcmV0dXJuIHtcbiAgICBpZCxcbiAgICBuYW1lLFxuICAgIHN1YnRpdGxlLFxuICAgIGJ1ZGdldCxcbiAgICBzdGFydCxcbiAgICB0YXJnZXQ6IGFwcGx5U2VxdWVuY2Uoc3RhcnQsIHNvbHV0aW9uKSxcbiAgICBzb2x1dGlvbixcbiAgICBoaW50LFxuICB9O1xufVxuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICBtYWtlTGV2ZWwoXG4gICAgMSxcbiAgICAnT3BlbmluZyBTbGlkZScsXG4gICAgJ1NpbmdsZSBUcmFuc2xhdGlvbicsXG4gICAgMSxcbiAgICBbXG4gICAgICB7IHg6IC02LCB5OiAtMyB9LFxuICAgICAgeyB4OiAtMiwgeTogLTMgfSxcbiAgICAgIHsgeDogLTUsIHk6IDAgfSxcbiAgICBdLFxuICAgIFt7IHR5cGU6ICd0cmFuc2xhdGUnLCBkeDogNywgZHk6IDUgfV0sXG4gICAgJ0NvbXBhcmUgdmVydGV4IEEgYXQgKC02LCAtMykgd2l0aCBpdHMgdGFyZ2V0IGNvcm5lciBhdCAoMSwgMik6IHNsaWRlICs3IGluIHggYW5kICs1IGluIHkuJ1xuICApLFxuICBtYWtlTGV2ZWwoXG4gICAgMixcbiAgICAnTWlycm9yIFN0YWdlJyxcbiAgICAnUmVmbGVjdGlvbiBvdmVyIFktQXhpcycsXG4gICAgMSxcbiAgICBbXG4gICAgICB7IHg6IC02LCB5OiAxIH0sXG4gICAgICB7IHg6IC0zLCB5OiAxIH0sXG4gICAgICB7IHg6IC0zLCB5OiAzIH0sXG4gICAgICB7IHg6IC01LCB5OiAzIH0sXG4gICAgICB7IHg6IC01LCB5OiA2IH0sXG4gICAgICB7IHg6IC02LCB5OiA2IH0sXG4gICAgXSxcbiAgICBbeyB0eXBlOiAncmVmbGVjdCcsIGF4aXM6ICd5JyB9XSxcbiAgICAnVGhlIEwtZnJhbWUgZmFjZXMgdGhlIG9wcG9zaXRlIGRpcmVjdGlvbiBhY3Jvc3MgdGhlIHZlcnRpY2FsIGF4aXMuIFRyeSBSZWZsZWN0IG92ZXIgeS1heGlzLidcbiAgKSxcbiAgbWFrZUxldmVsKFxuICAgIDMsXG4gICAgJ1F1YXJ0ZXIgU3BpbicsXG4gICAgJzkwXHUwMEIwIENDVyBSb3RhdGlvbicsXG4gICAgMSxcbiAgICBbXG4gICAgICB7IHg6IDIsIHk6IDEgfSxcbiAgICAgIHsgeDogNiwgeTogMSB9LFxuICAgICAgeyB4OiA2LCB5OiAzIH0sXG4gICAgICB7IHg6IDMsIHk6IDQgfSxcbiAgICBdLFxuICAgIFt7IHR5cGU6ICdyb3RhdGUnLCBhbmdsZTogOTAgfV0sXG4gICAgJ0EgOTBcdTAwQjAgQ0NXIHR1cm4gYWJvdXQgdGhlIG9yaWdpbiBtYXBzICh4LCB5KSBcdTIxOTIgKC15LCB4KSwgc3dpbmdpbmcgUXVhZHJhbnQgSSBpbnRvIFF1YWRyYW50IElJLidcbiAgKSxcbiAgbWFrZUxldmVsKFxuICAgIDQsXG4gICAgJ0ZsaXAgJiBHbGlkZScsXG4gICAgJzItU3RlcCBSZWZsZWN0aW9uICsgU2xpZGUnLFxuICAgIDIsXG4gICAgW1xuICAgICAgeyB4OiAtNiwgeTogMiB9LFxuICAgICAgeyB4OiAtMiwgeTogMiB9LFxuICAgICAgeyB4OiAtNSwgeTogNiB9LFxuICAgIF0sXG4gICAgW1xuICAgICAgeyB0eXBlOiAncmVmbGVjdCcsIGF4aXM6ICd4JyB9LFxuICAgICAgeyB0eXBlOiAndHJhbnNsYXRlJywgZHg6IDcsIGR5OiAxIH0sXG4gICAgXSxcbiAgICAnRmlyc3QgZmxpcCB1cHNpZGUtZG93biBhY3Jvc3MgdGhlIHgtYXhpcywgdGhlbiBzbGlkZSByaWdodCBpbnRvIFF1YWRyYW50IElWLidcbiAgKSxcbiAgbWFrZUxldmVsKFxuICAgIDUsXG4gICAgJ09yaWdpbiBIYWxmLVR1cm4nLFxuICAgICcyLVN0ZXAgMTgwXHUwMEIwIFR1cm4gKyBTbGlkZScsXG4gICAgMixcbiAgICBbXG4gICAgICB7IHg6IDIsIHk6IDIgfSxcbiAgICAgIHsgeDogNiwgeTogMiB9LFxuICAgICAgeyB4OiA2LCB5OiA0IH0sXG4gICAgICB7IHg6IDQsIHk6IDQgfSxcbiAgICAgIHsgeDogNCwgeTogNiB9LFxuICAgICAgeyB4OiAyLCB5OiA2IH0sXG4gICAgXSxcbiAgICBbXG4gICAgICB7IHR5cGU6ICdyb3RhdGUnLCBhbmdsZTogMTgwIH0sXG4gICAgICB7IHR5cGU6ICd0cmFuc2xhdGUnLCBkeDogMiwgZHk6IDcgfSxcbiAgICBdLFxuICAgICdTcGluIDE4MFx1MDBCMCBhYm91dCB0aGUgb3JpZ2luIHNvIHRoZSBMLWZyYW1lIHBvaW50cyB1cHNpZGUtZG93biwgdGhlbiB0cmFuc2xhdGUgdXAgdG8gZG9jay4nXG4gICksXG4gIG1ha2VMZXZlbChcbiAgICA2LFxuICAgICdDbG9ja3dpc2UgRW5jb3JlJyxcbiAgICAnMi1TdGVwIDkwXHUwMEIwIENXICsgUmVmbGVjdGlvbicsXG4gICAgMixcbiAgICBbXG4gICAgICB7IHg6IC01LCB5OiAyIH0sXG4gICAgICB7IHg6IC0xLCB5OiAzIH0sXG4gICAgICB7IHg6IC0yLCB5OiA2IH0sXG4gICAgICB7IHg6IC00LCB5OiA1IH0sXG4gICAgXSxcbiAgICBbXG4gICAgICB7IHR5cGU6ICdyb3RhdGUnLCBhbmdsZTogLTkwIH0sXG4gICAgICB7IHR5cGU6ICdyZWZsZWN0JywgYXhpczogJ3knIH0sXG4gICAgXSxcbiAgICAnUm90YXRlIDkwXHUwMEIwIENXIGludG8gUXVhZHJhbnQgSSwgdGhlbiByZWZsZWN0IGFjcm9zcyB0aGUgeS1heGlzIGJhY2sgaW50byBRdWFkcmFudCBJSS4nXG4gICksXG4gIG1ha2VMZXZlbChcbiAgICA3LFxuICAgICdUcmlwbGUgU3BvdGxpZ2h0JyxcbiAgICAnMy1TdGVwIFNsaWRlICsgVHVybiArIEZsaXAnLFxuICAgIDMsXG4gICAgW1xuICAgICAgeyB4OiAtNiwgeTogLTUgfSxcbiAgICAgIHsgeDogLTMsIHk6IC01IH0sXG4gICAgICB7IHg6IC0zLCB5OiAtNCB9LFxuICAgICAgeyB4OiAtNSwgeTogLTQgfSxcbiAgICAgIHsgeDogLTUsIHk6IC0xIH0sXG4gICAgICB7IHg6IC02LCB5OiAtMSB9LFxuICAgIF0sXG4gICAgW1xuICAgICAgeyB0eXBlOiAndHJhbnNsYXRlJywgZHg6IDcsIGR5OiA2IH0sXG4gICAgICB7IHR5cGU6ICdyb3RhdGUnLCBhbmdsZTogOTAgfSxcbiAgICAgIHsgdHlwZTogJ3JlZmxlY3QnLCBheGlzOiAneCcgfSxcbiAgICBdLFxuICAgICdTbGlkZSBpbnRvIFF1YWRyYW50IEkgKCs3LCArNiksIHJvdGF0ZSA5MFx1MDBCMCBDQ1csIHRoZW4gcmVmbGVjdCBhY3Jvc3MgdGhlIHgtYXhpcy4nXG4gICksXG4gIG1ha2VMZXZlbChcbiAgICA4LFxuICAgICdHcmFuZCBGaW5hbGUnLFxuICAgICczLVN0ZXAgRmxpcCArIFR1cm4gKyBTbGlkZScsXG4gICAgMyxcbiAgICBbXG4gICAgICB7IHg6IC02LCB5OiAxIH0sXG4gICAgICB7IHg6IC0yLCB5OiAxIH0sXG4gICAgICB7IHg6IC0zLCB5OiA0IH0sXG4gICAgICB7IHg6IC01LCB5OiA1IH0sXG4gICAgXSxcbiAgICBbXG4gICAgICB7IHR5cGU6ICdyZWZsZWN0JywgYXhpczogJ3knIH0sXG4gICAgICB7IHR5cGU6ICdyb3RhdGUnLCBhbmdsZTogLTkwIH0sXG4gICAgICB7IHR5cGU6ICd0cmFuc2xhdGUnLCBkeDogLTYsIGR5OiA4IH0sXG4gICAgXSxcbiAgICAnUmVmbGVjdCBvdmVyIHRoZSB5LWF4aXMsIHR1cm4gOTBcdTAwQjAgQ1cgaW50byBRdWFkcmFudCBJViwgdGhlbiBzbGlkZSAoLTYsICs4KSB0byB0aGUgZmluYWxlLidcbiAgKSxcbl07XG4iLCAiaW1wb3J0IHsgR1JJRF9NQVgsIEdSSURfTUlOLCBnZXRDZW50cm9pZCwgZ2V0Q29tbWFuZEFjY2VudENvbG9yIH0gZnJvbSAnLi9tYXRoJztcbmltcG9ydCB0eXBlIHtcbiAgUGxheWJhY2tTdGF0dXMsXG4gIFBvaW50LFxuICBTcGFya1BhcnRpY2xlLFxuICBTdGVwR2hvc3QsXG4gIFRyYWlsR2hvc3QsXG4gIFRyYW5zZm9ybUNvbW1hbmQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlclN0YXRlIHtcbiAgdGltZTogbnVtYmVyO1xuICBhY3RpdmVWZXJ0aWNlczogUG9pbnRbXTtcbiAgdGFyZ2V0VmVydGljZXM6IFBvaW50W107XG4gIHN0ZXBHaG9zdHM6IFN0ZXBHaG9zdFtdO1xuICB0cmFpbEdob3N0czogVHJhaWxHaG9zdFtdO1xuICBzcGFya3M6IFNwYXJrUGFydGljbGVbXTtcbiAgc3RhdHVzOiBQbGF5YmFja1N0YXR1cztcbiAgYWN0aXZlQ29tbWFuZDogVHJhbnNmb3JtQ29tbWFuZCB8IG51bGw7XG4gIHN0ZXBTdGFydFZlcnRpY2VzOiBQb2ludFtdIHwgbnVsbDtcbiAgc3RlcEVuZFZlcnRpY2VzOiBQb2ludFtdIHwgbnVsbDtcbiAgc3RlcFByb2dyZXNzOiBudW1iZXI7XG4gIHdpblRpbWVyOiBudW1iZXI7XG4gIG1pc3NUaW1lcjogbnVtYmVyO1xuICBob3ZlcmVkR3JpZFBvaW50OiBQb2ludCB8IG51bGw7XG4gIGhvdmVyZWRBY3RpdmVWZXJ0ZXg6IG51bWJlciB8IG51bGw7XG4gIGhvdmVyZWRUYXJnZXRWZXJ0ZXg6IG51bWJlciB8IG51bGw7XG4gIHNob3dBbGxUYXJnZXRDb29yZHM6IGJvb2xlYW47XG4gIGlzVGl0bGVEZW1vOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgU3RhZ2VSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDYwMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA2MDA7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICAvLyBHcmlkIHBpeGVsIGdlb21ldHJ5XG4gIHByaXZhdGUgb3JpZ2luWCA9IDMwMDtcbiAgcHJpdmF0ZSBvcmlnaW5ZID0gMzAwO1xuICBwcml2YXRlIGNlbGxTaXplID0gMzA7XG4gIHByaXZhdGUgZ3JpZExlZnQgPSA2MDtcbiAgcHJpdmF0ZSBncmlkVG9wID0gNjA7XG4gIHByaXZhdGUgZ3JpZFNpemUgPSA0ODA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICB9XG5cbiAgcmVzaXplKGNzc1dpZHRoOiBudW1iZXIsIGNzc0hlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDI0MCwgTWF0aC5mbG9vcihjc3NXaWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIE1hdGguZmxvb3IoY3NzSGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gdztcbiAgICB0aGlzLmhlaWdodCA9IGg7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7d31weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7aH1weGA7XG5cbiAgICAvLyBGaXQgYSBzcXVhcmUgMTZ4MTYgY29vcmRpbmF0ZSBncmlkIHdpdGggY29tZm9ydGFibGUgYXhpcyBsYWJlbCBwYWRkaW5nXG4gICAgY29uc3QgcGFkID0gTWF0aC5tYXgoMjYsIE1hdGgubWluKDQ0LCBNYXRoLm1pbih3LCBoKSAqIDAuMDY1KSk7XG4gICAgY29uc3QgYXZhaWwgPSBNYXRoLm1heCgxNjAsIE1hdGgubWluKHcsIGgpIC0gcGFkICogMik7XG4gICAgdGhpcy5jZWxsU2l6ZSA9IGF2YWlsIC8gKEdSSURfTUFYIC0gR1JJRF9NSU4pO1xuICAgIHRoaXMuZ3JpZFNpemUgPSB0aGlzLmNlbGxTaXplICogKEdSSURfTUFYIC0gR1JJRF9NSU4pO1xuICAgIHRoaXMuZ3JpZExlZnQgPSAodyAtIHRoaXMuZ3JpZFNpemUpICogMC41O1xuICAgIHRoaXMuZ3JpZFRvcCA9IChoIC0gdGhpcy5ncmlkU2l6ZSkgKiAwLjU7XG4gICAgdGhpcy5vcmlnaW5YID0gdGhpcy5ncmlkTGVmdCArICgwIC0gR1JJRF9NSU4pICogdGhpcy5jZWxsU2l6ZTtcbiAgICB0aGlzLm9yaWdpblkgPSB0aGlzLmdyaWRUb3AgKyAoR1JJRF9NQVggLSAwKSAqIHRoaXMuY2VsbFNpemU7XG4gIH1cblxuICBncmlkVG9TY3JlZW4ocDogUG9pbnQpOiBQb2ludCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMub3JpZ2luWCArIHAueCAqIHRoaXMuY2VsbFNpemUsXG4gICAgICB5OiB0aGlzLm9yaWdpblkgLSBwLnkgKiB0aGlzLmNlbGxTaXplLFxuICAgIH07XG4gIH1cblxuICBzY3JlZW5Ub0dyaWQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBQb2ludCB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IGd4ID0gTWF0aC5yb3VuZCgoeCAtIHRoaXMub3JpZ2luWCkgLyB0aGlzLmNlbGxTaXplKTtcbiAgICBjb25zdCBneSA9IE1hdGgucm91bmQoKHRoaXMub3JpZ2luWSAtIHkpIC8gdGhpcy5jZWxsU2l6ZSk7XG4gICAgaWYgKGd4IDwgR1JJRF9NSU4gfHwgZ3ggPiBHUklEX01BWCB8fCBneSA8IEdSSURfTUlOIHx8IGd5ID4gR1JJRF9NQVgpIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICByZXR1cm4geyB4OiBneCwgeTogZ3kgfTtcbiAgfVxuXG4gIGZpbmROZWFyZXN0VmVydGV4KFxuICAgIGNsaWVudFg6IG51bWJlcixcbiAgICBjbGllbnRZOiBudW1iZXIsXG4gICAgdmVydGljZXM6IFBvaW50W10sXG4gICAgbWF4RGlzdFB4ID0gMjJcbiAgKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBweSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBsZXQgYmVzdElkeDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REID0gbWF4RGlzdFB4ICogbWF4RGlzdFB4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdmVydGljZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5ncmlkVG9TY3JlZW4odmVydGljZXNbaV0pO1xuICAgICAgY29uc3QgZHggPSBzcC54IC0gcHg7XG4gICAgICBjb25zdCBkeSA9IHNwLnkgLSBweTtcbiAgICAgIGNvbnN0IGQyID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICBpZiAoZDIgPD0gYmVzdEQpIHtcbiAgICAgICAgYmVzdEQgPSBkMjtcbiAgICAgICAgYmVzdElkeCA9IGk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0SWR4O1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICAvLyBTdWJ0bGUgY2FtZXJhIHNoYWtlIG9uIG1pc3NcbiAgICBpZiAoc3RhdGUubWlzc1RpbWVyID4gMCkge1xuICAgICAgY29uc3QgbWFnID0gTWF0aC5taW4oMSwgc3RhdGUubWlzc1RpbWVyIC8gMC4zNSkgKiA1O1xuICAgICAgY29uc3Qgc3ggPSBNYXRoLnNpbihzdGF0ZS50aW1lICogNjUpICogbWFnO1xuICAgICAgY29uc3Qgc3kgPSBNYXRoLmNvcyhzdGF0ZS50aW1lICogNTUpICogbWFnICogMC42O1xuICAgICAgY3R4LnRyYW5zbGF0ZShzeCwgc3kpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgc3RhdGUudGltZSk7XG4gICAgdGhpcy5kcmF3Rmxvb3JUaWxlcyhjdHgsIHN0YXRlLnRpbWUpO1xuICAgIHRoaXMuZHJhd0dyaWRBbmRBeGVzKGN0eCwgc3RhdGUudGltZSk7XG5cbiAgICAvLyBBY3RpdmUgdHJhbnNmb3JtYXRpb24gZ3VpZGUgKG1pcnJvciBheGlzLCByb3RhdGlvbiBhcmNzLCB0cmFuc2xhdGlvbiBhcnJvdylcbiAgICBpZiAoc3RhdGUuc3RhdHVzID09PSAncGxheWluZycgJiYgc3RhdGUuYWN0aXZlQ29tbWFuZCAmJiBzdGF0ZS5zdGVwU3RhcnRWZXJ0aWNlcyAmJiBzdGF0ZS5zdGVwRW5kVmVydGljZXMpIHtcbiAgICAgIHRoaXMuZHJhd1RyYW5zZm9ybUd1aWRlKFxuICAgICAgICBjdHgsXG4gICAgICAgIHN0YXRlLmFjdGl2ZUNvbW1hbmQsXG4gICAgICAgIHN0YXRlLnN0ZXBTdGFydFZlcnRpY2VzLFxuICAgICAgICBzdGF0ZS5zdGVwRW5kVmVydGljZXMsXG4gICAgICAgIHN0YXRlLnRpbWVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IHNpbGhvdWV0dGVcbiAgICB0aGlzLmRyYXdUYXJnZXRQb2x5Z29uKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gUGVyc2lzdGVudCBpbnRlcm1lZGlhdGUgc3RlcCBnaG9zdHNcbiAgICBmb3IgKGNvbnN0IGdob3N0IG9mIHN0YXRlLnN0ZXBHaG9zdHMpIHtcbiAgICAgIHRoaXMuZHJhd1N0ZXBHaG9zdChjdHgsIGdob3N0KTtcbiAgICB9XG5cbiAgICAvLyBGYWRpbmcgbW90aW9uIHRyYWlsIGdob3N0c1xuICAgIGZvciAoY29uc3QgdHJhaWwgb2Ygc3RhdGUudHJhaWxHaG9zdHMpIHtcbiAgICAgIHRoaXMuZHJhd1RyYWlsR2hvc3QoY3R4LCB0cmFpbCk7XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIGxpZ2h0LXBvbHlnb25cbiAgICB0aGlzLmRyYXdBY3RpdmVQb2x5Z29uKGN0eCwgc3RhdGUpO1xuXG4gICAgLy8gSG92ZXJlZCBncmlkIGNyb3NzaGFpciByZWFkb3V0ICh3aGVuIG5vdCBob3ZlcmluZyBhIHZlcnRleClcbiAgICBpZiAoXG4gICAgICAhc3RhdGUuaXNUaXRsZURlbW8gJiZcbiAgICAgIHN0YXRlLmhvdmVyZWRHcmlkUG9pbnQgJiZcbiAgICAgIHN0YXRlLmhvdmVyZWRBY3RpdmVWZXJ0ZXggPT09IG51bGwgJiZcbiAgICAgIHN0YXRlLmhvdmVyZWRUYXJnZXRWZXJ0ZXggPT09IG51bGxcbiAgICApIHtcbiAgICAgIHRoaXMuZHJhd0hvdmVyR3JpZEN1cnNvcihjdHgsIHN0YXRlLmhvdmVyZWRHcmlkUG9pbnQpO1xuICAgIH1cblxuICAgIC8vIFN0YWdlIHNwb3RsaWdodCBjZWxlYnJhdGlvbiBiZWFtcyArIHNwYXJrcyBvbiB3aW5cbiAgICBpZiAoc3RhdGUuc3RhdHVzID09PSAnd29uJyB8fCBzdGF0ZS53aW5UaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZHJhd1dpblNwb3RsaWdodHMoY3R4LCBzdGF0ZS5hY3RpdmVWZXJ0aWNlcywgc3RhdGUudGltZSwgc3RhdGUud2luVGltZXIpO1xuICAgIH1cbiAgICBpZiAoc3RhdGUuc3BhcmtzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZHJhd1NwYXJrcyhjdHgsIHN0YXRlLnNwYXJrcyk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tkcm9wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy5vcmlnaW5YLFxuICAgICAgdGhpcy5vcmlnaW5ZLFxuICAgICAgdGhpcy5ncmlkU2l6ZSAqIDAuMDgsXG4gICAgICB0aGlzLm9yaWdpblgsXG4gICAgICB0aGlzLm9yaWdpblksXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjc4XG4gICAgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnIzEwMTUzMScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjMDkwYzFkJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNDA1MGQnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGFtYmllbnQgc3RhZ2UgZ2xvdyBwdWxzZSBiZWhpbmQgdGhlIGZsb29yXG4gICAgY29uc3QgcHVsc2UgPSAwLjA2ICsgMC4wMyAqIE1hdGguc2luKHRpbWUgKiAyLjIpO1xuICAgIGNvbnN0IGdsb3cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLm9yaWdpblgsXG4gICAgICB0aGlzLm9yaWdpblksXG4gICAgICAxMCxcbiAgICAgIHRoaXMub3JpZ2luWCxcbiAgICAgIHRoaXMub3JpZ2luWSxcbiAgICAgIHRoaXMuZ3JpZFNpemUgKiAwLjY1XG4gICAgKTtcbiAgICBnbG93LmFkZENvbG9yU3RvcCgwLCBgcmdiYSgwLCAyNDUsIDI1NSwgJHtwdWxzZX0pYCk7XG4gICAgZ2xvdy5hZGRDb2xvclN0b3AoMC42LCBgcmdiYSgyNTUsIDQzLCAyMTQsICR7cHVsc2UgKiAwLjQ1fSlgKTtcbiAgICBnbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLCAwLCAwLCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbG9vclRpbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTdGFnZSBmbG9vciBiYXNlIHBsYXRlXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoOCwgMTIsIDI4LCAwLjg1KSc7XG4gICAgY3R4LmZpbGxSZWN0KHRoaXMuZ3JpZExlZnQsIHRoaXMuZ3JpZFRvcCwgdGhpcy5ncmlkU2l6ZSwgdGhpcy5ncmlkU2l6ZSk7XG5cbiAgICAvLyBTdWJ0bGUgbmVvbiBkYW5jZS1mbG9vciBjaGVja2VyYm9hcmQgdGlsZXMgd2l0aCBnZW50bGUgaGFybW9uaWMgc2hpbW1lclxuICAgIGNvbnN0IGJlYXQgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aW1lICogMy44KTtcbiAgICBmb3IgKGxldCBneCA9IEdSSURfTUlOOyBneCA8IEdSSURfTUFYOyBneCsrKSB7XG4gICAgICBmb3IgKGxldCBneSA9IEdSSURfTUlOOyBneSA8IEdSSURfTUFYOyBneSsrKSB7XG4gICAgICAgIGNvbnN0IGlzRXZlbiA9IChneCArIGd5KSAlIDIgPT09IDA7XG4gICAgICAgIGNvbnN0IHN4ID0gdGhpcy5vcmlnaW5YICsgZ3ggKiB0aGlzLmNlbGxTaXplO1xuICAgICAgICBjb25zdCBzeSA9IHRoaXMub3JpZ2luWSAtIChneSArIDEpICogdGhpcy5jZWxsU2l6ZTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZ3ggKyAwLjUsIGd5ICsgMC41KSAvIDExLjU7XG4gICAgICAgIGlmIChpc0V2ZW4pIHtcbiAgICAgICAgICBjb25zdCBhbHBoYSA9IDAuMDU1ICsgKDEgLSBkaXN0KSAqIDAuMDMgKiBiZWF0O1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSg2MCwgMTI1LCAyNTUsICR7YWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgICBjdHguZmlsbFJlY3Qoc3ggKyAxLCBzeSArIDEsIHRoaXMuY2VsbFNpemUgLSAyLCB0aGlzLmNlbGxTaXplIC0gMik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE4LCAyMiwgNDgsIDAuMjUpJztcbiAgICAgICAgICBjdHguZmlsbFJlY3Qoc3ggKyAxLCBzeSArIDEsIHRoaXMuY2VsbFNpemUgLSAyLCB0aGlzLmNlbGxTaXplIC0gMik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgcXVhZHJhbnQgd2F0ZXJtYXJrc1xuICAgIGNvbnN0IHFGb250ID0gTWF0aC5tYXgoMTMsIE1hdGguZmxvb3IodGhpcy5jZWxsU2l6ZSAqIDAuNjIpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtxRm9udH1weCBcIkF1ZGlvd2lkZVwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMjAsIDE4MCwgMjU1LCAwLjA5KSc7XG4gICAgY29uc3QgcU9mZnNldCA9IDYuMjtcbiAgICBjb25zdCBxdWFkczogW3N0cmluZywgbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gICAgICBbJ1EgSScsIHFPZmZzZXQsIHFPZmZzZXRdLFxuICAgICAgWydRIElJJywgLXFPZmZzZXQsIHFPZmZzZXRdLFxuICAgICAgWydRIElJSScsIC1xT2Zmc2V0LCAtcU9mZnNldF0sXG4gICAgICBbJ1EgSVYnLCBxT2Zmc2V0LCAtcU9mZnNldF0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtsYWJlbCwgcXgsIHF5XSBvZiBxdWFkcykge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLmdyaWRUb1NjcmVlbih7IHg6IHF4LCB5OiBxeSB9KTtcbiAgICAgIGN0eC5maWxsVGV4dChsYWJlbCwgcHQueCwgcHQueSk7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgbmVvbiBzdGFnZSBmcmFtZSBib3JkZXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAyNDUsIDI1NSwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZVJlY3QodGhpcy5ncmlkTGVmdCwgdGhpcy5ncmlkVG9wLCB0aGlzLmdyaWRTaXplLCB0aGlzLmdyaWRTaXplKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R3JpZEFuZEF4ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBHcmlkIGxpbmVzXG4gICAgZm9yIChsZXQgaSA9IEdSSURfTUlOOyBpIDw9IEdSSURfTUFYOyBpKyspIHtcbiAgICAgIGlmIChpID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBpICUgMiA9PT0gMDtcbiAgICAgIGNvbnN0IHZ4ID0gdGhpcy5vcmlnaW5YICsgaSAqIHRoaXMuY2VsbFNpemU7XG4gICAgICBjb25zdCBoeSA9IHRoaXMub3JpZ2luWSAtIGkgKiB0aGlzLmNlbGxTaXplO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc01ham9yXG4gICAgICAgID8gJ3JnYmEoMCwgMjQ1LCAyNTUsIDAuMTYpJ1xuICAgICAgICA6ICdyZ2JhKDExMCwgMTQwLCAyMTAsIDAuMDkpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc01ham9yID8gMSA6IDAuNzU7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odngsIHRoaXMuZ3JpZFRvcCk7XG4gICAgICBjdHgubGluZVRvKHZ4LCB0aGlzLmdyaWRUb3AgKyB0aGlzLmdyaWRTaXplKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh0aGlzLmdyaWRMZWZ0LCBoeSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMuZ3JpZExlZnQgKyB0aGlzLmdyaWRTaXplLCBoeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBYIGFuZCBZIGF4ZXNcbiAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgwLCAyNDUsIDI1NSwgMC42NSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQwLCAyNDUsIDI1NSwgMC44NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuXG4gICAgLy8gWC1heGlzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odGhpcy5ncmlkTGVmdCAtIDYsIHRoaXMub3JpZ2luWSk7XG4gICAgY3R4LmxpbmVUbyh0aGlzLmdyaWRMZWZ0ICsgdGhpcy5ncmlkU2l6ZSArIDYsIHRoaXMub3JpZ2luWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gWS1heGlzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odGhpcy5vcmlnaW5YLCB0aGlzLmdyaWRUb3AgLSA2KTtcbiAgICBjdHgubGluZVRvKHRoaXMub3JpZ2luWCwgdGhpcy5ncmlkVG9wICsgdGhpcy5ncmlkU2l6ZSArIDYpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIEF4aXMgYXJyb3doZWFkc1xuICAgIGNvbnN0IGFycm93ID0gNjtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM4Y2Y1ZmYnO1xuICAgIC8vICtYXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odGhpcy5ncmlkTGVmdCArIHRoaXMuZ3JpZFNpemUgKyAxMCwgdGhpcy5vcmlnaW5ZKTtcbiAgICBjdHgubGluZVRvKHRoaXMuZ3JpZExlZnQgKyB0aGlzLmdyaWRTaXplICsgMiwgdGhpcy5vcmlnaW5ZIC0gYXJyb3cgKiAwLjY1KTtcbiAgICBjdHgubGluZVRvKHRoaXMuZ3JpZExlZnQgKyB0aGlzLmdyaWRTaXplICsgMiwgdGhpcy5vcmlnaW5ZICsgYXJyb3cgKiAwLjY1KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICAvLyArWVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHRoaXMub3JpZ2luWCwgdGhpcy5ncmlkVG9wIC0gMTApO1xuICAgIGN0eC5saW5lVG8odGhpcy5vcmlnaW5YIC0gYXJyb3cgKiAwLjY1LCB0aGlzLmdyaWRUb3AgLSAyKTtcbiAgICBjdHgubGluZVRvKHRoaXMub3JpZ2luWCArIGFycm93ICogMC42NSwgdGhpcy5ncmlkVG9wIC0gMik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBBeGlzIGxldHRlciBsYWJlbHNcbiAgICBjb25zdCBheGlzTGFiZWxTaXplID0gTWF0aC5tYXgoMTEsIE1hdGgubWluKDE0LCBNYXRoLmZsb29yKHRoaXMuY2VsbFNpemUgKiAwLjQ0KSkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2F4aXNMYWJlbFNpemV9cHggXCJBdWRpb3dpZGVcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDBmNWZmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoJ1gnLCB0aGlzLmdyaWRMZWZ0ICsgdGhpcy5ncmlkU2l6ZSArIDEzLCB0aGlzLm9yaWdpblkpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KCdZJywgdGhpcy5vcmlnaW5YLCB0aGlzLmdyaWRUb3AgLSAxMik7XG5cbiAgICAvLyBUaWNrIG51bWJlcnMgYWxvbmcgb3V0ZXIgZWRnZXMgJiBheGVzXG4gICAgY29uc3QgdGlja0ZvbnQgPSBNYXRoLm1heCg5LCBNYXRoLm1pbigxMSwgTWF0aC5mbG9vcih0aGlzLmNlbGxTaXplICogMC4zNCkpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHt0aWNrRm9udH1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxODUsIDIxNSwgMjU1LCAwLjcyKSc7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuY2VsbFNpemUgPCAxOCA/IDQgOiAyO1xuICAgIGZvciAobGV0IGkgPSBHUklEX01JTjsgaSA8PSBHUklEX01BWDsgaSArPSBzdGVwKSB7XG4gICAgICBpZiAoaSA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCB2eCA9IHRoaXMub3JpZ2luWCArIGkgKiB0aGlzLmNlbGxTaXplO1xuICAgICAgY29uc3QgaHkgPSB0aGlzLm9yaWdpblkgLSBpICogdGhpcy5jZWxsU2l6ZTtcblxuICAgICAgLy8gWCB0aWNrcyBqdXN0IGJlbG93IFgtYXhpc1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyhpKSwgdngsIHRoaXMub3JpZ2luWSArIDUpO1xuXG4gICAgICAvLyBZIHRpY2tzIGp1c3QgbGVmdCBvZiBZLWF4aXNcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyhpKSwgdGhpcy5vcmlnaW5YIC0gNiwgaHkpO1xuICAgIH1cblxuICAgIC8vIEhpZ2hsaWdodGVkIE9yaWdpbiAoMCwgMCkgYmVhY29uXG4gICAgY29uc3QgcHVsc2VSID0gNSArIE1hdGguc2luKHRpbWUgKiA0LjUpICogMS42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRoaXMub3JpZ2luWCwgdGhpcy5vcmlnaW5ZLCBwdWxzZVIgKyAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyMDksIDEwMiwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModGhpcy5vcmlnaW5YLCB0aGlzLm9yaWdpblksIDMuOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZDE2Nic7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5mb250ID0gYDcwMCAke3RpY2tGb250fXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuOSknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoJygwLDApJywgdGhpcy5vcmlnaW5YIC0gNiwgdGhpcy5vcmlnaW5ZICsgNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHJhbnNmb3JtR3VpZGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY21kOiBUcmFuc2Zvcm1Db21tYW5kLFxuICAgIHN0YXJ0VmVydHM6IFBvaW50W10sXG4gICAgZW5kVmVydHM6IFBvaW50W10sXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKGNtZC50eXBlID09PSAndHJhbnNsYXRlJykge1xuICAgICAgY29uc3QgYzEgPSB0aGlzLmdyaWRUb1NjcmVlbihnZXRDZW50cm9pZChzdGFydFZlcnRzKSk7XG4gICAgICBjb25zdCBjMiA9IHRoaXMuZ3JpZFRvU2NyZWVuKGdldENlbnRyb2lkKGVuZFZlcnRzKSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAyNDUsIDI1NSwgMC43KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjMS54LCBjMS55KTtcbiAgICAgIGN0eC5saW5lVG8oYzIueCwgYzIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAvLyBBcnJvd2hlYWQgYXQgZGVzdGluYXRpb24gY2VudHJvaWRcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihjMi55IC0gYzEueSwgYzIueCAtIGMxLngpO1xuICAgICAgY29uc3QgbGVuID0gMTA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwMGY1ZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjMi54LCBjMi55KTtcbiAgICAgIGN0eC5saW5lVG8oYzIueCAtIGxlbiAqIE1hdGguY29zKGFuZ2xlIC0gMC40NSksIGMyLnkgLSBsZW4gKiBNYXRoLnNpbihhbmdsZSAtIDAuNDUpKTtcbiAgICAgIGN0eC5saW5lVG8oYzIueCAtIGxlbiAqIE1hdGguY29zKGFuZ2xlICsgMC40NSksIGMyLnkgLSBsZW4gKiBNYXRoLnNpbihhbmdsZSArIDAuNDUpKTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfSBlbHNlIGlmIChjbWQudHlwZSA9PT0gJ3JlZmxlY3QnKSB7XG4gICAgICBjb25zdCBnbG93ID0gMC43NSArIDAuMjUgKiBNYXRoLnNpbih0aW1lICogMTIpO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZjJiZDYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxODtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgNDMsIDIxNCwgJHtnbG93fSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGlmIChjbWQuYXhpcyA9PT0gJ3gnKSB7XG4gICAgICAgIGN0eC5tb3ZlVG8odGhpcy5ncmlkTGVmdCwgdGhpcy5vcmlnaW5ZKTtcbiAgICAgICAgY3R4LmxpbmVUbyh0aGlzLmdyaWRMZWZ0ICsgdGhpcy5ncmlkU2l6ZSwgdGhpcy5vcmlnaW5ZKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5tb3ZlVG8odGhpcy5vcmlnaW5YLCB0aGlzLmdyaWRUb3ApO1xuICAgICAgICBjdHgubGluZVRvKHRoaXMub3JpZ2luWCwgdGhpcy5ncmlkVG9wICsgdGhpcy5ncmlkU2l6ZSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgfSBlbHNlIGlmIChjbWQudHlwZSA9PT0gJ3JvdGF0ZScpIHtcbiAgICAgIC8vIEdsb3dpbmcgb3JpZ2luIHBpdm90ICsgb3JiaXQgYXJjcyBmb3IgZWFjaCB2ZXJ0ZXhcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMjA5LCAxMDIsIDAuMzIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGZvciAoY29uc3QgcCBvZiBzdGFydFZlcnRzKSB7XG4gICAgICAgIGNvbnN0IHNwID0gdGhpcy5ncmlkVG9TY3JlZW4ocCk7XG4gICAgICAgIGNvbnN0IHIgPSBNYXRoLmh5cG90KHNwLnggLSB0aGlzLm9yaWdpblgsIHNwLnkgLSB0aGlzLm9yaWdpblkpO1xuICAgICAgICBpZiAociA8IDIpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBzdGFydEFuZyA9IE1hdGguYXRhbjIoc3AueSAtIHRoaXMub3JpZ2luWSwgc3AueCAtIHRoaXMub3JpZ2luWCk7XG4gICAgICAgIC8vIENhbnZhcyBZIGlzIGludmVydGVkLCBzbyBDQ1cgbWF0aCBhbmdsZSA9IG5lZ2F0aXZlIGNhbnZhcyBhbmdsZVxuICAgICAgICBjb25zdCBlbmRBbmcgPSBzdGFydEFuZyAtIChjbWQuYW5nbGUgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICAgICAgY29uc3QgYW50aWNsb2Nrd2lzZSA9IGNtZC5hbmdsZSA+IDA7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh0aGlzLm9yaWdpblgsIHRoaXMub3JpZ2luWSwgciwgc3RhcnRBbmcsIGVuZEFuZywgYW50aWNsb2Nrd2lzZSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAgIC8vIFBpdm90IHB1bHNlIHJpbmdcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmZkMTY2JztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZDE2Nic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0aGlzLm9yaWdpblgsIHRoaXMub3JpZ2luWSwgMTEgKyBNYXRoLnNpbih0aW1lICogMTApICogMi41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUYXJnZXRQb2x5Z29uKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB2ZXJ0cyA9IHN0YXRlLnRhcmdldFZlcnRpY2VzO1xuICAgIGlmICh2ZXJ0cy5sZW5ndGggPCAzKSByZXR1cm47XG4gICAgY29uc3QgcHRzID0gdmVydHMubWFwKCh2KSA9PiB0aGlzLmdyaWRUb1NjcmVlbih2KSk7XG4gICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiAzLjYpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjdHgubGluZVRvKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODAsIDI1NSwgNTcsICR7KDAuMDkgKyAwLjA1ICogcHVsc2UpLnRvRml4ZWQoMyl9KWA7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDE4MCwgMjU1LCA1NywgMC43NSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTgwLCAyNTUsIDU3LCAkeygwLjcyICsgMC4yNSAqIHB1bHNlKS50b0ZpeGVkKDMpfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs3LCA1XSk7XG4gICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXN0YXRlLnRpbWUgKiAxODtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBEb2NraW5nIGNvcm5lciBiZWFjb25zXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSBwdHNbaV07XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzdGF0ZS5ob3ZlcmVkVGFyZ2V0VmVydGV4ID09PSBpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgaXNIb3ZlcmVkID8gNi41IDogNC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2I0ZmYzOSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNIb3ZlcmVkID8gMi40IDogMS42O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoaSA9PT0gMCkge1xuICAgICAgICAvLyBTdWJ0bGUgbGVhZGVyIGNvcm5lciByaW5nIHNvIG9yaWVudGF0aW9uIGlzIHJlYWRhYmxlXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwLngsIHAueSwgOC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE4MCwgMjU1LCA1NywgMC40NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IGxhYmVsIHBpbGwgb24gaG92ZXJlZCB2ZXJ0ZXggb3Igd2hlbiB0YXJnZXQgY29vcmRzIHRvZ2dsZWRcbiAgICBpZiAoIXN0YXRlLmlzVGl0bGVEZW1vKSB7XG4gICAgICBjb25zdCBjZW50cm9pZCA9IGdldENlbnRyb2lkKHZlcnRzKTtcbiAgICAgIGlmIChzdGF0ZS5ob3ZlcmVkVGFyZ2V0VmVydGV4ICE9PSBudWxsKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHN0YXRlLmhvdmVyZWRUYXJnZXRWZXJ0ZXg7XG4gICAgICAgIHRoaXMuZHJhd0Nvb3JkQmFkZ2UoXG4gICAgICAgICAgY3R4LFxuICAgICAgICAgIHZlcnRzW2lkeF0sXG4gICAgICAgICAgY2VudHJvaWQsXG4gICAgICAgICAgYCgke01hdGgucm91bmQodmVydHNbaWR4XS54KX0sICR7TWF0aC5yb3VuZCh2ZXJ0c1tpZHhdLnkpfSlgLFxuICAgICAgICAgICcjYjRmZjM5JyxcbiAgICAgICAgICAnIzBkMWEwNidcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuc2hvd0FsbFRhcmdldENvb3Jkcykge1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHZlcnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5kcmF3Q29vcmRCYWRnZShcbiAgICAgICAgICAgIGN0eCxcbiAgICAgICAgICAgIHZlcnRzW2ldLFxuICAgICAgICAgICAgY2VudHJvaWQsXG4gICAgICAgICAgICBgKCR7TWF0aC5yb3VuZCh2ZXJ0c1tpXS54KX0sICR7TWF0aC5yb3VuZCh2ZXJ0c1tpXS55KX0pYCxcbiAgICAgICAgICAgICcjYjRmZjM5JyxcbiAgICAgICAgICAgICcjMGQxYTA2J1xuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RlcEdob3N0KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBnaG9zdDogU3RlcEdob3N0KTogdm9pZCB7XG4gICAgY29uc3QgcHRzID0gZ2hvc3QudmVydGljZXMubWFwKCh2KSA9PiB0aGlzLmdyaWRUb1NjcmVlbih2KSk7XG4gICAgaWYgKHB0cy5sZW5ndGggPCAzKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjdHgubGluZVRvKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDQzLCAyMTQsIDAuMDgpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgNDMsIDIxNCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICBjb25zdCBjID0gdGhpcy5ncmlkVG9TY3JlZW4oZ2V0Q2VudHJvaWQoZ2hvc3QudmVydGljZXMpKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDE2MCwgMjM4LCAwLjgpJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChnaG9zdC5sYWJlbCwgYy54LCBjLnkpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUcmFpbEdob3N0KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0cmFpbDogVHJhaWxHaG9zdCk6IHZvaWQge1xuICAgIGNvbnN0IHB0cyA9IHRyYWlsLnZlcnRpY2VzLm1hcCgodikgPT4gdGhpcy5ncmlkVG9TY3JlZW4odikpO1xuICAgIGlmIChwdHMubGVuZ3RoIDwgMykgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMC42NSwgdHJhaWwuYWxwaGEpKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjdHgubGluZVRvKHB0c1tpXS54LCBwdHNbaV0ueSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHRyYWlsLmNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB0cmFpbC5jb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigwLjEyLCB0cmFpbC5hbHBoYSAqIDAuMjUpKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBY3RpdmVQb2x5Z29uKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB2ZXJ0cyA9IHN0YXRlLmFjdGl2ZVZlcnRpY2VzO1xuICAgIGlmICh2ZXJ0cy5sZW5ndGggPCAzKSByZXR1cm47XG4gICAgY29uc3QgcHRzID0gdmVydHMubWFwKCh2KSA9PiB0aGlzLmdyaWRUb1NjcmVlbih2KSk7XG5cbiAgICBsZXQgbWFpbkNvbG9yID0gJyMwMGY1ZmYnO1xuICAgIGxldCBmaWxsUmdiYSA9ICdyZ2JhKDAsIDI0NSwgMjU1LCAwLjIwKSc7XG4gICAgaWYgKHN0YXRlLnN0YXR1cyA9PT0gJ3dvbicpIHtcbiAgICAgIG1haW5Db2xvciA9ICcjYjRmZjM5JztcbiAgICAgIGZpbGxSZ2JhID0gJ3JnYmEoMTgwLCAyNTUsIDU3LCAwLjMwKSc7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5zdGF0dXMgPT09ICdtaXNzZWQnKSB7XG4gICAgICBtYWluQ29sb3IgPSAnI2ZmMmJkNic7XG4gICAgICBmaWxsUmdiYSA9ICdyZ2JhKDI1NSwgNDMsIDIxNCwgMC4yNCknO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc3RhdHVzID09PSAncGxheWluZycgJiYgc3RhdGUuYWN0aXZlQ29tbWFuZCkge1xuICAgICAgbWFpbkNvbG9yID0gZ2V0Q29tbWFuZEFjY2VudENvbG9yKHN0YXRlLmFjdGl2ZUNvbW1hbmQpO1xuICAgIH1cblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY3R4LmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICAvLyBJbm5lciByb2JvdGljIGdsb3cgZmlsbFxuICAgIGN0eC5maWxsU3R5bGUgPSBmaWxsUmdiYTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gT3V0ZXIgbmVvbiBmcmFtZSBibG9vbVxuICAgIGN0eC5zaGFkb3dDb2xvciA9IG1haW5Db2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IHN0YXRlLnN0YXR1cyA9PT0gJ3dvbicgPyAyMiA6IDE0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IG1haW5Db2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIHdoaXRlIGlubmVyIGNvcmUgd2lyZVxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjcyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUm9ib3RpYyB2ZXJ0ZXggbm9kZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHB0c1tpXTtcbiAgICAgIGNvbnN0IGlzTGVhZGVyID0gaSA9PT0gMDtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHN0YXRlLmhvdmVyZWRBY3RpdmVWZXJ0ZXggPT09IGk7XG5cbiAgICAgIGlmIChpc0xlYWRlcikge1xuICAgICAgICAvLyBEaWFtb25kIGJlYWNvbiBvbiBWZXJ0ZXggQSBzbyBvcmllbnRhdGlvbiAmIGZsaXBzIGFyZSB1bm1pc3Rha2FibGVcbiAgICAgICAgY29uc3QgciA9IGlzSG92ZXJlZCA/IDcuNSA6IDY7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZDE2Nic7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHAueCwgcC55IC0gcik7XG4gICAgICAgIGN0eC5saW5lVG8ocC54ICsgciwgcC55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhwLngsIHAueSArIHIpO1xuICAgICAgICBjdHgubGluZVRvKHAueCAtIHIsIHAueSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHAueCwgcC55LCBpc0hvdmVyZWQgPyA2IDogNC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG1haW5Db2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBWZXJ0ZXggY29vcmRpbmF0ZSBiYWRnZXMgb24gYWN0aXZlIHBvbHlnb24gKGNsZWFubHkgb2Zmc2V0IG91dHdhcmQgZnJvbSBjZW50cm9pZClcbiAgICBpZiAoIXN0YXRlLmlzVGl0bGVEZW1vICYmIHN0YXRlLnN0YXR1cyAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBjZW50cm9pZCA9IGdldENlbnRyb2lkKHZlcnRzKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdmVydHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgaXNIb3ZlcmVkID0gc3RhdGUuaG92ZXJlZEFjdGl2ZVZlcnRleCA9PT0gaTtcbiAgICAgICAgLy8gU2hvdyBhbGwgdmVydGV4IGNvb3JkcyBvbiBlZGl0aW5nL21pc3NlZC93b24sIGVtcGhhc2l6aW5nIGhvdmVyZWQgdmVydGV4XG4gICAgICAgIGNvbnN0IHJ4ID0gTWF0aC5yb3VuZCh2ZXJ0c1tpXS54KTtcbiAgICAgICAgY29uc3QgcnkgPSBNYXRoLnJvdW5kKHZlcnRzW2ldLnkpO1xuICAgICAgICBjb25zdCBwcmVmaXggPSBpID09PSAwID8gJ0EgJyA6ICcnO1xuICAgICAgICB0aGlzLmRyYXdDb29yZEJhZGdlKFxuICAgICAgICAgIGN0eCxcbiAgICAgICAgICB2ZXJ0c1tpXSxcbiAgICAgICAgICBjZW50cm9pZCxcbiAgICAgICAgICBgJHtwcmVmaXh9KCR7cnh9LCR7cnl9KWAsXG4gICAgICAgICAgaXNIb3ZlcmVkID8gJyNmZmQxNjYnIDogbWFpbkNvbG9yLFxuICAgICAgICAgICdyZ2JhKDUsIDEwLCAyNCwgMC44OCknLFxuICAgICAgICAgIGlzSG92ZXJlZFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb29yZEJhZGdlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHZlcnRleDogUG9pbnQsXG4gICAgY2VudHJvaWQ6IFBvaW50LFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBib3JkZXJDb2xvcjogc3RyaW5nLFxuICAgIGJnQ29sb3I6IHN0cmluZyxcbiAgICBlbXBoYXNpemUgPSBmYWxzZVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzcCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHZlcnRleCk7XG4gICAgY29uc3Qgc2MgPSB0aGlzLmdyaWRUb1NjcmVlbihjZW50cm9pZCk7XG4gICAgbGV0IGR4ID0gc3AueCAtIHNjLng7XG4gICAgbGV0IGR5ID0gc3AueSAtIHNjLnk7XG4gICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgZHggLz0gbGVuO1xuICAgIGR5IC89IGxlbjtcblxuICAgIGNvbnN0IG9mZnNldCA9IE1hdGgubWF4KDE2LCBNYXRoLm1pbigyNCwgdGhpcy5jZWxsU2l6ZSAqIDAuNzIpKTtcbiAgICBsZXQgYnggPSBzcC54ICsgZHggKiBvZmZzZXQ7XG4gICAgbGV0IGJ5ID0gc3AueSArIGR5ICogb2Zmc2V0O1xuXG4gICAgY29uc3QgZm9udFNpemUgPSBlbXBoYXNpemUgPyAxMSA6IDEwO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2ZvbnRTaXplfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQodGV4dCkud2lkdGg7XG4gICAgY29uc3QgcGFkWCA9IDU7XG4gICAgY29uc3QgYncgPSB0dyArIHBhZFggKiAyO1xuICAgIGNvbnN0IGJoID0gZm9udFNpemUgKyA2O1xuXG4gICAgLy8gS2VlcCBiYWRnZSBpbnNpZGUgY2FudmFzIGJvdW5kc1xuICAgIGJ4ID0gTWF0aC5tYXgoYncgKiAwLjUgKyA0LCBNYXRoLm1pbih0aGlzLndpZHRoIC0gYncgKiAwLjUgLSA0LCBieCkpO1xuICAgIGJ5ID0gTWF0aC5tYXgoYmggKiAwLjUgKyA0LCBNYXRoLm1pbih0aGlzLmhlaWdodCAtIGJoICogMC41IC0gNCwgYnkpKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnQ29sb3I7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYm9yZGVyQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGVtcGhhc2l6ZSA/IDEuOCA6IDEuMTtcblxuICAgIGNvbnN0IHJ4ID0gYnggLSBidyAqIDAuNTtcbiAgICBjb25zdCByeSA9IGJ5IC0gYmggKiAwLjU7XG4gICAgY29uc3QgcmFkID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChyeCwgcnksIGJ3LCBiaCwgcmFkKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBlbXBoYXNpemUgPyAnI2ZmZDE2NicgOiAnI2YwZjdmZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGV4dCwgYngsIGJ5ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG92ZXJHcmlkQ3Vyc29yKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBncDogUG9pbnQpOiB2b2lkIHtcbiAgICBjb25zdCBzcCA9IHRoaXMuZ3JpZFRvU2NyZWVuKGdwKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDAsIDI0NSwgMjU1LCAwLjY1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhzcC54LCBzcC55LCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCB0ZXh0ID0gYCgke2dwLnh9LCAke2dwLnl9KWA7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dCh0ZXh0KS53aWR0aDtcbiAgICBjb25zdCBidyA9IHR3ICsgMTA7XG4gICAgY29uc3QgYmggPSAxODtcbiAgICBjb25zdCBieCA9IE1hdGgubWluKHRoaXMud2lkdGggLSBidyAtIDYsIE1hdGgubWF4KDYsIHNwLnggKyAxMCkpO1xuICAgIGNvbnN0IGJ5ID0gTWF0aC5tYXgoNiwgc3AueSAtIGJoIC0gOCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTEsIDI2LCAwLjkpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAyNDUsIDI1NSwgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoYngsIGJ5LCBidywgYmgsIDQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOWZmOGZmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCh0ZXh0LCBieCArIGJ3ICogMC41LCBieSArIGJoICogMC41ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2luU3BvdGxpZ2h0cyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0YXJnZXRWZXJ0czogUG9pbnRbXSxcbiAgICB0aW1lOiBudW1iZXIsXG4gICAgd2luVGltZXI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5ncmlkVG9TY3JlZW4oZ2V0Q2VudHJvaWQodGFyZ2V0VmVydHMpKTtcbiAgICBjb25zdCBpbnRlbnNpdHkgPSBNYXRoLm1pbigxLCB3aW5UaW1lciAqIDIuNSk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgY29uc3Qgc291cmNlcyA9IFtcbiAgICAgIHsgeDogdGhpcy5ncmlkTGVmdCwgeTogMCwgY29sb3I6IGByZ2JhKDAsIDI0NSwgMjU1LCAkeygwLjIyICogaW50ZW5zaXR5KS50b0ZpeGVkKDMpfSlgLCBzd2F5OiAxOCB9LFxuICAgICAgeyB4OiB0aGlzLmdyaWRMZWZ0ICsgdGhpcy5ncmlkU2l6ZSwgeTogMCwgY29sb3I6IGByZ2JhKDI1NSwgNDMsIDIxNCwgJHsoMC4yMiAqIGludGVuc2l0eSkudG9GaXhlZCgzKX0pYCwgc3dheTogLTE4IH0sXG4gICAgICB7IHg6IHRoaXMub3JpZ2luWCwgeTogMCwgY29sb3I6IGByZ2JhKDE4MCwgMjU1LCA1NywgJHsoMC4xOCAqIGludGVuc2l0eSkudG9GaXhlZCgzKX0pYCwgc3dheTogMTAgfSxcbiAgICBdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzb3VyY2VzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzID0gc291cmNlc1tpXTtcbiAgICAgIGNvbnN0IHR4ID0gYy54ICsgTWF0aC5zaW4odGltZSAqIDMuMSArIGkgKiAyLjEpICogcy5zd2F5O1xuICAgICAgY29uc3QgdHkgPSBjLnkgKyBNYXRoLmNvcyh0aW1lICogMi40ICsgaSkgKiAxMDtcbiAgICAgIGNvbnN0IHNwcmVhZCA9IDY4O1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzLngsIHMueSwgdHgsIHR5KTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIHMuY29sb3IpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwgMCwgMCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHMueCwgcy55KTtcbiAgICAgIGN0eC5saW5lVG8odHggLSBzcHJlYWQsIHR5ICsgMjApO1xuICAgICAgY3R4LmxpbmVUbyh0eCArIHNwcmVhZCwgdHkgKyAyMCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEdsb3dpbmcgZmxvb3Igc3BvdGxpZ2h0IGhhbG8gdW5kZXIgZG9ja2VkIHBvbHlnb25cbiAgICBjb25zdCBoYWxvID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGMueCwgYy55LCA0LCBjLngsIGMueSwgOTApO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDE4MCwgMjU1LCA1NywgJHsoMC4zNSAqIGludGVuc2l0eSkudG9GaXhlZCgzKX0pYCk7XG4gICAgaGFsby5hZGRDb2xvclN0b3AoMC42LCBgcmdiYSgwLCAyNDUsIDI1NSwgJHsoMC4xNCAqIGludGVuc2l0eSkudG9GaXhlZCgzKX0pYCk7XG4gICAgaGFsby5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwgMCwgMCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaGFsbztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjLngsIGMueSwgOTAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NwYXJrcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10pOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgZm9yIChjb25zdCBzcCBvZiBzcGFya3MpIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5ncmlkVG9TY3JlZW4oeyB4OiBzcC54LCB5OiBzcC55IH0pO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBzcC5saWZlIC8gc3AubWF4TGlmZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHQueCwgcHQueSwgc3Auc2l6ZSAqICgwLjQgKyAwLjYgKiBhbHBoYSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgc3RhZ2VBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHtcbiAgYXBwbHlQb2x5Z29uVHJhbnNmb3JtLFxuICBmb3JtYXRDb21tYW5kTGFiZWwsXG4gIGZvcm1hdENvbW1hbmRTaG9ydFRhZyxcbiAgZ2V0Q2VudHJvaWQsXG4gIGdldENvbW1hbmRBY2NlbnRDb2xvcixcbiAgaW50ZXJwb2xhdGVUcmFuc2Zvcm0sXG4gIHBvbHlnb25zTWF0Y2gsXG59IGZyb20gJy4vbWF0aCc7XG5pbXBvcnQgeyBTdGFnZVJlbmRlcmVyIH0gZnJvbSAnLi9zdGFnZVJlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExldmVsRGVmLFxuICBQbGF5YmFja1N0YXR1cyxcbiAgUG9pbnQsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5Nb2RlLFxuICBTcGFya1BhcnRpY2xlLFxuICBTdGVwR2hvc3QsXG4gIFRyYWlsR2hvc3QsXG4gIFRyYW5zZm9ybUNvbW1hbmQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICduZW9uX2dyaWRfY2hvcmVvZ3JhcGh5X3NhdmVfdjEnO1xuY29uc3QgU1RFUF9EVVJBVElPTiA9IDAuODU7IC8vIHNlY29uZHMgcGVyIHRyYW5zZm9ybWF0aW9uIHN0ZXBcbmNvbnN0IFNURVBfUEFVU0UgPSAwLjE2OyAvLyBicmllZiBjcmlzcCBiZWF0IGJldHdlZW4gc3RlcHNcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY3VycmVudExldmVsSW5kZXg6IDAsXG4gIGNvbXBsZXRlZExldmVsczogW10sXG4gIGJlc3RTY29yZTogMCxcbn07XG5cbmZ1bmN0aW9uIGNsb25lUG9pbnRzKHB0czogUG9pbnRbXSk6IFBvaW50W10ge1xuICByZXR1cm4gcHRzLm1hcCgocCkgPT4gKHsgeDogcC54LCB5OiBwLnkgfSkpO1xufVxuXG5jbGFzcyBOZW9uR3JpZEdhbWUge1xuICBwcml2YXRlIHJlbmRlcmVyOiBTdGFnZVJlbmRlcmVyO1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VXcmFwOiBIVE1MRWxlbWVudDtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjb21wbGV0ZWRMZXZlbHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjb21tYW5kczogVHJhbnNmb3JtQ29tbWFuZFtdID0gW107XG4gIHByaXZhdGUgc3RhdHVzOiBQbGF5YmFja1N0YXR1cyA9ICdlZGl0aW5nJztcblxuICAvLyBBbmltYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhY3RpdmVWZXJ0aWNlczogUG9pbnRbXSA9IFtdO1xuICBwcml2YXRlIHN0ZXBHaG9zdHM6IFN0ZXBHaG9zdFtdID0gW107XG4gIHByaXZhdGUgdHJhaWxHaG9zdHM6IFRyYWlsR2hvc3RbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcGxheVN0ZXBJZHggPSAwO1xuICBwcml2YXRlIHBsYXlTdGVwVGltZXIgPSAwO1xuICBwcml2YXRlIHN0ZXBTdGFydFZlcnRpY2VzOiBQb2ludFtdID0gW107XG4gIHByaXZhdGUgc3RlcEVuZFZlcnRpY2VzOiBQb2ludFtdID0gW107XG4gIHByaXZhdGUgdHJhaWxFbWl0VGltZXIgPSAwO1xuICBwcml2YXRlIHdpblRpbWVyID0gMDtcbiAgcHJpdmF0ZSBtaXNzVGltZXIgPSAwO1xuXG4gIC8vIEhvdmVyICYgaW5zcGVjdGlvblxuICBwcml2YXRlIGhvdmVyZWRHcmlkUG9pbnQ6IFBvaW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZEFjdGl2ZVZlcnRleDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZFRhcmdldFZlcnRleDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hvd1RhcmdldENvb3JkcyA9IGZhbHNlO1xuXG4gIC8vIFRyYW5zbGF0ZSBidWlsZGVyIHZhbHVlc1xuICBwcml2YXRlIGR4VmFsdWUgPSAyO1xuICBwcml2YXRlIGR5VmFsdWUgPSAwO1xuXG4gIC8vIFRpdGxlIGRlbW8gYW5pbWF0aW9uIHN0YXRlXG4gIHByaXZhdGUgZGVtb1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBkZW1vU3RhcnQ6IFBvaW50W10gPSBbXG4gICAgeyB4OiAtNSwgeTogLTIgfSxcbiAgICB7IHg6IC0xLCB5OiAtMiB9LFxuICAgIHsgeDogLTIsIHk6IDEgfSxcbiAgICB7IHg6IC00LCB5OiAyIH0sXG4gIF07XG4gIHByaXZhdGUgZGVtb0NtZHM6IFRyYW5zZm9ybUNvbW1hbmRbXSA9IFtcbiAgICB7IHR5cGU6ICdyb3RhdGUnLCBhbmdsZTogOTAgfSxcbiAgICB7IHR5cGU6ICdyZWZsZWN0JywgYXhpczogJ3knIH0sXG4gICAgeyB0eXBlOiAndHJhbnNsYXRlJywgZHg6IDIsIGR5OiAtNCB9LFxuICAgIHsgdHlwZTogJ3JvdGF0ZScsIGFuZ2xlOiAxODAgfSxcbiAgXTtcblxuICAvLyBHYW1lcGFkIGVkZ2UgZGV0ZWN0aW9uXG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMZXZlbExhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdWJ0aXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQnVkZ2V0UGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmVWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRhcmdldENvb3Jkc0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaGludEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaGludEJveDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGV2ZWxEb3RzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGR4UmVhZG91dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZHlSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZUZvcm11bGFQcmV2aWV3OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdWV1ZUxpc3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcXVldWVDb3VudEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwbGF5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXdpbmRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNsZWFyQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBiYW5uZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFubmVyVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhbm5lckRlc2M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhbm5lck5leHRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJhbm5lclJlcGxheUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYWxsQ2xlYXJPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhbGxDbGVhclNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhbGxDbGVhclJlc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xUaXBFbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0UmFmVGltZSA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIHJlc2l6ZU9ic2VydmVyOiBSZXNpemVPYnNlcnZlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMuc3RhZ2VXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLXdyYXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFN0YWdlUmVuZGVyZXIodGhpcy5jYW52YXMpO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5odWRMZXZlbExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC1sYWJlbCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuaHVkU3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN1YnRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5odWRCdWRnZXRQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1idWRnZXQtcGlsbCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuaHVkU2NvcmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlLXZhbCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGFyZ2V0Q29vcmRzQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC1jb29yZHMtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5oaW50QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5oaW50Qm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtYm94JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5sZXZlbERvdHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZXZlbC1kb3RzJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5keFJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHgtdmFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5keVJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHktdmFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5zbGlkZUZvcm11bGFQcmV2aWV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlLWZvcm11bGEtcHJldmlldycpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMucXVldWVMaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVldWUtbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMucXVldWVDb3VudEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3F1ZXVlLWNvdW50JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5wbGF5QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BsYXktYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZXdpbmRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmV3aW5kLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuY2xlYXJCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5iYW5uZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5iYW5uZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5uZXItdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmJhbm5lckRlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFubmVyLWRlc2MnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmJhbm5lck5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFubmVyLW5leHQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5iYW5uZXJSZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFubmVyLXJlcGxheS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmFsbENsZWFyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGwtY2xlYXItb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuYWxsQ2xlYXJTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGwtY2xlYXItc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmFsbENsZWFyUmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbGwtY2xlYXItcmVzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmNvbnRyb2xUaXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLXRpcCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kVUkoKTtcbiAgICB0aGlzLmJpbmRDYW52YXNQb2ludGVyKCk7XG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcbiAgICB0aGlzLnNldHVwUmVzaXplKCk7XG4gICAgdGhpcy5sb2FkTGV2ZWwoMCwgZmFsc2UpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9XG4gICAgdm9pZCBzdGFnZUF1ZGlvLmluaXQoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVVSSgpO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCBwcm9ncmVzc1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgaWYgKEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZExldmVscykpIHtcbiAgICAgICAgZm9yIChjb25zdCBpZCBvZiByYXcuY29tcGxldGVkTGV2ZWxzKSB7XG4gICAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShpZCkgJiYgaWQgPj0gMSAmJiBpZCA8PSBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICAgICAgICB0aGlzLmNvbXBsZXRlZExldmVscy5hZGQoaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNjb3JlKSkge1xuICAgICAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGgubWF4KDAsIE51bWJlcihyYXcuYmVzdFNjb3JlKSk7XG4gICAgICB9XG4gICAgICB0aGlzLnNjb3JlID0gdGhpcy5jb21wbGV0ZWRMZXZlbHMuc2l6ZSAqIDEwMDtcbiAgICAgIGNvbnN0IHNhdmVkSWR4ID0gTnVtYmVyLmlzRmluaXRlKHJhdy5jdXJyZW50TGV2ZWxJbmRleClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgTWF0aC5mbG9vcihOdW1iZXIocmF3LmN1cnJlbnRMZXZlbEluZGV4KSkpKVxuICAgICAgICA6IDA7XG4gICAgICB0aGlzLmxvYWRMZXZlbChzYXZlZElkeCwgZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiB0aGlzLmJ1aWxkU2F2ZURhdGEoKSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAsIGtleTogU0FWRV9LRVkgfVxuICAgICk7XG5cbiAgICB0aGlzLnVwZGF0ZUNvbnRyb2xUaXAoKTtcbiAgICB0aGlzLnJlc2l6ZUNhbnZhcygpO1xuICAgIHRoaXMubGFzdFJhZlRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZURhdGEoKTogU2F2ZURhdGEge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgY3VycmVudExldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGNvbXBsZXRlZExldmVsczogQXJyYXkuZnJvbSh0aGlzLmNvbXBsZXRlZExldmVscykuc29ydCgoYSwgYikgPT4gYSAtIGIpLFxuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuYnVpbGRTYXZlRGF0YSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgY3VycmVudExldmVsKCk6IExldmVsRGVmIHtcbiAgICByZXR1cm4gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0gPz8gTEVWRUxTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDb250cm9sVGlwKCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIHRoaXMuY29udHJvbFRpcEVsLnRleHRDb250ZW50ID0gaXNUb3VjaFxuICAgICAgPyAnVGFwIGNvbW1hbmRzIHRvIGJ1aWxkIHNlcXVlbmNlIFx1MDBCNyBUYXAgZ3JpZCB2ZXJ0aWNlcyB0byBpbnNwZWN0ICh4LCB5KSdcbiAgICAgIDogJ0hvdmVyIHZlcnRpY2VzIGZvciAoeCwgeSkgXHUwMEI3IFNwYWNlOiBQbGF5L1Jld2luZCBcdTAwQjcgUjogUmV3aW5kIFx1MDBCNyBDOiBDbGVhcic7XG4gIH1cblxuICBwcml2YXRlIHNldHVwUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IG9uUmVzaXplID0gKCkgPT4gdGhpcy5yZXNpemVDYW52YXMoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgb25SZXNpemUpO1xuICAgIGlmICh0eXBlb2YgUmVzaXplT2JzZXJ2ZXIgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICB0aGlzLnJlc2l6ZU9ic2VydmVyID0gbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHRoaXMucmVzaXplQ2FudmFzKCkpO1xuICAgICAgdGhpcy5yZXNpemVPYnNlcnZlci5vYnNlcnZlKHRoaXMuc3RhZ2VXcmFwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlc2l6ZUNhbnZhcygpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5zdGFnZVdyYXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPiAwICYmIHJlY3QuaGVpZ2h0ID4gMCkge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUocmVjdC53aWR0aCwgcmVjdC5oZWlnaHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIGNvbnN0IHVubG9jayA9ICgpID0+IHN0YWdlQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnYWRkJyk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQWxzbyBhbGxvdyB0YXBwaW5nIGFueXdoZXJlIG9uIHRoZSB0aXRsZSBvdmVybGF5IGNhcmQgdG8gc3RhcnRcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5KSB7XG4gICAgICAgIHVubG9jaygpO1xuICAgICAgICBzdGFnZUF1ZGlvLnBsYXkoJ2FkZCcpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc3RhZ2VBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVVSSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50YXJnZXRDb29yZHNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1RhcmdldENvb3JkcyA9ICF0aGlzLnNob3dUYXJnZXRDb29yZHM7XG4gICAgICB0aGlzLnRhcmdldENvb3Jkc0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnNob3dUYXJnZXRDb29yZHMpO1xuICAgICAgdGhpcy50YXJnZXRDb29yZHNCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcodGhpcy5zaG93VGFyZ2V0Q29vcmRzKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmhpbnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGNvbnN0IHNob3dpbmcgPSAhdGhpcy5oaW50Qm94LmNsYXNzTGlzdC5jb250YWlucygndmlzaWJsZScpO1xuICAgICAgdGhpcy5oaW50Qm94LmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzaG93aW5nKTtcbiAgICAgIHRoaXMuaGludEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzaG93aW5nKTtcbiAgICB9KTtcblxuICAgIC8vIFRyYW5zbGF0ZSBzdGVwcGVyc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkeC1kZWMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZHhWYWx1ZSA9IE1hdGgubWF4KC04LCB0aGlzLmR4VmFsdWUgLSAxKTtcbiAgICAgIHRoaXMudXBkYXRlVHJhbnNsYXRlQnVpbGRlclVJKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2R4LWluYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgc3RhZ2VBdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5keFZhbHVlID0gTWF0aC5taW4oOCwgdGhpcy5keFZhbHVlICsgMSk7XG4gICAgICB0aGlzLnVwZGF0ZVRyYW5zbGF0ZUJ1aWxkZXJVSSgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkeS1kZWMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuZHlWYWx1ZSA9IE1hdGgubWF4KC04LCB0aGlzLmR5VmFsdWUgLSAxKTtcbiAgICAgIHRoaXMudXBkYXRlVHJhbnNsYXRlQnVpbGRlclVJKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2R5LWluYycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgc3RhZ2VBdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5keVZhbHVlID0gTWF0aC5taW4oOCwgdGhpcy5keVZhbHVlICsgMSk7XG4gICAgICB0aGlzLnVwZGF0ZVRyYW5zbGF0ZUJ1aWxkZXJVSSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FkZC10cmFuc2xhdGUtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5keFZhbHVlID09PSAwICYmIHRoaXMuZHlWYWx1ZSA9PT0gMCkge1xuICAgICAgICBzdGFnZUF1ZGlvLnBsYXkoJ21pc3MnLCB7IHZvbHVtZTogMC40IH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLmFkZENvbW1hbmQoeyB0eXBlOiAndHJhbnNsYXRlJywgZHg6IHRoaXMuZHhWYWx1ZSwgZHk6IHRoaXMuZHlWYWx1ZSB9KTtcbiAgICB9KTtcblxuICAgIC8vIFJlZmxlY3QgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhZGQtcmVmbGVjdC14Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmFkZENvbW1hbmQoeyB0eXBlOiAncmVmbGVjdCcsIGF4aXM6ICd4JyB9KTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWRkLXJlZmxlY3QteScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGRDb21tYW5kKHsgdHlwZTogJ3JlZmxlY3QnLCBheGlzOiAneScgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBSb3RhdGUgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhZGQtcm90LWNjdycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGRDb21tYW5kKHsgdHlwZTogJ3JvdGF0ZScsIGFuZ2xlOiA5MCB9KTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWRkLXJvdC1jdycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGRDb21tYW5kKHsgdHlwZTogJ3JvdGF0ZScsIGFuZ2xlOiAtOTAgfSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FkZC1yb3QtMTgwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmFkZENvbW1hbmQoeyB0eXBlOiAncm90YXRlJywgYW5nbGU6IDE4MCB9KTtcbiAgICB9KTtcblxuICAgIC8vIFRyYW5zcG9ydCBjb250cm9sc1xuICAgIHRoaXMucGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5wbGF5U2VxdWVuY2UoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJld2luZEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5yZXdpbmQoKTtcbiAgICB9KTtcbiAgICB0aGlzLmNsZWFyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmNsZWFyQ29tbWFuZHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmFubmVyTmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgc3RhZ2VBdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCArIDEsIHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zaG93QWxsQ2xlYXIoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYmFubmVyUmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICBzdGFnZUF1ZGlvLnBsYXkoJ3Jld2luZCcpO1xuICAgICAgdGhpcy5yZXdpbmQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYWxsQ2xlYXJSZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICBzdGFnZUF1ZGlvLnBsYXkoJ2FkZCcpO1xuICAgICAgdGhpcy5hbGxDbGVhck92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmxvYWRMZXZlbCgwLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMudXBkYXRlVHJhbnNsYXRlQnVpbGRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDYW52YXNQb2ludGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGluc3BlY3RBdCA9IChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IGx2bCA9IHRoaXMuY3VycmVudExldmVsKCk7XG4gICAgICB0aGlzLmhvdmVyZWRBY3RpdmVWZXJ0ZXggPSB0aGlzLnJlbmRlcmVyLmZpbmROZWFyZXN0VmVydGV4KFxuICAgICAgICBjbGllbnRYLFxuICAgICAgICBjbGllbnRZLFxuICAgICAgICB0aGlzLmFjdGl2ZVZlcnRpY2VzLFxuICAgICAgICAyNFxuICAgICAgKTtcbiAgICAgIHRoaXMuaG92ZXJlZFRhcmdldFZlcnRleCA9XG4gICAgICAgIHRoaXMuaG92ZXJlZEFjdGl2ZVZlcnRleCA9PT0gbnVsbFxuICAgICAgICAgID8gdGhpcy5yZW5kZXJlci5maW5kTmVhcmVzdFZlcnRleChjbGllbnRYLCBjbGllbnRZLCBsdmwudGFyZ2V0LCAyNClcbiAgICAgICAgICA6IG51bGw7XG4gICAgICB0aGlzLmhvdmVyZWRHcmlkUG9pbnQgPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvR3JpZChjbGllbnRYLCBjbGllbnRZKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaW5zcGVjdEF0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9KTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBzdGFnZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpbnNwZWN0QXQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMuaG92ZXJlZEFjdGl2ZVZlcnRleCA9IG51bGw7XG4gICAgICB0aGlzLmhvdmVyZWRUYXJnZXRWZXJ0ZXggPSBudWxsO1xuICAgICAgdGhpcy5ob3ZlcmVkR3JpZFBvaW50ID0gbnVsbDtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBzdGFnZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgc3RhZ2VBdWRpby5wbGF5KCdhZGQnKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3RhZ2VBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBpZiAodGhpcy5zdGF0dXMgPT09ICd3b24nKSB7XG4gICAgICAgICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICAgICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCB0cnVlKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5zaG93QWxsQ2xlYXIoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0dXMgPT09ICdtaXNzZWQnKSB7XG4gICAgICAgICAgdGhpcy5yZXdpbmQoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXR1cyA9PT0gJ2VkaXRpbmcnKSB7XG4gICAgICAgICAgdGhpcy5wbGF5U2VxdWVuY2UoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpIHtcbiAgICAgICAgdGhpcy5yZXdpbmQoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdjJyB8fCBlLmtleSA9PT0gJ0MnKSB7XG4gICAgICAgIHRoaXMuY2xlYXJDb21tYW5kcygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgc3RhZ2VBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZVVJKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICghbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgIGNvbnN0IHBhZCA9IHBhZHMgJiYgcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuICAgIGNvbnN0IHByZXNzZWQgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IHByZXNzZWRbaWR4XSAmJiAhdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnNbaWR4XTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICBzdGFnZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSB7XG4gICAgICAgIGlmICh0aGlzLnN0YXR1cyA9PT0gJ3dvbicgJiYgdGhpcy5sZXZlbEluZGV4ICsgMSA8IExFVkVMUy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXR1cyA9PT0gJ21pc3NlZCcpIHtcbiAgICAgICAgICB0aGlzLnJld2luZCgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdHVzID09PSAnZWRpdGluZycpIHtcbiAgICAgICAgICB0aGlzLnBsYXlTZXF1ZW5jZSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDEpKSB7XG4gICAgICAgIHRoaXMucmV3aW5kKCk7XG4gICAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDMpKSB7XG4gICAgICAgIHRoaXMuY2xlYXJDb21tYW5kcygpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHByZXNzZWQ7XG4gIH1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QucmVtb3ZlKCdvbi10aXRsZScpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYWxsQ2xlYXJPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLnJlc2l6ZUNhbnZhcygpO1xuICB9XG5cbiAgbG9hZExldmVsKGluZGV4OiBudW1iZXIsIHBsYXlTZnggPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IGNsYW1wZWQ7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWwoKTtcblxuICAgIHRoaXMuY29tbWFuZHMgPSBbXTtcbiAgICB0aGlzLnN0YXR1cyA9ICdlZGl0aW5nJztcbiAgICB0aGlzLmFjdGl2ZVZlcnRpY2VzID0gY2xvbmVQb2ludHMobHZsLnN0YXJ0KTtcbiAgICB0aGlzLnN0ZXBHaG9zdHMgPSBbXTtcbiAgICB0aGlzLnRyYWlsR2hvc3RzID0gW107XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLndpblRpbWVyID0gMDtcbiAgICB0aGlzLm1pc3NUaW1lciA9IDA7XG4gICAgdGhpcy5wbGF5U3RlcElkeCA9IDA7XG4gICAgdGhpcy5wbGF5U3RlcFRpbWVyID0gMDtcbiAgICB0aGlzLmhpbnRCb3guY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuaGludEJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB0aGlzLmhpbnRCb3gudGV4dENvbnRlbnQgPSBsdmwuaGludDtcblxuICAgIGlmIChwbGF5U2Z4KSB7XG4gICAgICBzdGFnZUF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIVUQoKTtcbiAgICB0aGlzLnJlbmRlckxldmVsRG90cygpO1xuICAgIHRoaXMucmVuZGVyUXVldWVVSSgpO1xuICAgIHRoaXMudXBkYXRlQmFubmVyVUkoKTtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gIH1cblxuICBhZGRDb21tYW5kKGNtZDogVHJhbnNmb3JtQ29tbWFuZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuY3VycmVudExldmVsKCk7XG4gICAgaWYgKHRoaXMuc3RhdHVzICE9PSAnZWRpdGluZycpIHtcbiAgICAgIHRoaXMucmV3aW5kKGZhbHNlKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY29tbWFuZHMubGVuZ3RoID49IGx2bC5idWRnZXQpIHtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnbWlzcycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgdGhpcy5odWRCdWRnZXRQaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlJyk7XG4gICAgICB2b2lkIHRoaXMuaHVkQnVkZ2V0UGlsbC5vZmZzZXRXaWR0aDtcbiAgICAgIHRoaXMuaHVkQnVkZ2V0UGlsbC5jbGFzc0xpc3QuYWRkKCdzaGFrZScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICB0aGlzLmNvbW1hbmRzLnB1c2goY21kKTtcbiAgICBzdGFnZUF1ZGlvLnBsYXkoJ2FkZCcpO1xuICAgIHRoaXMucmVuZGVyUXVldWVVSSgpO1xuICAgIHRoaXMudXBkYXRlSFVEKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICByZW1vdmVDb21tYW5kKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaW5kZXggPCAwIHx8IGluZGV4ID49IHRoaXMuY29tbWFuZHMubGVuZ3RoKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhdHVzICE9PSAnZWRpdGluZycpIHtcbiAgICAgIHRoaXMucmV3aW5kKGZhbHNlKTtcbiAgICB9XG4gICAgdGhpcy5jb21tYW5kcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgIHN0YWdlQXVkaW8ucGxheSgncmVtb3ZlJyk7XG4gICAgdGhpcy5yZW5kZXJRdWV1ZVVJKCk7XG4gICAgdGhpcy51cGRhdGVIVUQoKTtcbiAgfVxuXG4gIGNsZWFyQ29tbWFuZHMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY29tbWFuZHMubGVuZ3RoID09PSAwICYmIHRoaXMuc3RhdHVzID09PSAnZWRpdGluZycpIHJldHVybjtcbiAgICB0aGlzLmNvbW1hbmRzID0gW107XG4gICAgdGhpcy5yZXdpbmQoZmFsc2UpO1xuICAgIHN0YWdlQXVkaW8ucGxheSgncmVtb3ZlJyk7XG4gICAgdGhpcy5yZW5kZXJRdWV1ZVVJKCk7XG4gICAgdGhpcy51cGRhdGVIVUQoKTtcbiAgfVxuXG4gIHJld2luZChwbGF5U2Z4ID0gdHJ1ZSk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuY3VycmVudExldmVsKCk7XG4gICAgdGhpcy5zdGF0dXMgPSAnZWRpdGluZyc7XG4gICAgdGhpcy5hY3RpdmVWZXJ0aWNlcyA9IGNsb25lUG9pbnRzKGx2bC5zdGFydCk7XG4gICAgdGhpcy5zdGVwR2hvc3RzID0gW107XG4gICAgdGhpcy50cmFpbEdob3N0cyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy53aW5UaW1lciA9IDA7XG4gICAgdGhpcy5taXNzVGltZXIgPSAwO1xuICAgIHRoaXMucGxheVN0ZXBJZHggPSAwO1xuICAgIHRoaXMucGxheVN0ZXBUaW1lciA9IDA7XG4gICAgaWYgKHBsYXlTZngpIHtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgncmV3aW5kJyk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyUXVldWVVSSgpO1xuICAgIHRoaXMudXBkYXRlQmFubmVyVUkoKTtcbiAgfVxuXG4gIHBsYXlTZXF1ZW5jZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jb21tYW5kcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnbWlzcycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBsdmwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMuc3RhdHVzID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuYWN0aXZlVmVydGljZXMgPSBjbG9uZVBvaW50cyhsdmwuc3RhcnQpO1xuICAgIHRoaXMuc3RlcEdob3N0cyA9IFtcbiAgICAgIHtcbiAgICAgICAgdmVydGljZXM6IGNsb25lUG9pbnRzKGx2bC5zdGFydCksXG4gICAgICAgIHN0ZXBJbmRleDogMCxcbiAgICAgICAgbGFiZWw6ICdTVEFSVCcsXG4gICAgICB9LFxuICAgIF07XG4gICAgdGhpcy50cmFpbEdob3N0cyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy53aW5UaW1lciA9IDA7XG4gICAgdGhpcy5taXNzVGltZXIgPSAwO1xuICAgIHRoaXMucGxheVN0ZXBJZHggPSAwO1xuICAgIHRoaXMucGxheVN0ZXBUaW1lciA9IDA7XG4gICAgdGhpcy50cmFpbEVtaXRUaW1lciA9IDA7XG4gICAgdGhpcy5iZWdpblN0ZXAoMCk7XG4gICAgdGhpcy5yZW5kZXJRdWV1ZVVJKCk7XG4gICAgdGhpcy51cGRhdGVCYW5uZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpblN0ZXAoaWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbWQgPSB0aGlzLmNvbW1hbmRzW2lkeF07XG4gICAgdGhpcy5zdGVwU3RhcnRWZXJ0aWNlcyA9IGNsb25lUG9pbnRzKHRoaXMuYWN0aXZlVmVydGljZXMpO1xuICAgIHRoaXMuc3RlcEVuZFZlcnRpY2VzID0gYXBwbHlQb2x5Z29uVHJhbnNmb3JtKHRoaXMuc3RlcFN0YXJ0VmVydGljZXMsIGNtZCk7XG4gICAgdGhpcy5wbGF5U3RlcFRpbWVyID0gMDtcbiAgICB0aGlzLnRyYWlsRW1pdFRpbWVyID0gMDtcblxuICAgIGlmIChjbWQudHlwZSA9PT0gJ3RyYW5zbGF0ZScpIHN0YWdlQXVkaW8ucGxheSgnc2xpZGUnKTtcbiAgICBlbHNlIGlmIChjbWQudHlwZSA9PT0gJ3JlZmxlY3QnKSBzdGFnZUF1ZGlvLnBsYXkoJ2ZsaXAnKTtcbiAgICBlbHNlIHN0YWdlQXVkaW8ucGxheSgncm90YXRlJyk7XG5cbiAgICB0aGlzLnJlbmRlclF1ZXVlVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU2VxdWVuY2UoKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCBtYXRjaGVkID0gcG9seWdvbnNNYXRjaCh0aGlzLmFjdGl2ZVZlcnRpY2VzLCBsdmwudGFyZ2V0KTtcbiAgICBpZiAobWF0Y2hlZCkge1xuICAgICAgdGhpcy5zdGF0dXMgPSAnd29uJztcbiAgICAgIHRoaXMud2luVGltZXIgPSAwLjAxO1xuICAgICAgY29uc3Qgd2FzQ29tcGxldGVkID0gdGhpcy5jb21wbGV0ZWRMZXZlbHMuaGFzKGx2bC5pZCk7XG4gICAgICB0aGlzLmNvbXBsZXRlZExldmVscy5hZGQobHZsLmlkKTtcbiAgICAgIGlmICghd2FzQ29tcGxldGVkKSB7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgIH1cbiAgICAgIHN0YWdlQXVkaW8ucGxheSgnd2luJyk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgNDAsIDMwXSk7XG4gICAgICB0aGlzLnNwYXduV2luU3BhcmtzKHRoaXMuYWN0aXZlVmVydGljZXMpO1xuICAgICAgdGhpcy5yZW5kZXJMZXZlbERvdHMoKTtcbiAgICAgIHRoaXMudXBkYXRlSFVEKCk7XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHVzID0gJ21pc3NlZCc7XG4gICAgICB0aGlzLm1pc3NUaW1lciA9IDAuNDU7XG4gICAgICBzdGFnZUF1ZGlvLnBsYXkoJ21pc3MnKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzUpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlclF1ZXVlVUkoKTtcbiAgICB0aGlzLnVwZGF0ZUJhbm5lclVJKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduV2luU3BhcmtzKHZlcnRzOiBQb2ludFtdKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3JzID0gWycjMDBmNWZmJywgJyNiNGZmMzknLCAnI2ZmMmJkNicsICcjZmZkMTY2JywgJyNmZmZmZmYnXTtcbiAgICBmb3IgKGNvbnN0IHYgb2YgdmVydHMpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE0ICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSAxLjQgKyBNYXRoLnJhbmRvbSgpICogMy44O1xuICAgICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgICB4OiB2LngsXG4gICAgICAgICAgeTogdi55LFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BlZWQsXG4gICAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGVlZCxcbiAgICAgICAgICBsaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC42NSxcbiAgICAgICAgICBtYXhMaWZlOiAxLjM1LFxuICAgICAgICAgIGNvbG9yOiBjb2xvcnNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY29sb3JzLmxlbmd0aCldLFxuICAgICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0FsbENsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmFsbENsZWFyU2NvcmUudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNvbXBsZXRlZExldmVscy5zaXplfSAvICR7TEVWRUxTLmxlbmd0aH0gU3RhZ2VzIExpdCBcdTAwQjcgU2NvcmUgJHt0aGlzLnNjb3JlfWA7XG4gICAgdGhpcy5hbGxDbGVhck92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUcmFuc2xhdGVCdWlsZGVyVUkoKTogdm9pZCB7XG4gICAgdGhpcy5keFJlYWRvdXQudGV4dENvbnRlbnQgPSB0aGlzLmR4VmFsdWUgPiAwID8gYCske3RoaXMuZHhWYWx1ZX1gIDogU3RyaW5nKHRoaXMuZHhWYWx1ZSk7XG4gICAgdGhpcy5keVJlYWRvdXQudGV4dENvbnRlbnQgPSB0aGlzLmR5VmFsdWUgPiAwID8gYCske3RoaXMuZHlWYWx1ZX1gIDogU3RyaW5nKHRoaXMuZHlWYWx1ZSk7XG4gICAgdGhpcy5zbGlkZUZvcm11bGFQcmV2aWV3LnRleHRDb250ZW50ID0gZm9ybWF0Q29tbWFuZExhYmVsKHtcbiAgICAgIHR5cGU6ICd0cmFuc2xhdGUnLFxuICAgICAgZHg6IHRoaXMuZHhWYWx1ZSxcbiAgICAgIGR5OiB0aGlzLmR5VmFsdWUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHN0YWdlQXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPOiBPRkYnIDogJ0FVRElPOiBPTic7XG4gICAgdGhpcy5tdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIVUQoKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWwoKTtcbiAgICB0aGlzLmh1ZExldmVsTGFiZWwudGV4dENvbnRlbnQgPSBgU1RBR0UgJHtsdmwuaWR9IFx1MDBCNyAke2x2bC5uYW1lfWA7XG4gICAgdGhpcy5odWRTdWJ0aXRsZS50ZXh0Q29udGVudCA9IGx2bC5zdWJ0aXRsZTtcbiAgICBjb25zdCB1c2VkID0gdGhpcy5jb21tYW5kcy5sZW5ndGg7XG4gICAgdGhpcy5odWRCdWRnZXRQaWxsLnRleHRDb250ZW50ID0gYFNMT1RTICR7dXNlZH0gLyAke2x2bC5idWRnZXR9YDtcbiAgICB0aGlzLmh1ZEJ1ZGdldFBpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnZnVsbCcsIHVzZWQgPj0gbHZsLmJ1ZGdldCk7XG4gICAgdGhpcy5odWRTY29yZVZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGV2ZWxEb3RzKCk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxEb3RzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgTEVWRUxTLmZvckVhY2goKGx2bCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2x2bC1jaGlwJztcbiAgICAgIGlmIChpZHggPT09IHRoaXMubGV2ZWxJbmRleCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2N1cnJlbnQnKTtcbiAgICAgIGlmICh0aGlzLmNvbXBsZXRlZExldmVscy5oYXMobHZsLmlkKSkgYnRuLmNsYXNzTGlzdC5hZGQoJ2RvbmUnKTtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IFN0cmluZyhsdmwuaWQpO1xuICAgICAgYnRuLnRpdGxlID0gYFN0YWdlICR7bHZsLmlkfTogJHtsdmwubmFtZX1gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBzdGFnZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMubG9hZExldmVsKGlkeCwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubGV2ZWxEb3RzRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUXVldWVVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMucXVldWVDb3VudEVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5jb21tYW5kcy5sZW5ndGh9IC8gJHtsdmwuYnVkZ2V0fWA7XG4gICAgdGhpcy5xdWV1ZUxpc3RFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIGlmICh0aGlzLmNvbW1hbmRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgZW1wdHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGVtcHR5LmNsYXNzTmFtZSA9ICdxdWV1ZS1lbXB0eSc7XG4gICAgICBlbXB0eS50ZXh0Q29udGVudCA9ICdBZGQgU2xpZGUsIEZsaXAsIG9yIFR1cm4gY29tbWFuZHMgYWJvdmUgdG8gY2hvcmVvZ3JhcGggeW91ciBwb2x5Z29uLic7XG4gICAgICB0aGlzLnF1ZXVlTGlzdEVsLmFwcGVuZENoaWxkKGVtcHR5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb21tYW5kcy5mb3JFYWNoKChjbWQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYHF1ZXVlLWl0ZW0gdHlwZS0ke2NtZC50eXBlfWA7XG4gICAgICAgIGlmICh0aGlzLnN0YXR1cyA9PT0gJ3BsYXlpbmcnICYmIGlkeCA9PT0gdGhpcy5wbGF5U3RlcElkeCkge1xuICAgICAgICAgIGl0ZW0uY2xhc3NMaXN0LmFkZCgncnVubmluZycpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgbnVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBudW0uY2xhc3NOYW1lID0gJ3F1ZXVlLXN0ZXAtbnVtJztcbiAgICAgICAgbnVtLnRleHRDb250ZW50ID0gYCR7aWR4ICsgMX1gO1xuXG4gICAgICAgIGNvbnN0IHRhZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgdGFnLmNsYXNzTmFtZSA9ICdxdWV1ZS10YWcnO1xuICAgICAgICB0YWcudGV4dENvbnRlbnQgPSBmb3JtYXRDb21tYW5kU2hvcnRUYWcoY21kKTtcblxuICAgICAgICBjb25zdCBsYWJlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgbGFiZWwuY2xhc3NOYW1lID0gJ3F1ZXVlLWxhYmVsJztcbiAgICAgICAgbGFiZWwudGV4dENvbnRlbnQgPSBmb3JtYXRDb21tYW5kTGFiZWwoY21kKTtcblxuICAgICAgICBjb25zdCBybSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBybS50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIHJtLmNsYXNzTmFtZSA9ICdxdWV1ZS1ybSc7XG4gICAgICAgIHJtLnRleHRDb250ZW50ID0gJ1x1MDBENyc7XG4gICAgICAgIHJtLnRpdGxlID0gJ1JlbW92ZSBzdGVwJztcbiAgICAgICAgcm0uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYFJlbW92ZSBzdGVwICR7aWR4ICsgMX1gKTtcbiAgICAgICAgcm0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnJlbW92ZUNvbW1hbmQoaWR4KSk7XG5cbiAgICAgICAgaXRlbS5hcHBlbmQobnVtLCB0YWcsIGxhYmVsLCBybSk7XG4gICAgICAgIHRoaXMucXVldWVMaXN0RWwuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnBsYXlCdG4uZGlzYWJsZWQgPSB0aGlzLmNvbW1hbmRzLmxlbmd0aCA9PT0gMCB8fCB0aGlzLnN0YXR1cyA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucmV3aW5kQnRuLmRpc2FibGVkID0gdGhpcy5zdGF0dXMgPT09ICdlZGl0aW5nJyAmJiB0aGlzLnN0ZXBHaG9zdHMubGVuZ3RoID09PSAwO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCYW5uZXJVSSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0dXMgPT09ICd3b24nKSB7XG4gICAgICBjb25zdCBpc0xhc3QgPSB0aGlzLmxldmVsSW5kZXggKyAxID49IExFVkVMUy5sZW5ndGg7XG4gICAgICB0aGlzLmJhbm5lckVsLmNsYXNzTmFtZSA9ICdzdGF0dXMtYmFubmVyIHZpc2libGUgd2luJztcbiAgICAgIHRoaXMuYmFubmVyVGl0bGUudGV4dENvbnRlbnQgPSBpc0xhc3QgPyAnRklOQUxFIERPQ0tFRCEnIDogJ1NUQUdFIExJVCEnO1xuICAgICAgdGhpcy5iYW5uZXJEZXNjLnRleHRDb250ZW50ID0gJ0V4YWN0IHZlcnRleC1mb3ItdmVydGV4IGNvbmdydWVuY2UgYWNoaWV2ZWQuJztcbiAgICAgIHRoaXMuYmFubmVyTmV4dEJ0bi50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdGSU5JU0ggU0hPVycgOiAnTkVYVCBTVEFHRSc7XG4gICAgICB0aGlzLmJhbm5lck5leHRCdG4uc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtZmxleCc7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXR1cyA9PT0gJ21pc3NlZCcpIHtcbiAgICAgIHRoaXMuYmFubmVyRWwuY2xhc3NOYW1lID0gJ3N0YXR1cy1iYW5uZXIgdmlzaWJsZSBtaXNzJztcbiAgICAgIHRoaXMuYmFubmVyVGl0bGUudGV4dENvbnRlbnQgPSAnT0ZGIFRBUkdFVCc7XG4gICAgICB0aGlzLmJhbm5lckRlc2MudGV4dENvbnRlbnQgPSAnQ2hlY2sgdmVydGV4IGNvb3JkaW5hdGVzLCB0aGVuIFJld2luZCB0byBhZGp1c3QuJztcbiAgICAgIHRoaXMuYmFubmVyTmV4dEJ0bi5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJhbm5lckVsLmNsYXNzTmFtZSA9ICdzdGF0dXMtYmFubmVyJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICAvLyBGYWRlIG1vdGlvbiB0cmFpbHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy50cmFpbEdob3N0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy50cmFpbEdob3N0c1tpXS5hbHBoYSAtPSBkdCAqIDEuMTtcbiAgICAgIGlmICh0aGlzLnRyYWlsR2hvc3RzW2ldLmFscGhhIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmFpbEdob3N0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGNlbGVicmF0aW9uIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHNwLnggKz0gc3AudnggKiBkdDtcbiAgICAgIHNwLnkgKz0gc3AudnkgKiBkdDtcbiAgICAgIHNwLnZ4ICo9IE1hdGgucG93KDAuMjUsIGR0KTtcbiAgICAgIHNwLnZ5ICo9IE1hdGgucG93KDAuMjUsIGR0KTtcbiAgICAgIHNwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoc3AubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy53aW5UaW1lciA+IDApIHtcbiAgICAgIHRoaXMud2luVGltZXIgKz0gZHQ7XG4gICAgfVxuICAgIGlmICh0aGlzLm1pc3NUaW1lciA+IDApIHtcbiAgICAgIHRoaXMubWlzc1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5taXNzVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGJhY2tncm91bmQgY2hvcmVvZ3JhcGh5IGRlbW9cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZGVtb1RpbWVyICs9IGR0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFBsYXlpbmcgc2VxdWVuY2UgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc3RhdHVzID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMucGxheVN0ZXBUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IGNtZCA9IHRoaXMuY29tbWFuZHNbdGhpcy5wbGF5U3RlcElkeF07XG4gICAgICBpZiAoIWNtZCkge1xuICAgICAgICB0aGlzLmZpbmlzaFNlcXVlbmNlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHRoaXMucGxheVN0ZXBUaW1lciAvIFNURVBfRFVSQVRJT04pO1xuICAgICAgdGhpcy5hY3RpdmVWZXJ0aWNlcyA9IGludGVycG9sYXRlVHJhbnNmb3JtKHRoaXMuc3RlcFN0YXJ0VmVydGljZXMsIGNtZCwgdCk7XG5cbiAgICAgIC8vIEVtaXQgY3Jpc3AgZ2hvc3QgYWZ0ZXJpbWFnZXMgYWxvbmcgdGhlIG1vdGlvblxuICAgICAgdGhpcy50cmFpbEVtaXRUaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnRyYWlsRW1pdFRpbWVyID49IDAuMDg1ICYmIHQgPCAwLjk4KSB7XG4gICAgICAgIHRoaXMudHJhaWxFbWl0VGltZXIgPSAwO1xuICAgICAgICB0aGlzLnRyYWlsR2hvc3RzLnB1c2goe1xuICAgICAgICAgIHZlcnRpY2VzOiBjbG9uZVBvaW50cyh0aGlzLmFjdGl2ZVZlcnRpY2VzKSxcbiAgICAgICAgICBhbHBoYTogMC41MixcbiAgICAgICAgICBjb2xvcjogZ2V0Q29tbWFuZEFjY2VudENvbG9yKGNtZCksXG4gICAgICAgICAgc3RlcEluZGV4OiB0aGlzLnBsYXlTdGVwSWR4LFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMucGxheVN0ZXBUaW1lciA+PSBTVEVQX0RVUkFUSU9OICsgU1RFUF9QQVVTRSkge1xuICAgICAgICAvLyBTbmFwIGV4YWN0bHkgdG8gaW50ZWdlciBlbmRwb2ludFxuICAgICAgICB0aGlzLmFjdGl2ZVZlcnRpY2VzID0gY2xvbmVQb2ludHModGhpcy5zdGVwRW5kVmVydGljZXMpO1xuICAgICAgICB0aGlzLnN0ZXBHaG9zdHMucHVzaCh7XG4gICAgICAgICAgdmVydGljZXM6IGNsb25lUG9pbnRzKHRoaXMuYWN0aXZlVmVydGljZXMpLFxuICAgICAgICAgIHN0ZXBJbmRleDogdGhpcy5wbGF5U3RlcElkeCArIDEsXG4gICAgICAgICAgbGFiZWw6IGBTJHt0aGlzLnBsYXlTdGVwSWR4ICsgMX1gLFxuICAgICAgICB9KTtcblxuICAgICAgICB0aGlzLnBsYXlTdGVwSWR4ICs9IDE7XG4gICAgICAgIGlmICh0aGlzLnBsYXlTdGVwSWR4IDwgdGhpcy5jb21tYW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLmJlZ2luU3RlcCh0aGlzLnBsYXlTdGVwSWR4KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmZpbmlzaFNlcXVlbmNlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuY3VycmVudExldmVsKCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIFNtb290aCBsb29waW5nIGNob3Jlb2dyYXBoZWQgcG9seWdvbiBiZWhpbmQgdGhlIHRpdGxlIHNjcmVlblxuICAgICAgY29uc3Qgc2VnRHVyID0gMS40O1xuICAgICAgY29uc3QgdG90YWwgPSB0aGlzLmRlbW9DbWRzLmxlbmd0aDtcbiAgICAgIGNvbnN0IGN5Y2xlID0gKHRoaXMuZGVtb1RpbWVyIC8gc2VnRHVyKSAlIHRvdGFsO1xuICAgICAgY29uc3Qgc2VnSWR4ID0gTWF0aC5mbG9vcihjeWNsZSk7XG4gICAgICBjb25zdCBsb2NhbFQgPSBjeWNsZSAtIHNlZ0lkeDtcblxuICAgICAgbGV0IHN0YXJ0ViA9IGNsb25lUG9pbnRzKHRoaXMuZGVtb1N0YXJ0KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnSWR4OyBpKyspIHtcbiAgICAgICAgc3RhcnRWID0gYXBwbHlQb2x5Z29uVHJhbnNmb3JtKHN0YXJ0ViwgdGhpcy5kZW1vQ21kc1tpXSk7XG4gICAgICB9XG4gICAgICBjb25zdCBjbWQgPSB0aGlzLmRlbW9DbWRzW3NlZ0lkeF07XG4gICAgICBjb25zdCBlbmRWID0gYXBwbHlQb2x5Z29uVHJhbnNmb3JtKHN0YXJ0ViwgY21kKTtcbiAgICAgIGNvbnN0IGN1cnJWID0gaW50ZXJwb2xhdGVUcmFuc2Zvcm0oc3RhcnRWLCBjbWQsIE1hdGgubWluKDEsIGxvY2FsVCAqIDEuMTUpKTtcblxuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICAgIGFjdGl2ZVZlcnRpY2VzOiBjdXJyVixcbiAgICAgICAgdGFyZ2V0VmVydGljZXM6IGVuZFYsXG4gICAgICAgIHN0ZXBHaG9zdHM6IFt7IHZlcnRpY2VzOiBzdGFydFYsIHN0ZXBJbmRleDogMCwgbGFiZWw6ICcnIH1dLFxuICAgICAgICB0cmFpbEdob3N0czogW10sXG4gICAgICAgIHNwYXJrczogW10sXG4gICAgICAgIHN0YXR1czogJ3BsYXlpbmcnLFxuICAgICAgICBhY3RpdmVDb21tYW5kOiBjbWQsXG4gICAgICAgIHN0ZXBTdGFydFZlcnRpY2VzOiBzdGFydFYsXG4gICAgICAgIHN0ZXBFbmRWZXJ0aWNlczogZW5kVixcbiAgICAgICAgc3RlcFByb2dyZXNzOiBsb2NhbFQsXG4gICAgICAgIHdpblRpbWVyOiAwLFxuICAgICAgICBtaXNzVGltZXI6IDAsXG4gICAgICAgIGhvdmVyZWRHcmlkUG9pbnQ6IG51bGwsXG4gICAgICAgIGhvdmVyZWRBY3RpdmVWZXJ0ZXg6IG51bGwsXG4gICAgICAgIGhvdmVyZWRUYXJnZXRWZXJ0ZXg6IG51bGwsXG4gICAgICAgIHNob3dBbGxUYXJnZXRDb29yZHM6IGZhbHNlLFxuICAgICAgICBpc1RpdGxlRGVtbzogdHJ1ZSxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIGFjdGl2ZVZlcnRpY2VzOiB0aGlzLmFjdGl2ZVZlcnRpY2VzLFxuICAgICAgdGFyZ2V0VmVydGljZXM6IGx2bC50YXJnZXQsXG4gICAgICBzdGVwR2hvc3RzOiB0aGlzLnN0ZXBHaG9zdHMsXG4gICAgICB0cmFpbEdob3N0czogdGhpcy50cmFpbEdob3N0cyxcbiAgICAgIHNwYXJrczogdGhpcy5zcGFya3MsXG4gICAgICBzdGF0dXM6IHRoaXMuc3RhdHVzLFxuICAgICAgYWN0aXZlQ29tbWFuZDogdGhpcy5zdGF0dXMgPT09ICdwbGF5aW5nJyA/IHRoaXMuY29tbWFuZHNbdGhpcy5wbGF5U3RlcElkeF0gPz8gbnVsbCA6IG51bGwsXG4gICAgICBzdGVwU3RhcnRWZXJ0aWNlczogdGhpcy5zdGVwU3RhcnRWZXJ0aWNlcyxcbiAgICAgIHN0ZXBFbmRWZXJ0aWNlczogdGhpcy5zdGVwRW5kVmVydGljZXMsXG4gICAgICBzdGVwUHJvZ3Jlc3M6IE1hdGgubWluKDEsIHRoaXMucGxheVN0ZXBUaW1lciAvIFNURVBfRFVSQVRJT04pLFxuICAgICAgd2luVGltZXI6IHRoaXMud2luVGltZXIsXG4gICAgICBtaXNzVGltZXI6IHRoaXMubWlzc1RpbWVyLFxuICAgICAgaG92ZXJlZEdyaWRQb2ludDogdGhpcy5ob3ZlcmVkR3JpZFBvaW50LFxuICAgICAgaG92ZXJlZEFjdGl2ZVZlcnRleDogdGhpcy5ob3ZlcmVkQWN0aXZlVmVydGV4LFxuICAgICAgaG92ZXJlZFRhcmdldFZlcnRleDogdGhpcy5ob3ZlcmVkVGFyZ2V0VmVydGV4LFxuICAgICAgc2hvd0FsbFRhcmdldENvb3JkczogdGhpcy5zaG93VGFyZ2V0Q29vcmRzLFxuICAgICAgaXNUaXRsZURlbW86IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcblxuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICB9XG5cbiAgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuY3VycmVudExldmVsKCk7XG4gICAgY29uc3QgYyA9IGdldENlbnRyb2lkKHRoaXMuYWN0aXZlVmVydGljZXMpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsSWQ6IGx2bC5pZCxcbiAgICAgIGxldmVsTmFtZTogbHZsLm5hbWUsXG4gICAgICB0b3RhbExldmVsczogTEVWRUxTLmxlbmd0aCxcbiAgICAgIGJ1ZGdldDogbHZsLmJ1ZGdldCxcbiAgICAgIHN0YXR1czogdGhpcy5zdGF0dXMsXG4gICAgICBjb21tYW5kc0NvdW50OiB0aGlzLmNvbW1hbmRzLmxlbmd0aCxcbiAgICAgIGNvbXBsZXRlZENvdW50OiB0aGlzLmNvbXBsZXRlZExldmVscy5zaXplLFxuICAgICAgbXV0ZWQ6IHN0YWdlQXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoYy54ICogMTAwKSAvIDEwMCxcbiAgICAgICAgeTogTWF0aC5yb3VuZChjLnkgKiAxMDApIC8gMTAwLFxuICAgICAgICB2ZXJ0aWNlczogY2xvbmVQb2ludHModGhpcy5hY3RpdmVWZXJ0aWNlcyksXG4gICAgICB9LFxuICAgICAgdGFyZ2V0VmVydGljZXM6IGNsb25lUG9pbnRzKGx2bC50YXJnZXQpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIGdhbWUuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHRoaXMuc2ltKHNlY29uZHMpLFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIGxvYWRMZXZlbDogKGlkeDogbnVtYmVyKSA9PiB0aGlzLmxvYWRMZXZlbChpZHgsIGZhbHNlKSxcbiAgICAgIGFkZENvbW1hbmQ6IChjbWQ6IFRyYW5zZm9ybUNvbW1hbmQpID0+IHRoaXMuYWRkQ29tbWFuZChjbWQpLFxuICAgICAgcmVtb3ZlQ29tbWFuZDogKGlkeDogbnVtYmVyKSA9PiB0aGlzLnJlbW92ZUNvbW1hbmQoaWR4KSxcbiAgICAgIGNsZWFyQ29tbWFuZHM6ICgpID0+IHRoaXMuY2xlYXJDb21tYW5kcygpLFxuICAgICAgcGxheVNlcXVlbmNlOiAoKSA9PiB0aGlzLnBsYXlTZXF1ZW5jZSgpLFxuICAgICAgcmV3aW5kOiAoKSA9PiB0aGlzLnJld2luZChmYWxzZSksXG4gICAgfTtcbiAgICBjb25zdCBnYW1lID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy5yZXNpemVPYnNlcnZlcj8uZGlzY29ubmVjdCgpO1xuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IE5lb25HcmlkR2FtZSgpO1xudm9pZCBhcHAuaW5pdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FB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
