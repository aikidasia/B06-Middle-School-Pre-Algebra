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

  // ../tmp/pf-build-phaser-shim-AQ6Ydo/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-AQ6Ydo/phaser-global-shim.cjs"(exports, module) {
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

  // src/booths.ts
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
  function simplifyFraction(num, den) {
    if (den === 0) return [0, 1];
    const g = gcd(num, den);
    return [num / g, den / g];
  }
  function formatPct(prob) {
    return `${(prob * 100).toFixed(1)}%`;
  }
  var BOOTHS = [
    {
      id: "booth_1_spinner_coin",
      index: 0,
      name: "Booth 1: Crimson Wheel & Golden Coin",
      shortName: "1: Wheel & Coin",
      subtitle: "4-Color Spinner + Fair Vintage Coin",
      stage1: {
        name: "4-Color Spinner",
        type: "spinner",
        outcomes: [
          { id: "red", label: "Red", shortLabel: "R", color: "#D9383A", advertisedWeight: 1, trueWeight: 1 },
          { id: "blue", label: "Blue", shortLabel: "B", color: "#2B6CB0", advertisedWeight: 1, trueWeight: 1 },
          { id: "gold", label: "Gold", shortLabel: "G", color: "#E0A82E", advertisedWeight: 1, trueWeight: 1 },
          { id: "teal", label: "Teal", shortLabel: "T", color: "#1F8A85", advertisedWeight: 1, trueWeight: 1 }
        ]
      },
      stage2: {
        name: "Golden Coin",
        type: "coin",
        outcomes: [
          { id: "heads", label: "Heads", shortLabel: "H", color: "#F2C14E", advertisedWeight: 1, trueWeight: 1 },
          { id: "tails", label: "Tails", shortLabel: "T", color: "#B07D3C", advertisedWeight: 1, trueWeight: 1 }
        ]
      },
      targetLabel: "Red + Heads",
      isFavorable: (s1, s2) => s1 === "red" && s2 === "heads",
      isRigged: false,
      auditExplanation: "Every sector on the 4-color spinner (1/4) and both coin faces (1/2) are balanced. Theoretical P(Red + Heads) = 1/4 \xD7 1/2 = 1/8 (12.5%), and by the Law of Large Numbers the experimental bars converge right onto 12.5%!"
    },
    {
      id: "booth_2_die_marbles",
      index: 1,
      name: "Booth 2: Ivory Die & Velvet Marble Bag",
      shortName: "2: Die & Bag",
      subtitle: "4-Sided Die + 3-Color Marble Pouch",
      stage1: {
        name: "4-Sided Die",
        type: "die",
        outcomes: [
          { id: "1", label: "Roll 1", shortLabel: "1", color: "#C84B31", advertisedWeight: 1, trueWeight: 1 },
          { id: "2", label: "Roll 2", shortLabel: "2", color: "#2D6A4F", advertisedWeight: 1, trueWeight: 1 },
          { id: "3", label: "Roll 3", shortLabel: "3", color: "#3A506B", advertisedWeight: 1, trueWeight: 1 },
          { id: "4", label: "Roll 4", shortLabel: "4", color: "#9C4A8B", advertisedWeight: 1, trueWeight: 1 }
        ]
      },
      stage2: {
        name: "Velvet Marble Bag",
        type: "marble_bag",
        outcomes: [
          // Advertised as 1 Ruby, 1 Sapphire, 1 Emerald (1/3 each),
          // but the barker stuffed extra Sapphire marbles inside!
          { id: "ruby", label: "Ruby", shortLabel: "Ru", color: "#D62839", advertisedWeight: 1, trueWeight: 1 },
          { id: "sapphire", label: "Sapphire", shortLabel: "Sa", color: "#2563EB", advertisedWeight: 1, trueWeight: 6 },
          { id: "emerald", label: "Emerald", shortLabel: "Em", color: "#16A34A", advertisedWeight: 1, trueWeight: 2 }
        ]
      },
      targetLabel: "Even (2 or 4) + Ruby",
      isFavorable: (s1, s2) => (s1 === "2" || s1 === "4") && s2 === "ruby",
      isRigged: true,
      auditExplanation: "Busted! The booth advertised 1 Ruby, 1 Sapphire, and 1 Emerald marble (P = 2/4 \xD7 1/3 = 2/12 = 1/6 \u2248 16.7%). In reality, the velvet bag hid 6 Sapphire marbles and only 1 Ruby, slashing experimental wins to ~5.6%!"
    },
    {
      id: "booth_3_twin_spinners",
      index: 2,
      name: "Booth 3: Twin Fortune Spinners",
      shortName: "3: Twin Spinners",
      subtitle: "Double 3-Sector Spinners (Watch Trial 50!)",
      stage1: {
        name: "Celestial Spinner",
        type: "spinner",
        outcomes: [
          { id: "star", label: "Star", shortLabel: "\u2605", color: "#E09F3E", advertisedWeight: 1, trueWeight: 1, swappedWeight: 1 },
          { id: "moon", label: "Moon", shortLabel: "\u263E", color: "#335C67", advertisedWeight: 1, trueWeight: 1, swappedWeight: 3 },
          { id: "sun", label: "Sun", shortLabel: "\u2600", color: "#C83E37", advertisedWeight: 1, trueWeight: 1, swappedWeight: 6 }
        ]
      },
      stage2: {
        name: "Multiplier Wheel",
        type: "spinner",
        outcomes: [
          { id: "1x", label: "1\xD7 Prize", shortLabel: "1\xD7", color: "#5E8C61", advertisedWeight: 1, trueWeight: 1, swappedWeight: 6 },
          { id: "2x", label: "2\xD7 Prize", shortLabel: "2\xD7", color: "#3B7EA1", advertisedWeight: 1, trueWeight: 1, swappedWeight: 3 },
          { id: "3x", label: "3\xD7 Prize", shortLabel: "3\xD7", color: "#B5384B", advertisedWeight: 1, trueWeight: 1, swappedWeight: 1 }
        ]
      },
      targetLabel: "Star + 3\xD7 Prize",
      isFavorable: (s1, s2) => s1 === "star" && s2 === "3x",
      isRigged: true,
      twist: {
        triggerTrial: 50,
        title: "MYSTERY MULTIPLIER SWAP!",
        description: "At 50 trials, a hidden magnet engaged under the wheels\u2014watch the experimental frequencies!",
        changesProbabilities: true
      },
      auditExplanation: "Sneaky! For the first 49 trials the Twin Spinners ran fair (1/3 \xD7 1/3 = 1/9 \u2248 11.1%). At Trial 50, an automatic probability swap engaged hidden magnets under Sun & 1\xD7, tanking Star + 3\xD7 down toward 1%!"
    },
    {
      id: "booth_4_grand_carousel",
      index: 3,
      name: "Booth 4: Grand Carousel & Carnival Die",
      shortName: "4: Grand Wheel",
      subtitle: "3-Color Spinner + 4-Sided Die + Mystery Bonus",
      stage1: {
        name: "Carousel Spinner",
        type: "spinner",
        outcomes: [
          { id: "crimson", label: "Crimson", shortLabel: "Cr", color: "#C92A3E", advertisedWeight: 1, trueWeight: 1 },
          { id: "gold", label: "Gold", shortLabel: "Go", color: "#E2A62B", advertisedWeight: 1, trueWeight: 1 },
          { id: "royal", label: "Royal", shortLabel: "Ro", color: "#3E54AC", advertisedWeight: 1, trueWeight: 1 }
        ]
      },
      stage2: {
        name: "Carousel Die",
        type: "die",
        outcomes: [
          { id: "1", label: "Die 1", shortLabel: "1", color: "#B85D19", advertisedWeight: 1, trueWeight: 1 },
          { id: "2", label: "Die 2", shortLabel: "2", color: "#2F7D6A", advertisedWeight: 1, trueWeight: 1 },
          { id: "3", label: "Die 3", shortLabel: "3", color: "#3B639C", advertisedWeight: 1, trueWeight: 1 },
          { id: "4", label: "Die 4", shortLabel: "4", color: "#993D6B", advertisedWeight: 1, trueWeight: 1 }
        ]
      },
      targetLabel: "Gold + Die 4",
      isFavorable: (s1, s2) => s1 === "gold" && s2 === "4",
      isRigged: false,
      twist: {
        triggerTrial: 50,
        title: "MYSTERY 2\xD7 TICKET BONUS!",
        description: "Double ticket payout active! Check the frequency bars\u2014did the actual odds change?",
        changesProbabilities: false
      },
      auditExplanation: "Sharp auditing! Even when the flashy 2\xD7 Mystery Ticket Bonus popped at Trial 50, the underlying probabilities stayed completely fair: P(Gold + 4) = 1/3 \xD7 1/4 = 1/12 (8.3%), and the experimental bars converged right onto gold!"
    }
  ];
  function getStage1Weights(booth, customWeights) {
    if (customWeights && customWeights.length === booth.stage1.outcomes.length) {
      return customWeights;
    }
    return booth.stage1.outcomes.map((o) => o.advertisedWeight);
  }
  function buildCompoundOutcomes(booth, customStage1Weights = null) {
    const s1Weights = getStage1Weights(booth, customStage1Weights);
    const s1Total = s1Weights.reduce((a, b) => a + b, 0);
    const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);
    const totalDen = s1Total * s2Total;
    const list = [];
    booth.stage1.outcomes.forEach((s1, idx1) => {
      const w1 = s1Weights[idx1];
      booth.stage2.outcomes.forEach((s2) => {
        const w2 = s2.advertisedWeight;
        const num = w1 * w2;
        const [sn, sd] = simplifyFraction(num, totalDen);
        list.push({
          key: `${s1.id}|${s2.id}`,
          s1Id: s1.id,
          s2Id: s2.id,
          s1Label: s1.label,
          s2Label: s2.label,
          s1Short: s1.shortLabel,
          s2Short: s2.shortLabel,
          s1Color: s1.color,
          s2Color: s2.color,
          isFavorable: booth.isFavorable(s1.id, s2.id),
          theoProb: num / totalDen,
          theoNum: sn,
          theoDen: sd
        });
      });
    });
    return list;
  }
  function getTargetTheoretical(booth, customStage1Weights = null) {
    const s1Weights = getStage1Weights(booth, customStage1Weights);
    const s1Total = s1Weights.reduce((a, b) => a + b, 0);
    const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);
    const den = s1Total * s2Total;
    let num = 0;
    booth.stage1.outcomes.forEach((s1, i) => {
      booth.stage2.outcomes.forEach((s2) => {
        if (booth.isFavorable(s1.id, s2.id)) {
          num += s1Weights[i] * s2.advertisedWeight;
        }
      });
    });
    const [sn, sd] = simplifyFraction(num, den);
    return { num: sn, den: sd, prob: num / den };
  }
  function generateTheoChoices(booth, customStage1Weights = null) {
    const target = getTargetTheoretical(booth, customStage1Weights);
    const candidates = [
      [target.num, target.den],
      [target.num + 1, target.den],
      [target.num, Math.max(2, target.den - 2)],
      [Math.max(1, target.num), target.den + 2],
      [1, Math.max(2, booth.stage1.outcomes.length)],
      [1, Math.max(2, booth.stage2.outcomes.length)]
    ];
    const unique = /* @__PURE__ */ new Map();
    const addChoice = (n, d, isCorrect) => {
      if (n <= 0 || d <= 0 || n >= d) return;
      const [sn, sd] = simplifyFraction(n, d);
      const key = `${sn}/${sd}`;
      if (!unique.has(key)) {
        unique.set(key, {
          label: `${sn}/${sd}`,
          num: sn,
          den: sd,
          pct: sn / sd * 100,
          isCorrect
        });
      }
    };
    addChoice(target.num, target.den, true);
    for (let i = 1; i < candidates.length && unique.size < 4; i++) {
      addChoice(candidates[i][0], candidates[i][1], false);
    }
    let fallbackDen = 3;
    while (unique.size < 4) {
      addChoice(1, fallbackDen, false);
      fallbackDen++;
    }
    return Array.from(unique.values()).sort((a, b) => a.pct - b.pct);
  }
  function pickWeightedOutcome(outcomes, useSwapped, customWeights) {
    const weights = outcomes.map((o, i) => {
      if (customWeights && customWeights.length === outcomes.length) {
        return customWeights[i];
      }
      if (useSwapped && o.swappedWeight !== void 0) {
        return o.swappedWeight;
      }
      return o.trueWeight;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < outcomes.length; i++) {
      r -= weights[i];
      if (r <= 0) return outcomes[i];
    }
    return outcomes[outcomes.length - 1];
  }
  function evaluateConvergence(outcomes, counts, trials) {
    let targetHits = 0;
    let targetTheoProb = 0;
    let maxOutcomeDrift = 0;
    for (const o of outcomes) {
      const c = counts[o.key] || 0;
      const exp = trials > 0 ? c / trials : 0;
      const drift = Math.abs(exp - o.theoProb);
      if (drift > maxOutcomeDrift) maxOutcomeDrift = drift;
      if (o.isFavorable) {
        targetHits += c;
        targetTheoProb += o.theoProb;
      }
    }
    const targetExpProb = trials > 0 ? targetHits / trials : 0;
    const targetDrift = Math.abs(targetExpProb - targetTheoProb);
    const converged = trials >= 40 && targetDrift <= 0.038 && maxOutcomeDrift <= 0.065;
    const diverged = trials >= 50 && (targetDrift >= 0.052 || maxOutcomeDrift >= 0.095);
    return {
      trials,
      targetHits,
      targetExpProb,
      targetTheoProb,
      targetDrift,
      maxOutcomeDrift,
      converged,
      diverged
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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.65,
    muteStorageKey: "spinner_fair_muted",
    defaultSfxMinGapMs: 35
  });
  var loaded = false;
  var bgmStarted = false;
  async function initAudioAssets() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/carnival_bgm.mp3",
      tick: "assets/audio/sfx_tick.wav",
      coin: "assets/audio/sfx_coin.wav",
      dice: "assets/audio/sfx_dice.wav",
      marble: "assets/audio/sfx_marble.wav",
      click: "assets/audio/sfx_click.wav",
      lock: "assets/audio/sfx_lock.wav",
      gold: "assets/audio/sfx_gold.wav",
      swap: "assets/audio/sfx_swap.wav",
      stamp: "assets/audio/sfx_stamp.wav",
      win: "assets/audio/sfx_win.wav",
      wrong: "assets/audio/sfx_wrong.wav"
    });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }
  function playSfx(key, opts) {
    audio.unlock();
    audio.playSfx(key, opts);
  }
  function toggleMute() {
    audio.unlock();
    const next = audio.toggleMute();
    if (!next && !bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 300 });
    }
    return next;
  }
  function isMuted() {
    return audio.isMuted();
  }

  // src/stage/CarnivalScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var CarnivalScene = class extends import_phaser.default.Scene {
    bgImage;
    marqueeBulbs = [];
    sparkleParticles = [];
    stage1Container;
    stage2Container;
    spinner1;
    spinner2;
    coinSprite;
    coinBadge;
    dieSprite;
    dieBadge;
    bagSprite;
    poppedMarble;
    marbleHighlight;
    marbleLabel;
    glowRing;
    stampContainer;
    activeBooth = null;
    customWeights = null;
    isTitleMode = true;
    goldGlowActive = false;
    elapsedTime = 0;
    resizeHandler;
    onReadyCallback;
    constructor() {
      super({ key: "CarnivalScene" });
    }
    setOnReady(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("bg_booth", "assets/backgrounds/carnival_booth_bg.png");
      this.load.image("spr_coin", "assets/sprites/carnival_coin.png");
      this.load.image("spr_die", "assets/sprites/carnival_die.png");
      this.load.image("spr_bag", "assets/sprites/marble_bag.png");
      this.load.image("spr_badge", "assets/sprites/auditor_badge.png");
    }
    create() {
      this.marqueeBulbs = [];
      this.sparkleParticles = [];
      this.elapsedTime = 0;
      this.bgImage = this.add.image(0, 0, "bg_booth").setOrigin(0.5, 0.5).setDepth(0);
      for (let i = 0; i < 16; i++) {
        const bulb = this.add.circle(0, 0, 5, 16770180, 0.85).setDepth(2);
        this.marqueeBulbs.push(bulb);
      }
      this.glowRing = this.add.circle(0, 0, 120, 16765276, 0).setDepth(3);
      this.stage1Container = this.add.container(0, 0).setDepth(5);
      this.stage2Container = this.add.container(0, 0).setDepth(6);
      this.stampContainer = this.add.container(0, 0).setDepth(20).setVisible(false);
      this.resizeHandler = () => this.layoutScene();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.layoutScene();
      if (this.activeBooth) {
        this.buildBoothApparatus(this.activeBooth, this.customWeights);
      }
      this.onReadyCallback?.();
    }
    setTitleMode(titleMode) {
      this.isTitleMode = titleMode;
      this.layoutScene();
    }
    setBooth(booth, customStage1Weights = null) {
      this.activeBooth = booth;
      this.customWeights = customStage1Weights;
      this.goldGlowActive = false;
      if (this.stampContainer) this.stampContainer.setVisible(false);
      if (this.scene.isActive()) {
        this.buildBoothApparatus(booth, customStage1Weights);
      }
    }
    setGoldGlow(active) {
      const newlyActive = active && !this.goldGlowActive;
      this.goldGlowActive = active;
      if (newlyActive) {
        this.spawnGoldBurst(22);
      }
    }
    triggerMysterySwapEffect() {
      if (!this.stage1Container) return;
      const x = this.stage1Container.x;
      const y = this.stage1Container.y;
      const ring = this.add.circle(x, y, 24, 16734815, 0).setStrokeStyle(6, 16765286, 1).setDepth(18);
      this.tweens.add({
        targets: ring,
        scale: 6,
        alpha: 0,
        duration: 620,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
      this.cameras.main.shake(220, 6e-3);
    }
    playStampSlam(verdict) {
      if (!this.stampContainer) return;
      this.stampContainer.removeAll(true);
      const colorHex = verdict === "fair" ? 1804890 : 12986408;
      const textColor = verdict === "fair" ? "#1b8a5a" : "#c62828";
      const label = verdict === "fair" ? "FAIR" : "RIGGED";
      const bg = this.add.rectangle(0, 0, 176, 68, 16775399, 0.94).setStrokeStyle(6, colorHex, 1);
      const inner = this.add.rectangle(0, 0, 160, 52, 0, 0).setStrokeStyle(2, colorHex, 0.85);
      const txt = this.add.text(0, 0, label, {
        fontFamily: '"Lilita One", Georgia, serif',
        fontSize: "38px",
        color: textColor
      }).setOrigin(0.5, 0.5);
      this.stampContainer.add([bg, inner, txt]);
      const pos = this.getApparatusCenter();
      this.stampContainer.setPosition(pos.x, pos.y);
      this.stampContainer.setAngle(-11);
      this.stampContainer.setScale(2.1);
      this.stampContainer.setAlpha(0);
      this.stampContainer.setVisible(true);
      this.tweens.add({
        targets: this.stampContainer,
        scale: 1,
        alpha: 1,
        duration: 210,
        ease: "Back.easeOut"
      });
      this.cameras.main.shake(170, 5e-3);
      this.spawnGoldBurst(16);
    }
    animateTrial(s1Id, s2Id, fast) {
      if (!this.activeBooth) return;
      const duration = fast ? 0.24 : 0.88;
      if (this.activeBooth.stage1.type === "spinner" && this.spinner1) {
        this.spinRigToOutcome(this.spinner1, s1Id, duration, fast ? 2 : 4);
      } else if (this.activeBooth.stage1.type === "die" && this.dieSprite) {
        this.animateDie(s1Id, duration);
      }
      if (this.activeBooth.stage2.type === "coin" && this.coinSprite) {
        this.animateCoin(s2Id, duration);
      } else if (this.activeBooth.stage2.type === "die" && this.dieSprite) {
        this.animateDie(s2Id, duration);
      } else if (this.activeBooth.stage2.type === "marble_bag" && this.bagSprite) {
        this.animateMarbleBag(s2Id, duration);
      } else if (this.activeBooth.stage2.type === "spinner" && this.spinner2) {
        this.spinRigToOutcome(this.spinner2, s2Id, duration, fast ? 2 : 5);
      }
    }
    getApparatusCenter() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      if (this.isTitleMode) {
        return { x: w * 0.5, y: h * 0.52, w: w * 0.4, h: h * 0.6 };
      }
      const spacer = document.getElementById("stage-spacer");
      if (spacer) {
        const rect = spacer.getBoundingClientRect();
        if (rect.width > 60 && rect.height > 60) {
          return {
            x: rect.left + rect.width * 0.5,
            y: rect.top + rect.height * 0.5,
            w: rect.width,
            h: rect.height
          };
        }
      }
      const leftW = Math.max(240, Math.min(450, w * 0.36));
      const topPad = h < 480 ? 74 : 112;
      const bottomPad = h < 480 ? 104 : 148;
      const availH = Math.max(150, h - topPad - bottomPad);
      return {
        x: leftW * 0.5 + 10,
        y: topPad + availH * 0.5,
        w: leftW - 24,
        h: availH
      };
    }
    refreshLayout() {
      this.layoutScene();
    }
    layoutScene() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      if (this.bgImage) {
        const texW = this.bgImage.width || 2048;
        const texH = this.bgImage.height || 1024;
        const scale = Math.max(w / texW, h / texH);
        this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(scale);
      }
      const bulbY = Math.max(18, h * 0.085);
      this.marqueeBulbs.forEach((b, i) => {
        const bx = (i + 0.5) / this.marqueeBulbs.length * w;
        b.setPosition(bx, bulbY);
      });
      const box = this.getApparatusCenter();
      const isShort = box.h < 250;
      if (this.stage1Container && this.stage2Container) {
        if (this.isTitleMode) {
          const offset = Math.min(w * 0.34, 410);
          const s = Math.min(0.95, w / 1280);
          this.stage1Container.setPosition(w * 0.5 - offset, h * 0.54).setScale(s);
          this.stage2Container.setPosition(w * 0.5 + offset, h * 0.54).setScale(s);
        } else if (isShort) {
          this.stage1Container.setPosition(box.x - box.w * 0.24, box.y - 4);
          this.stage2Container.setPosition(box.x + box.w * 0.25, box.y - 4);
          const s = Math.min(0.66, Math.min(box.w / 380, box.h / 235));
          this.stage1Container.setScale(s);
          this.stage2Container.setScale(s);
        } else {
          this.stage1Container.setPosition(box.x, box.y - box.h * 0.24);
          this.stage2Container.setPosition(box.x, box.y + box.h * 0.26);
          const s = Math.min(0.95, Math.min(box.w / 245, box.h / 420));
          this.stage1Container.setScale(s);
          this.stage2Container.setScale(s);
        }
      }
      if (this.glowRing) {
        this.glowRing.setPosition(box.x, box.y);
      }
      if (this.stampContainer && this.stampContainer.visible) {
        this.stampContainer.setPosition(box.x, box.y);
      }
    }
    buildBoothApparatus(booth, customStage1Weights) {
      if (!this.stage1Container || !this.stage2Container) return;
      this.stage1Container.removeAll(true);
      this.stage2Container.removeAll(true);
      this.spinner1 = void 0;
      this.spinner2 = void 0;
      this.coinSprite = void 0;
      this.coinBadge = void 0;
      this.dieSprite = void 0;
      this.dieBadge = void 0;
      this.bagSprite = void 0;
      this.poppedMarble = void 0;
      this.marbleHighlight = void 0;
      this.marbleLabel = void 0;
      const s1Weights = getStage1Weights(booth, customStage1Weights);
      this.buildStageVisual(this.stage1Container, booth.stage1, s1Weights, 1);
      this.buildStageVisual(
        this.stage2Container,
        booth.stage2,
        booth.stage2.outcomes.map((o) => o.advertisedWeight),
        2
      );
      this.layoutScene();
    }
    buildStageVisual(parent, stage, weights, stageNum) {
      const plateBg = this.add.rectangle(0, stageNum === 1 ? 104 : 84, 178, 24, 2823692, 0.88).setStrokeStyle(2, 13935180, 0.9);
      const plateTxt = this.add.text(0, stageNum === 1 ? 104 : 84, `STAGE ${stageNum}: ${stage.name.toUpperCase()}`, {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: "11px",
        color: "#ffe9b8"
      }).setOrigin(0.5, 0.5);
      parent.add([plateBg, plateTxt]);
      if (stage.type === "spinner") {
        const radius = stageNum === 1 ? 82 : 66;
        const rig = this.createSpinnerRig(stage, weights, radius);
        parent.add(rig.container);
        if (stageNum === 1) this.spinner1 = rig;
        else this.spinner2 = rig;
      } else if (stage.type === "coin") {
        const shadow = this.add.ellipse(0, 48, 96, 26, 0, 0.36);
        this.coinSprite = this.add.image(0, -4, "spr_coin").setDisplaySize(108, 108);
        const badgeBg = this.add.rectangle(0, 50, 92, 24, 4528643, 0.92).setStrokeStyle(2, 15909198, 1);
        this.coinBadge = this.add.text(0, 50, "HEADS", {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: "15px",
          color: "#ffe082"
        }).setOrigin(0.5, 0.5);
        parent.add([shadow, this.coinSprite, badgeBg, this.coinBadge]);
      } else if (stage.type === "die") {
        const shadow = this.add.ellipse(0, 50, 96, 26, 0, 0.36);
        this.dieSprite = this.add.image(0, -4, "spr_die").setDisplaySize(106, 106);
        const badgeBg = this.add.rectangle(0, 50, 88, 24, 4528643, 0.92).setStrokeStyle(2, 15909198, 1);
        this.dieBadge = this.add.text(0, 50, "ROLL: 1", {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: "15px",
          color: "#ffe082"
        }).setOrigin(0.5, 0.5);
        parent.add([shadow, this.dieSprite, badgeBg, this.dieBadge]);
      } else if (stage.type === "marble_bag") {
        const shadow = this.add.ellipse(0, 52, 106, 26, 0, 0.38);
        this.bagSprite = this.add.image(-16, 0, "spr_bag").setDisplaySize(108, 108);
        this.poppedMarble = this.add.circle(46, 8, 22, 14035001, 1).setStrokeStyle(3, 16774097, 0.95);
        this.marbleHighlight = this.add.circle(39, 1, 6, 16777215, 0.72);
        this.marbleLabel = this.add.text(46, 42, "RUBY", {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: "14px",
          color: "#ffe082",
          stroke: "#2b1206",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5);
        parent.add([shadow, this.bagSprite, this.poppedMarble, this.marbleHighlight, this.marbleLabel]);
      }
    }
    createSpinnerRig(stage, weights, radius) {
      const container = this.add.container(0, -4);
      const wheel = this.add.container(0, 0);
      const dropShadow = this.add.circle(0, 6, radius + 12, 0, 0.36);
      const brassOuter = this.add.circle(0, 0, radius + 10, 12091950, 1).setStrokeStyle(4, 6043409, 1);
      const brassInner = this.add.circle(0, 0, radius + 4, 15911275, 1);
      const g = this.add.graphics();
      const totalW = weights.reduce((a, b) => a + b, 0);
      const angles = [];
      let cursor = -Math.PI / 2;
      stage.outcomes.forEach((o, i) => {
        const frac = weights[i] / totalW;
        const sweep = frac * Math.PI * 2;
        const start = cursor;
        const end = cursor + sweep;
        const mid = (start + end) * 0.5;
        cursor = end;
        const colorNum = import_phaser.default.Display.Color.HexStringToColor(o.color).color;
        g.fillStyle(colorNum, 1);
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, radius, start, end, false);
        g.closePath();
        g.fillPath();
        g.lineStyle(2.5, 16773580, 0.92);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(start) * radius, Math.sin(start) * radius);
        g.strokePath();
        g.fillStyle(16768894, 1);
        g.fillCircle(Math.cos(start) * (radius - 4), Math.sin(start) * (radius - 4), 3.5);
        const labelDist = radius * 0.62;
        const lx = Math.cos(mid) * labelDist;
        const ly = Math.sin(mid) * labelDist;
        const lbl = this.add.text(lx, ly, o.shortLabel, {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: radius >= 75 ? "20px" : "16px",
          color: "#fffdf7",
          stroke: "#241007",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5);
        wheel.add(lbl);
        angles.push({ id: o.id, start, end, mid, color: o.color, label: o.label });
      });
      wheel.addAt(g, 0);
      const hub = this.add.circle(0, 0, 14, 14197315, 1).setStrokeStyle(3, 5188619, 1);
      const hubDot = this.add.circle(0, 0, 5, 16773826, 1);
      const pointer = this.add.graphics();
      pointer.fillStyle(16766571, 1);
      pointer.lineStyle(3, 5188619, 1);
      pointer.beginPath();
      pointer.moveTo(-11, -(radius + 16));
      pointer.lineTo(11, -(radius + 16));
      pointer.lineTo(0, -(radius - 8));
      pointer.closePath();
      pointer.fillPath();
      pointer.strokePath();
      container.add([dropShadow, brassOuter, brassInner, wheel, hub, hubDot, pointer]);
      return {
        container,
        wheel,
        pointer,
        radius,
        angles,
        currentAngle: 0,
        targetAngle: 0,
        spinning: false,
        spinElapsed: 0,
        spinDuration: 0.85,
        startAngle: 0,
        lastTickSlice: -1
      };
    }
    spinRigToOutcome(rig, outcomeId, duration, fullSpins) {
      const slice = rig.angles.find((a) => a.id === outcomeId) || rig.angles[0];
      const jitter = (Math.random() - 0.5) * (slice.end - slice.start) * 0.55;
      const desiredFinal = -Math.PI / 2 - (slice.mid + jitter);
      const currentNorm = (rig.currentAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const desiredNorm = (desiredFinal % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let delta = desiredNorm - currentNorm;
      if (delta < 0) delta += Math.PI * 2;
      rig.startAngle = rig.currentAngle;
      rig.targetAngle = rig.currentAngle + fullSpins * Math.PI * 2 + delta;
      rig.spinElapsed = 0;
      rig.spinDuration = duration;
      rig.spinning = true;
      rig.lastTickSlice = -1;
    }
    animateCoin(s2Id, duration) {
      if (!this.coinSprite || !this.coinBadge) return;
      playSfx("coin", { volume: 0.55, jitter: 0.08 });
      this.tweens.killTweensOf(this.coinSprite);
      this.coinSprite.setScale(108 / 256, 108 / 256);
      this.tweens.add({
        targets: this.coinSprite,
        scaleY: 0.06,
        duration: Math.max(70, duration * 1e3 / 6),
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeInOut",
        onComplete: () => {
          if (this.coinBadge) {
            this.coinBadge.setText(s2Id.toUpperCase());
          }
        }
      });
    }
    animateDie(outcomeId, duration) {
      if (!this.dieSprite || !this.dieBadge) return;
      playSfx("dice", { volume: 0.55, jitter: 0.1 });
      this.tweens.killTweensOf(this.dieSprite);
      this.dieSprite.setAngle(0);
      this.tweens.add({
        targets: this.dieSprite,
        angle: 360,
        y: -18,
        duration: Math.max(120, duration * 500),
        yoyo: true,
        ease: "Back.easeOut",
        onComplete: () => {
          if (this.dieSprite) {
            this.dieSprite.setAngle(0);
            this.dieSprite.setY(-4);
          }
          if (this.dieBadge) {
            this.dieBadge.setText(`ROLL: ${outcomeId}`);
          }
        }
      });
    }
    animateMarbleBag(s2Id, duration) {
      if (!this.bagSprite || !this.poppedMarble || !this.marbleLabel || !this.activeBooth) return;
      playSfx("marble", { volume: 0.6, jitter: 0.1 });
      const outcome = this.activeBooth.stage2.outcomes.find((o) => o.id === s2Id);
      const colorHex = outcome ? import_phaser.default.Display.Color.HexStringToColor(outcome.color).color : 14035001;
      this.tweens.killTweensOf(this.bagSprite);
      this.tweens.add({
        targets: this.bagSprite,
        angle: { from: -10, to: 10 },
        duration: 75,
        yoyo: true,
        repeat: 2,
        onComplete: () => this.bagSprite?.setAngle(0)
      });
      this.poppedMarble.setFillStyle(colorHex, 1);
      this.poppedMarble.setScale(0.2);
      this.tweens.add({
        targets: this.poppedMarble,
        scale: 1,
        duration: Math.max(140, duration * 450),
        ease: "Back.easeOut"
      });
      this.marbleLabel.setText(outcome ? outcome.label.toUpperCase() : s2Id.toUpperCase());
    }
    spawnGoldBurst(count) {
      const pos = this.getApparatusCenter();
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 130;
        const dot = this.add.circle(pos.x, pos.y, 3 + Math.random() * 4, 16769126, 0.95).setDepth(16);
        this.sparkleParticles.push({
          dot,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.55
        });
      }
    }
    stepSimulation(dtSeconds) {
      this.elapsedTime += dtSeconds;
      this.marqueeBulbs.forEach((b, i) => {
        const pulse = 0.55 + 0.45 * Math.sin(this.elapsedTime * 4.2 + i * 0.7);
        b.setAlpha(pulse);
      });
      if (this.isTitleMode && this.spinner1 && !this.spinner1.spinning) {
        this.spinner1.currentAngle += dtSeconds * 0.85;
        this.spinner1.wheel.setRotation(this.spinner1.currentAngle);
      }
      this.updateSpinnerRig(this.spinner1, dtSeconds);
      this.updateSpinnerRig(this.spinner2, dtSeconds);
      if (this.glowRing) {
        if (this.goldGlowActive) {
          const p = 0.16 + 0.12 * Math.sin(this.elapsedTime * 5);
          this.glowRing.setFillStyle(16765517, p);
          this.glowRing.setScale(1 + 0.06 * Math.sin(this.elapsedTime * 3.5));
          if (Math.random() < dtSeconds * 7) {
            this.spawnGoldBurst(1);
          }
        } else {
          this.glowRing.setFillStyle(16765517, 0);
        }
      }
      for (let i = this.sparkleParticles.length - 1; i >= 0; i--) {
        const p = this.sparkleParticles[i];
        p.life += dtSeconds;
        if (p.life >= p.maxLife) {
          p.dot.destroy();
          this.sparkleParticles.splice(i, 1);
          continue;
        }
        p.dot.x += p.vx * dtSeconds;
        p.dot.y += p.vy * dtSeconds;
        p.vy += 120 * dtSeconds;
        p.dot.setAlpha(1 - p.life / p.maxLife);
      }
    }
    updateSpinnerRig(rig, dt) {
      if (!rig || !rig.spinning) return;
      rig.spinElapsed += dt;
      const t = Math.min(1, rig.spinElapsed / rig.spinDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      rig.currentAngle = rig.startAngle + (rig.targetAngle - rig.startAngle) * eased;
      rig.wheel.setRotation(rig.currentAngle);
      const sliceCount = rig.angles.length;
      const sliceIdx = Math.floor((rig.currentAngle % (Math.PI * 2) + Math.PI * 2) / (Math.PI * 2) * sliceCount);
      if (sliceIdx !== rig.lastTickSlice) {
        rig.lastTickSlice = sliceIdx;
        playSfx("tick", { volume: 0.35, jitter: 0.1, minGapMs: 42 });
      }
      if (t >= 1) {
        rig.spinning = false;
        rig.currentAngle = rig.targetAngle;
        rig.wheel.setRotation(rig.currentAngle);
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
  };

  // src/ui/WorkbenchUI.ts
  var WorkbenchUI = class {
    actions;
    el;
    constructor(actions) {
      this.actions = actions;
      this.el = {
        titleOverlay: document.getElementById("title-overlay"),
        titleHighscore: document.getElementById("title-highscore"),
        hudRoot: document.getElementById("hud-root"),
        boothTabs: document.getElementById("booth-tabs"),
        hudScore: document.getElementById("hud-score"),
        hudBadges: document.getElementById("hud-badges"),
        btnMute: document.getElementById("btn-mute"),
        boothTitle: document.getElementById("booth-title"),
        targetPill: document.getElementById("target-pill"),
        twistBanner: document.getElementById("twist-banner"),
        lastResultChip: document.getElementById("last-result-chip"),
        btnStampFair: document.getElementById("btn-stamp-fair"),
        btnStampRigged: document.getElementById("btn-stamp-rigged"),
        stampHintFair: document.getElementById("stamp-hint-fair"),
        stampHintRigged: document.getElementById("stamp-hint-rigged"),
        btnViewTree: document.getElementById("btn-view-tree"),
        btnViewGrid: document.getElementById("btn-view-grid"),
        step1Badge: document.getElementById("step1-badge"),
        step2Badge: document.getElementById("step2-badge"),
        instrTarget: document.getElementById("instr-target"),
        mapperInstruction: document.getElementById("mapper-instruction"),
        diagramViewport: document.getElementById("diagram-viewport"),
        theoPrompt: document.getElementById("theo-prompt"),
        theoChoices: document.getElementById("theo-choices"),
        chartPanel: document.getElementById("chart-panel"),
        trialCounter: document.getElementById("trial-counter"),
        convergenceBadge: document.getElementById("convergence-badge"),
        statExpPct: document.getElementById("stat-exp-pct"),
        statTheoPct: document.getElementById("stat-theo-pct"),
        statDrift: document.getElementById("stat-drift"),
        barsContainer: document.getElementById("bars-container"),
        tunerModal: document.getElementById("tuner-modal"),
        tunerBody: document.getElementById("tuner-body"),
        verdictModal: document.getElementById("verdict-modal"),
        verdictSeal: document.getElementById("verdict-seal"),
        verdictHeading: document.getElementById("verdict-heading"),
        verdictExplanation: document.getElementById("verdict-explanation"),
        verdictMetrics: document.getElementById("verdict-metrics"),
        btnNextBooth: document.getElementById("btn-next-booth"),
        gameoverModal: document.getElementById("gameover-modal"),
        finaleHeading: document.getElementById("finale-heading"),
        finaleScore: document.getElementById("finale-score"),
        finaleSummary: document.getElementById("finale-summary")
      };
      this.bindEvents();
    }
    bindEvents() {
      document.getElementById("btn-start")?.addEventListener("click", () => this.actions.onStart());
      document.getElementById("btn-view-tree")?.addEventListener("click", () => this.actions.onSetDiagramMode("tree"));
      document.getElementById("btn-view-grid")?.addEventListener("click", () => this.actions.onSetDiagramMode("grid"));
      document.getElementById("btn-trial-1")?.addEventListener("click", () => this.actions.onRunTrials(1));
      document.getElementById("btn-trial-10")?.addEventListener("click", () => this.actions.onRunTrials(10));
      document.getElementById("btn-trial-100")?.addEventListener("click", () => this.actions.onRunTrials(100));
      document.getElementById("btn-reset-trials")?.addEventListener("click", () => this.actions.onResetTrials());
      document.getElementById("btn-stamp-fair")?.addEventListener("click", () => this.actions.onStampVerdict("fair"));
      document.getElementById("btn-stamp-rigged")?.addEventListener("click", () => this.actions.onStampVerdict("rigged"));
      document.getElementById("btn-mute")?.addEventListener("click", () => this.actions.onToggleMute());
      document.getElementById("btn-tuner")?.addEventListener("click", () => this.el.tunerModal.classList.remove("hidden"));
      document.getElementById("btn-close-tuner")?.addEventListener("click", () => this.el.tunerModal.classList.add("hidden"));
      document.getElementById("btn-apply-tuner")?.addEventListener("click", () => this.el.tunerModal.classList.add("hidden"));
      document.getElementById("btn-restore-booth")?.addEventListener("click", () => this.actions.onSetCustomWeights(null));
      document.getElementById("btn-next-booth")?.addEventListener("click", () => {
        this.el.verdictModal.classList.add("hidden");
        this.actions.onNextBooth();
      });
      document.getElementById("btn-retry-booth")?.addEventListener("click", () => {
        this.el.verdictModal.classList.add("hidden");
        this.actions.onRetryBooth();
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.el.gameoverModal.classList.add("hidden");
        this.actions.onPlayAgain();
      });
    }
    render(screen, booth, progress, allProgress, diagramMode, score, highScore, muted, lastResultText) {
      if (screen === "title") {
        this.el.titleOverlay.classList.remove("hidden");
        this.el.hudRoot.classList.add("hud-hidden");
        this.el.titleHighscore.textContent = highScore > 0 ? `BEST AUDITOR SCORE: ${highScore} PTS` : "";
        return;
      }
      this.el.titleOverlay.classList.add("hidden");
      this.el.hudRoot.classList.remove("hud-hidden");
      this.renderBoothTabs(booth.index, allProgress);
      const badges = allProgress.filter((p) => p.audited && p.verdictCorrect).length;
      this.el.hudScore.textContent = String(score);
      this.el.hudBadges.textContent = `${badges}/${BOOTHS.length}`;
      this.el.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      this.el.boothTitle.textContent = booth.name;
      this.el.targetPill.textContent = `TARGET: ${booth.targetLabel}`;
      this.el.instrTarget.textContent = booth.targetLabel;
      if (booth.twist && progress.twistTriggered) {
        this.el.twistBanner.classList.remove("hidden");
        this.el.twistBanner.innerHTML = `<strong>${booth.twist.title}</strong> ${booth.twist.description}`;
      } else {
        this.el.twistBanner.classList.add("hidden");
      }
      if (lastResultText) {
        this.el.lastResultChip.classList.remove("hidden");
        this.el.lastResultChip.textContent = lastResultText;
      } else {
        this.el.lastResultChip.classList.add("hidden");
      }
      const outcomes = buildCompoundOutcomes(booth, progress.customStage1Weights);
      const conv = evaluateConvergence(outcomes, progress.counts, progress.trials);
      const canStamp = progress.trials >= 20 && !progress.customStage1Weights;
      this.el.btnStampFair.disabled = !canStamp;
      this.el.btnStampRigged.disabled = !canStamp;
      const hint = progress.customStage1Weights ? "Restore official booth" : progress.trials >= 20 ? "Ready to audit!" : `Need ${20 - progress.trials} more trials`;
      this.el.stampHintFair.textContent = hint;
      this.el.stampHintRigged.textContent = hint;
      this.el.btnViewTree.classList.toggle("active", diagramMode === "tree");
      this.el.btnViewGrid.classList.toggle("active", diagramMode === "grid");
      this.el.step1Badge.classList.toggle("done", progress.theoLocked);
      this.el.step1Badge.textContent = progress.theoLocked ? "\u2713" : "1";
      this.el.step2Badge.classList.toggle("done", progress.trials >= 40);
      this.el.step2Badge.textContent = progress.trials >= 40 ? "\u2713" : "2";
      if (diagramMode === "tree") {
        this.renderTreeDiagram(booth, outcomes, progress);
      } else {
        this.renderOutcomeGrid(booth, outcomes, progress);
      }
      this.renderTheoChoices(booth, progress);
      this.renderFrequencyBars(outcomes, progress, conv);
      this.renderTunerContent(booth, progress);
    }
    renderBoothTabs(activeIdx, allProgress) {
      this.el.boothTabs.innerHTML = "";
      BOOTHS.forEach((b, idx) => {
        const p = allProgress[idx];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "booth-tab" + (idx === activeIdx ? " active" : "") + (p.audited ? p.verdictCorrect ? " audited-ok" : " audited-miss" : "");
        const status = p.audited ? p.verdictCorrect ? " \u2605" : " !" : "";
        btn.textContent = `${b.shortName}${status}`;
        btn.addEventListener("click", () => this.actions.onSelectBooth(idx));
        this.el.boothTabs.appendChild(btn);
      });
    }
    renderTreeDiagram(booth, outcomes, progress) {
      const s1Weights = getStage1Weights(booth, progress.customStage1Weights);
      const s1Total = s1Weights.reduce((a, b) => a + b, 0);
      const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);
      const wrap = document.createElement("div");
      wrap.className = "tree-wrapper";
      booth.stage1.outcomes.forEach((s1, i1) => {
        const group = document.createElement("div");
        group.className = "tree-branch-group";
        const s1Node = document.createElement("div");
        s1Node.className = "tree-s1-node";
        s1Node.style.borderColor = s1.color;
        s1Node.innerHTML = `<span class="swatch" style="background:${s1.color}"></span><span class="node-lbl">${s1.label}</span><span class="node-frac">${s1Weights[i1]}/${s1Total}</span>`;
        const leavesCol = document.createElement("div");
        leavesCol.className = "tree-leaves-col";
        const matching = outcomes.filter((o) => o.s1Id === s1.id);
        matching.forEach((o) => {
          const s2Obj = booth.stage2.outcomes.find((x) => x.id === o.s2Id);
          const selected = progress.selectedKeys.includes(o.key);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tree-leaf-btn" + (selected ? " selected" : "") + (o.isFavorable && progress.theoLocked ? " favorable-locked" : "");
          btn.innerHTML = `<span class="branch-arrow">\u2500 ${s2Obj.advertisedWeight}/${s2Total} \u2192</span><span class="leaf-name">${o.s1Short}+${o.s2Short}</span><span class="leaf-prob">${o.theoNum}/${o.theoDen}</span>`;
          btn.addEventListener("click", () => this.actions.onToggleOutcomeSelect(o.key));
          leavesCol.appendChild(btn);
        });
        group.appendChild(s1Node);
        group.appendChild(leavesCol);
        wrap.appendChild(group);
      });
      this.el.diagramViewport.innerHTML = "";
      this.el.diagramViewport.appendChild(wrap);
    }
    renderOutcomeGrid(booth, outcomes, progress) {
      const s1Weights = getStage1Weights(booth, progress.customStage1Weights);
      const s1Total = s1Weights.reduce((a, b) => a + b, 0);
      const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);
      const table = document.createElement("table");
      table.className = "outcome-grid-table";
      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      const corner = document.createElement("th");
      corner.className = "grid-corner";
      corner.textContent = "S1 \\ S2";
      headRow.appendChild(corner);
      booth.stage2.outcomes.forEach((s2) => {
        const th = document.createElement("th");
        th.innerHTML = `<span>${s2.label}</span><small>${s2.advertisedWeight}/${s2Total}</small>`;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);
      const tbody = document.createElement("tbody");
      booth.stage1.outcomes.forEach((s1, i1) => {
        const tr = document.createElement("tr");
        const rowHead = document.createElement("th");
        rowHead.className = "grid-row-head";
        rowHead.innerHTML = `<span class="swatch" style="background:${s1.color}"></span>${s1.label} <small>${s1Weights[i1]}/${s1Total}</small>`;
        tr.appendChild(rowHead);
        booth.stage2.outcomes.forEach((s2) => {
          const key = `${s1.id}|${s2.id}`;
          const o = outcomes.find((x) => x.key === key);
          const selected = progress.selectedKeys.includes(key);
          const td = document.createElement("td");
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "grid-cell-btn" + (selected ? " selected" : "") + (o.isFavorable && progress.theoLocked ? " favorable-locked" : "");
          btn.innerHTML = `<strong>${o.s1Short}+${o.s2Short}</strong><span>${o.theoNum}/${o.theoDen}</span>`;
          btn.addEventListener("click", () => this.actions.onToggleOutcomeSelect(key));
          td.appendChild(btn);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      this.el.diagramViewport.innerHTML = "";
      this.el.diagramViewport.appendChild(table);
    }
    renderTheoChoices(booth, progress) {
      const target = getTargetTheoretical(booth, progress.customStage1Weights);
      const choices = generateTheoChoices(booth, progress.customStage1Weights);
      this.el.theoChoices.innerHTML = "";
      if (progress.theoLocked) {
        this.el.theoPrompt.textContent = "Theoretical Locked:";
        const lockedPill = document.createElement("div");
        lockedPill.className = "theo-locked-pill";
        lockedPill.textContent = `\u2605 P(${booth.targetLabel}) = ${target.num}/${target.den} (${formatPct(target.prob)})`;
        this.el.theoChoices.appendChild(lockedPill);
        return;
      }
      this.el.theoPrompt.textContent = `Exact P(${booth.targetLabel}):`;
      choices.forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-theo-choice";
        btn.textContent = `${c.label} (${c.pct.toFixed(1)}%)`;
        btn.addEventListener("click", () => this.actions.onPickTheoChoice(c.isCorrect, c.label));
        this.el.theoChoices.appendChild(btn);
      });
    }
    renderFrequencyBars(outcomes, progress, conv) {
      this.el.trialCounter.textContent = `${progress.trials} TRIALS`;
      this.el.statExpPct.textContent = progress.trials > 0 ? formatPct(conv.targetExpProb) : "0.0%";
      this.el.statTheoPct.textContent = formatPct(conv.targetTheoProb);
      this.el.statDrift.textContent = progress.trials > 0 ? `${(conv.targetDrift * 100).toFixed(1)}%` : "\u2014";
      this.el.chartPanel.classList.toggle("gold-converged", conv.converged);
      this.el.chartPanel.classList.toggle("rigged-alert", !conv.converged && conv.diverged);
      if (conv.converged) {
        this.el.convergenceBadge.className = "convergence-badge gold";
        this.el.convergenceBadge.textContent = "\u2605 GOLD CONVERGENCE!";
      } else if (conv.diverged) {
        this.el.convergenceBadge.className = "convergence-badge alert";
        this.el.convergenceBadge.textContent = "\u26A0 ODDS MISMATCH!";
      } else {
        this.el.convergenceBadge.className = "convergence-badge neutral";
        this.el.convergenceBadge.textContent = progress.trials < 40 ? "RUN 40+ TRIALS" : "TRACKING CURVE...";
      }
      const maxScale = Math.max(0.32, ...outcomes.map((o) => Math.max(o.theoProb * 1.45, progress.trials > 0 ? (progress.counts[o.key] || 0) / progress.trials : 0)));
      const ordered = [...outcomes].sort((a, b) => Number(b.isFavorable) - Number(a.isFavorable));
      this.el.barsContainer.innerHTML = "";
      ordered.forEach((o) => {
        const count = progress.counts[o.key] || 0;
        const expProb = progress.trials > 0 ? count / progress.trials : 0;
        const expWidthPct = Math.min(100, expProb / maxScale * 100);
        const theoMarkerPct = Math.min(98, o.theoProb / maxScale * 100);
        const close = progress.trials >= 40 && Math.abs(expProb - o.theoProb) <= 0.045;
        const row = document.createElement("div");
        row.className = "bar-row" + (o.isFavorable ? " is-target" : "") + (conv.converged || close ? " bar-gold" : "");
        row.innerHTML = `
        <div class="bar-label">
          <span class="swatch-sm" style="background:${o.s1Color}"></span>
          <span>${o.s1Short}+${o.s2Short}${o.isFavorable ? " \u2605" : ""}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${expWidthPct.toFixed(1)}%"></div>
          <div class="bar-theo-line" style="left:${theoMarkerPct.toFixed(1)}%" title="Theoretical ${formatPct(o.theoProb)}"></div>
        </div>
        <div class="bar-nums">${formatPct(expProb)} <small>/ ${formatPct(o.theoProb)}</small></div>
      `;
        this.el.barsContainer.appendChild(row);
      });
    }
    renderTunerContent(booth, progress) {
      const weights = getStage1Weights(booth, progress.customStage1Weights);
      const total = weights.reduce((a, b) => a + b, 0);
      this.el.tunerBody.innerHTML = "";
      const title = document.createElement("div");
      title.className = "tuner-section-title";
      title.textContent = `Stage 1: ${booth.stage1.name} (${progress.customStage1Weights ? "CUSTOM SANDBOX" : "OFFICIAL BOOTH"})`;
      this.el.tunerBody.appendChild(title);
      booth.stage1.outcomes.forEach((o, i) => {
        const row = document.createElement("div");
        row.className = "tuner-row";
        row.innerHTML = `
        <span class="swatch" style="background:${o.color}"></span>
        <span class="tuner-name">${o.label}</span>
        <span class="tuner-frac">${weights[i]}/${total} (${(weights[i] / total * 100).toFixed(0)}%)</span>
      `;
        const minus = document.createElement("button");
        minus.type = "button";
        minus.className = "btn-mini btn-wood";
        minus.textContent = "\u2212";
        minus.disabled = weights[i] <= 1;
        minus.addEventListener("click", () => {
          const next = [...weights];
          next[i] = Math.max(1, next[i] - 1);
          this.actions.onSetCustomWeights(next);
        });
        const plus = document.createElement("button");
        plus.type = "button";
        plus.className = "btn-mini btn-brass";
        plus.textContent = "+";
        plus.disabled = weights[i] >= 6;
        plus.addEventListener("click", () => {
          const next = [...weights];
          next[i] = Math.min(6, next[i] + 1);
          this.actions.onSetCustomWeights(next);
        });
        row.appendChild(minus);
        row.appendChild(plus);
        this.el.tunerBody.appendChild(row);
      });
    }
    showVerdictModal(booth, playerVerdict, correct, expProb, theoProb, trials, pointsEarned, hasNextBooth) {
      const trueLabel = booth.isRigged ? "RIGGED" : "FAIR";
      this.el.verdictSeal.textContent = trueLabel;
      this.el.verdictSeal.className = `verdict-stamp-seal ${booth.isRigged ? "rigged" : "fair"}`;
      this.el.verdictHeading.textContent = correct ? `SPOT-ON AUDIT! +${pointsEarned} PTS` : `MISSED AUDIT! BOOTH WAS ${trueLabel}`;
      this.el.verdictExplanation.textContent = booth.auditExplanation;
      this.el.verdictMetrics.innerHTML = `
      <div class="vm-box"><span>Your Stamp</span><strong>${playerVerdict.toUpperCase()}</strong></div>
      <div class="vm-box"><span>Theoretical</span><strong>${formatPct(theoProb)}</strong></div>
      <div class="vm-box"><span>Experimental (${trials})</span><strong>${formatPct(expProb)}</strong></div>
    `;
      this.el.btnNextBooth.textContent = hasNextBooth ? "NEXT BOOTH \u2192" : "VIEW FINAL REPORT \u2192";
      this.el.verdictModal.classList.remove("hidden");
    }
    showFinaleModal(score, badges, totalBooths) {
      this.el.finaleHeading.textContent = badges === totalBooths ? "MASTER FAIR-PLAY AUDITOR!" : "CARNIVAL AUDIT COMPLETE!";
      this.el.finaleScore.textContent = `${score} PTS`;
      this.el.finaleSummary.textContent = `You earned ${badges} out of ${totalBooths} Carnival Auditor Badges by mapping compound sample spaces and testing the Law of Large Numbers across every booth!`;
      this.el.gameoverModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  var SpinnerFairApp = class {
    game;
    scene;
    ui;
    screen = "title";
    boothIndex = 0;
    diagramMode = "tree";
    score = 0;
    highScore = 0;
    lastResultText = null;
    progressList = [];
    constructor() {
      this.resetRunState();
      this.ui = new WorkbenchUI({
        onStart: () => this.startGame(),
        onSelectBooth: (idx) => this.selectBooth(idx),
        onSetDiagramMode: (mode) => this.setDiagramMode(mode),
        onToggleOutcomeSelect: (key) => this.toggleOutcomeSelection(key),
        onPickTheoChoice: (isCorrect) => this.lockTheoreticalAnswer(isCorrect),
        onRunTrials: (count) => this.runTrials(count),
        onResetTrials: () => this.resetCurrentBoothTrials(),
        onStampVerdict: (verdict) => this.stampVerdict(verdict),
        onToggleMute: () => {
          toggleMute();
          this.renderUI();
        },
        onSetCustomWeights: (weights) => this.setCustomWeights(weights),
        onNextBooth: () => this.advanceBooth(),
        onRetryBooth: () => this.resetCurrentBoothTrials(),
        onPlayAgain: () => this.restartFullFair()
      });
      this.bootPhaser();
      this.bindKeyboardShortcuts();
      this.registerWindowGame();
      void this.hydrateSaveAndAudio();
    }
    async hydrateSaveAndAudio() {
      await initAudioAssets();
      const saved = await loadState("spinner_fair_v1", { highScore: 0 });
      this.highScore = saved.highScore || 0;
      this.renderUI();
    }
    resetRunState() {
      this.boothIndex = 0;
      this.score = 0;
      this.lastResultText = null;
      this.progressList = BOOTHS.map(() => ({
        audited: false,
        verdictCorrect: false,
        playerVerdict: null,
        theoLocked: false,
        theoBonusAwarded: false,
        trials: 0,
        counts: {},
        selectedKeys: [],
        twistTriggered: false,
        convergedOnce: false,
        customStage1Weights: null
      }));
    }
    bootPhaser() {
      this.scene = new CarnivalScene();
      this.scene.setOnReady(() => {
        this.scene.setBooth(BOOTHS[this.boothIndex], this.currentProgress().customStage1Weights);
        this.scene.setTitleMode(this.screen === "title");
      });
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#231108",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        scene: [this.scene]
      };
      this.game = new import_phaser2.default.Game(config);
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    bindKeyboardShortcuts() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === " " || e.key === "1") {
          e.preventDefault();
          this.runTrials(1);
        } else if (e.key.toLowerCase() === "f") {
          e.preventDefault();
          this.runTrials(100);
        } else if (e.key.toLowerCase() === "t") {
          e.preventDefault();
          this.setDiagramMode(this.diagramMode === "tree" ? "grid" : "tree");
        } else if (e.key.toLowerCase() === "m") {
          toggleMute();
          this.renderUI();
        }
      });
    }
    currentBooth() {
      return BOOTHS[this.boothIndex];
    }
    currentProgress() {
      return this.progressList[this.boothIndex];
    }
    startGame() {
      unlockAndStartBgm();
      playSfx("lock", { volume: 0.65 });
      this.screen = "playing";
      this.scene.setTitleMode(false);
      this.scene.setBooth(this.currentBooth(), this.currentProgress().customStage1Weights);
      this.renderUI();
    }
    selectBooth(index) {
      if (index < 0 || index >= BOOTHS.length) return;
      unlockAndStartBgm();
      playSfx("click", { volume: 0.6 });
      this.boothIndex = index;
      this.lastResultText = null;
      this.scene.setBooth(this.currentBooth(), this.currentProgress().customStage1Weights);
      const outcomes = buildCompoundOutcomes(this.currentBooth(), this.currentProgress().customStage1Weights);
      const conv = evaluateConvergence(outcomes, this.currentProgress().counts, this.currentProgress().trials);
      this.scene.setGoldGlow(conv.converged);
      this.renderUI();
    }
    setDiagramMode(mode) {
      unlockAndStartBgm();
      playSfx("click", { volume: 0.55 });
      this.diagramMode = mode;
      this.renderUI();
    }
    toggleOutcomeSelection(key) {
      unlockAndStartBgm();
      playSfx("click", { volume: 0.55, jitter: 0.08 });
      const prog = this.currentProgress();
      const idx = prog.selectedKeys.indexOf(key);
      if (idx >= 0) prog.selectedKeys.splice(idx, 1);
      else prog.selectedKeys.push(key);
      this.renderUI();
    }
    lockTheoreticalAnswer(isCorrect) {
      unlockAndStartBgm();
      const prog = this.currentProgress();
      if (prog.theoLocked) return;
      if (isCorrect) {
        prog.theoLocked = true;
        if (!prog.theoBonusAwarded) {
          prog.theoBonusAwarded = true;
          this.score += 150;
        }
        const outcomes = buildCompoundOutcomes(this.currentBooth(), prog.customStage1Weights);
        prog.selectedKeys = outcomes.filter((o) => o.isFavorable).map((o) => o.key);
        playSfx("lock", { volume: 0.75 });
      } else {
        playSfx("wrong", { volume: 0.6 });
      }
      this.renderUI();
    }
    setCustomWeights(weights) {
      unlockAndStartBgm();
      playSfx("click", { volume: 0.5 });
      const prog = this.currentProgress();
      prog.customStage1Weights = weights;
      prog.trials = 0;
      prog.counts = {};
      prog.theoLocked = false;
      prog.twistTriggered = false;
      prog.convergedOnce = false;
      this.lastResultText = null;
      this.scene.setBooth(this.currentBooth(), weights);
      this.scene.setGoldGlow(false);
      this.renderUI();
    }
    resetCurrentBoothTrials() {
      unlockAndStartBgm();
      playSfx("click", { volume: 0.55 });
      const prog = this.currentProgress();
      prog.trials = 0;
      prog.counts = {};
      prog.twistTriggered = false;
      prog.convergedOnce = false;
      this.lastResultText = null;
      this.scene.setGoldGlow(false);
      this.renderUI();
    }
    runTrials(count) {
      unlockAndStartBgm();
      const booth = this.currentBooth();
      const prog = this.currentProgress();
      let lastS1 = booth.stage1.outcomes[0];
      let lastS2 = booth.stage2.outcomes[0];
      let justTriggeredTwist = false;
      for (let i = 0; i < count; i++) {
        const nextTrialNum = prog.trials + 1;
        if (booth.twist && !prog.customStage1Weights && !prog.twistTriggered && nextTrialNum >= booth.twist.triggerTrial) {
          prog.twistTriggered = true;
          justTriggeredTwist = true;
        }
        const useSwapped = Boolean(
          booth.twist && booth.twist.changesProbabilities && prog.twistTriggered && !prog.customStage1Weights
        );
        const s1 = pickWeightedOutcome(booth.stage1.outcomes, useSwapped, prog.customStage1Weights);
        const s2 = pickWeightedOutcome(booth.stage2.outcomes, useSwapped, null);
        const key = `${s1.id}|${s2.id}`;
        prog.counts[key] = (prog.counts[key] || 0) + 1;
        prog.trials = nextTrialNum;
        lastS1 = s1;
        lastS2 = s2;
      }
      const isFav = booth.isFavorable(lastS1.id, lastS2.id);
      this.lastResultText = `LAST: ${lastS1.label} + ${lastS2.label}${isFav ? " \u2605 HIT!" : ""}`;
      this.scene.animateTrial(lastS1.id, lastS2.id, count > 1);
      if (justTriggeredTwist) {
        playSfx("swap", { volume: 0.8 });
        this.scene.triggerMysterySwapEffect();
      }
      const outcomes = buildCompoundOutcomes(booth, prog.customStage1Weights);
      const conv = evaluateConvergence(outcomes, prog.counts, prog.trials);
      this.scene.setGoldGlow(conv.converged);
      if (conv.converged && !prog.convergedOnce) {
        prog.convergedOnce = true;
        playSfx("gold", { volume: 0.78 });
      }
      this.renderUI();
    }
    stampVerdict(verdict) {
      unlockAndStartBgm();
      const booth = this.currentBooth();
      const prog = this.currentProgress();
      if (prog.trials < 20 || prog.customStage1Weights) return;
      const trueVerdict = booth.isRigged ? "rigged" : "fair";
      const correct = verdict === trueVerdict;
      playSfx("stamp", { volume: 0.85 });
      this.scene.playStampSlam(verdict);
      let pts = 0;
      if (!prog.audited) {
        prog.audited = true;
        prog.verdictCorrect = correct;
        prog.playerVerdict = verdict;
        if (correct) {
          pts = 300 + (prog.theoLocked ? 100 : 0);
          this.score += pts;
          setTimeout(() => playSfx("win", { volume: 0.75 }), 180);
        } else {
          setTimeout(() => playSfx("wrong", { volume: 0.65 }), 180);
        }
      } else if (correct && !prog.verdictCorrect) {
        prog.verdictCorrect = true;
        prog.playerVerdict = verdict;
        pts = 150;
        this.score += pts;
        setTimeout(() => playSfx("win", { volume: 0.75 }), 180);
      }
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState("spinner_fair_v1", { highScore: this.highScore });
      }
      const outcomes = buildCompoundOutcomes(booth, null);
      const conv = evaluateConvergence(outcomes, prog.counts, prog.trials);
      const hasNext = this.progressList.some((p) => !p.audited) || this.boothIndex < BOOTHS.length - 1;
      this.renderUI();
      this.ui.showVerdictModal(
        booth,
        verdict,
        correct,
        conv.targetExpProb,
        conv.targetTheoProb,
        prog.trials,
        pts,
        hasNext
      );
    }
    advanceBooth() {
      const nextUnaudited = this.progressList.findIndex((p, idx) => idx > this.boothIndex && !p.audited);
      if (nextUnaudited >= 0) {
        this.selectBooth(nextUnaudited);
        return;
      }
      const anyUnaudited = this.progressList.findIndex((p) => !p.audited);
      if (anyUnaudited >= 0) {
        this.selectBooth(anyUnaudited);
        return;
      }
      this.screen = "gameover";
      const badges = this.progressList.filter((p) => p.audited && p.verdictCorrect).length;
      playSfx("win", { volume: 0.85 });
      this.ui.showFinaleModal(this.score, badges, BOOTHS.length);
      this.renderUI();
    }
    restartFullFair() {
      this.resetRunState();
      this.screen = "playing";
      this.scene.setTitleMode(false);
      this.scene.setBooth(this.currentBooth(), null);
      this.scene.setGoldGlow(false);
      this.renderUI();
    }
    buildSnapshot() {
      const booth = this.currentBooth();
      const prog = this.currentProgress();
      const outcomes = buildCompoundOutcomes(booth, prog.customStage1Weights);
      const conv = evaluateConvergence(outcomes, prog.counts, prog.trials);
      const badges = this.progressList.filter((p) => p.audited && p.verdictCorrect).length;
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: 3,
        boothIndex: this.boothIndex,
        boothName: booth.name,
        diagramMode: this.diagramMode,
        trials: prog.trials,
        targetHits: conv.targetHits,
        theoProb: conv.targetTheoProb,
        expProb: conv.targetExpProb,
        converged: conv.converged,
        diverged: conv.diverged,
        theoLocked: prog.theoLocked,
        twistTriggered: prog.twistTriggered,
        badgesEarned: badges,
        totalBooths: BOOTHS.length,
        muted: isMuted(),
        player: {
          x: 0,
          y: 0,
          auditorRank: badges >= 4 ? "Master Auditor" : badges >= 2 ? "Senior Auditor" : "Junior Auditor"
        }
      };
    }
    renderUI() {
      this.ui.render(
        this.screen,
        this.currentBooth(),
        this.currentProgress(),
        this.progressList,
        this.diagramMode,
        this.score,
        this.highScore,
        isMuted(),
        this.lastResultText
      );
      if (this.scene && this.scene.scene?.isActive()) {
        requestAnimationFrame(() => this.scene.refreshLayout());
      }
    }
    registerWindowGame() {
      const app = this;
      window.game = {
        get state() {
          return app.buildSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app.scene.stepSimulation(dt);
          }
        },
        pause() {
          app.game.loop.sleep();
        },
        resume() {
          app.game.loop.wake();
        },
        startGame: () => app.startGame(),
        selectBooth: (i) => app.selectBooth(i),
        setDiagramMode: (m) => app.setDiagramMode(m),
        runTrials: (n) => app.runTrials(n),
        lockTheoreticalAnswer: (c) => app.lockTheoreticalAnswer(c),
        stampVerdict: (v) => app.stampVerdict(v)
      };
    }
  };
  document.fonts.ready.then(() => {
    new SpinnerFairApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUFRNllkby9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2Jvb3Rocy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc3RhZ2UvQ2Fybml2YWxTY2VuZS50cyIsICIuLi9zcmMvdWkvV29ya2JlbmNoVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEJvb3RoUHJvZ3Jlc3MsIERpYWdyYW1Nb2RlLCBHYW1lU25hcHNob3QsIFNjcmVlblN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQge1xuICBCT09USFMsXG4gIGJ1aWxkQ29tcG91bmRPdXRjb21lcyxcbiAgZXZhbHVhdGVDb252ZXJnZW5jZSxcbiAgcGlja1dlaWdodGVkT3V0Y29tZSxcbn0gZnJvbSAnLi9ib290aHMnO1xuaW1wb3J0IHsgaW5pdEF1ZGlvQXNzZXRzLCBpc011dGVkLCBwbGF5U2Z4LCB0b2dnbGVNdXRlLCB1bmxvY2tBbmRTdGFydEJnbSB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ2Fybml2YWxTY2VuZSB9IGZyb20gJy4vc3RhZ2UvQ2Fybml2YWxTY2VuZSc7XG5pbXBvcnQgeyBXb3JrYmVuY2hVSSB9IGZyb20gJy4vdWkvV29ya2JlbmNoVUknO1xuXG5pbnRlcmZhY2UgU2F2ZWRGYWlyRGF0YSB7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xufVxuXG5jbGFzcyBTcGlubmVyRmFpckFwcCB7XG4gIHByaXZhdGUgZ2FtZSE6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIHNjZW5lITogQ2Fybml2YWxTY2VuZTtcbiAgcHJpdmF0ZSB1aSE6IFdvcmtiZW5jaFVJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYm9vdGhJbmRleCA9IDA7XG4gIHByaXZhdGUgZGlhZ3JhbU1vZGU6IERpYWdyYW1Nb2RlID0gJ3RyZWUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIGxhc3RSZXN1bHRUZXh0OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcm9ncmVzc0xpc3Q6IEJvb3RoUHJvZ3Jlc3NbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMucmVzZXRSdW5TdGF0ZSgpO1xuICAgIHRoaXMudWkgPSBuZXcgV29ya2JlbmNoVUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uU2VsZWN0Qm9vdGg6IChpZHgpID0+IHRoaXMuc2VsZWN0Qm9vdGgoaWR4KSxcbiAgICAgIG9uU2V0RGlhZ3JhbU1vZGU6IChtb2RlKSA9PiB0aGlzLnNldERpYWdyYW1Nb2RlKG1vZGUpLFxuICAgICAgb25Ub2dnbGVPdXRjb21lU2VsZWN0OiAoa2V5KSA9PiB0aGlzLnRvZ2dsZU91dGNvbWVTZWxlY3Rpb24oa2V5KSxcbiAgICAgIG9uUGlja1RoZW9DaG9pY2U6IChpc0NvcnJlY3QpID0+IHRoaXMubG9ja1RoZW9yZXRpY2FsQW5zd2VyKGlzQ29ycmVjdCksXG4gICAgICBvblJ1blRyaWFsczogKGNvdW50KSA9PiB0aGlzLnJ1blRyaWFscyhjb3VudCksXG4gICAgICBvblJlc2V0VHJpYWxzOiAoKSA9PiB0aGlzLnJlc2V0Q3VycmVudEJvb3RoVHJpYWxzKCksXG4gICAgICBvblN0YW1wVmVyZGljdDogKHZlcmRpY3QpID0+IHRoaXMuc3RhbXBWZXJkaWN0KHZlcmRpY3QpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICAgIHRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfSxcbiAgICAgIG9uU2V0Q3VzdG9tV2VpZ2h0czogKHdlaWdodHMpID0+IHRoaXMuc2V0Q3VzdG9tV2VpZ2h0cyh3ZWlnaHRzKSxcbiAgICAgIG9uTmV4dEJvb3RoOiAoKSA9PiB0aGlzLmFkdmFuY2VCb290aCgpLFxuICAgICAgb25SZXRyeUJvb3RoOiAoKSA9PiB0aGlzLnJlc2V0Q3VycmVudEJvb3RoVHJpYWxzKCksXG4gICAgICBvblBsYXlBZ2FpbjogKCkgPT4gdGhpcy5yZXN0YXJ0RnVsbEZhaXIoKSxcbiAgICB9KTtcblxuICAgIHRoaXMuYm9vdFBoYXNlcigpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkU2hvcnRjdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVNhdmVBbmRBdWRpbygpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZUFuZEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IGluaXRBdWRpb0Fzc2V0cygpO1xuICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkRmFpckRhdGE+KCdzcGlubmVyX2ZhaXJfdjEnLCB7IGhpZ2hTY29yZTogMCB9KTtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IHNhdmVkLmhpZ2hTY29yZSB8fCAwO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRSdW5TdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJvb3RoSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGFzdFJlc3VsdFRleHQgPSBudWxsO1xuICAgIHRoaXMucHJvZ3Jlc3NMaXN0ID0gQk9PVEhTLm1hcCgoKSA9PiAoe1xuICAgICAgYXVkaXRlZDogZmFsc2UsXG4gICAgICB2ZXJkaWN0Q29ycmVjdDogZmFsc2UsXG4gICAgICBwbGF5ZXJWZXJkaWN0OiBudWxsLFxuICAgICAgdGhlb0xvY2tlZDogZmFsc2UsXG4gICAgICB0aGVvQm9udXNBd2FyZGVkOiBmYWxzZSxcbiAgICAgIHRyaWFsczogMCxcbiAgICAgIGNvdW50czoge30sXG4gICAgICBzZWxlY3RlZEtleXM6IFtdLFxuICAgICAgdHdpc3RUcmlnZ2VyZWQ6IGZhbHNlLFxuICAgICAgY29udmVyZ2VkT25jZTogZmFsc2UsXG4gICAgICBjdXN0b21TdGFnZTFXZWlnaHRzOiBudWxsLFxuICAgIH0pKTtcbiAgfVxuXG4gIHByaXZhdGUgYm9vdFBoYXNlcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5lID0gbmV3IENhcm5pdmFsU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLnNldE9uUmVhZHkoKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zZXRCb290aChCT09USFNbdGhpcy5ib290aEluZGV4XSwgdGhpcy5jdXJyZW50UHJvZ3Jlc3MoKS5jdXN0b21TdGFnZTFXZWlnaHRzKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0VGl0bGVNb2RlKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMjMxMTA4JyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfTtcblxuICAgIHRoaXMuZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuICAgIHRoaXMuZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRTaG9ydGN1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJzEnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5ydW5UcmlhbHMoMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdmJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMucnVuVHJpYWxzKDEwMCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICd0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0RGlhZ3JhbU1vZGUodGhpcy5kaWFncmFtTW9kZSA9PT0gJ3RyZWUnID8gJ2dyaWQnIDogJ3RyZWUnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nKSB7XG4gICAgICAgIHRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjdXJyZW50Qm9vdGgoKSB7XG4gICAgcmV0dXJuIEJPT1RIU1t0aGlzLmJvb3RoSW5kZXhdO1xuICB9XG5cbiAgcHJpdmF0ZSBjdXJyZW50UHJvZ3Jlc3MoKSB7XG4gICAgcmV0dXJuIHRoaXMucHJvZ3Jlc3NMaXN0W3RoaXMuYm9vdGhJbmRleF07XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgcGxheVNmeCgnbG9jaycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NlbmUuc2V0VGl0bGVNb2RlKGZhbHNlKTtcbiAgICB0aGlzLnNjZW5lLnNldEJvb3RoKHRoaXMuY3VycmVudEJvb3RoKCksIHRoaXMuY3VycmVudFByb2dyZXNzKCkuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdEJvb3RoKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaW5kZXggPCAwIHx8IGluZGV4ID49IEJPT1RIUy5sZW5ndGgpIHJldHVybjtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNiB9KTtcbiAgICB0aGlzLmJvb3RoSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLmxhc3RSZXN1bHRUZXh0ID0gbnVsbDtcbiAgICB0aGlzLnNjZW5lLnNldEJvb3RoKHRoaXMuY3VycmVudEJvb3RoKCksIHRoaXMuY3VycmVudFByb2dyZXNzKCkuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3Qgb3V0Y29tZXMgPSBidWlsZENvbXBvdW5kT3V0Y29tZXModGhpcy5jdXJyZW50Qm9vdGgoKSwgdGhpcy5jdXJyZW50UHJvZ3Jlc3MoKS5jdXN0b21TdGFnZTFXZWlnaHRzKTtcbiAgICBjb25zdCBjb252ID0gZXZhbHVhdGVDb252ZXJnZW5jZShvdXRjb21lcywgdGhpcy5jdXJyZW50UHJvZ3Jlc3MoKS5jb3VudHMsIHRoaXMuY3VycmVudFByb2dyZXNzKCkudHJpYWxzKTtcbiAgICB0aGlzLnNjZW5lLnNldEdvbGRHbG93KGNvbnYuY29udmVyZ2VkKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0RGlhZ3JhbU1vZGUobW9kZTogRGlhZ3JhbU1vZGUpOiB2b2lkIHtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgdGhpcy5kaWFncmFtTW9kZSA9IG1vZGU7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU91dGNvbWVTZWxlY3Rpb24oa2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wOCB9KTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5jdXJyZW50UHJvZ3Jlc3MoKTtcbiAgICBjb25zdCBpZHggPSBwcm9nLnNlbGVjdGVkS2V5cy5pbmRleE9mKGtleSk7XG4gICAgaWYgKGlkeCA+PSAwKSBwcm9nLnNlbGVjdGVkS2V5cy5zcGxpY2UoaWR4LCAxKTtcbiAgICBlbHNlIHByb2cuc2VsZWN0ZWRLZXlzLnB1c2goa2V5KTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgbG9ja1RoZW9yZXRpY2FsQW5zd2VyKGlzQ29ycmVjdDogYm9vbGVhbik6IHZvaWQge1xuICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgcHJvZyA9IHRoaXMuY3VycmVudFByb2dyZXNzKCk7XG4gICAgaWYgKHByb2cudGhlb0xvY2tlZCkgcmV0dXJuO1xuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHByb2cudGhlb0xvY2tlZCA9IHRydWU7XG4gICAgICBpZiAoIXByb2cudGhlb0JvbnVzQXdhcmRlZCkge1xuICAgICAgICBwcm9nLnRoZW9Cb251c0F3YXJkZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgIH1cbiAgICAgIC8vIEF1dG8taGlnaGxpZ2h0IGZhdm9yYWJsZSBvdXRjb21lcyBpbiB0aGUgZGlhZ3JhbSBzbyBzdHVkZW50cyBzZWUgdGhlIGV4YWN0IG1hdGNoXG4gICAgICBjb25zdCBvdXRjb21lcyA9IGJ1aWxkQ29tcG91bmRPdXRjb21lcyh0aGlzLmN1cnJlbnRCb290aCgpLCBwcm9nLmN1c3RvbVN0YWdlMVdlaWdodHMpO1xuICAgICAgcHJvZy5zZWxlY3RlZEtleXMgPSBvdXRjb21lcy5maWx0ZXIoKG8pID0+IG8uaXNGYXZvcmFibGUpLm1hcCgobykgPT4gby5rZXkpO1xuICAgICAgcGxheVNmeCgnbG9jaycsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBwbGF5U2Z4KCd3cm9uZycsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDdXN0b21XZWlnaHRzKHdlaWdodHM6IG51bWJlcltdIHwgbnVsbCk6IHZvaWQge1xuICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgcGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41IH0pO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmN1cnJlbnRQcm9ncmVzcygpO1xuICAgIHByb2cuY3VzdG9tU3RhZ2UxV2VpZ2h0cyA9IHdlaWdodHM7XG4gICAgcHJvZy50cmlhbHMgPSAwO1xuICAgIHByb2cuY291bnRzID0ge307XG4gICAgcHJvZy50aGVvTG9ja2VkID0gZmFsc2U7XG4gICAgcHJvZy50d2lzdFRyaWdnZXJlZCA9IGZhbHNlO1xuICAgIHByb2cuY29udmVyZ2VkT25jZSA9IGZhbHNlO1xuICAgIHRoaXMubGFzdFJlc3VsdFRleHQgPSBudWxsO1xuICAgIHRoaXMuc2NlbmUuc2V0Qm9vdGgodGhpcy5jdXJyZW50Qm9vdGgoKSwgd2VpZ2h0cyk7XG4gICAgdGhpcy5zY2VuZS5zZXRHb2xkR2xvdyhmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0Q3VycmVudEJvb3RoVHJpYWxzKCk6IHZvaWQge1xuICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgcGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5jdXJyZW50UHJvZ3Jlc3MoKTtcbiAgICBwcm9nLnRyaWFscyA9IDA7XG4gICAgcHJvZy5jb3VudHMgPSB7fTtcbiAgICBwcm9nLnR3aXN0VHJpZ2dlcmVkID0gZmFsc2U7XG4gICAgcHJvZy5jb252ZXJnZWRPbmNlID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0UmVzdWx0VGV4dCA9IG51bGw7XG4gICAgdGhpcy5zY2VuZS5zZXRHb2xkR2xvdyhmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHJ1blRyaWFscyhjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBib290aCA9IHRoaXMuY3VycmVudEJvb3RoKCk7XG4gICAgY29uc3QgcHJvZyA9IHRoaXMuY3VycmVudFByb2dyZXNzKCk7XG5cbiAgICBsZXQgbGFzdFMxID0gYm9vdGguc3RhZ2UxLm91dGNvbWVzWzBdO1xuICAgIGxldCBsYXN0UzIgPSBib290aC5zdGFnZTIub3V0Y29tZXNbMF07XG4gICAgbGV0IGp1c3RUcmlnZ2VyZWRUd2lzdCA9IGZhbHNlO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBuZXh0VHJpYWxOdW0gPSBwcm9nLnRyaWFscyArIDE7XG4gICAgICBpZiAoXG4gICAgICAgIGJvb3RoLnR3aXN0ICYmXG4gICAgICAgICFwcm9nLmN1c3RvbVN0YWdlMVdlaWdodHMgJiZcbiAgICAgICAgIXByb2cudHdpc3RUcmlnZ2VyZWQgJiZcbiAgICAgICAgbmV4dFRyaWFsTnVtID49IGJvb3RoLnR3aXN0LnRyaWdnZXJUcmlhbFxuICAgICAgKSB7XG4gICAgICAgIHByb2cudHdpc3RUcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgICBqdXN0VHJpZ2dlcmVkVHdpc3QgPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB1c2VTd2FwcGVkID0gQm9vbGVhbihcbiAgICAgICAgYm9vdGgudHdpc3QgJiZcbiAgICAgICAgICBib290aC50d2lzdC5jaGFuZ2VzUHJvYmFiaWxpdGllcyAmJlxuICAgICAgICAgIHByb2cudHdpc3RUcmlnZ2VyZWQgJiZcbiAgICAgICAgICAhcHJvZy5jdXN0b21TdGFnZTFXZWlnaHRzXG4gICAgICApO1xuXG4gICAgICBjb25zdCBzMSA9IHBpY2tXZWlnaHRlZE91dGNvbWUoYm9vdGguc3RhZ2UxLm91dGNvbWVzLCB1c2VTd2FwcGVkLCBwcm9nLmN1c3RvbVN0YWdlMVdlaWdodHMpO1xuICAgICAgY29uc3QgczIgPSBwaWNrV2VpZ2h0ZWRPdXRjb21lKGJvb3RoLnN0YWdlMi5vdXRjb21lcywgdXNlU3dhcHBlZCwgbnVsbCk7XG4gICAgICBjb25zdCBrZXkgPSBgJHtzMS5pZH18JHtzMi5pZH1gO1xuICAgICAgcHJvZy5jb3VudHNba2V5XSA9IChwcm9nLmNvdW50c1trZXldIHx8IDApICsgMTtcbiAgICAgIHByb2cudHJpYWxzID0gbmV4dFRyaWFsTnVtO1xuICAgICAgbGFzdFMxID0gczE7XG4gICAgICBsYXN0UzIgPSBzMjtcbiAgICB9XG5cbiAgICBjb25zdCBpc0ZhdiA9IGJvb3RoLmlzRmF2b3JhYmxlKGxhc3RTMS5pZCwgbGFzdFMyLmlkKTtcbiAgICB0aGlzLmxhc3RSZXN1bHRUZXh0ID0gYExBU1Q6ICR7bGFzdFMxLmxhYmVsfSArICR7bGFzdFMyLmxhYmVsfSR7aXNGYXYgPyAnIFx1MjYwNSBISVQhJyA6ICcnfWA7XG4gICAgdGhpcy5zY2VuZS5hbmltYXRlVHJpYWwobGFzdFMxLmlkLCBsYXN0UzIuaWQsIGNvdW50ID4gMSk7XG5cbiAgICBpZiAoanVzdFRyaWdnZXJlZFR3aXN0KSB7XG4gICAgICBwbGF5U2Z4KCdzd2FwJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlck15c3RlcnlTd2FwRWZmZWN0KCk7XG4gICAgfVxuXG4gICAgY29uc3Qgb3V0Y29tZXMgPSBidWlsZENvbXBvdW5kT3V0Y29tZXMoYm9vdGgsIHByb2cuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3QgY29udiA9IGV2YWx1YXRlQ29udmVyZ2VuY2Uob3V0Y29tZXMsIHByb2cuY291bnRzLCBwcm9nLnRyaWFscyk7XG4gICAgdGhpcy5zY2VuZS5zZXRHb2xkR2xvdyhjb252LmNvbnZlcmdlZCk7XG4gICAgaWYgKGNvbnYuY29udmVyZ2VkICYmICFwcm9nLmNvbnZlcmdlZE9uY2UpIHtcbiAgICAgIHByb2cuY29udmVyZ2VkT25jZSA9IHRydWU7XG4gICAgICBwbGF5U2Z4KCdnb2xkJywgeyB2b2x1bWU6IDAuNzggfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIHN0YW1wVmVyZGljdCh2ZXJkaWN0OiAnZmFpcicgfCAncmlnZ2VkJyk6IHZvaWQge1xuICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgYm9vdGggPSB0aGlzLmN1cnJlbnRCb290aCgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGlmIChwcm9nLnRyaWFscyA8IDIwIHx8IHByb2cuY3VzdG9tU3RhZ2UxV2VpZ2h0cykgcmV0dXJuO1xuXG4gICAgY29uc3QgdHJ1ZVZlcmRpY3QgPSBib290aC5pc1JpZ2dlZCA/ICdyaWdnZWQnIDogJ2ZhaXInO1xuICAgIGNvbnN0IGNvcnJlY3QgPSB2ZXJkaWN0ID09PSB0cnVlVmVyZGljdDtcblxuICAgIHBsYXlTZngoJ3N0YW1wJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgdGhpcy5zY2VuZS5wbGF5U3RhbXBTbGFtKHZlcmRpY3QpO1xuXG4gICAgbGV0IHB0cyA9IDA7XG4gICAgaWYgKCFwcm9nLmF1ZGl0ZWQpIHtcbiAgICAgIHByb2cuYXVkaXRlZCA9IHRydWU7XG4gICAgICBwcm9nLnZlcmRpY3RDb3JyZWN0ID0gY29ycmVjdDtcbiAgICAgIHByb2cucGxheWVyVmVyZGljdCA9IHZlcmRpY3Q7XG4gICAgICBpZiAoY29ycmVjdCkge1xuICAgICAgICBwdHMgPSAzMDAgKyAocHJvZy50aGVvTG9ja2VkID8gMTAwIDogMCk7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHBsYXlTZngoJ3dpbicsIHsgdm9sdW1lOiAwLjc1IH0pLCAxODApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiBwbGF5U2Z4KCd3cm9uZycsIHsgdm9sdW1lOiAwLjY1IH0pLCAxODApO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoY29ycmVjdCAmJiAhcHJvZy52ZXJkaWN0Q29ycmVjdCkge1xuICAgICAgcHJvZy52ZXJkaWN0Q29ycmVjdCA9IHRydWU7XG4gICAgICBwcm9nLnBsYXllclZlcmRpY3QgPSB2ZXJkaWN0O1xuICAgICAgcHRzID0gMTUwO1xuICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHBsYXlTZngoJ3dpbicsIHsgdm9sdW1lOiAwLjc1IH0pLCAxODApO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdzcGlubmVyX2ZhaXJfdjEnLCB7IGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgb3V0Y29tZXMgPSBidWlsZENvbXBvdW5kT3V0Y29tZXMoYm9vdGgsIG51bGwpO1xuICAgIGNvbnN0IGNvbnYgPSBldmFsdWF0ZUNvbnZlcmdlbmNlKG91dGNvbWVzLCBwcm9nLmNvdW50cywgcHJvZy50cmlhbHMpO1xuICAgIGNvbnN0IGhhc05leHQgPSB0aGlzLnByb2dyZXNzTGlzdC5zb21lKChwKSA9PiAhcC5hdWRpdGVkKSB8fCB0aGlzLmJvb3RoSW5kZXggPCBCT09USFMubGVuZ3RoIC0gMTtcblxuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB0aGlzLnVpLnNob3dWZXJkaWN0TW9kYWwoXG4gICAgICBib290aCxcbiAgICAgIHZlcmRpY3QsXG4gICAgICBjb3JyZWN0LFxuICAgICAgY29udi50YXJnZXRFeHBQcm9iLFxuICAgICAgY29udi50YXJnZXRUaGVvUHJvYixcbiAgICAgIHByb2cudHJpYWxzLFxuICAgICAgcHRzLFxuICAgICAgaGFzTmV4dFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VCb290aCgpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0VW5hdWRpdGVkID0gdGhpcy5wcm9ncmVzc0xpc3QuZmluZEluZGV4KChwLCBpZHgpID0+IGlkeCA+IHRoaXMuYm9vdGhJbmRleCAmJiAhcC5hdWRpdGVkKTtcbiAgICBpZiAobmV4dFVuYXVkaXRlZCA+PSAwKSB7XG4gICAgICB0aGlzLnNlbGVjdEJvb3RoKG5leHRVbmF1ZGl0ZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBhbnlVbmF1ZGl0ZWQgPSB0aGlzLnByb2dyZXNzTGlzdC5maW5kSW5kZXgoKHApID0+ICFwLmF1ZGl0ZWQpO1xuICAgIGlmIChhbnlVbmF1ZGl0ZWQgPj0gMCkge1xuICAgICAgdGhpcy5zZWxlY3RCb290aChhbnlVbmF1ZGl0ZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICAvLyBBbGwgNCBib290aHMgYXVkaXRlZCAtPiBzaG93IEdyYW5kIEZpbmFsZSFcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgY29uc3QgYmFkZ2VzID0gdGhpcy5wcm9ncmVzc0xpc3QuZmlsdGVyKChwKSA9PiBwLmF1ZGl0ZWQgJiYgcC52ZXJkaWN0Q29ycmVjdCkubGVuZ3RoO1xuICAgIHBsYXlTZngoJ3dpbicsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMudWkuc2hvd0ZpbmFsZU1vZGFsKHRoaXMuc2NvcmUsIGJhZGdlcywgQk9PVEhTLmxlbmd0aCk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXN0YXJ0RnVsbEZhaXIoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldFJ1blN0YXRlKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY2VuZS5zZXRUaXRsZU1vZGUoZmFsc2UpO1xuICAgIHRoaXMuc2NlbmUuc2V0Qm9vdGgodGhpcy5jdXJyZW50Qm9vdGgoKSwgbnVsbCk7XG4gICAgdGhpcy5zY2VuZS5zZXRHb2xkR2xvdyhmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNuYXBzaG90KCk6IEdhbWVTbmFwc2hvdCB7XG4gICAgY29uc3QgYm9vdGggPSB0aGlzLmN1cnJlbnRCb290aCgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGNvbnN0IG91dGNvbWVzID0gYnVpbGRDb21wb3VuZE91dGNvbWVzKGJvb3RoLCBwcm9nLmN1c3RvbVN0YWdlMVdlaWdodHMpO1xuICAgIGNvbnN0IGNvbnYgPSBldmFsdWF0ZUNvbnZlcmdlbmNlKG91dGNvbWVzLCBwcm9nLmNvdW50cywgcHJvZy50cmlhbHMpO1xuICAgIGNvbnN0IGJhZGdlcyA9IHRoaXMucHJvZ3Jlc3NMaXN0LmZpbHRlcigocCkgPT4gcC5hdWRpdGVkICYmIHAudmVyZGljdENvcnJlY3QpLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgYm9vdGhJbmRleDogdGhpcy5ib290aEluZGV4LFxuICAgICAgYm9vdGhOYW1lOiBib290aC5uYW1lLFxuICAgICAgZGlhZ3JhbU1vZGU6IHRoaXMuZGlhZ3JhbU1vZGUsXG4gICAgICB0cmlhbHM6IHByb2cudHJpYWxzLFxuICAgICAgdGFyZ2V0SGl0czogY29udi50YXJnZXRIaXRzLFxuICAgICAgdGhlb1Byb2I6IGNvbnYudGFyZ2V0VGhlb1Byb2IsXG4gICAgICBleHBQcm9iOiBjb252LnRhcmdldEV4cFByb2IsXG4gICAgICBjb252ZXJnZWQ6IGNvbnYuY29udmVyZ2VkLFxuICAgICAgZGl2ZXJnZWQ6IGNvbnYuZGl2ZXJnZWQsXG4gICAgICB0aGVvTG9ja2VkOiBwcm9nLnRoZW9Mb2NrZWQsXG4gICAgICB0d2lzdFRyaWdnZXJlZDogcHJvZy50d2lzdFRyaWdnZXJlZCxcbiAgICAgIGJhZGdlc0Vhcm5lZDogYmFkZ2VzLFxuICAgICAgdG90YWxCb290aHM6IEJPT1RIUy5sZW5ndGgsXG4gICAgICBtdXRlZDogaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIGF1ZGl0b3JSYW5rOiBiYWRnZXMgPj0gNCA/ICdNYXN0ZXIgQXVkaXRvcicgOiBiYWRnZXMgPj0gMiA/ICdTZW5pb3IgQXVkaXRvcicgOiAnSnVuaW9yIEF1ZGl0b3InLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVSSgpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnJlbmRlcihcbiAgICAgIHRoaXMuc2NyZWVuLFxuICAgICAgdGhpcy5jdXJyZW50Qm9vdGgoKSxcbiAgICAgIHRoaXMuY3VycmVudFByb2dyZXNzKCksXG4gICAgICB0aGlzLnByb2dyZXNzTGlzdCxcbiAgICAgIHRoaXMuZGlhZ3JhbU1vZGUsXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5oaWdoU2NvcmUsXG4gICAgICBpc011dGVkKCksXG4gICAgICB0aGlzLmxhc3RSZXN1bHRUZXh0XG4gICAgKTtcbiAgICBpZiAodGhpcy5zY2VuZSAmJiB0aGlzLnNjZW5lLnNjZW5lPy5pc0FjdGl2ZSgpKSB7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5zY2VuZS5yZWZyZXNoTGF5b3V0KCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBhcHAuYnVpbGRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgYXBwLnNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBhcHAuZ2FtZS5sb29wLnNsZWVwKCk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBhcHAuZ2FtZS5sb29wLndha2UoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6ICgpID0+IGFwcC5zdGFydEdhbWUoKSxcbiAgICAgIHNlbGVjdEJvb3RoOiAoaTogbnVtYmVyKSA9PiBhcHAuc2VsZWN0Qm9vdGgoaSksXG4gICAgICBzZXREaWFncmFtTW9kZTogKG06IERpYWdyYW1Nb2RlKSA9PiBhcHAuc2V0RGlhZ3JhbU1vZGUobSksXG4gICAgICBydW5UcmlhbHM6IChuOiBudW1iZXIpID0+IGFwcC5ydW5UcmlhbHMobiksXG4gICAgICBsb2NrVGhlb3JldGljYWxBbnN3ZXI6IChjOiBib29sZWFuKSA9PiBhcHAubG9ja1RoZW9yZXRpY2FsQW5zd2VyKGMpLFxuICAgICAgc3RhbXBWZXJkaWN0OiAodjogJ2ZhaXInIHwgJ3JpZ2dlZCcpID0+IGFwcC5zdGFtcFZlcmRpY3QodiksXG4gICAgfTtcbiAgfVxufVxuXG5kb2N1bWVudC5mb250cy5yZWFkeS50aGVuKCgpID0+IHtcbiAgbmV3IFNwaW5uZXJGYWlyQXBwKCk7XG59KTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgeyBCb290aENvbmZpZywgQ29tcG91bmRPdXRjb21lLCBTdGFnZU91dGNvbWUsIFRoZW9DaG9pY2UgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChhKSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChiKSk7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHk7XG4gICAgeSA9IHggJSB5O1xuICAgIHggPSB0O1xuICB9XG4gIHJldHVybiB4IHx8IDE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzaW1wbGlmeUZyYWN0aW9uKG51bTogbnVtYmVyLCBkZW46IG51bWJlcik6IFtudW1iZXIsIG51bWJlcl0ge1xuICBpZiAoZGVuID09PSAwKSByZXR1cm4gWzAsIDFdO1xuICBjb25zdCBnID0gZ2NkKG51bSwgZGVuKTtcbiAgcmV0dXJuIFtudW0gLyBnLCBkZW4gLyBnXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFBjdChwcm9iOiBudW1iZXIpOiBzdHJpbmcge1xuICByZXR1cm4gYCR7KHByb2IgKiAxMDApLnRvRml4ZWQoMSl9JWA7XG59XG5cbmV4cG9ydCBjb25zdCBCT09USFM6IEJvb3RoQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2Jvb3RoXzFfc3Bpbm5lcl9jb2luJyxcbiAgICBpbmRleDogMCxcbiAgICBuYW1lOiAnQm9vdGggMTogQ3JpbXNvbiBXaGVlbCAmIEdvbGRlbiBDb2luJyxcbiAgICBzaG9ydE5hbWU6ICcxOiBXaGVlbCAmIENvaW4nLFxuICAgIHN1YnRpdGxlOiAnNC1Db2xvciBTcGlubmVyICsgRmFpciBWaW50YWdlIENvaW4nLFxuICAgIHN0YWdlMToge1xuICAgICAgbmFtZTogJzQtQ29sb3IgU3Bpbm5lcicsXG4gICAgICB0eXBlOiAnc3Bpbm5lcicsXG4gICAgICBvdXRjb21lczogW1xuICAgICAgICB7IGlkOiAncmVkJywgbGFiZWw6ICdSZWQnLCBzaG9ydExhYmVsOiAnUicsIGNvbG9yOiAnI0Q5MzgzQScsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJ2JsdWUnLCBsYWJlbDogJ0JsdWUnLCBzaG9ydExhYmVsOiAnQicsIGNvbG9yOiAnIzJCNkNCMCcsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJ2dvbGQnLCBsYWJlbDogJ0dvbGQnLCBzaG9ydExhYmVsOiAnRycsIGNvbG9yOiAnI0UwQTgyRScsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJ3RlYWwnLCBsYWJlbDogJ1RlYWwnLCBzaG9ydExhYmVsOiAnVCcsIGNvbG9yOiAnIzFGOEE4NScsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBzdGFnZTI6IHtcbiAgICAgIG5hbWU6ICdHb2xkZW4gQ29pbicsXG4gICAgICB0eXBlOiAnY29pbicsXG4gICAgICBvdXRjb21lczogW1xuICAgICAgICB7IGlkOiAnaGVhZHMnLCBsYWJlbDogJ0hlYWRzJywgc2hvcnRMYWJlbDogJ0gnLCBjb2xvcjogJyNGMkMxNEUnLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAxIH0sXG4gICAgICAgIHsgaWQ6ICd0YWlscycsIGxhYmVsOiAnVGFpbHMnLCBzaG9ydExhYmVsOiAnVCcsIGNvbG9yOiAnI0IwN0QzQycsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICB0YXJnZXRMYWJlbDogJ1JlZCArIEhlYWRzJyxcbiAgICBpc0Zhdm9yYWJsZTogKHMxLCBzMikgPT4gczEgPT09ICdyZWQnICYmIHMyID09PSAnaGVhZHMnLFxuICAgIGlzUmlnZ2VkOiBmYWxzZSxcbiAgICBhdWRpdEV4cGxhbmF0aW9uOlxuICAgICAgJ0V2ZXJ5IHNlY3RvciBvbiB0aGUgNC1jb2xvciBzcGlubmVyICgxLzQpIGFuZCBib3RoIGNvaW4gZmFjZXMgKDEvMikgYXJlIGJhbGFuY2VkLiBUaGVvcmV0aWNhbCBQKFJlZCArIEhlYWRzKSA9IDEvNCBcdTAwRDcgMS8yID0gMS84ICgxMi41JSksIGFuZCBieSB0aGUgTGF3IG9mIExhcmdlIE51bWJlcnMgdGhlIGV4cGVyaW1lbnRhbCBiYXJzIGNvbnZlcmdlIHJpZ2h0IG9udG8gMTIuNSUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYm9vdGhfMl9kaWVfbWFyYmxlcycsXG4gICAgaW5kZXg6IDEsXG4gICAgbmFtZTogJ0Jvb3RoIDI6IEl2b3J5IERpZSAmIFZlbHZldCBNYXJibGUgQmFnJyxcbiAgICBzaG9ydE5hbWU6ICcyOiBEaWUgJiBCYWcnLFxuICAgIHN1YnRpdGxlOiAnNC1TaWRlZCBEaWUgKyAzLUNvbG9yIE1hcmJsZSBQb3VjaCcsXG4gICAgc3RhZ2UxOiB7XG4gICAgICBuYW1lOiAnNC1TaWRlZCBEaWUnLFxuICAgICAgdHlwZTogJ2RpZScsXG4gICAgICBvdXRjb21lczogW1xuICAgICAgICB7IGlkOiAnMScsIGxhYmVsOiAnUm9sbCAxJywgc2hvcnRMYWJlbDogJzEnLCBjb2xvcjogJyNDODRCMzEnLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAxIH0sXG4gICAgICAgIHsgaWQ6ICcyJywgbGFiZWw6ICdSb2xsIDInLCBzaG9ydExhYmVsOiAnMicsIGNvbG9yOiAnIzJENkE0RicsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJzMnLCBsYWJlbDogJ1JvbGwgMycsIHNob3J0TGFiZWw6ICczJywgY29sb3I6ICcjM0E1MDZCJywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSB9LFxuICAgICAgICB7IGlkOiAnNCcsIGxhYmVsOiAnUm9sbCA0Jywgc2hvcnRMYWJlbDogJzQnLCBjb2xvcjogJyM5QzRBOEInLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAxIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgc3RhZ2UyOiB7XG4gICAgICBuYW1lOiAnVmVsdmV0IE1hcmJsZSBCYWcnLFxuICAgICAgdHlwZTogJ21hcmJsZV9iYWcnLFxuICAgICAgb3V0Y29tZXM6IFtcbiAgICAgICAgLy8gQWR2ZXJ0aXNlZCBhcyAxIFJ1YnksIDEgU2FwcGhpcmUsIDEgRW1lcmFsZCAoMS8zIGVhY2gpLFxuICAgICAgICAvLyBidXQgdGhlIGJhcmtlciBzdHVmZmVkIGV4dHJhIFNhcHBoaXJlIG1hcmJsZXMgaW5zaWRlIVxuICAgICAgICB7IGlkOiAncnVieScsIGxhYmVsOiAnUnVieScsIHNob3J0TGFiZWw6ICdSdScsIGNvbG9yOiAnI0Q2MjgzOScsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJ3NhcHBoaXJlJywgbGFiZWw6ICdTYXBwaGlyZScsIHNob3J0TGFiZWw6ICdTYScsIGNvbG9yOiAnIzI1NjNFQicsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDYgfSxcbiAgICAgICAgeyBpZDogJ2VtZXJhbGQnLCBsYWJlbDogJ0VtZXJhbGQnLCBzaG9ydExhYmVsOiAnRW0nLCBjb2xvcjogJyMxNkEzNEEnLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAyIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgdGFyZ2V0TGFiZWw6ICdFdmVuICgyIG9yIDQpICsgUnVieScsXG4gICAgaXNGYXZvcmFibGU6IChzMSwgczIpID0+IChzMSA9PT0gJzInIHx8IHMxID09PSAnNCcpICYmIHMyID09PSAncnVieScsXG4gICAgaXNSaWdnZWQ6IHRydWUsXG4gICAgYXVkaXRFeHBsYW5hdGlvbjpcbiAgICAgICdCdXN0ZWQhIFRoZSBib290aCBhZHZlcnRpc2VkIDEgUnVieSwgMSBTYXBwaGlyZSwgYW5kIDEgRW1lcmFsZCBtYXJibGUgKFAgPSAyLzQgXHUwMEQ3IDEvMyA9IDIvMTIgPSAxLzYgXHUyMjQ4IDE2LjclKS4gSW4gcmVhbGl0eSwgdGhlIHZlbHZldCBiYWcgaGlkIDYgU2FwcGhpcmUgbWFyYmxlcyBhbmQgb25seSAxIFJ1YnksIHNsYXNoaW5nIGV4cGVyaW1lbnRhbCB3aW5zIHRvIH41LjYlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Jvb3RoXzNfdHdpbl9zcGlubmVycycsXG4gICAgaW5kZXg6IDIsXG4gICAgbmFtZTogJ0Jvb3RoIDM6IFR3aW4gRm9ydHVuZSBTcGlubmVycycsXG4gICAgc2hvcnROYW1lOiAnMzogVHdpbiBTcGlubmVycycsXG4gICAgc3VidGl0bGU6ICdEb3VibGUgMy1TZWN0b3IgU3Bpbm5lcnMgKFdhdGNoIFRyaWFsIDUwISknLFxuICAgIHN0YWdlMToge1xuICAgICAgbmFtZTogJ0NlbGVzdGlhbCBTcGlubmVyJyxcbiAgICAgIHR5cGU6ICdzcGlubmVyJyxcbiAgICAgIG91dGNvbWVzOiBbXG4gICAgICAgIHsgaWQ6ICdzdGFyJywgbGFiZWw6ICdTdGFyJywgc2hvcnRMYWJlbDogJ1x1MjYwNScsIGNvbG9yOiAnI0UwOUYzRScsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEsIHN3YXBwZWRXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJ21vb24nLCBsYWJlbDogJ01vb24nLCBzaG9ydExhYmVsOiAnXHUyNjNFJywgY29sb3I6ICcjMzM1QzY3JywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSwgc3dhcHBlZFdlaWdodDogMyB9LFxuICAgICAgICB7IGlkOiAnc3VuJywgbGFiZWw6ICdTdW4nLCBzaG9ydExhYmVsOiAnXHUyNjAwJywgY29sb3I6ICcjQzgzRTM3JywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSwgc3dhcHBlZFdlaWdodDogNiB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHN0YWdlMjoge1xuICAgICAgbmFtZTogJ011bHRpcGxpZXIgV2hlZWwnLFxuICAgICAgdHlwZTogJ3NwaW5uZXInLFxuICAgICAgb3V0Y29tZXM6IFtcbiAgICAgICAgeyBpZDogJzF4JywgbGFiZWw6ICcxXHUwMEQ3IFByaXplJywgc2hvcnRMYWJlbDogJzFcdTAwRDcnLCBjb2xvcjogJyM1RThDNjEnLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAxLCBzd2FwcGVkV2VpZ2h0OiA2IH0sXG4gICAgICAgIHsgaWQ6ICcyeCcsIGxhYmVsOiAnMlx1MDBENyBQcml6ZScsIHNob3J0TGFiZWw6ICcyXHUwMEQ3JywgY29sb3I6ICcjM0I3RUExJywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSwgc3dhcHBlZFdlaWdodDogMyB9LFxuICAgICAgICB7IGlkOiAnM3gnLCBsYWJlbDogJzNcdTAwRDcgUHJpemUnLCBzaG9ydExhYmVsOiAnM1x1MDBENycsIGNvbG9yOiAnI0I1Mzg0QicsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEsIHN3YXBwZWRXZWlnaHQ6IDEgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICB0YXJnZXRMYWJlbDogJ1N0YXIgKyAzXHUwMEQ3IFByaXplJyxcbiAgICBpc0Zhdm9yYWJsZTogKHMxLCBzMikgPT4gczEgPT09ICdzdGFyJyAmJiBzMiA9PT0gJzN4JyxcbiAgICBpc1JpZ2dlZDogdHJ1ZSxcbiAgICB0d2lzdDoge1xuICAgICAgdHJpZ2dlclRyaWFsOiA1MCxcbiAgICAgIHRpdGxlOiAnTVlTVEVSWSBNVUxUSVBMSUVSIFNXQVAhJyxcbiAgICAgIGRlc2NyaXB0aW9uOiAnQXQgNTAgdHJpYWxzLCBhIGhpZGRlbiBtYWduZXQgZW5nYWdlZCB1bmRlciB0aGUgd2hlZWxzXHUyMDE0d2F0Y2ggdGhlIGV4cGVyaW1lbnRhbCBmcmVxdWVuY2llcyEnLFxuICAgICAgY2hhbmdlc1Byb2JhYmlsaXRpZXM6IHRydWUsXG4gICAgfSxcbiAgICBhdWRpdEV4cGxhbmF0aW9uOlxuICAgICAgJ1NuZWFreSEgRm9yIHRoZSBmaXJzdCA0OSB0cmlhbHMgdGhlIFR3aW4gU3Bpbm5lcnMgcmFuIGZhaXIgKDEvMyBcdTAwRDcgMS8zID0gMS85IFx1MjI0OCAxMS4xJSkuIEF0IFRyaWFsIDUwLCBhbiBhdXRvbWF0aWMgcHJvYmFiaWxpdHkgc3dhcCBlbmdhZ2VkIGhpZGRlbiBtYWduZXRzIHVuZGVyIFN1biAmIDFcdTAwRDcsIHRhbmtpbmcgU3RhciArIDNcdTAwRDcgZG93biB0b3dhcmQgMSUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYm9vdGhfNF9ncmFuZF9jYXJvdXNlbCcsXG4gICAgaW5kZXg6IDMsXG4gICAgbmFtZTogJ0Jvb3RoIDQ6IEdyYW5kIENhcm91c2VsICYgQ2Fybml2YWwgRGllJyxcbiAgICBzaG9ydE5hbWU6ICc0OiBHcmFuZCBXaGVlbCcsXG4gICAgc3VidGl0bGU6ICczLUNvbG9yIFNwaW5uZXIgKyA0LVNpZGVkIERpZSArIE15c3RlcnkgQm9udXMnLFxuICAgIHN0YWdlMToge1xuICAgICAgbmFtZTogJ0Nhcm91c2VsIFNwaW5uZXInLFxuICAgICAgdHlwZTogJ3NwaW5uZXInLFxuICAgICAgb3V0Y29tZXM6IFtcbiAgICAgICAgeyBpZDogJ2NyaW1zb24nLCBsYWJlbDogJ0NyaW1zb24nLCBzaG9ydExhYmVsOiAnQ3InLCBjb2xvcjogJyNDOTJBM0UnLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAxIH0sXG4gICAgICAgIHsgaWQ6ICdnb2xkJywgbGFiZWw6ICdHb2xkJywgc2hvcnRMYWJlbDogJ0dvJywgY29sb3I6ICcjRTJBNjJCJywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSB9LFxuICAgICAgICB7IGlkOiAncm95YWwnLCBsYWJlbDogJ1JveWFsJywgc2hvcnRMYWJlbDogJ1JvJywgY29sb3I6ICcjM0U1NEFDJywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHN0YWdlMjoge1xuICAgICAgbmFtZTogJ0Nhcm91c2VsIERpZScsXG4gICAgICB0eXBlOiAnZGllJyxcbiAgICAgIG91dGNvbWVzOiBbXG4gICAgICAgIHsgaWQ6ICcxJywgbGFiZWw6ICdEaWUgMScsIHNob3J0TGFiZWw6ICcxJywgY29sb3I6ICcjQjg1RDE5JywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSB9LFxuICAgICAgICB7IGlkOiAnMicsIGxhYmVsOiAnRGllIDInLCBzaG9ydExhYmVsOiAnMicsIGNvbG9yOiAnIzJGN0Q2QScsIGFkdmVydGlzZWRXZWlnaHQ6IDEsIHRydWVXZWlnaHQ6IDEgfSxcbiAgICAgICAgeyBpZDogJzMnLCBsYWJlbDogJ0RpZSAzJywgc2hvcnRMYWJlbDogJzMnLCBjb2xvcjogJyMzQjYzOUMnLCBhZHZlcnRpc2VkV2VpZ2h0OiAxLCB0cnVlV2VpZ2h0OiAxIH0sXG4gICAgICAgIHsgaWQ6ICc0JywgbGFiZWw6ICdEaWUgNCcsIHNob3J0TGFiZWw6ICc0JywgY29sb3I6ICcjOTkzRDZCJywgYWR2ZXJ0aXNlZFdlaWdodDogMSwgdHJ1ZVdlaWdodDogMSB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIHRhcmdldExhYmVsOiAnR29sZCArIERpZSA0JyxcbiAgICBpc0Zhdm9yYWJsZTogKHMxLCBzMikgPT4gczEgPT09ICdnb2xkJyAmJiBzMiA9PT0gJzQnLFxuICAgIGlzUmlnZ2VkOiBmYWxzZSxcbiAgICB0d2lzdDoge1xuICAgICAgdHJpZ2dlclRyaWFsOiA1MCxcbiAgICAgIHRpdGxlOiAnTVlTVEVSWSAyXHUwMEQ3IFRJQ0tFVCBCT05VUyEnLFxuICAgICAgZGVzY3JpcHRpb246ICdEb3VibGUgdGlja2V0IHBheW91dCBhY3RpdmUhIENoZWNrIHRoZSBmcmVxdWVuY3kgYmFyc1x1MjAxNGRpZCB0aGUgYWN0dWFsIG9kZHMgY2hhbmdlPycsXG4gICAgICBjaGFuZ2VzUHJvYmFiaWxpdGllczogZmFsc2UsXG4gICAgfSxcbiAgICBhdWRpdEV4cGxhbmF0aW9uOlxuICAgICAgJ1NoYXJwIGF1ZGl0aW5nISBFdmVuIHdoZW4gdGhlIGZsYXNoeSAyXHUwMEQ3IE15c3RlcnkgVGlja2V0IEJvbnVzIHBvcHBlZCBhdCBUcmlhbCA1MCwgdGhlIHVuZGVybHlpbmcgcHJvYmFiaWxpdGllcyBzdGF5ZWQgY29tcGxldGVseSBmYWlyOiBQKEdvbGQgKyA0KSA9IDEvMyBcdTAwRDcgMS80ID0gMS8xMiAoOC4zJSksIGFuZCB0aGUgZXhwZXJpbWVudGFsIGJhcnMgY29udmVyZ2VkIHJpZ2h0IG9udG8gZ29sZCEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFN0YWdlMVdlaWdodHMoYm9vdGg6IEJvb3RoQ29uZmlnLCBjdXN0b21XZWlnaHRzOiBudW1iZXJbXSB8IG51bGwpOiBudW1iZXJbXSB7XG4gIGlmIChjdXN0b21XZWlnaHRzICYmIGN1c3RvbVdlaWdodHMubGVuZ3RoID09PSBib290aC5zdGFnZTEub3V0Y29tZXMubGVuZ3RoKSB7XG4gICAgcmV0dXJuIGN1c3RvbVdlaWdodHM7XG4gIH1cbiAgcmV0dXJuIGJvb3RoLnN0YWdlMS5vdXRjb21lcy5tYXAoKG8pID0+IG8uYWR2ZXJ0aXNlZFdlaWdodCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZENvbXBvdW5kT3V0Y29tZXMoXG4gIGJvb3RoOiBCb290aENvbmZpZyxcbiAgY3VzdG9tU3RhZ2UxV2VpZ2h0czogbnVtYmVyW10gfCBudWxsID0gbnVsbFxuKTogQ29tcG91bmRPdXRjb21lW10ge1xuICBjb25zdCBzMVdlaWdodHMgPSBnZXRTdGFnZTFXZWlnaHRzKGJvb3RoLCBjdXN0b21TdGFnZTFXZWlnaHRzKTtcbiAgY29uc3QgczFUb3RhbCA9IHMxV2VpZ2h0cy5yZWR1Y2UoKGEsIGIpID0+IGEgKyBiLCAwKTtcbiAgY29uc3QgczJUb3RhbCA9IGJvb3RoLnN0YWdlMi5vdXRjb21lcy5yZWR1Y2UoKGEsIGIpID0+IGEgKyBiLmFkdmVydGlzZWRXZWlnaHQsIDApO1xuICBjb25zdCB0b3RhbERlbiA9IHMxVG90YWwgKiBzMlRvdGFsO1xuXG4gIGNvbnN0IGxpc3Q6IENvbXBvdW5kT3V0Y29tZVtdID0gW107XG4gIGJvb3RoLnN0YWdlMS5vdXRjb21lcy5mb3JFYWNoKChzMSwgaWR4MSkgPT4ge1xuICAgIGNvbnN0IHcxID0gczFXZWlnaHRzW2lkeDFdO1xuICAgIGJvb3RoLnN0YWdlMi5vdXRjb21lcy5mb3JFYWNoKChzMikgPT4ge1xuICAgICAgY29uc3QgdzIgPSBzMi5hZHZlcnRpc2VkV2VpZ2h0O1xuICAgICAgY29uc3QgbnVtID0gdzEgKiB3MjtcbiAgICAgIGNvbnN0IFtzbiwgc2RdID0gc2ltcGxpZnlGcmFjdGlvbihudW0sIHRvdGFsRGVuKTtcbiAgICAgIGxpc3QucHVzaCh7XG4gICAgICAgIGtleTogYCR7czEuaWR9fCR7czIuaWR9YCxcbiAgICAgICAgczFJZDogczEuaWQsXG4gICAgICAgIHMySWQ6IHMyLmlkLFxuICAgICAgICBzMUxhYmVsOiBzMS5sYWJlbCxcbiAgICAgICAgczJMYWJlbDogczIubGFiZWwsXG4gICAgICAgIHMxU2hvcnQ6IHMxLnNob3J0TGFiZWwsXG4gICAgICAgIHMyU2hvcnQ6IHMyLnNob3J0TGFiZWwsXG4gICAgICAgIHMxQ29sb3I6IHMxLmNvbG9yLFxuICAgICAgICBzMkNvbG9yOiBzMi5jb2xvcixcbiAgICAgICAgaXNGYXZvcmFibGU6IGJvb3RoLmlzRmF2b3JhYmxlKHMxLmlkLCBzMi5pZCksXG4gICAgICAgIHRoZW9Qcm9iOiBudW0gLyB0b3RhbERlbixcbiAgICAgICAgdGhlb051bTogc24sXG4gICAgICAgIHRoZW9EZW46IHNkLFxuICAgICAgfSk7XG4gICAgfSk7XG4gIH0pO1xuICByZXR1cm4gbGlzdDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFRhcmdldFRoZW9yZXRpY2FsKFxuICBib290aDogQm9vdGhDb25maWcsXG4gIGN1c3RvbVN0YWdlMVdlaWdodHM6IG51bWJlcltdIHwgbnVsbCA9IG51bGxcbik6IHsgbnVtOiBudW1iZXI7IGRlbjogbnVtYmVyOyBwcm9iOiBudW1iZXIgfSB7XG4gIGNvbnN0IHMxV2VpZ2h0cyA9IGdldFN0YWdlMVdlaWdodHMoYm9vdGgsIGN1c3RvbVN0YWdlMVdlaWdodHMpO1xuICBjb25zdCBzMVRvdGFsID0gczFXZWlnaHRzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICBjb25zdCBzMlRvdGFsID0gYm9vdGguc3RhZ2UyLm91dGNvbWVzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIuYWR2ZXJ0aXNlZFdlaWdodCwgMCk7XG4gIGNvbnN0IGRlbiA9IHMxVG90YWwgKiBzMlRvdGFsO1xuICBsZXQgbnVtID0gMDtcbiAgYm9vdGguc3RhZ2UxLm91dGNvbWVzLmZvckVhY2goKHMxLCBpKSA9PiB7XG4gICAgYm9vdGguc3RhZ2UyLm91dGNvbWVzLmZvckVhY2goKHMyKSA9PiB7XG4gICAgICBpZiAoYm9vdGguaXNGYXZvcmFibGUoczEuaWQsIHMyLmlkKSkge1xuICAgICAgICBudW0gKz0gczFXZWlnaHRzW2ldICogczIuYWR2ZXJ0aXNlZFdlaWdodDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfSk7XG4gIGNvbnN0IFtzbiwgc2RdID0gc2ltcGxpZnlGcmFjdGlvbihudW0sIGRlbik7XG4gIHJldHVybiB7IG51bTogc24sIGRlbjogc2QsIHByb2I6IG51bSAvIGRlbiB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVUaGVvQ2hvaWNlcyhcbiAgYm9vdGg6IEJvb3RoQ29uZmlnLFxuICBjdXN0b21TdGFnZTFXZWlnaHRzOiBudW1iZXJbXSB8IG51bGwgPSBudWxsXG4pOiBUaGVvQ2hvaWNlW10ge1xuICBjb25zdCB0YXJnZXQgPSBnZXRUYXJnZXRUaGVvcmV0aWNhbChib290aCwgY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gIGNvbnN0IGNhbmRpZGF0ZXM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgIFt0YXJnZXQubnVtLCB0YXJnZXQuZGVuXSxcbiAgICBbdGFyZ2V0Lm51bSArIDEsIHRhcmdldC5kZW5dLFxuICAgIFt0YXJnZXQubnVtLCBNYXRoLm1heCgyLCB0YXJnZXQuZGVuIC0gMildLFxuICAgIFtNYXRoLm1heCgxLCB0YXJnZXQubnVtKSwgdGFyZ2V0LmRlbiArIDJdLFxuICAgIFsxLCBNYXRoLm1heCgyLCBib290aC5zdGFnZTEub3V0Y29tZXMubGVuZ3RoKV0sXG4gICAgWzEsIE1hdGgubWF4KDIsIGJvb3RoLnN0YWdlMi5vdXRjb21lcy5sZW5ndGgpXSxcbiAgXTtcblxuICBjb25zdCB1bmlxdWUgPSBuZXcgTWFwPHN0cmluZywgVGhlb0Nob2ljZT4oKTtcbiAgY29uc3QgYWRkQ2hvaWNlID0gKG46IG51bWJlciwgZDogbnVtYmVyLCBpc0NvcnJlY3Q6IGJvb2xlYW4pID0+IHtcbiAgICBpZiAobiA8PSAwIHx8IGQgPD0gMCB8fCBuID49IGQpIHJldHVybjtcbiAgICBjb25zdCBbc24sIHNkXSA9IHNpbXBsaWZ5RnJhY3Rpb24obiwgZCk7XG4gICAgY29uc3Qga2V5ID0gYCR7c259LyR7c2R9YDtcbiAgICBpZiAoIXVuaXF1ZS5oYXMoa2V5KSkge1xuICAgICAgdW5pcXVlLnNldChrZXksIHtcbiAgICAgICAgbGFiZWw6IGAke3NufS8ke3NkfWAsXG4gICAgICAgIG51bTogc24sXG4gICAgICAgIGRlbjogc2QsXG4gICAgICAgIHBjdDogKHNuIC8gc2QpICogMTAwLFxuICAgICAgICBpc0NvcnJlY3QsXG4gICAgICB9KTtcbiAgICB9XG4gIH07XG5cbiAgYWRkQ2hvaWNlKHRhcmdldC5udW0sIHRhcmdldC5kZW4sIHRydWUpO1xuICBmb3IgKGxldCBpID0gMTsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoICYmIHVuaXF1ZS5zaXplIDwgNDsgaSsrKSB7XG4gICAgYWRkQ2hvaWNlKGNhbmRpZGF0ZXNbaV1bMF0sIGNhbmRpZGF0ZXNbaV1bMV0sIGZhbHNlKTtcbiAgfVxuICBsZXQgZmFsbGJhY2tEZW4gPSAzO1xuICB3aGlsZSAodW5pcXVlLnNpemUgPCA0KSB7XG4gICAgYWRkQ2hvaWNlKDEsIGZhbGxiYWNrRGVuLCBmYWxzZSk7XG4gICAgZmFsbGJhY2tEZW4rKztcbiAgfVxuXG4gIC8vIERldGVybWluaXN0aWMgb3JkZXIgYnkgYXNjZW5kaW5nIHByb2JhYmlsaXR5IHNvIGNob2ljZXMgbmV2ZXIganVtcCBhcm91bmRcbiAgcmV0dXJuIEFycmF5LmZyb20odW5pcXVlLnZhbHVlcygpKS5zb3J0KChhLCBiKSA9PiBhLnBjdCAtIGIucGN0KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBpY2tXZWlnaHRlZE91dGNvbWUoXG4gIG91dGNvbWVzOiBTdGFnZU91dGNvbWVbXSxcbiAgdXNlU3dhcHBlZDogYm9vbGVhbixcbiAgY3VzdG9tV2VpZ2h0czogbnVtYmVyW10gfCBudWxsXG4pOiBTdGFnZU91dGNvbWUge1xuICBjb25zdCB3ZWlnaHRzID0gb3V0Y29tZXMubWFwKChvLCBpKSA9PiB7XG4gICAgaWYgKGN1c3RvbVdlaWdodHMgJiYgY3VzdG9tV2VpZ2h0cy5sZW5ndGggPT09IG91dGNvbWVzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIGN1c3RvbVdlaWdodHNbaV07XG4gICAgfVxuICAgIGlmICh1c2VTd2FwcGVkICYmIG8uc3dhcHBlZFdlaWdodCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICByZXR1cm4gby5zd2FwcGVkV2VpZ2h0O1xuICAgIH1cbiAgICByZXR1cm4gby50cnVlV2VpZ2h0O1xuICB9KTtcbiAgY29uc3QgdG90YWwgPSB3ZWlnaHRzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICBsZXQgciA9IE1hdGgucmFuZG9tKCkgKiB0b3RhbDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBvdXRjb21lcy5sZW5ndGg7IGkrKykge1xuICAgIHIgLT0gd2VpZ2h0c1tpXTtcbiAgICBpZiAociA8PSAwKSByZXR1cm4gb3V0Y29tZXNbaV07XG4gIH1cbiAgcmV0dXJuIG91dGNvbWVzW291dGNvbWVzLmxlbmd0aCAtIDFdO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENvbnZlcmdlbmNlTWV0cmljcyB7XG4gIHRyaWFsczogbnVtYmVyO1xuICB0YXJnZXRIaXRzOiBudW1iZXI7XG4gIHRhcmdldEV4cFByb2I6IG51bWJlcjtcbiAgdGFyZ2V0VGhlb1Byb2I6IG51bWJlcjtcbiAgdGFyZ2V0RHJpZnQ6IG51bWJlcjtcbiAgbWF4T3V0Y29tZURyaWZ0OiBudW1iZXI7XG4gIGNvbnZlcmdlZDogYm9vbGVhbjtcbiAgZGl2ZXJnZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUNvbnZlcmdlbmNlKFxuICBvdXRjb21lczogQ29tcG91bmRPdXRjb21lW10sXG4gIGNvdW50czogUmVjb3JkPHN0cmluZywgbnVtYmVyPixcbiAgdHJpYWxzOiBudW1iZXJcbik6IENvbnZlcmdlbmNlTWV0cmljcyB7XG4gIGxldCB0YXJnZXRIaXRzID0gMDtcbiAgbGV0IHRhcmdldFRoZW9Qcm9iID0gMDtcbiAgbGV0IG1heE91dGNvbWVEcmlmdCA9IDA7XG5cbiAgZm9yIChjb25zdCBvIG9mIG91dGNvbWVzKSB7XG4gICAgY29uc3QgYyA9IGNvdW50c1tvLmtleV0gfHwgMDtcbiAgICBjb25zdCBleHAgPSB0cmlhbHMgPiAwID8gYyAvIHRyaWFscyA6IDA7XG4gICAgY29uc3QgZHJpZnQgPSBNYXRoLmFicyhleHAgLSBvLnRoZW9Qcm9iKTtcbiAgICBpZiAoZHJpZnQgPiBtYXhPdXRjb21lRHJpZnQpIG1heE91dGNvbWVEcmlmdCA9IGRyaWZ0O1xuICAgIGlmIChvLmlzRmF2b3JhYmxlKSB7XG4gICAgICB0YXJnZXRIaXRzICs9IGM7XG4gICAgICB0YXJnZXRUaGVvUHJvYiArPSBvLnRoZW9Qcm9iO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHRhcmdldEV4cFByb2IgPSB0cmlhbHMgPiAwID8gdGFyZ2V0SGl0cyAvIHRyaWFscyA6IDA7XG4gIGNvbnN0IHRhcmdldERyaWZ0ID0gTWF0aC5hYnModGFyZ2V0RXhwUHJvYiAtIHRhcmdldFRoZW9Qcm9iKTtcblxuICAvLyBMYXcgb2YgTGFyZ2UgTnVtYmVycyBjb252ZXJnZW5jZSB0aHJlc2hvbGRzOlxuICAvLyBOZWVkIGF0IGxlYXN0IDQwIHRyaWFsczsgY29udmVyZ2VkIGlmIHRhcmdldCBkcmlmdCA8PSAzLjglIEFORCBtYXggZHJpZnQgYWNyb3NzIG91dGNvbWVzIDw9IDYuNSVcbiAgY29uc3QgY29udmVyZ2VkID0gdHJpYWxzID49IDQwICYmIHRhcmdldERyaWZ0IDw9IDAuMDM4ICYmIG1heE91dGNvbWVEcmlmdCA8PSAwLjA2NTtcbiAgLy8gRGl2ZXJnZWQgaWYgPj0gNTAgdHJpYWxzIGFuZCBlaXRoZXIgdGFyZ2V0IGRyaWZ0ID49IDUuMiUgb3IgbWF4IG91dGNvbWUgZHJpZnQgPj0gOS41JVxuICBjb25zdCBkaXZlcmdlZCA9IHRyaWFscyA+PSA1MCAmJiAodGFyZ2V0RHJpZnQgPj0gMC4wNTIgfHwgbWF4T3V0Y29tZURyaWZ0ID49IDAuMDk1KTtcblxuICByZXR1cm4ge1xuICAgIHRyaWFscyxcbiAgICB0YXJnZXRIaXRzLFxuICAgIHRhcmdldEV4cFByb2IsXG4gICAgdGFyZ2V0VGhlb1Byb2IsXG4gICAgdGFyZ2V0RHJpZnQsXG4gICAgbWF4T3V0Y29tZURyaWZ0LFxuICAgIGNvbnZlcmdlZCxcbiAgICBkaXZlcmdlZCxcbiAgfTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gIGJnbVZvbHVtZTogMC4yOCxcbiAgc2Z4Vm9sdW1lOiAwLjY1LFxuICBtdXRlU3RvcmFnZUtleTogJ3NwaW5uZXJfZmFpcl9tdXRlZCcsXG4gIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG59KTtcblxubGV0IGxvYWRlZCA9IGZhbHNlO1xubGV0IGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGluaXRBdWRpb0Fzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGxvYWRlZCkgcmV0dXJuO1xuICBsb2FkZWQgPSB0cnVlO1xuICBhd2FpdCBhdWRpby5sb2FkKHtcbiAgICBiZ206ICdhc3NldHMvYXVkaW8vY2Fybml2YWxfYmdtLm1wMycsXG4gICAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxuICAgIGNvaW46ICdhc3NldHMvYXVkaW8vc2Z4X2NvaW4ud2F2JyxcbiAgICBkaWNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaWNlLndhdicsXG4gICAgbWFyYmxlOiAnYXNzZXRzL2F1ZGlvL3NmeF9tYXJibGUud2F2JyxcbiAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICBsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrLndhdicsXG4gICAgZ29sZDogJ2Fzc2V0cy9hdWRpby9zZnhfZ29sZC53YXYnLFxuICAgIHN3YXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N3YXAud2F2JyxcbiAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgICB3aW46ICdhc3NldHMvYXVkaW8vc2Z4X3dpbi53YXYnLFxuICAgIHdyb25nOiAnYXNzZXRzL2F1ZGlvL3NmeF93cm9uZy53YXYnLFxuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICBhdWRpby51bmxvY2soKTtcbiAgaWYgKCFiZ21TdGFydGVkKSB7XG4gICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwbGF5U2Z4KFxuICBrZXk6ICd0aWNrJyB8ICdjb2luJyB8ICdkaWNlJyB8ICdtYXJibGUnIHwgJ2NsaWNrJyB8ICdsb2NrJyB8ICdnb2xkJyB8ICdzd2FwJyB8ICdzdGFtcCcgfCAnd2luJyB8ICd3cm9uZycsXG4gIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9XG4pOiB2b2lkIHtcbiAgYXVkaW8udW5sb2NrKCk7XG4gIGF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gIGF1ZGlvLnVubG9jaygpO1xuICBjb25zdCBuZXh0ID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICBpZiAoIW5leHQgJiYgIWJnbVN0YXJ0ZWQpIHtcbiAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiAzMDAgfSk7XG4gIH1cbiAgcmV0dXJuIG5leHQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc011dGVkKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYXVkaW8uaXNNdXRlZCgpO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJvb3RoQ29uZmlnLCBTdGFnZUNvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGdldFN0YWdlMVdlaWdodHMgfSBmcm9tICcuLi9ib290aHMnO1xuaW1wb3J0IHsgcGxheVNmeCB9IGZyb20gJy4uL2F1ZGlvJztcblxuaW50ZXJmYWNlIFNwaW5uZXJSaWcge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHdoZWVsOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwb2ludGVyOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbmdsZXM6IEFycmF5PHsgaWQ6IHN0cmluZzsgc3RhcnQ6IG51bWJlcjsgZW5kOiBudW1iZXI7IG1pZDogbnVtYmVyOyBjb2xvcjogc3RyaW5nOyBsYWJlbDogc3RyaW5nIH0+O1xuICBjdXJyZW50QW5nbGU6IG51bWJlcjtcbiAgdGFyZ2V0QW5nbGU6IG51bWJlcjtcbiAgc3Bpbm5pbmc6IGJvb2xlYW47XG4gIHNwaW5FbGFwc2VkOiBudW1iZXI7XG4gIHNwaW5EdXJhdGlvbjogbnVtYmVyO1xuICBzdGFydEFuZ2xlOiBudW1iZXI7XG4gIGxhc3RUaWNrU2xpY2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENhcm5pdmFsU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnSW1hZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbWFycXVlZUJ1bGJzOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya2xlUGFydGljbGVzOiBBcnJheTx7XG4gICAgZG90OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICAgIHZ4OiBudW1iZXI7XG4gICAgdnk6IG51bWJlcjtcbiAgICBsaWZlOiBudW1iZXI7XG4gICAgbWF4TGlmZTogbnVtYmVyO1xuICB9PiA9IFtdO1xuXG4gIHByaXZhdGUgc3RhZ2UxQ29udGFpbmVyPzogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzdGFnZTJDb250YWluZXI/OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHNwaW5uZXIxPzogU3Bpbm5lclJpZztcbiAgcHJpdmF0ZSBzcGlubmVyMj86IFNwaW5uZXJSaWc7XG5cbiAgcHJpdmF0ZSBjb2luU3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvaW5CYWRnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGRpZVNwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkaWVCYWRnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGJhZ1Nwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwb3BwZWRNYXJibGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIG1hcmJsZUhpZ2hsaWdodD86IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgbWFyYmxlTGFiZWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIGdsb3dSaW5nPzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBzdGFtcENvbnRhaW5lcj86IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG5cbiAgcHJpdmF0ZSBhY3RpdmVCb290aDogQm9vdGhDb25maWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjdXN0b21XZWlnaHRzOiBudW1iZXJbXSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzVGl0bGVNb2RlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBnb2xkR2xvd0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGVsYXBzZWRUaW1lID0gMDtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0Nhcm5pdmFsU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldE9uUmVhZHkoY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGNiO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19ib290aCcsICdhc3NldHMvYmFja2dyb3VuZHMvY2Fybml2YWxfYm9vdGhfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcHJfY29pbicsICdhc3NldHMvc3ByaXRlcy9jYXJuaXZhbF9jb2luLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3ByX2RpZScsICdhc3NldHMvc3ByaXRlcy9jYXJuaXZhbF9kaWUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcHJfYmFnJywgJ2Fzc2V0cy9zcHJpdGVzL21hcmJsZV9iYWcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcHJfYmFkZ2UnLCAnYXNzZXRzL3Nwcml0ZXMvYXVkaXRvcl9iYWRnZS5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5tYXJxdWVlQnVsYnMgPSBbXTtcbiAgICB0aGlzLnNwYXJrbGVQYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmVsYXBzZWRUaW1lID0gMDtcblxuICAgIC8vIENvdmVyLXNjYWxlZCB2aW50YWdlIGNhcm5pdmFsIGJvb3RoIGJhY2tkcm9wXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX2Jvb3RoJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSB3YXJtIG1hcnF1ZWUgbGlnaHQgYnVsYnMgYWxvbmcgdGhlIGF3bmluZyBsaW5lXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBidWxiID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDUsIDB4ZmZlNDg0LCAwLjg1KS5zZXREZXB0aCgyKTtcbiAgICAgIHRoaXMubWFycXVlZUJ1bGJzLnB1c2goYnVsYik7XG4gICAgfVxuXG4gICAgLy8gR29sZCBjb252ZXJnZW5jZSBhdXJhIHJpbmcgKGJlaGluZCBhcHBhcmF0dXMpXG4gICAgdGhpcy5nbG93UmluZyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAxMjAsIDB4ZmZkMTVjLCAwKS5zZXREZXB0aCgzKTtcblxuICAgIHRoaXMuc3RhZ2UxQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDUpO1xuICAgIHRoaXMuc3RhZ2UyQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDYpO1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMjApLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIGlmICh0aGlzLmFjdGl2ZUJvb3RoKSB7XG4gICAgICB0aGlzLmJ1aWxkQm9vdGhBcHBhcmF0dXModGhpcy5hY3RpdmVCb290aCwgdGhpcy5jdXN0b21XZWlnaHRzKTtcbiAgICB9XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHVibGljIHNldFRpdGxlTW9kZSh0aXRsZU1vZGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzVGl0bGVNb2RlID0gdGl0bGVNb2RlO1xuICAgIHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRCb290aChib290aDogQm9vdGhDb25maWcsIGN1c3RvbVN0YWdlMVdlaWdodHM6IG51bWJlcltdIHwgbnVsbCA9IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUJvb3RoID0gYm9vdGg7XG4gICAgdGhpcy5jdXN0b21XZWlnaHRzID0gY3VzdG9tU3RhZ2UxV2VpZ2h0cztcbiAgICB0aGlzLmdvbGRHbG93QWN0aXZlID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuc3RhbXBDb250YWluZXIpIHRoaXMuc3RhbXBDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgaWYgKHRoaXMuc2NlbmUuaXNBY3RpdmUoKSkge1xuICAgICAgdGhpcy5idWlsZEJvb3RoQXBwYXJhdHVzKGJvb3RoLCBjdXN0b21TdGFnZTFXZWlnaHRzKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0R29sZEdsb3coYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbmV3bHlBY3RpdmUgPSBhY3RpdmUgJiYgIXRoaXMuZ29sZEdsb3dBY3RpdmU7XG4gICAgdGhpcy5nb2xkR2xvd0FjdGl2ZSA9IGFjdGl2ZTtcbiAgICBpZiAobmV3bHlBY3RpdmUpIHtcbiAgICAgIHRoaXMuc3Bhd25Hb2xkQnVyc3QoMjIpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTXlzdGVyeVN3YXBFZmZlY3QoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YWdlMUNvbnRhaW5lcikgcmV0dXJuO1xuICAgIGNvbnN0IHggPSB0aGlzLnN0YWdlMUNvbnRhaW5lci54O1xuICAgIGNvbnN0IHkgPSB0aGlzLnN0YWdlMUNvbnRhaW5lci55O1xuICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMjQsIDB4ZmY1YTVmLCAwKS5zZXRTdHJva2VTdHlsZSg2LCAweGZmZDE2NiwgMSkuc2V0RGVwdGgoMTgpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiByaW5nLFxuICAgICAgc2NhbGU6IDYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA2MjAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA2KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhbXBTbGFtKHZlcmRpY3Q6ICdmYWlyJyB8ICdyaWdnZWQnKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YW1wQ29udGFpbmVyKSByZXR1cm47XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG5cbiAgICBjb25zdCBjb2xvckhleCA9IHZlcmRpY3QgPT09ICdmYWlyJyA/IDB4MWI4YTVhIDogMHhjNjI4Mjg7XG4gICAgY29uc3QgdGV4dENvbG9yID0gdmVyZGljdCA9PT0gJ2ZhaXInID8gJyMxYjhhNWEnIDogJyNjNjI4MjgnO1xuICAgIGNvbnN0IGxhYmVsID0gdmVyZGljdCA9PT0gJ2ZhaXInID8gJ0ZBSVInIDogJ1JJR0dFRCc7XG5cbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCAxNzYsIDY4LCAweGZmZjhlNywgMC45NCkuc2V0U3Ryb2tlU3R5bGUoNiwgY29sb3JIZXgsIDEpO1xuICAgIGNvbnN0IGlubmVyID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDAsIDE2MCwgNTIsIDB4MDAwMDAwLCAwKS5zZXRTdHJva2VTdHlsZSgyLCBjb2xvckhleCwgMC44NSk7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkxpbGl0YSBPbmVcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzM4cHgnLFxuICAgICAgICBjb2xvcjogdGV4dENvbG9yLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5hZGQoW2JnLCBpbm5lciwgdHh0XSk7XG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXRBcHBhcmF0dXNDZW50ZXIoKTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRBbmdsZSgtMTEpO1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0U2NhbGUoMi4xKTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldEFscGhhKDApO1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wQ29udGFpbmVyLFxuICAgICAgc2NhbGU6IDEsXG4gICAgICBhbHBoYTogMSxcbiAgICAgIGR1cmF0aW9uOiAyMTAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNzAsIDAuMDA1KTtcbiAgICB0aGlzLnNwYXduR29sZEJ1cnN0KDE2KTtcbiAgfVxuXG4gIHB1YmxpYyBhbmltYXRlVHJpYWwoczFJZDogc3RyaW5nLCBzMklkOiBzdHJpbmcsIGZhc3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQm9vdGgpIHJldHVybjtcbiAgICBjb25zdCBkdXJhdGlvbiA9IGZhc3QgPyAwLjI0IDogMC44ODtcblxuICAgIC8vIFN0YWdlIDEgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuYWN0aXZlQm9vdGguc3RhZ2UxLnR5cGUgPT09ICdzcGlubmVyJyAmJiB0aGlzLnNwaW5uZXIxKSB7XG4gICAgICB0aGlzLnNwaW5SaWdUb091dGNvbWUodGhpcy5zcGlubmVyMSwgczFJZCwgZHVyYXRpb24sIGZhc3QgPyAyIDogNCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZUJvb3RoLnN0YWdlMS50eXBlID09PSAnZGllJyAmJiB0aGlzLmRpZVNwcml0ZSkge1xuICAgICAgdGhpcy5hbmltYXRlRGllKHMxSWQsIGR1cmF0aW9uKTtcbiAgICB9XG5cbiAgICAvLyBTdGFnZSAyIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLmFjdGl2ZUJvb3RoLnN0YWdlMi50eXBlID09PSAnY29pbicgJiYgdGhpcy5jb2luU3ByaXRlKSB7XG4gICAgICB0aGlzLmFuaW1hdGVDb2luKHMySWQsIGR1cmF0aW9uKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlQm9vdGguc3RhZ2UyLnR5cGUgPT09ICdkaWUnICYmIHRoaXMuZGllU3ByaXRlKSB7XG4gICAgICB0aGlzLmFuaW1hdGVEaWUoczJJZCwgZHVyYXRpb24pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVCb290aC5zdGFnZTIudHlwZSA9PT0gJ21hcmJsZV9iYWcnICYmIHRoaXMuYmFnU3ByaXRlKSB7XG4gICAgICB0aGlzLmFuaW1hdGVNYXJibGVCYWcoczJJZCwgZHVyYXRpb24pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVCb290aC5zdGFnZTIudHlwZSA9PT0gJ3NwaW5uZXInICYmIHRoaXMuc3Bpbm5lcjIpIHtcbiAgICAgIHRoaXMuc3BpblJpZ1RvT3V0Y29tZSh0aGlzLnNwaW5uZXIyLCBzMklkLCBkdXJhdGlvbiwgZmFzdCA/IDIgOiA1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEFwcGFyYXR1c0NlbnRlcigpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodCB8fCA3MjA7XG4gICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUpIHtcbiAgICAgIHJldHVybiB7IHg6IHcgKiAwLjUsIHk6IGggKiAwLjUyLCB3OiB3ICogMC40LCBoOiBoICogMC42IH07XG4gICAgfVxuICAgIGNvbnN0IHNwYWNlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1zcGFjZXInKTtcbiAgICBpZiAoc3BhY2VyKSB7XG4gICAgICBjb25zdCByZWN0ID0gc3BhY2VyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHJlY3Qud2lkdGggPiA2MCAmJiByZWN0LmhlaWdodCA+IDYwKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgeDogcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNSxcbiAgICAgICAgICB5OiByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41LFxuICAgICAgICAgIHc6IHJlY3Qud2lkdGgsXG4gICAgICAgICAgaDogcmVjdC5oZWlnaHQsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IGxlZnRXID0gTWF0aC5tYXgoMjQwLCBNYXRoLm1pbig0NTAsIHcgKiAwLjM2KSk7XG4gICAgY29uc3QgdG9wUGFkID0gaCA8IDQ4MCA/IDc0IDogMTEyO1xuICAgIGNvbnN0IGJvdHRvbVBhZCA9IGggPCA0ODAgPyAxMDQgOiAxNDg7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTUwLCBoIC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogbGVmdFcgKiAwLjUgKyAxMCxcbiAgICAgIHk6IHRvcFBhZCArIGF2YWlsSCAqIDAuNSxcbiAgICAgIHc6IGxlZnRXIC0gMjQsXG4gICAgICBoOiBhdmFpbEgsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZWZyZXNoTGF5b3V0KCk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgY29uc3QgdGV4VyA9IHRoaXMuYmdJbWFnZS53aWR0aCB8fCAyMDQ4O1xuICAgICAgY29uc3QgdGV4SCA9IHRoaXMuYmdJbWFnZS5oZWlnaHQgfHwgMTAyNDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRleFcsIGggLyB0ZXhIKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgYnVsYlkgPSBNYXRoLm1heCgxOCwgaCAqIDAuMDg1KTtcbiAgICB0aGlzLm1hcnF1ZWVCdWxicy5mb3JFYWNoKChiLCBpKSA9PiB7XG4gICAgICBjb25zdCBieCA9ICgoaSArIDAuNSkgLyB0aGlzLm1hcnF1ZWVCdWxicy5sZW5ndGgpICogdztcbiAgICAgIGIuc2V0UG9zaXRpb24oYngsIGJ1bGJZKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGJveCA9IHRoaXMuZ2V0QXBwYXJhdHVzQ2VudGVyKCk7XG4gICAgY29uc3QgaXNTaG9ydCA9IGJveC5oIDwgMjUwO1xuXG4gICAgaWYgKHRoaXMuc3RhZ2UxQ29udGFpbmVyICYmIHRoaXMuc3RhZ2UyQ29udGFpbmVyKSB7XG4gICAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSkge1xuICAgICAgICAvLyBGcmFtZSB0aGUgdGl0bGUgY2FyZCB3aXRoIHRoZSBsaXZlIHNwaW5uaW5nIHdoZWVsIG9uIHRoZSBsZWZ0IGFuZCBjb2luIG9uIHRoZSByaWdodFxuICAgICAgICBjb25zdCBvZmZzZXQgPSBNYXRoLm1pbih3ICogMC4zNCwgNDEwKTtcbiAgICAgICAgY29uc3QgcyA9IE1hdGgubWluKDAuOTUsIHcgLyAxMjgwKTtcbiAgICAgICAgdGhpcy5zdGFnZTFDb250YWluZXIuc2V0UG9zaXRpb24odyAqIDAuNSAtIG9mZnNldCwgaCAqIDAuNTQpLnNldFNjYWxlKHMpO1xuICAgICAgICB0aGlzLnN0YWdlMkNvbnRhaW5lci5zZXRQb3NpdGlvbih3ICogMC41ICsgb2Zmc2V0LCBoICogMC41NCkuc2V0U2NhbGUocyk7XG4gICAgICB9IGVsc2UgaWYgKGlzU2hvcnQpIHtcbiAgICAgICAgLy8gU2lkZS1ieS1zaWRlIG9uIGNvbXBhY3QgbGFuZHNjYXBlIHBob25lIHZpZXdwb3J0cyAoODQ0eDM5MClcbiAgICAgICAgdGhpcy5zdGFnZTFDb250YWluZXIuc2V0UG9zaXRpb24oYm94LnggLSBib3gudyAqIDAuMjQsIGJveC55IC0gNCk7XG4gICAgICAgIHRoaXMuc3RhZ2UyQ29udGFpbmVyLnNldFBvc2l0aW9uKGJveC54ICsgYm94LncgKiAwLjI1LCBib3gueSAtIDQpO1xuICAgICAgICBjb25zdCBzID0gTWF0aC5taW4oMC42NiwgTWF0aC5taW4oYm94LncgLyAzODAsIGJveC5oIC8gMjM1KSk7XG4gICAgICAgIHRoaXMuc3RhZ2UxQ29udGFpbmVyLnNldFNjYWxlKHMpO1xuICAgICAgICB0aGlzLnN0YWdlMkNvbnRhaW5lci5zZXRTY2FsZShzKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFZlcnRpY2FsIHN0YWNrIGNlbnRlcmVkIGNsZWFubHkgaW5zaWRlIHRoZSBvcGVuIHN0YWdlIHNwYWNlclxuICAgICAgICB0aGlzLnN0YWdlMUNvbnRhaW5lci5zZXRQb3NpdGlvbihib3gueCwgYm94LnkgLSBib3guaCAqIDAuMjQpO1xuICAgICAgICB0aGlzLnN0YWdlMkNvbnRhaW5lci5zZXRQb3NpdGlvbihib3gueCwgYm94LnkgKyBib3guaCAqIDAuMjYpO1xuICAgICAgICBjb25zdCBzID0gTWF0aC5taW4oMC45NSwgTWF0aC5taW4oYm94LncgLyAyNDUsIGJveC5oIC8gNDIwKSk7XG4gICAgICAgIHRoaXMuc3RhZ2UxQ29udGFpbmVyLnNldFNjYWxlKHMpO1xuICAgICAgICB0aGlzLnN0YWdlMkNvbnRhaW5lci5zZXRTY2FsZShzKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5nbG93UmluZykge1xuICAgICAgdGhpcy5nbG93UmluZy5zZXRQb3NpdGlvbihib3gueCwgYm94LnkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGFtcENvbnRhaW5lciAmJiB0aGlzLnN0YW1wQ29udGFpbmVyLnZpc2libGUpIHtcbiAgICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0UG9zaXRpb24oYm94LngsIGJveC55KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQm9vdGhBcHBhcmF0dXMoYm9vdGg6IEJvb3RoQ29uZmlnLCBjdXN0b21TdGFnZTFXZWlnaHRzOiBudW1iZXJbXSB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3RhZ2UxQ29udGFpbmVyIHx8ICF0aGlzLnN0YWdlMkNvbnRhaW5lcikgcmV0dXJuO1xuICAgIHRoaXMuc3RhZ2UxQ29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLnN0YWdlMkNvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgdGhpcy5zcGlubmVyMSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLnNwaW5uZXIyID0gdW5kZWZpbmVkO1xuICAgIHRoaXMuY29pblNwcml0ZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLmNvaW5CYWRnZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLmRpZVNwcml0ZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLmRpZUJhZGdlID0gdW5kZWZpbmVkO1xuICAgIHRoaXMuYmFnU3ByaXRlID0gdW5kZWZpbmVkO1xuICAgIHRoaXMucG9wcGVkTWFyYmxlID0gdW5kZWZpbmVkO1xuICAgIHRoaXMubWFyYmxlSGlnaGxpZ2h0ID0gdW5kZWZpbmVkO1xuICAgIHRoaXMubWFyYmxlTGFiZWwgPSB1bmRlZmluZWQ7XG5cbiAgICBjb25zdCBzMVdlaWdodHMgPSBnZXRTdGFnZTFXZWlnaHRzKGJvb3RoLCBjdXN0b21TdGFnZTFXZWlnaHRzKTtcbiAgICB0aGlzLmJ1aWxkU3RhZ2VWaXN1YWwodGhpcy5zdGFnZTFDb250YWluZXIsIGJvb3RoLnN0YWdlMSwgczFXZWlnaHRzLCAxKTtcbiAgICB0aGlzLmJ1aWxkU3RhZ2VWaXN1YWwoXG4gICAgICB0aGlzLnN0YWdlMkNvbnRhaW5lcixcbiAgICAgIGJvb3RoLnN0YWdlMixcbiAgICAgIGJvb3RoLnN0YWdlMi5vdXRjb21lcy5tYXAoKG8pID0+IG8uYWR2ZXJ0aXNlZFdlaWdodCksXG4gICAgICAyXG4gICAgKTtcblxuICAgIHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdGFnZVZpc3VhbChcbiAgICBwYXJlbnQ6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIsXG4gICAgc3RhZ2U6IFN0YWdlQ29uZmlnLFxuICAgIHdlaWdodHM6IG51bWJlcltdLFxuICAgIHN0YWdlTnVtOiAxIHwgMlxuICApOiB2b2lkIHtcbiAgICAvLyBTdGFnZSBuYW1lcGxhdGUgYmVsb3cgYXBwYXJhdHVzXG4gICAgY29uc3QgcGxhdGVCZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCBzdGFnZU51bSA9PT0gMSA/IDEwNCA6IDg0LCAxNzgsIDI0LCAweDJiMTYwYywgMC44OCkuc2V0U3Ryb2tlU3R5bGUoMiwgMHhkNGEyNGMsIDAuOSk7XG4gICAgY29uc3QgcGxhdGVUeHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgc3RhZ2VOdW0gPT09IDEgPyAxMDQgOiA4NCwgYFNUQUdFICR7c3RhZ2VOdW19OiAke3N0YWdlLm5hbWUudG9VcHBlckNhc2UoKX1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZlOWI4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBwYXJlbnQuYWRkKFtwbGF0ZUJnLCBwbGF0ZVR4dF0pO1xuXG4gICAgaWYgKHN0YWdlLnR5cGUgPT09ICdzcGlubmVyJykge1xuICAgICAgY29uc3QgcmFkaXVzID0gc3RhZ2VOdW0gPT09IDEgPyA4MiA6IDY2O1xuICAgICAgY29uc3QgcmlnID0gdGhpcy5jcmVhdGVTcGlubmVyUmlnKHN0YWdlLCB3ZWlnaHRzLCByYWRpdXMpO1xuICAgICAgcGFyZW50LmFkZChyaWcuY29udGFpbmVyKTtcbiAgICAgIGlmIChzdGFnZU51bSA9PT0gMSkgdGhpcy5zcGlubmVyMSA9IHJpZztcbiAgICAgIGVsc2UgdGhpcy5zcGlubmVyMiA9IHJpZztcbiAgICB9IGVsc2UgaWYgKHN0YWdlLnR5cGUgPT09ICdjb2luJykge1xuICAgICAgY29uc3Qgc2hhZG93ID0gdGhpcy5hZGQuZWxsaXBzZSgwLCA0OCwgOTYsIDI2LCAweDAwMDAwMCwgMC4zNik7XG4gICAgICB0aGlzLmNvaW5TcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAtNCwgJ3Nwcl9jb2luJykuc2V0RGlzcGxheVNpemUoMTA4LCAxMDgpO1xuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCA1MCwgOTIsIDI0LCAweDQ1MWEwMywgMC45Mikuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmMmMxNGUsIDEpO1xuICAgICAgdGhpcy5jb2luQmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA1MCwgJ0hFQURTJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkxpbGl0YSBPbmVcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZlMDgyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICBwYXJlbnQuYWRkKFtzaGFkb3csIHRoaXMuY29pblNwcml0ZSwgYmFkZ2VCZywgdGhpcy5jb2luQmFkZ2VdKTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlLnR5cGUgPT09ICdkaWUnKSB7XG4gICAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKDAsIDUwLCA5NiwgMjYsIDB4MDAwMDAwLCAwLjM2KTtcbiAgICAgIHRoaXMuZGllU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgLTQsICdzcHJfZGllJykuc2V0RGlzcGxheVNpemUoMTA2LCAxMDYpO1xuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCA1MCwgODgsIDI0LCAweDQ1MWEwMywgMC45Mikuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmMmMxNGUsIDEpO1xuICAgICAgdGhpcy5kaWVCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDUwLCAnUk9MTDogMScsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJMaWxpdGEgT25lXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZTA4MicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgcGFyZW50LmFkZChbc2hhZG93LCB0aGlzLmRpZVNwcml0ZSwgYmFkZ2VCZywgdGhpcy5kaWVCYWRnZV0pO1xuICAgIH0gZWxzZSBpZiAoc3RhZ2UudHlwZSA9PT0gJ21hcmJsZV9iYWcnKSB7XG4gICAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKDAsIDUyLCAxMDYsIDI2LCAweDAwMDAwMCwgMC4zOCk7XG4gICAgICB0aGlzLmJhZ1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKC0xNiwgMCwgJ3Nwcl9iYWcnKS5zZXREaXNwbGF5U2l6ZSgxMDgsIDEwOCk7XG4gICAgICB0aGlzLnBvcHBlZE1hcmJsZSA9IHRoaXMuYWRkLmNpcmNsZSg0NiwgOCwgMjIsIDB4ZDYyODM5LCAxKS5zZXRTdHJva2VTdHlsZSgzLCAweGZmZjNkMSwgMC45NSk7XG4gICAgICB0aGlzLm1hcmJsZUhpZ2hsaWdodCA9IHRoaXMuYWRkLmNpcmNsZSgzOSwgMSwgNiwgMHhmZmZmZmYsIDAuNzIpO1xuICAgICAgdGhpcy5tYXJibGVMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDQ2LCA0MiwgJ1JVQlknLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiTGlsaXRhIE9uZVwiLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmUwODInLFxuICAgICAgICAgIHN0cm9rZTogJyMyYjEyMDYnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICBwYXJlbnQuYWRkKFtzaGFkb3csIHRoaXMuYmFnU3ByaXRlLCB0aGlzLnBvcHBlZE1hcmJsZSwgdGhpcy5tYXJibGVIaWdobGlnaHQsIHRoaXMubWFyYmxlTGFiZWxdKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNwaW5uZXJSaWcoc3RhZ2U6IFN0YWdlQ29uZmlnLCB3ZWlnaHRzOiBudW1iZXJbXSwgcmFkaXVzOiBudW1iZXIpOiBTcGlubmVyUmlnIHtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgLTQpO1xuICAgIGNvbnN0IHdoZWVsID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuXG4gICAgLy8gT3V0ZXIgbWFob2dhbnkgJiBicmFzcyBzaGFkb3cvYmV6ZWxcbiAgICBjb25zdCBkcm9wU2hhZG93ID0gdGhpcy5hZGQuY2lyY2xlKDAsIDYsIHJhZGl1cyArIDEyLCAweDAwMDAwMCwgMC4zNik7XG4gICAgY29uc3QgYnJhc3NPdXRlciA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCByYWRpdXMgKyAxMCwgMHhiODgyMmUsIDEpLnNldFN0cm9rZVN0eWxlKDQsIDB4NWMzNzExLCAxKTtcbiAgICBjb25zdCBicmFzc0lubmVyID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIHJhZGl1cyArIDQsIDB4ZjJjOTZiLCAxKTtcblxuICAgIGNvbnN0IGcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IHRvdGFsVyA9IHdlaWdodHMucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCk7XG4gICAgY29uc3QgYW5nbGVzOiBTcGlubmVyUmlnWydhbmdsZXMnXSA9IFtdO1xuICAgIGxldCBjdXJzb3IgPSAtTWF0aC5QSSAvIDI7XG5cbiAgICBzdGFnZS5vdXRjb21lcy5mb3JFYWNoKChvLCBpKSA9PiB7XG4gICAgICBjb25zdCBmcmFjID0gd2VpZ2h0c1tpXSAvIHRvdGFsVztcbiAgICAgIGNvbnN0IHN3ZWVwID0gZnJhYyAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3RhcnQgPSBjdXJzb3I7XG4gICAgICBjb25zdCBlbmQgPSBjdXJzb3IgKyBzd2VlcDtcbiAgICAgIGNvbnN0IG1pZCA9IChzdGFydCArIGVuZCkgKiAwLjU7XG4gICAgICBjdXJzb3IgPSBlbmQ7XG5cbiAgICAgIGNvbnN0IGNvbG9yTnVtID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuSGV4U3RyaW5nVG9Db2xvcihvLmNvbG9yKS5jb2xvcjtcbiAgICAgIGcuZmlsbFN0eWxlKGNvbG9yTnVtLCAxKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbygwLCAwKTtcbiAgICAgIGcuYXJjKDAsIDAsIHJhZGl1cywgc3RhcnQsIGVuZCwgZmFsc2UpO1xuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcblxuICAgICAgZy5saW5lU3R5bGUoMi41LCAweGZmZjFjYywgMC45Mik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oMCwgMCk7XG4gICAgICBnLmxpbmVUbyhNYXRoLmNvcyhzdGFydCkgKiByYWRpdXMsIE1hdGguc2luKHN0YXJ0KSAqIHJhZGl1cyk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gR29sZGVuIGJyYXNzIHBlZyBvbiBvdXRlciByaW1cbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZkZjdlLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShNYXRoLmNvcyhzdGFydCkgKiAocmFkaXVzIC0gNCksIE1hdGguc2luKHN0YXJ0KSAqIChyYWRpdXMgLSA0KSwgMy41KTtcblxuICAgICAgLy8gV2VkZ2UgbGFiZWxcbiAgICAgIGNvbnN0IGxhYmVsRGlzdCA9IHJhZGl1cyAqIDAuNjI7XG4gICAgICBjb25zdCBseCA9IE1hdGguY29zKG1pZCkgKiBsYWJlbERpc3Q7XG4gICAgICBjb25zdCBseSA9IE1hdGguc2luKG1pZCkgKiBsYWJlbERpc3Q7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChseCwgbHksIG8uc2hvcnRMYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkxpbGl0YSBPbmVcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiByYWRpdXMgPj0gNzUgPyAnMjBweCcgOiAnMTZweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZGY3JyxcbiAgICAgICAgICBzdHJva2U6ICcjMjQxMDA3JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgd2hlZWwuYWRkKGxibCk7XG5cbiAgICAgIGFuZ2xlcy5wdXNoKHsgaWQ6IG8uaWQsIHN0YXJ0LCBlbmQsIG1pZCwgY29sb3I6IG8uY29sb3IsIGxhYmVsOiBvLmxhYmVsIH0pO1xuICAgIH0pO1xuXG4gICAgd2hlZWwuYWRkQXQoZywgMCk7XG5cbiAgICAvLyBDZW50ZXIgYW50aXF1ZSBicmFzcyBodWJcbiAgICBjb25zdCBodWIgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMTQsIDB4ZDhhMjQzLCAxKS5zZXRTdHJva2VTdHlsZSgzLCAweDRmMmMwYiwgMSk7XG4gICAgY29uc3QgaHViRG90ID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDUsIDB4ZmZmMmMyLCAxKTtcblxuICAgIC8vIFRvcCBicmFzcyBwb2ludGVyIHRyaWFuZ2xlXG4gICAgY29uc3QgcG9pbnRlciA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgcG9pbnRlci5maWxsU3R5bGUoMHhmZmQ2NmIsIDEpO1xuICAgIHBvaW50ZXIubGluZVN0eWxlKDMsIDB4NGYyYzBiLCAxKTtcbiAgICBwb2ludGVyLmJlZ2luUGF0aCgpO1xuICAgIHBvaW50ZXIubW92ZVRvKC0xMSwgLShyYWRpdXMgKyAxNikpO1xuICAgIHBvaW50ZXIubGluZVRvKDExLCAtKHJhZGl1cyArIDE2KSk7XG4gICAgcG9pbnRlci5saW5lVG8oMCwgLShyYWRpdXMgLSA4KSk7XG4gICAgcG9pbnRlci5jbG9zZVBhdGgoKTtcbiAgICBwb2ludGVyLmZpbGxQYXRoKCk7XG4gICAgcG9pbnRlci5zdHJva2VQYXRoKCk7XG5cbiAgICBjb250YWluZXIuYWRkKFtkcm9wU2hhZG93LCBicmFzc091dGVyLCBicmFzc0lubmVyLCB3aGVlbCwgaHViLCBodWJEb3QsIHBvaW50ZXJdKTtcblxuICAgIHJldHVybiB7XG4gICAgICBjb250YWluZXIsXG4gICAgICB3aGVlbCxcbiAgICAgIHBvaW50ZXIsXG4gICAgICByYWRpdXMsXG4gICAgICBhbmdsZXMsXG4gICAgICBjdXJyZW50QW5nbGU6IDAsXG4gICAgICB0YXJnZXRBbmdsZTogMCxcbiAgICAgIHNwaW5uaW5nOiBmYWxzZSxcbiAgICAgIHNwaW5FbGFwc2VkOiAwLFxuICAgICAgc3BpbkR1cmF0aW9uOiAwLjg1LFxuICAgICAgc3RhcnRBbmdsZTogMCxcbiAgICAgIGxhc3RUaWNrU2xpY2U6IC0xLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNwaW5SaWdUb091dGNvbWUocmlnOiBTcGlubmVyUmlnLCBvdXRjb21lSWQ6IHN0cmluZywgZHVyYXRpb246IG51bWJlciwgZnVsbFNwaW5zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzbGljZSA9IHJpZy5hbmdsZXMuZmluZCgoYSkgPT4gYS5pZCA9PT0gb3V0Y29tZUlkKSB8fCByaWcuYW5nbGVzWzBdO1xuICAgIC8vIFBvaW50ZXIgaXMgYXQgLVBJLzI7IHdlIHdhbnQgc2xpY2UubWlkICsgd2hlZWxBbmdsZSA9PT0gLVBJLzIgKG1vZCAyUEkpXG4gICAgY29uc3Qgaml0dGVyID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogKHNsaWNlLmVuZCAtIHNsaWNlLnN0YXJ0KSAqIDAuNTU7XG4gICAgY29uc3QgZGVzaXJlZEZpbmFsID0gLU1hdGguUEkgLyAyIC0gKHNsaWNlLm1pZCArIGppdHRlcik7XG4gICAgY29uc3QgY3VycmVudE5vcm0gPSAoKHJpZy5jdXJyZW50QW5nbGUgJSAoTWF0aC5QSSAqIDIpKSArIE1hdGguUEkgKiAyKSAlIChNYXRoLlBJICogMik7XG4gICAgY29uc3QgZGVzaXJlZE5vcm0gPSAoKGRlc2lyZWRGaW5hbCAlIChNYXRoLlBJICogMikpICsgTWF0aC5QSSAqIDIpICUgKE1hdGguUEkgKiAyKTtcbiAgICBsZXQgZGVsdGEgPSBkZXNpcmVkTm9ybSAtIGN1cnJlbnROb3JtO1xuICAgIGlmIChkZWx0YSA8IDApIGRlbHRhICs9IE1hdGguUEkgKiAyO1xuXG4gICAgcmlnLnN0YXJ0QW5nbGUgPSByaWcuY3VycmVudEFuZ2xlO1xuICAgIHJpZy50YXJnZXRBbmdsZSA9IHJpZy5jdXJyZW50QW5nbGUgKyBmdWxsU3BpbnMgKiBNYXRoLlBJICogMiArIGRlbHRhO1xuICAgIHJpZy5zcGluRWxhcHNlZCA9IDA7XG4gICAgcmlnLnNwaW5EdXJhdGlvbiA9IGR1cmF0aW9uO1xuICAgIHJpZy5zcGlubmluZyA9IHRydWU7XG4gICAgcmlnLmxhc3RUaWNrU2xpY2UgPSAtMTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZUNvaW4oczJJZDogc3RyaW5nLCBkdXJhdGlvbjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNvaW5TcHJpdGUgfHwgIXRoaXMuY29pbkJhZGdlKSByZXR1cm47XG4gICAgcGxheVNmeCgnY29pbicsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDggfSk7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuY29pblNwcml0ZSk7XG4gICAgdGhpcy5jb2luU3ByaXRlLnNldFNjYWxlKDEwOCAvIDI1NiwgMTA4IC8gMjU2KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5jb2luU3ByaXRlLFxuICAgICAgc2NhbGVZOiAwLjA2LFxuICAgICAgZHVyYXRpb246IE1hdGgubWF4KDcwLCAoZHVyYXRpb24gKiAxMDAwKSAvIDYpLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIHJlcGVhdDogMixcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmNvaW5CYWRnZSkge1xuICAgICAgICAgIHRoaXMuY29pbkJhZGdlLnNldFRleHQoczJJZC50b1VwcGVyQ2FzZSgpKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZURpZShvdXRjb21lSWQ6IHN0cmluZywgZHVyYXRpb246IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5kaWVTcHJpdGUgfHwgIXRoaXMuZGllQmFkZ2UpIHJldHVybjtcbiAgICBwbGF5U2Z4KCdkaWNlJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4xIH0pO1xuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmRpZVNwcml0ZSk7XG4gICAgdGhpcy5kaWVTcHJpdGUuc2V0QW5nbGUoMCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuZGllU3ByaXRlLFxuICAgICAgYW5nbGU6IDM2MCxcbiAgICAgIHk6IC0xOCxcbiAgICAgIGR1cmF0aW9uOiBNYXRoLm1heCgxMjAsIGR1cmF0aW9uICogNTAwKSxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuZGllU3ByaXRlKSB7XG4gICAgICAgICAgdGhpcy5kaWVTcHJpdGUuc2V0QW5nbGUoMCk7XG4gICAgICAgICAgdGhpcy5kaWVTcHJpdGUuc2V0WSgtNCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuZGllQmFkZ2UpIHtcbiAgICAgICAgICB0aGlzLmRpZUJhZGdlLnNldFRleHQoYFJPTEw6ICR7b3V0Y29tZUlkfWApO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhbmltYXRlTWFyYmxlQmFnKHMySWQ6IHN0cmluZywgZHVyYXRpb246IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iYWdTcHJpdGUgfHwgIXRoaXMucG9wcGVkTWFyYmxlIHx8ICF0aGlzLm1hcmJsZUxhYmVsIHx8ICF0aGlzLmFjdGl2ZUJvb3RoKSByZXR1cm47XG4gICAgcGxheVNmeCgnbWFyYmxlJywgeyB2b2x1bWU6IDAuNiwgaml0dGVyOiAwLjEgfSk7XG4gICAgY29uc3Qgb3V0Y29tZSA9IHRoaXMuYWN0aXZlQm9vdGguc3RhZ2UyLm91dGNvbWVzLmZpbmQoKG8pID0+IG8uaWQgPT09IHMySWQpO1xuICAgIGNvbnN0IGNvbG9ySGV4ID0gb3V0Y29tZSA/IFBoYXNlci5EaXNwbGF5LkNvbG9yLkhleFN0cmluZ1RvQ29sb3Iob3V0Y29tZS5jb2xvcikuY29sb3IgOiAweGQ2MjgzOTtcblxuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmJhZ1Nwcml0ZSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuYmFnU3ByaXRlLFxuICAgICAgYW5nbGU6IHsgZnJvbTogLTEwLCB0bzogMTAgfSxcbiAgICAgIGR1cmF0aW9uOiA3NSxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICByZXBlYXQ6IDIsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0aGlzLmJhZ1Nwcml0ZT8uc2V0QW5nbGUoMCksXG4gICAgfSk7XG5cbiAgICB0aGlzLnBvcHBlZE1hcmJsZS5zZXRGaWxsU3R5bGUoY29sb3JIZXgsIDEpO1xuICAgIHRoaXMucG9wcGVkTWFyYmxlLnNldFNjYWxlKDAuMik7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMucG9wcGVkTWFyYmxlLFxuICAgICAgc2NhbGU6IDEsXG4gICAgICBkdXJhdGlvbjogTWF0aC5tYXgoMTQwLCBkdXJhdGlvbiAqIDQ1MCksXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcbiAgICB0aGlzLm1hcmJsZUxhYmVsLnNldFRleHQob3V0Y29tZSA/IG91dGNvbWUubGFiZWwudG9VcHBlckNhc2UoKSA6IHMySWQudG9VcHBlckNhc2UoKSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduR29sZEJ1cnN0KGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwb3MgPSB0aGlzLmdldEFwcGFyYXR1c0NlbnRlcigpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMTMwO1xuICAgICAgY29uc3QgZG90ID0gdGhpcy5hZGQuY2lyY2xlKHBvcy54LCBwb3MueSwgMyArIE1hdGgucmFuZG9tKCkgKiA0LCAweGZmZTA2NiwgMC45NSkuc2V0RGVwdGgoMTYpO1xuICAgICAgdGhpcy5zcGFya2xlUGFydGljbGVzLnB1c2goe1xuICAgICAgICBkb3QsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCAtIDM1LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGR0U2Vjb25kcztcblxuICAgIC8vIFR3aW5rbGUgbWFycXVlZSBidWxic1xuICAgIHRoaXMubWFycXVlZUJ1bGJzLmZvckVhY2goKGIsIGkpID0+IHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogNC4yICsgaSAqIDAuNyk7XG4gICAgICBiLnNldEFscGhhKHB1bHNlKTtcbiAgICB9KTtcblxuICAgIC8vIEdlbnRsZSBpZGxlIGRlbW8gc3BpbiBvbiB0aXRsZSBzY3JlZW5cbiAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSAmJiB0aGlzLnNwaW5uZXIxICYmICF0aGlzLnNwaW5uZXIxLnNwaW5uaW5nKSB7XG4gICAgICB0aGlzLnNwaW5uZXIxLmN1cnJlbnRBbmdsZSArPSBkdFNlY29uZHMgKiAwLjg1O1xuICAgICAgdGhpcy5zcGlubmVyMS53aGVlbC5zZXRSb3RhdGlvbih0aGlzLnNwaW5uZXIxLmN1cnJlbnRBbmdsZSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFjdGl2ZSBzcGlubmVyIHJpZ3NcbiAgICB0aGlzLnVwZGF0ZVNwaW5uZXJSaWcodGhpcy5zcGlubmVyMSwgZHRTZWNvbmRzKTtcbiAgICB0aGlzLnVwZGF0ZVNwaW5uZXJSaWcodGhpcy5zcGlubmVyMiwgZHRTZWNvbmRzKTtcblxuICAgIC8vIEdvbGQgY29udmVyZ2VuY2UgYXVyYSBwdWxzZVxuICAgIGlmICh0aGlzLmdsb3dSaW5nKSB7XG4gICAgICBpZiAodGhpcy5nb2xkR2xvd0FjdGl2ZSkge1xuICAgICAgICBjb25zdCBwID0gMC4xNiArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogNS4wKTtcbiAgICAgICAgdGhpcy5nbG93UmluZy5zZXRGaWxsU3R5bGUoMHhmZmQyNGQsIHApO1xuICAgICAgICB0aGlzLmdsb3dSaW5nLnNldFNjYWxlKDEuMCArIDAuMDYgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogMy41KSk7XG4gICAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgZHRTZWNvbmRzICogNykge1xuICAgICAgICAgIHRoaXMuc3Bhd25Hb2xkQnVyc3QoMSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZ2xvd1Jpbmcuc2V0RmlsbFN0eWxlKDB4ZmZkMjRkLCAwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZ29sZCBzcGFya2xlIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrbGVQYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnNwYXJrbGVQYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHRTZWNvbmRzO1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgcC5kb3QuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnNwYXJrbGVQYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAuZG90LnggKz0gcC52eCAqIGR0U2Vjb25kcztcbiAgICAgIHAuZG90LnkgKz0gcC52eSAqIGR0U2Vjb25kcztcbiAgICAgIHAudnkgKz0gMTIwICogZHRTZWNvbmRzO1xuICAgICAgcC5kb3Quc2V0QWxwaGEoMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTcGlubmVyUmlnKHJpZzogU3Bpbm5lclJpZyB8IHVuZGVmaW5lZCwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghcmlnIHx8ICFyaWcuc3Bpbm5pbmcpIHJldHVybjtcbiAgICByaWcuc3BpbkVsYXBzZWQgKz0gZHQ7XG4gICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHJpZy5zcGluRWxhcHNlZCAvIHJpZy5zcGluRHVyYXRpb24pO1xuICAgIC8vIEN1YmljIGVhc2Utb3V0XG4gICAgY29uc3QgZWFzZWQgPSAxIC0gTWF0aC5wb3coMSAtIHQsIDMpO1xuICAgIHJpZy5jdXJyZW50QW5nbGUgPSByaWcuc3RhcnRBbmdsZSArIChyaWcudGFyZ2V0QW5nbGUgLSByaWcuc3RhcnRBbmdsZSkgKiBlYXNlZDtcbiAgICByaWcud2hlZWwuc2V0Um90YXRpb24ocmlnLmN1cnJlbnRBbmdsZSk7XG5cbiAgICAvLyBUaWNrIHNvdW5kIG9uIHdlZGdlIGNyb3NzaW5nXG4gICAgY29uc3Qgc2xpY2VDb3VudCA9IHJpZy5hbmdsZXMubGVuZ3RoO1xuICAgIGNvbnN0IHNsaWNlSWR4ID0gTWF0aC5mbG9vcigoKChyaWcuY3VycmVudEFuZ2xlICUgKE1hdGguUEkgKiAyKSkgKyBNYXRoLlBJICogMikgLyAoTWF0aC5QSSAqIDIpKSAqIHNsaWNlQ291bnQpO1xuICAgIGlmIChzbGljZUlkeCAhPT0gcmlnLmxhc3RUaWNrU2xpY2UpIHtcbiAgICAgIHJpZy5sYXN0VGlja1NsaWNlID0gc2xpY2VJZHg7XG4gICAgICBwbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuMzUsIGppdHRlcjogMC4xLCBtaW5HYXBNczogNDIgfSk7XG4gICAgfVxuXG4gICAgaWYgKHQgPj0gMSkge1xuICAgICAgcmlnLnNwaW5uaW5nID0gZmFsc2U7XG4gICAgICByaWcuY3VycmVudEFuZ2xlID0gcmlnLnRhcmdldEFuZ2xlO1xuICAgICAgcmlnLndoZWVsLnNldFJvdGF0aW9uKHJpZy5jdXJyZW50QW5nbGUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEJvb3RoQ29uZmlnLFxuICBCb290aFByb2dyZXNzLFxuICBDb21wb3VuZE91dGNvbWUsXG4gIERpYWdyYW1Nb2RlLFxuICBTY3JlZW5TdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHtcbiAgQk9PVEhTLFxuICBidWlsZENvbXBvdW5kT3V0Y29tZXMsXG4gIGV2YWx1YXRlQ29udmVyZ2VuY2UsXG4gIGZvcm1hdFBjdCxcbiAgZ2VuZXJhdGVUaGVvQ2hvaWNlcyxcbiAgZ2V0U3RhZ2UxV2VpZ2h0cyxcbiAgZ2V0VGFyZ2V0VGhlb3JldGljYWwsXG59IGZyb20gJy4uL2Jvb3Rocyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlBY3Rpb25zIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RCb290aDogKGlkeDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNldERpYWdyYW1Nb2RlOiAobW9kZTogRGlhZ3JhbU1vZGUpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlT3V0Y29tZVNlbGVjdDogKGtleTogc3RyaW5nKSA9PiB2b2lkO1xuICBvblBpY2tUaGVvQ2hvaWNlOiAoaXNDb3JyZWN0OiBib29sZWFuLCBsYWJlbDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblJ1blRyaWFsczogKGNvdW50OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUmVzZXRUcmlhbHM6ICgpID0+IHZvaWQ7XG4gIG9uU3RhbXBWZXJkaWN0OiAodmVyZGljdDogJ2ZhaXInIHwgJ3JpZ2dlZCcpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25TZXRDdXN0b21XZWlnaHRzOiAod2VpZ2h0czogbnVtYmVyW10gfCBudWxsKSA9PiB2b2lkO1xuICBvbk5leHRCb290aDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeUJvb3RoOiAoKSA9PiB2b2lkO1xuICBvblBsYXlBZ2FpbjogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFdvcmtiZW5jaFVJIHtcbiAgcHJpdmF0ZSBhY3Rpb25zOiBVSUFjdGlvbnM7XG4gIHByaXZhdGUgZWw6IFJlY29yZDxzdHJpbmcsIEhUTUxFbGVtZW50PjtcblxuICBjb25zdHJ1Y3RvcihhY3Rpb25zOiBVSUFjdGlvbnMpIHtcbiAgICB0aGlzLmFjdGlvbnMgPSBhY3Rpb25zO1xuICAgIHRoaXMuZWwgPSB7XG4gICAgICB0aXRsZU92ZXJsYXk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhLFxuICAgICAgdGl0bGVIaWdoc2NvcmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1oaWdoc2NvcmUnKSEsXG4gICAgICBodWRSb290OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSEsXG4gICAgICBib290aFRhYnM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib290aC10YWJzJykhLFxuICAgICAgaHVkU2NvcmU6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSEsXG4gICAgICBodWRCYWRnZXM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFkZ2VzJykhLFxuICAgICAgYnRuTXV0ZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhLFxuICAgICAgYm9vdGhUaXRsZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvb3RoLXRpdGxlJykhLFxuICAgICAgdGFyZ2V0UGlsbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC1waWxsJykhLFxuICAgICAgdHdpc3RCYW5uZXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0d2lzdC1iYW5uZXInKSEsXG4gICAgICBsYXN0UmVzdWx0Q2hpcDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhc3QtcmVzdWx0LWNoaXAnKSEsXG4gICAgICBidG5TdGFtcEZhaXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhbXAtZmFpcicpISxcbiAgICAgIGJ0blN0YW1wUmlnZ2VkOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YW1wLXJpZ2dlZCcpISxcbiAgICAgIHN0YW1wSGludEZhaXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFtcC1oaW50LWZhaXInKSEsXG4gICAgICBzdGFtcEhpbnRSaWdnZWQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFtcC1oaW50LXJpZ2dlZCcpISxcbiAgICAgIGJ0blZpZXdUcmVlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpZXctdHJlZScpISxcbiAgICAgIGJ0blZpZXdHcmlkOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpZXctZ3JpZCcpISxcbiAgICAgIHN0ZXAxQmFkZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwMS1iYWRnZScpISxcbiAgICAgIHN0ZXAyQmFkZ2U6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwMi1iYWRnZScpISxcbiAgICAgIGluc3RyVGFyZ2V0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5zdHItdGFyZ2V0JykhLFxuICAgICAgbWFwcGVySW5zdHJ1Y3Rpb246IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXBwZXItaW5zdHJ1Y3Rpb24nKSEsXG4gICAgICBkaWFncmFtVmlld3BvcnQ6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaWFncmFtLXZpZXdwb3J0JykhLFxuICAgICAgdGhlb1Byb21wdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RoZW8tcHJvbXB0JykhLFxuICAgICAgdGhlb0Nob2ljZXM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aGVvLWNob2ljZXMnKSEsXG4gICAgICBjaGFydFBhbmVsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hhcnQtcGFuZWwnKSEsXG4gICAgICB0cmlhbENvdW50ZXI6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmlhbC1jb3VudGVyJykhLFxuICAgICAgY29udmVyZ2VuY2VCYWRnZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnZlcmdlbmNlLWJhZGdlJykhLFxuICAgICAgc3RhdEV4cFBjdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZXhwLXBjdCcpISxcbiAgICAgIHN0YXRUaGVvUGN0OiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC10aGVvLXBjdCcpISxcbiAgICAgIHN0YXREcmlmdDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZHJpZnQnKSEsXG4gICAgICBiYXJzQ29udGFpbmVyOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFycy1jb250YWluZXInKSEsXG4gICAgICB0dW5lck1vZGFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHVuZXItbW9kYWwnKSEsXG4gICAgICB0dW5lckJvZHk6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dW5lci1ib2R5JykhLFxuICAgICAgdmVyZGljdE1vZGFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC1tb2RhbCcpISxcbiAgICAgIHZlcmRpY3RTZWFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC1zZWFsJykhLFxuICAgICAgdmVyZGljdEhlYWRpbmc6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LWhlYWRpbmcnKSEsXG4gICAgICB2ZXJkaWN0RXhwbGFuYXRpb246IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LWV4cGxhbmF0aW9uJykhLFxuICAgICAgdmVyZGljdE1ldHJpY3M6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LW1ldHJpY3MnKSEsXG4gICAgICBidG5OZXh0Qm9vdGg6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1ib290aCcpISxcbiAgICAgIGdhbWVvdmVyTW9kYWw6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1tb2RhbCcpISxcbiAgICAgIGZpbmFsZUhlYWRpbmc6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaW5hbGUtaGVhZGluZycpISxcbiAgICAgIGZpbmFsZVNjb3JlOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmluYWxlLXNjb3JlJykhLFxuICAgICAgZmluYWxlU3VtbWFyeTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsZS1zdW1tYXJ5JykhLFxuICAgIH07XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3RhcnQoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12aWV3LXRyZWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TZXREaWFncmFtTW9kZSgndHJlZScpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpZXctZ3JpZCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblNldERpYWdyYW1Nb2RlKCdncmlkJykpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHJpYWwtMScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblJ1blRyaWFscygxKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10cmlhbC0xMCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblJ1blRyaWFscygxMCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHJpYWwtMTAwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUnVuVHJpYWxzKDEwMCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQtdHJpYWxzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUmVzZXRUcmlhbHMoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFtcC1mYWlyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3RhbXBWZXJkaWN0KCdmYWlyJykpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhbXAtcmlnZ2VkJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3RhbXBWZXJkaWN0KCdyaWdnZWQnKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1bmVyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbC50dW5lck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLXR1bmVyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbC50dW5lck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFwcGx5LXR1bmVyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbC50dW5lck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RvcmUtYm9vdGgnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TZXRDdXN0b21XZWlnaHRzKG51bGwpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtYm9vdGgnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsLnZlcmRpY3RNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbk5leHRCb290aCgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmV0cnktYm9vdGgnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsLnZlcmRpY3RNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJldHJ5Qm9vdGgoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsLmdhbWVvdmVyTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25QbGF5QWdhaW4oKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoXG4gICAgc2NyZWVuOiBTY3JlZW5TdGF0ZSxcbiAgICBib290aDogQm9vdGhDb25maWcsXG4gICAgcHJvZ3Jlc3M6IEJvb3RoUHJvZ3Jlc3MsXG4gICAgYWxsUHJvZ3Jlc3M6IEJvb3RoUHJvZ3Jlc3NbXSxcbiAgICBkaWFncmFtTW9kZTogRGlhZ3JhbU1vZGUsXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICBoaWdoU2NvcmU6IG51bWJlcixcbiAgICBtdXRlZDogYm9vbGVhbixcbiAgICBsYXN0UmVzdWx0VGV4dDogc3RyaW5nIHwgbnVsbFxuICApOiB2b2lkIHtcbiAgICAvLyBTY3JlZW4gdmlzaWJpbGl0eVxuICAgIGlmIChzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZWwudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbC5odWRSb290LmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMuZWwudGl0bGVIaWdoc2NvcmUudGV4dENvbnRlbnQgPSBoaWdoU2NvcmUgPiAwID8gYEJFU1QgQVVESVRPUiBTQ09SRTogJHtoaWdoU2NvcmV9IFBUU2AgOiAnJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsLmh1ZFJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuXG4gICAgLy8gVG9wIG1hcnF1ZWUgdGFicyAmIHN0YXRzXG4gICAgdGhpcy5yZW5kZXJCb290aFRhYnMoYm9vdGguaW5kZXgsIGFsbFByb2dyZXNzKTtcbiAgICBjb25zdCBiYWRnZXMgPSBhbGxQcm9ncmVzcy5maWx0ZXIoKHApID0+IHAuYXVkaXRlZCAmJiBwLnZlcmRpY3RDb3JyZWN0KS5sZW5ndGg7XG4gICAgdGhpcy5lbC5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gICAgdGhpcy5lbC5odWRCYWRnZXMudGV4dENvbnRlbnQgPSBgJHtiYWRnZXN9LyR7Qk9PVEhTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWwuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuXG4gICAgLy8gU3RhZ2UgYmFubmVyXG4gICAgdGhpcy5lbC5ib290aFRpdGxlLnRleHRDb250ZW50ID0gYm9vdGgubmFtZTtcbiAgICB0aGlzLmVsLnRhcmdldFBpbGwudGV4dENvbnRlbnQgPSBgVEFSR0VUOiAke2Jvb3RoLnRhcmdldExhYmVsfWA7XG4gICAgdGhpcy5lbC5pbnN0clRhcmdldC50ZXh0Q29udGVudCA9IGJvb3RoLnRhcmdldExhYmVsO1xuXG4gICAgLy8gVHdpc3QgYmFubmVyXG4gICAgaWYgKGJvb3RoLnR3aXN0ICYmIHByb2dyZXNzLnR3aXN0VHJpZ2dlcmVkKSB7XG4gICAgICB0aGlzLmVsLnR3aXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbC50d2lzdEJhbm5lci5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke2Jvb3RoLnR3aXN0LnRpdGxlfTwvc3Ryb25nPiAke2Jvb3RoLnR3aXN0LmRlc2NyaXB0aW9ufWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWwudHdpc3RCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gTGFzdCByZXN1bHQgY2hpcFxuICAgIGlmIChsYXN0UmVzdWx0VGV4dCkge1xuICAgICAgdGhpcy5lbC5sYXN0UmVzdWx0Q2hpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWwubGFzdFJlc3VsdENoaXAudGV4dENvbnRlbnQgPSBsYXN0UmVzdWx0VGV4dDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbC5sYXN0UmVzdWx0Q2hpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIGNvbXBvdW5kIG91dGNvbWVzICYgY29udmVyZ2VuY2VcbiAgICBjb25zdCBvdXRjb21lcyA9IGJ1aWxkQ29tcG91bmRPdXRjb21lcyhib290aCwgcHJvZ3Jlc3MuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3QgY29udiA9IGV2YWx1YXRlQ29udmVyZ2VuY2Uob3V0Y29tZXMsIHByb2dyZXNzLmNvdW50cywgcHJvZ3Jlc3MudHJpYWxzKTtcblxuICAgIC8vIFN0YW1wIGJ1dHRvbiBzdGF0ZXMgKHJlcXVpcmUgPj0gMjAgdHJpYWxzIG9uIG9mZmljaWFsIGJvb3RoKVxuICAgIGNvbnN0IGNhblN0YW1wID0gcHJvZ3Jlc3MudHJpYWxzID49IDIwICYmICFwcm9ncmVzcy5jdXN0b21TdGFnZTFXZWlnaHRzO1xuICAgICh0aGlzLmVsLmJ0blN0YW1wRmFpciBhcyBIVE1MQnV0dG9uRWxlbWVudCkuZGlzYWJsZWQgPSAhY2FuU3RhbXA7XG4gICAgKHRoaXMuZWwuYnRuU3RhbXBSaWdnZWQgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmRpc2FibGVkID0gIWNhblN0YW1wO1xuICAgIGNvbnN0IGhpbnQgPSBwcm9ncmVzcy5jdXN0b21TdGFnZTFXZWlnaHRzXG4gICAgICA/ICdSZXN0b3JlIG9mZmljaWFsIGJvb3RoJ1xuICAgICAgOiBwcm9ncmVzcy50cmlhbHMgPj0gMjBcbiAgICAgICAgPyAnUmVhZHkgdG8gYXVkaXQhJ1xuICAgICAgICA6IGBOZWVkICR7MjAgLSBwcm9ncmVzcy50cmlhbHN9IG1vcmUgdHJpYWxzYDtcbiAgICB0aGlzLmVsLnN0YW1wSGludEZhaXIudGV4dENvbnRlbnQgPSBoaW50O1xuICAgIHRoaXMuZWwuc3RhbXBIaW50UmlnZ2VkLnRleHRDb250ZW50ID0gaGludDtcblxuICAgIC8vIERpYWdyYW0gbW9kZSBidXR0b25zXG4gICAgdGhpcy5lbC5idG5WaWV3VHJlZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBkaWFncmFtTW9kZSA9PT0gJ3RyZWUnKTtcbiAgICB0aGlzLmVsLmJ0blZpZXdHcmlkLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGRpYWdyYW1Nb2RlID09PSAnZ3JpZCcpO1xuXG4gICAgLy8gU3RlcCBiYWRnZXNcbiAgICB0aGlzLmVsLnN0ZXAxQmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIHByb2dyZXNzLnRoZW9Mb2NrZWQpO1xuICAgIHRoaXMuZWwuc3RlcDFCYWRnZS50ZXh0Q29udGVudCA9IHByb2dyZXNzLnRoZW9Mb2NrZWQgPyAnXHUyNzEzJyA6ICcxJztcbiAgICB0aGlzLmVsLnN0ZXAyQmFkZ2UuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIHByb2dyZXNzLnRyaWFscyA+PSA0MCk7XG4gICAgdGhpcy5lbC5zdGVwMkJhZGdlLnRleHRDb250ZW50ID0gcHJvZ3Jlc3MudHJpYWxzID49IDQwID8gJ1x1MjcxMycgOiAnMic7XG5cbiAgICAvLyBSZW5kZXIgU2FtcGxlIFNwYWNlIERpYWdyYW0gKFRyZWUgb3IgR3JpZClcbiAgICBpZiAoZGlhZ3JhbU1vZGUgPT09ICd0cmVlJykge1xuICAgICAgdGhpcy5yZW5kZXJUcmVlRGlhZ3JhbShib290aCwgb3V0Y29tZXMsIHByb2dyZXNzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJPdXRjb21lR3JpZChib290aCwgb3V0Y29tZXMsIHByb2dyZXNzKTtcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgVGhlb3JldGljYWwgTG9jay1JbiBDaG9pY2VzXG4gICAgdGhpcy5yZW5kZXJUaGVvQ2hvaWNlcyhib290aCwgcHJvZ3Jlc3MpO1xuXG4gICAgLy8gUmVuZGVyIExpdmUgRnJlcXVlbmN5IEJhciBDaGFydFxuICAgIHRoaXMucmVuZGVyRnJlcXVlbmN5QmFycyhvdXRjb21lcywgcHJvZ3Jlc3MsIGNvbnYpO1xuXG4gICAgLy8gUmVuZGVyIFR1bmVyIE1vZGFsIENvbnRlbnRcbiAgICB0aGlzLnJlbmRlclR1bmVyQ29udGVudChib290aCwgcHJvZ3Jlc3MpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb290aFRhYnMoYWN0aXZlSWR4OiBudW1iZXIsIGFsbFByb2dyZXNzOiBCb290aFByb2dyZXNzW10pOiB2b2lkIHtcbiAgICB0aGlzLmVsLmJvb3RoVGFicy5pbm5lckhUTUwgPSAnJztcbiAgICBCT09USFMuZm9yRWFjaCgoYiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBwID0gYWxsUHJvZ3Jlc3NbaWR4XTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYm9vdGgtdGFiJyArIChpZHggPT09IGFjdGl2ZUlkeCA/ICcgYWN0aXZlJyA6ICcnKSArIChwLmF1ZGl0ZWQgPyAocC52ZXJkaWN0Q29ycmVjdCA/ICcgYXVkaXRlZC1vaycgOiAnIGF1ZGl0ZWQtbWlzcycpIDogJycpO1xuICAgICAgY29uc3Qgc3RhdHVzID0gcC5hdWRpdGVkID8gKHAudmVyZGljdENvcnJlY3QgPyAnIFx1MjYwNScgOiAnICEnKSA6ICcnO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7Yi5zaG9ydE5hbWV9JHtzdGF0dXN9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblNlbGVjdEJvb3RoKGlkeCkpO1xuICAgICAgdGhpcy5lbC5ib290aFRhYnMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHJlZURpYWdyYW0oYm9vdGg6IEJvb3RoQ29uZmlnLCBvdXRjb21lczogQ29tcG91bmRPdXRjb21lW10sIHByb2dyZXNzOiBCb290aFByb2dyZXNzKTogdm9pZCB7XG4gICAgY29uc3QgczFXZWlnaHRzID0gZ2V0U3RhZ2UxV2VpZ2h0cyhib290aCwgcHJvZ3Jlc3MuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3QgczFUb3RhbCA9IHMxV2VpZ2h0cy5yZWR1Y2UoKGEsIGIpID0+IGEgKyBiLCAwKTtcbiAgICBjb25zdCBzMlRvdGFsID0gYm9vdGguc3RhZ2UyLm91dGNvbWVzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIuYWR2ZXJ0aXNlZFdlaWdodCwgMCk7XG5cbiAgICBjb25zdCB3cmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgd3JhcC5jbGFzc05hbWUgPSAndHJlZS13cmFwcGVyJztcblxuICAgIGJvb3RoLnN0YWdlMS5vdXRjb21lcy5mb3JFYWNoKChzMSwgaTEpID0+IHtcbiAgICAgIGNvbnN0IGdyb3VwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBncm91cC5jbGFzc05hbWUgPSAndHJlZS1icmFuY2gtZ3JvdXAnO1xuXG4gICAgICBjb25zdCBzMU5vZGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHMxTm9kZS5jbGFzc05hbWUgPSAndHJlZS1zMS1ub2RlJztcbiAgICAgIHMxTm9kZS5zdHlsZS5ib3JkZXJDb2xvciA9IHMxLmNvbG9yO1xuICAgICAgczFOb2RlLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInN3YXRjaFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3MxLmNvbG9yfVwiPjwvc3Bhbj48c3BhbiBjbGFzcz1cIm5vZGUtbGJsXCI+JHtzMS5sYWJlbH08L3NwYW4+PHNwYW4gY2xhc3M9XCJub2RlLWZyYWNcIj4ke3MxV2VpZ2h0c1tpMV19LyR7czFUb3RhbH08L3NwYW4+YDtcblxuICAgICAgY29uc3QgbGVhdmVzQ29sID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBsZWF2ZXNDb2wuY2xhc3NOYW1lID0gJ3RyZWUtbGVhdmVzLWNvbCc7XG5cbiAgICAgIGNvbnN0IG1hdGNoaW5nID0gb3V0Y29tZXMuZmlsdGVyKChvKSA9PiBvLnMxSWQgPT09IHMxLmlkKTtcbiAgICAgIG1hdGNoaW5nLmZvckVhY2goKG8pID0+IHtcbiAgICAgICAgY29uc3QgczJPYmogPSBib290aC5zdGFnZTIub3V0Y29tZXMuZmluZCgoeCkgPT4geC5pZCA9PT0gby5zMklkKSE7XG4gICAgICAgIGNvbnN0IHNlbGVjdGVkID0gcHJvZ3Jlc3Muc2VsZWN0ZWRLZXlzLmluY2x1ZGVzKG8ua2V5KTtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAndHJlZS1sZWFmLWJ0bicgKyAoc2VsZWN0ZWQgPyAnIHNlbGVjdGVkJyA6ICcnKSArIChvLmlzRmF2b3JhYmxlICYmIHByb2dyZXNzLnRoZW9Mb2NrZWQgPyAnIGZhdm9yYWJsZS1sb2NrZWQnIDogJycpO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiYnJhbmNoLWFycm93XCI+XHUyNTAwICR7czJPYmouYWR2ZXJ0aXNlZFdlaWdodH0vJHtzMlRvdGFsfSBcdTIxOTI8L3NwYW4+PHNwYW4gY2xhc3M9XCJsZWFmLW5hbWVcIj4ke28uczFTaG9ydH0rJHtvLnMyU2hvcnR9PC9zcGFuPjxzcGFuIGNsYXNzPVwibGVhZi1wcm9iXCI+JHtvLnRoZW9OdW19LyR7by50aGVvRGVufTwvc3Bhbj5gO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Ub2dnbGVPdXRjb21lU2VsZWN0KG8ua2V5KSk7XG4gICAgICAgIGxlYXZlc0NvbC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSk7XG5cbiAgICAgIGdyb3VwLmFwcGVuZENoaWxkKHMxTm9kZSk7XG4gICAgICBncm91cC5hcHBlbmRDaGlsZChsZWF2ZXNDb2wpO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChncm91cCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsLmRpYWdyYW1WaWV3cG9ydC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmVsLmRpYWdyYW1WaWV3cG9ydC5hcHBlbmRDaGlsZCh3cmFwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyT3V0Y29tZUdyaWQoYm9vdGg6IEJvb3RoQ29uZmlnLCBvdXRjb21lczogQ29tcG91bmRPdXRjb21lW10sIHByb2dyZXNzOiBCb290aFByb2dyZXNzKTogdm9pZCB7XG4gICAgY29uc3QgczFXZWlnaHRzID0gZ2V0U3RhZ2UxV2VpZ2h0cyhib290aCwgcHJvZ3Jlc3MuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3QgczFUb3RhbCA9IHMxV2VpZ2h0cy5yZWR1Y2UoKGEsIGIpID0+IGEgKyBiLCAwKTtcbiAgICBjb25zdCBzMlRvdGFsID0gYm9vdGguc3RhZ2UyLm91dGNvbWVzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIuYWR2ZXJ0aXNlZFdlaWdodCwgMCk7XG5cbiAgICBjb25zdCB0YWJsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RhYmxlJyk7XG4gICAgdGFibGUuY2xhc3NOYW1lID0gJ291dGNvbWUtZ3JpZC10YWJsZSc7XG5cbiAgICBjb25zdCB0aGVhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RoZWFkJyk7XG4gICAgY29uc3QgaGVhZFJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RyJyk7XG4gICAgY29uc3QgY29ybmVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndGgnKTtcbiAgICBjb3JuZXIuY2xhc3NOYW1lID0gJ2dyaWQtY29ybmVyJztcbiAgICBjb3JuZXIudGV4dENvbnRlbnQgPSAnUzEgXFxcXCBTMic7XG4gICAgaGVhZFJvdy5hcHBlbmRDaGlsZChjb3JuZXIpO1xuXG4gICAgYm9vdGguc3RhZ2UyLm91dGNvbWVzLmZvckVhY2goKHMyKSA9PiB7XG4gICAgICBjb25zdCB0aCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RoJyk7XG4gICAgICB0aC5pbm5lckhUTUwgPSBgPHNwYW4+JHtzMi5sYWJlbH08L3NwYW4+PHNtYWxsPiR7czIuYWR2ZXJ0aXNlZFdlaWdodH0vJHtzMlRvdGFsfTwvc21hbGw+YDtcbiAgICAgIGhlYWRSb3cuYXBwZW5kQ2hpbGQodGgpO1xuICAgIH0pO1xuICAgIHRoZWFkLmFwcGVuZENoaWxkKGhlYWRSb3cpO1xuICAgIHRhYmxlLmFwcGVuZENoaWxkKHRoZWFkKTtcblxuICAgIGNvbnN0IHRib2R5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndGJvZHknKTtcbiAgICBib290aC5zdGFnZTEub3V0Y29tZXMuZm9yRWFjaCgoczEsIGkxKSA9PiB7XG4gICAgICBjb25zdCB0ciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3RyJyk7XG4gICAgICBjb25zdCByb3dIZWFkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndGgnKTtcbiAgICAgIHJvd0hlYWQuY2xhc3NOYW1lID0gJ2dyaWQtcm93LWhlYWQnO1xuICAgICAgcm93SGVhZC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzd2F0Y2hcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtzMS5jb2xvcn1cIj48L3NwYW4+JHtzMS5sYWJlbH0gPHNtYWxsPiR7czFXZWlnaHRzW2kxXX0vJHtzMVRvdGFsfTwvc21hbGw+YDtcbiAgICAgIHRyLmFwcGVuZENoaWxkKHJvd0hlYWQpO1xuXG4gICAgICBib290aC5zdGFnZTIub3V0Y29tZXMuZm9yRWFjaCgoczIpID0+IHtcbiAgICAgICAgY29uc3Qga2V5ID0gYCR7czEuaWR9fCR7czIuaWR9YDtcbiAgICAgICAgY29uc3QgbyA9IG91dGNvbWVzLmZpbmQoKHgpID0+IHgua2V5ID09PSBrZXkpITtcbiAgICAgICAgY29uc3Qgc2VsZWN0ZWQgPSBwcm9ncmVzcy5zZWxlY3RlZEtleXMuaW5jbHVkZXMoa2V5KTtcbiAgICAgICAgY29uc3QgdGQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCd0ZCcpO1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdncmlkLWNlbGwtYnRuJyArIChzZWxlY3RlZCA/ICcgc2VsZWN0ZWQnIDogJycpICsgKG8uaXNGYXZvcmFibGUgJiYgcHJvZ3Jlc3MudGhlb0xvY2tlZCA/ICcgZmF2b3JhYmxlLWxvY2tlZCcgOiAnJyk7XG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke28uczFTaG9ydH0rJHtvLnMyU2hvcnR9PC9zdHJvbmc+PHNwYW4+JHtvLnRoZW9OdW19LyR7by50aGVvRGVufTwvc3Bhbj5gO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Ub2dnbGVPdXRjb21lU2VsZWN0KGtleSkpO1xuICAgICAgICB0ZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgICB0ci5hcHBlbmRDaGlsZCh0ZCk7XG4gICAgICB9KTtcbiAgICAgIHRib2R5LmFwcGVuZENoaWxkKHRyKTtcbiAgICB9KTtcbiAgICB0YWJsZS5hcHBlbmRDaGlsZCh0Ym9keSk7XG5cbiAgICB0aGlzLmVsLmRpYWdyYW1WaWV3cG9ydC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmVsLmRpYWdyYW1WaWV3cG9ydC5hcHBlbmRDaGlsZCh0YWJsZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRoZW9DaG9pY2VzKGJvb3RoOiBCb290aENvbmZpZywgcHJvZ3Jlc3M6IEJvb3RoUHJvZ3Jlc3MpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSBnZXRUYXJnZXRUaGVvcmV0aWNhbChib290aCwgcHJvZ3Jlc3MuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3QgY2hvaWNlcyA9IGdlbmVyYXRlVGhlb0Nob2ljZXMoYm9vdGgsIHByb2dyZXNzLmN1c3RvbVN0YWdlMVdlaWdodHMpO1xuXG4gICAgdGhpcy5lbC50aGVvQ2hvaWNlcy5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAocHJvZ3Jlc3MudGhlb0xvY2tlZCkge1xuICAgICAgdGhpcy5lbC50aGVvUHJvbXB0LnRleHRDb250ZW50ID0gJ1RoZW9yZXRpY2FsIExvY2tlZDonO1xuICAgICAgY29uc3QgbG9ja2VkUGlsbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbG9ja2VkUGlsbC5jbGFzc05hbWUgPSAndGhlby1sb2NrZWQtcGlsbCc7XG4gICAgICBsb2NrZWRQaWxsLnRleHRDb250ZW50ID0gYFx1MjYwNSBQKCR7Ym9vdGgudGFyZ2V0TGFiZWx9KSA9ICR7dGFyZ2V0Lm51bX0vJHt0YXJnZXQuZGVufSAoJHtmb3JtYXRQY3QodGFyZ2V0LnByb2IpfSlgO1xuICAgICAgdGhpcy5lbC50aGVvQ2hvaWNlcy5hcHBlbmRDaGlsZChsb2NrZWRQaWxsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmVsLnRoZW9Qcm9tcHQudGV4dENvbnRlbnQgPSBgRXhhY3QgUCgke2Jvb3RoLnRhcmdldExhYmVsfSk6YDtcbiAgICBjaG9pY2VzLmZvckVhY2goKGMpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYnRuLXRoZW8tY2hvaWNlJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGAke2MubGFiZWx9ICgke2MucGN0LnRvRml4ZWQoMSl9JSlgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUGlja1RoZW9DaG9pY2UoYy5pc0NvcnJlY3QsIGMubGFiZWwpKTtcbiAgICAgIHRoaXMuZWwudGhlb0Nob2ljZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJlcXVlbmN5QmFycyhcbiAgICBvdXRjb21lczogQ29tcG91bmRPdXRjb21lW10sXG4gICAgcHJvZ3Jlc3M6IEJvb3RoUHJvZ3Jlc3MsXG4gICAgY29udjogUmV0dXJuVHlwZTx0eXBlb2YgZXZhbHVhdGVDb252ZXJnZW5jZT5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5lbC50cmlhbENvdW50ZXIudGV4dENvbnRlbnQgPSBgJHtwcm9ncmVzcy50cmlhbHN9IFRSSUFMU2A7XG4gICAgdGhpcy5lbC5zdGF0RXhwUGN0LnRleHRDb250ZW50ID0gcHJvZ3Jlc3MudHJpYWxzID4gMCA/IGZvcm1hdFBjdChjb252LnRhcmdldEV4cFByb2IpIDogJzAuMCUnO1xuICAgIHRoaXMuZWwuc3RhdFRoZW9QY3QudGV4dENvbnRlbnQgPSBmb3JtYXRQY3QoY29udi50YXJnZXRUaGVvUHJvYik7XG4gICAgdGhpcy5lbC5zdGF0RHJpZnQudGV4dENvbnRlbnQgPVxuICAgICAgcHJvZ3Jlc3MudHJpYWxzID4gMCA/IGAkeyhjb252LnRhcmdldERyaWZ0ICogMTAwKS50b0ZpeGVkKDEpfSVgIDogJ1x1MjAxNCc7XG5cbiAgICB0aGlzLmVsLmNoYXJ0UGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnZ29sZC1jb252ZXJnZWQnLCBjb252LmNvbnZlcmdlZCk7XG4gICAgdGhpcy5lbC5jaGFydFBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ3JpZ2dlZC1hbGVydCcsICFjb252LmNvbnZlcmdlZCAmJiBjb252LmRpdmVyZ2VkKTtcblxuICAgIGlmIChjb252LmNvbnZlcmdlZCkge1xuICAgICAgdGhpcy5lbC5jb252ZXJnZW5jZUJhZGdlLmNsYXNzTmFtZSA9ICdjb252ZXJnZW5jZS1iYWRnZSBnb2xkJztcbiAgICAgIHRoaXMuZWwuY29udmVyZ2VuY2VCYWRnZS50ZXh0Q29udGVudCA9ICdcdTI2MDUgR09MRCBDT05WRVJHRU5DRSEnO1xuICAgIH0gZWxzZSBpZiAoY29udi5kaXZlcmdlZCkge1xuICAgICAgdGhpcy5lbC5jb252ZXJnZW5jZUJhZGdlLmNsYXNzTmFtZSA9ICdjb252ZXJnZW5jZS1iYWRnZSBhbGVydCc7XG4gICAgICB0aGlzLmVsLmNvbnZlcmdlbmNlQmFkZ2UudGV4dENvbnRlbnQgPSAnXHUyNkEwIE9ERFMgTUlTTUFUQ0ghJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbC5jb252ZXJnZW5jZUJhZGdlLmNsYXNzTmFtZSA9ICdjb252ZXJnZW5jZS1iYWRnZSBuZXV0cmFsJztcbiAgICAgIHRoaXMuZWwuY29udmVyZ2VuY2VCYWRnZS50ZXh0Q29udGVudCA9IHByb2dyZXNzLnRyaWFscyA8IDQwID8gJ1JVTiA0MCsgVFJJQUxTJyA6ICdUUkFDS0lORyBDVVJWRS4uLic7XG4gICAgfVxuXG4gICAgLy8gU2NhbGUgYmFyIHdpZHRocyBzbyB0aGUgaGlnaGVzdCBleHBlY3RlZC9leHBlcmltZW50YWwgdmFsdWUgZml0cyBjb21mb3J0YWJseSAobWF4IHNjYWxlID0gNDUlKVxuICAgIGNvbnN0IG1heFNjYWxlID0gTWF0aC5tYXgoMC4zMiwgLi4ub3V0Y29tZXMubWFwKChvKSA9PiBNYXRoLm1heChvLnRoZW9Qcm9iICogMS40NSwgcHJvZ3Jlc3MudHJpYWxzID4gMCA/IChwcm9ncmVzcy5jb3VudHNbby5rZXldIHx8IDApIC8gcHJvZ3Jlc3MudHJpYWxzIDogMCkpKTtcblxuICAgIC8vIFB1dCBmYXZvcmFibGUgdGFyZ2V0IG91dGNvbWVzIGZpcnN0IGZvciBpbnN0YW50IHJlYWRhYmlsaXR5XG4gICAgY29uc3Qgb3JkZXJlZCA9IFsuLi5vdXRjb21lc10uc29ydCgoYSwgYikgPT4gTnVtYmVyKGIuaXNGYXZvcmFibGUpIC0gTnVtYmVyKGEuaXNGYXZvcmFibGUpKTtcblxuICAgIHRoaXMuZWwuYmFyc0NvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcbiAgICBvcmRlcmVkLmZvckVhY2goKG8pID0+IHtcbiAgICAgIGNvbnN0IGNvdW50ID0gcHJvZ3Jlc3MuY291bnRzW28ua2V5XSB8fCAwO1xuICAgICAgY29uc3QgZXhwUHJvYiA9IHByb2dyZXNzLnRyaWFscyA+IDAgPyBjb3VudCAvIHByb2dyZXNzLnRyaWFscyA6IDA7XG4gICAgICBjb25zdCBleHBXaWR0aFBjdCA9IE1hdGgubWluKDEwMCwgKGV4cFByb2IgLyBtYXhTY2FsZSkgKiAxMDApO1xuICAgICAgY29uc3QgdGhlb01hcmtlclBjdCA9IE1hdGgubWluKDk4LCAoby50aGVvUHJvYiAvIG1heFNjYWxlKSAqIDEwMCk7XG4gICAgICBjb25zdCBjbG9zZSA9IHByb2dyZXNzLnRyaWFscyA+PSA0MCAmJiBNYXRoLmFicyhleHBQcm9iIC0gby50aGVvUHJvYikgPD0gMC4wNDU7XG5cbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9ICdiYXItcm93JyArIChvLmlzRmF2b3JhYmxlID8gJyBpcy10YXJnZXQnIDogJycpICsgKGNvbnYuY29udmVyZ2VkIHx8IGNsb3NlID8gJyBiYXItZ29sZCcgOiAnJyk7XG5cbiAgICAgIHJvdy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYXItbGFiZWxcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInN3YXRjaC1zbVwiIHN0eWxlPVwiYmFja2dyb3VuZDoke28uczFDb2xvcn1cIj48L3NwYW4+XG4gICAgICAgICAgPHNwYW4+JHtvLnMxU2hvcnR9KyR7by5zMlNob3J0fSR7by5pc0Zhdm9yYWJsZSA/ICcgXHUyNjA1JyA6ICcnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7ZXhwV2lkdGhQY3QudG9GaXhlZCgxKX0lXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhci10aGVvLWxpbmVcIiBzdHlsZT1cImxlZnQ6JHt0aGVvTWFya2VyUGN0LnRvRml4ZWQoMSl9JVwiIHRpdGxlPVwiVGhlb3JldGljYWwgJHtmb3JtYXRQY3Qoby50aGVvUHJvYil9XCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLW51bXNcIj4ke2Zvcm1hdFBjdChleHBQcm9iKX0gPHNtYWxsPi8gJHtmb3JtYXRQY3Qoby50aGVvUHJvYil9PC9zbWFsbD48L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmVsLmJhcnNDb250YWluZXIuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHVuZXJDb250ZW50KGJvb3RoOiBCb290aENvbmZpZywgcHJvZ3Jlc3M6IEJvb3RoUHJvZ3Jlc3MpOiB2b2lkIHtcbiAgICBjb25zdCB3ZWlnaHRzID0gZ2V0U3RhZ2UxV2VpZ2h0cyhib290aCwgcHJvZ3Jlc3MuY3VzdG9tU3RhZ2UxV2VpZ2h0cyk7XG4gICAgY29uc3QgdG90YWwgPSB3ZWlnaHRzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuXG4gICAgdGhpcy5lbC50dW5lckJvZHkuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aXRsZS5jbGFzc05hbWUgPSAndHVuZXItc2VjdGlvbi10aXRsZSc7XG4gICAgdGl0bGUudGV4dENvbnRlbnQgPSBgU3RhZ2UgMTogJHtib290aC5zdGFnZTEubmFtZX0gKCR7cHJvZ3Jlc3MuY3VzdG9tU3RhZ2UxV2VpZ2h0cyA/ICdDVVNUT00gU0FOREJPWCcgOiAnT0ZGSUNJQUwgQk9PVEgnfSlgO1xuICAgIHRoaXMuZWwudHVuZXJCb2R5LmFwcGVuZENoaWxkKHRpdGxlKTtcblxuICAgIGJvb3RoLnN0YWdlMS5vdXRjb21lcy5mb3JFYWNoKChvLCBpKSA9PiB7XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSAndHVuZXItcm93JztcbiAgICAgIHJvdy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwic3dhdGNoXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7by5jb2xvcn1cIj48L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwidHVuZXItbmFtZVwiPiR7by5sYWJlbH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwidHVuZXItZnJhY1wiPiR7d2VpZ2h0c1tpXX0vJHt0b3RhbH0gKCR7KCh3ZWlnaHRzW2ldIC8gdG90YWwpICogMTAwKS50b0ZpeGVkKDApfSUpPC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGNvbnN0IG1pbnVzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBtaW51cy50eXBlID0gJ2J1dHRvbic7XG4gICAgICBtaW51cy5jbGFzc05hbWUgPSAnYnRuLW1pbmkgYnRuLXdvb2QnO1xuICAgICAgbWludXMudGV4dENvbnRlbnQgPSAnXHUyMjEyJztcbiAgICAgIG1pbnVzLmRpc2FibGVkID0gd2VpZ2h0c1tpXSA8PSAxO1xuICAgICAgbWludXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG5leHQgPSBbLi4ud2VpZ2h0c107XG4gICAgICAgIG5leHRbaV0gPSBNYXRoLm1heCgxLCBuZXh0W2ldIC0gMSk7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblNldEN1c3RvbVdlaWdodHMobmV4dCk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgcGx1cyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgcGx1cy50eXBlID0gJ2J1dHRvbic7XG4gICAgICBwbHVzLmNsYXNzTmFtZSA9ICdidG4tbWluaSBidG4tYnJhc3MnO1xuICAgICAgcGx1cy50ZXh0Q29udGVudCA9ICcrJztcbiAgICAgIHBsdXMuZGlzYWJsZWQgPSB3ZWlnaHRzW2ldID49IDY7XG4gICAgICBwbHVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBuZXh0ID0gWy4uLndlaWdodHNdO1xuICAgICAgICBuZXh0W2ldID0gTWF0aC5taW4oNiwgbmV4dFtpXSArIDEpO1xuICAgICAgICB0aGlzLmFjdGlvbnMub25TZXRDdXN0b21XZWlnaHRzKG5leHQpO1xuICAgICAgfSk7XG5cbiAgICAgIHJvdy5hcHBlbmRDaGlsZChtaW51cyk7XG4gICAgICByb3cuYXBwZW5kQ2hpbGQocGx1cyk7XG4gICAgICB0aGlzLmVsLnR1bmVyQm9keS5hcHBlbmRDaGlsZChyb3cpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dWZXJkaWN0TW9kYWwoXG4gICAgYm9vdGg6IEJvb3RoQ29uZmlnLFxuICAgIHBsYXllclZlcmRpY3Q6ICdmYWlyJyB8ICdyaWdnZWQnLFxuICAgIGNvcnJlY3Q6IGJvb2xlYW4sXG4gICAgZXhwUHJvYjogbnVtYmVyLFxuICAgIHRoZW9Qcm9iOiBudW1iZXIsXG4gICAgdHJpYWxzOiBudW1iZXIsXG4gICAgcG9pbnRzRWFybmVkOiBudW1iZXIsXG4gICAgaGFzTmV4dEJvb3RoOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHRydWVMYWJlbCA9IGJvb3RoLmlzUmlnZ2VkID8gJ1JJR0dFRCcgOiAnRkFJUic7XG4gICAgdGhpcy5lbC52ZXJkaWN0U2VhbC50ZXh0Q29udGVudCA9IHRydWVMYWJlbDtcbiAgICB0aGlzLmVsLnZlcmRpY3RTZWFsLmNsYXNzTmFtZSA9IGB2ZXJkaWN0LXN0YW1wLXNlYWwgJHtib290aC5pc1JpZ2dlZCA/ICdyaWdnZWQnIDogJ2ZhaXInfWA7XG4gICAgdGhpcy5lbC52ZXJkaWN0SGVhZGluZy50ZXh0Q29udGVudCA9IGNvcnJlY3RcbiAgICAgID8gYFNQT1QtT04gQVVESVQhICske3BvaW50c0Vhcm5lZH0gUFRTYFxuICAgICAgOiBgTUlTU0VEIEFVRElUISBCT09USCBXQVMgJHt0cnVlTGFiZWx9YDtcbiAgICB0aGlzLmVsLnZlcmRpY3RFeHBsYW5hdGlvbi50ZXh0Q29udGVudCA9IGJvb3RoLmF1ZGl0RXhwbGFuYXRpb247XG4gICAgdGhpcy5lbC52ZXJkaWN0TWV0cmljcy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidm0tYm94XCI+PHNwYW4+WW91ciBTdGFtcDwvc3Bhbj48c3Ryb25nPiR7cGxheWVyVmVyZGljdC50b1VwcGVyQ2FzZSgpfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInZtLWJveFwiPjxzcGFuPlRoZW9yZXRpY2FsPC9zcGFuPjxzdHJvbmc+JHtmb3JtYXRQY3QodGhlb1Byb2IpfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInZtLWJveFwiPjxzcGFuPkV4cGVyaW1lbnRhbCAoJHt0cmlhbHN9KTwvc3Bhbj48c3Ryb25nPiR7Zm9ybWF0UGN0KGV4cFByb2IpfTwvc3Ryb25nPjwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5lbC5idG5OZXh0Qm9vdGgudGV4dENvbnRlbnQgPSBoYXNOZXh0Qm9vdGggPyAnTkVYVCBCT09USCBcdTIxOTInIDogJ1ZJRVcgRklOQUwgUkVQT1JUIFx1MjE5Mic7XG4gICAgdGhpcy5lbC52ZXJkaWN0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZpbmFsZU1vZGFsKHNjb3JlOiBudW1iZXIsIGJhZGdlczogbnVtYmVyLCB0b3RhbEJvb3RoczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbC5maW5hbGVIZWFkaW5nLnRleHRDb250ZW50ID1cbiAgICAgIGJhZGdlcyA9PT0gdG90YWxCb290aHMgPyAnTUFTVEVSIEZBSVItUExBWSBBVURJVE9SIScgOiAnQ0FSTklWQUwgQVVESVQgQ09NUExFVEUhJztcbiAgICB0aGlzLmVsLmZpbmFsZVNjb3JlLnRleHRDb250ZW50ID0gYCR7c2NvcmV9IFBUU2A7XG4gICAgdGhpcy5lbC5maW5hbGVTdW1tYXJ5LnRleHRDb250ZW50ID0gYFlvdSBlYXJuZWQgJHtiYWRnZXN9IG91dCBvZiAke3RvdGFsQm9vdGhzfSBDYXJuaXZhbCBBdWRpdG9yIEJhZGdlcyBieSBtYXBwaW5nIGNvbXBvdW5kIHNhbXBsZSBzcGFjZXMgYW5kIHRlc3RpbmcgdGhlIExhdyBvZiBMYXJnZSBOdW1iZXJzIGFjcm9zcyBldmVyeSBib290aCFgO1xuICAgIHRoaXMuZWwuZ2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FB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LFVBQVU7QUFDckIsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFJLE1BQU0sZUFBZSxFQUFFO0FBQUEsVUFDN0I7QUFBQSxRQUNGO0FBQUEsUUFDQSxRQUFRO0FBQ04sY0FBSSxLQUFLLEtBQUssTUFBTTtBQUFBLFFBQ3RCO0FBQUEsUUFDQSxTQUFTO0FBQ1AsY0FBSSxLQUFLLEtBQUssS0FBSztBQUFBLFFBQ3JCO0FBQUEsUUFDQSxXQUFXLE1BQU0sSUFBSSxVQUFVO0FBQUEsUUFDL0IsYUFBYSxDQUFDLE1BQWMsSUFBSSxZQUFZLENBQUM7QUFBQSxRQUM3QyxnQkFBZ0IsQ0FBQyxNQUFtQixJQUFJLGVBQWUsQ0FBQztBQUFBLFFBQ3hELFdBQVcsQ0FBQyxNQUFjLElBQUksVUFBVSxDQUFDO0FBQUEsUUFDekMsdUJBQXVCLENBQUMsTUFBZSxJQUFJLHNCQUFzQixDQUFDO0FBQUEsUUFDbEUsY0FBYyxDQUFDLE1BQXlCLElBQUksYUFBYSxDQUFDO0FBQUEsTUFDNUQ7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLFdBQVMsTUFBTSxNQUFNLEtBQUssTUFBTTtBQUM5QixRQUFJLGVBQWU7QUFBQSxFQUNyQixDQUFDOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgImxvYWRlZCIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
