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

  // src/audio/synthAudio.ts
  var TelegraphAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    lastDialTickTime = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "decimal_signal_decoder_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async init() {
      if (this.bgmLoaded) return;
      this.bgmLoaded = true;
      await this.manager.load({
        bgm: "assets/audio/station_bgm.mp3"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.init().then(() => {
          this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 900 });
        });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    getCtxAndOut() {
      if (this.manager.isMuted()) return null;
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out || ctx.state !== "running") return null;
      return { ctx, out };
    }
    /** Mechanical relay click + short telegraph carrier pip on STEP. */
    playStepClick(digit) {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.025), ctx.sampleRate);
      const data = clickBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 4e-3));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = clickBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1850;
      filter.Q.value = 2.2;
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.45, now);
      clickGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.024);
      noise.connect(filter).connect(clickGain).connect(out);
      noise.start(now);
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + digit * 34, now + 5e-3);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(1e-3, now);
      oscGain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      oscGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.095);
      osc.connect(oscGain).connect(out);
      osc.start(now + 5e-3);
      osc.stop(now + 0.1);
    }
    /** Dramatic needle-jump metallic ping when a remainder repeats and closes a cycle! */
    playNeedleJump() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(980, now);
      osc1.frequency.exponentialRampToValueAtTime(640, now + 0.22);
      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(1470, now);
      osc2.frequency.exponentialRampToValueAtTime(960, now + 0.18);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.34);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.35);
      osc2.stop(now + 0.35);
    }
    /** Clean harmonic chime when remainder hits 0 (clean termination). */
    playTerminateChime() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const freqs = [587.33, 880];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1e-3, now + i * 0.07);
        gain.gain.linearRampToValueAtTime(0.2, now + i * 0.07 + 0.01);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + i * 0.07 + 0.28);
        osc.connect(gain).connect(out);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.3);
      });
    }
    /** Tactile brass detent snap when selecting vinculum digits. */
    playBarSnap() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.055);
    }
    /** Static burst + scrambled radio warble on wrong vinculum or wrong tag. */
    playStaticScramble() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.38);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin(i / len * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.linearRampToValueAtTime(650, now + 0.38);
      bp.Q.value = 1.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.36, now);
      nGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.38);
      noise.connect(bp).connect(nGain).connect(out);
      noise.start(now);
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.3);
      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(0.14, now);
      oGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.32);
      osc.connect(oGain).connect(out);
      osc.start(now);
      osc.stop(now + 0.34);
    }
    /** Vacuum-tube static overload alarm. */
    playOverloadAlarm() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.16;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(440, t);
        osc.frequency.linearRampToValueAtTime(310, t + 0.12);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
        osc.connect(gain).connect(out);
        osc.start(t);
        osc.stop(t + 0.15);
      }
    }
    /** Rotary dial detent tick during frequency retuning. */
    playDialTick(proximity01) {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      if (now - this.lastDialTickTime < 0.045) return;
      this.lastDialTickTime = now;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320 + proximity01 * 560, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.045);
    }
    /** Crisp vintage brass desk bell + rapid ticker-tape mechanical punch! */
    playTickerPunch() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const partials = [
        { freq: 1318.5, amp: 0.24, decay: 0.72 },
        { freq: 2637, amp: 0.12, decay: 0.48 },
        { freq: 3951, amp: 0.06, decay: 0.3 }
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(1e-3, now);
        g.gain.linearRampToValueAtTime(p.amp, now + 4e-3);
        g.gain.exponentialRampToValueAtTime(1e-3, now + p.decay);
        osc.connect(g).connect(out);
        osc.start(now);
        osc.stop(now + p.decay + 0.02);
      }
      for (let i = 0; i < 3; i++) {
        const t = now + 0.08 + i * 0.065;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.028), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < d.length; j++) {
          d[j] = (Math.random() * 2 - 1) * Math.exp(-j / (ctx.sampleRate * 6e-3));
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1100 + i * 180;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.028);
        src.connect(bp).connect(g).connect(out);
        src.start(t);
      }
    }
    /** Shift complete fanfare. */
    playShiftComplete() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.1;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(1e-3, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.01);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/math/longDivision.ts
  function analyzeFraction(numerator, denominator) {
    const integerPart = Math.floor(numerator / denominator);
    const initialRemainder = numerator % denominator;
    if (initialRemainder === 0) {
      return {
        numerator,
        denominator,
        integerPart,
        initialRemainder: 0,
        isTerminating: true,
        nonRepeating: "",
        repeating: "",
        cycleStartDigitIndex: -1,
        cycleEndDigitIndex: -1,
        minStepsToResolve: 0
      };
    }
    const seenRemainderAtDigit = /* @__PURE__ */ new Map();
    const digits = [];
    let rem = initialRemainder;
    while (rem !== 0 && !seenRemainderAtDigit.has(rem)) {
      seenRemainderAtDigit.set(rem, digits.length);
      const dividend = rem * 10;
      const digit = Math.floor(dividend / denominator);
      digits.push(String(digit));
      rem = dividend % denominator;
    }
    if (rem === 0) {
      return {
        numerator,
        denominator,
        integerPart,
        initialRemainder,
        isTerminating: true,
        nonRepeating: digits.join(""),
        repeating: "",
        cycleStartDigitIndex: -1,
        cycleEndDigitIndex: -1,
        minStepsToResolve: digits.length
      };
    }
    const cycleStart = seenRemainderAtDigit.get(rem);
    const nonRepeating = digits.slice(0, cycleStart).join("");
    const repeating = digits.slice(cycleStart).join("");
    const cycleEnd = digits.length - 1;
    return {
      numerator,
      denominator,
      integerPart,
      initialRemainder,
      isTerminating: false,
      nonRepeating,
      repeating,
      cycleStartDigitIndex: cycleStart,
      cycleEndDigitIndex: cycleEnd,
      minStepsToResolve: digits.length
    };
  }
  function computeNextDivisionStep(numerator, denominator, priorSteps) {
    const index = priorSteps.length;
    const incomingRemainder = index === 0 ? numerator % denominator : priorSteps[index - 1].remainder;
    if (incomingRemainder === 0) {
      return null;
    }
    const dividend = incomingRemainder * 10;
    const digit = Math.floor(dividend / denominator);
    const product = digit * denominator;
    const remainder = dividend - product;
    let matchedStartIndex = -1;
    if (remainder !== 0) {
      if (remainder === incomingRemainder) {
        matchedStartIndex = index;
      } else {
        for (let i = 0; i < priorSteps.length; i++) {
          if (priorSteps[i].incomingRemainder === remainder) {
            matchedStartIndex = i;
            break;
          }
        }
      }
    }
    return {
      index,
      incomingRemainder,
      dividend,
      digit,
      product,
      remainder,
      isZero: remainder === 0,
      matchedStartIndex
    };
  }
  function validateVinculumSelection(analysis, steps, selStart, selEnd) {
    if (analysis.isTerminating) {
      return {
        valid: false,
        reason: "SIGNAL TERMINATES CLEANLY \u2014 NO REPEAT BAR NEEDED"
      };
    }
    if (steps.length < analysis.minStepsToResolve) {
      return {
        valid: false,
        reason: "STEP FURTHER UNTIL REMAINDER REPEATS"
      };
    }
    const digits = steps.map((s) => String(s.digit)).join("");
    const a = Math.min(selStart, selEnd);
    const b = Math.max(selStart, selEnd);
    if (a < 0 || b >= digits.length) {
      return {
        valid: false,
        reason: "SELECT THE RECURRING DIGITS ON THE RIBBON"
      };
    }
    if (a === analysis.cycleStartDigitIndex && b === analysis.cycleEndDigitIndex) {
      return {
        valid: true,
        reason: "CYCLE LOCKED \u2014 EXACT VINCULUM MATCH"
      };
    }
    const chosenPrefix = digits.slice(0, a);
    const chosenBlock = digits.slice(a, b + 1);
    const expandedChosen = buildExpandedDigits(chosenPrefix, chosenBlock, 12);
    const expandedTrue = buildExpandedDigits(analysis.nonRepeating, analysis.repeating, 12);
    if (expandedChosen === expandedTrue) {
      if (a > analysis.cycleStartDigitIndex) {
        return {
          valid: false,
          reason: `START BAR EARLIER \u2014 CYCLE BEGINS AT DIGIT ${analysis.cycleStartDigitIndex + 1}`
        };
      }
      return {
        valid: false,
        reason: "REDUCE BAR \u2014 USE SHORTEST REPEATING BLOCK"
      };
    }
    const preview = `${analysis.integerPart}.${chosenPrefix}${chosenBlock}${chosenBlock.slice(0, Math.min(3, chosenBlock.length))}...`;
    return {
      valid: false,
      reason: `SCRAMBLED \u2014 BAR READS ${preview} \u2260 ${analysis.numerator}/${analysis.denominator}`,
      previewDecimal: preview
    };
  }
  function buildExpandedDigits(prefix, block, len) {
    let out = prefix;
    while (out.length < len) {
      out += block;
    }
    return out.slice(0, len);
  }

  // src/math/shifts.ts
  var SHIFT_CONFIGS = [
    {
      shift: 1,
      title: "SHIFT I \u2014 CLEAR BAND",
      subtitle: "Terminating & 1-Digit Repeaters",
      signals: [
        { n: 1, d: 4, mhz: 42.5, callsign: "TX-104" },
        { n: 1, d: 3, mhz: 53.2, callsign: "TX-109" },
        { n: 3, d: 8, mhz: 61.8, callsign: "TX-115" },
        { n: 2, d: 3, mhz: 74, callsign: "TX-122" },
        { n: 3, d: 5, mhz: 88.4, callsign: "TX-128" }
      ]
    },
    {
      shift: 2,
      title: "SHIFT II \u2014 DELAYED HARMONICS",
      subtitle: "Delayed Repeaters vs. Clean Ends",
      signals: [
        { n: 1, d: 6, mhz: 46.1, callsign: "TX-201" },
        { n: 5, d: 8, mhz: 58.6, callsign: "TX-207" },
        { n: 5, d: 6, mhz: 69.3, callsign: "TX-214" },
        { n: 7, d: 20, mhz: 77.9, callsign: "TX-219" },
        { n: 1, d: 12, mhz: 91.2, callsign: "TX-225" }
      ]
    },
    {
      shift: 3,
      title: "SHIFT III \u2014 TWIN-CYCLE BAND",
      subtitle: "2-Digit Loops & Mixed Denominators",
      signals: [
        { n: 2, d: 11, mhz: 44.8, callsign: "TX-302" },
        { n: 5, d: 12, mhz: 55.4, callsign: "TX-308" },
        { n: 9, d: 16, mhz: 66.7, callsign: "TX-316" },
        { n: 4, d: 11, mhz: 79.1, callsign: "TX-321" },
        { n: 7, d: 15, mhz: 93.5, callsign: "TX-329" }
      ]
    },
    {
      shift: 4,
      title: "SHIFT IV \u2014 DEEP SHORTWAVE",
      subtitle: "Long Cycles & Precision Signals",
      signals: [
        { n: 1, d: 7, mhz: 48.3, callsign: "TX-401" },
        { n: 7, d: 12, mhz: 60.2, callsign: "TX-409" },
        { n: 5, d: 11, mhz: 71.6, callsign: "TX-417" },
        { n: 11, d: 16, mhz: 83.4, callsign: "TX-424" },
        { n: 3, d: 7, mhz: 95.8, callsign: "TX-431" }
      ]
    }
  ];
  var EXTRA_POOL = [
    [2, 7],
    [4, 7],
    [5, 7],
    [6, 7],
    [7, 8],
    [1, 9],
    [4, 9],
    [7, 9],
    [3, 11],
    [6, 11],
    [8, 11],
    [11, 12],
    [2, 15],
    [11, 15],
    [5, 16],
    [13, 16],
    [7, 18],
    [11, 20],
    [5, 22],
    [7, 24]
  ];
  function getShiftTitle(shift) {
    const found = SHIFT_CONFIGS.find((c) => c.shift === shift);
    if (found) {
      return { title: found.title, subtitle: found.subtitle };
    }
    return {
      title: `SHIFT ${shift} \u2014 ENDLESS WATCH`,
      subtitle: "High-Priority Encrypted Frequencies"
    };
  }
  function buildShiftSignals(shift) {
    const found = SHIFT_CONFIGS.find((c) => c.shift === shift);
    if (found) {
      return found.signals.map((spec, idx) => ({
        id: `s${shift}-${idx}`,
        numerator: spec.n,
        denominator: spec.d,
        shift,
        bandMhz: spec.mhz,
        callsign: spec.callsign,
        analysis: analyzeFraction(spec.n, spec.d)
      }));
    }
    const out = [];
    const offset = shift * 7 % EXTRA_POOL.length;
    for (let i = 0; i < 5; i++) {
      const [n, d] = EXTRA_POOL[(offset + i * 3) % EXTRA_POOL.length];
      const mhz = Math.round((43 + i * 12.7 + shift % 5 * 1.3) * 10) / 10;
      out.push({
        id: `s${shift}-${i}`,
        numerator: n,
        denominator: d,
        shift,
        bandMhz: mhz,
        callsign: `TX-${shift}0${i + 1}`,
        analysis: analyzeFraction(n, d)
      });
    }
    return out;
  }

  // src/visuals/needleGauge.ts
  var BrassNeedleGauge = class {
    canvas;
    ctx;
    size = 128;
    // Angle in radians: -2.2 (left/CYCLE!) to +0.6 (right/ZERO)
    angle = -0.75;
    velocity = 0;
    targetAngle = -0.75;
    state = "standby";
    time = 0;
    flashTimer = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for brass needle gauge");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = Math.max(88, Math.round(Math.min(rect.width || 124, rect.height || 124)));
      this.size = s;
      if (this.canvas.width !== Math.round(s * dpr) || this.canvas.height !== Math.round(s * dpr)) {
        this.canvas.width = Math.round(s * dpr);
        this.canvas.height = Math.round(s * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setState(next) {
      this.state = next;
      switch (next) {
        case "standby":
          this.targetAngle = -0.78;
          break;
        case "scanning":
          this.targetAngle = -0.78;
          this.velocity += (Math.random() - 0.5) * 3.2;
          break;
        case "cycle_jump":
          this.targetAngle = -2.18;
          this.velocity = -13.5;
          this.flashTimer = 1.4;
          break;
        case "terminated":
          this.targetAngle = 0.58;
          this.velocity = 6;
          this.flashTimer = 1.2;
          break;
        case "overload":
          this.targetAngle = -2.35;
          this.velocity = -16;
          this.flashTimer = 1;
          break;
      }
    }
    nudgeStep() {
      if (this.state === "standby" || this.state === "scanning") {
        this.state = "scanning";
        this.velocity += (Math.random() > 0.5 ? 1 : -1) * 4.5;
      }
    }
    update(dt) {
      this.time += dt;
      if (this.flashTimer > 0) {
        this.flashTimer = Math.max(0, this.flashTimer - dt);
      }
      const stiffness = this.state === "cycle_jump" ? 95 : 58;
      const damping = this.state === "cycle_jump" ? 7.5 : 8.5;
      let dynamicTarget = this.targetAngle;
      if (this.state === "scanning") {
        dynamicTarget += Math.sin(this.time * 5.2) * 0.08;
      } else if (this.state === "overload") {
        dynamicTarget += Math.sin(this.time * 28) * 0.25;
      }
      const force = (dynamicTarget - this.angle) * stiffness;
      this.velocity += (force - this.velocity * damping) * dt;
      this.angle += this.velocity * dt;
      this.angle = Math.max(-2.55, Math.min(0.85, this.angle));
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const s = this.size;
      const cx = s * 0.5;
      const cy = s * 0.54;
      const r = s * 0.44;
      ctx.clearRect(0, 0, s, s);
      const bezel = ctx.createLinearGradient(0, 0, s, s);
      bezel.addColorStop(0, "#d8b06a");
      bezel.addColorStop(0.45, "#8a6530");
      bezel.addColorStop(0.75, "#4b3618");
      bezel.addColorStop(1, "#c89e58");
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = bezel;
      ctx.fill();
      const face = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
      face.addColorStop(0, "#f3e7c8");
      face.addColorStop(0.75, "#d8c394");
      face.addColorStop(1, "#9d8354");
      ctx.beginPath();
      ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
      ctx.fillStyle = face;
      ctx.fill();
      const arcR = r * 0.78;
      ctx.lineWidth = Math.max(4, s * 0.055);
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, -2.38, -1.55);
      ctx.strokeStyle = this.state === "cycle_jump" ? "#d94126" : "rgba(196, 62, 34, 0.78)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, -1.5, -0.05);
      ctx.strokeStyle = "rgba(74, 58, 34, 0.42)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, 0, 0.76);
      ctx.strokeStyle = this.state === "terminated" ? "#1e9e56" : "rgba(30, 140, 78, 0.75)";
      ctx.stroke();
      ctx.strokeStyle = "#2d2214";
      for (let i = 0; i <= 12; i++) {
        const a = -2.38 + i / 12 * (0.76 - -2.38);
        const isMajor = i % 3 === 0;
        const r1 = r * (isMajor ? 0.64 : 0.71);
        const r2 = r * 0.86;
        ctx.lineWidth = isMajor ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.fillStyle = "#2c2011";
      ctx.font = `700 ${Math.max(8, Math.round(s * 0.08))}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CYCLE", cx - r * 0.44, cy + r * 0.24);
      ctx.fillText("ZERO", cx + r * 0.44, cy + r * 0.24);
      const lampY = cy + r * 0.46;
      const lampR = Math.max(4.5, s * 0.05);
      const pulse = 0.75 + Math.sin(this.time * 10) * 0.25;
      let lampColor = "#4c402c";
      let lampGlow = "transparent";
      if (this.state === "cycle_jump") {
        lampColor = "#ff5933";
        lampGlow = `rgba(255, 89, 51, ${0.85 * pulse})`;
      } else if (this.state === "terminated") {
        lampColor = "#46f08c";
        lampGlow = `rgba(70, 240, 140, ${0.85 * pulse})`;
      } else if (this.state === "overload") {
        lampColor = "#ff2a2a";
        lampGlow = `rgba(255, 42, 42, ${0.95 * pulse})`;
      } else if (this.state === "scanning") {
        lampColor = "#f0b84a";
        lampGlow = "rgba(240, 184, 74, 0.45)";
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, lampY, lampR, 0, Math.PI * 2);
      ctx.fillStyle = lampColor;
      ctx.shadowColor = lampGlow;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.strokeStyle = "#3c2a12";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.angle);
      ctx.fillStyle = "rgba(20, 12, 4, 0.28)";
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, 2.5);
      ctx.lineTo(r * 0.76, 1.5);
      ctx.lineTo(-r * 0.16, -0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = this.state === "cycle_jump" ? "#b82514" : "#261a0e";
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, 2.6);
      ctx.lineTo(r * 0.78, 0);
      ctx.lineTo(-r * 0.18, -2.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(5, s * 0.06), 0, Math.PI * 2);
      ctx.fillStyle = "#c89e52";
      ctx.fill();
      ctx.strokeStyle = "#3b2810";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 2, -Math.PI * 0.9, -Math.PI * 0.18);
      ctx.strokeStyle = "rgba(255, 255, 240, 0.22)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/visuals/oscilloscope.ts
  var OscilloscopeRenderer = class {
    canvas;
    ctx;
    width = 600;
    height = 96;
    phase = 0;
    mode = "idle";
    pulseEnergy = 0;
    scrambleTimer = 0;
    tuneClarity = 0;
    // 0 = heavy static, 1 = pure carrier (used in overload)
    harmonicPeriod = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for oscilloscope");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, Math.round(rect.width || 600));
      const h = Math.max(56, Math.round(rect.height || 88));
      this.width = w;
      this.height = h;
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setMode(mode, harmonicPeriod = 1) {
      this.mode = mode;
      this.harmonicPeriod = Math.max(1, harmonicPeriod);
    }
    triggerStepPulse() {
      this.pulseEnergy = 1;
    }
    triggerScramble() {
      this.scrambleTimer = 0.75;
      this.pulseEnergy = 1;
    }
    setTuneClarity(clarity01) {
      this.tuneClarity = Math.max(0, Math.min(1, clarity01));
    }
    update(dt) {
      this.phase += dt * (this.mode === "cycle" ? 4.4 : 2.8);
      if (this.pulseEnergy > 0) {
        this.pulseEnergy = Math.max(0, this.pulseEnergy - dt * 2.6);
      }
      if (this.scrambleTimer > 0) {
        this.scrambleTimer = Math.max(0, this.scrambleTimer - dt);
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const midY = h * 0.5;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#07130d");
      bgGrad.addColorStop(0.5, "#0b1e14");
      bgGrad.addColorStop(1, "#06110b");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = "rgba(78, 224, 138, 0.12)";
      ctx.lineWidth = 1;
      const cols = 12;
      const rows = 4;
      for (let i = 1; i < cols; i++) {
        const x = Math.round(w / cols * i) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const y = Math.round(h / rows * j) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(110, 255, 168, 0.22)";
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();
      ctx.restore();
      const isStatic = this.scrambleTimer > 0 || this.mode === "scrambled";
      const isOverload = this.mode === "overload";
      const noiseFactor = isOverload ? 1 - this.tuneClarity * 0.92 : isStatic ? 0.95 : this.mode === "terminated" ? 0.02 : 0.08;
      const strokeColor = isStatic ? "#ff6b4a" : isOverload ? this.tuneClarity > 0.85 ? "#6bffa8" : "#ffb347" : this.mode === "cycle" ? "#7dffb2" : "#49f28e";
      const glowColor = isStatic ? "rgba(255, 92, 64, 0.7)" : isOverload && this.tuneClarity <= 0.85 ? "rgba(255, 179, 71, 0.65)" : "rgba(73, 242, 142, 0.65)";
      const baseAmp = this.mode === "terminated" ? h * 0.06 : this.mode === "cycle" ? h * 0.3 : h * (0.18 + this.pulseEnergy * 0.16);
      const freq = this.mode === "cycle" ? 0.032 + Math.min(this.harmonicPeriod, 6) * 6e-3 : 0.026;
      const drawTrace = (lineWidth, alpha) => {
        ctx.save();
        ctx.beginPath();
        const stepPx = 3;
        for (let x = 0; x <= w; x += stepPx) {
          const t = x * freq + this.phase;
          let yOffset = Math.sin(t) * baseAmp;
          if (this.mode === "cycle") {
            yOffset += Math.sin(t * 2 + 0.6) * (baseAmp * 0.35);
          } else if (this.mode === "terminated") {
            const decay = Math.exp(-x / (w * 0.45));
            yOffset = Math.sin(t * 1.4) * (h * 0.24 * decay);
          } else if (this.pulseEnergy > 0.05) {
            const envelope = Math.exp(-Math.pow((x - w * 0.5) / (w * 0.22), 2));
            yOffset += Math.sin(t * 3.5) * (h * 0.22 * this.pulseEnergy * envelope);
          }
          if (noiseFactor > 0.05) {
            const jitter = Math.sin(x * 12.9898 + this.phase * 37.3) * Math.cos(x * 4.1414 - this.phase * 19.7);
            yOffset = yOffset * (1 - noiseFactor * 0.6) + jitter * (h * 0.38 * noiseFactor);
          }
          const y = Math.max(5, Math.min(h - 5, midY + yOffset));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = strokeColor;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        if (lineWidth > 2.5) {
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 12;
        }
        ctx.stroke();
        ctx.restore();
      };
      drawTrace(4.5, 0.32);
      drawTrace(2, 0.96);
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.62);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }
  };

  // src/visuals/tuningDial.ts
  var FrequencyTuningDial = class {
    canvas;
    ctx;
    size = 164;
    currentFreq = 50;
    targetFreq = 72;
    minFreq = 40;
    maxFreq = 100;
    lockTolerance = 3.2;
    lockProgress = 0;
    // 0..1
    dragging = false;
    lastPointerX = 0;
    onChange;
    onLocked;
    active = false;
    constructor(canvas, onChange, onLocked) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for tuning dial");
      }
      this.ctx = ctx;
      this.onChange = onChange;
      this.onLocked = onLocked;
      this.bindEvents();
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = Math.max(132, Math.round(Math.min(rect.width || 164, rect.height || 164)));
      this.size = s;
      if (this.canvas.width !== Math.round(s * dpr) || this.canvas.height !== Math.round(s * dpr)) {
        this.canvas.width = Math.round(s * dpr);
        this.canvas.height = Math.round(s * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    activate(targetFreq) {
      this.active = true;
      this.targetFreq = Math.max(this.minFreq + 6, Math.min(this.maxFreq - 6, targetFreq));
      this.currentFreq = this.targetFreq > 70 ? 46 : 92;
      this.lockProgress = 0;
      this.onChange(this.currentFreq, this.getProximity01());
      this.render();
    }
    deactivate() {
      this.active = false;
      this.dragging = false;
      this.lockProgress = 0;
    }
    setFreq(freq) {
      const clamped = Math.max(this.minFreq, Math.min(this.maxFreq, freq));
      if (Math.abs(clamped - this.currentFreq) > 0.01) {
        this.currentFreq = clamped;
        this.onChange(this.currentFreq, this.getProximity01());
      }
    }
    nudge(deltaFreq) {
      if (!this.active) return;
      this.setFreq(this.currentFreq + deltaFreq);
    }
    getProximity01() {
      const dist = Math.abs(this.currentFreq - this.targetFreq);
      return Math.max(0, Math.min(1, 1 - dist / 28));
    }
    isInTargetBand() {
      return Math.abs(this.currentFreq - this.targetFreq) <= this.lockTolerance;
    }
    update(dt) {
      if (!this.active) return;
      if (this.isInTargetBand()) {
        this.lockProgress = Math.min(1, this.lockProgress + dt * 2.1);
        if (this.lockProgress >= 1) {
          this.active = false;
          this.dragging = false;
          this.onLocked();
        }
      } else {
        this.lockProgress = Math.max(0, this.lockProgress - dt * 1.4);
      }
      this.render();
    }
    bindEvents() {
      const updateFromPointer = (clientX, clientY, isStart) => {
        if (!this.active) return;
        const rect = this.canvas.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > rect.width * 0.14) {
          let a = Math.atan2(dy, dx);
          if (a > Math.PI * 0.5) a -= Math.PI * 2;
          const startA = -Math.PI * 1.25;
          const endA = Math.PI * 0.25;
          const t = Math.max(0, Math.min(1, (a - startA) / (endA - startA)));
          this.setFreq(this.minFreq + t * (this.maxFreq - this.minFreq));
        } else if (!isStart) {
          const delta = (clientX - this.lastPointerX) * 0.35;
          this.setFreq(this.currentFreq + delta);
        }
        this.lastPointerX = clientX;
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (!this.active) return;
        this.dragging = true;
        this.canvas.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY, true);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.dragging || !this.active) return;
        updateFromPointer(e.clientX, e.clientY, false);
      });
      const endDrag = () => {
        this.dragging = false;
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    freqToAngle(freq) {
      const t = (freq - this.minFreq) / (this.maxFreq - this.minFreq);
      const startA = -Math.PI * 1.25;
      const endA = Math.PI * 0.25;
      return startA + t * (endA - startA);
    }
    render() {
      const ctx = this.ctx;
      const s = this.size;
      const cx = s * 0.5;
      const cy = s * 0.52;
      const outerR = s * 0.44;
      const knobR = s * 0.27;
      ctx.clearRect(0, 0, s, s);
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, -Math.PI * 1.25, Math.PI * 0.25);
      ctx.strokeStyle = "rgba(20, 16, 12, 0.85)";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.stroke();
      const bandStart = this.freqToAngle(this.targetFreq - this.lockTolerance);
      const bandEnd = this.freqToAngle(this.targetFreq + this.lockTolerance);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, bandStart, bandEnd);
      ctx.strokeStyle = this.isInTargetBand() ? "#6bffa8" : "#32c872";
      ctx.shadowColor = "rgba(73, 242, 142, 0.8)";
      ctx.shadowBlur = this.isInTargetBand() ? 14 : 6;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
      if (this.lockProgress > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, knobR + 7, -Math.PI * 0.5, -Math.PI * 0.5 + this.lockProgress * Math.PI * 2);
        ctx.strokeStyle = "#7dffb2";
        ctx.lineWidth = 4;
        ctx.shadowColor = "rgba(125, 255, 178, 0.8)";
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.restore();
      }
      const knobGrad = ctx.createRadialGradient(cx - knobR * 0.3, cy - knobR * 0.3, 4, cx, cy, knobR);
      knobGrad.addColorStop(0, "#5a4a36");
      knobGrad.addColorStop(0.6, "#261e16");
      knobGrad.addColorStop(1, "#120d09");
      ctx.beginPath();
      ctx.arc(cx, cy, knobR, 0, Math.PI * 2);
      ctx.fillStyle = knobGrad;
      ctx.fill();
      ctx.strokeStyle = "#c89d54";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      const curA = this.freqToAngle(this.currentFreq);
      ctx.save();
      ctx.strokeStyle = this.isInTargetBand() ? "#7dffb2" : "#f2b857";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(curA) * (knobR * 0.35), cy + Math.sin(curA) * (knobR * 0.35));
      ctx.lineTo(cx + Math.cos(curA) * (outerR + 4), cy + Math.sin(curA) * (outerR + 4));
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = this.isInTargetBand() ? "#7dffb2" : "#f2d398";
      ctx.font = `700 ${Math.max(12, Math.round(s * 0.095))}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${this.currentFreq.toFixed(1)} MHz`, cx, cy + outerR * 0.82);
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestShift: 1,
    totalDecoded: 0
  };
  var MAX_STABILITY = 3;
  var MAX_EXTRA_STEPS_AFTER_CYCLE = 3;
  var DecimalSignalDecoderApp = class {
    audio = new TelegraphAudio();
    scope;
    gauge;
    dial;
    // DOM references
    shellEl = document.getElementById("station-shell");
    shiftBadgeEl = document.getElementById("shift-badge");
    stabilityBarsEl = document.getElementById("stability-bars");
    streakEl = document.getElementById("streak-counter");
    scoreEl = document.getElementById("score-counter");
    muteBtn = document.getElementById("mute-btn");
    muteLabelEl = document.getElementById("mute-label");
    callsignEl = document.getElementById("callsign-tag");
    freqEl = document.getElementById("freq-tag");
    fractionEl = document.getElementById("fraction-display");
    statusBannerEl = document.getElementById("status-banner");
    ribbonEl = document.getElementById("decimal-ribbon");
    clearBarBtn = document.getElementById("clear-bar-btn");
    ribbonHintEl = document.getElementById("ribbon-hint");
    initialRemChipEl = document.getElementById("initial-rem-chip");
    initialRemValEl = document.getElementById("initial-rem-val");
    divisionStepsEl = document.getElementById("division-steps");
    stepBtn = document.getElementById("step-btn");
    termBtn = document.getElementById("term-btn");
    lockBtn = document.getElementById("lock-btn");
    gaugeStatusTagEl = document.getElementById("gauge-status-tag");
    ledgerCountEl = document.getElementById("ledger-count");
    ledgerTapeEl = document.getElementById("ledger-tape");
    titleOverlayEl = document.getElementById("title-overlay");
    titleHighscoreEl = document.getElementById("title-highscore");
    startBtn = document.getElementById("start-btn");
    overloadOverlayEl = document.getElementById("overload-overlay");
    dialTargetValEl = document.getElementById("dial-target-val");
    dialLockFillEl = document.getElementById("dial-lock-fill");
    shiftOverlayEl = document.getElementById("shift-overlay");
    shiftCompleteTitleEl = document.getElementById("shift-complete-title");
    shiftCompleteCopyEl = document.getElementById("shift-complete-copy");
    shiftStatScoreEl = document.getElementById("shift-stat-score");
    shiftStatStreakEl = document.getElementById("shift-stat-streak");
    shiftStatBestEl = document.getElementById("shift-stat-best");
    nextShiftBtn = document.getElementById("next-shift-btn");
    // Game state
    screen = "title";
    paused = false;
    score = 0;
    highScore = 0;
    bestShift = 1;
    totalDecoded = 0;
    stability = MAX_STABILITY;
    streak = 0;
    shift = 1;
    signalIndex = 0;
    shiftSignals = [];
    steps = [];
    ledger = [];
    cycleDetected = false;
    cycleMatchSourceIndex = -1;
    // -1 none, 0 = initialRem, or step index whose incomingRemainder matched
    cycleMatchStepIndex = -1;
    terminated = false;
    vinculumStart = null;
    vinculumEnd = null;
    dragAnchorDigit = null;
    isDraggingRibbon = false;
    lastFrameTs = 0;
    rafId = 0;
    keysHeld = /* @__PURE__ */ new Set();
    signalTransitionTimer = 0;
    pendingNextSignal = false;
    constructor() {
      const scopeCanvas = document.getElementById("scope-canvas");
      const gaugeCanvas = document.getElementById("gauge-canvas");
      const dialCanvas = document.getElementById("dial-canvas");
      this.scope = new OscilloscopeRenderer(scopeCanvas);
      this.gauge = new BrassNeedleGauge(gaugeCanvas);
      this.dial = new FrequencyTuningDial(
        dialCanvas,
        (_freq, proximity) => {
          this.scope.setTuneClarity(proximity);
          this.audio.playDialTick(proximity);
        },
        () => this.onOverloadCleared()
      );
      this.shiftSignals = buildShiftSignals(this.shift);
      this.loadCurrentSignal();
      this.bindUI();
      this.updateTouchCopy();
      this.hydrateSave();
      this.registerWindowHandle();
      this.startLoop();
    }
    async hydrateSave() {
      const raw = await loadState("decimal_signal_decoder_save", DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        this.highScore = Number.isFinite(raw.highScore) ? raw.highScore : 0;
        this.bestShift = Number.isFinite(raw.bestShift) ? Math.max(1, raw.bestShift) : 1;
        this.totalDecoded = Number.isFinite(raw.totalDecoded) ? raw.totalDecoded : 0;
      }
      this.refreshTitleHighscore();
      registerAutoSave(
        () => ({
          decimal_signal_decoder_save: {
            schemaVersion: 1,
            highScore: Math.max(this.highScore, this.score),
            bestShift: Math.max(this.bestShift, this.shift),
            totalDecoded: this.totalDecoded
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      this.bestShift = Math.max(this.bestShift, this.shift);
      void saveState("decimal_signal_decoder_save", {
        schemaVersion: 1,
        highScore: this.highScore,
        bestShift: this.bestShift,
        totalDecoded: this.totalDecoded
      });
    }
    refreshTitleHighscore() {
      if (this.highScore > 0) {
        this.titleHighscoreEl.textContent = `BEST SCORE: ${String(this.highScore).padStart(4, "0")} \xB7 SHIFT ${this.bestShift}`;
        this.titleHighscoreEl.classList.remove("hidden");
      }
    }
    updateTouchCopy() {
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
        const dialHint = document.querySelector(".dial-hint");
        if (dialHint && dialHint.dataset.touchCopy) {
          dialHint.textContent = dialHint.dataset.touchCopy;
        }
      }
    }
    bindUI() {
      this.startBtn.addEventListener("click", () => this.beginWatch());
      this.nextShiftBtn.addEventListener("click", () => this.advanceToNextShift());
      this.stepBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.stepDivision();
      });
      this.termBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.submitTerminating();
      });
      this.lockBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.submitRepeating();
      });
      this.clearBarBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.clearVinculum();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteLabelEl.textContent = muted ? "MUTED" : "SFX ON";
      });
      window.addEventListener("pointerup", () => {
        this.isDraggingRibbon = false;
        this.dragAnchorDigit = null;
      });
      this.ribbonEl.addEventListener("pointermove", (e) => {
        if (!this.isDraggingRibbon || this.dragAnchorDigit === null) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const cell = el?.closest(".digit-cell");
        if (cell && cell.dataset.digitIndex !== void 0) {
          const idx = Number(cell.dataset.digitIndex);
          if (Number.isFinite(idx)) {
            this.setVinculumRange(this.dragAnchorDigit, idx, false);
          }
        }
      });
      window.addEventListener("keydown", (e) => {
        this.keysHeld.add(e.code);
        if (this.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.beginWatch();
          }
          return;
        }
        if (this.screen === "shift_complete") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.advanceToNextShift();
          }
          return;
        }
        if (e.code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.muteLabelEl.textContent = muted ? "MUTED" : "SFX ON";
          return;
        }
        if (this.screen === "playing") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.stepDivision();
          } else if (e.code === "KeyT") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.submitTerminating();
          } else if (e.code === "KeyL") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.submitRepeating();
          } else if (e.code === "Escape" || e.code === "Backspace") {
            this.clearVinculum();
          }
        }
      });
      window.addEventListener("keyup", (e) => {
        this.keysHeld.delete(e.code);
      });
      window.addEventListener("resize", () => {
        this.scope.resize();
        this.gauge.resize();
        this.dial.resize();
      });
    }
    getCurrentSignal() {
      return this.shiftSignals[this.signalIndex] ?? this.shiftSignals[0];
    }
    beginWatch() {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.titleOverlayEl.classList.remove("active");
      this.muteLabelEl.textContent = this.audio.isMuted() ? "MUTED" : "SFX ON";
      this.scope.resize();
      this.gauge.resize();
      this.syncHud();
    }
    loadCurrentSignal() {
      const sig = this.getCurrentSignal();
      this.steps = [];
      this.cycleDetected = false;
      this.cycleMatchSourceIndex = -1;
      this.cycleMatchStepIndex = -1;
      this.terminated = false;
      this.vinculumStart = null;
      this.vinculumEnd = null;
      this.pendingNextSignal = false;
      this.signalTransitionTimer = 0;
      this.scope.setMode("idle", 1);
      this.gauge.setState("standby");
      this.callsignEl.textContent = sig.callsign;
      this.freqEl.textContent = `${sig.bandMhz.toFixed(1)} MHz`;
      this.fractionEl.textContent = `${sig.numerator} / ${sig.denominator}`;
      this.initialRemValEl.textContent = String(sig.analysis.initialRemainder);
      this.initialRemChipEl.classList.remove("rem-match");
      this.setStatusBanner("STEP TO DECODE", "status-idle");
      this.setGaugeTag("STANDBY", "");
      this.setRibbonHint("Press STEP to compute decimal digits. Tap or drag digits to place the repeat bar.", "");
      this.renderRibbon();
      this.renderDivisionSteps();
      this.syncHud();
    }
    stepDivision() {
      if (this.screen !== "playing" || this.pendingNextSignal) return;
      const sig = this.getCurrentSignal();
      if (this.terminated) {
        this.setRibbonHint("Remainder reached 0! Press TERMINATING to punch this signal.", "");
        return;
      }
      const maxAllowedSteps = sig.analysis.isTerminating ? sig.analysis.minStepsToResolve : Math.min(10, sig.analysis.minStepsToResolve + MAX_EXTRA_STEPS_AFTER_CYCLE);
      if (this.steps.length >= maxAllowedSteps) {
        this.setRibbonHint("Cycle already visible on ribbon! Drag the repeat bar over the shortest repeating block.", "warn");
        return;
      }
      const next = computeNextDivisionStep(sig.numerator, sig.denominator, this.steps);
      if (!next) return;
      this.steps.push(next);
      this.scope.triggerStepPulse();
      this.audio.playStepClick(next.digit);
      this.gauge.nudgeStep();
      if (next.isZero) {
        this.terminated = true;
        this.scope.setMode("terminated");
        this.gauge.setState("terminated");
        this.audio.playTerminateChime();
        this.setStatusBanner("TERMINATED (R = 0)", "status-term");
        this.setGaugeTag("ZERO END", "ok");
        this.setRibbonHint("Remainder hit 0! Press TERMINATING to punch to the brass ledger.", "");
      } else if (!this.cycleDetected && next.matchedStartIndex !== -1) {
        this.cycleDetected = true;
        this.cycleMatchSourceIndex = next.matchedStartIndex;
        this.cycleMatchStepIndex = next.index;
        this.scope.setMode("cycle", sig.analysis.repeating.length);
        this.gauge.setState("cycle_jump");
        this.audio.playNeedleJump();
        this.setStatusBanner("NEEDLE JUMP \u2014 CYCLE!", "status-cycle");
        this.setGaugeTag("CYCLE!", "alert");
        this.setRibbonHint(
          `Remainder ${next.remainder} repeated! Place the repeat bar over the recurring digit(s), then LOCK.`,
          "warn"
        );
      } else if (!this.cycleDetected) {
        this.scope.setMode("stepping");
        this.setStatusBanner(`STEP ${this.steps.length} \xB7 R = ${next.remainder}`, "status-idle");
        this.setGaugeTag("SCANNING", "");
      }
      this.renderRibbon();
      this.renderDivisionSteps();
      this.syncHud();
    }
    setVinculumRange(a, b, playSound = true) {
      if (this.steps.length === 0) return;
      const start = Math.max(0, Math.min(a, b, this.steps.length - 1));
      const end = Math.max(0, Math.min(Math.max(a, b), this.steps.length - 1));
      const changed = this.vinculumStart !== start || this.vinculumEnd !== end;
      this.vinculumStart = start;
      this.vinculumEnd = end;
      if (changed && playSound) {
        this.audio.playBarSnap();
      }
      this.renderRibbon();
      this.updateVinculumPreviewHint();
      this.syncHud();
    }
    clearVinculum() {
      this.vinculumStart = null;
      this.vinculumEnd = null;
      this.renderRibbon();
      this.setRibbonHint("Repeat bar cleared. Tap or drag across the repeating digits.", "");
      this.syncHud();
    }
    updateVinculumPreviewHint() {
      if (this.vinculumStart === null || this.vinculumEnd === null) return;
      const sig = this.getCurrentSignal();
      const digits = this.steps.map((s) => String(s.digit)).join("");
      const prefix = digits.slice(0, this.vinculumStart);
      const block = digits.slice(this.vinculumStart, this.vinculumEnd + 1);
      const preview = `${sig.analysis.integerPart}.${prefix}${block}${block}${block.slice(0, 2)}...`;
      this.setRibbonHint(`BAR READS: ${preview} \u2014 Press LOCK REPEAT BAR to transmit.`, "warn");
    }
    submitTerminating() {
      if (this.screen !== "playing" || this.pendingNextSignal) return;
      const sig = this.getCurrentSignal();
      if (sig.analysis.isTerminating && this.terminated) {
        this.onSignalDecoded(sig);
        return;
      }
      if (sig.analysis.isTerminating && !this.terminated) {
        this.setRibbonHint("Keep stepping until the remainder reaches 0 to verify termination!", "warn");
        return;
      }
      this.triggerScramble("SCRAMBLED \u2014 THIS SIGNAL REPEATS! PLACE THE REPEAT BAR.");
    }
    submitRepeating() {
      if (this.screen !== "playing" || this.pendingNextSignal) return;
      if (this.vinculumStart === null || this.vinculumEnd === null) {
        this.setRibbonHint("Select the repeating digits on the decimal ribbon first!", "warn");
        return;
      }
      const sig = this.getCurrentSignal();
      const result = validateVinculumSelection(
        sig.analysis,
        this.steps,
        this.vinculumStart,
        this.vinculumEnd
      );
      if (result.valid) {
        this.onSignalDecoded(sig);
      } else {
        this.triggerScramble(result.reason);
      }
    }
    onSignalDecoded(sig) {
      this.streak += 1;
      this.totalDecoded += 1;
      const basePts = 100 + sig.shift * 25 + (sig.analysis.isTerminating ? 0 : 40);
      const streakBonus = Math.min(150, (this.streak - 1) * 25);
      const earned = basePts + streakBonus;
      this.score += earned;
      this.persistProgress();
      this.audio.playTickerPunch();
      this.setStatusBanner(`PUNCHED +${earned}`, "status-term");
      this.setRibbonHint("Verified! Punched onto brass ledger.", "");
      const entry = {
        fraction: `${sig.numerator}/${sig.denominator}`,
        integerPart: sig.analysis.integerPart,
        nonRepeating: sig.analysis.nonRepeating,
        repeating: sig.analysis.repeating,
        isTerminating: sig.analysis.isTerminating,
        points: earned,
        shift: sig.shift,
        callsign: sig.callsign
      };
      this.ledger.unshift(entry);
      this.renderLedger();
      this.pendingNextSignal = true;
      this.signalTransitionTimer = 0.72;
      this.syncHud();
    }
    triggerScramble(message) {
      this.streak = 0;
      this.stability = Math.max(0, this.stability - 1);
      this.audio.playStaticScramble();
      this.scope.triggerScramble();
      this.setStatusBanner("SIGNAL SCRAMBLED!", "status-error");
      this.setRibbonHint(message, "err");
      this.shellEl.classList.remove("shake-error");
      void this.shellEl.offsetWidth;
      this.shellEl.classList.add("shake-error");
      if (this.stability <= 0) {
        this.enterStaticOverload();
      } else {
        this.syncHud();
      }
    }
    enterStaticOverload() {
      this.screen = "overload";
      const sig = this.getCurrentSignal();
      this.scope.setMode("overload");
      this.gauge.setState("overload");
      this.audio.playOverloadAlarm();
      this.dialTargetValEl.textContent = `${sig.bandMhz.toFixed(1)} MHz`;
      this.dialLockFillEl.style.width = "0%";
      this.overloadOverlayEl.classList.add("active");
      this.dial.resize();
      this.dial.activate(sig.bandMhz);
      this.syncHud();
    }
    onOverloadCleared() {
      this.stability = MAX_STABILITY;
      this.screen = "playing";
      this.overloadOverlayEl.classList.remove("active");
      this.dial.deactivate();
      this.audio.playTerminateChime();
      const sig = this.getCurrentSignal();
      if (this.terminated) {
        this.scope.setMode("terminated");
        this.gauge.setState("terminated");
      } else if (this.cycleDetected) {
        this.scope.setMode("cycle", sig.analysis.repeating.length);
        this.gauge.setState("cycle_jump");
      } else {
        this.scope.setMode("idle");
        this.gauge.setState("standby");
      }
      this.setStatusBanner("CARRIER RESTORED", "status-term");
      this.setRibbonHint("Frequency retuned! Resume decoding the active signal.", "");
      this.syncHud();
    }
    finishSignalTransition() {
      this.pendingNextSignal = false;
      if (this.signalIndex + 1 < this.shiftSignals.length) {
        this.signalIndex += 1;
        this.loadCurrentSignal();
      } else {
        this.screen = "shift_complete";
        this.audio.playShiftComplete();
        const info = getShiftTitle(this.shift);
        this.shiftCompleteTitleEl.textContent = `${info.title} CLEARED`;
        this.shiftCompleteCopyEl.textContent = `All ${this.shiftSignals.length} frequencies verified and punched onto the brass ledger.`;
        this.shiftStatScoreEl.textContent = String(this.score).padStart(4, "0");
        this.shiftStatStreakEl.textContent = `\xD7${this.streak}`;
        this.shiftStatBestEl.textContent = String(Math.max(this.highScore, this.score)).padStart(4, "0");
        this.shiftOverlayEl.classList.add("active");
        this.syncHud();
      }
    }
    advanceToNextShift() {
      this.audio.unlockAndStartBgm();
      this.shift += 1;
      this.signalIndex = 0;
      this.stability = MAX_STABILITY;
      this.shiftSignals = buildShiftSignals(this.shift);
      this.shiftOverlayEl.classList.remove("active");
      this.screen = "playing";
      this.loadCurrentSignal();
    }
    renderRibbon() {
      const sig = this.getCurrentSignal();
      this.ribbonEl.innerHTML = "";
      const prefix = document.createElement("span");
      prefix.className = "ribbon-prefix";
      prefix.textContent = `${sig.analysis.integerPart}.`;
      this.ribbonEl.appendChild(prefix);
      if (this.steps.length === 0) {
        const ph = document.createElement("span");
        ph.className = "ribbon-placeholder";
        ph.textContent = "Press STEP DIVISION to reveal digits...";
        this.ribbonEl.appendChild(ph);
        return;
      }
      this.steps.forEach((step, idx) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "digit-cell";
        cell.dataset.digitIndex = String(idx);
        cell.textContent = String(step.digit);
        if (this.vinculumStart !== null && this.vinculumEnd !== null && idx >= this.vinculumStart && idx <= this.vinculumEnd) {
          cell.classList.add("selected");
        } else if (this.cycleDetected && idx >= this.cycleMatchSourceIndex && idx <= this.cycleMatchStepIndex) {
          cell.classList.add("cycle-hint-glow");
        }
        cell.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.isDraggingRibbon = true;
          this.dragAnchorDigit = idx;
          this.setVinculumRange(idx, idx, true);
        });
        cell.addEventListener("pointerenter", () => {
          if (this.isDraggingRibbon && this.dragAnchorDigit !== null) {
            this.setVinculumRange(this.dragAnchorDigit, idx, false);
          }
        });
        this.ribbonEl.appendChild(cell);
      });
      if (this.cycleDetected) {
        const ellipsis = document.createElement("span");
        ellipsis.className = "ribbon-prefix";
        ellipsis.style.opacity = "0.55";
        ellipsis.textContent = "\u2026";
        this.ribbonEl.appendChild(ellipsis);
      }
    }
    renderDivisionSteps() {
      const sig = this.getCurrentSignal();
      this.divisionStepsEl.innerHTML = "";
      if (this.cycleDetected && this.cycleMatchSourceIndex === 0) {
        this.initialRemChipEl.classList.add("rem-match");
      } else {
        this.initialRemChipEl.classList.remove("rem-match");
      }
      if (this.steps.length === 0) {
        const empty = document.createElement("div");
        empty.className = "div-empty";
        empty.textContent = `Ready to divide ${sig.numerator} by ${sig.denominator}. Start remainder R\u2080 = ${sig.analysis.initialRemainder}.`;
        this.divisionStepsEl.appendChild(empty);
        return;
      }
      this.steps.forEach((step) => {
        const card = document.createElement("div");
        card.className = "step-card";
        const isMatchClose = this.cycleDetected && step.index === this.cycleMatchStepIndex;
        const isMatchSource = this.cycleDetected && this.cycleMatchSourceIndex > 0 && step.index === this.cycleMatchSourceIndex - 1;
        if (step.isZero) {
          card.classList.add("term-zero");
        } else if (isMatchClose) {
          card.classList.add("match-close");
        } else if (isMatchSource) {
          card.classList.add("match-source");
        }
        const pillHtml = step.isZero ? `<span class="rem-pill zero">R = 0 END</span>` : isMatchClose ? `<span class="rem-pill match">R = ${step.remainder} \u21BA REPEAT</span>` : isMatchSource ? `<span class="rem-pill match">R = ${step.remainder} \u2605 MATCH</span>` : `<span class="rem-pill">R = ${step.remainder}</span>`;
        card.innerHTML = `
        <div class="step-top">
          <span>STEP #${step.index + 1}</span>
          <span class="step-digit-badge">\u2192 ${step.digit}</span>
        </div>
        <div class="step-calc">${step.dividend} \xF7 ${sig.denominator} = ${step.digit} <small>(\u2212${step.product})</small></div>
        <div class="step-rem">
          <span>REM</span>
          ${pillHtml}
        </div>
      `;
        this.divisionStepsEl.appendChild(card);
      });
      this.divisionStepsEl.scrollTop = this.divisionStepsEl.scrollHeight;
    }
    renderLedger() {
      this.ledgerCountEl.textContent = `${this.ledger.length} PUNCHED`;
      this.ledgerTapeEl.innerHTML = "";
      if (this.ledger.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ledger-empty";
        empty.textContent = "Decoded signals punch onto tape here.";
        this.ledgerTapeEl.appendChild(empty);
        return;
      }
      for (const item of this.ledger) {
        const row = document.createElement("div");
        row.className = "ledger-row";
        const decHtml = item.isTerminating ? `${item.integerPart}.${item.nonRepeating}` : `${item.integerPart}.${item.nonRepeating}<span class="vinculum-span">${item.repeating}</span>`;
        row.innerHTML = `
        <span class="ledger-math">${item.fraction} = <strong>${decHtml}</strong></span>
        <span class="ledger-pts">+${item.points}</span>
      `;
        this.ledgerTapeEl.appendChild(row);
      }
    }
    setStatusBanner(text, cls) {
      this.statusBannerEl.textContent = text;
      this.statusBannerEl.className = `status-banner ${cls}`;
    }
    setGaugeTag(text, cls) {
      this.gaugeStatusTagEl.textContent = text;
      this.gaugeStatusTagEl.className = `gauge-tag ${cls}`.trim();
    }
    setRibbonHint(text, cls) {
      this.ribbonHintEl.textContent = text;
      this.ribbonHintEl.className = `ribbon-hint ${cls}`.trim();
    }
    syncHud() {
      const isModal = this.screen !== "playing";
      this.shellEl.classList.toggle("modal-open", isModal);
      const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
      const shiftLabel = roman[this.shift - 1] ?? String(this.shift);
      this.shiftBadgeEl.textContent = `SHIFT ${shiftLabel} \xB7 ${this.signalIndex + 1}/${this.shiftSignals.length}`;
      this.scoreEl.textContent = String(this.score).padStart(4, "0");
      this.streakEl.textContent = `\xD7${this.streak}`;
      const bars = this.stabilityBarsEl.querySelectorAll(".stab-bar");
      bars.forEach((bar, i) => {
        bar.classList.remove("active", "warn");
        if (i < this.stability) {
          bar.classList.add(this.stability === 1 ? "warn" : "active");
        }
      });
      const canInteract = this.screen === "playing" && !this.pendingNextSignal;
      this.stepBtn.disabled = !canInteract || this.terminated;
      this.termBtn.disabled = !canInteract || this.steps.length === 0;
      this.lockBtn.disabled = !canInteract || this.vinculumStart === null || this.vinculumEnd === null;
    }
    tick(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      if (this.pendingNextSignal) {
        this.signalTransitionTimer -= clampedDt;
        if (this.signalTransitionTimer <= 0) {
          this.finishSignalTransition();
        }
      }
      if (this.screen === "overload") {
        const tuneSpeed = 28;
        if (this.keysHeld.has("ArrowLeft") || this.keysHeld.has("KeyA")) {
          this.dial.nudge(-tuneSpeed * clampedDt);
        }
        if (this.keysHeld.has("ArrowRight") || this.keysHeld.has("KeyD")) {
          this.dial.nudge(tuneSpeed * clampedDt);
        }
        this.dial.update(clampedDt);
        this.dialLockFillEl.style.width = `${Math.round(this.dial.lockProgress * 100)}%`;
      }
      this.scope.update(clampedDt);
      this.gauge.update(clampedDt);
    }
    startLoop() {
      const frame = (ts) => {
        if (this.lastFrameTs === 0) this.lastFrameTs = ts;
        const dt = (ts - this.lastFrameTs) / 1e3;
        this.lastFrameTs = ts;
        this.tick(dt);
        this.rafId = requestAnimationFrame(frame);
      };
      this.rafId = requestAnimationFrame(frame);
    }
    buildStateSnapshot() {
      const sig = this.getCurrentSignal();
      return {
        screen: this.screen,
        score: this.score,
        highScore: Math.max(this.highScore, this.score),
        lives: this.stability,
        stability: this.stability,
        maxStability: MAX_STABILITY,
        shift: this.shift,
        signalIndex: this.signalIndex,
        signalsPerShift: this.shiftSignals.length,
        streak: this.streak,
        decodedCount: this.ledger.length,
        currentFraction: `${sig.numerator}/${sig.denominator}`,
        currentSteps: this.steps.length,
        cycleDetected: this.cycleDetected,
        terminated: this.terminated,
        vinculumStart: this.vinculumStart,
        vinculumEnd: this.vinculumEnd,
        overloadProgress: this.dial.lockProgress,
        player: { x: this.signalIndex, y: this.shift }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.buildStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.tick(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        stepDivision() {
          self.stepDivision();
        },
        selectVinculum(start, end) {
          self.setVinculumRange(start, end, false);
        },
        submitTerminating() {
          self.submitTerminating();
        },
        submitRepeating() {
          self.submitRepeating();
        },
        setDialFreq(freq) {
          self.dial.setFreq(freq);
        }
      };
    }
  };
  void document.fonts.ready.then(() => {
    new DecimalSignalDecoderApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zeW50aEF1ZGlvLnRzIiwgIi4uL3NyYy9tYXRoL2xvbmdEaXZpc2lvbi50cyIsICIuLi9zcmMvbWF0aC9zaGlmdHMudHMiLCAiLi4vc3JjL3Zpc3VhbHMvbmVlZGxlR2F1Z2UudHMiLCAiLi4vc3JjL3Zpc3VhbHMvb3NjaWxsb3Njb3BlLnRzIiwgIi4uL3NyYy92aXN1YWxzL3R1bmluZ0RpYWwudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFRlbGVncmFwaEF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3REaWFsVGlja1RpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZGVjaW1hbF9zaWduYWxfZGVjb2Rlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5iZ21Mb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmJnbUxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0YXRpb25fYmdtLm1wMycsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMuaW5pdCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogOTAwIH0pO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHhBbmRPdXQoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGN0eCwgb3V0IH07XG4gIH1cblxuICAvKiogTWVjaGFuaWNhbCByZWxheSBjbGljayArIHNob3J0IHRlbGVncmFwaCBjYXJyaWVyIHBpcCBvbiBTVEVQLiAqL1xuICBwbGF5U3RlcENsaWNrKGRpZ2l0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIDEuIENyaXNwIG1lY2hhbmljYWwgc29sZW5vaWQgY2xpY2sgKHNob3J0IGZpbHRlcmVkIG5vaXNlIGJ1cnN0KVxuICAgIGNvbnN0IGNsaWNrQnVmID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogMC4wMjUpLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGNsaWNrQnVmLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZGF0YS5sZW5ndGg7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogTWF0aC5leHAoLWkgLyAoY3R4LnNhbXBsZVJhdGUgKiAwLjAwNCkpO1xuICAgIH1cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBjbGlja0J1ZjtcbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSAxODUwO1xuICAgIGZpbHRlci5RLnZhbHVlID0gMi4yO1xuICAgIGNvbnN0IGNsaWNrR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY2xpY2tHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC40NSwgbm93KTtcbiAgICBjbGlja0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAyNCk7XG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpLmNvbm5lY3QoY2xpY2tHYWluKS5jb25uZWN0KG91dCk7XG4gICAgbm9pc2Uuc3RhcnQobm93KTtcblxuICAgIC8vIDIuIFN1YnRsZSB0ZWxlZ3JhcGggcGlwIHBpdGNoZWQgc2xpZ2h0bHkgYnkgZGlnaXQgKDAtOSlcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDUyMCArIGRpZ2l0ICogMzQsIG5vdyArIDAuMDA1KTtcbiAgICBjb25zdCBvc2NHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2NHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgb3NjR2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIG5vdyArIDAuMDEyKTtcbiAgICBvc2NHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOTUpO1xuICAgIG9zYy5jb25uZWN0KG9zY0dhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93ICsgMC4wMDUpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMSk7XG4gIH1cblxuICAvKiogRHJhbWF0aWMgbmVlZGxlLWp1bXAgbWV0YWxsaWMgcGluZyB3aGVuIGEgcmVtYWluZGVyIHJlcGVhdHMgYW5kIGNsb3NlcyBhIGN5Y2xlISAqL1xuICBwbGF5TmVlZGxlSnVtcCgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIE1ldGFsbGljIHNwcmluZyBwaW5nICsgZGVzY2VuZGluZyByZXNvbmFuY2VcbiAgICBjb25zdCBvc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MxLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjMS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTgwLCBub3cpO1xuICAgIG9zYzEuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNjQwLCBub3cgKyAwLjIyKTtcblxuICAgIGNvbnN0IG9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQ3MCwgbm93KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk2MCwgbm93ICsgMC4xOCk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjgsIG5vdyArIDAuMDA4KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4zNCk7XG5cbiAgICBvc2MxLmNvbm5lY3QoZ2Fpbik7XG4gICAgb3NjMi5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuXG4gICAgb3NjMS5zdGFydChub3cpO1xuICAgIG9zYzIuc3RhcnQobm93KTtcbiAgICBvc2MxLnN0b3Aobm93ICsgMC4zNSk7XG4gICAgb3NjMi5zdG9wKG5vdyArIDAuMzUpO1xuICB9XG5cbiAgLyoqIENsZWFuIGhhcm1vbmljIGNoaW1lIHdoZW4gcmVtYWluZGVyIGhpdHMgMCAoY2xlYW4gdGVybWluYXRpb24pLiAqL1xuICBwbGF5VGVybWluYXRlQ2hpbWUoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBmcmVxcyA9IFs1ODcuMzMsIDg4MF07IC8vIEQ1IC0+IEE1XG4gICAgZnJlcXMuZm9yRWFjaCgoZiwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCBub3cgKyBpICogMC4wNyk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgaSAqIDAuMDcpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMiwgbm93ICsgaSAqIDAuMDcgKyAwLjAxKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBpICogMC4wNyArIDAuMjgpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyArIGkgKiAwLjA3KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIGkgKiAwLjA3ICsgMC4zKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBUYWN0aWxlIGJyYXNzIGRldGVudCBzbmFwIHdoZW4gc2VsZWN0aW5nIHZpbmN1bHVtIGRpZ2l0cy4gKi9cbiAgcGxheUJhclNuYXAoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzYwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MjAsIG5vdyArIDAuMDQ1KTtcblxuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1KTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA1NSk7XG4gIH1cblxuICAvKiogU3RhdGljIGJ1cnN0ICsgc2NyYW1ibGVkIHJhZGlvIHdhcmJsZSBvbiB3cm9uZyB2aW5jdWx1bSBvciB3cm9uZyB0YWcuICovXG4gIHBsYXlTdGF0aWNTY3JhbWJsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFdoaXRlIG5vaXNlIHN0YXRpYyBidXJzdFxuICAgIGNvbnN0IGxlbiA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjM4KTtcbiAgICBjb25zdCBidWYgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGxlbiwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGNoID0gYnVmLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGNvbnN0IGVudiA9IE1hdGguc2luKChpIC8gbGVuKSAqIE1hdGguUEkpO1xuICAgICAgY2hbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGVudiAqIDAuODtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gYnVmO1xuICAgIGNvbnN0IGJwID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGJwLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGJwLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDAwLCBub3cpO1xuICAgIGJwLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSg2NTAsIG5vdyArIDAuMzgpO1xuICAgIGJwLlEudmFsdWUgPSAxLjQ7XG4gICAgY29uc3QgbkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG5HYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4zNiwgbm93KTtcbiAgICBuR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzgpO1xuICAgIG5vaXNlLmNvbm5lY3QoYnApLmNvbm5lY3QobkdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBub2lzZS5zdGFydChub3cpO1xuXG4gICAgLy8gTG93IGRpc2NvcmRhbnQgYnV6emVyXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMTAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgxMzUsIG5vdyArIDAuMyk7XG4gICAgY29uc3Qgb0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9HYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBvR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzIpO1xuICAgIG9zYy5jb25uZWN0KG9HYWluKS5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4zNCk7XG4gIH1cblxuICAvKiogVmFjdXVtLXR1YmUgc3RhdGljIG92ZXJsb2FkIGFsYXJtLiAqL1xuICBwbGF5T3ZlcmxvYWRBbGFybSgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMTY7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0NDAsIHQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgzMTAsIHQgKyAwLjEyKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE0KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjE1KTtcbiAgICB9XG4gIH1cblxuICAvKiogUm90YXJ5IGRpYWwgZGV0ZW50IHRpY2sgZHVyaW5nIGZyZXF1ZW5jeSByZXR1bmluZy4gKi9cbiAgcGxheURpYWxUaWNrKHByb3hpbWl0eTAxOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0RGlhbFRpY2tUaW1lIDwgMC4wNDUpIHJldHVybjtcbiAgICB0aGlzLmxhc3REaWFsVGlja1RpbWUgPSBub3c7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzIwICsgcHJveGltaXR5MDEgKiA1NjAsIG5vdyk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDQpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA0NSk7XG4gIH1cblxuICAvKiogQ3Jpc3AgdmludGFnZSBicmFzcyBkZXNrIGJlbGwgKyByYXBpZCB0aWNrZXItdGFwZSBtZWNoYW5pY2FsIHB1bmNoISAqL1xuICBwbGF5VGlja2VyUHVuY2goKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBCcmFzcyBiZWxsIHBhcnRpYWxzXG4gICAgY29uc3QgcGFydGlhbHMgPSBbXG4gICAgICB7IGZyZXE6IDEzMTguNSwgYW1wOiAwLjI0LCBkZWNheTogMC43MiB9LFxuICAgICAgeyBmcmVxOiAyNjM3LjAsIGFtcDogMC4xMiwgZGVjYXk6IDAuNDggfSxcbiAgICAgIHsgZnJlcTogMzk1MS4wLCBhbXA6IDAuMDYsIGRlY2F5OiAwLjMgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgcCBvZiBwYXJ0aWFscykge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShwLmZyZXEsIG5vdyk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICAgIGcuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShwLmFtcCwgbm93ICsgMC4wMDQpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIHAuZGVjYXkpO1xuICAgICAgb3NjLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyBwLmRlY2F5ICsgMC4wMik7XG4gICAgfVxuXG4gICAgLy8gMyByYXBpZCBtZWNoYW5pY2FsIHRpY2tlciBwdW5jaGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyAwLjA4ICsgaSAqIDAuMDY1O1xuICAgICAgY29uc3QgYnVmID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogMC4wMjgpLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgICBjb25zdCBkID0gYnVmLmdldENoYW5uZWxEYXRhKDApO1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBkLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGRbal0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIE1hdGguZXhwKC1qIC8gKGN0eC5zYW1wbGVSYXRlICogMC4wMDYpKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIHNyYy5idWZmZXIgPSBidWY7XG4gICAgICBjb25zdCBicCA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIGJwLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgICAgYnAuZnJlcXVlbmN5LnZhbHVlID0gMTEwMCArIGkgKiAxODA7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjMyLCB0KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4wMjgpO1xuICAgICAgc3JjLmNvbm5lY3QoYnApLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgICAgc3JjLnN0YXJ0KHQpO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBTaGlmdCBjb21wbGV0ZSBmYW5mYXJlLiAqL1xuICBwbGF5U2hpZnRDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4xO1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgdCArIDAuMDEpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjQyKTtcbiAgICAgIG9zYy5jb25uZWN0KGcpLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjQ1KTtcbiAgICB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRGl2aXNpb25TdGVwLCBTaWduYWxBbmFseXNpcyB9IGZyb20gJy4uL3R5cGVzJztcblxuLyoqXG4gKiBBbmFseXplcyBhIHBvc2l0aXZlIHJhdGlvbmFsIG51bWJlciBudW1lcmF0b3IvZGVub21pbmF0b3IgdmlhIGV4YWN0IGludGVnZXIgbG9uZyBkaXZpc2lvbi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFuYWx5emVGcmFjdGlvbihudW1lcmF0b3I6IG51bWJlciwgZGVub21pbmF0b3I6IG51bWJlcik6IFNpZ25hbEFuYWx5c2lzIHtcbiAgY29uc3QgaW50ZWdlclBhcnQgPSBNYXRoLmZsb29yKG51bWVyYXRvciAvIGRlbm9taW5hdG9yKTtcbiAgY29uc3QgaW5pdGlhbFJlbWFpbmRlciA9IG51bWVyYXRvciAlIGRlbm9taW5hdG9yO1xuXG4gIGlmIChpbml0aWFsUmVtYWluZGVyID09PSAwKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG51bWVyYXRvcixcbiAgICAgIGRlbm9taW5hdG9yLFxuICAgICAgaW50ZWdlclBhcnQsXG4gICAgICBpbml0aWFsUmVtYWluZGVyOiAwLFxuICAgICAgaXNUZXJtaW5hdGluZzogdHJ1ZSxcbiAgICAgIG5vblJlcGVhdGluZzogJycsXG4gICAgICByZXBlYXRpbmc6ICcnLFxuICAgICAgY3ljbGVTdGFydERpZ2l0SW5kZXg6IC0xLFxuICAgICAgY3ljbGVFbmREaWdpdEluZGV4OiAtMSxcbiAgICAgIG1pblN0ZXBzVG9SZXNvbHZlOiAwLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBzZWVuUmVtYWluZGVyQXREaWdpdCA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG4gIGNvbnN0IGRpZ2l0czogc3RyaW5nW10gPSBbXTtcbiAgbGV0IHJlbSA9IGluaXRpYWxSZW1haW5kZXI7XG5cbiAgd2hpbGUgKHJlbSAhPT0gMCAmJiAhc2VlblJlbWFpbmRlckF0RGlnaXQuaGFzKHJlbSkpIHtcbiAgICBzZWVuUmVtYWluZGVyQXREaWdpdC5zZXQocmVtLCBkaWdpdHMubGVuZ3RoKTtcbiAgICBjb25zdCBkaXZpZGVuZCA9IHJlbSAqIDEwO1xuICAgIGNvbnN0IGRpZ2l0ID0gTWF0aC5mbG9vcihkaXZpZGVuZCAvIGRlbm9taW5hdG9yKTtcbiAgICBkaWdpdHMucHVzaChTdHJpbmcoZGlnaXQpKTtcbiAgICByZW0gPSBkaXZpZGVuZCAlIGRlbm9taW5hdG9yO1xuICB9XG5cbiAgaWYgKHJlbSA9PT0gMCkge1xuICAgIHJldHVybiB7XG4gICAgICBudW1lcmF0b3IsXG4gICAgICBkZW5vbWluYXRvcixcbiAgICAgIGludGVnZXJQYXJ0LFxuICAgICAgaW5pdGlhbFJlbWFpbmRlcixcbiAgICAgIGlzVGVybWluYXRpbmc6IHRydWUsXG4gICAgICBub25SZXBlYXRpbmc6IGRpZ2l0cy5qb2luKCcnKSxcbiAgICAgIHJlcGVhdGluZzogJycsXG4gICAgICBjeWNsZVN0YXJ0RGlnaXRJbmRleDogLTEsXG4gICAgICBjeWNsZUVuZERpZ2l0SW5kZXg6IC0xLFxuICAgICAgbWluU3RlcHNUb1Jlc29sdmU6IGRpZ2l0cy5sZW5ndGgsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IGN5Y2xlU3RhcnQgPSBzZWVuUmVtYWluZGVyQXREaWdpdC5nZXQocmVtKSE7XG4gIGNvbnN0IG5vblJlcGVhdGluZyA9IGRpZ2l0cy5zbGljZSgwLCBjeWNsZVN0YXJ0KS5qb2luKCcnKTtcbiAgY29uc3QgcmVwZWF0aW5nID0gZGlnaXRzLnNsaWNlKGN5Y2xlU3RhcnQpLmpvaW4oJycpO1xuICBjb25zdCBjeWNsZUVuZCA9IGRpZ2l0cy5sZW5ndGggLSAxO1xuXG4gIHJldHVybiB7XG4gICAgbnVtZXJhdG9yLFxuICAgIGRlbm9taW5hdG9yLFxuICAgIGludGVnZXJQYXJ0LFxuICAgIGluaXRpYWxSZW1haW5kZXIsXG4gICAgaXNUZXJtaW5hdGluZzogZmFsc2UsXG4gICAgbm9uUmVwZWF0aW5nLFxuICAgIHJlcGVhdGluZyxcbiAgICBjeWNsZVN0YXJ0RGlnaXRJbmRleDogY3ljbGVTdGFydCxcbiAgICBjeWNsZUVuZERpZ2l0SW5kZXg6IGN5Y2xlRW5kLFxuICAgIG1pblN0ZXBzVG9SZXNvbHZlOiBkaWdpdHMubGVuZ3RoLFxuICB9O1xufVxuXG4vKipcbiAqIENvbXB1dGVzIHRoZSBuZXh0IHNpbmdsZSBzdGVwIG9mIGxvbmcgZGl2aXNpb24gZ2l2ZW4gcHJpb3Igc3RlcHMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTmV4dERpdmlzaW9uU3RlcChcbiAgbnVtZXJhdG9yOiBudW1iZXIsXG4gIGRlbm9taW5hdG9yOiBudW1iZXIsXG4gIHByaW9yU3RlcHM6IERpdmlzaW9uU3RlcFtdLFxuKTogRGl2aXNpb25TdGVwIHwgbnVsbCB7XG4gIGNvbnN0IGluZGV4ID0gcHJpb3JTdGVwcy5sZW5ndGg7XG4gIGNvbnN0IGluY29taW5nUmVtYWluZGVyID1cbiAgICBpbmRleCA9PT0gMCA/IG51bWVyYXRvciAlIGRlbm9taW5hdG9yIDogcHJpb3JTdGVwc1tpbmRleCAtIDFdLnJlbWFpbmRlcjtcblxuICBpZiAoaW5jb21pbmdSZW1haW5kZXIgPT09IDApIHtcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIGNvbnN0IGRpdmlkZW5kID0gaW5jb21pbmdSZW1haW5kZXIgKiAxMDtcbiAgY29uc3QgZGlnaXQgPSBNYXRoLmZsb29yKGRpdmlkZW5kIC8gZGVub21pbmF0b3IpO1xuICBjb25zdCBwcm9kdWN0ID0gZGlnaXQgKiBkZW5vbWluYXRvcjtcbiAgY29uc3QgcmVtYWluZGVyID0gZGl2aWRlbmQgLSBwcm9kdWN0O1xuXG4gIC8vIENoZWNrIGlmIHRoaXMgbmV3IGByZW1haW5kZXJgIG1hdGNoZXMgYW55IGluY29taW5nUmVtYWluZGVyIGZyb20gc3RlcHMgMC4uaW5kZXhcbiAgbGV0IG1hdGNoZWRTdGFydEluZGV4ID0gLTE7XG4gIGlmIChyZW1haW5kZXIgIT09IDApIHtcbiAgICAvLyBTdGVwIDAncyBpbmNvbWluZ1JlbWFpbmRlciBpcyBpbml0aWFsUmVtYWluZGVyLCBzdGVwIGsncyBpbmNvbWluZ1JlbWFpbmRlciBpcyBwcmlvclN0ZXBzW2tdLmluY29taW5nUmVtYWluZGVyXG4gICAgaWYgKHJlbWFpbmRlciA9PT0gaW5jb21pbmdSZW1haW5kZXIpIHtcbiAgICAgIG1hdGNoZWRTdGFydEluZGV4ID0gaW5kZXg7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJpb3JTdGVwcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAocHJpb3JTdGVwc1tpXS5pbmNvbWluZ1JlbWFpbmRlciA9PT0gcmVtYWluZGVyKSB7XG4gICAgICAgICAgbWF0Y2hlZFN0YXJ0SW5kZXggPSBpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBpbmRleCxcbiAgICBpbmNvbWluZ1JlbWFpbmRlcixcbiAgICBkaXZpZGVuZCxcbiAgICBkaWdpdCxcbiAgICBwcm9kdWN0LFxuICAgIHJlbWFpbmRlcixcbiAgICBpc1plcm86IHJlbWFpbmRlciA9PT0gMCxcbiAgICBtYXRjaGVkU3RhcnRJbmRleCxcbiAgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBWYWxpZGF0aW9uUmVzdWx0IHtcbiAgdmFsaWQ6IGJvb2xlYW47XG4gIHJlYXNvbjogc3RyaW5nO1xuICBwcmV2aWV3RGVjaW1hbD86IHN0cmluZztcbn1cblxuLyoqXG4gKiBWYWxpZGF0ZXMgd2hldGhlciBhIHBsYXllcidzIHZpbmN1bHVtIHNlbGVjdGlvbiBbc2VsU3RhcnQsIHNlbEVuZF0gKDAtaW5kZXhlZCBpbmNsdXNpdmUgb3ZlclxuICogZnJhY3Rpb25hbCBkaWdpdHMpIG1hdGNoZXMgdGhlIHRydWUgcmVwZWF0aW5nIGRlY2ltYWwgb2YgdGhlIHNpZ25hbC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHZhbGlkYXRlVmluY3VsdW1TZWxlY3Rpb24oXG4gIGFuYWx5c2lzOiBTaWduYWxBbmFseXNpcyxcbiAgc3RlcHM6IERpdmlzaW9uU3RlcFtdLFxuICBzZWxTdGFydDogbnVtYmVyLFxuICBzZWxFbmQ6IG51bWJlcixcbik6IFZhbGlkYXRpb25SZXN1bHQge1xuICBpZiAoYW5hbHlzaXMuaXNUZXJtaW5hdGluZykge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICByZWFzb246ICdTSUdOQUwgVEVSTUlOQVRFUyBDTEVBTkxZIFx1MjAxNCBOTyBSRVBFQVQgQkFSIE5FRURFRCcsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChzdGVwcy5sZW5ndGggPCBhbmFseXNpcy5taW5TdGVwc1RvUmVzb2x2ZSkge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogZmFsc2UsXG4gICAgICByZWFzb246ICdTVEVQIEZVUlRIRVIgVU5USUwgUkVNQUlOREVSIFJFUEVBVFMnLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBkaWdpdHMgPSBzdGVwcy5tYXAoKHMpID0+IFN0cmluZyhzLmRpZ2l0KSkuam9pbignJyk7XG4gIGNvbnN0IGEgPSBNYXRoLm1pbihzZWxTdGFydCwgc2VsRW5kKTtcbiAgY29uc3QgYiA9IE1hdGgubWF4KHNlbFN0YXJ0LCBzZWxFbmQpO1xuXG4gIGlmIChhIDwgMCB8fCBiID49IGRpZ2l0cy5sZW5ndGgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdmFsaWQ6IGZhbHNlLFxuICAgICAgcmVhc29uOiAnU0VMRUNUIFRIRSBSRUNVUlJJTkcgRElHSVRTIE9OIFRIRSBSSUJCT04nLFxuICAgIH07XG4gIH1cblxuICAvLyBFeGFjdCBjYW5vbmljYWwgbWF0Y2g6IHN0YXJ0cyBhdCBjeWNsZVN0YXJ0RGlnaXRJbmRleCBhbmQgZW5kcyBhdCBjeWNsZUVuZERpZ2l0SW5kZXhcbiAgaWYgKGEgPT09IGFuYWx5c2lzLmN5Y2xlU3RhcnREaWdpdEluZGV4ICYmIGIgPT09IGFuYWx5c2lzLmN5Y2xlRW5kRGlnaXRJbmRleCkge1xuICAgIHJldHVybiB7XG4gICAgICB2YWxpZDogdHJ1ZSxcbiAgICAgIHJlYXNvbjogJ0NZQ0xFIExPQ0tFRCBcdTIwMTQgRVhBQ1QgVklOQ1VMVU0gTUFUQ0gnLFxuICAgIH07XG4gIH1cblxuICAvLyBDaGVjayBpZiB0aGUgc2VsZWN0ZWQgYmxvY2sgcmVwcmVzZW50cyB0aGUgc2FtZSBpbmZpbml0ZSBkZWNpbWFsIChlLmcuIHNoaWZ0ZWQgb3IgZG91YmxlZClcbiAgY29uc3QgY2hvc2VuUHJlZml4ID0gZGlnaXRzLnNsaWNlKDAsIGEpO1xuICBjb25zdCBjaG9zZW5CbG9jayA9IGRpZ2l0cy5zbGljZShhLCBiICsgMSk7XG4gIGNvbnN0IGV4cGFuZGVkQ2hvc2VuID0gYnVpbGRFeHBhbmRlZERpZ2l0cyhjaG9zZW5QcmVmaXgsIGNob3NlbkJsb2NrLCAxMik7XG4gIGNvbnN0IGV4cGFuZGVkVHJ1ZSA9IGJ1aWxkRXhwYW5kZWREaWdpdHMoYW5hbHlzaXMubm9uUmVwZWF0aW5nLCBhbmFseXNpcy5yZXBlYXRpbmcsIDEyKTtcblxuICBpZiAoZXhwYW5kZWRDaG9zZW4gPT09IGV4cGFuZGVkVHJ1ZSkge1xuICAgIGlmIChhID4gYW5hbHlzaXMuY3ljbGVTdGFydERpZ2l0SW5kZXgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgICAgcmVhc29uOiBgU1RBUlQgQkFSIEVBUkxJRVIgXHUyMDE0IENZQ0xFIEJFR0lOUyBBVCBESUdJVCAke2FuYWx5c2lzLmN5Y2xlU3RhcnREaWdpdEluZGV4ICsgMX1gLFxuICAgICAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgIHJlYXNvbjogJ1JFRFVDRSBCQVIgXHUyMDE0IFVTRSBTSE9SVEVTVCBSRVBFQVRJTkcgQkxPQ0snLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBwcmV2aWV3ID0gYCR7YW5hbHlzaXMuaW50ZWdlclBhcnR9LiR7Y2hvc2VuUHJlZml4fSR7Y2hvc2VuQmxvY2t9JHtjaG9zZW5CbG9jay5zbGljZSgwLCBNYXRoLm1pbigzLCBjaG9zZW5CbG9jay5sZW5ndGgpKX0uLi5gO1xuICByZXR1cm4ge1xuICAgIHZhbGlkOiBmYWxzZSxcbiAgICByZWFzb246IGBTQ1JBTUJMRUQgXHUyMDE0IEJBUiBSRUFEUyAke3ByZXZpZXd9IFx1MjI2MCAke2FuYWx5c2lzLm51bWVyYXRvcn0vJHthbmFseXNpcy5kZW5vbWluYXRvcn1gLFxuICAgIHByZXZpZXdEZWNpbWFsOiBwcmV2aWV3LFxuICB9O1xufVxuXG5mdW5jdGlvbiBidWlsZEV4cGFuZGVkRGlnaXRzKHByZWZpeDogc3RyaW5nLCBibG9jazogc3RyaW5nLCBsZW46IG51bWJlcik6IHN0cmluZyB7XG4gIGxldCBvdXQgPSBwcmVmaXg7XG4gIHdoaWxlIChvdXQubGVuZ3RoIDwgbGVuKSB7XG4gICAgb3V0ICs9IGJsb2NrO1xuICB9XG4gIHJldHVybiBvdXQuc2xpY2UoMCwgbGVuKTtcbn1cblxuLyoqXG4gKiBGb3JtYXRzIGEgc2lnbmFsJ3MgdmVyaWZpZWQgZGVjaW1hbCBzdHJpbmcgd2l0aCBVbmljb2RlIGNvbWJpbmluZyBvdmVybGluZSBmb3IgbGVkZ2VyL2Rpc3BsYXkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXREZWNpbWFsUGxhaW4oYW5hbHlzaXM6IFNpZ25hbEFuYWx5c2lzKTogc3RyaW5nIHtcbiAgaWYgKGFuYWx5c2lzLmlzVGVybWluYXRpbmcpIHtcbiAgICByZXR1cm4gYW5hbHlzaXMubm9uUmVwZWF0aW5nLmxlbmd0aCA+IDBcbiAgICAgID8gYCR7YW5hbHlzaXMuaW50ZWdlclBhcnR9LiR7YW5hbHlzaXMubm9uUmVwZWF0aW5nfWBcbiAgICAgIDogYCR7YW5hbHlzaXMuaW50ZWdlclBhcnR9YDtcbiAgfVxuICByZXR1cm4gYCR7YW5hbHlzaXMuaW50ZWdlclBhcnR9LiR7YW5hbHlzaXMubm9uUmVwZWF0aW5nfVske2FuYWx5c2lzLnJlcGVhdGluZ31dYDtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IFNpZ25hbERlZiB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGFuYWx5emVGcmFjdGlvbiB9IGZyb20gJy4vbG9uZ0RpdmlzaW9uJztcblxuaW50ZXJmYWNlIFJhd1NpZ25hbFNwZWMge1xuICBuOiBudW1iZXI7XG4gIGQ6IG51bWJlcjtcbiAgbWh6OiBudW1iZXI7XG4gIGNhbGxzaWduOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2hpZnRDb25maWcge1xuICBzaGlmdDogbnVtYmVyO1xuICB0aXRsZTogc3RyaW5nO1xuICBzdWJ0aXRsZTogc3RyaW5nO1xuICBzaWduYWxzOiBSYXdTaWduYWxTcGVjW107XG59XG5cbmV4cG9ydCBjb25zdCBTSElGVF9DT05GSUdTOiBTaGlmdENvbmZpZ1tdID0gW1xuICB7XG4gICAgc2hpZnQ6IDEsXG4gICAgdGl0bGU6ICdTSElGVCBJIFx1MjAxNCBDTEVBUiBCQU5EJyxcbiAgICBzdWJ0aXRsZTogJ1Rlcm1pbmF0aW5nICYgMS1EaWdpdCBSZXBlYXRlcnMnLFxuICAgIHNpZ25hbHM6IFtcbiAgICAgIHsgbjogMSwgZDogNCwgbWh6OiA0Mi41LCBjYWxsc2lnbjogJ1RYLTEwNCcgfSxcbiAgICAgIHsgbjogMSwgZDogMywgbWh6OiA1My4yLCBjYWxsc2lnbjogJ1RYLTEwOScgfSxcbiAgICAgIHsgbjogMywgZDogOCwgbWh6OiA2MS44LCBjYWxsc2lnbjogJ1RYLTExNScgfSxcbiAgICAgIHsgbjogMiwgZDogMywgbWh6OiA3NC4wLCBjYWxsc2lnbjogJ1RYLTEyMicgfSxcbiAgICAgIHsgbjogMywgZDogNSwgbWh6OiA4OC40LCBjYWxsc2lnbjogJ1RYLTEyOCcgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgc2hpZnQ6IDIsXG4gICAgdGl0bGU6ICdTSElGVCBJSSBcdTIwMTQgREVMQVlFRCBIQVJNT05JQ1MnLFxuICAgIHN1YnRpdGxlOiAnRGVsYXllZCBSZXBlYXRlcnMgdnMuIENsZWFuIEVuZHMnLFxuICAgIHNpZ25hbHM6IFtcbiAgICAgIHsgbjogMSwgZDogNiwgbWh6OiA0Ni4xLCBjYWxsc2lnbjogJ1RYLTIwMScgfSxcbiAgICAgIHsgbjogNSwgZDogOCwgbWh6OiA1OC42LCBjYWxsc2lnbjogJ1RYLTIwNycgfSxcbiAgICAgIHsgbjogNSwgZDogNiwgbWh6OiA2OS4zLCBjYWxsc2lnbjogJ1RYLTIxNCcgfSxcbiAgICAgIHsgbjogNywgZDogMjAsIG1oejogNzcuOSwgY2FsbHNpZ246ICdUWC0yMTknIH0sXG4gICAgICB7IG46IDEsIGQ6IDEyLCBtaHo6IDkxLjIsIGNhbGxzaWduOiAnVFgtMjI1JyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBzaGlmdDogMyxcbiAgICB0aXRsZTogJ1NISUZUIElJSSBcdTIwMTQgVFdJTi1DWUNMRSBCQU5EJyxcbiAgICBzdWJ0aXRsZTogJzItRGlnaXQgTG9vcHMgJiBNaXhlZCBEZW5vbWluYXRvcnMnLFxuICAgIHNpZ25hbHM6IFtcbiAgICAgIHsgbjogMiwgZDogMTEsIG1oejogNDQuOCwgY2FsbHNpZ246ICdUWC0zMDInIH0sXG4gICAgICB7IG46IDUsIGQ6IDEyLCBtaHo6IDU1LjQsIGNhbGxzaWduOiAnVFgtMzA4JyB9LFxuICAgICAgeyBuOiA5LCBkOiAxNiwgbWh6OiA2Ni43LCBjYWxsc2lnbjogJ1RYLTMxNicgfSxcbiAgICAgIHsgbjogNCwgZDogMTEsIG1oejogNzkuMSwgY2FsbHNpZ246ICdUWC0zMjEnIH0sXG4gICAgICB7IG46IDcsIGQ6IDE1LCBtaHo6IDkzLjUsIGNhbGxzaWduOiAnVFgtMzI5JyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBzaGlmdDogNCxcbiAgICB0aXRsZTogJ1NISUZUIElWIFx1MjAxNCBERUVQIFNIT1JUV0FWRScsXG4gICAgc3VidGl0bGU6ICdMb25nIEN5Y2xlcyAmIFByZWNpc2lvbiBTaWduYWxzJyxcbiAgICBzaWduYWxzOiBbXG4gICAgICB7IG46IDEsIGQ6IDcsIG1oejogNDguMywgY2FsbHNpZ246ICdUWC00MDEnIH0sXG4gICAgICB7IG46IDcsIGQ6IDEyLCBtaHo6IDYwLjIsIGNhbGxzaWduOiAnVFgtNDA5JyB9LFxuICAgICAgeyBuOiA1LCBkOiAxMSwgbWh6OiA3MS42LCBjYWxsc2lnbjogJ1RYLTQxNycgfSxcbiAgICAgIHsgbjogMTEsIGQ6IDE2LCBtaHo6IDgzLjQsIGNhbGxzaWduOiAnVFgtNDI0JyB9LFxuICAgICAgeyBuOiAzLCBkOiA3LCBtaHo6IDk1LjgsIGNhbGxzaWduOiAnVFgtNDMxJyB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5jb25zdCBFWFRSQV9QT09MOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgWzIsIDddLFxuICBbNCwgN10sXG4gIFs1LCA3XSxcbiAgWzYsIDddLFxuICBbNywgOF0sXG4gIFsxLCA5XSxcbiAgWzQsIDldLFxuICBbNywgOV0sXG4gIFszLCAxMV0sXG4gIFs2LCAxMV0sXG4gIFs4LCAxMV0sXG4gIFsxMSwgMTJdLFxuICBbMiwgMTVdLFxuICBbMTEsIDE1XSxcbiAgWzUsIDE2XSxcbiAgWzEzLCAxNl0sXG4gIFs3LCAxOF0sXG4gIFsxMSwgMjBdLFxuICBbNSwgMjJdLFxuICBbNywgMjRdLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNoaWZ0VGl0bGUoc2hpZnQ6IG51bWJlcik6IHsgdGl0bGU6IHN0cmluZzsgc3VidGl0bGU6IHN0cmluZyB9IHtcbiAgY29uc3QgZm91bmQgPSBTSElGVF9DT05GSUdTLmZpbmQoKGMpID0+IGMuc2hpZnQgPT09IHNoaWZ0KTtcbiAgaWYgKGZvdW5kKSB7XG4gICAgcmV0dXJuIHsgdGl0bGU6IGZvdW5kLnRpdGxlLCBzdWJ0aXRsZTogZm91bmQuc3VidGl0bGUgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHRpdGxlOiBgU0hJRlQgJHtzaGlmdH0gXHUyMDE0IEVORExFU1MgV0FUQ0hgLFxuICAgIHN1YnRpdGxlOiAnSGlnaC1Qcmlvcml0eSBFbmNyeXB0ZWQgRnJlcXVlbmNpZXMnLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRTaGlmdFNpZ25hbHMoc2hpZnQ6IG51bWJlcik6IFNpZ25hbERlZltdIHtcbiAgY29uc3QgZm91bmQgPSBTSElGVF9DT05GSUdTLmZpbmQoKGMpID0+IGMuc2hpZnQgPT09IHNoaWZ0KTtcbiAgaWYgKGZvdW5kKSB7XG4gICAgcmV0dXJuIGZvdW5kLnNpZ25hbHMubWFwKChzcGVjLCBpZHgpID0+ICh7XG4gICAgICBpZDogYHMke3NoaWZ0fS0ke2lkeH1gLFxuICAgICAgbnVtZXJhdG9yOiBzcGVjLm4sXG4gICAgICBkZW5vbWluYXRvcjogc3BlYy5kLFxuICAgICAgc2hpZnQsXG4gICAgICBiYW5kTWh6OiBzcGVjLm1oeixcbiAgICAgIGNhbGxzaWduOiBzcGVjLmNhbGxzaWduLFxuICAgICAgYW5hbHlzaXM6IGFuYWx5emVGcmFjdGlvbihzcGVjLm4sIHNwZWMuZCksXG4gICAgfSkpO1xuICB9XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBwcm9jZWR1cmFsIHNoaWZ0IGZvciBzaGlmdCA+PSA1XG4gIGNvbnN0IG91dDogU2lnbmFsRGVmW10gPSBbXTtcbiAgY29uc3Qgb2Zmc2V0ID0gKHNoaWZ0ICogNykgJSBFWFRSQV9QT09MLmxlbmd0aDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCA1OyBpKyspIHtcbiAgICBjb25zdCBbbiwgZF0gPSBFWFRSQV9QT09MWyhvZmZzZXQgKyBpICogMykgJSBFWFRSQV9QT09MLmxlbmd0aF07XG4gICAgY29uc3QgbWh6ID0gTWF0aC5yb3VuZCgoNDMgKyBpICogMTIuNyArIChzaGlmdCAlIDUpICogMS4zKSAqIDEwKSAvIDEwO1xuICAgIG91dC5wdXNoKHtcbiAgICAgIGlkOiBgcyR7c2hpZnR9LSR7aX1gLFxuICAgICAgbnVtZXJhdG9yOiBuLFxuICAgICAgZGVub21pbmF0b3I6IGQsXG4gICAgICBzaGlmdCxcbiAgICAgIGJhbmRNaHo6IG1oeixcbiAgICAgIGNhbGxzaWduOiBgVFgtJHtzaGlmdH0wJHtpICsgMX1gLFxuICAgICAgYW5hbHlzaXM6IGFuYWx5emVGcmFjdGlvbihuLCBkKSxcbiAgICB9KTtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuIiwgImV4cG9ydCB0eXBlIEdhdWdlU3RhdGUgPSAnc3RhbmRieScgfCAnc2Nhbm5pbmcnIHwgJ2N5Y2xlX2p1bXAnIHwgJ3Rlcm1pbmF0ZWQnIHwgJ292ZXJsb2FkJztcblxuZXhwb3J0IGNsYXNzIEJyYXNzTmVlZGxlR2F1Z2Uge1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgc2l6ZSA9IDEyODtcblxuICAvLyBBbmdsZSBpbiByYWRpYW5zOiAtMi4yIChsZWZ0L0NZQ0xFISkgdG8gKzAuNiAocmlnaHQvWkVSTylcbiAgcHJpdmF0ZSBhbmdsZSA9IC0wLjc1O1xuICBwcml2YXRlIHZlbG9jaXR5ID0gMDtcbiAgcHJpdmF0ZSB0YXJnZXRBbmdsZSA9IC0wLjc1O1xuICBwcml2YXRlIHN0YXRlOiBHYXVnZVN0YXRlID0gJ3N0YW5kYnknO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIGZsYXNoVGltZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBicmFzcyBuZWVkbGUgZ2F1Z2UnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcyA9IE1hdGgubWF4KDg4LCBNYXRoLnJvdW5kKE1hdGgubWluKHJlY3Qud2lkdGggfHwgMTI0LCByZWN0LmhlaWdodCB8fCAxMjQpKSk7XG4gICAgdGhpcy5zaXplID0gcztcbiAgICBpZiAodGhpcy5jYW52YXMud2lkdGggIT09IE1hdGgucm91bmQocyAqIGRwcikgfHwgdGhpcy5jYW52YXMuaGVpZ2h0ICE9PSBNYXRoLnJvdW5kKHMgKiBkcHIpKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQocyAqIGRwcik7XG4gICAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHMgKiBkcHIpO1xuICAgIH1cbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgc2V0U3RhdGUobmV4dDogR2F1Z2VTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUgPSBuZXh0O1xuICAgIHN3aXRjaCAobmV4dCkge1xuICAgICAgY2FzZSAnc3RhbmRieSc6XG4gICAgICAgIHRoaXMudGFyZ2V0QW5nbGUgPSAtMC43ODtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzY2FubmluZyc6XG4gICAgICAgIHRoaXMudGFyZ2V0QW5nbGUgPSAtMC43ODtcbiAgICAgICAgdGhpcy52ZWxvY2l0eSArPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzLjI7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY3ljbGVfanVtcCc6XG4gICAgICAgIC8vIFNoYXJwIGRyYW1hdGljIGRpcCBsZWZ0IGludG8gdGhlIENZQ0xFIHpvbmUgd2l0aCBzcHJpbmcga2ljayFcbiAgICAgICAgdGhpcy50YXJnZXRBbmdsZSA9IC0yLjE4O1xuICAgICAgICB0aGlzLnZlbG9jaXR5ID0gLTEzLjU7XG4gICAgICAgIHRoaXMuZmxhc2hUaW1lciA9IDEuNDtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0ZXJtaW5hdGVkJzpcbiAgICAgICAgLy8gQ2xlYW4gc3dlZXAgcmlnaHQgaW50byBaRVJPIC8gVEVSTVxuICAgICAgICB0aGlzLnRhcmdldEFuZ2xlID0gMC41ODtcbiAgICAgICAgdGhpcy52ZWxvY2l0eSA9IDYuMDtcbiAgICAgICAgdGhpcy5mbGFzaFRpbWVyID0gMS4yO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ292ZXJsb2FkJzpcbiAgICAgICAgdGhpcy50YXJnZXRBbmdsZSA9IC0yLjM1O1xuICAgICAgICB0aGlzLnZlbG9jaXR5ID0gLTE2O1xuICAgICAgICB0aGlzLmZsYXNoVGltZXIgPSAxLjA7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIG51ZGdlU3RlcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZSA9PT0gJ3N0YW5kYnknIHx8IHRoaXMuc3RhdGUgPT09ICdzY2FubmluZycpIHtcbiAgICAgIHRoaXMuc3RhdGUgPSAnc2Nhbm5pbmcnO1xuICAgICAgdGhpcy52ZWxvY2l0eSArPSAoTWF0aC5yYW5kb20oKSA+IDAuNSA/IDEgOiAtMSkgKiA0LjU7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG4gICAgaWYgKHRoaXMuZmxhc2hUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuZmxhc2hUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBTcHJpbmctZGFtcGVyIG5lZWRsZSBwaHlzaWNzXG4gICAgY29uc3Qgc3RpZmZuZXNzID0gdGhpcy5zdGF0ZSA9PT0gJ2N5Y2xlX2p1bXAnID8gOTUgOiA1ODtcbiAgICBjb25zdCBkYW1waW5nID0gdGhpcy5zdGF0ZSA9PT0gJ2N5Y2xlX2p1bXAnID8gNy41IDogOC41O1xuXG4gICAgbGV0IGR5bmFtaWNUYXJnZXQgPSB0aGlzLnRhcmdldEFuZ2xlO1xuICAgIGlmICh0aGlzLnN0YXRlID09PSAnc2Nhbm5pbmcnKSB7XG4gICAgICBkeW5hbWljVGFyZ2V0ICs9IE1hdGguc2luKHRoaXMudGltZSAqIDUuMikgKiAwLjA4O1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZSA9PT0gJ292ZXJsb2FkJykge1xuICAgICAgZHluYW1pY1RhcmdldCArPSBNYXRoLnNpbih0aGlzLnRpbWUgKiAyOCkgKiAwLjI1O1xuICAgIH1cblxuICAgIGNvbnN0IGZvcmNlID0gKGR5bmFtaWNUYXJnZXQgLSB0aGlzLmFuZ2xlKSAqIHN0aWZmbmVzcztcbiAgICB0aGlzLnZlbG9jaXR5ICs9IChmb3JjZSAtIHRoaXMudmVsb2NpdHkgKiBkYW1waW5nKSAqIGR0O1xuICAgIHRoaXMuYW5nbGUgKz0gdGhpcy52ZWxvY2l0eSAqIGR0O1xuICAgIHRoaXMuYW5nbGUgPSBNYXRoLm1heCgtMi41NSwgTWF0aC5taW4oMC44NSwgdGhpcy5hbmdsZSkpO1xuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHMgPSB0aGlzLnNpemU7XG4gICAgY29uc3QgY3ggPSBzICogMC41O1xuICAgIGNvbnN0IGN5ID0gcyAqIDAuNTQ7XG4gICAgY29uc3QgciA9IHMgKiAwLjQ0O1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBzLCBzKTtcblxuICAgIC8vIE91dGVyIGJyYXNzIGJlemVsXG4gICAgY29uc3QgYmV6ZWwgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgcywgcyk7XG4gICAgYmV6ZWwuYWRkQ29sb3JTdG9wKDAsICcjZDhiMDZhJyk7XG4gICAgYmV6ZWwuYWRkQ29sb3JTdG9wKDAuNDUsICcjOGE2NTMwJyk7XG4gICAgYmV6ZWwuYWRkQ29sb3JTdG9wKDAuNzUsICcjNGIzNjE4Jyk7XG4gICAgYmV6ZWwuYWRkQ29sb3JTdG9wKDEsICcjYzg5ZTU4Jyk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByICsgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZXplbDtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQWdlZCBpdm9yeS9wYXJjaG1lbnQgZGlhbCBmYWNlXG4gICAgY29uc3QgZmFjZSA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3kgLSByICogMC4yLCByICogMC4xLCBjeCwgY3ksIHIpO1xuICAgIGZhY2UuYWRkQ29sb3JTdG9wKDAsICcjZjNlN2M4Jyk7XG4gICAgZmFjZS5hZGRDb2xvclN0b3AoMC43NSwgJyNkOGMzOTQnKTtcbiAgICBmYWNlLmFkZENvbG9yU3RvcCgxLCAnIzlkODM1NCcpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciAtIDEuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBmYWNlO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDb2xvcmVkIGFyYyB6b25lcyAobGVmdDogQ1lDTEUgYW1iZXIvY3JpbXNvbiwgbWlkZGxlOiBTQ0FOIGRhcmsgYnJhc3MsIHJpZ2h0OiBaRVJPIGdyZWVuKVxuICAgIGNvbnN0IGFyY1IgPSByICogMC43ODtcbiAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoNCwgcyAqIDAuMDU1KTtcbiAgICBjdHgubGluZUNhcCA9ICdidXR0JztcblxuICAgIC8vIENZQ0xFIHpvbmUgKC0yLjM4IHRvIC0xLjU1KVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgYXJjUiwgLTIuMzgsIC0xLjU1KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLnN0YXRlID09PSAnY3ljbGVfanVtcCcgPyAnI2Q5NDEyNicgOiAncmdiYSgxOTYsIDYyLCAzNCwgMC43OCknO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNDQU4gem9uZSAoLTEuNTAgdG8gLTAuMDUpXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBhcmNSLCAtMS41LCAtMC4wNSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzQsIDU4LCAzNCwgMC40MiknO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFpFUk8gLyBURVJNIHpvbmUgKDAuMCB0byAwLjc2KVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgYXJjUiwgMC4wLCAwLjc2KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLnN0YXRlID09PSAndGVybWluYXRlZCcgPyAnIzFlOWU1NicgOiAncmdiYSgzMCwgMTQwLCA3OCwgMC43NSknO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRpY2sgbWFya3NcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJkMjIxNCc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMTI7IGkrKykge1xuICAgICAgY29uc3QgYSA9IC0yLjM4ICsgKGkgLyAxMikgKiAoMC43NiAtIC0yLjM4KTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBpICUgMyA9PT0gMDtcbiAgICAgIGNvbnN0IHIxID0gciAqIChpc01ham9yID8gMC42NCA6IDAuNzEpO1xuICAgICAgY29uc3QgcjIgPSByICogMC44NjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc01ham9yID8gMS44IDogMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggKyBNYXRoLmNvcyhhKSAqIHIxLCBjeSArIE1hdGguc2luKGEpICogcjEpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIE1hdGguY29zKGEpICogcjIsIGN5ICsgTWF0aC5zaW4oYSkgKiByMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gRGlhbCBsYWJlbHNcbiAgICBjdHguZmlsbFN0eWxlID0gJyMyYzIwMTEnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDgsIE1hdGgucm91bmQocyAqIDAuMDgpKX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCgnQ1lDTEUnLCBjeCAtIHIgKiAwLjQ0LCBjeSArIHIgKiAwLjI0KTtcbiAgICBjdHguZmlsbFRleHQoJ1pFUk8nLCBjeCArIHIgKiAwLjQ0LCBjeSArIHIgKiAwLjI0KTtcblxuICAgIC8vIFN0YXR1cyBqZXdlbCBsYW1wIGF0IGJvdHRvbSBvZiBkaWFsXG4gICAgY29uc3QgbGFtcFkgPSBjeSArIHIgKiAwLjQ2O1xuICAgIGNvbnN0IGxhbXBSID0gTWF0aC5tYXgoNC41LCBzICogMC4wNSk7XG4gICAgY29uc3QgcHVsc2UgPSAwLjc1ICsgTWF0aC5zaW4odGhpcy50aW1lICogMTApICogMC4yNTtcbiAgICBsZXQgbGFtcENvbG9yID0gJyM0YzQwMmMnO1xuICAgIGxldCBsYW1wR2xvdyA9ICd0cmFuc3BhcmVudCc7XG4gICAgaWYgKHRoaXMuc3RhdGUgPT09ICdjeWNsZV9qdW1wJykge1xuICAgICAgbGFtcENvbG9yID0gJyNmZjU5MzMnO1xuICAgICAgbGFtcEdsb3cgPSBgcmdiYSgyNTUsIDg5LCA1MSwgJHswLjg1ICogcHVsc2V9KWA7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlID09PSAndGVybWluYXRlZCcpIHtcbiAgICAgIGxhbXBDb2xvciA9ICcjNDZmMDhjJztcbiAgICAgIGxhbXBHbG93ID0gYHJnYmEoNzAsIDI0MCwgMTQwLCAkezAuODUgKiBwdWxzZX0pYDtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUgPT09ICdvdmVybG9hZCcpIHtcbiAgICAgIGxhbXBDb2xvciA9ICcjZmYyYTJhJztcbiAgICAgIGxhbXBHbG93ID0gYHJnYmEoMjU1LCA0MiwgNDIsICR7MC45NSAqIHB1bHNlfSlgO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZSA9PT0gJ3NjYW5uaW5nJykge1xuICAgICAgbGFtcENvbG9yID0gJyNmMGI4NGEnO1xuICAgICAgbGFtcEdsb3cgPSAncmdiYSgyNDAsIDE4NCwgNzQsIDAuNDUpJztcbiAgICB9XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBsYW1wWSwgbGFtcFIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gbGFtcENvbG9yO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGxhbXBHbG93O1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzNjMmExMic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEJyYXNzIG5lZWRsZSB3aXRoIHN1YnRsZSBzaGFkb3dcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICBjdHgucm90YXRlKHRoaXMuYW5nbGUpO1xuXG4gICAgLy8gTmVlZGxlIGRyb3Agc2hhZG93XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIwLCAxMiwgNCwgMC4yOCknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKC1yICogMC4xNiwgMi41KTtcbiAgICBjdHgubGluZVRvKHIgKiAwLjc2LCAxLjUpO1xuICAgIGN0eC5saW5lVG8oLXIgKiAwLjE2LCAtMC41KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE5lZWRsZSBib2R5XG4gICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMuc3RhdGUgPT09ICdjeWNsZV9qdW1wJyA/ICcjYjgyNTE0JyA6ICcjMjYxYTBlJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygtciAqIDAuMTgsIDIuNik7XG4gICAgY3R4LmxpbmVUbyhyICogMC43OCwgMCk7XG4gICAgY3R4LmxpbmVUbygtciAqIDAuMTgsIC0yLjYpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ2VudGVyIGJyYXNzIHBpdm90IGNhcFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIE1hdGgubWF4KDUsIHMgKiAwLjA2KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2M4OWU1Mic7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzNiMjgxMCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFN1YnRsZSBnbGFzcyByZWZsZWN0aW9uIGhpZ2hsaWdodFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByIC0gMiwgLU1hdGguUEkgKiAwLjksIC1NYXRoLlBJICogMC4xOCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI0MCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiZXhwb3J0IHR5cGUgU2NvcGVNb2RlID0gJ2lkbGUnIHwgJ3N0ZXBwaW5nJyB8ICdjeWNsZScgfCAndGVybWluYXRlZCcgfCAnc2NyYW1ibGVkJyB8ICdvdmVybG9hZCc7XG5cbmV4cG9ydCBjbGFzcyBPc2NpbGxvc2NvcGVSZW5kZXJlciB7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDYwMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA5NjtcbiAgcHJpdmF0ZSBwaGFzZSA9IDA7XG4gIHByaXZhdGUgbW9kZTogU2NvcGVNb2RlID0gJ2lkbGUnO1xuICBwcml2YXRlIHB1bHNlRW5lcmd5ID0gMDtcbiAgcHJpdmF0ZSBzY3JhbWJsZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0dW5lQ2xhcml0eSA9IDA7IC8vIDAgPSBoZWF2eSBzdGF0aWMsIDEgPSBwdXJlIGNhcnJpZXIgKHVzZWQgaW4gb3ZlcmxvYWQpXG4gIHByaXZhdGUgaGFybW9uaWNQZXJpb2QgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBvc2NpbGxvc2NvcGUnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDIwMCwgTWF0aC5yb3VuZChyZWN0LndpZHRoIHx8IDYwMCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCg1NiwgTWF0aC5yb3VuZChyZWN0LmhlaWdodCB8fCA4OCkpO1xuICAgIHRoaXMud2lkdGggPSB3O1xuICAgIHRoaXMuaGVpZ2h0ID0gaDtcbiAgICBpZiAodGhpcy5jYW52YXMud2lkdGggIT09IE1hdGgucm91bmQodyAqIGRwcikgfHwgdGhpcy5jYW52YXMuaGVpZ2h0ICE9PSBNYXRoLnJvdW5kKGggKiBkcHIpKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKGggKiBkcHIpO1xuICAgIH1cbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgc2V0TW9kZShtb2RlOiBTY29wZU1vZGUsIGhhcm1vbmljUGVyaW9kID0gMSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5oYXJtb25pY1BlcmlvZCA9IE1hdGgubWF4KDEsIGhhcm1vbmljUGVyaW9kKTtcbiAgfVxuXG4gIHRyaWdnZXJTdGVwUHVsc2UoKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZUVuZXJneSA9IDEuMDtcbiAgfVxuXG4gIHRyaWdnZXJTY3JhbWJsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmFtYmxlVGltZXIgPSAwLjc1O1xuICAgIHRoaXMucHVsc2VFbmVyZ3kgPSAxLjA7XG4gIH1cblxuICBzZXRUdW5lQ2xhcml0eShjbGFyaXR5MDE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudHVuZUNsYXJpdHkgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBjbGFyaXR5MDEpKTtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSArPSBkdCAqICh0aGlzLm1vZGUgPT09ICdjeWNsZScgPyA0LjQgOiAyLjgpO1xuICAgIGlmICh0aGlzLnB1bHNlRW5lcmd5ID4gMCkge1xuICAgICAgdGhpcy5wdWxzZUVuZXJneSA9IE1hdGgubWF4KDAsIHRoaXMucHVsc2VFbmVyZ3kgLSBkdCAqIDIuNik7XG4gICAgfVxuICAgIGlmICh0aGlzLnNjcmFtYmxlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnNjcmFtYmxlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnNjcmFtYmxlVGltZXIgLSBkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG4gICAgY29uc3QgbWlkWSA9IGggKiAwLjU7XG5cbiAgICAvLyBEZWVwIENSVCBwaG9zcGhvciBiYWNraW5nXG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwNzEzMGQnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyMwYjFlMTQnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDYxMTBiJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBHcmF0aWN1bGUgZ3JpZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzgsIDIyNCwgMTM4LCAwLjEyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgY29scyA9IDEyO1xuICAgIGNvbnN0IHJvd3MgPSA0O1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgY29sczsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gTWF0aC5yb3VuZCgodyAvIGNvbHMpICogaSkgKyAwLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaiA9IDE7IGogPCByb3dzOyBqKyspIHtcbiAgICAgIGNvbnN0IHkgPSBNYXRoLnJvdW5kKChoIC8gcm93cykgKiBqKSArIDAuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICAvLyBDZW50ZXIgYXhpcyBoYWlybGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDExMCwgMjU1LCAxNjgsIDAuMjIpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBtaWRZKTtcbiAgICBjdHgubGluZVRvKHcsIG1pZFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY29uc3QgaXNTdGF0aWMgPSB0aGlzLnNjcmFtYmxlVGltZXIgPiAwIHx8IHRoaXMubW9kZSA9PT0gJ3NjcmFtYmxlZCc7XG4gICAgY29uc3QgaXNPdmVybG9hZCA9IHRoaXMubW9kZSA9PT0gJ292ZXJsb2FkJztcbiAgICBjb25zdCBub2lzZUZhY3RvciA9IGlzT3ZlcmxvYWRcbiAgICAgID8gMSAtIHRoaXMudHVuZUNsYXJpdHkgKiAwLjkyXG4gICAgICA6IGlzU3RhdGljXG4gICAgICAgID8gMC45NVxuICAgICAgICA6IHRoaXMubW9kZSA9PT0gJ3Rlcm1pbmF0ZWQnXG4gICAgICAgICAgPyAwLjAyXG4gICAgICAgICAgOiAwLjA4O1xuXG4gICAgY29uc3Qgc3Ryb2tlQ29sb3IgPSBpc1N0YXRpY1xuICAgICAgPyAnI2ZmNmI0YSdcbiAgICAgIDogaXNPdmVybG9hZFxuICAgICAgICA/IHRoaXMudHVuZUNsYXJpdHkgPiAwLjg1XG4gICAgICAgICAgPyAnIzZiZmZhOCdcbiAgICAgICAgICA6ICcjZmZiMzQ3J1xuICAgICAgICA6IHRoaXMubW9kZSA9PT0gJ2N5Y2xlJ1xuICAgICAgICAgID8gJyM3ZGZmYjInXG4gICAgICAgICAgOiAnIzQ5ZjI4ZSc7XG5cbiAgICBjb25zdCBnbG93Q29sb3IgPSBpc1N0YXRpY1xuICAgICAgPyAncmdiYSgyNTUsIDkyLCA2NCwgMC43KSdcbiAgICAgIDogaXNPdmVybG9hZCAmJiB0aGlzLnR1bmVDbGFyaXR5IDw9IDAuODVcbiAgICAgICAgPyAncmdiYSgyNTUsIDE3OSwgNzEsIDAuNjUpJ1xuICAgICAgICA6ICdyZ2JhKDczLCAyNDIsIDE0MiwgMC42NSknO1xuXG4gICAgY29uc3QgYmFzZUFtcCA9XG4gICAgICB0aGlzLm1vZGUgPT09ICd0ZXJtaW5hdGVkJ1xuICAgICAgICA/IGggKiAwLjA2XG4gICAgICAgIDogdGhpcy5tb2RlID09PSAnY3ljbGUnXG4gICAgICAgICAgPyBoICogMC4zXG4gICAgICAgICAgOiBoICogKDAuMTggKyB0aGlzLnB1bHNlRW5lcmd5ICogMC4xNik7XG5cbiAgICBjb25zdCBmcmVxID1cbiAgICAgIHRoaXMubW9kZSA9PT0gJ2N5Y2xlJ1xuICAgICAgICA/IDAuMDMyICsgTWF0aC5taW4odGhpcy5oYXJtb25pY1BlcmlvZCwgNikgKiAwLjAwNlxuICAgICAgICA6IDAuMDI2O1xuXG4gICAgLy8gRHJhdyBvdXRlciBwaG9zcGhvciBnbG93ICsgY3Jpc3AgaW5uZXIgYmVhbVxuICAgIGNvbnN0IGRyYXdUcmFjZSA9IChsaW5lV2lkdGg6IG51bWJlciwgYWxwaGE6IG51bWJlcikgPT4ge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IHN0ZXBQeCA9IDM7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IHN0ZXBQeCkge1xuICAgICAgICBjb25zdCB0ID0geCAqIGZyZXEgKyB0aGlzLnBoYXNlO1xuICAgICAgICBsZXQgeU9mZnNldCA9IE1hdGguc2luKHQpICogYmFzZUFtcDtcblxuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnY3ljbGUnKSB7XG4gICAgICAgICAgeU9mZnNldCArPSBNYXRoLnNpbih0ICogMi4wICsgMC42KSAqIChiYXNlQW1wICogMC4zNSk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAndGVybWluYXRlZCcpIHtcbiAgICAgICAgICBjb25zdCBkZWNheSA9IE1hdGguZXhwKC14IC8gKHcgKiAwLjQ1KSk7XG4gICAgICAgICAgeU9mZnNldCA9IE1hdGguc2luKHQgKiAxLjQpICogKGggKiAwLjI0ICogZGVjYXkpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMucHVsc2VFbmVyZ3kgPiAwLjA1KSB7XG4gICAgICAgICAgY29uc3QgZW52ZWxvcGUgPSBNYXRoLmV4cCgtTWF0aC5wb3coKHggLSB3ICogMC41KSAvICh3ICogMC4yMiksIDIpKTtcbiAgICAgICAgICB5T2Zmc2V0ICs9IE1hdGguc2luKHQgKiAzLjUpICogKGggKiAwLjIyICogdGhpcy5wdWxzZUVuZXJneSAqIGVudmVsb3BlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChub2lzZUZhY3RvciA+IDAuMDUpIHtcbiAgICAgICAgICAvLyBEZXRlcm1pbmlzdGljLWlzaCBoYXNoIGppdHRlciB1c2luZyBwaGFzZSBzbyBpdCBsb29rcyBsaWtlIGxpdmUgUkYgc3RhdGljXG4gICAgICAgICAgY29uc3Qgaml0dGVyID1cbiAgICAgICAgICAgIE1hdGguc2luKHggKiAxMi45ODk4ICsgdGhpcy5waGFzZSAqIDM3LjMpICpcbiAgICAgICAgICAgIE1hdGguY29zKHggKiA0LjE0MTQgLSB0aGlzLnBoYXNlICogMTkuNyk7XG4gICAgICAgICAgeU9mZnNldCA9XG4gICAgICAgICAgICB5T2Zmc2V0ICogKDEgLSBub2lzZUZhY3RvciAqIDAuNikgKyBqaXR0ZXIgKiAoaCAqIDAuMzggKiBub2lzZUZhY3Rvcik7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB5ID0gTWF0aC5tYXgoNSwgTWF0aC5taW4oaCAtIDUsIG1pZFkgKyB5T2Zmc2V0KSk7XG4gICAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2VDb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGxpbmVXaWR0aDtcbiAgICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBpZiAobGluZVdpZHRoID4gMi41KSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGdsb3dDb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfTtcblxuICAgIGRyYXdUcmFjZSg0LjUsIDAuMzIpO1xuICAgIGRyYXdUcmFjZSgyLjAsIDAuOTYpO1xuXG4gICAgLy8gU3VidGxlIENSVCBzY2FubGluZXNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMCwgMCwgMCwgMC4xNiknO1xuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgaDsgeSArPSAzKSB7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgeSwgdywgMSk7XG4gICAgfVxuXG4gICAgLy8gVmlnbmV0dGUgZWRnZSBzaGFkb3dcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNSwgdyAqIDAuMjgsIHcgKiAwLjUsIGggKiAwLjUsIHcgKiAwLjYyKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDAsMCwwLDApJyk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwLjQyKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICB9XG59XG4iLCAiZXhwb3J0IGNsYXNzIEZyZXF1ZW5jeVR1bmluZ0RpYWwge1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgc2l6ZSA9IDE2NDtcblxuICBwdWJsaWMgY3VycmVudEZyZXEgPSA1MDtcbiAgcHVibGljIHRhcmdldEZyZXEgPSA3MjtcbiAgcHVibGljIHJlYWRvbmx5IG1pbkZyZXEgPSA0MDtcbiAgcHVibGljIHJlYWRvbmx5IG1heEZyZXEgPSAxMDA7XG4gIHB1YmxpYyByZWFkb25seSBsb2NrVG9sZXJhbmNlID0gMy4yO1xuXG4gIHB1YmxpYyBsb2NrUHJvZ3Jlc3MgPSAwOyAvLyAwLi4xXG4gIHByaXZhdGUgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclggPSAwO1xuICBwcml2YXRlIHJlYWRvbmx5IG9uQ2hhbmdlOiAoZnJlcTogbnVtYmVyLCBwcm94aW1pdHkwMTogbnVtYmVyKSA9PiB2b2lkO1xuICBwcml2YXRlIHJlYWRvbmx5IG9uTG9ja2VkOiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIGFjdGl2ZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gICAgb25DaGFuZ2U6IChmcmVxOiBudW1iZXIsIHByb3hpbWl0eTAxOiBudW1iZXIpID0+IHZvaWQsXG4gICAgb25Mb2NrZWQ6ICgpID0+IHZvaWQsXG4gICkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIHR1bmluZyBkaWFsJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMub25DaGFuZ2UgPSBvbkNoYW5nZTtcbiAgICB0aGlzLm9uTG9ja2VkID0gb25Mb2NrZWQ7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcyA9IE1hdGgubWF4KDEzMiwgTWF0aC5yb3VuZChNYXRoLm1pbihyZWN0LndpZHRoIHx8IDE2NCwgcmVjdC5oZWlnaHQgfHwgMTY0KSkpO1xuICAgIHRoaXMuc2l6ZSA9IHM7XG4gICAgaWYgKHRoaXMuY2FudmFzLndpZHRoICE9PSBNYXRoLnJvdW5kKHMgKiBkcHIpIHx8IHRoaXMuY2FudmFzLmhlaWdodCAhPT0gTWF0aC5yb3VuZChzICogZHByKSkge1xuICAgICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHMgKiBkcHIpO1xuICAgICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChzICogZHByKTtcbiAgICB9XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIGFjdGl2YXRlKHRhcmdldEZyZXE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnRhcmdldEZyZXEgPSBNYXRoLm1heCh0aGlzLm1pbkZyZXEgKyA2LCBNYXRoLm1pbih0aGlzLm1heEZyZXEgLSA2LCB0YXJnZXRGcmVxKSk7XG4gICAgLy8gU3RhcnQgZmFyIGF3YXkgZnJvbSB0YXJnZXQgc28gcGxheWVyIG11c3QgYWN0aXZlbHkgcmV0dW5lXG4gICAgdGhpcy5jdXJyZW50RnJlcSA9IHRoaXMudGFyZ2V0RnJlcSA+IDcwID8gNDYgOiA5MjtcbiAgICB0aGlzLmxvY2tQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5vbkNoYW5nZSh0aGlzLmN1cnJlbnRGcmVxLCB0aGlzLmdldFByb3hpbWl0eTAxKCkpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBkZWFjdGl2YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMubG9ja1Byb2dyZXNzID0gMDtcbiAgfVxuXG4gIHNldEZyZXEoZnJlcTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KHRoaXMubWluRnJlcSwgTWF0aC5taW4odGhpcy5tYXhGcmVxLCBmcmVxKSk7XG4gICAgaWYgKE1hdGguYWJzKGNsYW1wZWQgLSB0aGlzLmN1cnJlbnRGcmVxKSA+IDAuMDEpIHtcbiAgICAgIHRoaXMuY3VycmVudEZyZXEgPSBjbGFtcGVkO1xuICAgICAgdGhpcy5vbkNoYW5nZSh0aGlzLmN1cnJlbnRGcmVxLCB0aGlzLmdldFByb3hpbWl0eTAxKCkpO1xuICAgIH1cbiAgfVxuXG4gIG51ZGdlKGRlbHRhRnJlcTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuc2V0RnJlcSh0aGlzLmN1cnJlbnRGcmVxICsgZGVsdGFGcmVxKTtcbiAgfVxuXG4gIGdldFByb3hpbWl0eTAxKCk6IG51bWJlciB7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKHRoaXMuY3VycmVudEZyZXEgLSB0aGlzLnRhcmdldEZyZXEpO1xuICAgIHJldHVybiBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAxIC0gZGlzdCAvIDI4KSk7XG4gIH1cblxuICBpc0luVGFyZ2V0QmFuZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gTWF0aC5hYnModGhpcy5jdXJyZW50RnJlcSAtIHRoaXMudGFyZ2V0RnJlcSkgPD0gdGhpcy5sb2NrVG9sZXJhbmNlO1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5pc0luVGFyZ2V0QmFuZCgpKSB7XG4gICAgICB0aGlzLmxvY2tQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMubG9ja1Byb2dyZXNzICsgZHQgKiAyLjEpO1xuICAgICAgaWYgKHRoaXMubG9ja1Byb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLm9uTG9ja2VkKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9ja1Byb2dyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5sb2NrUHJvZ3Jlc3MgLSBkdCAqIDEuNCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgdXBkYXRlRnJvbVBvaW50ZXIgPSAoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIsIGlzU3RhcnQ6IGJvb2xlYW4pID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmUpIHJldHVybjtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IGN4ID0gcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNTtcbiAgICAgIGNvbnN0IGN5ID0gcmVjdC50b3AgKyByZWN0LmhlaWdodCAqIDAuNTtcbiAgICAgIGNvbnN0IGR4ID0gY2xpZW50WCAtIGN4O1xuICAgICAgY29uc3QgZHkgPSBjbGllbnRZIC0gY3k7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuXG4gICAgICBpZiAoZGlzdCA+IHJlY3Qud2lkdGggKiAwLjE0KSB7XG4gICAgICAgIC8vIEFuZ2xlLWJhc2VkIGRpcmVjdCByb3RhcnkgY29udHJvbCAoLTIuMzUgcmFkIHRvICswLjc4IHJhZCAtPiBtaW5GcmVxLi5tYXhGcmVxKVxuICAgICAgICBsZXQgYSA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgICAgLy8gTm9ybWFsaXplIGFuZ2xlIGFyb3VuZCB0b3AgYXJjICgtUEkqMS4yNSB0byArUEkqMC4yNSlcbiAgICAgICAgaWYgKGEgPiBNYXRoLlBJICogMC41KSBhIC09IE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCBzdGFydEEgPSAtTWF0aC5QSSAqIDEuMjU7XG4gICAgICAgIGNvbnN0IGVuZEEgPSBNYXRoLlBJICogMC4yNTtcbiAgICAgICAgY29uc3QgdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChhIC0gc3RhcnRBKSAvIChlbmRBIC0gc3RhcnRBKSkpO1xuICAgICAgICB0aGlzLnNldEZyZXEodGhpcy5taW5GcmVxICsgdCAqICh0aGlzLm1heEZyZXEgLSB0aGlzLm1pbkZyZXEpKTtcbiAgICAgIH0gZWxzZSBpZiAoIWlzU3RhcnQpIHtcbiAgICAgICAgY29uc3QgZGVsdGEgPSAoY2xpZW50WCAtIHRoaXMubGFzdFBvaW50ZXJYKSAqIDAuMzU7XG4gICAgICAgIHRoaXMuc2V0RnJlcSh0aGlzLmN1cnJlbnRGcmVxICsgZGVsdGEpO1xuICAgICAgfVxuICAgICAgdGhpcy5sYXN0UG9pbnRlclggPSBjbGllbnRYO1xuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYWN0aXZlKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIHVwZGF0ZUZyb21Qb2ludGVyKGUuY2xpZW50WCwgZS5jbGllbnRZLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZyB8fCAhdGhpcy5hY3RpdmUpIHJldHVybjtcbiAgICAgIHVwZGF0ZUZyb21Qb2ludGVyKGUuY2xpZW50WCwgZS5jbGllbnRZLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmREcmFnID0gKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgIH07XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBmcmVxVG9BbmdsZShmcmVxOiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHQgPSAoZnJlcSAtIHRoaXMubWluRnJlcSkgLyAodGhpcy5tYXhGcmVxIC0gdGhpcy5taW5GcmVxKTtcbiAgICBjb25zdCBzdGFydEEgPSAtTWF0aC5QSSAqIDEuMjU7XG4gICAgY29uc3QgZW5kQSA9IE1hdGguUEkgKiAwLjI1O1xuICAgIHJldHVybiBzdGFydEEgKyB0ICogKGVuZEEgLSBzdGFydEEpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgcyA9IHRoaXMuc2l6ZTtcbiAgICBjb25zdCBjeCA9IHMgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBzICogMC41MjtcbiAgICBjb25zdCBvdXRlclIgPSBzICogMC40NDtcbiAgICBjb25zdCBrbm9iUiA9IHMgKiAwLjI3O1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBzLCBzKTtcblxuICAgIC8vIE91dGVyIHJlY2Vzc2VkIHRyYWNrXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBvdXRlclIsIC1NYXRoLlBJICogMS4yNSwgTWF0aC5QSSAqIDAuMjUpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIwLCAxNiwgMTIsIDAuODUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTA7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdsb3dpbmcgZ3JlZW4gdGFyZ2V0IGJhbmQgYXJjXG4gICAgY29uc3QgYmFuZFN0YXJ0ID0gdGhpcy5mcmVxVG9BbmdsZSh0aGlzLnRhcmdldEZyZXEgLSB0aGlzLmxvY2tUb2xlcmFuY2UpO1xuICAgIGNvbnN0IGJhbmRFbmQgPSB0aGlzLmZyZXFUb0FuZ2xlKHRoaXMudGFyZ2V0RnJlcSArIHRoaXMubG9ja1RvbGVyYW5jZSk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIG91dGVyUiwgYmFuZFN0YXJ0LCBiYW5kRW5kKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLmlzSW5UYXJnZXRCYW5kKCkgPyAnIzZiZmZhOCcgOiAnIzMyYzg3Mic7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoNzMsIDI0MiwgMTQyLCAwLjgpJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IHRoaXMuaXNJblRhcmdldEJhbmQoKSA/IDE0IDogNjtcbiAgICBjdHgubGluZVdpZHRoID0gMTA7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gTG9jayBwcm9ncmVzcyBhcmMgYXJvdW5kIGtub2JcbiAgICBpZiAodGhpcy5sb2NrUHJvZ3Jlc3MgPiAwLjAxKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIGtub2JSICsgNywgLU1hdGguUEkgKiAwLjUsIC1NYXRoLlBJICogMC41ICsgdGhpcy5sb2NrUHJvZ3Jlc3MgKiBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzdkZmZiMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDEyNSwgMjU1LCAxNzgsIDAuOCknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBLbnVybGVkIGJha2VsaXRlICYgYnJhc3Mgcm90YXJ5IGtub2JcbiAgICBjb25zdCBrbm9iR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCAtIGtub2JSICogMC4zLCBjeSAtIGtub2JSICogMC4zLCA0LCBjeCwgY3ksIGtub2JSKTtcbiAgICBrbm9iR3JhZC5hZGRDb2xvclN0b3AoMCwgJyM1YTRhMzYnKTtcbiAgICBrbm9iR3JhZC5hZGRDb2xvclN0b3AoMC42LCAnIzI2MWUxNicpO1xuICAgIGtub2JHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzEyMGQwOScpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwga25vYlIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0ga25vYkdyYWQ7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2M4OWQ1NCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBQb2ludGVyIGluZGljYXRvciBvbiBrbm9iICsgb3V0ZXIgbmVlZGxlXG4gICAgY29uc3QgY3VyQSA9IHRoaXMuZnJlcVRvQW5nbGUodGhpcy5jdXJyZW50RnJlcSk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLmlzSW5UYXJnZXRCYW5kKCkgPyAnIzdkZmZiMicgOiAnI2YyYjg1Nyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3ggKyBNYXRoLmNvcyhjdXJBKSAqIChrbm9iUiAqIDAuMzUpLCBjeSArIE1hdGguc2luKGN1ckEpICogKGtub2JSICogMC4zNSkpO1xuICAgIGN0eC5saW5lVG8oY3ggKyBNYXRoLmNvcyhjdXJBKSAqIChvdXRlclIgKyA0KSwgY3kgKyBNYXRoLnNpbihjdXJBKSAqIChvdXRlclIgKyA0KSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBGcmVxdWVuY3kgcmVhZG91dCBhdCBib3R0b21cbiAgICBjdHguZmlsbFN0eWxlID0gdGhpcy5pc0luVGFyZ2V0QmFuZCgpID8gJyM3ZGZmYjInIDogJyNmMmQzOTgnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHMgKiAwLjA5NSkpfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGAke3RoaXMuY3VycmVudEZyZXEudG9GaXhlZCgxKX0gTUh6YCwgY3gsIGN5ICsgb3V0ZXJSICogMC44Mik7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgVGVsZWdyYXBoQXVkaW8gfSBmcm9tICcuL2F1ZGlvL3N5bnRoQXVkaW8nO1xuaW1wb3J0IHtcbiAgY29tcHV0ZU5leHREaXZpc2lvblN0ZXAsXG4gIHZhbGlkYXRlVmluY3VsdW1TZWxlY3Rpb24sXG59IGZyb20gJy4vbWF0aC9sb25nRGl2aXNpb24nO1xuaW1wb3J0IHsgYnVpbGRTaGlmdFNpZ25hbHMsIGdldFNoaWZ0VGl0bGUgfSBmcm9tICcuL21hdGgvc2hpZnRzJztcbmltcG9ydCB0eXBlIHtcbiAgRGl2aXNpb25TdGVwLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTGVkZ2VyRW50cnksXG4gIFNhdmVEYXRhLFxuICBTaWduYWxEZWYsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQnJhc3NOZWVkbGVHYXVnZSB9IGZyb20gJy4vdmlzdWFscy9uZWVkbGVHYXVnZSc7XG5pbXBvcnQgeyBPc2NpbGxvc2NvcGVSZW5kZXJlciB9IGZyb20gJy4vdmlzdWFscy9vc2NpbGxvc2NvcGUnO1xuaW1wb3J0IHsgRnJlcXVlbmN5VHVuaW5nRGlhbCB9IGZyb20gJy4vdmlzdWFscy90dW5pbmdEaWFsJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U2hpZnQ6IDEsXG4gIHRvdGFsRGVjb2RlZDogMCxcbn07XG5cbmNvbnN0IE1BWF9TVEFCSUxJVFkgPSAzO1xuY29uc3QgTUFYX0VYVFJBX1NURVBTX0FGVEVSX0NZQ0xFID0gMztcblxuY2xhc3MgRGVjaW1hbFNpZ25hbERlY29kZXJBcHAge1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvID0gbmV3IFRlbGVncmFwaEF1ZGlvKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2NvcGU6IE9zY2lsbG9zY29wZVJlbmRlcmVyO1xuICBwcml2YXRlIHJlYWRvbmx5IGdhdWdlOiBCcmFzc05lZWRsZUdhdWdlO1xuICBwcml2YXRlIHJlYWRvbmx5IGRpYWw6IEZyZXF1ZW5jeVR1bmluZ0RpYWw7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSByZWFkb25seSBzaGVsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXRpb24tc2hlbGwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2hpZnRCYWRnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoaWZ0LWJhZGdlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YWJpbGl0eUJhcnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFiaWxpdHktYmFycycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdHJlYWtFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHJlYWstY291bnRlcicpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Njb3JlLWNvdW50ZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG11dGVMYWJlbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtbGFiZWwnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBjYWxsc2lnbkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbGxzaWduLXRhZycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBmcmVxRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZnJlcS10YWcnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZnJhY3Rpb25FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmcmFjdGlvbi1kaXNwbGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXR1c0Jhbm5lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1iYW5uZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmliYm9uRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVjaW1hbC1yaWJib24nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2xlYXJCYXJCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItYmFyLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJpYmJvbkhpbnRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyaWJib24taGludCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IGluaXRpYWxSZW1DaGlwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5pdGlhbC1yZW0tY2hpcCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBpbml0aWFsUmVtVmFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5pdGlhbC1yZW0tdmFsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGRpdmlzaW9uU3RlcHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXZpc2lvbi1zdGVwcycpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHN0ZXBCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0ZXJtQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rlcm0tYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbG9ja0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZ2F1Z2VTdGF0dXNUYWdFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYXVnZS1zdGF0dXMtdGFnJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGxlZGdlckNvdW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVkZ2VyLWNvdW50JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGxlZGdlclRhcGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWRnZXItdGFwZScpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlT3ZlcmxheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVIaWdoc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1oaWdoc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBvdmVybG9hZE92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybG9hZC1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGRpYWxUYXJnZXRWYWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWFsLXRhcmdldC12YWwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgZGlhbExvY2tGaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlhbC1sb2NrLWZpbGwnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBzaGlmdE92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaGlmdC1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHNoaWZ0Q29tcGxldGVUaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoaWZ0LWNvbXBsZXRlLXRpdGxlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHNoaWZ0Q29tcGxldGVDb3B5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpZnQtY29tcGxldGUtY29weScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzaGlmdFN0YXRTY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoaWZ0LXN0YXQtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2hpZnRTdGF0U3RyZWFrRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpZnQtc3RhdC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2hpZnRTdGF0QmVzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoaWZ0LXN0YXQtYmVzdCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBuZXh0U2hpZnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmV4dC1zaGlmdC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBiZXN0U2hpZnQgPSAxO1xuICBwcml2YXRlIHRvdGFsRGVjb2RlZCA9IDA7XG4gIHByaXZhdGUgc3RhYmlsaXR5ID0gTUFYX1NUQUJJTElUWTtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIHNoaWZ0ID0gMTtcbiAgcHJpdmF0ZSBzaWduYWxJbmRleCA9IDA7XG4gIHByaXZhdGUgc2hpZnRTaWduYWxzOiBTaWduYWxEZWZbXSA9IFtdO1xuICBwcml2YXRlIHN0ZXBzOiBEaXZpc2lvblN0ZXBbXSA9IFtdO1xuICBwcml2YXRlIGxlZGdlcjogTGVkZ2VyRW50cnlbXSA9IFtdO1xuXG4gIHByaXZhdGUgY3ljbGVEZXRlY3RlZCA9IGZhbHNlO1xuICBwcml2YXRlIGN5Y2xlTWF0Y2hTb3VyY2VJbmRleCA9IC0xOyAvLyAtMSBub25lLCAwID0gaW5pdGlhbFJlbSwgb3Igc3RlcCBpbmRleCB3aG9zZSBpbmNvbWluZ1JlbWFpbmRlciBtYXRjaGVkXG4gIHByaXZhdGUgY3ljbGVNYXRjaFN0ZXBJbmRleCA9IC0xO1xuICBwcml2YXRlIHRlcm1pbmF0ZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHZpbmN1bHVtU3RhcnQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHZpbmN1bHVtRW5kOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnQW5jaG9yRGlnaXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdSaWJib24gPSBmYWxzZTtcblxuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUga2V5c0hlbGQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBzaWduYWxUcmFuc2l0aW9uVGltZXIgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdOZXh0U2lnbmFsID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3Qgc2NvcGVDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NvcGUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgY29uc3QgZ2F1Z2VDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2F1Z2UtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgY29uc3QgZGlhbENhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWFsLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuXG4gICAgdGhpcy5zY29wZSA9IG5ldyBPc2NpbGxvc2NvcGVSZW5kZXJlcihzY29wZUNhbnZhcyk7XG4gICAgdGhpcy5nYXVnZSA9IG5ldyBCcmFzc05lZWRsZUdhdWdlKGdhdWdlQ2FudmFzKTtcbiAgICB0aGlzLmRpYWwgPSBuZXcgRnJlcXVlbmN5VHVuaW5nRGlhbChcbiAgICAgIGRpYWxDYW52YXMsXG4gICAgICAoX2ZyZXEsIHByb3hpbWl0eSkgPT4ge1xuICAgICAgICB0aGlzLnNjb3BlLnNldFR1bmVDbGFyaXR5KHByb3hpbWl0eSk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheURpYWxUaWNrKHByb3hpbWl0eSk7XG4gICAgICB9LFxuICAgICAgKCkgPT4gdGhpcy5vbk92ZXJsb2FkQ2xlYXJlZCgpLFxuICAgICk7XG5cbiAgICB0aGlzLnNoaWZ0U2lnbmFscyA9IGJ1aWxkU2hpZnRTaWduYWxzKHRoaXMuc2hpZnQpO1xuICAgIHRoaXMubG9hZEN1cnJlbnRTaWduYWwoKTtcbiAgICB0aGlzLmJpbmRVSSgpO1xuICAgIHRoaXMudXBkYXRlVG91Y2hDb3B5KCk7XG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdkZWNpbWFsX3NpZ25hbF9kZWNvZGVyX3NhdmUnLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gcmF3LmhpZ2hTY29yZSA6IDA7XG4gICAgICB0aGlzLmJlc3RTaGlmdCA9IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNoaWZ0KSA/IE1hdGgubWF4KDEsIHJhdy5iZXN0U2hpZnQpIDogMTtcbiAgICAgIHRoaXMudG90YWxEZWNvZGVkID0gTnVtYmVyLmlzRmluaXRlKHJhdy50b3RhbERlY29kZWQpID8gcmF3LnRvdGFsRGVjb2RlZCA6IDA7XG4gICAgfVxuICAgIHRoaXMucmVmcmVzaFRpdGxlSGlnaHNjb3JlKCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgZGVjaW1hbF9zaWduYWxfZGVjb2Rlcl9zYXZlOiB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgICBiZXN0U2hpZnQ6IE1hdGgubWF4KHRoaXMuYmVzdFNoaWZ0LCB0aGlzLnNoaWZ0KSxcbiAgICAgICAgICB0b3RhbERlY29kZWQ6IHRoaXMudG90YWxEZWNvZGVkLFxuICAgICAgICB9LFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuYmVzdFNoaWZ0ID0gTWF0aC5tYXgodGhpcy5iZXN0U2hpZnQsIHRoaXMuc2hpZnQpO1xuICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVEYXRhPignZGVjaW1hbF9zaWduYWxfZGVjb2Rlcl9zYXZlJywge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBiZXN0U2hpZnQ6IHRoaXMuYmVzdFNoaWZ0LFxuICAgICAgdG90YWxEZWNvZGVkOiB0aGlzLnRvdGFsRGVjb2RlZCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFRpdGxlSGlnaHNjb3JlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVIaWdoc2NvcmVFbC50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke1N0cmluZyh0aGlzLmhpZ2hTY29yZSkucGFkU3RhcnQoNCwgJzAnKX0gXHUwMEI3IFNISUZUICR7dGhpcy5iZXN0U2hpZnR9YDtcbiAgICAgIHRoaXMudGl0bGVIaWdoc2NvcmVFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRvdWNoQ29weSgpOiB2b2lkIHtcbiAgICBpZiAod2luZG93Lm1hdGNoTWVkaWEgJiYgd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcykge1xuICAgICAgY29uc3QgZGlhbEhpbnQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcuZGlhbC1oaW50JykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKGRpYWxIaW50ICYmIGRpYWxIaW50LmRhdGFzZXQudG91Y2hDb3B5KSB7XG4gICAgICAgIGRpYWxIaW50LnRleHRDb250ZW50ID0gZGlhbEhpbnQuZGF0YXNldC50b3VjaENvcHk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kVUkoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYmVnaW5XYXRjaCgpKTtcbiAgICB0aGlzLm5leHRTaGlmdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWR2YW5jZVRvTmV4dFNoaWZ0KCkpO1xuXG4gICAgdGhpcy5zdGVwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGVwRGl2aXNpb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMudGVybUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3VibWl0VGVybWluYXRpbmcoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubG9ja0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3VibWl0UmVwZWF0aW5nKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNsZWFyQmFyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5jbGVhclZpbmN1bHVtKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5tdXRlTGFiZWxFbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIH0pO1xuXG4gICAgLy8gUG9pbnRlci11cCBnbG9iYWxseSBlbmRzIHJpYmJvbiBkcmFnIGNsZWFubHlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nUmliYm9uID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYWdBbmNob3JEaWdpdCA9IG51bGw7XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyLW1vdmUgb24gcmliYm9uIHN1cHBvcnRzIHRvdWNoIGRyYWdnaW5nIGFjcm9zcyBkaWdpdCBjZWxsc1xuICAgIHRoaXMucmliYm9uRWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdSaWJib24gfHwgdGhpcy5kcmFnQW5jaG9yRGlnaXQgPT09IG51bGwpIHJldHVybjtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZWxlbWVudEZyb21Qb2ludChlLmNsaWVudFgsIGUuY2xpZW50WSkgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgY29uc3QgY2VsbCA9IGVsPy5jbG9zZXN0KCcuZGlnaXQtY2VsbCcpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChjZWxsICYmIGNlbGwuZGF0YXNldC5kaWdpdEluZGV4ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGNlbGwuZGF0YXNldC5kaWdpdEluZGV4KTtcbiAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShpZHgpKSB7XG4gICAgICAgICAgdGhpcy5zZXRWaW5jdWx1bVJhbmdlKHRoaXMuZHJhZ0FuY2hvckRpZ2l0LCBpZHgsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLmtleXNIZWxkLmFkZChlLmNvZGUpO1xuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5iZWdpbldhdGNoKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdzaGlmdF9jb21wbGV0ZScpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U2hpZnQoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLm11dGVMYWJlbEVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3RlcERpdmlzaW9uKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5VCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3VibWl0VGVybWluYXRpbmcoKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlMJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5zdWJtaXRSZXBlYXRpbmcoKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdFc2NhcGUnIHx8IGUuY29kZSA9PT0gJ0JhY2tzcGFjZScpIHtcbiAgICAgICAgICB0aGlzLmNsZWFyVmluY3VsdW0oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICAgIHRoaXMua2V5c0hlbGQuZGVsZXRlKGUuY29kZSk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXNwb25zaXZlIHJlc2l6ZVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjb3BlLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5nYXVnZS5yZXNpemUoKTtcbiAgICAgIHRoaXMuZGlhbC5yZXNpemUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudFNpZ25hbCgpOiBTaWduYWxEZWYge1xuICAgIHJldHVybiB0aGlzLnNoaWZ0U2lnbmFsc1t0aGlzLnNpZ25hbEluZGV4XSA/PyB0aGlzLnNoaWZ0U2lnbmFsc1swXTtcbiAgfVxuXG4gIHByaXZhdGUgYmVnaW5XYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB0aGlzLm11dGVMYWJlbEVsLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgdGhpcy5zY29wZS5yZXNpemUoKTtcbiAgICB0aGlzLmdhdWdlLnJlc2l6ZSgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ3VycmVudFNpZ25hbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzaWcgPSB0aGlzLmdldEN1cnJlbnRTaWduYWwoKTtcbiAgICB0aGlzLnN0ZXBzID0gW107XG4gICAgdGhpcy5jeWNsZURldGVjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5jeWNsZU1hdGNoU291cmNlSW5kZXggPSAtMTtcbiAgICB0aGlzLmN5Y2xlTWF0Y2hTdGVwSW5kZXggPSAtMTtcbiAgICB0aGlzLnRlcm1pbmF0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnZpbmN1bHVtU3RhcnQgPSBudWxsO1xuICAgIHRoaXMudmluY3VsdW1FbmQgPSBudWxsO1xuICAgIHRoaXMucGVuZGluZ05leHRTaWduYWwgPSBmYWxzZTtcbiAgICB0aGlzLnNpZ25hbFRyYW5zaXRpb25UaW1lciA9IDA7XG5cbiAgICB0aGlzLnNjb3BlLnNldE1vZGUoJ2lkbGUnLCAxKTtcbiAgICB0aGlzLmdhdWdlLnNldFN0YXRlKCdzdGFuZGJ5Jyk7XG5cbiAgICB0aGlzLmNhbGxzaWduRWwudGV4dENvbnRlbnQgPSBzaWcuY2FsbHNpZ247XG4gICAgdGhpcy5mcmVxRWwudGV4dENvbnRlbnQgPSBgJHtzaWcuYmFuZE1oei50b0ZpeGVkKDEpfSBNSHpgO1xuICAgIHRoaXMuZnJhY3Rpb25FbC50ZXh0Q29udGVudCA9IGAke3NpZy5udW1lcmF0b3J9IC8gJHtzaWcuZGVub21pbmF0b3J9YDtcbiAgICB0aGlzLmluaXRpYWxSZW1WYWxFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzaWcuYW5hbHlzaXMuaW5pdGlhbFJlbWFpbmRlcik7XG4gICAgdGhpcy5pbml0aWFsUmVtQ2hpcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3JlbS1tYXRjaCcpO1xuXG4gICAgdGhpcy5zZXRTdGF0dXNCYW5uZXIoJ1NURVAgVE8gREVDT0RFJywgJ3N0YXR1cy1pZGxlJyk7XG4gICAgdGhpcy5zZXRHYXVnZVRhZygnU1RBTkRCWScsICcnKTtcbiAgICB0aGlzLnNldFJpYmJvbkhpbnQoJ1ByZXNzIFNURVAgdG8gY29tcHV0ZSBkZWNpbWFsIGRpZ2l0cy4gVGFwIG9yIGRyYWcgZGlnaXRzIHRvIHBsYWNlIHRoZSByZXBlYXQgYmFyLicsICcnKTtcblxuICAgIHRoaXMucmVuZGVyUmliYm9uKCk7XG4gICAgdGhpcy5yZW5kZXJEaXZpc2lvblN0ZXBzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcERpdmlzaW9uKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGVuZGluZ05leHRTaWduYWwpIHJldHVybjtcbiAgICBjb25zdCBzaWcgPSB0aGlzLmdldEN1cnJlbnRTaWduYWwoKTtcblxuICAgIGlmICh0aGlzLnRlcm1pbmF0ZWQpIHtcbiAgICAgIHRoaXMuc2V0UmliYm9uSGludCgnUmVtYWluZGVyIHJlYWNoZWQgMCEgUHJlc3MgVEVSTUlOQVRJTkcgdG8gcHVuY2ggdGhpcyBzaWduYWwuJywgJycpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG1heEFsbG93ZWRTdGVwcyA9IHNpZy5hbmFseXNpcy5pc1Rlcm1pbmF0aW5nXG4gICAgICA/IHNpZy5hbmFseXNpcy5taW5TdGVwc1RvUmVzb2x2ZVxuICAgICAgOiBNYXRoLm1pbigxMCwgc2lnLmFuYWx5c2lzLm1pblN0ZXBzVG9SZXNvbHZlICsgTUFYX0VYVFJBX1NURVBTX0FGVEVSX0NZQ0xFKTtcblxuICAgIGlmICh0aGlzLnN0ZXBzLmxlbmd0aCA+PSBtYXhBbGxvd2VkU3RlcHMpIHtcbiAgICAgIHRoaXMuc2V0UmliYm9uSGludCgnQ3ljbGUgYWxyZWFkeSB2aXNpYmxlIG9uIHJpYmJvbiEgRHJhZyB0aGUgcmVwZWF0IGJhciBvdmVyIHRoZSBzaG9ydGVzdCByZXBlYXRpbmcgYmxvY2suJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0ID0gY29tcHV0ZU5leHREaXZpc2lvblN0ZXAoc2lnLm51bWVyYXRvciwgc2lnLmRlbm9taW5hdG9yLCB0aGlzLnN0ZXBzKTtcbiAgICBpZiAoIW5leHQpIHJldHVybjtcblxuICAgIHRoaXMuc3RlcHMucHVzaChuZXh0KTtcbiAgICB0aGlzLnNjb3BlLnRyaWdnZXJTdGVwUHVsc2UoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTdGVwQ2xpY2sobmV4dC5kaWdpdCk7XG4gICAgdGhpcy5nYXVnZS5udWRnZVN0ZXAoKTtcblxuICAgIGlmIChuZXh0LmlzWmVybykge1xuICAgICAgdGhpcy50ZXJtaW5hdGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NvcGUuc2V0TW9kZSgndGVybWluYXRlZCcpO1xuICAgICAgdGhpcy5nYXVnZS5zZXRTdGF0ZSgndGVybWluYXRlZCcpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGVybWluYXRlQ2hpbWUoKTtcbiAgICAgIHRoaXMuc2V0U3RhdHVzQmFubmVyKCdURVJNSU5BVEVEIChSID0gMCknLCAnc3RhdHVzLXRlcm0nKTtcbiAgICAgIHRoaXMuc2V0R2F1Z2VUYWcoJ1pFUk8gRU5EJywgJ29rJyk7XG4gICAgICB0aGlzLnNldFJpYmJvbkhpbnQoJ1JlbWFpbmRlciBoaXQgMCEgUHJlc3MgVEVSTUlOQVRJTkcgdG8gcHVuY2ggdG8gdGhlIGJyYXNzIGxlZGdlci4nLCAnJyk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5jeWNsZURldGVjdGVkICYmIG5leHQubWF0Y2hlZFN0YXJ0SW5kZXggIT09IC0xKSB7XG4gICAgICB0aGlzLmN5Y2xlRGV0ZWN0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5jeWNsZU1hdGNoU291cmNlSW5kZXggPSBuZXh0Lm1hdGNoZWRTdGFydEluZGV4O1xuICAgICAgdGhpcy5jeWNsZU1hdGNoU3RlcEluZGV4ID0gbmV4dC5pbmRleDtcbiAgICAgIHRoaXMuc2NvcGUuc2V0TW9kZSgnY3ljbGUnLCBzaWcuYW5hbHlzaXMucmVwZWF0aW5nLmxlbmd0aCk7XG4gICAgICB0aGlzLmdhdWdlLnNldFN0YXRlKCdjeWNsZV9qdW1wJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlOZWVkbGVKdW1wKCk7XG4gICAgICB0aGlzLnNldFN0YXR1c0Jhbm5lcignTkVFRExFIEpVTVAgXHUyMDE0IENZQ0xFIScsICdzdGF0dXMtY3ljbGUnKTtcbiAgICAgIHRoaXMuc2V0R2F1Z2VUYWcoJ0NZQ0xFIScsICdhbGVydCcpO1xuICAgICAgdGhpcy5zZXRSaWJib25IaW50KFxuICAgICAgICBgUmVtYWluZGVyICR7bmV4dC5yZW1haW5kZXJ9IHJlcGVhdGVkISBQbGFjZSB0aGUgcmVwZWF0IGJhciBvdmVyIHRoZSByZWN1cnJpbmcgZGlnaXQocyksIHRoZW4gTE9DSy5gLFxuICAgICAgICAnd2FybicsXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMuY3ljbGVEZXRlY3RlZCkge1xuICAgICAgdGhpcy5zY29wZS5zZXRNb2RlKCdzdGVwcGluZycpO1xuICAgICAgdGhpcy5zZXRTdGF0dXNCYW5uZXIoYFNURVAgJHt0aGlzLnN0ZXBzLmxlbmd0aH0gXHUwMEI3IFIgPSAke25leHQucmVtYWluZGVyfWAsICdzdGF0dXMtaWRsZScpO1xuICAgICAgdGhpcy5zZXRHYXVnZVRhZygnU0NBTk5JTkcnLCAnJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJSaWJib24oKTtcbiAgICB0aGlzLnJlbmRlckRpdmlzaW9uU3RlcHMoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRWaW5jdWx1bVJhbmdlKGE6IG51bWJlciwgYjogbnVtYmVyLCBwbGF5U291bmQgPSB0cnVlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RlcHMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY29uc3Qgc3RhcnQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihhLCBiLCB0aGlzLnN0ZXBzLmxlbmd0aCAtIDEpKTtcbiAgICBjb25zdCBlbmQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNYXRoLm1heChhLCBiKSwgdGhpcy5zdGVwcy5sZW5ndGggLSAxKSk7XG5cbiAgICBjb25zdCBjaGFuZ2VkID0gdGhpcy52aW5jdWx1bVN0YXJ0ICE9PSBzdGFydCB8fCB0aGlzLnZpbmN1bHVtRW5kICE9PSBlbmQ7XG4gICAgdGhpcy52aW5jdWx1bVN0YXJ0ID0gc3RhcnQ7XG4gICAgdGhpcy52aW5jdWx1bUVuZCA9IGVuZDtcblxuICAgIGlmIChjaGFuZ2VkICYmIHBsYXlTb3VuZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmFyU25hcCgpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyUmliYm9uKCk7XG4gICAgdGhpcy51cGRhdGVWaW5jdWx1bVByZXZpZXdIaW50KCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVmluY3VsdW0oKTogdm9pZCB7XG4gICAgdGhpcy52aW5jdWx1bVN0YXJ0ID0gbnVsbDtcbiAgICB0aGlzLnZpbmN1bHVtRW5kID0gbnVsbDtcbiAgICB0aGlzLnJlbmRlclJpYmJvbigpO1xuICAgIHRoaXMuc2V0UmliYm9uSGludCgnUmVwZWF0IGJhciBjbGVhcmVkLiBUYXAgb3IgZHJhZyBhY3Jvc3MgdGhlIHJlcGVhdGluZyBkaWdpdHMuJywgJycpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWaW5jdWx1bVByZXZpZXdIaW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnZpbmN1bHVtU3RhcnQgPT09IG51bGwgfHwgdGhpcy52aW5jdWx1bUVuZCA9PT0gbnVsbCkgcmV0dXJuO1xuICAgIGNvbnN0IHNpZyA9IHRoaXMuZ2V0Q3VycmVudFNpZ25hbCgpO1xuICAgIGNvbnN0IGRpZ2l0cyA9IHRoaXMuc3RlcHMubWFwKChzKSA9PiBTdHJpbmcocy5kaWdpdCkpLmpvaW4oJycpO1xuICAgIGNvbnN0IHByZWZpeCA9IGRpZ2l0cy5zbGljZSgwLCB0aGlzLnZpbmN1bHVtU3RhcnQpO1xuICAgIGNvbnN0IGJsb2NrID0gZGlnaXRzLnNsaWNlKHRoaXMudmluY3VsdW1TdGFydCwgdGhpcy52aW5jdWx1bUVuZCArIDEpO1xuICAgIGNvbnN0IHByZXZpZXcgPSBgJHtzaWcuYW5hbHlzaXMuaW50ZWdlclBhcnR9LiR7cHJlZml4fSR7YmxvY2t9JHtibG9ja30ke2Jsb2NrLnNsaWNlKDAsIDIpfS4uLmA7XG4gICAgdGhpcy5zZXRSaWJib25IaW50KGBCQVIgUkVBRFM6ICR7cHJldmlld30gXHUyMDE0IFByZXNzIExPQ0sgUkVQRUFUIEJBUiB0byB0cmFuc21pdC5gLCAnd2FybicpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdFRlcm1pbmF0aW5nKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGVuZGluZ05leHRTaWduYWwpIHJldHVybjtcbiAgICBjb25zdCBzaWcgPSB0aGlzLmdldEN1cnJlbnRTaWduYWwoKTtcblxuICAgIGlmIChzaWcuYW5hbHlzaXMuaXNUZXJtaW5hdGluZyAmJiB0aGlzLnRlcm1pbmF0ZWQpIHtcbiAgICAgIHRoaXMub25TaWduYWxEZWNvZGVkKHNpZyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHNpZy5hbmFseXNpcy5pc1Rlcm1pbmF0aW5nICYmICF0aGlzLnRlcm1pbmF0ZWQpIHtcbiAgICAgIHRoaXMuc2V0UmliYm9uSGludCgnS2VlcCBzdGVwcGluZyB1bnRpbCB0aGUgcmVtYWluZGVyIHJlYWNoZXMgMCB0byB2ZXJpZnkgdGVybWluYXRpb24hJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBXcm9uZyB0YWc6IHNpZ25hbCBpcyBhY3R1YWxseSByZXBlYXRpbmchXG4gICAgdGhpcy50cmlnZ2VyU2NyYW1ibGUoJ1NDUkFNQkxFRCBcdTIwMTQgVEhJUyBTSUdOQUwgUkVQRUFUUyEgUExBQ0UgVEhFIFJFUEVBVCBCQVIuJyk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0UmVwZWF0aW5nKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGVuZGluZ05leHRTaWduYWwpIHJldHVybjtcbiAgICBpZiAodGhpcy52aW5jdWx1bVN0YXJ0ID09PSBudWxsIHx8IHRoaXMudmluY3VsdW1FbmQgPT09IG51bGwpIHtcbiAgICAgIHRoaXMuc2V0UmliYm9uSGludCgnU2VsZWN0IHRoZSByZXBlYXRpbmcgZGlnaXRzIG9uIHRoZSBkZWNpbWFsIHJpYmJvbiBmaXJzdCEnLCAnd2FybicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHNpZyA9IHRoaXMuZ2V0Q3VycmVudFNpZ25hbCgpO1xuICAgIGNvbnN0IHJlc3VsdCA9IHZhbGlkYXRlVmluY3VsdW1TZWxlY3Rpb24oXG4gICAgICBzaWcuYW5hbHlzaXMsXG4gICAgICB0aGlzLnN0ZXBzLFxuICAgICAgdGhpcy52aW5jdWx1bVN0YXJ0LFxuICAgICAgdGhpcy52aW5jdWx1bUVuZCxcbiAgICApO1xuXG4gICAgaWYgKHJlc3VsdC52YWxpZCkge1xuICAgICAgdGhpcy5vblNpZ25hbERlY29kZWQoc2lnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50cmlnZ2VyU2NyYW1ibGUocmVzdWx0LnJlYXNvbik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblNpZ25hbERlY29kZWQoc2lnOiBTaWduYWxEZWYpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgIHRoaXMudG90YWxEZWNvZGVkICs9IDE7XG4gICAgY29uc3QgYmFzZVB0cyA9IDEwMCArIHNpZy5zaGlmdCAqIDI1ICsgKHNpZy5hbmFseXNpcy5pc1Rlcm1pbmF0aW5nID8gMCA6IDQwKTtcbiAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDE1MCwgKHRoaXMuc3RyZWFrIC0gMSkgKiAyNSk7XG4gICAgY29uc3QgZWFybmVkID0gYmFzZVB0cyArIHN0cmVha0JvbnVzO1xuICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrZXJQdW5jaCgpO1xuICAgIHRoaXMuc2V0U3RhdHVzQmFubmVyKGBQVU5DSEVEICske2Vhcm5lZH1gLCAnc3RhdHVzLXRlcm0nKTtcbiAgICB0aGlzLnNldFJpYmJvbkhpbnQoJ1ZlcmlmaWVkISBQdW5jaGVkIG9udG8gYnJhc3MgbGVkZ2VyLicsICcnKTtcblxuICAgIC8vIEFkZCB0byBicmFzcyBsZWRnZXJcbiAgICBjb25zdCBlbnRyeTogTGVkZ2VyRW50cnkgPSB7XG4gICAgICBmcmFjdGlvbjogYCR7c2lnLm51bWVyYXRvcn0vJHtzaWcuZGVub21pbmF0b3J9YCxcbiAgICAgIGludGVnZXJQYXJ0OiBzaWcuYW5hbHlzaXMuaW50ZWdlclBhcnQsXG4gICAgICBub25SZXBlYXRpbmc6IHNpZy5hbmFseXNpcy5ub25SZXBlYXRpbmcsXG4gICAgICByZXBlYXRpbmc6IHNpZy5hbmFseXNpcy5yZXBlYXRpbmcsXG4gICAgICBpc1Rlcm1pbmF0aW5nOiBzaWcuYW5hbHlzaXMuaXNUZXJtaW5hdGluZyxcbiAgICAgIHBvaW50czogZWFybmVkLFxuICAgICAgc2hpZnQ6IHNpZy5zaGlmdCxcbiAgICAgIGNhbGxzaWduOiBzaWcuY2FsbHNpZ24sXG4gICAgfTtcbiAgICB0aGlzLmxlZGdlci51bnNoaWZ0KGVudHJ5KTtcbiAgICB0aGlzLnJlbmRlckxlZGdlcigpO1xuXG4gICAgLy8gQnJpZWYgYmVhdCBzbyBwbGF5ZXIgc2VlcyB0aGUgdmVyaWZpZWQgcHVuY2ggYmVmb3JlIGFkdmFuY2luZ1xuICAgIHRoaXMucGVuZGluZ05leHRTaWduYWwgPSB0cnVlO1xuICAgIHRoaXMuc2lnbmFsVHJhbnNpdGlvblRpbWVyID0gMC43MjtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclNjcmFtYmxlKG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmlsaXR5IC0gMSk7XG4gICAgdGhpcy5hdWRpby5wbGF5U3RhdGljU2NyYW1ibGUoKTtcbiAgICB0aGlzLnNjb3BlLnRyaWdnZXJTY3JhbWJsZSgpO1xuICAgIHRoaXMuc2V0U3RhdHVzQmFubmVyKCdTSUdOQUwgU0NSQU1CTEVEIScsICdzdGF0dXMtZXJyb3InKTtcbiAgICB0aGlzLnNldFJpYmJvbkhpbnQobWVzc2FnZSwgJ2VycicpO1xuXG4gICAgdGhpcy5zaGVsbEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlLWVycm9yJyk7XG4gICAgdm9pZCB0aGlzLnNoZWxsRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5zaGVsbEVsLmNsYXNzTGlzdC5hZGQoJ3NoYWtlLWVycm9yJyk7XG5cbiAgICBpZiAodGhpcy5zdGFiaWxpdHkgPD0gMCkge1xuICAgICAgdGhpcy5lbnRlclN0YXRpY092ZXJsb2FkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJTdGF0aWNPdmVybG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdvdmVybG9hZCc7XG4gICAgY29uc3Qgc2lnID0gdGhpcy5nZXRDdXJyZW50U2lnbmFsKCk7XG4gICAgdGhpcy5zY29wZS5zZXRNb2RlKCdvdmVybG9hZCcpO1xuICAgIHRoaXMuZ2F1Z2Uuc2V0U3RhdGUoJ292ZXJsb2FkJyk7XG4gICAgdGhpcy5hdWRpby5wbGF5T3ZlcmxvYWRBbGFybSgpO1xuXG4gICAgdGhpcy5kaWFsVGFyZ2V0VmFsRWwudGV4dENvbnRlbnQgPSBgJHtzaWcuYmFuZE1oei50b0ZpeGVkKDEpfSBNSHpgO1xuICAgIHRoaXMuZGlhbExvY2tGaWxsRWwuc3R5bGUud2lkdGggPSAnMCUnO1xuICAgIHRoaXMub3ZlcmxvYWRPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgdGhpcy5kaWFsLnJlc2l6ZSgpO1xuICAgIHRoaXMuZGlhbC5hY3RpdmF0ZShzaWcuYmFuZE1oeik7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIG9uT3ZlcmxvYWRDbGVhcmVkKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gTUFYX1NUQUJJTElUWTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm92ZXJsb2FkT3ZlcmxheUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgIHRoaXMuZGlhbC5kZWFjdGl2YXRlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5VGVybWluYXRlQ2hpbWUoKTtcblxuICAgIGNvbnN0IHNpZyA9IHRoaXMuZ2V0Q3VycmVudFNpZ25hbCgpO1xuICAgIGlmICh0aGlzLnRlcm1pbmF0ZWQpIHtcbiAgICAgIHRoaXMuc2NvcGUuc2V0TW9kZSgndGVybWluYXRlZCcpO1xuICAgICAgdGhpcy5nYXVnZS5zZXRTdGF0ZSgndGVybWluYXRlZCcpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jeWNsZURldGVjdGVkKSB7XG4gICAgICB0aGlzLnNjb3BlLnNldE1vZGUoJ2N5Y2xlJywgc2lnLmFuYWx5c2lzLnJlcGVhdGluZy5sZW5ndGgpO1xuICAgICAgdGhpcy5nYXVnZS5zZXRTdGF0ZSgnY3ljbGVfanVtcCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjb3BlLnNldE1vZGUoJ2lkbGUnKTtcbiAgICAgIHRoaXMuZ2F1Z2Uuc2V0U3RhdGUoJ3N0YW5kYnknKTtcbiAgICB9XG5cbiAgICB0aGlzLnNldFN0YXR1c0Jhbm5lcignQ0FSUklFUiBSRVNUT1JFRCcsICdzdGF0dXMtdGVybScpO1xuICAgIHRoaXMuc2V0UmliYm9uSGludCgnRnJlcXVlbmN5IHJldHVuZWQhIFJlc3VtZSBkZWNvZGluZyB0aGUgYWN0aXZlIHNpZ25hbC4nLCAnJyk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNpZ25hbFRyYW5zaXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5wZW5kaW5nTmV4dFNpZ25hbCA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnNpZ25hbEluZGV4ICsgMSA8IHRoaXMuc2hpZnRTaWduYWxzLmxlbmd0aCkge1xuICAgICAgdGhpcy5zaWduYWxJbmRleCArPSAxO1xuICAgICAgdGhpcy5sb2FkQ3VycmVudFNpZ25hbCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTaGlmdCBjb21wbGV0ZSFcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3NoaWZ0X2NvbXBsZXRlJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNoaWZ0Q29tcGxldGUoKTtcbiAgICAgIGNvbnN0IGluZm8gPSBnZXRTaGlmdFRpdGxlKHRoaXMuc2hpZnQpO1xuICAgICAgdGhpcy5zaGlmdENvbXBsZXRlVGl0bGVFbC50ZXh0Q29udGVudCA9IGAke2luZm8udGl0bGV9IENMRUFSRURgO1xuICAgICAgdGhpcy5zaGlmdENvbXBsZXRlQ29weUVsLnRleHRDb250ZW50ID0gYEFsbCAke3RoaXMuc2hpZnRTaWduYWxzLmxlbmd0aH0gZnJlcXVlbmNpZXMgdmVyaWZpZWQgYW5kIHB1bmNoZWQgb250byB0aGUgYnJhc3MgbGVkZ2VyLmA7XG4gICAgICB0aGlzLnNoaWZ0U3RhdFNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSkucGFkU3RhcnQoNCwgJzAnKTtcbiAgICAgIHRoaXMuc2hpZnRTdGF0U3RyZWFrRWwudGV4dENvbnRlbnQgPSBgXHUwMEQ3JHt0aGlzLnN0cmVha31gO1xuICAgICAgdGhpcy5zaGlmdFN0YXRCZXN0RWwudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpKS5wYWRTdGFydCg0LCAnMCcpO1xuICAgICAgdGhpcy5zaGlmdE92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVRvTmV4dFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNoaWZ0ICs9IDE7XG4gICAgdGhpcy5zaWduYWxJbmRleCA9IDA7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSBNQVhfU1RBQklMSVRZO1xuICAgIHRoaXMuc2hpZnRTaWduYWxzID0gYnVpbGRTaGlmdFNpZ25hbHModGhpcy5zaGlmdCk7XG4gICAgdGhpcy5zaGlmdE92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWRDdXJyZW50U2lnbmFsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJpYmJvbigpOiB2b2lkIHtcbiAgICBjb25zdCBzaWcgPSB0aGlzLmdldEN1cnJlbnRTaWduYWwoKTtcbiAgICB0aGlzLnJpYmJvbkVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3QgcHJlZml4ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgIHByZWZpeC5jbGFzc05hbWUgPSAncmliYm9uLXByZWZpeCc7XG4gICAgcHJlZml4LnRleHRDb250ZW50ID0gYCR7c2lnLmFuYWx5c2lzLmludGVnZXJQYXJ0fS5gO1xuICAgIHRoaXMucmliYm9uRWwuYXBwZW5kQ2hpbGQocHJlZml4KTtcblxuICAgIGlmICh0aGlzLnN0ZXBzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgcGggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBwaC5jbGFzc05hbWUgPSAncmliYm9uLXBsYWNlaG9sZGVyJztcbiAgICAgIHBoLnRleHRDb250ZW50ID0gJ1ByZXNzIFNURVAgRElWSVNJT04gdG8gcmV2ZWFsIGRpZ2l0cy4uLic7XG4gICAgICB0aGlzLnJpYmJvbkVsLmFwcGVuZENoaWxkKHBoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnN0ZXBzLmZvckVhY2goKHN0ZXAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgY2VsbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2VsbC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjZWxsLmNsYXNzTmFtZSA9ICdkaWdpdC1jZWxsJztcbiAgICAgIGNlbGwuZGF0YXNldC5kaWdpdEluZGV4ID0gU3RyaW5nKGlkeCk7XG4gICAgICBjZWxsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0ZXAuZGlnaXQpO1xuXG4gICAgICBpZiAoXG4gICAgICAgIHRoaXMudmluY3VsdW1TdGFydCAhPT0gbnVsbCAmJlxuICAgICAgICB0aGlzLnZpbmN1bHVtRW5kICE9PSBudWxsICYmXG4gICAgICAgIGlkeCA+PSB0aGlzLnZpbmN1bHVtU3RhcnQgJiZcbiAgICAgICAgaWR4IDw9IHRoaXMudmluY3VsdW1FbmRcbiAgICAgICkge1xuICAgICAgICBjZWxsLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkJyk7XG4gICAgICB9IGVsc2UgaWYgKFxuICAgICAgICB0aGlzLmN5Y2xlRGV0ZWN0ZWQgJiZcbiAgICAgICAgaWR4ID49IHRoaXMuY3ljbGVNYXRjaFNvdXJjZUluZGV4ICYmXG4gICAgICAgIGlkeCA8PSB0aGlzLmN5Y2xlTWF0Y2hTdGVwSW5kZXhcbiAgICAgICkge1xuICAgICAgICBjZWxsLmNsYXNzTGlzdC5hZGQoJ2N5Y2xlLWhpbnQtZ2xvdycpO1xuICAgICAgfVxuXG4gICAgICBjZWxsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuaXNEcmFnZ2luZ1JpYmJvbiA9IHRydWU7XG4gICAgICAgIHRoaXMuZHJhZ0FuY2hvckRpZ2l0ID0gaWR4O1xuICAgICAgICB0aGlzLnNldFZpbmN1bHVtUmFuZ2UoaWR4LCBpZHgsIHRydWUpO1xuICAgICAgfSk7XG5cbiAgICAgIGNlbGwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5pc0RyYWdnaW5nUmliYm9uICYmIHRoaXMuZHJhZ0FuY2hvckRpZ2l0ICE9PSBudWxsKSB7XG4gICAgICAgICAgdGhpcy5zZXRWaW5jdWx1bVJhbmdlKHRoaXMuZHJhZ0FuY2hvckRpZ2l0LCBpZHgsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMucmliYm9uRWwuYXBwZW5kQ2hpbGQoY2VsbCk7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5jeWNsZURldGVjdGVkKSB7XG4gICAgICBjb25zdCBlbGxpcHNpcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGVsbGlwc2lzLmNsYXNzTmFtZSA9ICdyaWJib24tcHJlZml4JztcbiAgICAgIGVsbGlwc2lzLnN0eWxlLm9wYWNpdHkgPSAnMC41NSc7XG4gICAgICBlbGxpcHNpcy50ZXh0Q29udGVudCA9ICdcdTIwMjYnO1xuICAgICAgdGhpcy5yaWJib25FbC5hcHBlbmRDaGlsZChlbGxpcHNpcyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEaXZpc2lvblN0ZXBzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNpZyA9IHRoaXMuZ2V0Q3VycmVudFNpZ25hbCgpO1xuICAgIHRoaXMuZGl2aXNpb25TdGVwc0VsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgLy8gSGlnaGxpZ2h0IFNUQVJUIFIwIGNoaXAgaWYgY3ljbGUgbG9vcGVkIGFsbCB0aGUgd2F5IGJhY2sgdG8gZGlnaXQgMCFcbiAgICBpZiAodGhpcy5jeWNsZURldGVjdGVkICYmIHRoaXMuY3ljbGVNYXRjaFNvdXJjZUluZGV4ID09PSAwKSB7XG4gICAgICB0aGlzLmluaXRpYWxSZW1DaGlwRWwuY2xhc3NMaXN0LmFkZCgncmVtLW1hdGNoJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaW5pdGlhbFJlbUNoaXBFbC5jbGFzc0xpc3QucmVtb3ZlKCdyZW0tbWF0Y2gnKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGVwcy5sZW5ndGggPT09IDApIHtcbiAgICAgIGNvbnN0IGVtcHR5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbXB0eS5jbGFzc05hbWUgPSAnZGl2LWVtcHR5JztcbiAgICAgIGVtcHR5LnRleHRDb250ZW50ID0gYFJlYWR5IHRvIGRpdmlkZSAke3NpZy5udW1lcmF0b3J9IGJ5ICR7c2lnLmRlbm9taW5hdG9yfS4gU3RhcnQgcmVtYWluZGVyIFJcdTIwODAgPSAke3NpZy5hbmFseXNpcy5pbml0aWFsUmVtYWluZGVyfS5gO1xuICAgICAgdGhpcy5kaXZpc2lvblN0ZXBzRWwuYXBwZW5kQ2hpbGQoZW1wdHkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc3RlcHMuZm9yRWFjaCgoc3RlcCkgPT4ge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnc3RlcC1jYXJkJztcblxuICAgICAgY29uc3QgaXNNYXRjaENsb3NlID0gdGhpcy5jeWNsZURldGVjdGVkICYmIHN0ZXAuaW5kZXggPT09IHRoaXMuY3ljbGVNYXRjaFN0ZXBJbmRleDtcbiAgICAgIC8vIElmIG1hdGNoZWRTdGFydEluZGV4ID09PSBrID4gMCwgdGhlIG1hdGNoaW5nIHJlbWFpbmRlciB3YXMgcHJvZHVjZWQgYXQgc3RlcCAoayAtIDEpIVxuICAgICAgY29uc3QgaXNNYXRjaFNvdXJjZSA9XG4gICAgICAgIHRoaXMuY3ljbGVEZXRlY3RlZCAmJlxuICAgICAgICB0aGlzLmN5Y2xlTWF0Y2hTb3VyY2VJbmRleCA+IDAgJiZcbiAgICAgICAgc3RlcC5pbmRleCA9PT0gdGhpcy5jeWNsZU1hdGNoU291cmNlSW5kZXggLSAxO1xuXG4gICAgICBpZiAoc3RlcC5pc1plcm8pIHtcbiAgICAgICAgY2FyZC5jbGFzc0xpc3QuYWRkKCd0ZXJtLXplcm8nKTtcbiAgICAgIH0gZWxzZSBpZiAoaXNNYXRjaENsb3NlKSB7XG4gICAgICAgIGNhcmQuY2xhc3NMaXN0LmFkZCgnbWF0Y2gtY2xvc2UnKTtcbiAgICAgIH0gZWxzZSBpZiAoaXNNYXRjaFNvdXJjZSkge1xuICAgICAgICBjYXJkLmNsYXNzTGlzdC5hZGQoJ21hdGNoLXNvdXJjZScpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBwaWxsSHRtbCA9IHN0ZXAuaXNaZXJvXG4gICAgICAgID8gYDxzcGFuIGNsYXNzPVwicmVtLXBpbGwgemVyb1wiPlIgPSAwIEVORDwvc3Bhbj5gXG4gICAgICAgIDogaXNNYXRjaENsb3NlXG4gICAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJyZW0tcGlsbCBtYXRjaFwiPlIgPSAke3N0ZXAucmVtYWluZGVyfSBcdTIxQkEgUkVQRUFUPC9zcGFuPmBcbiAgICAgICAgICA6IGlzTWF0Y2hTb3VyY2VcbiAgICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwicmVtLXBpbGwgbWF0Y2hcIj5SID0gJHtzdGVwLnJlbWFpbmRlcn0gXHUyNjA1IE1BVENIPC9zcGFuPmBcbiAgICAgICAgICAgIDogYDxzcGFuIGNsYXNzPVwicmVtLXBpbGxcIj5SID0gJHtzdGVwLnJlbWFpbmRlcn08L3NwYW4+YDtcblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLXRvcFwiPlxuICAgICAgICAgIDxzcGFuPlNURVAgIyR7c3RlcC5pbmRleCArIDF9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RlcC1kaWdpdC1iYWRnZVwiPlx1MjE5MiAke3N0ZXAuZGlnaXR9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtY2FsY1wiPiR7c3RlcC5kaXZpZGVuZH0gXHUwMEY3ICR7c2lnLmRlbm9taW5hdG9yfSA9ICR7c3RlcC5kaWdpdH0gPHNtYWxsPihcdTIyMTIke3N0ZXAucHJvZHVjdH0pPC9zbWFsbD48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtcmVtXCI+XG4gICAgICAgICAgPHNwYW4+UkVNPC9zcGFuPlxuICAgICAgICAgICR7cGlsbEh0bWx9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgdGhpcy5kaXZpc2lvblN0ZXBzRWwuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRpdmlzaW9uU3RlcHNFbC5zY3JvbGxUb3AgPSB0aGlzLmRpdmlzaW9uU3RlcHNFbC5zY3JvbGxIZWlnaHQ7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckxlZGdlcigpOiB2b2lkIHtcbiAgICB0aGlzLmxlZGdlckNvdW50RWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLmxlZGdlci5sZW5ndGh9IFBVTkNIRURgO1xuICAgIHRoaXMubGVkZ2VyVGFwZUVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgaWYgKHRoaXMubGVkZ2VyLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgZW1wdHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGVtcHR5LmNsYXNzTmFtZSA9ICdsZWRnZXItZW1wdHknO1xuICAgICAgZW1wdHkudGV4dENvbnRlbnQgPSAnRGVjb2RlZCBzaWduYWxzIHB1bmNoIG9udG8gdGFwZSBoZXJlLic7XG4gICAgICB0aGlzLmxlZGdlclRhcGVFbC5hcHBlbmRDaGlsZChlbXB0eSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRoaXMubGVkZ2VyKSB7XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSAnbGVkZ2VyLXJvdyc7XG4gICAgICBjb25zdCBkZWNIdG1sID0gaXRlbS5pc1Rlcm1pbmF0aW5nXG4gICAgICAgID8gYCR7aXRlbS5pbnRlZ2VyUGFydH0uJHtpdGVtLm5vblJlcGVhdGluZ31gXG4gICAgICAgIDogYCR7aXRlbS5pbnRlZ2VyUGFydH0uJHtpdGVtLm5vblJlcGVhdGluZ308c3BhbiBjbGFzcz1cInZpbmN1bHVtLXNwYW5cIj4ke2l0ZW0ucmVwZWF0aW5nfTwvc3Bhbj5gO1xuXG4gICAgICByb3cuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cImxlZGdlci1tYXRoXCI+JHtpdGVtLmZyYWN0aW9ufSA9IDxzdHJvbmc+JHtkZWNIdG1sfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJsZWRnZXItcHRzXCI+KyR7aXRlbS5wb2ludHN9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIHRoaXMubGVkZ2VyVGFwZUVsLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRTdGF0dXNCYW5uZXIodGV4dDogc3RyaW5nLCBjbHM6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RhdHVzQmFubmVyRWwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuc3RhdHVzQmFubmVyRWwuY2xhc3NOYW1lID0gYHN0YXR1cy1iYW5uZXIgJHtjbHN9YDtcbiAgfVxuXG4gIHByaXZhdGUgc2V0R2F1Z2VUYWcodGV4dDogc3RyaW5nLCBjbHM6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZ2F1Z2VTdGF0dXNUYWdFbC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5nYXVnZVN0YXR1c1RhZ0VsLmNsYXNzTmFtZSA9IGBnYXVnZS10YWcgJHtjbHN9YC50cmltKCk7XG4gIH1cblxuICBwcml2YXRlIHNldFJpYmJvbkhpbnQodGV4dDogc3RyaW5nLCBjbHM6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMucmliYm9uSGludEVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnJpYmJvbkhpbnRFbC5jbGFzc05hbWUgPSBgcmliYm9uLWhpbnQgJHtjbHN9YC50cmltKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgaXNNb2RhbCA9IHRoaXMuc2NyZWVuICE9PSAncGxheWluZyc7XG4gICAgdGhpcy5zaGVsbEVsLmNsYXNzTGlzdC50b2dnbGUoJ21vZGFsLW9wZW4nLCBpc01vZGFsKTtcblxuICAgIGNvbnN0IHJvbWFuID0gWydJJywgJ0lJJywgJ0lJSScsICdJVicsICdWJywgJ1ZJJywgJ1ZJSScsICdWSUlJJ107XG4gICAgY29uc3Qgc2hpZnRMYWJlbCA9IHJvbWFuW3RoaXMuc2hpZnQgLSAxXSA/PyBTdHJpbmcodGhpcy5zaGlmdCk7XG4gICAgdGhpcy5zaGlmdEJhZGdlRWwudGV4dENvbnRlbnQgPSBgU0hJRlQgJHtzaGlmdExhYmVsfSBcdTAwQjcgJHt0aGlzLnNpZ25hbEluZGV4ICsgMX0vJHt0aGlzLnNoaWZ0U2lnbmFscy5sZW5ndGh9YDtcbiAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSkucGFkU3RhcnQoNCwgJzAnKTtcbiAgICB0aGlzLnN0cmVha0VsLnRleHRDb250ZW50ID0gYFx1MDBENyR7dGhpcy5zdHJlYWt9YDtcblxuICAgIC8vIFN0YWJpbGl0eSBiYXJzXG4gICAgY29uc3QgYmFycyA9IHRoaXMuc3RhYmlsaXR5QmFyc0VsLnF1ZXJ5U2VsZWN0b3JBbGwoJy5zdGFiLWJhcicpO1xuICAgIGJhcnMuZm9yRWFjaCgoYmFyLCBpKSA9PiB7XG4gICAgICBiYXIuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJywgJ3dhcm4nKTtcbiAgICAgIGlmIChpIDwgdGhpcy5zdGFiaWxpdHkpIHtcbiAgICAgICAgYmFyLmNsYXNzTGlzdC5hZGQodGhpcy5zdGFiaWxpdHkgPT09IDEgPyAnd2FybicgOiAnYWN0aXZlJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBCdXR0b24gc3RhdGVzXG4gICAgY29uc3QgY2FuSW50ZXJhY3QgPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBlbmRpbmdOZXh0U2lnbmFsO1xuICAgIHRoaXMuc3RlcEJ0bi5kaXNhYmxlZCA9ICFjYW5JbnRlcmFjdCB8fCB0aGlzLnRlcm1pbmF0ZWQ7XG4gICAgdGhpcy50ZXJtQnRuLmRpc2FibGVkID0gIWNhbkludGVyYWN0IHx8IHRoaXMuc3RlcHMubGVuZ3RoID09PSAwO1xuICAgIHRoaXMubG9ja0J0bi5kaXNhYmxlZCA9XG4gICAgICAhY2FuSW50ZXJhY3QgfHwgdGhpcy52aW5jdWx1bVN0YXJ0ID09PSBudWxsIHx8IHRoaXMudmluY3VsdW1FbmQgPT09IG51bGw7XG4gIH1cblxuICBwcml2YXRlIHRpY2soZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcblxuICAgIGlmICh0aGlzLnBlbmRpbmdOZXh0U2lnbmFsKSB7XG4gICAgICB0aGlzLnNpZ25hbFRyYW5zaXRpb25UaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5zaWduYWxUcmFuc2l0aW9uVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmZpbmlzaFNpZ25hbFRyYW5zaXRpb24oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdvdmVybG9hZCcpIHtcbiAgICAgIGNvbnN0IHR1bmVTcGVlZCA9IDI4O1xuICAgICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCdBcnJvd0xlZnQnKSB8fCB0aGlzLmtleXNIZWxkLmhhcygnS2V5QScpKSB7XG4gICAgICAgIHRoaXMuZGlhbC5udWRnZSgtdHVuZVNwZWVkICogY2xhbXBlZER0KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygnQXJyb3dSaWdodCcpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdLZXlEJykpIHtcbiAgICAgICAgdGhpcy5kaWFsLm51ZGdlKHR1bmVTcGVlZCAqIGNsYW1wZWREdCk7XG4gICAgICB9XG4gICAgICB0aGlzLmRpYWwudXBkYXRlKGNsYW1wZWREdCk7XG4gICAgICB0aGlzLmRpYWxMb2NrRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZCh0aGlzLmRpYWwubG9ja1Byb2dyZXNzICogMTAwKX0lYDtcbiAgICB9XG5cbiAgICB0aGlzLnNjb3BlLnVwZGF0ZShjbGFtcGVkRHQpO1xuICAgIHRoaXMuZ2F1Z2UudXBkYXRlKGNsYW1wZWREdCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCBmcmFtZSA9ICh0czogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXN0RnJhbWVUcyA9PT0gMCkgdGhpcy5sYXN0RnJhbWVUcyA9IHRzO1xuICAgICAgY29uc3QgZHQgPSAodHMgLSB0aGlzLmxhc3RGcmFtZVRzKSAvIDEwMDA7XG4gICAgICB0aGlzLmxhc3RGcmFtZVRzID0gdHM7XG4gICAgICB0aGlzLnRpY2soZHQpO1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzaWcgPSB0aGlzLmdldEN1cnJlbnRTaWduYWwoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBsaXZlczogdGhpcy5zdGFiaWxpdHksXG4gICAgICBzdGFiaWxpdHk6IHRoaXMuc3RhYmlsaXR5LFxuICAgICAgbWF4U3RhYmlsaXR5OiBNQVhfU1RBQklMSVRZLFxuICAgICAgc2hpZnQ6IHRoaXMuc2hpZnQsXG4gICAgICBzaWduYWxJbmRleDogdGhpcy5zaWduYWxJbmRleCxcbiAgICAgIHNpZ25hbHNQZXJTaGlmdDogdGhpcy5zaGlmdFNpZ25hbHMubGVuZ3RoLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGRlY29kZWRDb3VudDogdGhpcy5sZWRnZXIubGVuZ3RoLFxuICAgICAgY3VycmVudEZyYWN0aW9uOiBgJHtzaWcubnVtZXJhdG9yfS8ke3NpZy5kZW5vbWluYXRvcn1gLFxuICAgICAgY3VycmVudFN0ZXBzOiB0aGlzLnN0ZXBzLmxlbmd0aCxcbiAgICAgIGN5Y2xlRGV0ZWN0ZWQ6IHRoaXMuY3ljbGVEZXRlY3RlZCxcbiAgICAgIHRlcm1pbmF0ZWQ6IHRoaXMudGVybWluYXRlZCxcbiAgICAgIHZpbmN1bHVtU3RhcnQ6IHRoaXMudmluY3VsdW1TdGFydCxcbiAgICAgIHZpbmN1bHVtRW5kOiB0aGlzLnZpbmN1bHVtRW5kLFxuICAgICAgb3ZlcmxvYWRQcm9ncmVzczogdGhpcy5kaWFsLmxvY2tQcm9ncmVzcyxcbiAgICAgIHBsYXllcjogeyB4OiB0aGlzLnNpZ25hbEluZGV4LCB5OiB0aGlzLnNoaWZ0IH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmJ1aWxkU3RhdGVTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnRpY2soZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RlcERpdmlzaW9uKCkge1xuICAgICAgICBzZWxmLnN0ZXBEaXZpc2lvbigpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFZpbmN1bHVtKHN0YXJ0OiBudW1iZXIsIGVuZDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuc2V0VmluY3VsdW1SYW5nZShzdGFydCwgZW5kLCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgc3VibWl0VGVybWluYXRpbmcoKSB7XG4gICAgICAgIHNlbGYuc3VibWl0VGVybWluYXRpbmcoKTtcbiAgICAgIH0sXG4gICAgICBzdWJtaXRSZXBlYXRpbmcoKSB7XG4gICAgICAgIHNlbGYuc3VibWl0UmVwZWF0aW5nKCk7XG4gICAgICB9LFxuICAgICAgc2V0RGlhbEZyZXEoZnJlcTogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuZGlhbC5zZXRGcmVxKGZyZXEpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbnZvaWQgZG9jdW1lbnQuZm9udHMucmVhZHkudGhlbigoKSA9PiB7XG4gIG5ldyBEZWNpbWFsU2lnbmFsRGVjb2RlckFwcCgpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEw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UztBQUFBLFFBQzVDLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsUUFDNUMsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEtBQUssTUFBTSxVQUFVLFNBQVM7QUFBQSxRQUM1QyxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxJQUFNLFVBQVUsU0FBUztBQUFBLFFBQzVDLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsTUFDOUM7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsVUFBVTtBQUFBLE1BQ1YsU0FBUztBQUFBLFFBQ1AsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEtBQUssTUFBTSxVQUFVLFNBQVM7QUFBQSxRQUM1QyxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxNQUFNLFVBQVUsU0FBUztBQUFBLFFBQzVDLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsUUFDNUMsRUFBRSxHQUFHLEdBQUcsR0FBRyxJQUFJLEtBQUssTUFBTSxVQUFVLFNBQVM7QUFBQSxRQUM3QyxFQUFFLEdBQUcsR0FBRyxHQUFHLElBQUksS0FBSyxNQUFNLFVBQVUsU0FBUztBQUFBLE1BQy9DO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFNBQVM7QUFBQSxRQUNQLEVBQUUsR0FBRyxHQUFHLEdBQUcsSUFBSSxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsUUFDN0MsRUFBRSxHQUFHLEdBQUcsR0FBRyxJQUFJLEtBQUssTUFBTSxVQUFVLFNBQVM7QUFBQSxRQUM3QyxFQUFFLEdBQUcsR0FBRyxHQUFHLElBQUksS0FBSyxNQUFNLFVBQVUsU0FBUztBQUFBLFFBQzdDLEVBQUUsR0FBRyxHQUFHLEdBQUcsSUFBSSxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsUUFDN0MsRUFBRSxHQUFHLEdBQUcsR0FBRyxJQUFJLEtBQUssTUFBTSxVQUFVLFNBQVM7QUFBQSxNQUMvQztBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixTQUFTO0FBQUEsUUFDUCxFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxNQUFNLFVBQVUsU0FBUztBQUFBLFFBQzVDLEVBQUUsR0FBRyxHQUFHLEdBQUcsSUFBSSxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsUUFDN0MsRUFBRSxHQUFHLEdBQUcsR0FBRyxJQUFJLEtBQUssTUFBTSxVQUFVLFNBQVM7QUFBQSxRQUM3QyxFQUFFLEdBQUcsSUFBSSxHQUFHLElBQUksS0FBSyxNQUFNLFVBQVUsU0FBUztBQUFBLFFBQzlDLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU0sVUFBVSxTQUFTO0FBQUEsTUFDOUM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE1BQU0sYUFBc0M7QUFBQSxJQUMxQyxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxDQUFDO0FBQUEsSUFDTCxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxDQUFDO0FBQUEsSUFDTCxDQUFDLEdBQUcsQ0FBQztBQUFBLElBQ0wsQ0FBQyxHQUFHLENBQUM7QUFBQSxJQUNMLENBQUMsR0FBRyxFQUFFO0FBQUEsSUFDTixDQUFDLEdBQUcsRUFBRTtBQUFBLElBQ04sQ0FBQyxHQUFHLEVBQUU7QUFBQSxJQUNOLENBQUMsSUFBSSxFQUFFO0FBQUEsSUFDUCxDQUFDLEdBQUcsRUFBRTtBQUFBLElBQ04sQ0FBQyxJQUFJLEVBQUU7QUFBQSxJQUNQLENBQUMsR0FBRyxFQUFFO0FBQUEsSUFDTixDQUFDLElBQUksRUFBRTtBQUFBLElBQ1AsQ0FBQyxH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
