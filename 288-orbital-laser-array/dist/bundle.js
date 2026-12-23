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
  var OrbitalAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    humOsc1 = null;
    humOsc2 = null;
    humFilter = null;
    humGain = null;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "orbital_laser_array_muted"
      });
      void this.manager.load({ bgm: "assets/audio/bgm_orbital.mp3" }).then((res) => {
        if (res.loaded.includes("bgm")) {
          this.bgmLoaded = true;
          if (this.bgmStarted) {
            this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
          }
        }
      }).catch(() => {
      });
    }
    unlock() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        if (this.bgmLoaded) {
          this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
        }
      }
      this.ensureHumNodes();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.unlock();
      const muted = this.manager.toggleMute();
      if (muted) {
        this.updateAlignmentHum(0, false);
      }
      return muted;
    }
    ensureHumNodes() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.humGain) return;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;
      filter.Q.value = 4;
      const gain = ctx.createGain();
      gain.gain.value = 1e-4;
      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.value = 110;
      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.value = 165;
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc1.start();
      osc2.start();
      this.humOsc1 = osc1;
      this.humOsc2 = osc2;
      this.humFilter = filter;
      this.humGain = gain;
    }
    /**
     * Modulates the resonant futuristic hum as the beam approaches alignment (0..1).
     */
    updateAlignmentHum(proximity01, active) {
      const ctx = this.manager.context;
      if (!ctx || !this.humGain || !this.humOsc1 || !this.humOsc2 || !this.humFilter) return;
      const now = ctx.currentTime;
      const clamped = Math.max(0, Math.min(1, proximity01));
      if (!active || this.manager.isMuted()) {
        this.humGain.gain.setTargetAtTime(1e-4, now, 0.08);
        return;
      }
      const targetGain = 0.012 + clamped * clamped * 0.055;
      const baseFreq = 98 + clamped * 88;
      const fifthFreq = baseFreq * (clamped > 0.96 ? 1.5 : 1.498);
      const cutoff = 280 + clamped * 1450;
      this.humGain.gain.setTargetAtTime(targetGain, now, 0.07);
      this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.07);
      this.humOsc2.frequency.setTargetAtTime(fifthFreq, now, 0.07);
      this.humFilter.frequency.setTargetAtTime(cutoff, now, 0.07);
    }
    /** Crisp telemetry tick when adjusting b, rise, or run */
    playTick(stepIndex = 0) {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = 560 + Math.max(-8, Math.min(8, stepIndex)) * 28;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.032);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 5e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.055);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    /** Subtle chirp when switching Dial <-> Equation mode */
    playModeSwitch() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.09);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.1);
    }
    /** Satisfying laser discharge + harmonic relay lock-in chime */
    playLaserLock(beaconCount = 3) {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const beamOsc = ctx.createOscillator();
      const beamGain = ctx.createGain();
      beamOsc.type = "sawtooth";
      beamOsc.frequency.setValueAtTime(220, now);
      beamOsc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      beamOsc.frequency.exponentialRampToValueAtTime(440, now + 0.38);
      const beamFilter = ctx.createBiquadFilter();
      beamFilter.type = "bandpass";
      beamFilter.frequency.setValueAtTime(1200, now);
      beamFilter.Q.value = 2.2;
      beamGain.gain.setValueAtTime(1e-3, now);
      beamGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      beamGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.42);
      beamOsc.connect(beamFilter);
      beamFilter.connect(beamGain);
      beamGain.connect(bus);
      beamOsc.start(now);
      beamOsc.stop(now + 0.44);
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const count = Math.max(2, Math.min(4, beaconCount + 1));
      for (let i = 0; i < count; i++) {
        const start = now + 0.05 + i * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[i], start);
        gain.gain.setValueAtTime(1e-3, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.42);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(start);
        osc.stop(start + 0.44);
      }
    }
    /** Low telemetry buzz on a miss */
    playLaserMiss() {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "sawtooth";
      osc2.type = "square";
      osc1.frequency.setValueAtTime(148, now);
      osc1.frequency.linearRampToValueAtTime(98, now + 0.28);
      osc2.frequency.setValueAtTime(140, now);
      osc2.frequency.linearRampToValueAtTime(92, now + 0.28);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.34);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.36);
      osc2.stop(now + 0.36);
    }
  };

  // src/math.ts
  var GRID_MIN = -8;
  var GRID_MAX = 8;
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }
  function reduceFraction(rise, run) {
    if (run === 0) return { rise: 0, run: 1 };
    let n = Math.round(rise);
    let d = Math.round(run);
    if (d < 0) {
      n = -n;
      d = -d;
    }
    if (n === 0) return { rise: 0, run: 1 };
    const g = gcd(n, d);
    return { rise: n / g, run: d / g };
  }
  function formatSlope(rise, run) {
    const { rise: n, run: d } = reduceFraction(rise, run);
    if (n === 0) return "0";
    if (d === 1) return `${n}`;
    return `${n}/${d}`;
  }
  function formatEquation(rise, run, b) {
    const { rise: n, run: d } = reduceFraction(rise, run);
    const bInt = Math.round(b);
    if (n === 0) {
      return `y = ${bInt}`;
    }
    let slopePart;
    if (d === 1) {
      if (n === 1) slopePart = "x";
      else if (n === -1) slopePart = "-x";
      else slopePart = `${n}x`;
    } else {
      slopePart = `${n}/${d}x`;
    }
    if (bInt === 0) {
      return `y = ${slopePart}`;
    }
    if (bInt > 0) {
      return `y = ${slopePart} + ${bInt}`;
    }
    return `y = ${slopePart} - ${Math.abs(bInt)}`;
  }
  function pointLineDistance(px, py, rise, run, b) {
    const A = rise;
    const B = -run;
    const C = run * b;
    const denom = Math.hypot(A, B);
    if (denom < 1e-9) return Infinity;
    return Math.abs(A * px + B * py + C) / denom;
  }
  function evaluateLine(x, rise, run, b) {
    return rise / run * x + b;
  }
  function parseNumberOrFraction(token) {
    const clean = token.trim();
    if (!clean) return null;
    if (clean.includes("/")) {
      const parts = clean.split("/");
      if (parts.length !== 2) return null;
      const n = Number(parts[0]);
      const d = Number(parts[1]);
      if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
      if (!Number.isInteger(n) || !Number.isInteger(d)) return null;
      const red = reduceFraction(n, d);
      return { num: red.rise, den: red.run };
    }
    const val = Number(clean);
    if (!Number.isFinite(val)) return null;
    if (Number.isInteger(val)) return { num: val, den: 1 };
    for (let d = 1; d <= 8; d++) {
      const n = Math.round(val * d);
      if (Math.abs(n / d - val) < 1e-4) {
        const red = reduceFraction(n, d);
        return { num: red.rise, den: red.run };
      }
    }
    return null;
  }
  function parseEquation(raw) {
    const s0 = raw.replace(/\s+/g, "").replace(/−/g, "-").toLowerCase();
    if (!s0) {
      return { valid: false, rise: 0, run: 1, b: 0, error: "Enter an equation like y = 2x - 1" };
    }
    let rhs = s0;
    if (s0.includes("=")) {
      const halves = s0.split("=");
      if (halves.length !== 2) {
        return { valid: false, rise: 0, run: 1, b: 0, error: 'Use a single "=" sign' };
      }
      if (halves[0] === "y") {
        rhs = halves[1];
      } else if (halves[1] === "y") {
        rhs = halves[0];
      } else {
        return { valid: false, rise: 0, run: 1, b: 0, error: "Start with y = ..." };
      }
    }
    if (!rhs) {
      return { valid: false, rise: 0, run: 1, b: 0, error: "Incomplete equation after =" };
    }
    const terms = [];
    let cur = "";
    for (let i = 0; i < rhs.length; i++) {
      const ch = rhs[i];
      if ((ch === "+" || ch === "-") && i > 0 && rhs[i - 1] !== "/") {
        if (cur) terms.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) terms.push(cur);
    let hasX = false;
    let slopeNum = 0;
    let slopeDen = 1;
    let bVal = 0;
    for (const term of terms) {
      if (term.includes("x")) {
        if (hasX) {
          return { valid: false, rise: 0, run: 1, b: 0, error: "Combine x terms into a single mx" };
        }
        hasX = true;
        let coefStr = term.replace(/[()]/g, "");
        const fracWithXInNum = coefStr.match(/^([+-]?\d*)x\/(\d+)$/);
        if (fracWithXInNum) {
          const nPart = fracWithXInNum[1];
          const n = nPart === "" || nPart === "+" ? 1 : nPart === "-" ? -1 : Number(nPart);
          const d = Number(fracWithXInNum[2]);
          if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) {
            return { valid: false, rise: 0, run: 1, b: 0, error: "Invalid slope fraction" };
          }
          const red2 = reduceFraction(n, d);
          slopeNum = red2.rise;
          slopeDen = red2.run;
        } else {
          if (!coefStr.endsWith("x")) {
            return { valid: false, rise: 0, run: 1, b: 0, error: "Write slope before x (e.g. 2/3x)" };
          }
          coefStr = coefStr.slice(0, -1);
          if (coefStr === "" || coefStr === "+") {
            slopeNum = 1;
            slopeDen = 1;
          } else if (coefStr === "-") {
            slopeNum = -1;
            slopeDen = 1;
          } else {
            const parsed = parseNumberOrFraction(coefStr);
            if (!parsed) {
              return { valid: false, rise: 0, run: 1, b: 0, error: "Use integer or simple fraction slope" };
            }
            slopeNum = parsed.num;
            slopeDen = parsed.den;
          }
        }
      } else {
        const parsed = parseNumberOrFraction(term);
        if (!parsed || parsed.den !== 1) {
          return { valid: false, rise: 0, run: 1, b: 0, error: "y-intercept (b) must be an integer" };
        }
        bVal += parsed.num;
      }
    }
    if (bVal < GRID_MIN || bVal > GRID_MAX) {
      return {
        valid: false,
        rise: 0,
        run: 1,
        b: 0,
        error: `y-intercept must be between ${GRID_MIN} and ${GRID_MAX}`
      };
    }
    if (Math.abs(slopeNum) > 12 || slopeDen > 12) {
      return { valid: false, rise: 0, run: 1, b: 0, error: "Slope values out of array range" };
    }
    const red = reduceFraction(slopeNum, slopeDen);
    return { valid: true, rise: red.rise, run: red.run, b: bVal };
  }
  function diagnoseMiss(rise, run, b, beacons, targetRise, targetRun, targetB) {
    const playerSlope = rise / run;
    const targetSlope = targetRise / targetRun;
    const hasDrifting = beacons.some((bc) => Boolean(bc.drift));
    const slopeMatch = Math.abs(playerSlope - targetSlope) < 1e-4;
    const signInverted = targetSlope !== 0 && Math.abs(playerSlope + targetSlope) < 1e-4;
    const bMatch = b === targetB;
    if (slopeMatch && bMatch && hasDrifting) {
      return "MISS \u2014 Equation locked! Time FIRE as the drifting beacon crosses the beam.";
    }
    if (signInverted && bMatch) {
      return "MISS \u2014 Slope sign inverted! Check + vs \u2212 direction.";
    }
    if (slopeMatch && !bMatch) {
      return "MISS \u2014 Parallel beam! Adjust the y-intercept (b).";
    }
    if (!slopeMatch && bMatch) {
      return "MISS \u2014 y-intercept (b) is right; tune slope (rise / run).";
    }
    if (signInverted && !bMatch) {
      return "MISS \u2014 Check slope sign (\xB1) and y-intercept (b).";
    }
    const aligned = beacons.filter((bc) => bc.aligned).length;
    if (aligned > 0) {
      return `MISS \u2014 ${aligned}/${beacons.length} beacons threaded. Check slope & intercept.`;
    }
    return "MISS \u2014 Adjust y-intercept (b) and slope (rise / run) to align.";
  }

  // src/levels.ts
  var HANDCRAFTED_WAVES = [
    {
      waveNumber: 1,
      title: "Calibration Alignment",
      hint: "Drag the cyan emitter (b) on the y-axis and tune slope (m) to thread both beacons.",
      recommendedMode: "dial",
      targetRise: 1,
      targetRun: 1,
      targetB: 2,
      beacons: [
        { x: 2, y: 4 },
        { x: 5, y: 7 }
      ],
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 2,
      title: "Sub-Zero Intercept",
      hint: "Negative y-intercept! Slide the emitter below the x-axis and increase rise.",
      recommendedMode: "dial",
      targetRise: 2,
      targetRun: 1,
      targetB: -3,
      beacons: [
        { x: 1, y: -1 },
        { x: 4, y: 5 }
      ],
      startB: 1,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 3,
      title: "Inverted Orbit",
      hint: "Line descends left-to-right \u2014 use negative slope (tap \xB1 or lower Rise).",
      recommendedMode: "dial",
      targetRise: -1,
      targetRun: 1,
      targetB: 4,
      beacons: [
        { x: -2, y: 6 },
        { x: 3, y: 1 },
        { x: 6, y: -2 }
      ],
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 4,
      title: "Fractional Slope Relay",
      hint: "Tune both RISE and RUN (m = rise/run) to thread a gentle fractional incline.",
      recommendedMode: "dial",
      targetRise: 1,
      targetRun: 2,
      targetB: -1,
      beacons: [
        { x: -4, y: -3 },
        { x: 2, y: 0 },
        { x: 6, y: 2 }
      ],
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 5,
      title: "Direct Telemetry Input",
      hint: "Read the two beacon coordinates and type the exact y = mx + b equation!",
      recommendedMode: "equation",
      targetRise: -2,
      targetRun: 1,
      targetB: 3,
      beacons: [
        { x: -2, y: 7 },
        { x: 2, y: -1 },
        { x: 4, y: -5 }
      ],
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 6,
      title: "Descending Fraction",
      hint: "Find the negative fractional slope connecting all three orbital nodes.",
      recommendedMode: "dial",
      targetRise: -2,
      targetRun: 3,
      targetB: 2,
      beacons: [
        { x: -6, y: 6 },
        { x: 3, y: 0 },
        { x: 6, y: -2 }
      ],
      startB: 0,
      startRise: -1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 7,
      title: "Zero-Slope Horizon",
      hint: "A horizontal relay chain has slope m = 0 (y = b).",
      recommendedMode: "dial",
      targetRise: 0,
      targetRun: 1,
      targetB: 3,
      beacons: [
        { x: -5, y: 3 },
        { x: 2, y: 3 },
        { x: 6, y: 3 }
      ],
      startB: -1,
      startRise: 1,
      startRun: 2,
      showCoords: true
    },
    {
      waveNumber: 8,
      title: "Drifting Relay Intercept",
      hint: "Align with the magenta beacon\u2019s crossing node and FIRE as it threads the beam!",
      recommendedMode: "dial",
      targetRise: 1,
      targetRun: 2,
      targetB: 1,
      beacons: [
        { x: -4, y: -1 },
        {
          x: 4,
          y: 3,
          drift: { dx: 0, dy: 2.2, speed: 1.15, phase: 0.4 }
        }
      ],
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 9,
      title: "Precision Equation Lock",
      hint: "Calculate m = rise/run and b from the plotted nodes, then type y = mx + b.",
      recommendedMode: "equation",
      targetRise: 3,
      targetRun: 4,
      targetB: -2,
      beacons: [
        { x: -4, y: -5 },
        { x: 4, y: 1 },
        { x: 8, y: 4 }
      ],
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    },
    {
      waveNumber: 10,
      title: "Orbital Drift Gauntlet",
      hint: "Thread the stationary anchors and time your shot as the drifting node crosses!",
      recommendedMode: "dial",
      targetRise: -3,
      targetRun: 2,
      targetB: 4,
      beacons: [
        { x: -2, y: 7 },
        { x: 4, y: -2 },
        {
          x: 2,
          y: 1,
          drift: { dx: 2.4, dy: 0, speed: 1.3, phase: 1.2 }
        }
      ],
      startB: 0,
      startRise: -1,
      startRun: 1,
      showCoords: true
    }
  ];
  function seededRandom(seed) {
    let s = seed * 1664525 + 1013904223 >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function getWaveConfig(waveNumber) {
    if (waveNumber >= 1 && waveNumber <= HANDCRAFTED_WAVES.length) {
      return HANDCRAFTED_WAVES[waveNumber - 1];
    }
    const rng = seededRandom(waveNumber * 7919 + 31);
    const candidateSlopes = [
      [1, 2],
      [-1, 2],
      [2, 3],
      [-2, 3],
      [3, 2],
      [-3, 2],
      [3, 4],
      [-3, 4],
      [1, 3],
      [-1, 3],
      [2, 1],
      [-2, 1],
      [1, 1],
      [-1, 1],
      [4, 3],
      [-4, 3]
    ];
    let targetRise = 1;
    let targetRun = 2;
    let targetB = 0;
    let latticePoints = [];
    for (let attempt = 0; attempt < 25; attempt++) {
      const [r, d] = candidateSlopes[Math.floor(rng() * candidateSlopes.length)];
      const red = reduceFraction(r, d);
      const b = Math.floor(rng() * 11) - 5;
      const pts = [];
      for (let k = -7; k <= 7; k++) {
        const x = k * red.run;
        const y = k * red.rise + b;
        if (x !== 0 && x >= -7 && x <= 7 && y >= -7 && y <= 7) {
          pts.push({ x, y });
        }
      }
      if (pts.length >= 3) {
        targetRise = red.rise;
        targetRun = red.run;
        targetB = b;
        latticePoints = pts;
        break;
      }
    }
    const picked = [
      latticePoints[0],
      latticePoints[Math.floor(latticePoints.length / 2)],
      latticePoints[latticePoints.length - 1]
    ];
    const isEquationWave = waveNumber % 3 === 0;
    const hasDrift = !isEquationWave && waveNumber % 2 === 0;
    if (hasDrift) {
      const driftHorizontal = rng() > 0.5;
      picked[picked.length - 1] = {
        ...picked[picked.length - 1],
        drift: {
          dx: driftHorizontal ? 2.2 : 0,
          dy: driftHorizontal ? 0 : 2.2,
          speed: Math.min(1.8, 1.1 + (waveNumber - 10) * 0.06),
          phase: rng() * Math.PI * 2
        }
      };
    }
    return {
      waveNumber,
      title: `Deep-Space Sector ${waveNumber}`,
      hint: isEquationWave ? "Equation Challenge: Type y = mx + b to lock all relay nodes!" : hasDrift ? "Align the beam and time FIRE when the drifting beacon crosses!" : "Tune y-intercept (b) and slope (m = rise/run) to lock the relay chain.",
      recommendedMode: isEquationWave ? "equation" : "dial",
      targetRise,
      targetRun,
      targetB,
      beacons: picked,
      startB: 0,
      startRise: 1,
      startRun: 1,
      showCoords: true
    };
  }

  // src/renderer.ts
  var OrbitalRenderer = class {
    canvas;
    ctx;
    dpr = 1;
    width = 1280;
    height = 720;
    gridRect = { x: 80, y: 80, size: 520, cell: 32.5 };
    bgImg;
    emitterImg;
    beaconImg;
    beaconLockedImg;
    beaconDriftImg;
    stars = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.bgImg = this.loadImage("assets/backgrounds/space_backdrop.png");
      this.emitterImg = this.loadImage("assets/sprites/satellite_emitter.png");
      this.beaconImg = this.loadImage("assets/sprites/relay_beacon.png");
      this.beaconLockedImg = this.loadImage("assets/sprites/relay_beacon_locked.png");
      this.beaconDriftImg = this.loadImage("assets/sprites/relay_beacon_drift.png");
      for (let i = 0; i < 65; i++) {
        this.stars.push({
          nx: (i * 1973 + 311) % 1e3 / 1e3,
          ny: (i * 3571 + 617) % 1e3 / 1e3,
          r: 0.7 + i * 29 % 10 * 0.14,
          phase: i * 1.37 % (Math.PI * 2),
          speed: 0.8 + i % 5 * 0.35
        });
      }
    }
    loadImage(src) {
      const img = new Image();
      img.src = src;
      return img;
    }
    resize(gridSpacerEl, hintBannerEl) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      let areaX = 18;
      let areaY = 24;
      let areaW = this.width - 36;
      let areaH = this.height - 48;
      if (gridSpacerEl) {
        const rect = gridSpacerEl.getBoundingClientRect();
        if (rect.width > 100 && rect.height > 100) {
          const hintH = hintBannerEl ? hintBannerEl.getBoundingClientRect().height + 10 : 34;
          areaX = rect.left + 12;
          areaY = rect.top + hintH;
          areaW = Math.max(200, rect.width - 24);
          areaH = Math.max(200, rect.height - hintH - 12);
        }
      }
      const pad = 18;
      const rawSize = Math.max(180, Math.min(areaW - pad * 2, areaH - pad * 2, 680));
      const span = GRID_MAX - GRID_MIN;
      const cell = rawSize / span;
      const size = cell * span;
      this.gridRect = {
        x: Math.round(areaX + (areaW - size) * 0.5),
        y: Math.round(areaY + (areaH - size) * 0.5),
        size,
        cell
      };
    }
    gridToScreen(gx, gy) {
      const { x, y, cell } = this.gridRect;
      return {
        x: x + (gx - GRID_MIN) * cell,
        y: y + (GRID_MAX - gy) * cell
      };
    }
    screenToGrid(sx, sy) {
      const { x, y, cell } = this.gridRect;
      return {
        gx: GRID_MIN + (sx - x) / cell,
        gy: GRID_MAX - (sy - y) / cell
      };
    }
    render(state) {
      const ctx = this.ctx;
      ctx.save();
      if (state.shakeTime > 0) {
        const mag = Math.min(6, state.shakeTime * 22);
        const ox = Math.sin(state.time * 75) * mag;
        const oy = Math.cos(state.time * 91) * mag;
        ctx.translate(ox, oy);
      }
      this.drawBackdrop(state.time);
      this.drawCoordinatePlane(state);
      this.drawDriftTracks(state);
      if (state.mode === "dial") {
        this.drawSlopeTriangle(state);
      }
      this.drawLaserBeam(state);
      this.drawBeacons(state);
      this.drawEmitter(state);
      if (state.mode === "dial") {
        this.drawSlopeHandle(state);
      }
      this.drawEffects(state);
      ctx.restore();
    }
    drawBackdrop(time) {
      const ctx = this.ctx;
      ctx.fillStyle = "#060A14";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
        const iw = this.bgImg.naturalWidth;
        const ih = this.bgImg.naturalHeight;
        const scale = Math.max(this.width / iw, this.height / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.restore();
      }
      ctx.save();
      for (const s of this.stars) {
        const alpha = 0.18 + 0.38 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
        ctx.fillStyle = `rgba(185, 238, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.nx * this.width, s.ny * this.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCoordinatePlane(state) {
      const ctx = this.ctx;
      const { x, y, size, cell } = this.gridRect;
      const pad = Math.min(18, cell * 0.55);
      ctx.save();
      ctx.fillStyle = "rgba(7, 14, 28, 0.78)";
      ctx.strokeStyle = state.allAligned ? "rgba(0, 255, 163, 0.45)" : "rgba(0, 240, 255, 0.25)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, x - pad, y - pad, size + pad * 2, size + pad * 2, 12);
      ctx.fill();
      ctx.stroke();
      const bLen = 14;
      ctx.strokeStyle = "rgba(0, 240, 255, 0.65)";
      ctx.lineWidth = 2;
      const bx0 = x - pad;
      const by0 = y - pad;
      const bx1 = x + size + pad;
      const by1 = y + size + pad;
      const corners = [
        [bx0, by0, 1, 1],
        [bx1, by0, -1, 1],
        [bx0, by1, 1, -1],
        [bx1, by1, -1, -1]
      ];
      for (const [cx, cy, sx, sy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + sy * bLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + sx * bLen, cy);
        ctx.stroke();
      }
      for (let i = GRID_MIN; i <= GRID_MAX; i++) {
        const px = Math.round(x + (i - GRID_MIN) * cell) + 0.5;
        const py = Math.round(y + (GRID_MAX - i) * cell) + 0.5;
        const isMajor = i % 2 === 0;
        ctx.strokeStyle = isMajor ? "rgba(56, 152, 210, 0.24)" : "rgba(34, 96, 148, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + size, py);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(120, 220, 255, 0.2)";
      for (let gx = GRID_MIN; gx <= GRID_MAX; gx += 2) {
        for (let gy = GRID_MIN; gy <= GRID_MAX; gy += 2) {
          const pt = this.gridToScreen(gx, gy);
          ctx.fillRect(pt.x - 1, pt.y - 1, 2, 2);
        }
      }
      const origin = this.gridToScreen(0, 0);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.62)";
      ctx.lineWidth = 2;
      ctx.shadowColor = "rgba(0, 240, 255, 0.45)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(x, origin.y);
      ctx.lineTo(x + size, origin.y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.82)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(origin.x, y);
      ctx.lineTo(origin.x, y + size);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#00F0FF";
      ctx.beginPath();
      ctx.moveTo(x + size + 5, origin.y);
      ctx.lineTo(x + size - 4, origin.y - 4);
      ctx.lineTo(x + size - 4, origin.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(origin.x, y - 5);
      ctx.lineTo(origin.x - 4, y + 4);
      ctx.lineTo(origin.x + 4, y + 4);
      ctx.closePath();
      ctx.fill();
      const labelFontSize = Math.max(11, Math.min(14, Math.round(cell * 0.42)));
      ctx.font = `700 ${labelFontSize}px "Space Mono", monospace`;
      ctx.fillStyle = "#7DF9FF";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText("x", x + size - 2, origin.y - 7);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("y", origin.x + 8, y + 2);
      const step = cell < 21 ? 2 : 1;
      const tickFont = Math.max(9, Math.min(11, Math.round(cell * 0.34)));
      ctx.font = `700 ${tickFont}px "Space Mono", monospace`;
      ctx.fillStyle = "rgba(170, 215, 242, 0.8)";
      for (let i = GRID_MIN; i <= GRID_MAX; i++) {
        if (i === 0) continue;
        if (i % step !== 0) continue;
        const px = x + (i - GRID_MIN) * cell;
        const py = y + (GRID_MAX - i) * cell;
        ctx.strokeStyle = "rgba(0, 240, 255, 0.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, origin.y - 3);
        ctx.lineTo(px, origin.y + 3);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(String(i), px, origin.y + 5);
        ctx.beginPath();
        ctx.moveTo(origin.x - 3, py);
        ctx.lineTo(origin.x + 3, py);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), origin.x - 6, py);
      }
      ctx.fillStyle = "rgba(170, 215, 242, 0.65)";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText("0", origin.x - 5, origin.y + 4);
      ctx.restore();
    }
    drawDriftTracks(state) {
      const ctx = this.ctx;
      for (const bc of state.beacons) {
        if (!bc.drift) continue;
        const p1 = this.gridToScreen(bc.anchorX - bc.drift.dx, bc.anchorY - bc.drift.dy);
        const p2 = this.gridToScreen(bc.anchorX + bc.drift.dx, bc.anchorY + bc.drift.dy);
        const anchor = this.gridToScreen(bc.anchorX, bc.anchorY);
        ctx.save();
        ctx.strokeStyle = "rgba(244, 114, 182, 0.42)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const d = 6;
        ctx.strokeStyle = "rgba(244, 114, 182, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y - d);
        ctx.lineTo(anchor.x + d, anchor.y);
        ctx.lineTo(anchor.x, anchor.y + d);
        ctx.lineTo(anchor.x - d, anchor.y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    }
    drawSlopeTriangle(state) {
      const { rise, run, b } = state;
      if (rise === 0) return;
      const dir = b + rise <= GRID_MAX && b + rise >= GRID_MIN && run <= GRID_MAX ? 1 : -1;
      const x1 = 0;
      const y1 = b;
      const x2 = dir * run;
      const y2 = b + dir * rise;
      if (x2 < GRID_MIN || x2 > GRID_MAX || y2 < GRID_MIN || y2 > GRID_MAX) return;
      const pStart = this.gridToScreen(x1, y1);
      const pCorner = this.gridToScreen(x2, y1);
      const pEnd = this.gridToScreen(x2, y2);
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pCorner.x, pCorner.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const drawBadge = (txt, cx, cy) => {
        ctx.font = '700 10px "Space Mono", monospace';
        const tw = ctx.measureText(txt).width;
        const bw = tw + 8;
        const bh = 15;
        ctx.fillStyle = "rgba(6, 13, 26, 0.85)";
        this.roundRect(ctx, cx - bw * 0.5, cy - bh * 0.5, bw, bh, 3);
        ctx.fill();
        ctx.fillStyle = "rgba(125, 249, 255, 0.95)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, cx, cy + 0.5);
      };
      const runMidX = (pStart.x + pCorner.x) * 0.5 + (run === 1 ? dir * 10 : 0);
      const runY = pCorner.y + (dir * rise > 0 ? 15 : -15);
      drawBadge(`+${Math.abs(run)}`, runMidX, runY);
      const riseVal = dir * rise;
      const riseX = pCorner.x + (dir > 0 ? 22 : -22);
      const riseMidY = (pCorner.y + pEnd.y) * 0.5;
      drawBadge(`${riseVal > 0 ? "+" : ""}${riseVal}`, riseX, riseMidY);
      ctx.restore();
    }
    /** Computes the two endpoints of the infinite line clipped to [GRID_MIN, GRID_MAX]^2 */
    clipLineToGrid(rise, run, b) {
      const pts = [];
      const eps = 1e-6;
      for (const gx of [GRID_MIN, GRID_MAX]) {
        const gy = evaluateLine(gx, rise, run, b);
        if (gy >= GRID_MIN - eps && gy <= GRID_MAX + eps) {
          pts.push({ gx, gy: Math.max(GRID_MIN, Math.min(GRID_MAX, gy)) });
        }
      }
      if (Math.abs(rise) > eps) {
        for (const gy of [GRID_MIN, GRID_MAX]) {
          const gx = (gy - b) * run / rise;
          if (gx >= GRID_MIN - eps && gx <= GRID_MAX + eps) {
            pts.push({ gx: Math.max(GRID_MIN, Math.min(GRID_MAX, gx)), gy });
          }
        }
      }
      const unique = [];
      for (const p of pts) {
        if (!unique.some((u) => Math.hypot(u.gx - p.gx, u.gy - p.gy) < 1e-3)) {
          unique.push(p);
        }
      }
      if (unique.length < 2) return null;
      unique.sort((a, bPt) => a.gx - bPt.gx);
      return [
        this.gridToScreen(unique[0].gx, unique[0].gy),
        this.gridToScreen(unique[unique.length - 1].gx, unique[unique.length - 1].gy)
      ];
    }
    drawLaserBeam(state) {
      const seg = this.clipLineToGrid(state.rise, state.run, state.b);
      if (!seg) return;
      const [p1, p2] = seg;
      const ctx = this.ctx;
      const isMiss = state.fireFlash < 0;
      const isHit = state.fireFlash > 0;
      const flashAmt = Math.abs(state.fireFlash);
      const outerColor = isMiss ? "rgba(255, 77, 106, 0.72)" : isHit || state.allAligned ? "rgba(0, 255, 195, 0.85)" : "rgba(0, 240, 255, 0.65)";
      const coreColor = isMiss ? "#FFD1D9" : isHit ? "#FFFFFF" : "#D8FFFF";
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 7);
      const outerWidth = (isHit ? 14 : isMiss ? 10 : state.allAligned ? 10 : 7) + flashAmt * 8 + pulse * 1.5;
      const coreWidth = (isHit ? 4.5 : state.allAligned ? 3.2 : 2.3) + flashAmt * 2.5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.gridRect.x - 2, this.gridRect.y - 2, this.gridRect.size + 4, this.gridRect.size + 4);
      ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.strokeStyle = outerColor;
      ctx.lineWidth = outerWidth;
      ctx.shadowColor = isMiss ? "#FF4D6A" : "#00F0FF";
      ctx.shadowBlur = 18 + flashAmt * 16;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.shadowBlur = 6;
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = coreWidth;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isMiss ? "rgba(255, 160, 175, 0.75)" : "rgba(255, 255, 255, 0.75)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 28]);
      ctx.lineDashOffset = -(state.time * 95);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawBeacons(state) {
      const ctx = this.ctx;
      const spriteSize = Math.max(28, Math.min(44, this.gridRect.cell * 1.15));
      for (const bc of state.beacons) {
        const pos = this.gridToScreen(bc.x, bc.y);
        const isEnergized = bc.aligned || bc.locked;
        const isDrift = Boolean(bc.drift);
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 5 + bc.id);
        const ringRadius = spriteSize * 0.52 + pulse * 4;
        ctx.strokeStyle = isEnergized ? `rgba(0, 255, 163, ${(0.55 + pulse * 0.35).toFixed(2)})` : isDrift ? `rgba(244, 114, 182, ${(0.45 + pulse * 0.35).toFixed(2)})` : `rgba(255, 176, 32, ${(0.4 + pulse * 0.3).toFixed(2)})`;
        ctx.lineWidth = isEnergized ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        const img = isEnergized ? this.beaconLockedImg : isDrift ? this.beaconDriftImg : this.beaconImg;
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(state.time * (isEnergized ? 0.9 : 0.35) * (bc.id % 2 === 0 ? 1 : -1));
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
        } else {
          ctx.fillStyle = isEnergized ? "#00FFA3" : isDrift ? "#F472B6" : "#FFB020";
          ctx.beginPath();
          ctx.arc(0, 0, spriteSize * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        if (state.showCoords) {
          const labelX = isDrift ? bc.anchorX : bc.x;
          const labelY = isDrift ? bc.anchorY : bc.y;
          const text = `(${labelX}, ${labelY})`;
          ctx.font = '700 11px "Space Mono", monospace';
          const tw = ctx.measureText(text).width;
          const pillW = tw + 10;
          const pillH = 18;
          const placeLeft = pos.x + spriteSize * 0.55 + pillW > this.gridRect.x + this.gridRect.size;
          const px = placeLeft ? pos.x - spriteSize * 0.55 - pillW : pos.x + spriteSize * 0.55;
          const py = pos.y - pillH * 0.5;
          ctx.fillStyle = "rgba(6, 13, 26, 0.88)";
          ctx.strokeStyle = isEnergized ? "rgba(0, 255, 163, 0.7)" : isDrift ? "rgba(244, 114, 182, 0.6)" : "rgba(255, 176, 32, 0.55)";
          ctx.lineWidth = 1;
          this.roundRect(ctx, px, py, pillW, pillH, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isEnergized ? "#00FFA3" : isDrift ? "#FBCFE8" : "#FFE099";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, px + pillW * 0.5, py + pillH * 0.5 + 0.5);
        }
        ctx.restore();
      }
    }
    drawEmitter(state) {
      const ctx = this.ctx;
      const pos = this.gridToScreen(0, state.b);
      const spriteSize = Math.max(32, Math.min(48, this.gridRect.cell * 1.25));
      const active = state.isDraggingEmitter || state.hoverEmitter;
      ctx.save();
      const haloR = spriteSize * (active ? 0.68 : 0.56) + Math.sin(state.time * 4) * 2;
      ctx.strokeStyle = active ? "#00F0FF" : "rgba(0, 240, 255, 0.5)";
      ctx.lineWidth = active ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
      ctx.stroke();
      const chevOff = haloR + 6;
      ctx.strokeStyle = "rgba(0, 240, 255, 0.75)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pos.x - 4, pos.y - chevOff + 3);
      ctx.lineTo(pos.x, pos.y - chevOff - 1);
      ctx.lineTo(pos.x + 4, pos.y - chevOff + 3);
      ctx.moveTo(pos.x - 4, pos.y + chevOff - 3);
      ctx.lineTo(pos.x, pos.y + chevOff + 1);
      ctx.lineTo(pos.x + 4, pos.y + chevOff - 3);
      ctx.stroke();
      ctx.save();
      ctx.translate(pos.x, pos.y);
      const angle = Math.atan2(-state.rise, state.run);
      ctx.rotate(angle);
      if (this.emitterImg.complete && this.emitterImg.naturalWidth > 0) {
        ctx.drawImage(this.emitterImg, -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
      } else {
        ctx.fillStyle = "#00F0FF";
        ctx.beginPath();
        ctx.arc(0, 0, spriteSize * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }
    /** Secondary draggable slope handle at (run, b + rise) for intuitive direct-manipulation aiming */
    getSlopeHandleGridPos(state) {
      const dir = state.b + state.rise <= GRID_MAX && state.b + state.rise >= GRID_MIN && state.run <= GRID_MAX ? 1 : -1;
      const gx = dir * state.run;
      const gy = state.b + dir * state.rise;
      if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) return null;
      return { gx, gy };
    }
    drawSlopeHandle(state) {
      const h = this.getSlopeHandleGridPos(state);
      if (!h) return;
      const pos = this.gridToScreen(h.gx, h.gy);
      const active = state.isDraggingSlope || state.hoverSlope;
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = active ? "#00F0FF" : "rgba(6, 16, 30, 0.9)";
      ctx.strokeStyle = "#00F0FF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, active ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawEffects(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const sw of state.shockwaves) {
        const t = 1 - sw.life / sw.maxLife;
        const r = sw.radius + (sw.maxRadius - sw.radius) * t;
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.lineWidth = 3 * (sw.life / sw.maxLife);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const p of state.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/main.ts
  var MAX_LIVES = 3;
  var ALIGN_TOLERANCE = 0.24;
  var STORAGE_KEY = "orbital_laser_array_stats_v1";
  var OrbitalLaserGame = class {
    canvas;
    renderer;
    audio;
    // DOM elements
    hudRootEl;
    gridSpacerEl;
    hintBannerEl;
    hudWaveEl;
    hudScoreEl;
    hudStreakEl;
    shieldsContainerEl;
    muteBtn;
    statusBadgeEl;
    eqReadoutEl;
    tabDialBtn;
    tabEqBtn;
    dialControlsEl;
    eqControlsEl;
    valBEl;
    bCoordLabelEl;
    valRiseEl;
    valRunEl;
    mFracLabelEl;
    eqInputEl;
    eqParseMsgEl;
    fireBtn;
    titleOverlayEl;
    gameoverOverlayEl;
    startBtn;
    retryBtn;
    goScoreEl;
    goWavesEl;
    goBestEl;
    // Game State
    screen = "title";
    paused = false;
    time = 0;
    waveNumber = 1;
    currentWave = getWaveConfig(1);
    beacons = [];
    score = 0;
    bestScore = 0;
    streak = 0;
    bestStreak = 0;
    lives = MAX_LIVES;
    waveAttempts = 0;
    waveClearTimer = 0;
    // Player Beam Parameters
    b = 0;
    rise = 1;
    run = 1;
    mode = "dial";
    // Pointer drag state
    isDraggingEmitter = false;
    isDraggingSlope = false;
    hoverEmitter = false;
    hoverSlope = false;
    activePointerId = null;
    // VFX state
    fireFlash = 0;
    shakeTime = 0;
    feedbackTimer = 0;
    feedbackText = "";
    feedbackKind = "neutral";
    particles = [];
    shockwaves = [];
    lastTimestamp = 0;
    rafId = 0;
    constructor() {
      this.canvas = this.mustEl("game-canvas");
      this.hudRootEl = this.mustEl("hud-root");
      this.gridSpacerEl = this.mustEl("grid-spacer");
      this.hintBannerEl = this.mustEl("hint-banner");
      this.hudWaveEl = this.mustEl("hud-wave");
      this.hudScoreEl = this.mustEl("hud-score");
      this.hudStreakEl = this.mustEl("hud-streak");
      this.shieldsContainerEl = this.mustEl("shields-container");
      this.muteBtn = this.mustEl("mute-btn");
      this.statusBadgeEl = this.mustEl("status-badge");
      this.eqReadoutEl = this.mustEl("equation-readout");
      this.tabDialBtn = this.mustEl("tab-dial");
      this.tabEqBtn = this.mustEl("tab-equation");
      this.dialControlsEl = this.mustEl("dial-controls");
      this.eqControlsEl = this.mustEl("eq-controls");
      this.valBEl = this.mustEl("val-b");
      this.bCoordLabelEl = this.mustEl("b-coord-label");
      this.valRiseEl = this.mustEl("val-rise");
      this.valRunEl = this.mustEl("val-run");
      this.mFracLabelEl = this.mustEl("m-frac-label");
      this.eqInputEl = this.mustEl("eq-input");
      this.eqParseMsgEl = this.mustEl("eq-parse-msg");
      this.fireBtn = this.mustEl("fire-btn");
      this.titleOverlayEl = this.mustEl("title-overlay");
      this.gameoverOverlayEl = this.mustEl("gameover-overlay");
      this.startBtn = this.mustEl("start-btn");
      this.retryBtn = this.mustEl("retry-btn");
      this.goScoreEl = this.mustEl("go-score");
      this.goWavesEl = this.mustEl("go-waves");
      this.goBestEl = this.mustEl("go-best");
      this.renderer = new OrbitalRenderer(this.canvas);
      this.audio = new OrbitalAudio();
      this.loadWave(1);
      this.bindEvents();
      this.handleResize();
      this.updateMuteLabel();
      this.syncHud();
      this.registerWindowHandle();
      void loadState(STORAGE_KEY, { bestScore: 0, bestWave: 1 }).then((saved) => {
        if (saved && typeof saved.bestScore === "number") {
          this.bestScore = Math.max(this.bestScore, saved.bestScore);
        }
      });
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(() => {
          this.handleResize();
        });
      }
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    mustEl(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required element #${id}`);
      return el;
    }
    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("orientationchange", this.handleResize);
      const unlockOnce = () => {
        this.audio.unlock();
        this.updateMuteLabel();
      };
      window.addEventListener("pointerdown", unlockOnce, { passive: true });
      window.addEventListener("keydown", unlockOnce, { passive: true });
      this.startBtn.addEventListener("click", () => {
        this.audio.unlock();
        this.startNewRun();
      });
      this.retryBtn.addEventListener("click", () => {
        this.audio.unlock();
        this.startNewRun();
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.tabDialBtn.addEventListener("click", () => this.setMode("dial"));
      this.tabEqBtn.addEventListener("click", () => this.setMode("equation"));
      this.mustEl("btn-b-down").addEventListener("click", () => this.adjustB(-1));
      this.mustEl("btn-b-up").addEventListener("click", () => this.adjustB(1));
      this.mustEl("btn-rise-down").addEventListener("click", () => this.adjustRise(-1));
      this.mustEl("btn-rise-up").addEventListener("click", () => this.adjustRise(1));
      this.mustEl("btn-run-down").addEventListener("click", () => this.adjustRun(-1));
      this.mustEl("btn-run-up").addEventListener("click", () => this.adjustRun(1));
      this.mustEl("btn-sign-flip").addEventListener("click", () => this.flipSlopeSign());
      this.mustEl("btn-zero-slope").addEventListener("click", () => this.setZeroSlope());
      this.eqInputEl.addEventListener("input", () => this.onEquationInputChange());
      this.eqInputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (this.screen === "playing") {
            this.fireLaser();
          }
        }
      });
      document.querySelectorAll(".chip-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const snippet = btn.dataset.insert || "";
          this.eqInputEl.value += snippet;
          this.eqInputEl.focus();
          this.onEquationInputChange();
        });
      });
      this.fireBtn.addEventListener("click", () => {
        if (this.screen === "playing") {
          this.fireLaser();
        }
      });
      this.canvas.addEventListener("pointerdown", this.onCanvasPointerDown);
      window.addEventListener("pointermove", this.onCanvasPointerMove);
      window.addEventListener("pointerup", this.onCanvasPointerUp);
      window.addEventListener("pointercancel", this.onCanvasPointerUp);
      window.addEventListener("keydown", this.onKeyDown);
    }
    handleResize = () => {
      this.renderer.resize(this.gridSpacerEl, this.hintBannerEl);
    };
    updateMuteLabel() {
      this.muteBtn.textContent = this.audio.isMuted() ? "SFX OFF" : "SFX ON";
    }
    startNewRun() {
      this.screen = "playing";
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.lives = MAX_LIVES;
      this.waveClearTimer = 0;
      this.fireFlash = 0;
      this.particles = [];
      this.shockwaves = [];
      this.hudRootEl.classList.remove("hud-hidden");
      this.titleOverlayEl.classList.add("hidden");
      this.gameoverOverlayEl.classList.add("hidden");
      this.loadWave(1);
      this.audio.playModeSwitch();
      this.handleResize();
      this.syncHud();
    }
    loadWave(waveNum) {
      this.waveNumber = waveNum;
      this.currentWave = getWaveConfig(waveNum);
      this.waveAttempts = 0;
      this.waveClearTimer = 0;
      this.feedbackTimer = 0;
      this.feedbackText = "";
      this.feedbackKind = "neutral";
      this.b = this.currentWave.startB;
      this.rise = this.currentWave.startRise;
      this.run = this.currentWave.startRun;
      this.beacons = this.currentWave.beacons.map((cfg, idx) => ({
        id: idx + 1,
        anchorX: cfg.x,
        anchorY: cfg.y,
        x: cfg.x,
        y: cfg.y,
        drift: cfg.drift,
        aligned: false,
        locked: false,
        lockFlash: 0
      }));
      this.setMode(this.currentWave.recommendedMode, true);
      this.eqInputEl.value = "";
      this.eqParseMsgEl.textContent = "Read two relay nodes and type y = mx + b.";
      this.eqParseMsgEl.className = "";
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
    setMode(mode, silent = false) {
      this.mode = mode;
      const isDial = mode === "dial";
      this.tabDialBtn.classList.toggle("active", isDial);
      this.tabEqBtn.classList.toggle("active", !isDial);
      this.tabDialBtn.setAttribute("aria-selected", String(isDial));
      this.tabEqBtn.setAttribute("aria-selected", String(!isDial));
      this.dialControlsEl.style.display = isDial ? "" : "none";
      this.eqControlsEl.style.display = isDial ? "none" : "flex";
      if (!silent) {
        this.audio.playModeSwitch();
      }
      this.handleResize();
      this.syncHud();
    }
    adjustB(delta) {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return;
      const next = Math.max(GRID_MIN, Math.min(GRID_MAX, this.b + delta));
      if (next !== this.b) {
        this.b = next;
        this.audio.playTick(this.b);
        this.updateBeaconPositionsAndAlignment();
        this.syncHud();
      }
    }
    adjustRise(delta) {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return;
      const next = Math.max(-8, Math.min(8, this.rise + delta));
      if (next !== this.rise) {
        this.rise = next;
        this.audio.playTick(this.rise);
        this.updateBeaconPositionsAndAlignment();
        this.syncHud();
      }
    }
    adjustRun(delta) {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return;
      const next = Math.max(1, Math.min(8, this.run + delta));
      if (next !== this.run) {
        this.run = next;
        this.audio.playTick(this.run);
        this.updateBeaconPositionsAndAlignment();
        this.syncHud();
      }
    }
    flipSlopeSign() {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return;
      if (this.rise === 0) return;
      this.rise = -this.rise;
      this.audio.playTick(this.rise);
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
    setZeroSlope() {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return;
      if (this.rise === 0 && this.run === 1) return;
      this.rise = 0;
      this.run = 1;
      this.audio.playTick(0);
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
    onEquationInputChange() {
      const raw = this.eqInputEl.value;
      if (!raw.trim()) {
        this.eqParseMsgEl.textContent = "Read two relay nodes and type y = mx + b.";
        this.eqParseMsgEl.className = "";
        return;
      }
      const parsed = parseEquation(raw);
      if (!parsed.valid) {
        this.eqParseMsgEl.textContent = parsed.error || "Invalid equation";
        this.eqParseMsgEl.className = "error";
        return;
      }
      this.rise = parsed.rise;
      this.run = parsed.run;
      this.b = parsed.b;
      this.eqParseMsgEl.textContent = `Beam tuned to ${formatEquation(this.rise, this.run, this.b)}`;
      this.eqParseMsgEl.className = "ok";
      this.audio.playTick(this.b);
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
    onKeyDown = (e) => {
      const target = e.target;
      const isTyping = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (this.screen === "title") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.startNewRun();
        }
        return;
      }
      if (this.screen === "gameover") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.startNewRun();
        }
        return;
      }
      if (isTyping) {
        if (e.key === "Escape") {
          this.eqInputEl.blur();
        }
        return;
      }
      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          e.preventDefault();
          this.adjustB(1);
          break;
        case "ArrowDown":
        case "s":
        case "S":
          e.preventDefault();
          this.adjustB(-1);
          break;
        case "ArrowRight":
        case "d":
        case "D":
          e.preventDefault();
          this.adjustRise(1);
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          e.preventDefault();
          this.adjustRise(-1);
          break;
        case "]":
          e.preventDefault();
          this.adjustRun(1);
          break;
        case "[":
          e.preventDefault();
          this.adjustRun(-1);
          break;
        case " ":
        case "Enter":
          e.preventDefault();
          this.fireLaser();
          break;
        case "Tab":
          e.preventDefault();
          this.setMode(this.mode === "dial" ? "equation" : "dial");
          break;
        case "m":
        case "M":
          this.audio.toggleMute();
          this.updateMuteLabel();
          break;
      }
    };
    onCanvasPointerDown = (e) => {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const emitterPos = this.renderer.gridToScreen(0, this.b);
      if (Math.hypot(sx - emitterPos.x, sy - emitterPos.y) <= 36) {
        this.isDraggingEmitter = true;
        this.activePointerId = e.pointerId;
        this.canvas.setPointerCapture(e.pointerId);
        return;
      }
      if (this.mode === "dial") {
        const sh = this.renderer.getSlopeHandleGridPos({ rise: this.rise, run: this.run, b: this.b });
        if (sh) {
          const shPos = this.renderer.gridToScreen(sh.gx, sh.gy);
          if (Math.hypot(sx - shPos.x, sy - shPos.y) <= 30) {
            this.isDraggingSlope = true;
            this.activePointerId = e.pointerId;
            this.canvas.setPointerCapture(e.pointerId);
            return;
          }
        }
      }
      const { gx, gy } = this.renderer.screenToGrid(sx, sy);
      if (Math.abs(gx) <= 0.65 && gy >= GRID_MIN - 0.5 && gy <= GRID_MAX + 0.5) {
        const snappedB = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gy)));
        if (snappedB !== this.b) {
          this.b = snappedB;
          this.audio.playTick(this.b);
          this.updateBeaconPositionsAndAlignment();
          this.syncHud();
        }
        this.isDraggingEmitter = true;
        this.activePointerId = e.pointerId;
        this.canvas.setPointerCapture(e.pointerId);
      }
    };
    onCanvasPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (this.isDraggingEmitter && e.pointerId === this.activePointerId) {
        const { gy } = this.renderer.screenToGrid(sx, sy);
        const snappedB = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gy)));
        if (snappedB !== this.b) {
          this.b = snappedB;
          this.audio.playTick(this.b);
          this.updateBeaconPositionsAndAlignment();
          this.syncHud();
        }
        return;
      }
      if (this.isDraggingSlope && e.pointerId === this.activePointerId) {
        const { gx, gy } = this.renderer.screenToGrid(sx, sy);
        const snappedX = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gx)));
        const snappedY = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gy)));
        if (snappedX !== 0) {
          const rawRise = snappedY - this.b;
          const rawRun = snappedX;
          const red = reduceFraction(rawRise, rawRun);
          if (Math.abs(red.rise) <= 8 && red.run >= 1 && red.run <= 8) {
            if (red.rise !== this.rise || red.run !== this.run) {
              this.rise = red.rise;
              this.run = red.run;
              this.audio.playTick(this.rise);
              this.updateBeaconPositionsAndAlignment();
              this.syncHud();
            }
          }
        }
        return;
      }
      if (this.screen === "playing") {
        const emitterPos = this.renderer.gridToScreen(0, this.b);
        this.hoverEmitter = Math.hypot(sx - emitterPos.x, sy - emitterPos.y) <= 30;
        const sh = this.renderer.getSlopeHandleGridPos({ rise: this.rise, run: this.run, b: this.b });
        if (sh && this.mode === "dial") {
          const shPos = this.renderer.gridToScreen(sh.gx, sh.gy);
          this.hoverSlope = Math.hypot(sx - shPos.x, sy - shPos.y) <= 24;
        } else {
          this.hoverSlope = false;
        }
        this.canvas.style.cursor = this.hoverEmitter || this.hoverSlope ? "grab" : "default";
      }
    };
    onCanvasPointerUp = (e) => {
      if (e.pointerId === this.activePointerId) {
        this.isDraggingEmitter = false;
        this.isDraggingSlope = false;
        this.activePointerId = null;
      }
    };
    updateBeaconPositionsAndAlignment() {
      for (const bc of this.beacons) {
        if (bc.drift && !bc.locked) {
          const osc = Math.sin(this.time * bc.drift.speed + bc.drift.phase);
          bc.x = bc.anchorX + bc.drift.dx * osc;
          bc.y = bc.anchorY + bc.drift.dy * osc;
        } else {
          bc.x = bc.anchorX;
          bc.y = bc.anchorY;
        }
        const dist = pointLineDistance(bc.x, bc.y, this.rise, this.run, this.b);
        bc.aligned = dist <= ALIGN_TOLERANCE;
      }
    }
    computeAlignmentProximity() {
      if (this.beacons.length === 0) return 0;
      let total = 0;
      for (const bc of this.beacons) {
        const dist = pointLineDistance(bc.x, bc.y, this.rise, this.run, this.b);
        const score = Math.max(0, 1 - dist / 2.5);
        total += score;
      }
      return total / this.beacons.length;
    }
    fireLaser() {
      if (this.screen !== "playing" || this.waveClearTimer > 0) return false;
      this.updateBeaconPositionsAndAlignment();
      const allAligned = this.beacons.every((bc) => bc.aligned);
      if (allAligned) {
        this.fireFlash = 1;
        this.shakeTime = 0.14;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const basePts = 150 + this.waveNumber * 25;
        const firstTryBonus = this.waveAttempts === 0 ? 50 : 0;
        const eqBonus = this.mode === "equation" ? 75 : 0;
        const streakBonus = Math.min(250, (this.streak - 1) * 30);
        const gained = basePts + firstTryBonus + eqBonus + streakBonus;
        this.score += gained;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          void saveState(STORAGE_KEY, { bestScore: this.bestScore, bestWave: this.waveNumber });
        }
        for (const bc of this.beacons) {
          bc.locked = true;
          bc.lockFlash = 1;
          const pos = this.renderer.gridToScreen(bc.x, bc.y);
          this.spawnBurst(pos.x, pos.y, "#00FFA3", 18);
          this.shockwaves.push({
            x: pos.x,
            y: pos.y,
            radius: 10,
            maxRadius: 68,
            life: 0.45,
            maxLife: 0.45,
            color: "#00FFA3"
          });
        }
        this.audio.playLaserLock(this.beacons.length);
        if (navigator.vibrate) navigator.vibrate(18);
        this.feedbackKind = "locked";
        this.feedbackText = `RELAY CHAIN LOCKED! +${gained} PTS (${formatEquation(this.rise, this.run, this.b)})`;
        this.feedbackTimer = 1.45;
        this.waveClearTimer = 1.35;
        this.syncHud();
        return true;
      } else {
        this.waveAttempts += 1;
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.fireFlash = -1;
        this.shakeTime = 0.28;
        const emitterPos = this.renderer.gridToScreen(0, this.b);
        this.spawnBurst(emitterPos.x, emitterPos.y, "#FF4D6A", 14);
        this.audio.playLaserMiss();
        if (navigator.vibrate) navigator.vibrate([25, 30, 25]);
        this.feedbackKind = "miss";
        this.feedbackText = diagnoseMiss(
          this.rise,
          this.run,
          this.b,
          this.beacons,
          this.currentWave.targetRise,
          this.currentWave.targetRun,
          this.currentWave.targetB
        );
        this.feedbackTimer = 3.2;
        if (this.lives <= 0) {
          this.triggerGameOver();
        }
        this.syncHud();
        return false;
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.audio.updateAlignmentHum(0, false);
      this.hudRootEl.classList.add("hud-hidden");
      this.goScoreEl.textContent = String(this.score);
      this.goWavesEl.textContent = String(Math.max(0, this.waveNumber - 1));
      this.goBestEl.textContent = String(this.bestScore);
      this.gameoverOverlayEl.classList.remove("hidden");
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 55 + Math.random() * 145;
        const life = 0.32 + Math.random() * 0.35;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: 1.8 + Math.random() * 2.4,
          color
        });
      }
    }
    syncHud() {
      const eqStr = formatEquation(this.rise, this.run, this.b);
      const allAligned = this.beacons.length > 0 && this.beacons.every((bc) => bc.aligned);
      this.hudWaveEl.textContent = String(this.waveNumber);
      this.hudScoreEl.textContent = String(this.score);
      this.hudStreakEl.textContent = String(this.streak);
      const cells = this.shieldsContainerEl.children;
      for (let i = 0; i < cells.length; i++) {
        cells[i].classList.toggle("lost", i >= this.lives);
      }
      this.eqReadoutEl.textContent = eqStr;
      this.eqReadoutEl.classList.toggle("locked", allAligned);
      this.valBEl.textContent = String(this.b);
      this.bCoordLabelEl.textContent = `(0, ${this.b})`;
      this.valRiseEl.textContent = String(this.rise);
      this.valRunEl.textContent = String(this.run);
      this.mFracLabelEl.textContent = formatSlope(this.rise, this.run);
      if (this.feedbackTimer > 0 && this.feedbackKind === "miss") {
        this.statusBadgeEl.textContent = "MISALIGNED";
        this.statusBadgeEl.className = "status-badge miss";
      } else if (allAligned) {
        this.statusBadgeEl.textContent = "SIGNAL LOCKED";
        this.statusBadgeEl.className = "status-badge locked";
      } else {
        const alignedCount = this.beacons.filter((bc) => bc.aligned).length;
        this.statusBadgeEl.textContent = `${alignedCount}/${this.beacons.length} LOCKED`;
        this.statusBadgeEl.className = "status-badge";
      }
      this.fireBtn.classList.toggle("ready", allAligned && this.waveClearTimer <= 0);
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      this.fireBtn.textContent = allAligned ? isCoarse ? "FIRE \u2014 LOCK BEAM" : "FIRE LASER [SPACE]" : "FIRE LASER";
      if (this.feedbackTimer > 0 && this.feedbackText) {
        this.hintBannerEl.textContent = this.feedbackText;
        this.hintBannerEl.className = this.feedbackKind === "neutral" ? "" : this.feedbackKind;
      } else if (allAligned && this.screen === "playing") {
        this.hintBannerEl.textContent = "All relay beacons aligned \u2014 press FIRE to lock the chain!";
        this.hintBannerEl.className = "locked";
      } else {
        this.hintBannerEl.textContent = `Wave ${this.waveNumber}: ${this.currentWave.hint}`;
        this.hintBannerEl.className = "";
      }
    }
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      if (this.screen === "title") {
        this.b = Math.round(Math.sin(this.time * 0.7) * 2);
        this.rise = 1;
        this.run = 2;
        this.updateBeaconPositionsAndAlignment();
        this.audio.updateAlignmentHum(0, false);
        return;
      }
      if (this.screen === "playing") {
        this.updateBeaconPositionsAndAlignment();
        const prox = this.computeAlignmentProximity();
        this.audio.updateAlignmentHum(prox, this.waveClearTimer <= 0);
        if (this.waveClearTimer > 0) {
          this.waveClearTimer -= clampedDt;
          if (this.waveClearTimer <= 0) {
            this.loadWave(this.waveNumber + 1);
          }
        }
        if (this.feedbackTimer > 0) {
          this.feedbackTimer -= clampedDt;
          if (this.feedbackTimer <= 0) {
            this.feedbackText = "";
            this.feedbackKind = "neutral";
            this.syncHud();
          }
        } else if (this.beacons.some((bc) => Boolean(bc.drift))) {
          this.syncHud();
        }
      }
      if (this.fireFlash > 0) {
        this.fireFlash = Math.max(0, this.fireFlash - clampedDt * 2.2);
      } else if (this.fireFlash < 0) {
        this.fireFlash = Math.min(0, this.fireFlash + clampedDt * 2.4);
      }
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= clampedDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= clampedDt;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
    }
    renderFrame() {
      const allAligned = this.beacons.length > 0 && this.beacons.every((bc) => bc.aligned);
      this.renderer.render({
        time: this.time,
        b: this.b,
        rise: this.rise,
        run: this.run,
        mode: this.mode,
        beacons: this.beacons,
        showCoords: this.currentWave.showCoords,
        isDraggingEmitter: this.isDraggingEmitter,
        isDraggingSlope: this.isDraggingSlope,
        hoverEmitter: this.hoverEmitter,
        hoverSlope: this.hoverSlope,
        fireFlash: this.fireFlash,
        shakeTime: this.shakeTime,
        allAligned,
        particles: this.particles,
        shockwaves: this.shockwaves
      });
    }
    loop = (timestamp) => {
      const dt = (timestamp - this.lastTimestamp) / 1e3;
      this.lastTimestamp = timestamp;
      if (!this.paused) {
        this.step(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    getSnapshot() {
      const alignedCount = this.beacons.filter((bc) => bc.aligned).length;
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        lives: this.lives,
        wave: this.waveNumber,
        streak: this.streak,
        bestStreak: this.bestStreak,
        player: {
          b: this.b,
          rise: this.rise,
          run: this.run,
          mode: this.mode,
          alignedCount,
          totalBeacons: this.beacons.length,
          allAligned: this.beacons.length > 0 && alignedCount === this.beacons.length,
          equation: formatEquation(this.rise, this.run, this.b)
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastTimestamp = performance.now();
        },
        setBeam(rise, run, b) {
          const red = reduceFraction(rise, run);
          self.rise = red.rise;
          self.run = red.run;
          self.b = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(b)));
          self.updateBeaconPositionsAndAlignment();
          self.syncHud();
          self.renderFrame();
        },
        fire() {
          return self.fireLaser();
        }
      };
      window.game = handle;
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new OrbitalLaserGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvbWF0aC50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgT3JiaXRhbEF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGh1bU9zYzE6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtT3NjMjogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1GaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnb3JiaXRhbF9sYXNlcl9hcnJheV9tdXRlZCcsXG4gICAgfSk7XG4gICAgdm9pZCB0aGlzLm1hbmFnZXJcbiAgICAgIC5sb2FkKHsgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9vcmJpdGFsLm1wMycgfSlcbiAgICAgIC50aGVuKChyZXMpID0+IHtcbiAgICAgICAgaWYgKHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpKSB7XG4gICAgICAgICAgdGhpcy5iZ21Mb2FkZWQgPSB0cnVlO1xuICAgICAgICAgIGlmICh0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9KVxuICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgLy8gSWdub3JlIGxvYWQgZmFpbHVyZSBpbiBvZmZsaW5lL2hlYWRsZXNzIGVudmlyb25tZW50c1xuICAgICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVuc3VyZUh1bU5vZGVzKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmIChtdXRlZCkge1xuICAgICAgdGhpcy51cGRhdGVBbGlnbm1lbnRIdW0oMCwgZmFsc2UpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZUh1bU5vZGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5odW1HYWluKSByZXR1cm47XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDM0MDtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDQuMDtcblxuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDAwMTtcblxuICAgIGNvbnN0IG9zYzEgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYzEudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjMS5mcmVxdWVuY3kudmFsdWUgPSAxMTA7XG5cbiAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MyLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYzIuZnJlcXVlbmN5LnZhbHVlID0gMTY1O1xuXG4gICAgb3NjMS5jb25uZWN0KGZpbHRlcik7XG4gICAgb3NjMi5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG5cbiAgICBvc2MxLnN0YXJ0KCk7XG4gICAgb3NjMi5zdGFydCgpO1xuXG4gICAgdGhpcy5odW1Pc2MxID0gb3NjMTtcbiAgICB0aGlzLmh1bU9zYzIgPSBvc2MyO1xuICAgIHRoaXMuaHVtRmlsdGVyID0gZmlsdGVyO1xuICAgIHRoaXMuaHVtR2FpbiA9IGdhaW47XG4gIH1cblxuICAvKipcbiAgICogTW9kdWxhdGVzIHRoZSByZXNvbmFudCBmdXR1cmlzdGljIGh1bSBhcyB0aGUgYmVhbSBhcHByb2FjaGVzIGFsaWdubWVudCAoMC4uMSkuXG4gICAqL1xuICBwdWJsaWMgdXBkYXRlQWxpZ25tZW50SHVtKHByb3hpbWl0eTAxOiBudW1iZXIsIGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGlmICghY3R4IHx8ICF0aGlzLmh1bUdhaW4gfHwgIXRoaXMuaHVtT3NjMSB8fCAhdGhpcy5odW1Pc2MyIHx8ICF0aGlzLmh1bUZpbHRlcikgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBwcm94aW1pdHkwMSkpO1xuXG4gICAgaWYgKCFhY3RpdmUgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkge1xuICAgICAgdGhpcy5odW1HYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKDAuMDAwMSwgbm93LCAwLjA4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgaHVtIHRoYXQgc3dlbGxzIGluIHBpdGNoIGFuZCBoYXJtb25pYyB3YXJtdGggYXMgYWxpZ25tZW50IGxvY2tzIGluXG4gICAgY29uc3QgdGFyZ2V0R2FpbiA9IDAuMDEyICsgY2xhbXBlZCAqIGNsYW1wZWQgKiAwLjA1NTtcbiAgICBjb25zdCBiYXNlRnJlcSA9IDk4ICsgY2xhbXBlZCAqIDg4OyAvLyB+OTggSHogLT4gfjE4NiBIelxuICAgIGNvbnN0IGZpZnRoRnJlcSA9IGJhc2VGcmVxICogKGNsYW1wZWQgPiAwLjk2ID8gMS41IDogMS40OTgpO1xuICAgIGNvbnN0IGN1dG9mZiA9IDI4MCArIGNsYW1wZWQgKiAxNDUwO1xuXG4gICAgdGhpcy5odW1HYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKHRhcmdldEdhaW4sIG5vdywgMC4wNyk7XG4gICAgdGhpcy5odW1Pc2MxLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoYmFzZUZyZXEsIG5vdywgMC4wNyk7XG4gICAgdGhpcy5odW1Pc2MyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoZmlmdGhGcmVxLCBub3csIDAuMDcpO1xuICAgIHRoaXMuaHVtRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoY3V0b2ZmLCBub3csIDAuMDcpO1xuICB9XG5cbiAgLyoqIENyaXNwIHRlbGVtZXRyeSB0aWNrIHdoZW4gYWRqdXN0aW5nIGIsIHJpc2UsIG9yIHJ1biAqL1xuICBwdWJsaWMgcGxheVRpY2soc3RlcEluZGV4ID0gMCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICBjb25zdCBmcmVxID0gNTYwICsgTWF0aC5tYXgoLTgsIE1hdGgubWluKDgsIHN0ZXBJbmRleCkpICogMjg7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZnJlcSAqIDEuMzIsIG5vdyArIDAuMDMyKTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgbm93ICsgMC4wMDUpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMC4wNTUpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wNik7XG4gIH1cblxuICAvKiogU3VidGxlIGNoaXJwIHdoZW4gc3dpdGNoaW5nIERpYWwgPC0+IEVxdWF0aW9uIG1vZGUgKi9cbiAgcHVibGljIHBsYXlNb2RlU3dpdGNoKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0MjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDc2MCwgbm93ICsgMC4wNzUpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjEyLCBub3cgKyAwLjAxKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMDkpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4xKTtcbiAgfVxuXG4gIC8qKiBTYXRpc2Z5aW5nIGxhc2VyIGRpc2NoYXJnZSArIGhhcm1vbmljIHJlbGF5IGxvY2staW4gY2hpbWUgKi9cbiAgcHVibGljIHBsYXlMYXNlckxvY2soYmVhY29uQ291bnQgPSAzKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3QgYnVzID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyAxLiBDcmlzcCBsYXNlciBiZWFtIHN1cmdlXG4gICAgY29uc3QgYmVhbU9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgYmVhbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGJlYW1Pc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgYmVhbU9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjIwLCBub3cpO1xuICAgIGJlYW1Pc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoODgwLCBub3cgKyAwLjEyKTtcbiAgICBiZWFtT3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDQ0MCwgbm93ICsgMC4zOCk7XG5cbiAgICBjb25zdCBiZWFtRmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGJlYW1GaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgYmVhbUZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTIwMCwgbm93KTtcbiAgICBiZWFtRmlsdGVyLlEudmFsdWUgPSAyLjI7XG5cbiAgICBiZWFtR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGJlYW1HYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgbm93ICsgMC4wMik7XG4gICAgYmVhbUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMC40Mik7XG5cbiAgICBiZWFtT3NjLmNvbm5lY3QoYmVhbUZpbHRlcik7XG4gICAgYmVhbUZpbHRlci5jb25uZWN0KGJlYW1HYWluKTtcbiAgICBiZWFtR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgYmVhbU9zYy5zdGFydChub3cpO1xuICAgIGJlYW1Pc2Muc3RvcChub3cgKyAwLjQ0KTtcblxuICAgIC8vIDIuIEFzY2VuZGluZyBjcnlzdGFsbGluZSByZWxheSBjaGltZXMgKEM1IC0gRTUgLSBHNSAtIEM2KVxuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgY29uc3QgY291bnQgPSBNYXRoLm1heCgyLCBNYXRoLm1pbig0LCBiZWFjb25Db3VudCArIDEpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gbm93ICsgMC4wNSArIGkgKiAwLjA3NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShub3Rlc1tpXSwgc3RhcnQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHN0YXJ0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE4LCBzdGFydCArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgc3RhcnQgKyAwLjQyKTtcblxuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDAuNDQpO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBMb3cgdGVsZW1ldHJ5IGJ1enogb24gYSBtaXNzICovXG4gIHB1YmxpYyBwbGF5TGFzZXJNaXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYzEgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IG9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgb3NjMS50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MyLnR5cGUgPSAnc3F1YXJlJztcbiAgICBvc2MxLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDgsIG5vdyk7XG4gICAgb3NjMS5mcmVxdWVuY3kubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoOTgsIG5vdyArIDAuMjgpO1xuICAgIG9zYzIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MCwgbm93KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSg5Miwgbm93ICsgMC4yOCk7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDUyMDtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCBub3cgKyAwLjAxNSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjM0KTtcblxuICAgIG9zYzEuY29ubmVjdChmaWx0ZXIpO1xuICAgIG9zYzIuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChidXMpO1xuXG4gICAgb3NjMS5zdGFydChub3cpO1xuICAgIG9zYzIuc3RhcnQobm93KTtcbiAgICBvc2MxLnN0b3Aobm93ICsgMC4zNik7XG4gICAgb3NjMi5zdG9wKG5vdyArIDAuMzYpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBCZWFjb24sIFBhcnNlZEVxdWF0aW9uIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX01JTiA9IC04O1xuZXhwb3J0IGNvbnN0IEdSSURfTUFYID0gODtcblxuZXhwb3J0IGZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChhKSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChiKSk7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHk7XG4gICAgeSA9IHggJSB5O1xuICAgIHggPSB0O1xuICB9XG4gIHJldHVybiB4IHx8IDE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZWR1Y2VGcmFjdGlvbihyaXNlOiBudW1iZXIsIHJ1bjogbnVtYmVyKTogeyByaXNlOiBudW1iZXI7IHJ1bjogbnVtYmVyIH0ge1xuICBpZiAocnVuID09PSAwKSByZXR1cm4geyByaXNlOiAwLCBydW46IDEgfTtcbiAgbGV0IG4gPSBNYXRoLnJvdW5kKHJpc2UpO1xuICBsZXQgZCA9IE1hdGgucm91bmQocnVuKTtcbiAgaWYgKGQgPCAwKSB7XG4gICAgbiA9IC1uO1xuICAgIGQgPSAtZDtcbiAgfVxuICBpZiAobiA9PT0gMCkgcmV0dXJuIHsgcmlzZTogMCwgcnVuOiAxIH07XG4gIGNvbnN0IGcgPSBnY2QobiwgZCk7XG4gIHJldHVybiB7IHJpc2U6IG4gLyBnLCBydW46IGQgLyBnIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRTbG9wZShyaXNlOiBudW1iZXIsIHJ1bjogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgeyByaXNlOiBuLCBydW46IGQgfSA9IHJlZHVjZUZyYWN0aW9uKHJpc2UsIHJ1bik7XG4gIGlmIChuID09PSAwKSByZXR1cm4gJzAnO1xuICBpZiAoZCA9PT0gMSkgcmV0dXJuIGAke259YDtcbiAgcmV0dXJuIGAke259LyR7ZH1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0RXF1YXRpb24ocmlzZTogbnVtYmVyLCBydW46IG51bWJlciwgYjogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgeyByaXNlOiBuLCBydW46IGQgfSA9IHJlZHVjZUZyYWN0aW9uKHJpc2UsIHJ1bik7XG4gIGNvbnN0IGJJbnQgPSBNYXRoLnJvdW5kKGIpO1xuXG4gIGlmIChuID09PSAwKSB7XG4gICAgcmV0dXJuIGB5ID0gJHtiSW50fWA7XG4gIH1cblxuICBsZXQgc2xvcGVQYXJ0OiBzdHJpbmc7XG4gIGlmIChkID09PSAxKSB7XG4gICAgaWYgKG4gPT09IDEpIHNsb3BlUGFydCA9ICd4JztcbiAgICBlbHNlIGlmIChuID09PSAtMSkgc2xvcGVQYXJ0ID0gJy14JztcbiAgICBlbHNlIHNsb3BlUGFydCA9IGAke259eGA7XG4gIH0gZWxzZSB7XG4gICAgc2xvcGVQYXJ0ID0gYCR7bn0vJHtkfXhgO1xuICB9XG5cbiAgaWYgKGJJbnQgPT09IDApIHtcbiAgICByZXR1cm4gYHkgPSAke3Nsb3BlUGFydH1gO1xuICB9XG4gIGlmIChiSW50ID4gMCkge1xuICAgIHJldHVybiBgeSA9ICR7c2xvcGVQYXJ0fSArICR7YkludH1gO1xuICB9XG4gIHJldHVybiBgeSA9ICR7c2xvcGVQYXJ0fSAtICR7TWF0aC5hYnMoYkludCl9YDtcbn1cblxuLyoqXG4gKiBQZXJwZW5kaWN1bGFyIGRpc3RhbmNlIGZyb20gcG9pbnQgKHB4LCBweSkgdG8gbGluZSB5ID0gKHJpc2UvcnVuKSp4ICsgYi5cbiAqIExpbmUgaW4gc3RhbmRhcmQgZm9ybTogKHJpc2UpKnggLSAocnVuKSp5ICsgKHJ1bipiKSA9IDBcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBvaW50TGluZURpc3RhbmNlKFxuICBweDogbnVtYmVyLFxuICBweTogbnVtYmVyLFxuICByaXNlOiBudW1iZXIsXG4gIHJ1bjogbnVtYmVyLFxuICBiOiBudW1iZXIsXG4pOiBudW1iZXIge1xuICBjb25zdCBBID0gcmlzZTtcbiAgY29uc3QgQiA9IC1ydW47XG4gIGNvbnN0IEMgPSBydW4gKiBiO1xuICBjb25zdCBkZW5vbSA9IE1hdGguaHlwb3QoQSwgQik7XG4gIGlmIChkZW5vbSA8IDFlLTkpIHJldHVybiBJbmZpbml0eTtcbiAgcmV0dXJuIE1hdGguYWJzKEEgKiBweCArIEIgKiBweSArIEMpIC8gZGVub207XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUxpbmUoeDogbnVtYmVyLCByaXNlOiBudW1iZXIsIHJ1bjogbnVtYmVyLCBiOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gKHJpc2UgLyBydW4pICogeCArIGI7XG59XG5cbmZ1bmN0aW9uIHBhcnNlTnVtYmVyT3JGcmFjdGlvbih0b2tlbjogc3RyaW5nKTogeyBudW06IG51bWJlcjsgZGVuOiBudW1iZXIgfSB8IG51bGwge1xuICBjb25zdCBjbGVhbiA9IHRva2VuLnRyaW0oKTtcbiAgaWYgKCFjbGVhbikgcmV0dXJuIG51bGw7XG5cbiAgaWYgKGNsZWFuLmluY2x1ZGVzKCcvJykpIHtcbiAgICBjb25zdCBwYXJ0cyA9IGNsZWFuLnNwbGl0KCcvJyk7XG4gICAgaWYgKHBhcnRzLmxlbmd0aCAhPT0gMikgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgbiA9IE51bWJlcihwYXJ0c1swXSk7XG4gICAgY29uc3QgZCA9IE51bWJlcihwYXJ0c1sxXSk7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUobikgfHwgIU51bWJlci5pc0Zpbml0ZShkKSB8fCBkID09PSAwKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoIU51bWJlci5pc0ludGVnZXIobikgfHwgIU51bWJlci5pc0ludGVnZXIoZCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHJlZCA9IHJlZHVjZUZyYWN0aW9uKG4sIGQpO1xuICAgIHJldHVybiB7IG51bTogcmVkLnJpc2UsIGRlbjogcmVkLnJ1biB9O1xuICB9XG5cbiAgY29uc3QgdmFsID0gTnVtYmVyKGNsZWFuKTtcbiAgaWYgKCFOdW1iZXIuaXNGaW5pdGUodmFsKSkgcmV0dXJuIG51bGw7XG4gIGlmIChOdW1iZXIuaXNJbnRlZ2VyKHZhbCkpIHJldHVybiB7IG51bTogdmFsLCBkZW46IDEgfTtcblxuICAvLyBDb252ZXJ0IGNsZWFuIGRlY2ltYWxzIChlLmcuIDAuNSwgLTEuNSwgMC4yNSwgMC43NSkgdG8gZnJhY3Rpb24gd2l0aCBkZW5vbWluYXRvciB1cCB0byA4XG4gIGZvciAobGV0IGQgPSAxOyBkIDw9IDg7IGQrKykge1xuICAgIGNvbnN0IG4gPSBNYXRoLnJvdW5kKHZhbCAqIGQpO1xuICAgIGlmIChNYXRoLmFicyhuIC8gZCAtIHZhbCkgPCAxZS00KSB7XG4gICAgICBjb25zdCByZWQgPSByZWR1Y2VGcmFjdGlvbihuLCBkKTtcbiAgICAgIHJldHVybiB7IG51bTogcmVkLnJpc2UsIGRlbjogcmVkLnJ1biB9O1xuICAgIH1cbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuLyoqXG4gKiBQYXJzZXMgYSBHcmFkZSA4IGxpbmVhciBlcXVhdGlvbiBpbiBzbG9wZS1pbnRlcmNlcHQgZm9ybS5cbiAqIEFjY2VwdHM6IFwieSA9IDIvM3ggLSAxXCIsIFwieSA9IC14ICsgNFwiLCBcIjJ4IC0gM1wiLCBcInkgPSAzXCIsIFwieSA9IDQgLSAxLzJ4XCIsIGV0Yy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlRXF1YXRpb24ocmF3OiBzdHJpbmcpOiBQYXJzZWRFcXVhdGlvbiB7XG4gIGNvbnN0IHMwID0gcmF3LnJlcGxhY2UoL1xccysvZywgJycpLnJlcGxhY2UoL1x1MjIxMi9nLCAnLScpLnRvTG93ZXJDYXNlKCk7XG4gIGlmICghczApIHtcbiAgICByZXR1cm4geyB2YWxpZDogZmFsc2UsIHJpc2U6IDAsIHJ1bjogMSwgYjogMCwgZXJyb3I6ICdFbnRlciBhbiBlcXVhdGlvbiBsaWtlIHkgPSAyeCAtIDEnIH07XG4gIH1cblxuICBsZXQgcmhzID0gczA7XG4gIGlmIChzMC5pbmNsdWRlcygnPScpKSB7XG4gICAgY29uc3QgaGFsdmVzID0gczAuc3BsaXQoJz0nKTtcbiAgICBpZiAoaGFsdmVzLmxlbmd0aCAhPT0gMikge1xuICAgICAgcmV0dXJuIHsgdmFsaWQ6IGZhbHNlLCByaXNlOiAwLCBydW46IDEsIGI6IDAsIGVycm9yOiAnVXNlIGEgc2luZ2xlIFwiPVwiIHNpZ24nIH07XG4gICAgfVxuICAgIGlmIChoYWx2ZXNbMF0gPT09ICd5Jykge1xuICAgICAgcmhzID0gaGFsdmVzWzFdO1xuICAgIH0gZWxzZSBpZiAoaGFsdmVzWzFdID09PSAneScpIHtcbiAgICAgIHJocyA9IGhhbHZlc1swXTtcbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIHsgdmFsaWQ6IGZhbHNlLCByaXNlOiAwLCBydW46IDEsIGI6IDAsIGVycm9yOiAnU3RhcnQgd2l0aCB5ID0gLi4uJyB9O1xuICAgIH1cbiAgfVxuXG4gIGlmICghcmhzKSB7XG4gICAgcmV0dXJuIHsgdmFsaWQ6IGZhbHNlLCByaXNlOiAwLCBydW46IDEsIGI6IDAsIGVycm9yOiAnSW5jb21wbGV0ZSBlcXVhdGlvbiBhZnRlciA9JyB9O1xuICB9XG5cbiAgLy8gVG9rZW5pemUgYWRkaXRpdmUgdGVybXMgKGtlZXBpbmcgbGVhZGluZyBzaWducylcbiAgY29uc3QgdGVybXM6IHN0cmluZ1tdID0gW107XG4gIGxldCBjdXIgPSAnJztcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCByaHMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBjaCA9IHJoc1tpXTtcbiAgICBpZiAoKGNoID09PSAnKycgfHwgY2ggPT09ICctJykgJiYgaSA+IDAgJiYgcmhzW2kgLSAxXSAhPT0gJy8nKSB7XG4gICAgICBpZiAoY3VyKSB0ZXJtcy5wdXNoKGN1cik7XG4gICAgICBjdXIgPSBjaDtcbiAgICB9IGVsc2Uge1xuICAgICAgY3VyICs9IGNoO1xuICAgIH1cbiAgfVxuICBpZiAoY3VyKSB0ZXJtcy5wdXNoKGN1cik7XG5cbiAgbGV0IGhhc1ggPSBmYWxzZTtcbiAgbGV0IHNsb3BlTnVtID0gMDtcbiAgbGV0IHNsb3BlRGVuID0gMTtcbiAgbGV0IGJWYWwgPSAwO1xuXG4gIGZvciAoY29uc3QgdGVybSBvZiB0ZXJtcykge1xuICAgIGlmICh0ZXJtLmluY2x1ZGVzKCd4JykpIHtcbiAgICAgIGlmIChoYXNYKSB7XG4gICAgICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmlzZTogMCwgcnVuOiAxLCBiOiAwLCBlcnJvcjogJ0NvbWJpbmUgeCB0ZXJtcyBpbnRvIGEgc2luZ2xlIG14JyB9O1xuICAgICAgfVxuICAgICAgaGFzWCA9IHRydWU7XG4gICAgICAvLyBTdXBwb3J0IGZvcm1zOiB4LCAreCwgLXgsIDJ4LCAtMi8zeCwgKDIvMyl4LCAyeC8zXG4gICAgICBsZXQgY29lZlN0ciA9IHRlcm0ucmVwbGFjZSgvWygpXS9nLCAnJyk7XG4gICAgICBjb25zdCBmcmFjV2l0aFhJbk51bSA9IGNvZWZTdHIubWF0Y2goL14oWystXT9cXGQqKXhcXC8oXFxkKykkLyk7XG4gICAgICBpZiAoZnJhY1dpdGhYSW5OdW0pIHtcbiAgICAgICAgY29uc3QgblBhcnQgPSBmcmFjV2l0aFhJbk51bVsxXTtcbiAgICAgICAgY29uc3QgbiA9IG5QYXJ0ID09PSAnJyB8fCBuUGFydCA9PT0gJysnID8gMSA6IG5QYXJ0ID09PSAnLScgPyAtMSA6IE51bWJlcihuUGFydCk7XG4gICAgICAgIGNvbnN0IGQgPSBOdW1iZXIoZnJhY1dpdGhYSW5OdW1bMl0pO1xuICAgICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShuKSB8fCAhTnVtYmVyLmlzRmluaXRlKGQpIHx8IGQgPT09IDApIHtcbiAgICAgICAgICByZXR1cm4geyB2YWxpZDogZmFsc2UsIHJpc2U6IDAsIHJ1bjogMSwgYjogMCwgZXJyb3I6ICdJbnZhbGlkIHNsb3BlIGZyYWN0aW9uJyB9O1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHJlZCA9IHJlZHVjZUZyYWN0aW9uKG4sIGQpO1xuICAgICAgICBzbG9wZU51bSA9IHJlZC5yaXNlO1xuICAgICAgICBzbG9wZURlbiA9IHJlZC5ydW47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAoIWNvZWZTdHIuZW5kc1dpdGgoJ3gnKSkge1xuICAgICAgICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmlzZTogMCwgcnVuOiAxLCBiOiAwLCBlcnJvcjogJ1dyaXRlIHNsb3BlIGJlZm9yZSB4IChlLmcuIDIvM3gpJyB9O1xuICAgICAgICB9XG4gICAgICAgIGNvZWZTdHIgPSBjb2VmU3RyLnNsaWNlKDAsIC0xKTtcbiAgICAgICAgaWYgKGNvZWZTdHIgPT09ICcnIHx8IGNvZWZTdHIgPT09ICcrJykge1xuICAgICAgICAgIHNsb3BlTnVtID0gMTtcbiAgICAgICAgICBzbG9wZURlbiA9IDE7XG4gICAgICAgIH0gZWxzZSBpZiAoY29lZlN0ciA9PT0gJy0nKSB7XG4gICAgICAgICAgc2xvcGVOdW0gPSAtMTtcbiAgICAgICAgICBzbG9wZURlbiA9IDE7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgcGFyc2VkID0gcGFyc2VOdW1iZXJPckZyYWN0aW9uKGNvZWZTdHIpO1xuICAgICAgICAgIGlmICghcGFyc2VkKSB7XG4gICAgICAgICAgICByZXR1cm4geyB2YWxpZDogZmFsc2UsIHJpc2U6IDAsIHJ1bjogMSwgYjogMCwgZXJyb3I6ICdVc2UgaW50ZWdlciBvciBzaW1wbGUgZnJhY3Rpb24gc2xvcGUnIH07XG4gICAgICAgICAgfVxuICAgICAgICAgIHNsb3BlTnVtID0gcGFyc2VkLm51bTtcbiAgICAgICAgICBzbG9wZURlbiA9IHBhcnNlZC5kZW47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcGFyc2VkID0gcGFyc2VOdW1iZXJPckZyYWN0aW9uKHRlcm0pO1xuICAgICAgaWYgKCFwYXJzZWQgfHwgcGFyc2VkLmRlbiAhPT0gMSkge1xuICAgICAgICByZXR1cm4geyB2YWxpZDogZmFsc2UsIHJpc2U6IDAsIHJ1bjogMSwgYjogMCwgZXJyb3I6ICd5LWludGVyY2VwdCAoYikgbXVzdCBiZSBhbiBpbnRlZ2VyJyB9O1xuICAgICAgfVxuICAgICAgYlZhbCArPSBwYXJzZWQubnVtO1xuICAgIH1cbiAgfVxuXG4gIGlmIChiVmFsIDwgR1JJRF9NSU4gfHwgYlZhbCA+IEdSSURfTUFYKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgIHJpc2U6IDAsXG4gICAgICBydW46IDEsXG4gICAgICBiOiAwLFxuICAgICAgZXJyb3I6IGB5LWludGVyY2VwdCBtdXN0IGJlIGJldHdlZW4gJHtHUklEX01JTn0gYW5kICR7R1JJRF9NQVh9YCxcbiAgICB9O1xuICB9XG4gIGlmIChNYXRoLmFicyhzbG9wZU51bSkgPiAxMiB8fCBzbG9wZURlbiA+IDEyKSB7XG4gICAgcmV0dXJuIHsgdmFsaWQ6IGZhbHNlLCByaXNlOiAwLCBydW46IDEsIGI6IDAsIGVycm9yOiAnU2xvcGUgdmFsdWVzIG91dCBvZiBhcnJheSByYW5nZScgfTtcbiAgfVxuXG4gIGNvbnN0IHJlZCA9IHJlZHVjZUZyYWN0aW9uKHNsb3BlTnVtLCBzbG9wZURlbik7XG4gIHJldHVybiB7IHZhbGlkOiB0cnVlLCByaXNlOiByZWQucmlzZSwgcnVuOiByZWQucnVuLCBiOiBiVmFsIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkaWFnbm9zZU1pc3MoXG4gIHJpc2U6IG51bWJlcixcbiAgcnVuOiBudW1iZXIsXG4gIGI6IG51bWJlcixcbiAgYmVhY29uczogQmVhY29uW10sXG4gIHRhcmdldFJpc2U6IG51bWJlcixcbiAgdGFyZ2V0UnVuOiBudW1iZXIsXG4gIHRhcmdldEI6IG51bWJlcixcbik6IHN0cmluZyB7XG4gIGNvbnN0IHBsYXllclNsb3BlID0gcmlzZSAvIHJ1bjtcbiAgY29uc3QgdGFyZ2V0U2xvcGUgPSB0YXJnZXRSaXNlIC8gdGFyZ2V0UnVuO1xuICBjb25zdCBoYXNEcmlmdGluZyA9IGJlYWNvbnMuc29tZSgoYmMpID0+IEJvb2xlYW4oYmMuZHJpZnQpKTtcblxuICBjb25zdCBzbG9wZU1hdGNoID0gTWF0aC5hYnMocGxheWVyU2xvcGUgLSB0YXJnZXRTbG9wZSkgPCAxZS00O1xuICBjb25zdCBzaWduSW52ZXJ0ZWQgPVxuICAgIHRhcmdldFNsb3BlICE9PSAwICYmXG4gICAgTWF0aC5hYnMocGxheWVyU2xvcGUgKyB0YXJnZXRTbG9wZSkgPCAxZS00O1xuICBjb25zdCBiTWF0Y2ggPSBiID09PSB0YXJnZXRCO1xuXG4gIGlmIChzbG9wZU1hdGNoICYmIGJNYXRjaCAmJiBoYXNEcmlmdGluZykge1xuICAgIHJldHVybiAnTUlTUyBcdTIwMTQgRXF1YXRpb24gbG9ja2VkISBUaW1lIEZJUkUgYXMgdGhlIGRyaWZ0aW5nIGJlYWNvbiBjcm9zc2VzIHRoZSBiZWFtLic7XG4gIH1cbiAgaWYgKHNpZ25JbnZlcnRlZCAmJiBiTWF0Y2gpIHtcbiAgICByZXR1cm4gJ01JU1MgXHUyMDE0IFNsb3BlIHNpZ24gaW52ZXJ0ZWQhIENoZWNrICsgdnMgXHUyMjEyIGRpcmVjdGlvbi4nO1xuICB9XG4gIGlmIChzbG9wZU1hdGNoICYmICFiTWF0Y2gpIHtcbiAgICByZXR1cm4gJ01JU1MgXHUyMDE0IFBhcmFsbGVsIGJlYW0hIEFkanVzdCB0aGUgeS1pbnRlcmNlcHQgKGIpLic7XG4gIH1cbiAgaWYgKCFzbG9wZU1hdGNoICYmIGJNYXRjaCkge1xuICAgIHJldHVybiAnTUlTUyBcdTIwMTQgeS1pbnRlcmNlcHQgKGIpIGlzIHJpZ2h0OyB0dW5lIHNsb3BlIChyaXNlIC8gcnVuKS4nO1xuICB9XG4gIGlmIChzaWduSW52ZXJ0ZWQgJiYgIWJNYXRjaCkge1xuICAgIHJldHVybiAnTUlTUyBcdTIwMTQgQ2hlY2sgc2xvcGUgc2lnbiAoXHUwMEIxKSBhbmQgeS1pbnRlcmNlcHQgKGIpLic7XG4gIH1cblxuICBjb25zdCBhbGlnbmVkID0gYmVhY29ucy5maWx0ZXIoKGJjKSA9PiBiYy5hbGlnbmVkKS5sZW5ndGg7XG4gIGlmIChhbGlnbmVkID4gMCkge1xuICAgIHJldHVybiBgTUlTUyBcdTIwMTQgJHthbGlnbmVkfS8ke2JlYWNvbnMubGVuZ3RofSBiZWFjb25zIHRocmVhZGVkLiBDaGVjayBzbG9wZSAmIGludGVyY2VwdC5gO1xuICB9XG4gIHJldHVybiAnTUlTUyBcdTIwMTQgQWRqdXN0IHktaW50ZXJjZXB0IChiKSBhbmQgc2xvcGUgKHJpc2UgLyBydW4pIHRvIGFsaWduLic7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBXYXZlQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyByZWR1Y2VGcmFjdGlvbiB9IGZyb20gJy4vbWF0aCc7XG5cbmV4cG9ydCBjb25zdCBIQU5EQ1JBRlRFRF9XQVZFUzogV2F2ZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgd2F2ZU51bWJlcjogMSxcbiAgICB0aXRsZTogJ0NhbGlicmF0aW9uIEFsaWdubWVudCcsXG4gICAgaGludDogJ0RyYWcgdGhlIGN5YW4gZW1pdHRlciAoYikgb24gdGhlIHktYXhpcyBhbmQgdHVuZSBzbG9wZSAobSkgdG8gdGhyZWFkIGJvdGggYmVhY29ucy4nLFxuICAgIHJlY29tbWVuZGVkTW9kZTogJ2RpYWwnLFxuICAgIHRhcmdldFJpc2U6IDEsXG4gICAgdGFyZ2V0UnVuOiAxLFxuICAgIHRhcmdldEI6IDIsXG4gICAgYmVhY29uczogW1xuICAgICAgeyB4OiAyLCB5OiA0IH0sXG4gICAgICB7IHg6IDUsIHk6IDcgfSxcbiAgICBdLFxuICAgIHN0YXJ0QjogMCxcbiAgICBzdGFydFJpc2U6IDEsXG4gICAgc3RhcnRSdW46IDEsXG4gICAgc2hvd0Nvb3JkczogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIHdhdmVOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdTdWItWmVybyBJbnRlcmNlcHQnLFxuICAgIGhpbnQ6ICdOZWdhdGl2ZSB5LWludGVyY2VwdCEgU2xpZGUgdGhlIGVtaXR0ZXIgYmVsb3cgdGhlIHgtYXhpcyBhbmQgaW5jcmVhc2UgcmlzZS4nLFxuICAgIHJlY29tbWVuZGVkTW9kZTogJ2RpYWwnLFxuICAgIHRhcmdldFJpc2U6IDIsXG4gICAgdGFyZ2V0UnVuOiAxLFxuICAgIHRhcmdldEI6IC0zLFxuICAgIGJlYWNvbnM6IFtcbiAgICAgIHsgeDogMSwgeTogLTEgfSxcbiAgICAgIHsgeDogNCwgeTogNSB9LFxuICAgIF0sXG4gICAgc3RhcnRCOiAxLFxuICAgIHN0YXJ0UmlzZTogMSxcbiAgICBzdGFydFJ1bjogMSxcbiAgICBzaG93Q29vcmRzOiB0cnVlLFxuICB9LFxuICB7XG4gICAgd2F2ZU51bWJlcjogMyxcbiAgICB0aXRsZTogJ0ludmVydGVkIE9yYml0JyxcbiAgICBoaW50OiAnTGluZSBkZXNjZW5kcyBsZWZ0LXRvLXJpZ2h0IFx1MjAxNCB1c2UgbmVnYXRpdmUgc2xvcGUgKHRhcCBcdTAwQjEgb3IgbG93ZXIgUmlzZSkuJyxcbiAgICByZWNvbW1lbmRlZE1vZGU6ICdkaWFsJyxcbiAgICB0YXJnZXRSaXNlOiAtMSxcbiAgICB0YXJnZXRSdW46IDEsXG4gICAgdGFyZ2V0QjogNCxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IHg6IC0yLCB5OiA2IH0sXG4gICAgICB7IHg6IDMsIHk6IDEgfSxcbiAgICAgIHsgeDogNiwgeTogLTIgfSxcbiAgICBdLFxuICAgIHN0YXJ0QjogMCxcbiAgICBzdGFydFJpc2U6IDEsXG4gICAgc3RhcnRSdW46IDEsXG4gICAgc2hvd0Nvb3JkczogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIHdhdmVOdW1iZXI6IDQsXG4gICAgdGl0bGU6ICdGcmFjdGlvbmFsIFNsb3BlIFJlbGF5JyxcbiAgICBoaW50OiAnVHVuZSBib3RoIFJJU0UgYW5kIFJVTiAobSA9IHJpc2UvcnVuKSB0byB0aHJlYWQgYSBnZW50bGUgZnJhY3Rpb25hbCBpbmNsaW5lLicsXG4gICAgcmVjb21tZW5kZWRNb2RlOiAnZGlhbCcsXG4gICAgdGFyZ2V0UmlzZTogMSxcbiAgICB0YXJnZXRSdW46IDIsXG4gICAgdGFyZ2V0QjogLTEsXG4gICAgYmVhY29uczogW1xuICAgICAgeyB4OiAtNCwgeTogLTMgfSxcbiAgICAgIHsgeDogMiwgeTogMCB9LFxuICAgICAgeyB4OiA2LCB5OiAyIH0sXG4gICAgXSxcbiAgICBzdGFydEI6IDAsXG4gICAgc3RhcnRSaXNlOiAxLFxuICAgIHN0YXJ0UnVuOiAxLFxuICAgIHNob3dDb29yZHM6IHRydWUsXG4gIH0sXG4gIHtcbiAgICB3YXZlTnVtYmVyOiA1LFxuICAgIHRpdGxlOiAnRGlyZWN0IFRlbGVtZXRyeSBJbnB1dCcsXG4gICAgaGludDogJ1JlYWQgdGhlIHR3byBiZWFjb24gY29vcmRpbmF0ZXMgYW5kIHR5cGUgdGhlIGV4YWN0IHkgPSBteCArIGIgZXF1YXRpb24hJyxcbiAgICByZWNvbW1lbmRlZE1vZGU6ICdlcXVhdGlvbicsXG4gICAgdGFyZ2V0UmlzZTogLTIsXG4gICAgdGFyZ2V0UnVuOiAxLFxuICAgIHRhcmdldEI6IDMsXG4gICAgYmVhY29uczogW1xuICAgICAgeyB4OiAtMiwgeTogNyB9LFxuICAgICAgeyB4OiAyLCB5OiAtMSB9LFxuICAgICAgeyB4OiA0LCB5OiAtNSB9LFxuICAgIF0sXG4gICAgc3RhcnRCOiAwLFxuICAgIHN0YXJ0UmlzZTogMSxcbiAgICBzdGFydFJ1bjogMSxcbiAgICBzaG93Q29vcmRzOiB0cnVlLFxuICB9LFxuICB7XG4gICAgd2F2ZU51bWJlcjogNixcbiAgICB0aXRsZTogJ0Rlc2NlbmRpbmcgRnJhY3Rpb24nLFxuICAgIGhpbnQ6ICdGaW5kIHRoZSBuZWdhdGl2ZSBmcmFjdGlvbmFsIHNsb3BlIGNvbm5lY3RpbmcgYWxsIHRocmVlIG9yYml0YWwgbm9kZXMuJyxcbiAgICByZWNvbW1lbmRlZE1vZGU6ICdkaWFsJyxcbiAgICB0YXJnZXRSaXNlOiAtMixcbiAgICB0YXJnZXRSdW46IDMsXG4gICAgdGFyZ2V0QjogMixcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IHg6IC02LCB5OiA2IH0sXG4gICAgICB7IHg6IDMsIHk6IDAgfSxcbiAgICAgIHsgeDogNiwgeTogLTIgfSxcbiAgICBdLFxuICAgIHN0YXJ0QjogMCxcbiAgICBzdGFydFJpc2U6IC0xLFxuICAgIHN0YXJ0UnVuOiAxLFxuICAgIHNob3dDb29yZHM6IHRydWUsXG4gIH0sXG4gIHtcbiAgICB3YXZlTnVtYmVyOiA3LFxuICAgIHRpdGxlOiAnWmVyby1TbG9wZSBIb3Jpem9uJyxcbiAgICBoaW50OiAnQSBob3Jpem9udGFsIHJlbGF5IGNoYWluIGhhcyBzbG9wZSBtID0gMCAoeSA9IGIpLicsXG4gICAgcmVjb21tZW5kZWRNb2RlOiAnZGlhbCcsXG4gICAgdGFyZ2V0UmlzZTogMCxcbiAgICB0YXJnZXRSdW46IDEsXG4gICAgdGFyZ2V0QjogMyxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IHg6IC01LCB5OiAzIH0sXG4gICAgICB7IHg6IDIsIHk6IDMgfSxcbiAgICAgIHsgeDogNiwgeTogMyB9LFxuICAgIF0sXG4gICAgc3RhcnRCOiAtMSxcbiAgICBzdGFydFJpc2U6IDEsXG4gICAgc3RhcnRSdW46IDIsXG4gICAgc2hvd0Nvb3JkczogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIHdhdmVOdW1iZXI6IDgsXG4gICAgdGl0bGU6ICdEcmlmdGluZyBSZWxheSBJbnRlcmNlcHQnLFxuICAgIGhpbnQ6ICdBbGlnbiB3aXRoIHRoZSBtYWdlbnRhIGJlYWNvblx1MjAxOXMgY3Jvc3Npbmcgbm9kZSBhbmQgRklSRSBhcyBpdCB0aHJlYWRzIHRoZSBiZWFtIScsXG4gICAgcmVjb21tZW5kZWRNb2RlOiAnZGlhbCcsXG4gICAgdGFyZ2V0UmlzZTogMSxcbiAgICB0YXJnZXRSdW46IDIsXG4gICAgdGFyZ2V0QjogMSxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IHg6IC00LCB5OiAtMSB9LFxuICAgICAge1xuICAgICAgICB4OiA0LFxuICAgICAgICB5OiAzLFxuICAgICAgICBkcmlmdDogeyBkeDogMCwgZHk6IDIuMiwgc3BlZWQ6IDEuMTUsIHBoYXNlOiAwLjQgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzdGFydEI6IDAsXG4gICAgc3RhcnRSaXNlOiAxLFxuICAgIHN0YXJ0UnVuOiAxLFxuICAgIHNob3dDb29yZHM6IHRydWUsXG4gIH0sXG4gIHtcbiAgICB3YXZlTnVtYmVyOiA5LFxuICAgIHRpdGxlOiAnUHJlY2lzaW9uIEVxdWF0aW9uIExvY2snLFxuICAgIGhpbnQ6ICdDYWxjdWxhdGUgbSA9IHJpc2UvcnVuIGFuZCBiIGZyb20gdGhlIHBsb3R0ZWQgbm9kZXMsIHRoZW4gdHlwZSB5ID0gbXggKyBiLicsXG4gICAgcmVjb21tZW5kZWRNb2RlOiAnZXF1YXRpb24nLFxuICAgIHRhcmdldFJpc2U6IDMsXG4gICAgdGFyZ2V0UnVuOiA0LFxuICAgIHRhcmdldEI6IC0yLFxuICAgIGJlYWNvbnM6IFtcbiAgICAgIHsgeDogLTQsIHk6IC01IH0sXG4gICAgICB7IHg6IDQsIHk6IDEgfSxcbiAgICAgIHsgeDogOCwgeTogNCB9LFxuICAgIF0sXG4gICAgc3RhcnRCOiAwLFxuICAgIHN0YXJ0UmlzZTogMSxcbiAgICBzdGFydFJ1bjogMSxcbiAgICBzaG93Q29vcmRzOiB0cnVlLFxuICB9LFxuICB7XG4gICAgd2F2ZU51bWJlcjogMTAsXG4gICAgdGl0bGU6ICdPcmJpdGFsIERyaWZ0IEdhdW50bGV0JyxcbiAgICBoaW50OiAnVGhyZWFkIHRoZSBzdGF0aW9uYXJ5IGFuY2hvcnMgYW5kIHRpbWUgeW91ciBzaG90IGFzIHRoZSBkcmlmdGluZyBub2RlIGNyb3NzZXMhJyxcbiAgICByZWNvbW1lbmRlZE1vZGU6ICdkaWFsJyxcbiAgICB0YXJnZXRSaXNlOiAtMyxcbiAgICB0YXJnZXRSdW46IDIsXG4gICAgdGFyZ2V0QjogNCxcbiAgICBiZWFjb25zOiBbXG4gICAgICB7IHg6IC0yLCB5OiA3IH0sXG4gICAgICB7IHg6IDQsIHk6IC0yIH0sXG4gICAgICB7XG4gICAgICAgIHg6IDIsXG4gICAgICAgIHk6IDEsXG4gICAgICAgIGRyaWZ0OiB7IGR4OiAyLjQsIGR5OiAwLCBzcGVlZDogMS4zLCBwaGFzZTogMS4yIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgc3RhcnRCOiAwLFxuICAgIHN0YXJ0UmlzZTogLTEsXG4gICAgc3RhcnRSdW46IDEsXG4gICAgc2hvd0Nvb3JkczogdHJ1ZSxcbiAgfSxcbl07XG5cbi8qKiBEZXRlcm1pbmlzdGljIFBSTkcgZm9yIHByb2NlZHVyYWwgd2F2ZXMgMTErICovXG5mdW5jdGlvbiBzZWVkZWRSYW5kb20oc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgbGV0IHMgPSAoc2VlZCAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgcmV0dXJuICgpID0+IHtcbiAgICBzID0gKHMgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgcmV0dXJuIHMgLyA0Mjk0OTY3Mjk2O1xuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0V2F2ZUNvbmZpZyh3YXZlTnVtYmVyOiBudW1iZXIpOiBXYXZlQ29uZmlnIHtcbiAgaWYgKHdhdmVOdW1iZXIgPj0gMSAmJiB3YXZlTnVtYmVyIDw9IEhBTkRDUkFGVEVEX1dBVkVTLmxlbmd0aCkge1xuICAgIHJldHVybiBIQU5EQ1JBRlRFRF9XQVZFU1t3YXZlTnVtYmVyIC0gMV07XG4gIH1cblxuICAvLyBQcm9jZWR1cmFsIGRlZXAtc3BhY2Ugc2VjdG9yIHdhdmVcbiAgY29uc3Qgcm5nID0gc2VlZGVkUmFuZG9tKHdhdmVOdW1iZXIgKiA3OTE5ICsgMzEpO1xuICBjb25zdCBjYW5kaWRhdGVTbG9wZXM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgIFsxLCAyXSwgWy0xLCAyXSwgWzIsIDNdLCBbLTIsIDNdLCBbMywgMl0sIFstMywgMl0sXG4gICAgWzMsIDRdLCBbLTMsIDRdLCBbMSwgM10sIFstMSwgM10sIFsyLCAxXSwgWy0yLCAxXSxcbiAgICBbMSwgMV0sIFstMSwgMV0sIFs0LCAzXSwgWy00LCAzXSxcbiAgXTtcblxuICBsZXQgdGFyZ2V0UmlzZSA9IDE7XG4gIGxldCB0YXJnZXRSdW4gPSAyO1xuICBsZXQgdGFyZ2V0QiA9IDA7XG4gIGxldCBsYXR0aWNlUG9pbnRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG5cbiAgZm9yIChsZXQgYXR0ZW1wdCA9IDA7IGF0dGVtcHQgPCAyNTsgYXR0ZW1wdCsrKSB7XG4gICAgY29uc3QgW3IsIGRdID0gY2FuZGlkYXRlU2xvcGVzW01hdGguZmxvb3Iocm5nKCkgKiBjYW5kaWRhdGVTbG9wZXMubGVuZ3RoKV07XG4gICAgY29uc3QgcmVkID0gcmVkdWNlRnJhY3Rpb24ociwgZCk7XG4gICAgY29uc3QgYiA9IE1hdGguZmxvb3Iocm5nKCkgKiAxMSkgLSA1OyAvLyAtNS4uNVxuICAgIGNvbnN0IHB0czogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IFtdO1xuICAgIGZvciAobGV0IGsgPSAtNzsgayA8PSA3OyBrKyspIHtcbiAgICAgIGNvbnN0IHggPSBrICogcmVkLnJ1bjtcbiAgICAgIGNvbnN0IHkgPSBrICogcmVkLnJpc2UgKyBiO1xuICAgICAgaWYgKHggIT09IDAgJiYgeCA+PSAtNyAmJiB4IDw9IDcgJiYgeSA+PSAtNyAmJiB5IDw9IDcpIHtcbiAgICAgICAgcHRzLnB1c2goeyB4LCB5IH0pO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAocHRzLmxlbmd0aCA+PSAzKSB7XG4gICAgICB0YXJnZXRSaXNlID0gcmVkLnJpc2U7XG4gICAgICB0YXJnZXRSdW4gPSByZWQucnVuO1xuICAgICAgdGFyZ2V0QiA9IGI7XG4gICAgICBsYXR0aWNlUG9pbnRzID0gcHRzO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICB9XG5cbiAgLy8gUGljayAzIHdlbGwtc3BhY2VkIHBvaW50c1xuICBjb25zdCBwaWNrZWQ6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGRyaWZ0PzogeyBkeDogbnVtYmVyOyBkeTogbnVtYmVyOyBzcGVlZDogbnVtYmVyOyBwaGFzZTogbnVtYmVyIH0gfT4gPSBbXG4gICAgbGF0dGljZVBvaW50c1swXSxcbiAgICBsYXR0aWNlUG9pbnRzW01hdGguZmxvb3IobGF0dGljZVBvaW50cy5sZW5ndGggLyAyKV0sXG4gICAgbGF0dGljZVBvaW50c1tsYXR0aWNlUG9pbnRzLmxlbmd0aCAtIDFdLFxuICBdO1xuXG4gIGNvbnN0IGlzRXF1YXRpb25XYXZlID0gd2F2ZU51bWJlciAlIDMgPT09IDA7XG4gIGNvbnN0IGhhc0RyaWZ0ID0gIWlzRXF1YXRpb25XYXZlICYmIHdhdmVOdW1iZXIgJSAyID09PSAwO1xuXG4gIGlmIChoYXNEcmlmdCkge1xuICAgIGNvbnN0IGRyaWZ0SG9yaXpvbnRhbCA9IHJuZygpID4gMC41O1xuICAgIHBpY2tlZFtwaWNrZWQubGVuZ3RoIC0gMV0gPSB7XG4gICAgICAuLi5waWNrZWRbcGlja2VkLmxlbmd0aCAtIDFdLFxuICAgICAgZHJpZnQ6IHtcbiAgICAgICAgZHg6IGRyaWZ0SG9yaXpvbnRhbCA/IDIuMiA6IDAsXG4gICAgICAgIGR5OiBkcmlmdEhvcml6b250YWwgPyAwIDogMi4yLFxuICAgICAgICBzcGVlZDogTWF0aC5taW4oMS44LCAxLjEgKyAod2F2ZU51bWJlciAtIDEwKSAqIDAuMDYpLFxuICAgICAgICBwaGFzZTogcm5nKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgd2F2ZU51bWJlcixcbiAgICB0aXRsZTogYERlZXAtU3BhY2UgU2VjdG9yICR7d2F2ZU51bWJlcn1gLFxuICAgIGhpbnQ6IGlzRXF1YXRpb25XYXZlXG4gICAgICA/ICdFcXVhdGlvbiBDaGFsbGVuZ2U6IFR5cGUgeSA9IG14ICsgYiB0byBsb2NrIGFsbCByZWxheSBub2RlcyEnXG4gICAgICA6IGhhc0RyaWZ0XG4gICAgICAgID8gJ0FsaWduIHRoZSBiZWFtIGFuZCB0aW1lIEZJUkUgd2hlbiB0aGUgZHJpZnRpbmcgYmVhY29uIGNyb3NzZXMhJ1xuICAgICAgICA6ICdUdW5lIHktaW50ZXJjZXB0IChiKSBhbmQgc2xvcGUgKG0gPSByaXNlL3J1bikgdG8gbG9jayB0aGUgcmVsYXkgY2hhaW4uJyxcbiAgICByZWNvbW1lbmRlZE1vZGU6IGlzRXF1YXRpb25XYXZlID8gJ2VxdWF0aW9uJyA6ICdkaWFsJyxcbiAgICB0YXJnZXRSaXNlLFxuICAgIHRhcmdldFJ1bixcbiAgICB0YXJnZXRCLFxuICAgIGJlYWNvbnM6IHBpY2tlZCxcbiAgICBzdGFydEI6IDAsXG4gICAgc3RhcnRSaXNlOiAxLFxuICAgIHN0YXJ0UnVuOiAxLFxuICAgIHNob3dDb29yZHM6IHRydWUsXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBCZWFjb24sIENvbnRyb2xNb2RlLCBQYXJ0aWNsZSwgU2hvY2t3YXZlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBHUklEX01BWCwgR1JJRF9NSU4sIGV2YWx1YXRlTGluZSB9IGZyb20gJy4vbWF0aCc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgR3JpZFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjZWxsOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyU3RhdGUge1xuICB0aW1lOiBudW1iZXI7XG4gIGI6IG51bWJlcjtcbiAgcmlzZTogbnVtYmVyO1xuICBydW46IG51bWJlcjtcbiAgbW9kZTogQ29udHJvbE1vZGU7XG4gIGJlYWNvbnM6IEJlYWNvbltdO1xuICBzaG93Q29vcmRzOiBib29sZWFuO1xuICBpc0RyYWdnaW5nRW1pdHRlcjogYm9vbGVhbjtcbiAgaXNEcmFnZ2luZ1Nsb3BlOiBib29sZWFuO1xuICBob3ZlckVtaXR0ZXI6IGJvb2xlYW47XG4gIGhvdmVyU2xvcGU6IGJvb2xlYW47XG4gIGZpcmVGbGFzaDogbnVtYmVyOyAvLyA+MCA9IGhpdCBmbGFzaCwgPDAgPSBtaXNzIGZsYXNoXG4gIHNoYWtlVGltZTogbnVtYmVyO1xuICBhbGxBbGlnbmVkOiBib29sZWFuO1xuICBwYXJ0aWNsZXM6IFBhcnRpY2xlW107XG4gIHNob2Nrd2F2ZXM6IFNob2Nrd2F2ZVtdO1xufVxuXG5pbnRlcmZhY2UgU3RhciB7XG4gIG54OiBudW1iZXI7XG4gIG55OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9yYml0YWxSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHB1YmxpYyBncmlkUmVjdDogR3JpZFJlY3QgPSB7IHg6IDgwLCB5OiA4MCwgc2l6ZTogNTIwLCBjZWxsOiAzMi41IH07XG5cbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBlbWl0dGVySW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJlYWNvbkltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZWFjb25Mb2NrZWRJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmVhY29uRHJpZnRJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuXG4gICAgdGhpcy5iZ0ltZyA9IHRoaXMubG9hZEltYWdlKCdhc3NldHMvYmFja2dyb3VuZHMvc3BhY2VfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5lbWl0dGVySW1nID0gdGhpcy5sb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL3NhdGVsbGl0ZV9lbWl0dGVyLnBuZycpO1xuICAgIHRoaXMuYmVhY29uSW1nID0gdGhpcy5sb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL3JlbGF5X2JlYWNvbi5wbmcnKTtcbiAgICB0aGlzLmJlYWNvbkxvY2tlZEltZyA9IHRoaXMubG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9yZWxheV9iZWFjb25fbG9ja2VkLnBuZycpO1xuICAgIHRoaXMuYmVhY29uRHJpZnRJbWcgPSB0aGlzLmxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvcmVsYXlfYmVhY29uX2RyaWZ0LnBuZycpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NTsgaSsrKSB7XG4gICAgICB0aGlzLnN0YXJzLnB1c2goe1xuICAgICAgICBueDogKChpICogMTk3MyArIDMxMSkgJSAxMDAwKSAvIDEwMDAsXG4gICAgICAgIG55OiAoKGkgKiAzNTcxICsgNjE3KSAlIDEwMDApIC8gMTAwMCxcbiAgICAgICAgcjogMC43ICsgKChpICogMjkpICUgMTApICogMC4xNCxcbiAgICAgICAgcGhhc2U6IChpICogMS4zNykgJSAoTWF0aC5QSSAqIDIpLFxuICAgICAgICBzcGVlZDogMC44ICsgKGkgJSA1KSAqIDAuMzUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvYWRJbWFnZShzcmM6IHN0cmluZyk6IEhUTUxJbWFnZUVsZW1lbnQge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5zcmMgPSBzcmM7XG4gICAgcmV0dXJuIGltZztcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoZ3JpZFNwYWNlckVsOiBIVE1MRWxlbWVudCB8IG51bGwsIGhpbnRCYW5uZXJFbDogSFRNTEVsZW1lbnQgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy5oZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIC8vIENvbXB1dGUgZXhhY3Qgc3F1YXJlIGdyaWQgYm91bmRzIGluc2lkZSAjZ3JpZC1zcGFjZXIgYmVsb3cgI2hpbnQtYmFubmVyXG4gICAgbGV0IGFyZWFYID0gMTg7XG4gICAgbGV0IGFyZWFZID0gMjQ7XG4gICAgbGV0IGFyZWFXID0gdGhpcy53aWR0aCAtIDM2O1xuICAgIGxldCBhcmVhSCA9IHRoaXMuaGVpZ2h0IC0gNDg7XG5cbiAgICBpZiAoZ3JpZFNwYWNlckVsKSB7XG4gICAgICBjb25zdCByZWN0ID0gZ3JpZFNwYWNlckVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHJlY3Qud2lkdGggPiAxMDAgJiYgcmVjdC5oZWlnaHQgPiAxMDApIHtcbiAgICAgICAgY29uc3QgaGludEggPSBoaW50QmFubmVyRWwgPyBoaW50QmFubmVyRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuaGVpZ2h0ICsgMTAgOiAzNDtcbiAgICAgICAgYXJlYVggPSByZWN0LmxlZnQgKyAxMjtcbiAgICAgICAgYXJlYVkgPSByZWN0LnRvcCArIGhpbnRIO1xuICAgICAgICBhcmVhVyA9IE1hdGgubWF4KDIwMCwgcmVjdC53aWR0aCAtIDI0KTtcbiAgICAgICAgYXJlYUggPSBNYXRoLm1heCgyMDAsIHJlY3QuaGVpZ2h0IC0gaGludEggLSAxMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcGFkID0gMTg7XG4gICAgY29uc3QgcmF3U2l6ZSA9IE1hdGgubWF4KDE4MCwgTWF0aC5taW4oYXJlYVcgLSBwYWQgKiAyLCBhcmVhSCAtIHBhZCAqIDIsIDY4MCkpO1xuICAgIGNvbnN0IHNwYW4gPSBHUklEX01BWCAtIEdSSURfTUlOOyAvLyAxNlxuICAgIGNvbnN0IGNlbGwgPSByYXdTaXplIC8gc3BhbjtcbiAgICBjb25zdCBzaXplID0gY2VsbCAqIHNwYW47XG5cbiAgICB0aGlzLmdyaWRSZWN0ID0ge1xuICAgICAgeDogTWF0aC5yb3VuZChhcmVhWCArIChhcmVhVyAtIHNpemUpICogMC41KSxcbiAgICAgIHk6IE1hdGgucm91bmQoYXJlYVkgKyAoYXJlYUggLSBzaXplKSAqIDAuNSksXG4gICAgICBzaXplLFxuICAgICAgY2VsbCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdyaWRUb1NjcmVlbihneDogbnVtYmVyLCBneTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCB7IHgsIHksIGNlbGwgfSA9IHRoaXMuZ3JpZFJlY3Q7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHggKyAoZ3ggLSBHUklEX01JTikgKiBjZWxsLFxuICAgICAgeTogeSArIChHUklEX01BWCAtIGd5KSAqIGNlbGwsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzY3JlZW5Ub0dyaWQoc3g6IG51bWJlciwgc3k6IG51bWJlcik6IHsgZ3g6IG51bWJlcjsgZ3k6IG51bWJlciB9IHtcbiAgICBjb25zdCB7IHgsIHksIGNlbGwgfSA9IHRoaXMuZ3JpZFJlY3Q7XG4gICAgcmV0dXJuIHtcbiAgICAgIGd4OiBHUklEX01JTiArIChzeCAtIHgpIC8gY2VsbCxcbiAgICAgIGd5OiBHUklEX01BWCAtIChzeSAtIHkpIC8gY2VsbCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU2NyZWVuIG1pY3JvLXNoYWtlIG9uIG1pc3MvZmlyZSBpbXBhY3RcbiAgICBpZiAoc3RhdGUuc2hha2VUaW1lID4gMCkge1xuICAgICAgY29uc3QgbWFnID0gTWF0aC5taW4oNiwgc3RhdGUuc2hha2VUaW1lICogMjIpO1xuICAgICAgY29uc3Qgb3ggPSBNYXRoLnNpbihzdGF0ZS50aW1lICogNzUpICogbWFnO1xuICAgICAgY29uc3Qgb3kgPSBNYXRoLmNvcyhzdGF0ZS50aW1lICogOTEpICogbWFnO1xuICAgICAgY3R4LnRyYW5zbGF0ZShveCwgb3kpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKHN0YXRlLnRpbWUpO1xuICAgIHRoaXMuZHJhd0Nvb3JkaW5hdGVQbGFuZShzdGF0ZSk7XG4gICAgdGhpcy5kcmF3RHJpZnRUcmFja3Moc3RhdGUpO1xuICAgIGlmIChzdGF0ZS5tb2RlID09PSAnZGlhbCcpIHtcbiAgICAgIHRoaXMuZHJhd1Nsb3BlVHJpYW5nbGUoc3RhdGUpO1xuICAgIH1cbiAgICB0aGlzLmRyYXdMYXNlckJlYW0oc3RhdGUpO1xuICAgIHRoaXMuZHJhd0JlYWNvbnMoc3RhdGUpO1xuICAgIHRoaXMuZHJhd0VtaXR0ZXIoc3RhdGUpO1xuICAgIGlmIChzdGF0ZS5tb2RlID09PSAnZGlhbCcpIHtcbiAgICAgIHRoaXMuZHJhd1Nsb3BlSGFuZGxlKHN0YXRlKTtcbiAgICB9XG4gICAgdGhpcy5kcmF3RWZmZWN0cyhzdGF0ZSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2Ryb3AodGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDYwQTE0JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgaWYgKHRoaXMuYmdJbWcuY29tcGxldGUgJiYgdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpdyA9IHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoO1xuICAgICAgY29uc3QgaWggPSB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHRoaXMud2lkdGggLyBpdywgdGhpcy5oZWlnaHQgLyBpaCk7XG4gICAgICBjb25zdCBkdyA9IGl3ICogc2NhbGU7XG4gICAgICBjb25zdCBkaCA9IGloICogc2NhbGU7XG4gICAgICBjb25zdCBkeCA9ICh0aGlzLndpZHRoIC0gZHcpICogMC41O1xuICAgICAgY29uc3QgZHkgPSAodGhpcy5oZWlnaHQgLSBkaCkgKiAwLjU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC44ODtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHgsIGR5LCBkdywgZGgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgdHdpbmtsaW5nIHN0YXJzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdGFycykge1xuICAgICAgY29uc3QgYWxwaGEgPSAwLjE4ICsgMC4zOCAqICgwLjUgKyAwLjUgKiBNYXRoLnNpbih0aW1lICogcy5zcGVlZCArIHMucGhhc2UpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODUsIDIzOCwgMjU1LCAke2FscGhhLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMubnggKiB0aGlzLndpZHRoLCBzLm55ICogdGhpcy5oZWlnaHQsIHMuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Nvb3JkaW5hdGVQbGFuZShzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB7IHgsIHksIHNpemUsIGNlbGwgfSA9IHRoaXMuZ3JpZFJlY3Q7XG4gICAgY29uc3QgcGFkID0gTWF0aC5taW4oMTgsIGNlbGwgKiAwLjU1KTtcblxuICAgIC8vIFRyYW5zbHVjZW50IGhvbG9ncmFwaGljIHBsYXRlIGJlaGluZCBncmlkXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTQsIDI4LCAwLjc4KSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuYWxsQWxpZ25lZFxuICAgICAgPyAncmdiYSgwLCAyNTUsIDE2MywgMC40NSknXG4gICAgICA6ICdyZ2JhKDAsIDI0MCwgMjU1LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggLSBwYWQsIHkgLSBwYWQsIHNpemUgKyBwYWQgKiAyLCBzaXplICsgcGFkICogMiwgMTIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGNvcm5lciB0ZWxlbWV0cnkgYnJhY2tldHNcbiAgICBjb25zdCBiTGVuID0gMTQ7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuNjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjb25zdCBieDAgPSB4IC0gcGFkO1xuICAgIGNvbnN0IGJ5MCA9IHkgLSBwYWQ7XG4gICAgY29uc3QgYngxID0geCArIHNpemUgKyBwYWQ7XG4gICAgY29uc3QgYnkxID0geSArIHNpemUgKyBwYWQ7XG4gICAgY29uc3QgY29ybmVyczogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgW2J4MCwgYnkwLCAxLCAxXSxcbiAgICAgIFtieDEsIGJ5MCwgLTEsIDFdLFxuICAgICAgW2J4MCwgYnkxLCAxLCAtMV0sXG4gICAgICBbYngxLCBieTEsIC0xLCAtMV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtjeCwgY3ksIHN4LCBzeV0gb2YgY29ybmVycykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCwgY3kgKyBzeSAqIGJMZW4pO1xuICAgICAgY3R4LmxpbmVUbyhjeCwgY3kpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIHN4ICogYkxlbiwgY3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIExhdHRpY2UgZ3JpZCBsaW5lc1xuICAgIGZvciAobGV0IGkgPSBHUklEX01JTjsgaSA8PSBHUklEX01BWDsgaSsrKSB7XG4gICAgICBjb25zdCBweCA9IE1hdGgucm91bmQoeCArIChpIC0gR1JJRF9NSU4pICogY2VsbCkgKyAwLjU7XG4gICAgICBjb25zdCBweSA9IE1hdGgucm91bmQoeSArIChHUklEX01BWCAtIGkpICogY2VsbCkgKyAwLjU7XG4gICAgICBjb25zdCBpc01ham9yID0gaSAlIDIgPT09IDA7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzTWFqb3JcbiAgICAgICAgPyAncmdiYSg1NiwgMTUyLCAyMTAsIDAuMjQpJ1xuICAgICAgICA6ICdyZ2JhKDM0LCA5NiwgMTQ4LCAwLjE0KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhweCwgeSk7XG4gICAgICBjdHgubGluZVRvKHB4LCB5ICsgc2l6ZSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgcHkpO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgc2l6ZSwgcHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBsYXR0aWNlIGludGVyc2VjdGlvbiBkb3RzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEyMCwgMjIwLCAyNTUsIDAuMiknO1xuICAgIGZvciAobGV0IGd4ID0gR1JJRF9NSU47IGd4IDw9IEdSSURfTUFYOyBneCArPSAyKSB7XG4gICAgICBmb3IgKGxldCBneSA9IEdSSURfTUlOOyBneSA8PSBHUklEX01BWDsgZ3kgKz0gMikge1xuICAgICAgICBjb25zdCBwdCA9IHRoaXMuZ3JpZFRvU2NyZWVuKGd4LCBneSk7XG4gICAgICAgIGN0eC5maWxsUmVjdChwdC54IC0gMSwgcHQueSAtIDEsIDIsIDIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEhpZ2hsaWdodGVkIFggYW5kIFkgYXhlc1xuICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMuZ3JpZFRvU2NyZWVuKDAsIDApO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDAsIDI0MCwgMjU1LCAwLjYyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuNDUpJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG5cbiAgICAvLyBYLWF4aXNcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCBvcmlnaW4ueSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgc2l6ZSwgb3JpZ2luLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFktYXhpcyAoYnJpZ2h0ZXIgcmFpbCBzaW5jZSBlbWl0dGVyIHNsaWRlcyBhbG9uZyB5LWF4aXMpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuODIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKG9yaWdpbi54LCB5KTtcbiAgICBjdHgubGluZVRvKG9yaWdpbi54LCB5ICsgc2l6ZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIEF4aXMgYXJyb3doZWFkc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzAwRjBGRic7XG4gICAgLy8gK3ggYXJyb3dcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgc2l6ZSArIDUsIG9yaWdpbi55KTtcbiAgICBjdHgubGluZVRvKHggKyBzaXplIC0gNCwgb3JpZ2luLnkgLSA0KTtcbiAgICBjdHgubGluZVRvKHggKyBzaXplIC0gNCwgb3JpZ2luLnkgKyA0KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICAvLyAreSBhcnJvd1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKG9yaWdpbi54LCB5IC0gNSk7XG4gICAgY3R4LmxpbmVUbyhvcmlnaW4ueCAtIDQsIHkgKyA0KTtcbiAgICBjdHgubGluZVRvKG9yaWdpbi54ICsgNCwgeSArIDQpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQXhpcyBsZXR0ZXIgbGFiZWxzICgneCcgYW5kICd5JylcbiAgICBjb25zdCBsYWJlbEZvbnRTaXplID0gTWF0aC5tYXgoMTEsIE1hdGgubWluKDE0LCBNYXRoLnJvdW5kKGNlbGwgKiAwLjQyKSkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2xhYmVsRm9udFNpemV9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjN0RGOUZGJztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY3R4LmZpbGxUZXh0KCd4JywgeCArIHNpemUgLSAyLCBvcmlnaW4ueSAtIDcpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dCgneScsIG9yaWdpbi54ICsgOCwgeSArIDIpO1xuXG4gICAgLy8gVGljayBtYXJrcyAmIGludGVnZXIgbGFiZWxzXG4gICAgY29uc3Qgc3RlcCA9IGNlbGwgPCAyMSA/IDIgOiAxO1xuICAgIGNvbnN0IHRpY2tGb250ID0gTWF0aC5tYXgoOSwgTWF0aC5taW4oMTEsIE1hdGgucm91bmQoY2VsbCAqIDAuMzQpKSk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7dGlja0ZvbnR9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE3MCwgMjE1LCAyNDIsIDAuOCknO1xuXG4gICAgZm9yIChsZXQgaSA9IEdSSURfTUlOOyBpIDw9IEdSSURfTUFYOyBpKyspIHtcbiAgICAgIGlmIChpID09PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChpICUgc3RlcCAhPT0gMCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHB4ID0geCArIChpIC0gR1JJRF9NSU4pICogY2VsbDtcbiAgICAgIGNvbnN0IHB5ID0geSArIChHUklEX01BWCAtIGkpICogY2VsbDtcblxuICAgICAgLy8gWC1heGlzIHRpY2tcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDAsIDI0MCwgMjU1LCAwLjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHB4LCBvcmlnaW4ueSAtIDMpO1xuICAgICAgY3R4LmxpbmVUbyhweCwgb3JpZ2luLnkgKyAzKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxUZXh0KFN0cmluZyhpKSwgcHgsIG9yaWdpbi55ICsgNSk7XG5cbiAgICAgIC8vIFktYXhpcyB0aWNrXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKG9yaWdpbi54IC0gMywgcHkpO1xuICAgICAgY3R4LmxpbmVUbyhvcmlnaW4ueCArIDMsIHB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoU3RyaW5nKGkpLCBvcmlnaW4ueCAtIDYsIHB5KTtcbiAgICB9XG5cbiAgICAvLyBPcmlnaW4gMCBsYWJlbFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNzAsIDIxNSwgMjQyLCAwLjY1KSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dCgnMCcsIG9yaWdpbi54IC0gNSwgb3JpZ2luLnkgKyA0KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEcmlmdFRyYWNrcyhzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBmb3IgKGNvbnN0IGJjIG9mIHN0YXRlLmJlYWNvbnMpIHtcbiAgICAgIGlmICghYmMuZHJpZnQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcDEgPSB0aGlzLmdyaWRUb1NjcmVlbihiYy5hbmNob3JYIC0gYmMuZHJpZnQuZHgsIGJjLmFuY2hvclkgLSBiYy5kcmlmdC5keSk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuZ3JpZFRvU2NyZWVuKGJjLmFuY2hvclggKyBiYy5kcmlmdC5keCwgYmMuYW5jaG9yWSArIGJjLmRyaWZ0LmR5KTtcbiAgICAgIGNvbnN0IGFuY2hvciA9IHRoaXMuZ3JpZFRvU2NyZWVuKGJjLmFuY2hvclgsIGJjLmFuY2hvclkpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC40MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICAgIGN0eC5saW5lVG8ocDIueCwgcDIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAvLyBDcm9zc2luZyB0YXJnZXQgZGlhbW9uZCBvbiB0aGUgbGF0dGljZSBwb2ludFxuICAgICAgY29uc3QgZCA9IDY7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjg1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhhbmNob3IueCwgYW5jaG9yLnkgLSBkKTtcbiAgICAgIGN0eC5saW5lVG8oYW5jaG9yLnggKyBkLCBhbmNob3IueSk7XG4gICAgICBjdHgubGluZVRvKGFuY2hvci54LCBhbmNob3IueSArIGQpO1xuICAgICAgY3R4LmxpbmVUbyhhbmNob3IueCAtIGQsIGFuY2hvci55KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2xvcGVUcmlhbmdsZShzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IHJpc2UsIHJ1biwgYiB9ID0gc3RhdGU7XG4gICAgaWYgKHJpc2UgPT09IDApIHJldHVybjtcblxuICAgIC8vIFBpY2sgYSB0cmlhbmdsZSBwb2ludCB0aGF0IHN0YXlzIGNvbWZvcnRhYmx5IGluc2lkZSB0aGUgZ3JpZFxuICAgIGNvbnN0IGRpciA9IGIgKyByaXNlIDw9IEdSSURfTUFYICYmIGIgKyByaXNlID49IEdSSURfTUlOICYmIHJ1biA8PSBHUklEX01BWCA/IDEgOiAtMTtcbiAgICBjb25zdCB4MSA9IDA7XG4gICAgY29uc3QgeTEgPSBiO1xuICAgIGNvbnN0IHgyID0gZGlyICogcnVuO1xuICAgIGNvbnN0IHkyID0gYiArIGRpciAqIHJpc2U7XG5cbiAgICBpZiAoeDIgPCBHUklEX01JTiB8fCB4MiA+IEdSSURfTUFYIHx8IHkyIDwgR1JJRF9NSU4gfHwgeTIgPiBHUklEX01BWCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcFN0YXJ0ID0gdGhpcy5ncmlkVG9TY3JlZW4oeDEsIHkxKTtcbiAgICBjb25zdCBwQ29ybmVyID0gdGhpcy5ncmlkVG9TY3JlZW4oeDIsIHkxKTtcbiAgICBjb25zdCBwRW5kID0gdGhpcy5ncmlkVG9TY3JlZW4oeDIsIHkyKTtcblxuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMjQwLCAyNTUsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuXG4gICAgLy8gSG9yaXpvbnRhbCBydW4gbGVnXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocFN0YXJ0LngsIHBTdGFydC55KTtcbiAgICBjdHgubGluZVRvKHBDb3JuZXIueCwgcENvcm5lci55KTtcbiAgICBjdHgubGluZVRvKHBFbmQueCwgcEVuZC55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIENvbXBhY3QgZGFyay1iYWNrZWQgcnVuIC8gcmlzZSBiYWRnZXMgcG9zaXRpb25lZCBjbGVhbmx5IGF3YXkgZnJvbSBlbWl0dGVyXG4gICAgY29uc3QgZHJhd0JhZGdlID0gKHR4dDogc3RyaW5nLCBjeDogbnVtYmVyLCBjeTogbnVtYmVyKSA9PiB7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHR4dCkud2lkdGg7XG4gICAgICBjb25zdCBidyA9IHR3ICsgODtcbiAgICAgIGNvbnN0IGJoID0gMTU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNiwgMTMsIDI2LCAwLjg1KSc7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gYncgKiAwLjUsIGN5IC0gYmggKiAwLjUsIGJ3LCBiaCwgMyk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEyNSwgMjQ5LCAyNTUsIDAuOTUpJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dCh0eHQsIGN4LCBjeSArIDAuNSk7XG4gICAgfTtcblxuICAgIGNvbnN0IHJ1bk1pZFggPSAocFN0YXJ0LnggKyBwQ29ybmVyLngpICogMC41ICsgKHJ1biA9PT0gMSA/IGRpciAqIDEwIDogMCk7XG4gICAgY29uc3QgcnVuWSA9IHBDb3JuZXIueSArIChkaXIgKiByaXNlID4gMCA/IDE1IDogLTE1KTtcbiAgICBkcmF3QmFkZ2UoYCske01hdGguYWJzKHJ1bil9YCwgcnVuTWlkWCwgcnVuWSk7XG5cbiAgICBjb25zdCByaXNlVmFsID0gZGlyICogcmlzZTtcbiAgICBjb25zdCByaXNlWCA9IHBDb3JuZXIueCArIChkaXIgPiAwID8gMjIgOiAtMjIpO1xuICAgIGNvbnN0IHJpc2VNaWRZID0gKHBDb3JuZXIueSArIHBFbmQueSkgKiAwLjU7XG4gICAgZHJhd0JhZGdlKGAke3Jpc2VWYWwgPiAwID8gJysnIDogJyd9JHtyaXNlVmFsfWAsIHJpc2VYLCByaXNlTWlkWSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8qKiBDb21wdXRlcyB0aGUgdHdvIGVuZHBvaW50cyBvZiB0aGUgaW5maW5pdGUgbGluZSBjbGlwcGVkIHRvIFtHUklEX01JTiwgR1JJRF9NQVhdXjIgKi9cbiAgcHJpdmF0ZSBjbGlwTGluZVRvR3JpZChyaXNlOiBudW1iZXIsIHJ1bjogbnVtYmVyLCBiOiBudW1iZXIpOiBbeyB4OiBudW1iZXI7IHk6IG51bWJlciB9LCB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH1dIHwgbnVsbCB7XG4gICAgY29uc3QgcHRzOiBBcnJheTx7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfT4gPSBbXTtcbiAgICBjb25zdCBlcHMgPSAxZS02O1xuXG4gICAgLy8gSW50ZXJzZWN0aW9ucyB3aXRoIHggPSBHUklEX01JTiBhbmQgeCA9IEdSSURfTUFYXG4gICAgZm9yIChjb25zdCBneCBvZiBbR1JJRF9NSU4sIEdSSURfTUFYXSkge1xuICAgICAgY29uc3QgZ3kgPSBldmFsdWF0ZUxpbmUoZ3gsIHJpc2UsIHJ1biwgYik7XG4gICAgICBpZiAoZ3kgPj0gR1JJRF9NSU4gLSBlcHMgJiYgZ3kgPD0gR1JJRF9NQVggKyBlcHMpIHtcbiAgICAgICAgcHRzLnB1c2goeyBneCwgZ3k6IE1hdGgubWF4KEdSSURfTUlOLCBNYXRoLm1pbihHUklEX01BWCwgZ3kpKSB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBJbnRlcnNlY3Rpb25zIHdpdGggeSA9IEdSSURfTUlOIGFuZCB5ID0gR1JJRF9NQVggKHdoZW4gcmlzZSAhPT0gMClcbiAgICBpZiAoTWF0aC5hYnMocmlzZSkgPiBlcHMpIHtcbiAgICAgIGZvciAoY29uc3QgZ3kgb2YgW0dSSURfTUlOLCBHUklEX01BWF0pIHtcbiAgICAgICAgY29uc3QgZ3ggPSAoKGd5IC0gYikgKiBydW4pIC8gcmlzZTtcbiAgICAgICAgaWYgKGd4ID49IEdSSURfTUlOIC0gZXBzICYmIGd4IDw9IEdSSURfTUFYICsgZXBzKSB7XG4gICAgICAgICAgcHRzLnB1c2goeyBneDogTWF0aC5tYXgoR1JJRF9NSU4sIE1hdGgubWluKEdSSURfTUFYLCBneCkpLCBneSB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERlZHVwbGljYXRlXG4gICAgY29uc3QgdW5pcXVlOiBBcnJheTx7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfT4gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgcHRzKSB7XG4gICAgICBpZiAoIXVuaXF1ZS5zb21lKCh1KSA9PiBNYXRoLmh5cG90KHUuZ3ggLSBwLmd4LCB1Lmd5IC0gcC5neSkgPCAxZS0zKSkge1xuICAgICAgICB1bmlxdWUucHVzaChwKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHVuaXF1ZS5sZW5ndGggPCAyKSByZXR1cm4gbnVsbDtcblxuICAgIC8vIFNvcnQgbGVmdC10by1yaWdodFxuICAgIHVuaXF1ZS5zb3J0KChhLCBiUHQpID0+IGEuZ3ggLSBiUHQuZ3gpO1xuICAgIHJldHVybiBbXG4gICAgICB0aGlzLmdyaWRUb1NjcmVlbih1bmlxdWVbMF0uZ3gsIHVuaXF1ZVswXS5neSksXG4gICAgICB0aGlzLmdyaWRUb1NjcmVlbih1bmlxdWVbdW5pcXVlLmxlbmd0aCAtIDFdLmd4LCB1bmlxdWVbdW5pcXVlLmxlbmd0aCAtIDFdLmd5KSxcbiAgICBdO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFzZXJCZWFtKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHNlZyA9IHRoaXMuY2xpcExpbmVUb0dyaWQoc3RhdGUucmlzZSwgc3RhdGUucnVuLCBzdGF0ZS5iKTtcbiAgICBpZiAoIXNlZykgcmV0dXJuO1xuICAgIGNvbnN0IFtwMSwgcDJdID0gc2VnO1xuXG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgaXNNaXNzID0gc3RhdGUuZmlyZUZsYXNoIDwgMDtcbiAgICBjb25zdCBpc0hpdCA9IHN0YXRlLmZpcmVGbGFzaCA+IDA7XG4gICAgY29uc3QgZmxhc2hBbXQgPSBNYXRoLmFicyhzdGF0ZS5maXJlRmxhc2gpO1xuXG4gICAgY29uc3Qgb3V0ZXJDb2xvciA9IGlzTWlzc1xuICAgICAgPyAncmdiYSgyNTUsIDc3LCAxMDYsIDAuNzIpJ1xuICAgICAgOiBpc0hpdCB8fCBzdGF0ZS5hbGxBbGlnbmVkXG4gICAgICAgID8gJ3JnYmEoMCwgMjU1LCAxOTUsIDAuODUpJ1xuICAgICAgICA6ICdyZ2JhKDAsIDI0MCwgMjU1LCAwLjY1KSc7XG4gICAgY29uc3QgY29yZUNvbG9yID0gaXNNaXNzXG4gICAgICA/ICcjRkZEMUQ5J1xuICAgICAgOiBpc0hpdFxuICAgICAgICA/ICcjRkZGRkZGJ1xuICAgICAgICA6ICcjRDhGRkZGJztcblxuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDcpO1xuICAgIGNvbnN0IG91dGVyV2lkdGggPSAoaXNIaXQgPyAxNCA6IGlzTWlzcyA/IDEwIDogc3RhdGUuYWxsQWxpZ25lZCA/IDEwIDogNykgKyBmbGFzaEFtdCAqIDggKyBwdWxzZSAqIDEuNTtcbiAgICBjb25zdCBjb3JlV2lkdGggPSAoaXNIaXQgPyA0LjUgOiBzdGF0ZS5hbGxBbGlnbmVkID8gMy4yIDogMi4zKSArIGZsYXNoQW10ICogMi41O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDbGlwIHN0cmljdGx5IHRvIGdyaWQgYm94XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KHRoaXMuZ3JpZFJlY3QueCAtIDIsIHRoaXMuZ3JpZFJlY3QueSAtIDIsIHRoaXMuZ3JpZFJlY3Quc2l6ZSArIDQsIHRoaXMuZ3JpZFJlY3Quc2l6ZSArIDQpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcblxuICAgIC8vIE91dGVyIGJsb29tIGhhbG9cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBvdXRlckNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBvdXRlcldpZHRoO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGlzTWlzcyA/ICcjRkY0RDZBJyA6ICcjMDBGMEZGJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE4ICsgZmxhc2hBbXQgKiAxNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICBjdHgubGluZVRvKHAyLngsIHAyLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElubmVyIGJyaWdodCBwbGFzbWEgY29yZVxuICAgIGN0eC5zaGFkb3dCbHVyID0gNjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb3JlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGNvcmVXaWR0aDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICBjdHgubGluZVRvKHAyLngsIHAyLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEFuaW1hdGVkIHRlbGVtZXRyeSBlbmVyZ3kgZGFzaGVzIHRyYXZlbGluZyBhbG9uZyB0aGUgYmVhbVxuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc01pc3MgPyAncmdiYSgyNTUsIDE2MCwgMTc1LCAwLjc1KScgOiAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjc1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguc2V0TGluZURhc2goWzEwLCAyOF0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC0oc3RhdGUudGltZSAqIDk1KTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICBjdHgubGluZVRvKHAyLngsIHAyLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JlYWNvbnMoc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3Qgc3ByaXRlU2l6ZSA9IE1hdGgubWF4KDI4LCBNYXRoLm1pbig0NCwgdGhpcy5ncmlkUmVjdC5jZWxsICogMS4xNSkpO1xuXG4gICAgZm9yIChjb25zdCBiYyBvZiBzdGF0ZS5iZWFjb25zKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdyaWRUb1NjcmVlbihiYy54LCBiYy55KTtcbiAgICAgIGNvbnN0IGlzRW5lcmdpemVkID0gYmMuYWxpZ25lZCB8fCBiYy5sb2NrZWQ7XG4gICAgICBjb25zdCBpc0RyaWZ0ID0gQm9vbGVhbihiYy5kcmlmdCk7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAvLyBPdXRlciBwdWxzaW5nIGF1cmEgcmluZ1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogNSArIGJjLmlkKTtcbiAgICAgIGNvbnN0IHJpbmdSYWRpdXMgPSBzcHJpdGVTaXplICogMC41MiArIHB1bHNlICogNDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRW5lcmdpemVkXG4gICAgICAgID8gYHJnYmEoMCwgMjU1LCAxNjMsICR7KDAuNTUgKyBwdWxzZSAqIDAuMzUpLnRvRml4ZWQoMil9KWBcbiAgICAgICAgOiBpc0RyaWZ0XG4gICAgICAgICAgPyBgcmdiYSgyNDQsIDExNCwgMTgyLCAkeygwLjQ1ICsgcHVsc2UgKiAwLjM1KS50b0ZpeGVkKDIpfSlgXG4gICAgICAgICAgOiBgcmdiYSgyNTUsIDE3NiwgMzIsICR7KDAuNCArIHB1bHNlICogMC4zKS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzRW5lcmdpemVkID8gMi40IDogMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHJpbmdSYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gRHJhdyByYXN0ZXIgc3ByaXRlIChzbG93bHkgcm90YXRpbmcgZm9yIHNjaS1maSBvcmJpdGFsIGZlZWwpXG4gICAgICBjb25zdCBpbWcgPSBpc0VuZXJnaXplZFxuICAgICAgICA/IHRoaXMuYmVhY29uTG9ja2VkSW1nXG4gICAgICAgIDogaXNEcmlmdFxuICAgICAgICAgID8gdGhpcy5iZWFjb25EcmlmdEltZ1xuICAgICAgICAgIDogdGhpcy5iZWFjb25JbWc7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHBvcy54LCBwb3MueSk7XG4gICAgICBjdHgucm90YXRlKHN0YXRlLnRpbWUgKiAoaXNFbmVyZ2l6ZWQgPyAwLjkgOiAwLjM1KSAqIChiYy5pZCAlIDIgPT09IDAgPyAxIDogLTEpKTtcbiAgICAgIGlmIChpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgICAgY3R4LmRyYXdJbWFnZShpbWcsIC1zcHJpdGVTaXplICogMC41LCAtc3ByaXRlU2l6ZSAqIDAuNSwgc3ByaXRlU2l6ZSwgc3ByaXRlU2l6ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNFbmVyZ2l6ZWQgPyAnIzAwRkZBMycgOiBpc0RyaWZ0ID8gJyNGNDcyQjYnIDogJyNGRkIwMjAnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgc3ByaXRlU2l6ZSAqIDAuMzUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAgIC8vIENvb3JkaW5hdGUgY2FsbG91dCBwaWxsIG5leHQgdG8gYmVhY29uIChzaG93IGFuY2hvciBjb29yZHMgZm9yIGRyaWZ0aW5nIGJlYWNvbnMpXG4gICAgICBpZiAoc3RhdGUuc2hvd0Nvb3Jkcykge1xuICAgICAgICBjb25zdCBsYWJlbFggPSBpc0RyaWZ0ID8gYmMuYW5jaG9yWCA6IGJjLng7XG4gICAgICAgIGNvbnN0IGxhYmVsWSA9IGlzRHJpZnQgPyBiYy5hbmNob3JZIDogYmMueTtcbiAgICAgICAgY29uc3QgdGV4dCA9IGAoJHtsYWJlbFh9LCAke2xhYmVsWX0pYDtcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHRleHQpLndpZHRoO1xuICAgICAgICBjb25zdCBwaWxsVyA9IHR3ICsgMTA7XG4gICAgICAgIGNvbnN0IHBpbGxIID0gMTg7XG4gICAgICAgIC8vIEtlZXAgbGFiZWwgaW5zaWRlIGdyaWQgYm91bmRzXG4gICAgICAgIGNvbnN0IHBsYWNlTGVmdCA9IHBvcy54ICsgc3ByaXRlU2l6ZSAqIDAuNTUgKyBwaWxsVyA+IHRoaXMuZ3JpZFJlY3QueCArIHRoaXMuZ3JpZFJlY3Quc2l6ZTtcbiAgICAgICAgY29uc3QgcHggPSBwbGFjZUxlZnQgPyBwb3MueCAtIHNwcml0ZVNpemUgKiAwLjU1IC0gcGlsbFcgOiBwb3MueCArIHNwcml0ZVNpemUgKiAwLjU1O1xuICAgICAgICBjb25zdCBweSA9IHBvcy55IC0gcGlsbEggKiAwLjU7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDYsIDEzLCAyNiwgMC44OCknO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0VuZXJnaXplZFxuICAgICAgICAgID8gJ3JnYmEoMCwgMjU1LCAxNjMsIDAuNyknXG4gICAgICAgICAgOiBpc0RyaWZ0XG4gICAgICAgICAgICA/ICdyZ2JhKDI0NCwgMTE0LCAxODIsIDAuNiknXG4gICAgICAgICAgICA6ICdyZ2JhKDI1NSwgMTc2LCAzMiwgMC41NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBweCwgcHksIHBpbGxXLCBwaWxsSCwgNCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNFbmVyZ2l6ZWQgPyAnIzAwRkZBMycgOiBpc0RyaWZ0ID8gJyNGQkNGRTgnIDogJyNGRkUwOTknO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KHRleHQsIHB4ICsgcGlsbFcgKiAwLjUsIHB5ICsgcGlsbEggKiAwLjUgKyAwLjUpO1xuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VtaXR0ZXIoc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oMCwgc3RhdGUuYik7XG4gICAgY29uc3Qgc3ByaXRlU2l6ZSA9IE1hdGgubWF4KDMyLCBNYXRoLm1pbig0OCwgdGhpcy5ncmlkUmVjdC5jZWxsICogMS4yNSkpO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHN0YXRlLmlzRHJhZ2dpbmdFbWl0dGVyIHx8IHN0YXRlLmhvdmVyRW1pdHRlcjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gSW50ZXJhY3RpdmUgaGFsbyAmIHZlcnRpY2FsIGRyYWcgY2hldnJvbnNcbiAgICBjb25zdCBoYWxvUiA9IHNwcml0ZVNpemUgKiAoYWN0aXZlID8gMC42OCA6IDAuNTYpICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDQpICogMjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBhY3RpdmUgPyAnIzAwRjBGRicgOiAncmdiYSgwLCAyNDAsIDI1NSwgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGFjdGl2ZSA/IDIuNCA6IDEuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIGhhbG9SLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU21hbGwgdXAvZG93biBjaGV2cm9ucyBoaW50aW5nIHZlcnRpY2FsIGRyYWcgb24geS1heGlzXG4gICAgY29uc3QgY2hldk9mZiA9IGhhbG9SICsgNjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAyNDAsIDI1NSwgMC43NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocG9zLnggLSA0LCBwb3MueSAtIGNoZXZPZmYgKyAzKTtcbiAgICBjdHgubGluZVRvKHBvcy54LCBwb3MueSAtIGNoZXZPZmYgLSAxKTtcbiAgICBjdHgubGluZVRvKHBvcy54ICsgNCwgcG9zLnkgLSBjaGV2T2ZmICsgMyk7XG4gICAgY3R4Lm1vdmVUbyhwb3MueCAtIDQsIHBvcy55ICsgY2hldk9mZiAtIDMpO1xuICAgIGN0eC5saW5lVG8ocG9zLngsIHBvcy55ICsgY2hldk9mZiArIDEpO1xuICAgIGN0eC5saW5lVG8ocG9zLnggKyA0LCBwb3MueSArIGNoZXZPZmYgLSAzKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEcmF3IGVtaXR0ZXIgc2F0ZWxsaXRlIHNwcml0ZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShwb3MueCwgcG9zLnkpO1xuICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMigtc3RhdGUucmlzZSwgc3RhdGUucnVuKTtcbiAgICBjdHgucm90YXRlKGFuZ2xlKTtcbiAgICBpZiAodGhpcy5lbWl0dGVySW1nLmNvbXBsZXRlICYmIHRoaXMuZW1pdHRlckltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuZW1pdHRlckltZywgLXNwcml0ZVNpemUgKiAwLjUsIC1zcHJpdGVTaXplICogMC41LCBzcHJpdGVTaXplLCBzcHJpdGVTaXplKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMDBGMEZGJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgc3ByaXRlU2l6ZSAqIDAuMzUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8qKiBTZWNvbmRhcnkgZHJhZ2dhYmxlIHNsb3BlIGhhbmRsZSBhdCAocnVuLCBiICsgcmlzZSkgZm9yIGludHVpdGl2ZSBkaXJlY3QtbWFuaXB1bGF0aW9uIGFpbWluZyAqL1xuICBwdWJsaWMgZ2V0U2xvcGVIYW5kbGVHcmlkUG9zKHN0YXRlOiBQaWNrPFJlbmRlclN0YXRlLCAncmlzZScgfCAncnVuJyB8ICdiJz4pOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IGRpciA9XG4gICAgICBzdGF0ZS5iICsgc3RhdGUucmlzZSA8PSBHUklEX01BWCAmJlxuICAgICAgc3RhdGUuYiArIHN0YXRlLnJpc2UgPj0gR1JJRF9NSU4gJiZcbiAgICAgIHN0YXRlLnJ1biA8PSBHUklEX01BWFxuICAgICAgICA/IDFcbiAgICAgICAgOiAtMTtcbiAgICBjb25zdCBneCA9IGRpciAqIHN0YXRlLnJ1bjtcbiAgICBjb25zdCBneSA9IHN0YXRlLmIgKyBkaXIgKiBzdGF0ZS5yaXNlO1xuICAgIGlmIChneCA8IEdSSURfTUlOIHx8IGd4ID4gR1JJRF9NQVggfHwgZ3kgPCBHUklEX01JTiB8fCBneSA+IEdSSURfTUFYKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBneCwgZ3kgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Nsb3BlSGFuZGxlKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGggPSB0aGlzLmdldFNsb3BlSGFuZGxlR3JpZFBvcyhzdGF0ZSk7XG4gICAgaWYgKCFoKSByZXR1cm47XG4gICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oaC5neCwgaC5neSk7XG4gICAgY29uc3QgYWN0aXZlID0gc3RhdGUuaXNEcmFnZ2luZ1Nsb3BlIHx8IHN0YXRlLmhvdmVyU2xvcGU7XG5cbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBhY3RpdmUgPyAnIzAwRjBGRicgOiAncmdiYSg2LCAxNiwgMzAsIDAuOSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMDBGMEZGJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIGFjdGl2ZSA/IDggOiA2LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VmZmVjdHMoc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgZm9yIChjb25zdCBzdyBvZiBzdGF0ZS5zaG9ja3dhdmVzKSB7XG4gICAgICBjb25zdCB0ID0gMSAtIHN3LmxpZmUgLyBzdy5tYXhMaWZlO1xuICAgICAgY29uc3QgciA9IHN3LnJhZGl1cyArIChzdy5tYXhSYWRpdXMgLSBzdy5yYWRpdXMpICogdDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN3LmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgc3cubGlmZSAvIHN3Lm1heExpZmUpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMgKiAoc3cubGlmZSAvIHN3Lm1heExpZmUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzdy54LCBzdy55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBwIG9mIHN0YXRlLnBhcnRpY2xlcykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgciwgeSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgdyAtIHIsIHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5LCB4ICsgdywgeSArIHIpO1xuICAgIGN0eC5saW5lVG8oeCArIHcsIHkgKyBoIC0gcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHkgKyBoLCB4ICsgdyAtIHIsIHkgKyBoKTtcbiAgICBjdHgubGluZVRvKHggKyByLCB5ICsgaCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSArIGgsIHgsIHkgKyBoIC0gcik7XG4gICAgY3R4LmxpbmVUbyh4LCB5ICsgcik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCwgeSwgeCArIHIsIHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBPcmJpdGFsQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdldFdhdmVDb25maWcgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQge1xuICBHUklEX01BWCxcbiAgR1JJRF9NSU4sXG4gIGRpYWdub3NlTWlzcyxcbiAgZm9ybWF0RXF1YXRpb24sXG4gIGZvcm1hdFNsb3BlLFxuICBwYXJzZUVxdWF0aW9uLFxuICBwb2ludExpbmVEaXN0YW5jZSxcbiAgcmVkdWNlRnJhY3Rpb24sXG59IGZyb20gJy4vbWF0aCc7XG5pbXBvcnQgeyBPcmJpdGFsUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgQmVhY29uLFxuICBDb250cm9sTW9kZSxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBhcnRpY2xlLFxuICBTaG9ja3dhdmUsXG4gIFdhdmVDb25maWcsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGVyc2lzdGVkU3RhdHMge1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgYmVzdFdhdmU6IG51bWJlcjtcbn1cblxuY29uc3QgTUFYX0xJVkVTID0gMztcbmNvbnN0IEFMSUdOX1RPTEVSQU5DRSA9IDAuMjQ7IC8vIEdyaWQgdW5pdHMgZm9yIGNsZWFuIGJlYWNvbiBhbGlnbm1lbnQgKGdlbmVyb3VzIGVub3VnaCBmb3IgZHJpZnRpbmcgc2hvdHMpXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdvcmJpdGFsX2xhc2VyX2FycmF5X3N0YXRzX3YxJztcblxuY2xhc3MgT3JiaXRhbExhc2VyR2FtZSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogT3JiaXRhbFJlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBPcmJpdGFsQXVkaW87XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIHByaXZhdGUgaHVkUm9vdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBncmlkU3BhY2VyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhpbnRCYW5uZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkV2F2ZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdHJlYWtFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2hpZWxkc0NvbnRhaW5lckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0dXNCYWRnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlcVJlYWRvdXRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFiRGlhbEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGFiRXFCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGRpYWxDb250cm9sc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlcUNvbnRyb2xzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYkNvb3JkTGFiZWxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsUmlzZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxSdW5FbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbUZyYWNMYWJlbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlcUlucHV0RWw6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgZXFQYXJzZU1zZ0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmaXJlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2FtZW92ZXJPdmVybGF5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXRyeUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZ29TY29yZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1dhdmVzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvQmVzdEVsOiBIVE1MRWxlbWVudDtcblxuICAvLyBHYW1lIFN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSB3YXZlTnVtYmVyID0gMTtcbiAgcHJpdmF0ZSBjdXJyZW50V2F2ZTogV2F2ZUNvbmZpZyA9IGdldFdhdmVDb25maWcoMSk7XG4gIHByaXZhdGUgYmVhY29uczogQmVhY29uW10gPSBbXTtcblxuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBiZXN0U2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSBNQVhfTElWRVM7XG4gIHByaXZhdGUgd2F2ZUF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSB3YXZlQ2xlYXJUaW1lciA9IDA7XG5cbiAgLy8gUGxheWVyIEJlYW0gUGFyYW1ldGVyc1xuICBwcml2YXRlIGIgPSAwO1xuICBwcml2YXRlIHJpc2UgPSAxO1xuICBwcml2YXRlIHJ1biA9IDE7XG4gIHByaXZhdGUgbW9kZTogQ29udHJvbE1vZGUgPSAnZGlhbCc7XG5cbiAgLy8gUG9pbnRlciBkcmFnIHN0YXRlXG4gIHByaXZhdGUgaXNEcmFnZ2luZ0VtaXR0ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nU2xvcGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBob3ZlckVtaXR0ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBob3ZlclNsb3BlID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICAvLyBWRlggc3RhdGVcbiAgcHJpdmF0ZSBmaXJlRmxhc2ggPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZSA9IDA7XG4gIHByaXZhdGUgZmVlZGJhY2tUaW1lciA9IDA7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tLaW5kOiAnbmV1dHJhbCcgfCAnbG9ja2VkJyB8ICdtaXNzJyA9ICduZXV0cmFsJztcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVzOiBTaG9ja3dhdmVbXSA9IFtdO1xuXG4gIHByaXZhdGUgbGFzdFRpbWVzdGFtcCA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gdGhpcy5tdXN0RWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdnYW1lLWNhbnZhcycpO1xuICAgIHRoaXMuaHVkUm9vdEVsID0gdGhpcy5tdXN0RWwoJ2h1ZC1yb290Jyk7XG4gICAgdGhpcy5ncmlkU3BhY2VyRWwgPSB0aGlzLm11c3RFbCgnZ3JpZC1zcGFjZXInKTtcbiAgICB0aGlzLmhpbnRCYW5uZXJFbCA9IHRoaXMubXVzdEVsKCdoaW50LWJhbm5lcicpO1xuICAgIHRoaXMuaHVkV2F2ZUVsID0gdGhpcy5tdXN0RWwoJ2h1ZC13YXZlJyk7XG4gICAgdGhpcy5odWRTY29yZUVsID0gdGhpcy5tdXN0RWwoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuaHVkU3RyZWFrRWwgPSB0aGlzLm11c3RFbCgnaHVkLXN0cmVhaycpO1xuICAgIHRoaXMuc2hpZWxkc0NvbnRhaW5lckVsID0gdGhpcy5tdXN0RWwoJ3NoaWVsZHMtY29udGFpbmVyJyk7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5tdXN0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdtdXRlLWJ0bicpO1xuICAgIHRoaXMuc3RhdHVzQmFkZ2VFbCA9IHRoaXMubXVzdEVsKCdzdGF0dXMtYmFkZ2UnKTtcbiAgICB0aGlzLmVxUmVhZG91dEVsID0gdGhpcy5tdXN0RWwoJ2VxdWF0aW9uLXJlYWRvdXQnKTtcbiAgICB0aGlzLnRhYkRpYWxCdG4gPSB0aGlzLm11c3RFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ3RhYi1kaWFsJyk7XG4gICAgdGhpcy50YWJFcUJ0biA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PigndGFiLWVxdWF0aW9uJyk7XG4gICAgdGhpcy5kaWFsQ29udHJvbHNFbCA9IHRoaXMubXVzdEVsKCdkaWFsLWNvbnRyb2xzJyk7XG4gICAgdGhpcy5lcUNvbnRyb2xzRWwgPSB0aGlzLm11c3RFbCgnZXEtY29udHJvbHMnKTtcbiAgICB0aGlzLnZhbEJFbCA9IHRoaXMubXVzdEVsKCd2YWwtYicpO1xuICAgIHRoaXMuYkNvb3JkTGFiZWxFbCA9IHRoaXMubXVzdEVsKCdiLWNvb3JkLWxhYmVsJyk7XG4gICAgdGhpcy52YWxSaXNlRWwgPSB0aGlzLm11c3RFbCgndmFsLXJpc2UnKTtcbiAgICB0aGlzLnZhbFJ1bkVsID0gdGhpcy5tdXN0RWwoJ3ZhbC1ydW4nKTtcbiAgICB0aGlzLm1GcmFjTGFiZWxFbCA9IHRoaXMubXVzdEVsKCdtLWZyYWMtbGFiZWwnKTtcbiAgICB0aGlzLmVxSW5wdXRFbCA9IHRoaXMubXVzdEVsPEhUTUxJbnB1dEVsZW1lbnQ+KCdlcS1pbnB1dCcpO1xuICAgIHRoaXMuZXFQYXJzZU1zZ0VsID0gdGhpcy5tdXN0RWwoJ2VxLXBhcnNlLW1zZycpO1xuICAgIHRoaXMuZmlyZUJ0biA9IHRoaXMubXVzdEVsPEhUTUxCdXR0b25FbGVtZW50PignZmlyZS1idG4nKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheUVsID0gdGhpcy5tdXN0RWwoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheUVsID0gdGhpcy5tdXN0RWwoJ2dhbWVvdmVyLW92ZXJsYXknKTtcbiAgICB0aGlzLnN0YXJ0QnRuID0gdGhpcy5tdXN0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdzdGFydC1idG4nKTtcbiAgICB0aGlzLnJldHJ5QnRuID0gdGhpcy5tdXN0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdyZXRyeS1idG4nKTtcbiAgICB0aGlzLmdvU2NvcmVFbCA9IHRoaXMubXVzdEVsKCdnby1zY29yZScpO1xuICAgIHRoaXMuZ29XYXZlc0VsID0gdGhpcy5tdXN0RWwoJ2dvLXdhdmVzJyk7XG4gICAgdGhpcy5nb0Jlc3RFbCA9IHRoaXMubXVzdEVsKCdnby1iZXN0Jyk7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IE9yYml0YWxSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBPcmJpdGFsQXVkaW8oKTtcblxuICAgIHRoaXMubG9hZFdhdmUoMSk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcblxuICAgIC8vIEh5ZHJhdGUgcGVyc2lzdGVkIGJlc3Qgc2NvcmVcbiAgICB2b2lkIGxvYWRTdGF0ZTxQZXJzaXN0ZWRTdGF0cz4oU1RPUkFHRV9LRVksIHsgYmVzdFNjb3JlOiAwLCBiZXN0V2F2ZTogMSB9KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKHNhdmVkICYmIHR5cGVvZiBzYXZlZC5iZXN0U2NvcmUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHNhdmVkLmJlc3RTY29yZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBXYWl0IGZvciBPRkwgZm9udHMgdGhlbiBraWNrIG9mZiByZW5kZXIgbG9vcFxuICAgIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgICAgdm9pZCBkb2N1bWVudC5mb250cy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgbXVzdEVsPFQgZXh0ZW5kcyBIVE1MRWxlbWVudCA9IEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsIGFzIFQ7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignb3JpZW50YXRpb25jaGFuZ2UnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG5cbiAgICAvLyBGaXJzdC1nZXN0dXJlIGF1ZGlvIHVubG9ja1xuICAgIGNvbnN0IHVubG9ja09uY2UgPSAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcblxuICAgIC8vIFN0YXJ0ICYgUmV0cnkgYnV0dG9uc1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuICAgIHRoaXMucmV0cnlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgLy8gTXV0ZSB0b2dnbGVcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBNb2RlIHRhYnNcbiAgICB0aGlzLnRhYkRpYWxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNldE1vZGUoJ2RpYWwnKSk7XG4gICAgdGhpcy50YWJFcUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2V0TW9kZSgnZXF1YXRpb24nKSk7XG5cbiAgICAvLyBEaWFsIHN0ZXBwZXJzXG4gICAgdGhpcy5tdXN0RWwoJ2J0bi1iLWRvd24nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWRqdXN0QigtMSkpO1xuICAgIHRoaXMubXVzdEVsKCdidG4tYi11cCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZGp1c3RCKDEpKTtcbiAgICB0aGlzLm11c3RFbCgnYnRuLXJpc2UtZG93bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZGp1c3RSaXNlKC0xKSk7XG4gICAgdGhpcy5tdXN0RWwoJ2J0bi1yaXNlLXVwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFkanVzdFJpc2UoMSkpO1xuICAgIHRoaXMubXVzdEVsKCdidG4tcnVuLWRvd24nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWRqdXN0UnVuKC0xKSk7XG4gICAgdGhpcy5tdXN0RWwoJ2J0bi1ydW4tdXAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWRqdXN0UnVuKDEpKTtcbiAgICB0aGlzLm11c3RFbCgnYnRuLXNpZ24tZmxpcCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5mbGlwU2xvcGVTaWduKCkpO1xuICAgIHRoaXMubXVzdEVsKCdidG4temVyby1zbG9wZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZXRaZXJvU2xvcGUoKSk7XG5cbiAgICAvLyBFcXVhdGlvbiBpbnB1dFxuICAgIHRoaXMuZXFJbnB1dEVsLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4gdGhpcy5vbkVxdWF0aW9uSW5wdXRDaGFuZ2UoKSk7XG4gICAgdGhpcy5lcUlucHV0RWwuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuZmlyZUxhc2VyKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFF1aWNrIG1hdGggY2hpcHNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNoaXAtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHNuaXBwZXQgPSBidG4uZGF0YXNldC5pbnNlcnQgfHwgJyc7XG4gICAgICAgIHRoaXMuZXFJbnB1dEVsLnZhbHVlICs9IHNuaXBwZXQ7XG4gICAgICAgIHRoaXMuZXFJbnB1dEVsLmZvY3VzKCk7XG4gICAgICAgIHRoaXMub25FcXVhdGlvbklucHV0Q2hhbmdlKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEZpcmUgYnV0dG9uXG4gICAgdGhpcy5maXJlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5maXJlTGFzZXIoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIENhbnZhcyBkaXJlY3QgbWFuaXB1bGF0aW9uIChkcmFnIGVtaXR0ZXIgYWxvbmcgeS1heGlzIG9yIGRyYWcgc2xvcGUgaGFuZGxlKVxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5vbkNhbnZhc1BvaW50ZXJEb3duKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLm9uQ2FudmFzUG9pbnRlck1vdmUpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCB0aGlzLm9uQ2FudmFzUG9pbnRlclVwKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIHRoaXMub25DYW52YXNQb2ludGVyVXApO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bik7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSh0aGlzLmdyaWRTcGFjZXJFbCwgdGhpcy5oaW50QmFubmVyRWwpO1xuICB9O1xuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSBNQVhfTElWRVM7XG4gICAgdGhpcy53YXZlQ2xlYXJUaW1lciA9IDA7XG4gICAgdGhpcy5maXJlRmxhc2ggPSAwO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5zaG9ja3dhdmVzID0gW107XG5cbiAgICB0aGlzLmh1ZFJvb3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5sb2FkV2F2ZSgxKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlNb2RlU3dpdGNoKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFdhdmUod2F2ZU51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy53YXZlTnVtYmVyID0gd2F2ZU51bTtcbiAgICB0aGlzLmN1cnJlbnRXYXZlID0gZ2V0V2F2ZUNvbmZpZyh3YXZlTnVtKTtcbiAgICB0aGlzLndhdmVBdHRlbXB0cyA9IDA7XG4gICAgdGhpcy53YXZlQ2xlYXJUaW1lciA9IDA7XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMDtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICcnO1xuICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ25ldXRyYWwnO1xuXG4gICAgdGhpcy5iID0gdGhpcy5jdXJyZW50V2F2ZS5zdGFydEI7XG4gICAgdGhpcy5yaXNlID0gdGhpcy5jdXJyZW50V2F2ZS5zdGFydFJpc2U7XG4gICAgdGhpcy5ydW4gPSB0aGlzLmN1cnJlbnRXYXZlLnN0YXJ0UnVuO1xuXG4gICAgdGhpcy5iZWFjb25zID0gdGhpcy5jdXJyZW50V2F2ZS5iZWFjb25zLm1hcCgoY2ZnLCBpZHgpID0+ICh7XG4gICAgICBpZDogaWR4ICsgMSxcbiAgICAgIGFuY2hvclg6IGNmZy54LFxuICAgICAgYW5jaG9yWTogY2ZnLnksXG4gICAgICB4OiBjZmcueCxcbiAgICAgIHk6IGNmZy55LFxuICAgICAgZHJpZnQ6IGNmZy5kcmlmdCxcbiAgICAgIGFsaWduZWQ6IGZhbHNlLFxuICAgICAgbG9ja2VkOiBmYWxzZSxcbiAgICAgIGxvY2tGbGFzaDogMCxcbiAgICB9KSk7XG5cbiAgICB0aGlzLnNldE1vZGUodGhpcy5jdXJyZW50V2F2ZS5yZWNvbW1lbmRlZE1vZGUsIHRydWUpO1xuICAgIHRoaXMuZXFJbnB1dEVsLnZhbHVlID0gJyc7XG4gICAgdGhpcy5lcVBhcnNlTXNnRWwudGV4dENvbnRlbnQgPSAnUmVhZCB0d28gcmVsYXkgbm9kZXMgYW5kIHR5cGUgeSA9IG14ICsgYi4nO1xuICAgIHRoaXMuZXFQYXJzZU1zZ0VsLmNsYXNzTmFtZSA9ICcnO1xuXG4gICAgdGhpcy51cGRhdGVCZWFjb25Qb3NpdGlvbnNBbmRBbGlnbm1lbnQoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0TW9kZShtb2RlOiBDb250cm9sTW9kZSwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICAgIGNvbnN0IGlzRGlhbCA9IG1vZGUgPT09ICdkaWFsJztcbiAgICB0aGlzLnRhYkRpYWxCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaXNEaWFsKTtcbiAgICB0aGlzLnRhYkVxQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFpc0RpYWwpO1xuICAgIHRoaXMudGFiRGlhbEJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtc2VsZWN0ZWQnLCBTdHJpbmcoaXNEaWFsKSk7XG4gICAgdGhpcy50YWJFcUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtc2VsZWN0ZWQnLCBTdHJpbmcoIWlzRGlhbCkpO1xuXG4gICAgdGhpcy5kaWFsQ29udHJvbHNFbC5zdHlsZS5kaXNwbGF5ID0gaXNEaWFsID8gJycgOiAnbm9uZSc7XG4gICAgdGhpcy5lcUNvbnRyb2xzRWwuc3R5bGUuZGlzcGxheSA9IGlzRGlhbCA/ICdub25lJyA6ICdmbGV4JztcblxuICAgIGlmICghc2lsZW50KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNb2RlU3dpdGNoKCk7XG4gICAgfVxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGFkanVzdEIoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMud2F2ZUNsZWFyVGltZXIgPiAwKSByZXR1cm47XG4gICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KEdSSURfTUlOLCBNYXRoLm1pbihHUklEX01BWCwgdGhpcy5iICsgZGVsdGEpKTtcbiAgICBpZiAobmV4dCAhPT0gdGhpcy5iKSB7XG4gICAgICB0aGlzLmIgPSBuZXh0O1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljayh0aGlzLmIpO1xuICAgICAgdGhpcy51cGRhdGVCZWFjb25Qb3NpdGlvbnNBbmRBbGlnbm1lbnQoKTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWRqdXN0UmlzZShkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53YXZlQ2xlYXJUaW1lciA+IDApIHJldHVybjtcbiAgICBjb25zdCBuZXh0ID0gTWF0aC5tYXgoLTgsIE1hdGgubWluKDgsIHRoaXMucmlzZSArIGRlbHRhKSk7XG4gICAgaWYgKG5leHQgIT09IHRoaXMucmlzZSkge1xuICAgICAgdGhpcy5yaXNlID0gbmV4dDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2sodGhpcy5yaXNlKTtcbiAgICAgIHRoaXMudXBkYXRlQmVhY29uUG9zaXRpb25zQW5kQWxpZ25tZW50KCk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkanVzdFJ1bihkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53YXZlQ2xlYXJUaW1lciA+IDApIHJldHVybjtcbiAgICBjb25zdCBuZXh0ID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oOCwgdGhpcy5ydW4gKyBkZWx0YSkpO1xuICAgIGlmIChuZXh0ICE9PSB0aGlzLnJ1bikge1xuICAgICAgdGhpcy5ydW4gPSBuZXh0O1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljayh0aGlzLnJ1bik7XG4gICAgICB0aGlzLnVwZGF0ZUJlYWNvblBvc2l0aW9uc0FuZEFsaWdubWVudCgpO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmbGlwU2xvcGVTaWduKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMud2F2ZUNsZWFyVGltZXIgPiAwKSByZXR1cm47XG4gICAgaWYgKHRoaXMucmlzZSA9PT0gMCkgcmV0dXJuO1xuICAgIHRoaXMucmlzZSA9IC10aGlzLnJpc2U7XG4gICAgdGhpcy5hdWRpby5wbGF5VGljayh0aGlzLnJpc2UpO1xuICAgIHRoaXMudXBkYXRlQmVhY29uUG9zaXRpb25zQW5kQWxpZ25tZW50KCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNldFplcm9TbG9wZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLndhdmVDbGVhclRpbWVyID4gMCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnJpc2UgPT09IDAgJiYgdGhpcy5ydW4gPT09IDEpIHJldHVybjtcbiAgICB0aGlzLnJpc2UgPSAwO1xuICAgIHRoaXMucnVuID0gMTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKDApO1xuICAgIHRoaXMudXBkYXRlQmVhY29uUG9zaXRpb25zQW5kQWxpZ25tZW50KCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIG9uRXF1YXRpb25JbnB1dENoYW5nZSgpOiB2b2lkIHtcbiAgICBjb25zdCByYXcgPSB0aGlzLmVxSW5wdXRFbC52YWx1ZTtcbiAgICBpZiAoIXJhdy50cmltKCkpIHtcbiAgICAgIHRoaXMuZXFQYXJzZU1zZ0VsLnRleHRDb250ZW50ID0gJ1JlYWQgdHdvIHJlbGF5IG5vZGVzIGFuZCB0eXBlIHkgPSBteCArIGIuJztcbiAgICAgIHRoaXMuZXFQYXJzZU1zZ0VsLmNsYXNzTmFtZSA9ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHBhcnNlZCA9IHBhcnNlRXF1YXRpb24ocmF3KTtcbiAgICBpZiAoIXBhcnNlZC52YWxpZCkge1xuICAgICAgdGhpcy5lcVBhcnNlTXNnRWwudGV4dENvbnRlbnQgPSBwYXJzZWQuZXJyb3IgfHwgJ0ludmFsaWQgZXF1YXRpb24nO1xuICAgICAgdGhpcy5lcVBhcnNlTXNnRWwuY2xhc3NOYW1lID0gJ2Vycm9yJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJpc2UgPSBwYXJzZWQucmlzZTtcbiAgICB0aGlzLnJ1biA9IHBhcnNlZC5ydW47XG4gICAgdGhpcy5iID0gcGFyc2VkLmI7XG4gICAgdGhpcy5lcVBhcnNlTXNnRWwudGV4dENvbnRlbnQgPSBgQmVhbSB0dW5lZCB0byAke2Zvcm1hdEVxdWF0aW9uKHRoaXMucmlzZSwgdGhpcy5ydW4sIHRoaXMuYil9YDtcbiAgICB0aGlzLmVxUGFyc2VNc2dFbC5jbGFzc05hbWUgPSAnb2snO1xuICAgIHRoaXMuYXVkaW8ucGxheVRpY2sodGhpcy5iKTtcbiAgICB0aGlzLnVwZGF0ZUJlYWNvblBvc2l0aW9uc0FuZEFsaWdubWVudCgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBvbktleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHRhcmdldCA9IGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCBpc1R5cGluZyA9IHRhcmdldCAmJiAodGFyZ2V0LnRhZ05hbWUgPT09ICdJTlBVVCcgfHwgdGFyZ2V0LnRhZ05hbWUgPT09ICdURVhUQVJFQScpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChpc1R5cGluZykge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmVxSW5wdXRFbC5ibHVyKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgc3dpdGNoIChlLmtleSkge1xuICAgICAgY2FzZSAnQXJyb3dVcCc6XG4gICAgICBjYXNlICd3JzpcbiAgICAgIGNhc2UgJ1cnOlxuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWRqdXN0QigxKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdBcnJvd0Rvd24nOlxuICAgICAgY2FzZSAncyc6XG4gICAgICBjYXNlICdTJzpcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkanVzdEIoLTEpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ0Fycm93UmlnaHQnOlxuICAgICAgY2FzZSAnZCc6XG4gICAgICBjYXNlICdEJzpcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkanVzdFJpc2UoMSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnQXJyb3dMZWZ0JzpcbiAgICAgIGNhc2UgJ2EnOlxuICAgICAgY2FzZSAnQSc6XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hZGp1c3RSaXNlKC0xKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICddJzpcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkanVzdFJ1bigxKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdbJzpcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkanVzdFJ1bigtMSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnICc6XG4gICAgICBjYXNlICdFbnRlcic6XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5maXJlTGFzZXIoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdUYWInOlxuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0TW9kZSh0aGlzLm1vZGUgPT09ICdkaWFsJyA/ICdlcXVhdGlvbicgOiAnZGlhbCcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ20nOlxuICAgICAgY2FzZSAnTSc6XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBvbkNhbnZhc1BvaW50ZXJEb3duID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMud2F2ZUNsZWFyVGltZXIgPiAwKSByZXR1cm47XG5cbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3Qgc3ggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3Qgc3kgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcblxuICAgIC8vIENoZWNrIGVtaXR0ZXIgaGl0IChnZW5lcm91cyAzNnB4IHRvdWNoIHJhZGl1cylcbiAgICBjb25zdCBlbWl0dGVyUG9zID0gdGhpcy5yZW5kZXJlci5ncmlkVG9TY3JlZW4oMCwgdGhpcy5iKTtcbiAgICBpZiAoTWF0aC5oeXBvdChzeCAtIGVtaXR0ZXJQb3MueCwgc3kgLSBlbWl0dGVyUG9zLnkpIDw9IDM2KSB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdFbWl0dGVyID0gdHJ1ZTtcbiAgICAgIHRoaXMuYWN0aXZlUG9pbnRlcklkID0gZS5wb2ludGVySWQ7XG4gICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgc2xvcGUgaGFuZGxlIGhpdCBpbiBkaWFsIG1vZGVcbiAgICBpZiAodGhpcy5tb2RlID09PSAnZGlhbCcpIHtcbiAgICAgIGNvbnN0IHNoID0gdGhpcy5yZW5kZXJlci5nZXRTbG9wZUhhbmRsZUdyaWRQb3MoeyByaXNlOiB0aGlzLnJpc2UsIHJ1bjogdGhpcy5ydW4sIGI6IHRoaXMuYiB9KTtcbiAgICAgIGlmIChzaCkge1xuICAgICAgICBjb25zdCBzaFBvcyA9IHRoaXMucmVuZGVyZXIuZ3JpZFRvU2NyZWVuKHNoLmd4LCBzaC5neSk7XG4gICAgICAgIGlmIChNYXRoLmh5cG90KHN4IC0gc2hQb3MueCwgc3kgLSBzaFBvcy55KSA8PSAzMCkge1xuICAgICAgICAgIHRoaXMuaXNEcmFnZ2luZ1Nsb3BlID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IGUucG9pbnRlcklkO1xuICAgICAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbHNvIGFsbG93IHRhcHBpbmcgYW55d2hlcmUgYWxvbmcgdGhlIHktYXhpcyByYWlsIHRvIHNuYXAgYiBpbW1lZGlhdGVseVxuICAgIGNvbnN0IHsgZ3gsIGd5IH0gPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvR3JpZChzeCwgc3kpO1xuICAgIGlmIChNYXRoLmFicyhneCkgPD0gMC42NSAmJiBneSA+PSBHUklEX01JTiAtIDAuNSAmJiBneSA8PSBHUklEX01BWCArIDAuNSkge1xuICAgICAgY29uc3Qgc25hcHBlZEIgPSBNYXRoLm1heChHUklEX01JTiwgTWF0aC5taW4oR1JJRF9NQVgsIE1hdGgucm91bmQoZ3kpKSk7XG4gICAgICBpZiAoc25hcHBlZEIgIT09IHRoaXMuYikge1xuICAgICAgICB0aGlzLmIgPSBzbmFwcGVkQjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VGljayh0aGlzLmIpO1xuICAgICAgICB0aGlzLnVwZGF0ZUJlYWNvblBvc2l0aW9uc0FuZEFsaWdubWVudCgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0VtaXR0ZXIgPSB0cnVlO1xuICAgICAgdGhpcy5hY3RpdmVQb2ludGVySWQgPSBlLnBvaW50ZXJJZDtcbiAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBvbkNhbnZhc1BvaW50ZXJNb3ZlID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBzeCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBzeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuXG4gICAgaWYgKHRoaXMuaXNEcmFnZ2luZ0VtaXR0ZXIgJiYgZS5wb2ludGVySWQgPT09IHRoaXMuYWN0aXZlUG9pbnRlcklkKSB7XG4gICAgICBjb25zdCB7IGd5IH0gPSB0aGlzLnJlbmRlcmVyLnNjcmVlblRvR3JpZChzeCwgc3kpO1xuICAgICAgY29uc3Qgc25hcHBlZEIgPSBNYXRoLm1heChHUklEX01JTiwgTWF0aC5taW4oR1JJRF9NQVgsIE1hdGgucm91bmQoZ3kpKSk7XG4gICAgICBpZiAoc25hcHBlZEIgIT09IHRoaXMuYikge1xuICAgICAgICB0aGlzLmIgPSBzbmFwcGVkQjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VGljayh0aGlzLmIpO1xuICAgICAgICB0aGlzLnVwZGF0ZUJlYWNvblBvc2l0aW9uc0FuZEFsaWdubWVudCgpO1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5pc0RyYWdnaW5nU2xvcGUgJiYgZS5wb2ludGVySWQgPT09IHRoaXMuYWN0aXZlUG9pbnRlcklkKSB7XG4gICAgICBjb25zdCB7IGd4LCBneSB9ID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub0dyaWQoc3gsIHN5KTtcbiAgICAgIGNvbnN0IHNuYXBwZWRYID0gTWF0aC5tYXgoR1JJRF9NSU4sIE1hdGgubWluKEdSSURfTUFYLCBNYXRoLnJvdW5kKGd4KSkpO1xuICAgICAgY29uc3Qgc25hcHBlZFkgPSBNYXRoLm1heChHUklEX01JTiwgTWF0aC5taW4oR1JJRF9NQVgsIE1hdGgucm91bmQoZ3kpKSk7XG4gICAgICBpZiAoc25hcHBlZFggIT09IDApIHtcbiAgICAgICAgY29uc3QgcmF3UmlzZSA9IHNuYXBwZWRZIC0gdGhpcy5iO1xuICAgICAgICBjb25zdCByYXdSdW4gPSBzbmFwcGVkWDtcbiAgICAgICAgY29uc3QgcmVkID0gcmVkdWNlRnJhY3Rpb24ocmF3UmlzZSwgcmF3UnVuKTtcbiAgICAgICAgaWYgKE1hdGguYWJzKHJlZC5yaXNlKSA8PSA4ICYmIHJlZC5ydW4gPj0gMSAmJiByZWQucnVuIDw9IDgpIHtcbiAgICAgICAgICBpZiAocmVkLnJpc2UgIT09IHRoaXMucmlzZSB8fCByZWQucnVuICE9PSB0aGlzLnJ1bikge1xuICAgICAgICAgICAgdGhpcy5yaXNlID0gcmVkLnJpc2U7XG4gICAgICAgICAgICB0aGlzLnJ1biA9IHJlZC5ydW47XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKHRoaXMucmlzZSk7XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZUJlYWNvblBvc2l0aW9uc0FuZEFsaWdubWVudCgpO1xuICAgICAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSG92ZXIgYWZmb3JkYW5jZSBvbiBkZXNrdG9wXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IGVtaXR0ZXJQb3MgPSB0aGlzLnJlbmRlcmVyLmdyaWRUb1NjcmVlbigwLCB0aGlzLmIpO1xuICAgICAgdGhpcy5ob3ZlckVtaXR0ZXIgPSBNYXRoLmh5cG90KHN4IC0gZW1pdHRlclBvcy54LCBzeSAtIGVtaXR0ZXJQb3MueSkgPD0gMzA7XG4gICAgICBjb25zdCBzaCA9IHRoaXMucmVuZGVyZXIuZ2V0U2xvcGVIYW5kbGVHcmlkUG9zKHsgcmlzZTogdGhpcy5yaXNlLCBydW46IHRoaXMucnVuLCBiOiB0aGlzLmIgfSk7XG4gICAgICBpZiAoc2ggJiYgdGhpcy5tb2RlID09PSAnZGlhbCcpIHtcbiAgICAgICAgY29uc3Qgc2hQb3MgPSB0aGlzLnJlbmRlcmVyLmdyaWRUb1NjcmVlbihzaC5neCwgc2guZ3kpO1xuICAgICAgICB0aGlzLmhvdmVyU2xvcGUgPSBNYXRoLmh5cG90KHN4IC0gc2hQb3MueCwgc3kgLSBzaFBvcy55KSA8PSAyNDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaG92ZXJTbG9wZSA9IGZhbHNlO1xuICAgICAgfVxuICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gdGhpcy5ob3ZlckVtaXR0ZXIgfHwgdGhpcy5ob3ZlclNsb3BlID8gJ2dyYWInIDogJ2RlZmF1bHQnO1xuICAgIH1cbiAgfTtcblxuICBwcml2YXRlIG9uQ2FudmFzUG9pbnRlclVwID0gKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmIChlLnBvaW50ZXJJZCA9PT0gdGhpcy5hY3RpdmVQb2ludGVySWQpIHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0VtaXR0ZXIgPSBmYWxzZTtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1Nsb3BlID0gZmFsc2U7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IG51bGw7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgdXBkYXRlQmVhY29uUG9zaXRpb25zQW5kQWxpZ25tZW50KCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYmMgb2YgdGhpcy5iZWFjb25zKSB7XG4gICAgICBpZiAoYmMuZHJpZnQgJiYgIWJjLmxvY2tlZCkge1xuICAgICAgICBjb25zdCBvc2MgPSBNYXRoLnNpbih0aGlzLnRpbWUgKiBiYy5kcmlmdC5zcGVlZCArIGJjLmRyaWZ0LnBoYXNlKTtcbiAgICAgICAgYmMueCA9IGJjLmFuY2hvclggKyBiYy5kcmlmdC5keCAqIG9zYztcbiAgICAgICAgYmMueSA9IGJjLmFuY2hvclkgKyBiYy5kcmlmdC5keSAqIG9zYztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJjLnggPSBiYy5hbmNob3JYO1xuICAgICAgICBiYy55ID0gYmMuYW5jaG9yWTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgZGlzdCA9IHBvaW50TGluZURpc3RhbmNlKGJjLngsIGJjLnksIHRoaXMucmlzZSwgdGhpcy5ydW4sIHRoaXMuYik7XG4gICAgICBiYy5hbGlnbmVkID0gZGlzdCA8PSBBTElHTl9UT0xFUkFOQ0U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlQWxpZ25tZW50UHJveGltaXR5KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuYmVhY29ucy5sZW5ndGggPT09IDApIHJldHVybiAwO1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgZm9yIChjb25zdCBiYyBvZiB0aGlzLmJlYWNvbnMpIHtcbiAgICAgIGNvbnN0IGRpc3QgPSBwb2ludExpbmVEaXN0YW5jZShiYy54LCBiYy55LCB0aGlzLnJpc2UsIHRoaXMucnVuLCB0aGlzLmIpO1xuICAgICAgY29uc3Qgc2NvcmUgPSBNYXRoLm1heCgwLCAxIC0gZGlzdCAvIDIuNSk7XG4gICAgICB0b3RhbCArPSBzY29yZTtcbiAgICB9XG4gICAgcmV0dXJuIHRvdGFsIC8gdGhpcy5iZWFjb25zLmxlbmd0aDtcbiAgfVxuXG4gIHByaXZhdGUgZmlyZUxhc2VyKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMud2F2ZUNsZWFyVGltZXIgPiAwKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLnVwZGF0ZUJlYWNvblBvc2l0aW9uc0FuZEFsaWdubWVudCgpO1xuICAgIGNvbnN0IGFsbEFsaWduZWQgPSB0aGlzLmJlYWNvbnMuZXZlcnkoKGJjKSA9PiBiYy5hbGlnbmVkKTtcblxuICAgIGlmIChhbGxBbGlnbmVkKSB7XG4gICAgICAvLyBISVQhIExvY2sgYWxsIGJlYWNvbnNcbiAgICAgIHRoaXMuZmlyZUZsYXNoID0gMS4wO1xuICAgICAgdGhpcy5zaGFrZVRpbWUgPSAwLjE0O1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuXG4gICAgICBjb25zdCBiYXNlUHRzID0gMTUwICsgdGhpcy53YXZlTnVtYmVyICogMjU7XG4gICAgICBjb25zdCBmaXJzdFRyeUJvbnVzID0gdGhpcy53YXZlQXR0ZW1wdHMgPT09IDAgPyA1MCA6IDA7XG4gICAgICBjb25zdCBlcUJvbnVzID0gdGhpcy5tb2RlID09PSAnZXF1YXRpb24nID8gNzUgOiAwO1xuICAgICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbigyNTAsICh0aGlzLnN0cmVhayAtIDEpICogMzApO1xuICAgICAgY29uc3QgZ2FpbmVkID0gYmFzZVB0cyArIGZpcnN0VHJ5Qm9udXMgKyBlcUJvbnVzICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IGdhaW5lZDtcblxuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgICB0aGlzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCB7IGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsIGJlc3RXYXZlOiB0aGlzLndhdmVOdW1iZXIgfSk7XG4gICAgICB9XG5cbiAgICAgIGZvciAoY29uc3QgYmMgb2YgdGhpcy5iZWFjb25zKSB7XG4gICAgICAgIGJjLmxvY2tlZCA9IHRydWU7XG4gICAgICAgIGJjLmxvY2tGbGFzaCA9IDEuMDtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5yZW5kZXJlci5ncmlkVG9TY3JlZW4oYmMueCwgYmMueSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChwb3MueCwgcG9zLnksICcjMDBGRkEzJywgMTgpO1xuICAgICAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7XG4gICAgICAgICAgeDogcG9zLngsXG4gICAgICAgICAgeTogcG9zLnksXG4gICAgICAgICAgcmFkaXVzOiAxMCxcbiAgICAgICAgICBtYXhSYWRpdXM6IDY4LFxuICAgICAgICAgIGxpZmU6IDAuNDUsXG4gICAgICAgICAgbWF4TGlmZTogMC40NSxcbiAgICAgICAgICBjb2xvcjogJyMwMEZGQTMnLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5hdWRpby5wbGF5TGFzZXJMb2NrKHRoaXMuYmVhY29ucy5sZW5ndGgpO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZSgxOCk7XG5cbiAgICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ2xvY2tlZCc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBSRUxBWSBDSEFJTiBMT0NLRUQhICske2dhaW5lZH0gUFRTICgke2Zvcm1hdEVxdWF0aW9uKHRoaXMucmlzZSwgdGhpcy5ydW4sIHRoaXMuYil9KWA7XG4gICAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSAxLjQ1O1xuICAgICAgdGhpcy53YXZlQ2xlYXJUaW1lciA9IDEuMzU7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNSVNTIVxuICAgICAgdGhpcy53YXZlQXR0ZW1wdHMgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB0aGlzLmZpcmVGbGFzaCA9IC0xLjA7XG4gICAgICB0aGlzLnNoYWtlVGltZSA9IDAuMjg7XG5cbiAgICAgIGNvbnN0IGVtaXR0ZXJQb3MgPSB0aGlzLnJlbmRlcmVyLmdyaWRUb1NjcmVlbigwLCB0aGlzLmIpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KGVtaXR0ZXJQb3MueCwgZW1pdHRlclBvcy55LCAnI0ZGNEQ2QScsIDE0KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUxhc2VyTWlzcygpO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZShbMjUsIDMwLCAyNV0pO1xuXG4gICAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICdtaXNzJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gZGlhZ25vc2VNaXNzKFxuICAgICAgICB0aGlzLnJpc2UsXG4gICAgICAgIHRoaXMucnVuLFxuICAgICAgICB0aGlzLmIsXG4gICAgICAgIHRoaXMuYmVhY29ucyxcbiAgICAgICAgdGhpcy5jdXJyZW50V2F2ZS50YXJnZXRSaXNlLFxuICAgICAgICB0aGlzLmN1cnJlbnRXYXZlLnRhcmdldFJ1bixcbiAgICAgICAgdGhpcy5jdXJyZW50V2F2ZS50YXJnZXRCLFxuICAgICAgKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IDMuMjtcblxuICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgfVxuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8udXBkYXRlQWxpZ25tZW50SHVtKDAsIGZhbHNlKTtcbiAgICB0aGlzLmh1ZFJvb3RFbC5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgdGhpcy5nb1Njb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5nb1dhdmVzRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5tYXgoMCwgdGhpcy53YXZlTnVtYmVyIC0gMSkpO1xuICAgIHRoaXMuZ29CZXN0RWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5iZXN0U2NvcmUpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGVlZCA9IDU1ICsgTWF0aC5yYW5kb20oKSAqIDE0NTtcbiAgICAgIGNvbnN0IGxpZmUgPSAwLjMyICsgTWF0aC5yYW5kb20oKSAqIDAuMzU7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmUsXG4gICAgICAgIG1heExpZmU6IGxpZmUsXG4gICAgICAgIHNpemU6IDEuOCArIE1hdGgucmFuZG9tKCkgKiAyLjQsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGVxU3RyID0gZm9ybWF0RXF1YXRpb24odGhpcy5yaXNlLCB0aGlzLnJ1biwgdGhpcy5iKTtcbiAgICBjb25zdCBhbGxBbGlnbmVkID0gdGhpcy5iZWFjb25zLmxlbmd0aCA+IDAgJiYgdGhpcy5iZWFjb25zLmV2ZXJ5KChiYykgPT4gYmMuYWxpZ25lZCk7XG5cbiAgICB0aGlzLmh1ZFdhdmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLndhdmVOdW1iZXIpO1xuICAgIHRoaXMuaHVkU2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmh1ZFN0cmVha0VsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RyZWFrKTtcblxuICAgIC8vIFNoaWVsZCBjZWxsc1xuICAgIGNvbnN0IGNlbGxzID0gdGhpcy5zaGllbGRzQ29udGFpbmVyRWwuY2hpbGRyZW47XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjZWxscy5sZW5ndGg7IGkrKykge1xuICAgICAgY2VsbHNbaV0uY2xhc3NMaXN0LnRvZ2dsZSgnbG9zdCcsIGkgPj0gdGhpcy5saXZlcyk7XG4gICAgfVxuXG4gICAgLy8gRXF1YXRpb24gcmVhZG91dCAmIGRpYWwgdmFsdWVzXG4gICAgdGhpcy5lcVJlYWRvdXRFbC50ZXh0Q29udGVudCA9IGVxU3RyO1xuICAgIHRoaXMuZXFSZWFkb3V0RWwuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgYWxsQWxpZ25lZCk7XG5cbiAgICB0aGlzLnZhbEJFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmIpO1xuICAgIHRoaXMuYkNvb3JkTGFiZWxFbC50ZXh0Q29udGVudCA9IGAoMCwgJHt0aGlzLmJ9KWA7XG4gICAgdGhpcy52YWxSaXNlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5yaXNlKTtcbiAgICB0aGlzLnZhbFJ1bkVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMucnVuKTtcbiAgICB0aGlzLm1GcmFjTGFiZWxFbC50ZXh0Q29udGVudCA9IGZvcm1hdFNsb3BlKHRoaXMucmlzZSwgdGhpcy5ydW4pO1xuXG4gICAgLy8gU3RhdHVzIGJhZGdlICYgZmlyZSBDVEFcbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID4gMCAmJiB0aGlzLmZlZWRiYWNrS2luZCA9PT0gJ21pc3MnKSB7XG4gICAgICB0aGlzLnN0YXR1c0JhZGdlRWwudGV4dENvbnRlbnQgPSAnTUlTQUxJR05FRCc7XG4gICAgICB0aGlzLnN0YXR1c0JhZGdlRWwuY2xhc3NOYW1lID0gJ3N0YXR1cy1iYWRnZSBtaXNzJztcbiAgICB9IGVsc2UgaWYgKGFsbEFsaWduZWQpIHtcbiAgICAgIHRoaXMuc3RhdHVzQmFkZ2VFbC50ZXh0Q29udGVudCA9ICdTSUdOQUwgTE9DS0VEJztcbiAgICAgIHRoaXMuc3RhdHVzQmFkZ2VFbC5jbGFzc05hbWUgPSAnc3RhdHVzLWJhZGdlIGxvY2tlZCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGFsaWduZWRDb3VudCA9IHRoaXMuYmVhY29ucy5maWx0ZXIoKGJjKSA9PiBiYy5hbGlnbmVkKS5sZW5ndGg7XG4gICAgICB0aGlzLnN0YXR1c0JhZGdlRWwudGV4dENvbnRlbnQgPSBgJHthbGlnbmVkQ291bnR9LyR7dGhpcy5iZWFjb25zLmxlbmd0aH0gTE9DS0VEYDtcbiAgICAgIHRoaXMuc3RhdHVzQmFkZ2VFbC5jbGFzc05hbWUgPSAnc3RhdHVzLWJhZGdlJztcbiAgICB9XG5cbiAgICB0aGlzLmZpcmVCdG4uY2xhc3NMaXN0LnRvZ2dsZSgncmVhZHknLCBhbGxBbGlnbmVkICYmIHRoaXMud2F2ZUNsZWFyVGltZXIgPD0gMCk7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIHRoaXMuZmlyZUJ0bi50ZXh0Q29udGVudCA9IGFsbEFsaWduZWRcbiAgICAgID8gaXNDb2Fyc2VcbiAgICAgICAgPyAnRklSRSBcdTIwMTQgTE9DSyBCRUFNJ1xuICAgICAgICA6ICdGSVJFIExBU0VSIFtTUEFDRV0nXG4gICAgICA6ICdGSVJFIExBU0VSJztcblxuICAgIC8vIFRvcCBoaW50IC8gZmVlZGJhY2sgYmFubmVyXG4gICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA+IDAgJiYgdGhpcy5mZWVkYmFja1RleHQpIHtcbiAgICAgIHRoaXMuaGludEJhbm5lckVsLnRleHRDb250ZW50ID0gdGhpcy5mZWVkYmFja1RleHQ7XG4gICAgICB0aGlzLmhpbnRCYW5uZXJFbC5jbGFzc05hbWUgPSB0aGlzLmZlZWRiYWNrS2luZCA9PT0gJ25ldXRyYWwnID8gJycgOiB0aGlzLmZlZWRiYWNrS2luZDtcbiAgICB9IGVsc2UgaWYgKGFsbEFsaWduZWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5oaW50QmFubmVyRWwudGV4dENvbnRlbnQgPSAnQWxsIHJlbGF5IGJlYWNvbnMgYWxpZ25lZCBcdTIwMTQgcHJlc3MgRklSRSB0byBsb2NrIHRoZSBjaGFpbiEnO1xuICAgICAgdGhpcy5oaW50QmFubmVyRWwuY2xhc3NOYW1lID0gJ2xvY2tlZCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaGludEJhbm5lckVsLnRleHRDb250ZW50ID0gYFdhdmUgJHt0aGlzLndhdmVOdW1iZXJ9OiAke3RoaXMuY3VycmVudFdhdmUuaGludH1gO1xuICAgICAgdGhpcy5oaW50QmFubmVyRWwuY2xhc3NOYW1lID0gJyc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gR2VudGxlIGlkbGUgYW5pbWF0aW9uIG9uIHRpdGxlIHNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5iID0gTWF0aC5yb3VuZChNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjcpICogMik7XG4gICAgICB0aGlzLnJpc2UgPSAxO1xuICAgICAgdGhpcy5ydW4gPSAyO1xuICAgICAgdGhpcy51cGRhdGVCZWFjb25Qb3NpdGlvbnNBbmRBbGlnbm1lbnQoKTtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlQWxpZ25tZW50SHVtKDAsIGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy51cGRhdGVCZWFjb25Qb3NpdGlvbnNBbmRBbGlnbm1lbnQoKTtcblxuICAgICAgLy8gVXBkYXRlIHJlc29uYW50IGFsaWdubWVudCBodW1cbiAgICAgIGNvbnN0IHByb3ggPSB0aGlzLmNvbXB1dGVBbGlnbm1lbnRQcm94aW1pdHkoKTtcbiAgICAgIHRoaXMuYXVkaW8udXBkYXRlQWxpZ25tZW50SHVtKHByb3gsIHRoaXMud2F2ZUNsZWFyVGltZXIgPD0gMCk7XG5cbiAgICAgIC8vIFdhdmUgY2xlYXIgY291bnRkb3duIC0+IGFkdmFuY2Ugd2F2ZVxuICAgICAgaWYgKHRoaXMud2F2ZUNsZWFyVGltZXIgPiAwKSB7XG4gICAgICAgIHRoaXMud2F2ZUNsZWFyVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgICBpZiAodGhpcy53YXZlQ2xlYXJUaW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5sb2FkV2F2ZSh0aGlzLndhdmVOdW1iZXIgKyAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID4gMCkge1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICcnO1xuICAgICAgICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ25ldXRyYWwnO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuYmVhY29ucy5zb21lKChiYykgPT4gQm9vbGVhbihiYy5kcmlmdCkpKSB7XG4gICAgICAgIC8vIEtlZXAgSFVEIGxvY2sgYmFkZ2UgbGl2ZSB3aGlsZSBiZWFjb25zIGRyaWZ0XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERlY2F5IFZGWFxuICAgIGlmICh0aGlzLmZpcmVGbGFzaCA+IDApIHtcbiAgICAgIHRoaXMuZmlyZUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5maXJlRmxhc2ggLSBjbGFtcGVkRHQgKiAyLjIpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5maXJlRmxhc2ggPCAwKSB7XG4gICAgICB0aGlzLmZpcmVGbGFzaCA9IE1hdGgubWluKDAsIHRoaXMuZmlyZUZsYXNoICsgY2xhbXBlZER0ICogMi40KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaGFrZVRpbWUgPiAwKSB7XG4gICAgICB0aGlzLnNoYWtlVGltZSA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lIC0gY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAueCArPSBwLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBwLmxpZmUgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2t3YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3cgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzdy5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChzdy5saWZlIDw9IDApIHRoaXMuc2hvY2t3YXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhbGxBbGlnbmVkID0gdGhpcy5iZWFjb25zLmxlbmd0aCA+IDAgJiYgdGhpcy5iZWFjb25zLmV2ZXJ5KChiYykgPT4gYmMuYWxpZ25lZCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgYjogdGhpcy5iLFxuICAgICAgcmlzZTogdGhpcy5yaXNlLFxuICAgICAgcnVuOiB0aGlzLnJ1bixcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIGJlYWNvbnM6IHRoaXMuYmVhY29ucyxcbiAgICAgIHNob3dDb29yZHM6IHRoaXMuY3VycmVudFdhdmUuc2hvd0Nvb3JkcyxcbiAgICAgIGlzRHJhZ2dpbmdFbWl0dGVyOiB0aGlzLmlzRHJhZ2dpbmdFbWl0dGVyLFxuICAgICAgaXNEcmFnZ2luZ1Nsb3BlOiB0aGlzLmlzRHJhZ2dpbmdTbG9wZSxcbiAgICAgIGhvdmVyRW1pdHRlcjogdGhpcy5ob3ZlckVtaXR0ZXIsXG4gICAgICBob3ZlclNsb3BlOiB0aGlzLmhvdmVyU2xvcGUsXG4gICAgICBmaXJlRmxhc2g6IHRoaXMuZmlyZUZsYXNoLFxuICAgICAgc2hha2VUaW1lOiB0aGlzLnNoYWtlVGltZSxcbiAgICAgIGFsbEFsaWduZWQsXG4gICAgICBwYXJ0aWNsZXM6IHRoaXMucGFydGljbGVzLFxuICAgICAgc2hvY2t3YXZlczogdGhpcy5zaG9ja3dhdmVzLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRpbWVzdGFtcDogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSAodGltZXN0YW1wIC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDA7XG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gdGltZXN0YW1wO1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBhbGlnbmVkQ291bnQgPSB0aGlzLmJlYWNvbnMuZmlsdGVyKChiYykgPT4gYmMuYWxpZ25lZCkubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICB3YXZlOiB0aGlzLndhdmVOdW1iZXIsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGI6IHRoaXMuYixcbiAgICAgICAgcmlzZTogdGhpcy5yaXNlLFxuICAgICAgICBydW46IHRoaXMucnVuLFxuICAgICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICAgIGFsaWduZWRDb3VudCxcbiAgICAgICAgdG90YWxCZWFjb25zOiB0aGlzLmJlYWNvbnMubGVuZ3RoLFxuICAgICAgICBhbGxBbGlnbmVkOiB0aGlzLmJlYWNvbnMubGVuZ3RoID4gMCAmJiBhbGlnbmVkQ291bnQgPT09IHRoaXMuYmVhY29ucy5sZW5ndGgsXG4gICAgICAgIGVxdWF0aW9uOiBmb3JtYXRFcXVhdGlvbih0aGlzLnJpc2UsIHRoaXMucnVuLCB0aGlzLmIpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzZWxmLmxhc3RUaW1lc3RhbXAgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzZXRCZWFtKHJpc2U6IG51bWJlciwgcnVuOiBudW1iZXIsIGI6IG51bWJlcikge1xuICAgICAgICBjb25zdCByZWQgPSByZWR1Y2VGcmFjdGlvbihyaXNlLCBydW4pO1xuICAgICAgICBzZWxmLnJpc2UgPSByZWQucmlzZTtcbiAgICAgICAgc2VsZi5ydW4gPSByZWQucnVuO1xuICAgICAgICBzZWxmLmIgPSBNYXRoLm1heChHUklEX01JTiwgTWF0aC5taW4oR1JJRF9NQVgsIE1hdGgucm91bmQoYikpKTtcbiAgICAgICAgc2VsZi51cGRhdGVCZWFjb25Qb3NpdGlvbnNBbmRBbGlnbm1lbnQoKTtcbiAgICAgICAgc2VsZi5zeW5jSHVkKCk7XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICBmaXJlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5maXJlTGFzZXIoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgbmV3IE9yYml0YWxMYXNlckdhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1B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
