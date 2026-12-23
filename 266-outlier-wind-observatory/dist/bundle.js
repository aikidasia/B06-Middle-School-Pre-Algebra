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

  // src/stats.ts
  function medianOfSorted(arr) {
    const n = arr.length;
    if (n === 0) return 0;
    const mid = Math.floor(n / 2);
    if (n % 2 === 1) {
      return arr[mid];
    }
    return (arr[mid - 1] + arr[mid]) / 2;
  }
  function computeStats(values) {
    if (values.length === 0) {
      return {
        count: 0,
        sorted: [],
        min: 0,
        q1: 0,
        median: 0,
        q3: 0,
        max: 0,
        iqr: 0,
        range: 0,
        mean: 0,
        mad: 0,
        lowerFence: 0,
        upperFence: 0,
        meanPull: 0
      };
    }
    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    const min = sorted[0];
    const max = sorted[n - 1];
    const median = medianOfSorted(sorted);
    let lowerHalf;
    let upperHalf;
    if (n === 1) {
      lowerHalf = [sorted[0]];
      upperHalf = [sorted[0]];
    } else if (n % 2 === 1) {
      const mid = Math.floor(n / 2);
      lowerHalf = sorted.slice(0, mid);
      upperHalf = sorted.slice(mid + 1);
    } else {
      const mid = n / 2;
      lowerHalf = sorted.slice(0, mid);
      upperHalf = sorted.slice(mid);
    }
    const q1 = medianOfSorted(lowerHalf);
    const q3 = medianOfSorted(upperHalf);
    const iqr = q3 - q1;
    const range = max - min;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += sorted[i];
    const mean = sum / n;
    let absDevSum = 0;
    for (let i = 0; i < n; i++) absDevSum += Math.abs(sorted[i] - mean);
    const mad = absDevSum / n;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    const meanPull = mean - median;
    return {
      count: n,
      sorted,
      min,
      q1,
      median,
      q3,
      max,
      iqr,
      range,
      mean,
      mad,
      lowerFence,
      upperFence,
      meanPull
    };
  }
  function isOutlierValue(value, stats) {
    if (stats.count < 4) return false;
    return value < stats.lowerFence - 1e-6 || value > stats.upperFence + 1e-6;
  }
  function roundHalf(val) {
    return Math.round(val * 2) / 2;
  }
  function formatStat(val, decimals = 1) {
    if (!Number.isFinite(val)) return "--";
    const rounded = Math.round(val * 10) / 10;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-6) {
      return decimals === 0 ? String(Math.round(rounded)) : rounded.toFixed(1);
    }
    return rounded.toFixed(decimals);
  }
  function formatHalf(val) {
    const r = roundHalf(val);
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  }
  var HANDLE_ORDER = ["min", "q1", "med", "q3", "max"];
  function compareHandles(handles, stats) {
    const target = {
      min: stats.min,
      q1: stats.q1,
      med: stats.median,
      q3: stats.q3,
      max: stats.max
    };
    const errors = {};
    let errorCount = 0;
    for (const key of HANDLE_ORDER) {
      const diff = handles[key] - target[key];
      if (Math.abs(diff) > 0.05) {
        errors[key] = diff > 0 ? "high" : "low";
        errorCount++;
      }
    }
    return {
      valid: errorCount === 0,
      errors,
      errorCount
    };
  }

  // src/renderer.ts
  var HANDLE_LABELS = {
    min: "MIN",
    q1: "Q1",
    med: "MED",
    q3: "Q3",
    max: "MAX"
  };
  var ObservatoryRenderer = class {
    canvas;
    ctx;
    dpr = 1;
    layout;
    windStreaks = [];
    particles = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      this.layout = this.computeLayout(960, 480);
      this.initWindStreaks(960, 480);
    }
    initWindStreaks(w, h) {
      this.windStreaks = [];
      for (let i = 0; i < 24; i++) {
        this.windStreaks.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 40 + Math.random() * 90,
          speed: 35 + Math.random() * 75,
          alpha: 0.03 + Math.random() * 0.06
        });
      }
    }
    resize(cssWidth, cssHeight) {
      const w = Math.max(320, Math.floor(cssWidth));
      const h = Math.max(200, Math.floor(cssHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.layout = this.computeLayout(w, h);
      if (this.windStreaks.length === 0) {
        this.initWindStreaks(w, h);
      }
      return this.layout;
    }
    getLayout() {
      return this.layout;
    }
    computeLayout(w, h) {
      const compact = h < 340 || w < 700;
      const padX = Math.max(34, Math.min(68, Math.round(w * 0.065)));
      const plotLeft = padX;
      const plotRight = w - padX;
      const plotWidth = Math.max(120, plotRight - plotLeft);
      const dotTopY = compact ? 22 : 34;
      const dotAxisY = Math.round(h * (compact ? 0.44 : 0.45));
      const fulcrumY = dotAxisY + (compact ? 22 : 28);
      const boxPanelTop = Math.round(h * (compact ? 0.59 : 0.6));
      const boxPanelBottom = Math.round(h - (compact ? 10 : 18));
      const boxCenterY = Math.round((boxPanelTop + boxPanelBottom) * 0.52);
      const boxHeight = Math.max(26, Math.min(46, Math.round((boxPanelBottom - boxPanelTop) * 0.36)));
      const dotRadius = compact ? 7.5 : 9.5;
      const handleRadius = compact ? 9.5 : 11;
      return {
        w,
        h,
        padX,
        plotLeft,
        plotRight,
        plotWidth,
        dotTopY,
        dotAxisY,
        fulcrumY,
        boxPanelTop,
        boxPanelBottom,
        boxCenterY,
        boxHeight,
        dotRadius,
        handleRadius,
        compact
      };
    }
    valueToX(value, axisMin, axisMax) {
      const { plotLeft, plotWidth } = this.layout;
      const t = (value - axisMin) / Math.max(1, axisMax - axisMin);
      return plotLeft + t * plotWidth;
    }
    xToValue(x, axisMin, axisMax) {
      const { plotLeft, plotWidth } = this.layout;
      const t = (x - plotLeft) / Math.max(1, plotWidth);
      return axisMin + t * (axisMax - axisMin);
    }
    getDotScreenPositions(dots, stats, axisMin, axisMax) {
      const { dotAxisY, dotTopY, dotRadius } = this.layout;
      const bins = /* @__PURE__ */ new Map();
      for (const d of dots) {
        const binKey = Math.round(d.value);
        const list = bins.get(binKey);
        if (list) list.push(d);
        else bins.set(binKey, [d]);
      }
      const maxAvailH = Math.max(40, dotAxisY - dotTopY - 22);
      const result = [];
      for (const [, group] of bins) {
        group.sort((a, b) => a.id - b.id);
        const step = Math.min(dotRadius * 2.28, maxAvailH / Math.max(1, group.length));
        group.forEach((d, idx) => {
          const x = this.valueToX(d.displayValue, axisMin, axisMax);
          const y = dotAxisY - dotRadius - 8 - idx * step;
          result.push({
            id: d.id,
            x,
            y,
            value: d.value,
            outlier: isOutlierValue(d.value, stats),
            shifting: Boolean(d.shifting)
          });
        });
      }
      return result;
    }
    getHandleScreenPositions(handles, axisMin, axisMax) {
      const y = this.layout.boxCenterY;
      const keys = ["min", "q1", "med", "q3", "max"];
      return keys.map((key) => ({
        key,
        x: this.valueToX(handles[key], axisMin, axisMax),
        y,
        value: handles[key],
        label: HANDLE_LABELS[key]
      }));
    }
    spawnLockParticles(axisMin, axisMax, handles) {
      const keys = ["min", "q1", "med", "q3", "max"];
      const colors = ["#34d399", "#38bdf8", "#fbbf24", "#f8fafc"];
      for (const key of keys) {
        const cx = this.valueToX(handles[key], axisMin, axisMax);
        const cy = this.layout.boxCenterY;
        for (let i = 0; i < 10; i++) {
          const angle = Math.PI * 2 * i / 10 + Math.random() * 0.4;
          const speed = 55 + Math.random() * 115;
          this.particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 20,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.35,
            color: colors[i % colors.length],
            size: 2.2 + Math.random() * 2.5
          });
        }
      }
    }
    updateEffects(dt, windFactor) {
      const { w, h } = this.layout;
      for (const s of this.windStreaks) {
        s.x += s.speed * windFactor * dt;
        if (s.x - s.len > w) {
          s.x = -s.len - Math.random() * 60;
          s.y = Math.random() * h;
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
      }
    }
    render(state) {
      const ctx = this.ctx;
      const L = this.layout;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const bgGrad = ctx.createLinearGradient(0, 0, 0, L.h);
      bgGrad.addColorStop(0, "#0f172a");
      bgGrad.addColorStop(1, "#111c33");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, L.w, L.h);
      this.drawWindBackground(ctx, L, state);
      this.drawGridAndIqrBand(ctx, L, state);
      this.drawMedianDivider(ctx, L, state);
      this.drawDotAxis(ctx, L, state);
      this.drawMeanFulcrum(ctx, L, state);
      this.drawDots(ctx, L, state);
      this.drawBoxPlotTrack(ctx, L, state);
      this.drawParticles(ctx);
      ctx.restore();
    }
    drawWindBackground(ctx, L, state) {
      ctx.save();
      const rx = L.w - 36;
      const ry = 28;
      ctx.strokeStyle = state.hurricaneActive ? "rgba(244, 63, 94, 0.08)" : "rgba(56, 189, 248, 0.06)";
      ctx.lineWidth = 1;
      for (let r = 60; r <= 240; r += 60) {
        ctx.beginPath();
        ctx.arc(rx, ry, r, Math.PI * 0.5, Math.PI);
        ctx.stroke();
      }
      ctx.lineCap = "round";
      for (const s of this.windStreaks) {
        const grad = ctx.createLinearGradient(s.x - s.len, s.y, s.x, s.y);
        const tint = state.hurricaneActive ? "251, 113, 133" : "56, 189, 248";
        grad.addColorStop(0, `rgba(${tint}, 0)`);
        grad.addColorStop(0.6, `rgba(${tint}, ${s.alpha})`);
        grad.addColorStop(1, `rgba(${tint}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = state.hurricaneActive ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(s.x - s.len, s.y);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawGridAndIqrBand(ctx, L, state) {
      const { axisMin, axisMax, tickStep, stats } = state;
      ctx.save();
      for (let v = axisMin; v <= axisMax; v += tickStep) {
        const x = this.valueToX(v, axisMin, axisMax);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.10)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, L.dotTopY);
        ctx.lineTo(x, L.boxPanelBottom - 6);
        ctx.stroke();
      }
      if (stats.count >= 4) {
        const xQ1 = this.valueToX(stats.q1, axisMin, axisMax);
        const xQ3 = this.valueToX(stats.q3, axisMin, axisMax);
        ctx.fillStyle = "rgba(52, 211, 153, 0.05)";
        ctx.fillRect(xQ1, L.dotTopY + 12, Math.max(1, xQ3 - xQ1), L.dotAxisY - L.dotTopY - 12);
        if (stats.upperFence < axisMax && stats.upperFence > stats.q3) {
          const fx = this.valueToX(stats.upperFence, axisMin, axisMax);
          ctx.strokeStyle = "rgba(251, 113, 133, 0.28)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(fx, L.dotTopY + 14);
          ctx.lineTo(fx, L.dotAxisY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(251, 113, 133, 0.65)";
          ctx.font = `600 ${L.compact ? 9 : 10}px "SpaceMono", monospace`;
          ctx.textAlign = "center";
          ctx.fillText("OUTLIER FENCE", fx, L.dotTopY + 10);
        }
      }
      ctx.restore();
    }
    drawMedianDivider(ctx, L, state) {
      const { axisMin, axisMax, displayMedian } = state;
      const mx = this.valueToX(displayMedian, axisMin, axisMax);
      ctx.save();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mx, L.dotTopY + 14);
      ctx.lineTo(mx, L.dotAxisY);
      ctx.stroke();
      ctx.setLineDash([]);
      const label = `MED ${formatStat(state.stats.median, 1)}`;
      ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
      const tw = ctx.measureText(label).width;
      const pw = tw + 14;
      const ph = L.compact ? 17 : 19;
      const px = Math.max(L.plotLeft, Math.min(L.plotRight - pw, mx - pw / 2));
      const py = L.dotTopY - 6;
      this.roundRect(ctx, px, py, pw, ph, 5);
      ctx.fillStyle = "#064e3b";
      ctx.fill();
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = "#ecfdf5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, px + pw / 2, py + ph / 2 + 0.5);
      ctx.restore();
    }
    drawDotAxis(ctx, L, state) {
      const { axisMin, axisMax, tickStep } = state;
      ctx.save();
      ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
      ctx.font = `700 ${L.compact ? 10 : 11}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("DAILY WIND SPEED DOT PLOT (MPH) \xB7 DRAG ANY DOT", L.plotLeft, L.dotTopY - 8);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L.plotLeft, L.dotAxisY);
      ctx.lineTo(L.plotRight, L.dotAxisY);
      ctx.stroke();
      const span = axisMax - axisMin;
      const minorStep = span <= 50 ? 1 : 2;
      for (let v = axisMin; v <= axisMax; v += minorStep) {
        const x = this.valueToX(v, axisMin, axisMax);
        const isMajor = (v - axisMin) % tickStep === 0;
        ctx.strokeStyle = isMajor ? "#94a3b8" : "rgba(148, 163, 184, 0.32)";
        ctx.lineWidth = isMajor ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(x, L.dotAxisY - (isMajor ? 5 : 3));
        ctx.lineTo(x, L.dotAxisY + (isMajor ? 6 : 3));
        ctx.stroke();
        if (isMajor) {
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(String(v), x, L.dotAxisY + 8);
        }
      }
      ctx.restore();
    }
    drawMeanFulcrum(ctx, L, state) {
      const { axisMin, axisMax, displayMean, displayMedian, overloadActive, stats, time } = state;
      const meanX = this.valueToX(displayMean, axisMin, axisMax);
      const medX = this.valueToX(displayMedian, axisMin, axisMax);
      ctx.save();
      if (overloadActive) {
        const flicker = 0.55 + 0.45 * Math.sin(time * 14);
        const fx = this.valueToX((axisMin + axisMax) * 0.5, axisMin, axisMax);
        ctx.globalAlpha = flicker;
        const text = "\u26A1 SENSOR OVERLOAD \xB7 MEAN FULCRUM OFFLINE";
        ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
        const tw2 = ctx.measureText(text).width;
        const pw2 = tw2 + 18;
        const ph2 = L.compact ? 19 : 21;
        this.roundRect(ctx, fx - pw2 / 2, L.fulcrumY - 2, pw2, ph2, 5);
        ctx.fillStyle = "rgba(120, 53, 15, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = "#fef3c7";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, fx, L.fulcrumY - 2 + ph2 / 2);
        ctx.restore();
        return;
      }
      const minX = this.valueToX(stats.min, axisMin, axisMax);
      const maxX = this.valueToX(stats.max, axisMin, axisMax);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(minX, L.dotAxisY);
      ctx.lineTo(maxX, L.dotAxisY);
      ctx.stroke();
      if (Math.abs(stats.meanPull) >= 0.4 && Math.abs(meanX - medX) > 12) {
        const barY = L.dotAxisY - 2;
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(medX, barY);
        ctx.lineTo(meanX, barY);
        ctx.stroke();
        const sign = stats.meanPull > 0 ? "+" : "";
        const pullText = `PULL ${sign}${stats.meanPull.toFixed(1)}`;
        ctx.font = `700 ${L.compact ? 9 : 10}px "SpaceMono", monospace`;
        ctx.fillStyle = "#fda4af";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(pullText, (medX + meanX) / 2, L.fulcrumY + (L.compact ? 12 : 16));
      }
      const triH = L.compact ? 11 : 14;
      const triW = L.compact ? 10 : 12;
      const tipY = L.dotAxisY + 2;
      ctx.shadowColor = "rgba(251, 191, 36, 0.45)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(meanX, tipY);
      ctx.lineTo(meanX - triW, tipY + triH);
      ctx.lineTo(meanX + triW, tipY + triH);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      const meanLabel = `MEAN ${stats.mean.toFixed(1)}`;
      ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
      const tw = ctx.measureText(meanLabel).width;
      const pw = tw + 14;
      const ph = L.compact ? 17 : 19;
      const px = Math.max(L.plotLeft, Math.min(L.plotRight - pw, meanX - pw / 2));
      const py = tipY + triH + 3;
      this.roundRect(ctx, px, py, pw, ph, 5);
      ctx.fillStyle = "#451a03";
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = "#fef3c7";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(meanLabel, px + pw / 2, py + ph / 2 + 0.5);
      ctx.restore();
    }
    drawDots(ctx, L, state) {
      const positions = this.getDotScreenPositions(
        state.dots,
        state.stats,
        state.axisMin,
        state.axisMax
      );
      ctx.save();
      let highestOutlier = null;
      for (const pos of positions) {
        const isDragged = state.draggedDotId === pos.id;
        const isHovered = state.hoveredDotId === pos.id;
        const r = L.dotRadius + (isDragged ? 2.5 : isHovered ? 1.5 : 0);
        if (pos.outlier && (!highestOutlier || pos.value > highestOutlier.value)) {
          highestOutlier = pos;
        }
        if (isDragged || isHovered) {
          ctx.strokeStyle = pos.outlier ? "rgba(251, 113, 133, 0.55)" : "rgba(56, 189, 248, 0.55)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y + r);
          ctx.lineTo(pos.x, L.dotAxisY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (pos.outlier) {
          const pulse = 0.5 + 0.5 * Math.sin(state.time * (pos.shifting ? 7 : 3.5) + pos.id);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r + 4 + pulse * 4.5, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.22 + pulse * 0.35})`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          if (pos.shifting && state.hurricaneActive) {
            ctx.beginPath();
            ctx.arc(
              pos.x,
              pos.y,
              r + 7.5,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * state.gustCountdown
            );
            ctx.strokeStyle = state.gustCountdown > 0.72 ? "#fbbf24" : "rgba(251, 113, 133, 0.75)";
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        if (pos.outlier) {
          ctx.fillStyle = isDragged ? "#fda4af" : "#f43f5e";
        } else {
          ctx.fillStyle = isDragged ? "#7dd3fc" : "#38bdf8";
        }
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pos.x - r * 0.28, pos.y - r * 0.28, r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = isDragged || isHovered ? "#f8fafc" : "#0f172a";
        ctx.lineWidth = isDragged || isHovered ? 2.2 : 1.5;
        ctx.stroke();
        if (isDragged || isHovered) {
          const badge = `${Math.round(pos.value)} mph`;
          ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
          const bw = ctx.measureText(badge).width + 12;
          const bh = 18;
          const bx = Math.max(L.plotLeft, Math.min(L.plotRight - bw, pos.x - bw / 2));
          const by = Math.max(4, pos.y - r - bh - 6);
          this.roundRect(ctx, bx, by, bw, bh, 4);
          ctx.fillStyle = "#0f172a";
          ctx.fill();
          ctx.strokeStyle = pos.outlier ? "#fb7185" : "#38bdf8";
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.fillStyle = "#f8fafc";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(badge, bx + bw / 2, by + bh / 2 + 0.5);
        }
      }
      if (highestOutlier && state.draggedDotId !== highestOutlier.id) {
        const tag = highestOutlier.shifting ? "HURRICANE OUTLIER" : "OUTLIER";
        ctx.font = `700 ${L.compact ? 9 : 10}px "SpaceMono", monospace`;
        const tw = ctx.measureText(tag).width + 12;
        const th = 16;
        const tx = Math.max(L.plotLeft, Math.min(L.plotRight - tw, highestOutlier.x - tw / 2));
        const ty = Math.max(L.dotTopY + 12, highestOutlier.y - L.dotRadius - 24);
        this.roundRect(ctx, tx, ty, tw, th, 4);
        ctx.fillStyle = "rgba(136, 19, 55, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#ffe4e6";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tag, tx + tw / 2, ty + th / 2 + 0.5);
      }
      ctx.restore();
    }
    drawBoxPlotTrack(ctx, L, state) {
      const { handles, axisMin, axisMax, handleErrors, lockSweep, mode, sandboxAutoSync } = state;
      ctx.save();
      const panelX = L.plotLeft - 14;
      const panelW = L.plotWidth + 28;
      const panelH = L.boxPanelBottom - L.boxPanelTop;
      this.roundRect(ctx, panelX, L.boxPanelTop, panelW, panelH, 10);
      ctx.fillStyle = "rgba(30, 41, 59, 0.88)";
      ctx.fill();
      ctx.strokeStyle = lockSweep > 0 ? `rgba(52, 211, 153, ${0.45 + 0.55 * (1 - lockSweep)})` : state.errorFlash > 0 ? `rgba(244, 63, 94, ${0.4 + 0.55 * state.errorFlash})` : "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = lockSweep > 0 || state.errorFlash > 0 ? 2 : 1.25;
      ctx.stroke();
      ctx.fillStyle = "rgba(148, 163, 184, 0.78)";
      ctx.font = `700 ${L.compact ? 10 : 11}px "ChakraPetch", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const trackTitle = mode === "sandbox" && sandboxAutoSync ? "FIVE-NUMBER SUMMARY BOX PLOT \xB7 AUTO-SYNCED TO DOTS" : "FIVE-NUMBER SUMMARY BOX PLOT \xB7 DRAG HANDLES TO MATCH";
      ctx.fillText(trackTitle, L.plotLeft, L.boxPanelTop + (L.compact ? 5 : 7));
      ctx.strokeStyle = "rgba(71, 85, 105, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L.plotLeft, L.boxCenterY);
      ctx.lineTo(L.plotRight, L.boxCenterY);
      ctx.stroke();
      for (let v = axisMin; v <= axisMax; v += state.tickStep) {
        const x = this.valueToX(v, axisMin, axisMax);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.26)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, L.boxCenterY - 8);
        ctx.lineTo(x, L.boxCenterY + 8);
        ctx.stroke();
      }
      const xMin = this.valueToX(handles.min, axisMin, axisMax);
      const xQ1 = this.valueToX(handles.q1, axisMin, axisMax);
      const xMed = this.valueToX(handles.med, axisMin, axisMax);
      const xQ3 = this.valueToX(handles.q3, axisMin, axisMax);
      const xMax = this.valueToX(handles.max, axisMin, axisMax);
      const halfH = L.boxHeight / 2;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(xMin, L.boxCenterY);
      ctx.lineTo(xQ1, L.boxCenterY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xQ3, L.boxCenterY);
      ctx.lineTo(xMax, L.boxCenterY);
      ctx.stroke();
      const capH = halfH * 0.65;
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(xMin, L.boxCenterY - capH);
      ctx.lineTo(xMin, L.boxCenterY + capH);
      ctx.moveTo(xMax, L.boxCenterY - capH);
      ctx.lineTo(xMax, L.boxCenterY + capH);
      ctx.stroke();
      const boxW = Math.max(2, xQ3 - xQ1);
      ctx.fillStyle = lockSweep > 0 ? "rgba(52, 211, 153, 0.36)" : "rgba(52, 211, 153, 0.20)";
      ctx.fillRect(xQ1, L.boxCenterY - halfH, boxW, L.boxHeight);
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(xQ1, L.boxCenterY - halfH, boxW, L.boxHeight);
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(xMed, L.boxCenterY - halfH);
      ctx.lineTo(xMed, L.boxCenterY + halfH);
      ctx.stroke();
      if (lockSweep > 0 && lockSweep < 1) {
        const sweepX = L.plotLeft + L.plotWidth * lockSweep;
        const grad = ctx.createLinearGradient(sweepX - 50, 0, sweepX + 10, 0);
        grad.addColorStop(0, "rgba(52, 211, 153, 0)");
        grad.addColorStop(0.8, "rgba(52, 211, 153, 0.45)");
        grad.addColorStop(1, "rgba(248, 250, 252, 0.7)");
        ctx.fillStyle = grad;
        ctx.fillRect(L.plotLeft, L.boxPanelTop + 2, L.plotWidth, panelH - 4);
      }
      const handlePositions = this.getHandleScreenPositions(handles, axisMin, axisMax);
      for (const hp of handlePositions) {
        const isDragged = state.draggedHandle === hp.key;
        const isHovered = state.hoveredHandle === hp.key;
        const isFocused = state.focusedHandle === hp.key;
        const errDir = handleErrors[hp.key];
        const hasErr = Boolean(errDir);
        if (isDragged) {
          ctx.strokeStyle = "rgba(52, 211, 153, 0.55)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(hp.x, L.dotAxisY);
          ctx.lineTo(hp.x, L.boxCenterY - halfH);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const r = L.handleRadius + (isDragged ? 2 : isHovered || isFocused ? 1 : 0);
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, r, 0, Math.PI * 2);
        if (hasErr) {
          ctx.fillStyle = "#f43f5e";
        } else if (hp.key === "med") {
          ctx.fillStyle = "#f8fafc";
        } else if (hp.key === "q1" || hp.key === "q3") {
          ctx.fillStyle = "#34d399";
        } else {
          ctx.fillStyle = "#38bdf8";
        }
        ctx.fill();
        ctx.strokeStyle = isDragged || isHovered || isFocused ? "#ffffff" : "#0f172a";
        ctx.lineWidth = isDragged || isFocused ? 2.5 : 1.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.fill();
        const isTop = hp.key === "min" || hp.key === "med" || hp.key === "max";
        const arrow = errDir === "high" ? " \u25C4" : errDir === "low" ? " \u25BA" : "";
        const text = `${hp.label} ${formatHalf(hp.value)}${arrow}`;
        ctx.font = `700 ${L.compact ? 9.5 : 10.5}px "SpaceMono", monospace`;
        const tw = ctx.measureText(text).width;
        const pw = tw + 10;
        const ph = L.compact ? 16 : 18;
        const px = Math.max(L.plotLeft - 6, Math.min(L.plotRight + 6 - pw, hp.x - pw / 2));
        const py = isTop ? L.boxCenterY - halfH - ph - (L.compact ? 4 : 6) : L.boxCenterY + halfH + (L.compact ? 4 : 6);
        this.roundRect(ctx, px, py, pw, ph, 4);
        ctx.fillStyle = hasErr ? "rgba(136, 19, 55, 0.94)" : isDragged || isFocused ? "#065f46" : "#0f172a";
        ctx.fill();
        ctx.strokeStyle = hasErr ? "#fb7185" : isDragged || isHovered || isFocused ? "#34d399" : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = hasErr || isDragged ? 1.5 : 1;
        ctx.stroke();
        ctx.fillStyle = hasErr ? "#ffe4e6" : "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, px + pw / 2, py + ph / 2 + 0.5);
      }
      ctx.restore();
    }
    drawParticles(ctx) {
      if (this.particles.length === 0) return;
      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  };

  // src/scenarios.ts
  var SCENARIOS = [
    {
      id: "coastal-breeze",
      index: 0,
      name: "Coastal Breeze",
      tag: "BASELINE \xB7 SYMMETRIC",
      brief: "Slide any dot to watch the amber Mean fulcrum & emerald Median line respond. Then drag the 5 box-plot handles (Min, Q1, Med, Q3, Max) to match the dots and Lock Report.",
      hint: "Count 9 dots: Median is the 5th dot (16). Q1 is midpoint of lower 4 dots (13), Q3 of upper 4 dots (19).",
      axisMin: 0,
      axisMax: 30,
      tickStep: 5,
      initialDots: [10, 12, 14, 14, 16, 18, 18, 20, 22],
      initialHandles: { min: 6, q1: 10, med: 15, q3: 21, max: 26 },
      windBaseSpeed: 0.45
    },
    {
      id: "valley-gust",
      index: 1,
      name: "Valley Gust",
      tag: "SINGLE OUTLIER",
      brief: "A sudden 42 mph gust spikes the station log! Notice how the coral outlier pulls the amber Mean fulcrum right while the Median holds steady. Lock the exact 5-number summary.",
      hint: "With 9 readings, Median stays at 14 even with the 42 mph outlier. Lower 4: [8,10,12,12] \u2192 Q1 = 11. Upper 4: [15,16,18,42] \u2192 Q3 = 17.",
      axisMin: 0,
      axisMax: 45,
      tickStep: 5,
      initialDots: [8, 10, 12, 12, 14, 15, 16, 18, 42],
      initialHandles: { min: 5, q1: 12, med: 20, q3: 28, max: 38 },
      windBaseSpeed: 0.72
    },
    {
      id: "mountain-squall",
      index: 2,
      name: "Mountain Squall",
      tag: "RIGHT-SKEWED \xB7 MULTI-OUTLIER",
      brief: "Two high-altitude squalls (39 & 45 mph) skew the ridge data. Compare the wide upper whisker against the tight IQR box, then align all 5 quartile handles.",
      hint: "11 dots: Median is the 6th dot (16). Lower 5: [10,12,12,14,15] \u2192 Q1 = 12. Upper 5: [18,20,22,39,45] \u2192 Q3 = 22.",
      axisMin: 0,
      axisMax: 50,
      tickStep: 5,
      initialDots: [10, 12, 12, 14, 15, 16, 18, 20, 22, 39, 45],
      initialHandles: { min: 5, q1: 15, med: 22, q3: 32, max: 40 },
      windBaseSpeed: 0.95
    },
    {
      id: "sensor-overload",
      index: 3,
      name: "Sensor Overload",
      tag: "MEAN FULCRUM OFFLINE",
      brief: "Storm static has knocked the Mean fulcrum sensor offline! Rely on the resistant Median and ordered dot counts to lock the meteorological box plot.",
      hint: "9 dots: Min = 14, Max = 46, Median (5th) = 22. Lower 4: [14,16,18,20] \u2192 Q1 = 17. Upper 4: [24,26,28,46] \u2192 Q3 = 27.",
      axisMin: 0,
      axisMax: 50,
      tickStep: 5,
      initialDots: [14, 16, 18, 20, 22, 24, 26, 28, 46],
      initialHandles: { min: 10, q1: 18, med: 25, q3: 33, max: 42 },
      overload: true,
      windBaseSpeed: 1.15
    },
    {
      id: "hurricane-gusts",
      index: 4,
      name: "Hurricane Gusts",
      tag: "SEVERE \xB7 SHIFTING OUTLIERS",
      brief: "Category-3 gusts surge every few seconds! Watch the coral outliers shift the Mean & Max whisker while Q1, Median, and Q3 stay rock-solid. Track the peak and lock the report!",
      hint: "11 readings: Q1 (18), Median (21), and Q3 (26) stay rock-solid while the coral hurricane gusts surge! Match Min (16) and track the live Max gust before clicking Lock.",
      axisMin: 0,
      axisMax: 60,
      tickStep: 10,
      initialDots: [16, 17, 18, 19, 20, 21, 22, 24, 26, 48, 55],
      initialHandles: { min: 10, q1: 18, med: 26, q3: 36, max: 46 },
      hurricane: true,
      shiftingIndices: [9, 10],
      windBaseSpeed: 1.65
    }
  ];
  var LAB_PRESETS = [
    {
      id: "symmetric",
      label: "Symmetric",
      dots: [15, 20, 20, 25, 25, 25, 30, 30, 35]
    },
    {
      id: "outlier",
      label: "Extreme Outlier",
      dots: [12, 14, 15, 16, 16, 18, 19, 20, 54]
    },
    {
      id: "bimodal",
      label: "Two Clusters",
      dots: [10, 12, 12, 14, 24, 38, 40, 40, 42]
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

  // src/sound.ts
  var ObservatorySound = class {
    audio;
    bgmStarted = false;
    bgmLoaded = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.75,
        muteStorageKey: "outlier_wind_obs_muted",
        defaultSfxMinGapMs: 28
      });
    }
    async initAndUnlock() {
      this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        try {
          await this.audio.load({ bgm: "assets/audio/observatory_bgm.mp3" });
        } catch {
        }
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    getCtxAndGain() {
      if (this.audio.isMuted()) return null;
      const ctx = this.audio.context;
      const gain = this.audio.sfxGain;
      if (!ctx || !gain || ctx.state !== "running") return null;
      return { ctx, gain };
    }
    /** Crisp mechanical detent snap click when a dot or handle snaps to a tick */
    playSnap(normalizedPos = 0.5) {
      const nodes = this.getCtxAndGain();
      if (!nodes) return;
      const { ctx, gain } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const baseFreq = 640 + Math.max(0, Math.min(1, normalizedPos)) * 420;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.028);
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(0.24, now + 3e-3);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.036);
      osc.connect(env);
      env.connect(gain);
      osc.start(now);
      osc.stop(now + 0.04);
      const clickOsc = ctx.createOscillator();
      const clickEnv = ctx.createGain();
      clickOsc.type = "sine";
      clickOsc.frequency.setValueAtTime(2200, now);
      clickOsc.frequency.exponentialRampToValueAtTime(900, now + 0.012);
      clickEnv.gain.setValueAtTime(0.14, now);
      clickEnv.gain.exponentialRampToValueAtTime(1e-3, now + 0.015);
      clickOsc.connect(clickEnv);
      clickEnv.connect(gain);
      clickOsc.start(now);
      clickOsc.stop(now + 0.018);
    }
    /** Soft switch engage when picking up a dot or handle */
    playGrab() {
      const nodes = this.getCtxAndGain();
      if (!nodes) return;
      const { ctx, gain } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.035);
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(0.14, now + 6e-3);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.045);
      osc.connect(env);
      env.connect(gain);
      osc.start(now);
      osc.stop(now + 0.05);
    }
    /** UI button tap */
    playUiClick() {
      const nodes = this.getCtxAndGain();
      if (!nodes) return;
      const { ctx, gain } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
      env.gain.setValueAtTime(0.12, now);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
      osc.connect(env);
      env.connect(gain);
      osc.start(now);
      osc.stop(now + 0.04);
    }
    /** Warm ascending data-lock chime when box plot matches 100% */
    playLockSuccess() {
      const nodes = this.getCtxAndGain();
      if (!nodes) return;
      const { ctx, gain } = nodes;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const start = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, start);
        env.gain.setValueAtTime(1e-3, start);
        env.gain.linearRampToValueAtTime(0.22, start + 0.015);
        env.gain.exponentialRampToValueAtTime(1e-3, start + 0.42);
        osc.connect(env);
        env.connect(gain);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    }
    /** Subtle double-pulse telemetry alert buzz on misplaced quartile */
    playErrorBuzz() {
      const nodes = this.getCtxAndGain();
      if (!nodes) return;
      const { ctx, gain } = nodes;
      const now = ctx.currentTime;
      [0, 0.12].forEach((offset) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(165, t);
        osc.frequency.linearRampToValueAtTime(135, t + 0.09);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(520, t);
        env.gain.setValueAtTime(1e-3, t);
        env.gain.linearRampToValueAtTime(0.2, t + 0.01);
        env.gain.exponentialRampToValueAtTime(1e-3, t + 0.1);
        osc.connect(filter);
        filter.connect(env);
        env.connect(gain);
        osc.start(t);
        osc.stop(t + 0.11);
      });
    }
    /** Brief telemetry static chirp when hurricane outlier shifts or sensor overloads */
    playGustShift() {
      const nodes = this.getCtxAndGain();
      if (!nodes) return;
      const { ctx, gain } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.22);
      env.gain.setValueAtTime(1e-3, now);
      env.gain.linearRampToValueAtTime(0.11, now + 0.04);
      env.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      osc.connect(env);
      env.connect(gain);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedCount: 1,
    completedIds: [],
    highScore: 0,
    bestAccuracy: 0
  };
  var GUST_INTERVAL = 5.5;
  var OutlierWindObservatory = class {
    renderer;
    sound;
    canvas;
    stageEl;
    // Game State
    screen = "title";
    mode = "campaign";
    scenarioIndex = 0;
    score = 0;
    lives = 3;
    paused = false;
    saveData = { ...DEFAULT_SAVE };
    // Data & Box Plot
    dots = [];
    nextDotId = 1;
    stats = computeStats([]);
    handles = { min: 5, q1: 10, med: 15, q3: 20, max: 25 };
    handleErrors = {};
    sandboxAutoSync = true;
    // Smooth Animated Visual Values
    displayMean = 15;
    displayMedian = 15;
    time = 0;
    errorFlash = 0;
    lockSweep = 0;
    gustTimer = 0;
    gustPhase = 0;
    overloadActive = false;
    showingHint = false;
    // Interaction State
    hoveredDotId = null;
    draggedDotId = null;
    hoveredHandle = null;
    draggedHandle = null;
    focusedHandle = null;
    lastSnapVal = null;
    toastTimeout = null;
    rafId = null;
    lastFrameTs = 0;
    // DOM References
    elScenarioStrip = document.getElementById("scenario-strip");
    elValMean = document.getElementById("val-mean");
    elValMedian = document.getElementById("val-median");
    elValRange = document.getElementById("val-range");
    elValIqr = document.getElementById("val-iqr");
    elValMad = document.getElementById("val-mad");
    elScenarioTag = document.getElementById("scenario-tag");
    elScenarioMeta = document.getElementById("scenario-meta");
    elLabTools = document.getElementById("lab-tools");
    elIntegrityBox = document.getElementById("integrity-box");
    elScorePill = document.getElementById("score-pill");
    elBriefText = document.getElementById("brief-text");
    elToast = document.getElementById("toast");
    elBtnLab = document.getElementById("btn-lab");
    elBtnMute = document.getElementById("btn-mute");
    elBtnHint = document.getElementById("btn-hint");
    elBtnReset = document.getElementById("btn-reset");
    elBtnSubmit = document.getElementById("btn-submit");
    elBtnAutoSync = document.getElementById("btn-auto-sync");
    elOverlayTitle = document.getElementById("overlay-title");
    elOverlayResult = document.getElementById("overlay-result");
    elResultKicker = document.getElementById("result-kicker");
    elResultTitle = document.getElementById("result-title");
    elResultDesc = document.getElementById("result-desc");
    elResultInsight = document.getElementById("result-insight");
    elBtnResultPrimary = document.getElementById("btn-result-primary");
    elBtnResultSecondary = document.getElementById("btn-result-secondary");
    constructor() {
      this.canvas = document.getElementById("observatory-canvas");
      this.stageEl = document.getElementById("stage");
      this.renderer = new ObservatoryRenderer(this.canvas);
      this.sound = new ObservatorySound();
      this.loadScenario(0, false);
      this.bindUI();
      this.bindCanvasInput();
      this.bindKeyboard();
      this.registerWindowGame();
      this.handleResize();
      window.addEventListener("resize", this.handleResize);
      this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
      void this.hydrateSave();
      void document.fonts?.ready?.then(() => this.renderFrame());
      this.startLoop();
    }
    getCurrentScenario() {
      return SCENARIOS[Math.max(0, Math.min(SCENARIOS.length - 1, this.scenarioIndex))];
    }
    getAxisBounds() {
      if (this.mode === "sandbox") {
        return { axisMin: 0, axisMax: 60, tickStep: 10 };
      }
      const s = this.getCurrentScenario();
      return { axisMin: s.axisMin, axisMax: s.axisMax, tickStep: s.tickStep };
    }
    async hydrateSave() {
      try {
        const raw = await loadState("observatory_save_v1", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.saveData = {
            ...DEFAULT_SAVE,
            ...raw,
            unlockedCount: Number.isFinite(raw.unlockedCount) ? Math.max(1, Math.min(SCENARIOS.length, raw.unlockedCount)) : 1,
            completedIds: Array.isArray(raw.completedIds) ? raw.completedIds : [],
            highScore: Number.isFinite(raw.highScore) ? raw.highScore : 0,
            bestAccuracy: Number.isFinite(raw.bestAccuracy) ? raw.bestAccuracy : 0
          };
        }
        this.renderScenarioStrip();
        registerAutoSave(
          () => ({
            observatory_save_v1: {
              ...this.saveData,
              highScore: Math.max(this.saveData.highScore, this.score)
            }
          }),
          { intervalMs: 12e3 }
        );
      } catch {
      }
    }
    persistSave() {
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      void saveState("observatory_save_v1", this.saveData);
    }
    loadScenario(index, resetLives = true) {
      this.scenarioIndex = Math.max(0, Math.min(SCENARIOS.length - 1, index));
      const scen = this.getCurrentScenario();
      if (resetLives) {
        this.lives = 3;
      }
      this.showingHint = false;
      this.handleErrors = {};
      this.errorFlash = 0;
      this.lockSweep = 0;
      this.gustTimer = 0;
      this.gustPhase = 0;
      this.overloadActive = Boolean(scen.overload);
      this.dots = scen.initialDots.map((val, i) => ({
        id: this.nextDotId++,
        value: val,
        displayValue: val,
        shifting: Boolean(scen.shiftingIndices?.includes(i)),
        baseValue: val
      }));
      this.handles = { ...scen.initialHandles };
      this.recomputeStats(true);
      this.updateHUD();
    }
    loadSandboxPreset(values) {
      this.dots = values.map((v) => ({
        id: this.nextDotId++,
        value: v,
        displayValue: v
      }));
      this.handleErrors = {};
      this.recomputeStats(true);
      if (this.sandboxAutoSync) {
        this.syncHandlesToStats();
      }
      this.updateHUD();
    }
    recomputeStats(snapVisuals = false) {
      this.stats = computeStats(this.dots.map((d) => d.value));
      if (snapVisuals) {
        this.displayMean = this.stats.mean;
        this.displayMedian = this.stats.median;
      }
      if (this.mode === "sandbox" && this.sandboxAutoSync) {
        this.syncHandlesToStats();
      }
      this.updateStatBadges();
    }
    syncHandlesToStats() {
      this.handles = {
        min: this.stats.min,
        q1: this.stats.q1,
        med: this.stats.median,
        q3: this.stats.q3,
        max: this.stats.max
      };
    }
    bindUI() {
      const startWithMode = (mode) => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.mode = mode;
        this.screen = "playing";
        this.elOverlayTitle.classList.add("hidden");
        this.elOverlayResult.classList.add("hidden");
        if (mode === "sandbox") {
          this.overloadActive = false;
          this.loadSandboxPreset(LAB_PRESETS[1].dots);
        } else {
          this.loadScenario(this.scenarioIndex, true);
        }
        this.updateHUD();
      };
      document.getElementById("btn-start").addEventListener("click", () => startWithMode("campaign"));
      document.getElementById("btn-start-lab").addEventListener("click", () => startWithMode("sandbox"));
      this.elBtnLab.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.setMode(this.mode === "campaign" ? "sandbox" : "campaign");
      });
      this.elBtnMute.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        const muted = this.sound.toggleMute();
        this.elBtnMute.textContent = muted ? "MUTED" : "SFX ON";
      });
      this.elBtnHint.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.showingHint = !this.showingHint;
        this.updateBriefText();
      });
      this.elBtnReset.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        if (this.mode === "sandbox") {
          this.loadSandboxPreset(LAB_PRESETS[0].dots);
        } else {
          this.loadScenario(this.scenarioIndex, false);
        }
        this.showToast("Station readings reset", false);
      });
      this.elBtnSubmit.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.submitReport();
      });
      document.getElementById("btn-add-dot").addEventListener("click", () => {
        void this.sound.initAndUnlock();
        if (this.dots.length >= 17) {
          this.showToast("Max 17 station readings reached", true);
          return;
        }
        const val = Math.round(this.stats.median || 25);
        this.dots.push({ id: this.nextDotId++, value: val, displayValue: val });
        this.sound.playSnap(val / 60);
        this.recomputeStats(false);
      });
      document.getElementById("btn-rem-dot").addEventListener("click", () => {
        void this.sound.initAndUnlock();
        if (this.dots.length <= 5) {
          this.showToast("Keep at least 5 readings for a box plot", true);
          return;
        }
        this.dots.pop();
        this.sound.playSnap(0.3);
        this.recomputeStats(false);
      });
      document.getElementById("btn-add-outlier").addEventListener("click", () => {
        void this.sound.initAndUnlock();
        if (this.dots.length >= 17) {
          this.showToast("Max 17 station readings reached", true);
          return;
        }
        const val = 56;
        this.dots.push({ id: this.nextDotId++, value: val, displayValue: val });
        this.sound.playGustShift();
        this.recomputeStats(false);
        this.showToast("56 mph outlier injected \u2014 watch Mean pull!", false);
      });
      this.elBtnAutoSync.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.sandboxAutoSync = !this.sandboxAutoSync;
        this.elBtnAutoSync.textContent = `Auto Box: ${this.sandboxAutoSync ? "ON" : "OFF"}`;
        this.elBtnAutoSync.classList.toggle("active", this.sandboxAutoSync);
        if (this.sandboxAutoSync) {
          this.syncHandlesToStats();
          this.handleErrors = {};
        }
        this.updateHUD();
      });
      document.getElementById("btn-preset-sym").addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.loadSandboxPreset(LAB_PRESETS[0].dots);
      });
      document.getElementById("btn-preset-out").addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.loadSandboxPreset(LAB_PRESETS[1].dots);
      });
      this.elBtnResultPrimary.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.elOverlayResult.classList.add("hidden");
        if (this.screen === "gameover") {
          this.screen = "playing";
          this.loadScenario(this.scenarioIndex, true);
        } else if (this.scenarioIndex + 1 < SCENARIOS.length) {
          this.screen = "playing";
          this.loadScenario(this.scenarioIndex + 1, true);
        } else {
          this.screen = "playing";
          this.score = 0;
          this.loadScenario(0, true);
        }
      });
      this.elBtnResultSecondary.addEventListener("click", () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.elOverlayResult.classList.add("hidden");
        this.screen = "playing";
        this.setMode("sandbox");
      });
    }
    setMode(nextMode) {
      this.mode = nextMode;
      this.handleErrors = {};
      this.showingHint = false;
      if (this.mode === "sandbox") {
        this.overloadActive = false;
        this.loadSandboxPreset(LAB_PRESETS[1].dots);
      } else {
        this.loadScenario(this.scenarioIndex, true);
      }
      this.updateHUD();
    }
    bindCanvasInput() {
      const getCanvasPoint = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
      };
      const hitTestHandle = (x, y, isTouch) => {
        const { axisMin, axisMax } = this.getAxisBounds();
        const positions = this.renderer.getHandleScreenPositions(this.handles, axisMin, axisMax);
        const hitR = isTouch ? 26 : 19;
        let best = null;
        for (const hp of positions) {
          const dx = x - hp.x;
          const dy = y - hp.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= hitR && (!best || dist < best.dist)) {
            best = { key: hp.key, dist };
          }
        }
        return best ? best.key : null;
      };
      const hitTestDot = (x, y, isTouch) => {
        const { axisMin, axisMax } = this.getAxisBounds();
        const positions = this.renderer.getDotScreenPositions(
          this.dots,
          this.stats,
          axisMin,
          axisMax
        );
        const hitR = isTouch ? 24 : 16;
        let best = null;
        for (const dp of positions) {
          const dist = Math.hypot(x - dp.x, y - dp.y);
          if (dist <= hitR && (!best || dist < best.dist)) {
            best = { id: dp.id, dist };
          }
        }
        return best ? best.id : null;
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        void this.sound.initAndUnlock();
        const pt = getCanvasPoint(e);
        const isTouch = e.pointerType === "touch";
        const allowHandleDrag = !(this.mode === "sandbox" && this.sandboxAutoSync);
        if (allowHandleDrag) {
          const hKey = hitTestHandle(pt.x, pt.y, isTouch);
          if (hKey) {
            this.draggedHandle = hKey;
            this.focusedHandle = hKey;
            this.lastSnapVal = this.handles[hKey];
            this.canvas.setPointerCapture(e.pointerId);
            this.canvas.style.cursor = "grabbing";
            this.sound.playGrab();
            return;
          }
        }
        const dotId = hitTestDot(pt.x, pt.y, isTouch);
        if (dotId !== null) {
          this.draggedDotId = dotId;
          const dot = this.dots.find((d) => d.id === dotId);
          this.lastSnapVal = dot ? dot.value : null;
          this.canvas.setPointerCapture(e.pointerId);
          this.canvas.style.cursor = "grabbing";
          this.sound.playGrab();
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.screen !== "playing") return;
        const pt = getCanvasPoint(e);
        const { axisMin, axisMax } = this.getAxisBounds();
        if (this.draggedHandle) {
          const rawVal = this.renderer.xToValue(pt.x, axisMin, axisMax);
          const clamped = Math.max(axisMin, Math.min(axisMax, roundHalf(rawVal)));
          this.setHandleConstrained(this.draggedHandle, clamped);
          if (this.lastSnapVal !== this.handles[this.draggedHandle]) {
            this.lastSnapVal = this.handles[this.draggedHandle];
            const norm = (this.lastSnapVal - axisMin) / Math.max(1, axisMax - axisMin);
            this.sound.playSnap(norm);
            delete this.handleErrors[this.draggedHandle];
          }
          return;
        }
        if (this.draggedDotId !== null) {
          const rawVal = this.renderer.xToValue(pt.x, axisMin, axisMax);
          const snapped = Math.max(axisMin, Math.min(axisMax, Math.round(rawVal)));
          const dot = this.dots.find((d) => d.id === this.draggedDotId);
          if (dot && dot.value !== snapped) {
            dot.value = snapped;
            dot.displayValue = snapped;
            if (dot.shifting) {
              dot.baseValue = snapped;
            }
            const norm = (snapped - axisMin) / Math.max(1, axisMax - axisMin);
            this.sound.playSnap(norm);
            this.recomputeStats(false);
          }
          return;
        }
        const allowHandleDrag = !(this.mode === "sandbox" && this.sandboxAutoSync);
        const hKey = allowHandleDrag ? hitTestHandle(pt.x, pt.y, false) : null;
        this.hoveredHandle = hKey;
        this.hoveredDotId = hKey ? null : hitTestDot(pt.x, pt.y, false);
        this.canvas.style.cursor = this.hoveredHandle || this.hoveredDotId !== null ? "grab" : "default";
      });
      const endDrag = (e) => {
        if (this.draggedHandle || this.draggedDotId !== null) {
          try {
            this.canvas.releasePointerCapture(e.pointerId);
          } catch {
          }
        }
        this.draggedHandle = null;
        this.draggedDotId = null;
        this.lastSnapVal = null;
        this.canvas.style.cursor = this.hoveredHandle || this.hoveredDotId !== null ? "grab" : "default";
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        if (e.key === "Enter" && !e.repeat) {
          void this.sound.initAndUnlock();
          this.submitReport();
          return;
        }
        if (e.key === "Tab") {
          e.preventDefault();
          const curIdx = this.focusedHandle ? HANDLE_ORDER.indexOf(this.focusedHandle) : -1;
          const nextIdx = (curIdx + (e.shiftKey ? -1 : 1) + HANDLE_ORDER.length) % HANDLE_ORDER.length;
          this.focusedHandle = HANDLE_ORDER[nextIdx];
          this.sound.playUiClick();
          return;
        }
        if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !(this.mode === "sandbox" && this.sandboxAutoSync)) {
          e.preventDefault();
          if (!this.focusedHandle) this.focusedHandle = "med";
          const step = e.shiftKey ? 1 : 0.5;
          const delta = e.key === "ArrowRight" ? step : -step;
          const { axisMin, axisMax } = this.getAxisBounds();
          const nextVal = Math.max(
            axisMin,
            Math.min(axisMax, roundHalf(this.handles[this.focusedHandle] + delta))
          );
          this.setHandleConstrained(this.focusedHandle, nextVal);
          this.sound.playSnap((nextVal - axisMin) / Math.max(1, axisMax - axisMin));
          delete this.handleErrors[this.focusedHandle];
        }
      });
    }
    setHandleConstrained(key, value) {
      const idx = HANDLE_ORDER.indexOf(key);
      const { axisMin, axisMax } = this.getAxisBounds();
      const minBound = idx > 0 ? this.handles[HANDLE_ORDER[idx - 1]] : axisMin;
      const maxBound = idx < HANDLE_ORDER.length - 1 ? this.handles[HANDLE_ORDER[idx + 1]] : axisMax;
      this.handles[key] = Math.max(minBound, Math.min(maxBound, value));
    }
    submitReport() {
      if (this.screen !== "playing") return false;
      const check = compareHandles(this.handles, this.stats);
      if (check.valid) {
        this.handleErrors = {};
        this.lockSweep = 0.01;
        const { axisMin, axisMax } = this.getAxisBounds();
        this.renderer.spawnLockParticles(axisMin, axisMax, this.handles);
        this.sound.playLockSuccess();
        if (this.mode === "sandbox") {
          this.showToast("Exact 5-number summary matched!", false);
          return true;
        }
        const scen = this.getCurrentScenario();
        const earned = 100 + this.lives * 50 + scen.index * 25;
        this.score += earned;
        if (!this.saveData.completedIds.includes(scen.id)) {
          this.saveData.completedIds.push(scen.id);
        }
        if (this.scenarioIndex + 2 > this.saveData.unlockedCount) {
          this.saveData.unlockedCount = Math.min(SCENARIOS.length, this.scenarioIndex + 2);
        }
        this.persistSave();
        this.updateHUD();
        this.showToast(`Report Certified! +${earned} PTS`, false);
        window.setTimeout(() => {
          if (this.screen === "playing" && this.mode === "campaign") {
            this.openClearModal(scen, earned);
          }
        }, 650);
        return true;
      }
      this.handleErrors = check.errors;
      this.errorFlash = 1;
      this.sound.playErrorBuzz();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch {
        }
      }
      const badKeys = Object.keys(check.errors).map((k) => k.toUpperCase()).join(", ");
      if (this.mode === "sandbox") {
        this.showToast(`Adjust handles: ${badKeys}`, true);
        return false;
      }
      this.lives = Math.max(0, this.lives - 1);
      this.updateHUD();
      if (this.lives <= 0) {
        this.screen = "gameover";
        this.openGameOverModal(badKeys);
      } else {
        this.showToast(`Report rejected \u2014 check ${badKeys} (${this.lives} integrity left)`, true);
      }
      return false;
    }
    openClearModal(scen, earned) {
      const isFinal = this.scenarioIndex === SCENARIOS.length - 1;
      this.elResultKicker.textContent = isFinal ? "ALL STATIONS CERTIFIED" : "METEOROLOGICAL REPORT LOCKED";
      this.elResultTitle.textContent = isFinal ? "Observatory Mastery Complete!" : `${scen.name} Certified`;
      this.elResultDesc.textContent = isFinal ? `You calibrated all 5 weather stations with a total score of ${this.score} PTS. Open Sandbox Lab anytime to explore custom distributions.` : `Box plot locked with exact five-number summary (${this.stats.min}, ${this.stats.q1}, ${this.stats.median}, ${this.stats.q3}, ${this.stats.max}). Earned +${earned} PTS.`;
      const pull = this.stats.mean - this.stats.median;
      const pullSign = pull >= 0 ? "+" : "";
      this.elResultInsight.textContent = Math.abs(pull) >= 0.4 ? `Data Insight: Outliers pulled the Mean (${this.stats.mean.toFixed(1)} mph) ${pullSign}${pull.toFixed(1)} mph away from the resistant Median (${formatStat(this.stats.median, 1)} mph). IQR = ${formatStat(this.stats.iqr, 1)} mph.` : `Data Insight: In a symmetric distribution, Mean (${this.stats.mean.toFixed(1)} mph) and Median (${formatStat(this.stats.median, 1)} mph) align closely. IQR = ${formatStat(this.stats.iqr, 1)} mph.`;
      this.elBtnResultPrimary.textContent = isFinal ? "Play Campaign Again" : "Next Scenario";
      this.elBtnResultSecondary.textContent = "Open Sandbox Lab";
      this.elOverlayResult.classList.remove("hidden");
    }
    openGameOverModal(badKeys) {
      this.elResultKicker.textContent = "REPORT INTEGRITY DEPLETED";
      this.elResultTitle.textContent = "Meteorological Report Failed";
      this.elResultDesc.textContent = `Misplaced quartile locks (${badKeys}) compromised the station log. Recalibrate the five-number summary and try again.`;
      this.elResultInsight.textContent = `Tip: Sort the dots from left to right. Median splits the dataset in half; Q1 and Q3 are the medians of the lower and upper halves.`;
      this.elBtnResultPrimary.textContent = "Retry Station";
      this.elBtnResultSecondary.textContent = "Practice in Lab";
      this.elOverlayResult.classList.remove("hidden");
    }
    showToast(msg, isError) {
      this.elToast.textContent = msg;
      this.elToast.classList.toggle("error", isError);
      this.elToast.classList.add("show");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.elToast.classList.remove("show");
      }, 2600);
    }
    updateHUD() {
      this.renderScenarioStrip();
      this.updateStatBadges();
      this.updateBriefText();
      const isLab = this.mode === "sandbox";
      this.elBtnLab.classList.toggle("active", isLab);
      this.elBtnLab.textContent = isLab ? "Campaign" : "Lab Mode";
      this.elLabTools.classList.toggle("visible", isLab);
      this.elScenarioMeta.style.display = isLab ? "none" : "flex";
      this.elIntegrityBox.style.display = isLab ? "none" : "inline-flex";
      this.elBtnHint.style.display = isLab ? "none" : "inline-flex";
      this.elBtnSubmit.textContent = isLab ? "Check Box Plot" : "Lock Report";
      this.elBtnSubmit.disabled = isLab && this.sandboxAutoSync;
      this.elBtnSubmit.style.opacity = isLab && this.sandboxAutoSync ? "0.45" : "1";
      this.elScorePill.textContent = `${this.score} PTS`;
      const scen = this.getCurrentScenario();
      this.elScenarioTag.textContent = scen.tag;
      this.elScenarioTag.classList.toggle("alert", Boolean(scen.overload || scen.hurricane));
      const pips = this.elIntegrityBox.querySelectorAll(".pip");
      pips.forEach((el, idx) => {
        el.classList.toggle("lost", idx >= this.lives);
      });
    }
    updateStatBadges() {
      const hideMean = this.mode === "campaign" && this.overloadActive;
      this.elValMean.textContent = hideMean ? "OFFLINE" : `${this.stats.mean.toFixed(1)}`;
      this.elValMedian.textContent = `${formatStat(this.stats.median, 1)}`;
      this.elValRange.textContent = `${formatStat(this.stats.range, 0)}`;
      this.elValIqr.textContent = `${formatStat(this.stats.iqr, 1)}`;
      this.elValMad.textContent = hideMean ? "---" : `${this.stats.mad.toFixed(1)}`;
    }
    updateBriefText() {
      if (this.mode === "sandbox") {
        this.elBriefText.innerHTML = "<strong>Sandbox Lab:</strong> Drag dots freely, inject outliers, and watch the amber Mean fulcrum shift far more than the emerald Median.";
        return;
      }
      const scen = this.getCurrentScenario();
      if (this.showingHint) {
        this.elBriefText.innerHTML = `<strong>Analyst Hint:</strong> ${scen.hint}`;
      } else {
        this.elBriefText.innerHTML = `<strong>${scen.name}:</strong> ${scen.brief}`;
      }
    }
    renderScenarioStrip() {
      this.elScenarioStrip.innerHTML = "";
      SCENARIOS.forEach((scen, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scen-pill";
        const unlocked = idx < this.saveData.unlockedCount;
        const done = this.saveData.completedIds.includes(scen.id);
        if (this.mode === "campaign" && idx === this.scenarioIndex) {
          btn.classList.add("active");
        }
        if (done) btn.classList.add("done");
        btn.disabled = !unlocked;
        const shortName = scen.name.split(" ")[0];
        btn.textContent = `${done ? "\u2713 " : `${idx + 1}. `}${shortName}`;
        btn.title = unlocked ? scen.name : `Locked: Clear ${SCENARIOS[idx - 1].name} first`;
        btn.addEventListener("click", () => {
          void this.sound.initAndUnlock();
          this.sound.playUiClick();
          this.mode = "campaign";
          this.screen = "playing";
          this.elOverlayTitle.classList.add("hidden");
          this.elOverlayResult.classList.add("hidden");
          this.loadScenario(idx, true);
        });
        this.elScenarioStrip.appendChild(btn);
      });
    }
    handleResize = () => {
      const rect = this.stageEl.getBoundingClientRect();
      this.renderer.resize(rect.width, rect.height);
      this.renderFrame();
    };
    startLoop() {
      this.lastFrameTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastFrameTs) / 1e3));
        this.lastFrameTs = now;
        if (!this.paused) {
          this.stepSimulation(dt);
        }
        this.renderFrame();
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    stepSimulation(dt) {
      this.time += dt;
      const lerpRate = Math.min(1, dt * 11);
      this.displayMean += (this.stats.mean - this.displayMean) * lerpRate;
      this.displayMedian += (this.stats.median - this.displayMedian) * lerpRate;
      for (const d of this.dots) {
        d.displayValue += (d.value - d.displayValue) * Math.min(1, dt * 14);
      }
      if (this.errorFlash > 0) {
        this.errorFlash = Math.max(0, this.errorFlash - dt * 1.8);
      }
      if (this.lockSweep > 0) {
        this.lockSweep = Math.min(1, this.lockSweep + dt * 1.6);
        if (this.lockSweep >= 1) this.lockSweep = 0;
      }
      const scen = this.getCurrentScenario();
      const hurricaneOn = this.screen === "playing" && this.mode === "campaign" && Boolean(scen.hurricane);
      if (hurricaneOn && this.draggedHandle !== "max" && this.draggedDotId === null) {
        this.gustTimer += dt;
        if (this.gustTimer >= GUST_INTERVAL) {
          this.gustTimer = 0;
          this.gustPhase = (this.gustPhase + 1) % 4;
          const deltas = [
            [0, 0],
            [2, 4],
            [-2, -4],
            [4, 2]
          ];
          const [d0, d1] = deltas[this.gustPhase];
          let shiftIdx = 0;
          for (const dot of this.dots) {
            if (dot.shifting && dot.baseValue !== void 0) {
              const delta = shiftIdx === 0 ? d0 : d1;
              dot.value = Math.max(40, Math.min(scen.axisMax, dot.baseValue + delta));
              shiftIdx++;
            }
          }
          this.recomputeStats(false);
          this.sound.playGustShift();
        }
      }
      const windFactor = (this.mode === "sandbox" ? 0.8 : scen.windBaseSpeed) * (0.75 + Math.min(1.5, this.stats.mean / 32));
      this.renderer.updateEffects(dt, windFactor);
    }
    renderFrame() {
      const { axisMin, axisMax, tickStep } = this.getAxisBounds();
      const scen = this.getCurrentScenario();
      const hurricaneActive = this.mode === "campaign" && Boolean(scen.hurricane);
      this.renderer.render({
        dots: this.dots,
        stats: this.stats,
        handles: this.handles,
        axisMin,
        axisMax,
        tickStep,
        displayMean: this.displayMean,
        displayMedian: this.displayMedian,
        overloadActive: this.mode === "campaign" && this.overloadActive,
        hurricaneActive,
        gustCountdown: hurricaneActive ? Math.min(1, this.gustTimer / GUST_INTERVAL) : 0,
        mode: this.mode,
        sandboxAutoSync: this.sandboxAutoSync,
        hoveredDotId: this.hoveredDotId,
        draggedDotId: this.draggedDotId,
        hoveredHandle: this.hoveredHandle,
        draggedHandle: this.draggedHandle,
        focusedHandle: this.focusedHandle,
        handleErrors: this.handleErrors,
        errorFlash: this.errorFlash,
        lockSweep: this.lockSweep,
        time: this.time,
        windBaseSpeed: scen.windBaseSpeed
      });
    }
    registerWindowGame() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen,
            mode: self.mode,
            score: self.score,
            lives: self.lives,
            scenarioIndex: self.scenarioIndex,
            scenarioId: self.getCurrentScenario().id,
            unlockedCount: self.saveData.unlockedCount,
            completedCount: self.saveData.completedIds.length,
            overloadActive: self.overloadActive,
            sandboxAutoSync: self.sandboxAutoSync,
            dots: self.dots.map((d) => d.value),
            handles: { ...self.handles },
            stats: { ...self.stats },
            player: {
              selectedDotId: self.draggedDotId,
              activeHandle: self.draggedHandle ?? self.focusedHandle
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        selectScenario(index) {
          self.mode = "campaign";
          self.screen = "playing";
          self.elOverlayTitle.classList.add("hidden");
          self.elOverlayResult.classList.add("hidden");
          self.loadScenario(index, true);
          self.renderFrame();
        },
        setMode(mode) {
          self.screen = "playing";
          self.elOverlayTitle.classList.add("hidden");
          self.elOverlayResult.classList.add("hidden");
          self.setMode(mode);
          self.renderFrame();
        },
        submitReport() {
          const ok = self.submitReport();
          self.renderFrame();
          return ok;
        },
        setHandles(partial) {
          self.handles = { ...self.handles, ...partial };
          self.renderFrame();
        },
        snapHandlesToAnswer() {
          self.syncHandlesToStats();
          self.renderFrame();
        }
      };
    }
  };
  new OutlierWindObservatory();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvc3RhdHMudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uL3NyYy9zY2VuYXJpb3MudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc291bmQudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQm94SGFuZGxlcywgSGFuZGxlRXJyb3JNYXAsIEhhbmRsZUtleSwgU3RhdHNTdW1tYXJ5IH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIG1lZGlhbk9mU29ydGVkKGFycjogbnVtYmVyW10pOiBudW1iZXIge1xuICBjb25zdCBuID0gYXJyLmxlbmd0aDtcbiAgaWYgKG4gPT09IDApIHJldHVybiAwO1xuICBjb25zdCBtaWQgPSBNYXRoLmZsb29yKG4gLyAyKTtcbiAgaWYgKG4gJSAyID09PSAxKSB7XG4gICAgcmV0dXJuIGFyclttaWRdO1xuICB9XG4gIHJldHVybiAoYXJyW21pZCAtIDFdICsgYXJyW21pZF0pIC8gMjtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyBleGFjdCBHcmFkZS02IGZpdmUtbnVtYmVyIHN1bW1hcnkgKGV4Y2x1c2l2ZSBtZWRpYW4gbWV0aG9kKSxcbiAqIGFyaXRobWV0aWMgbWVhbiwgSVFSLCBSYW5nZSwgTUFELCBhbmQgVHVrZXkgMS41eElRUiBvdXRsaWVyIGZlbmNlcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVTdGF0cyh2YWx1ZXM6IG51bWJlcltdKTogU3RhdHNTdW1tYXJ5IHtcbiAgaWYgKHZhbHVlcy5sZW5ndGggPT09IDApIHtcbiAgICByZXR1cm4ge1xuICAgICAgY291bnQ6IDAsXG4gICAgICBzb3J0ZWQ6IFtdLFxuICAgICAgbWluOiAwLFxuICAgICAgcTE6IDAsXG4gICAgICBtZWRpYW46IDAsXG4gICAgICBxMzogMCxcbiAgICAgIG1heDogMCxcbiAgICAgIGlxcjogMCxcbiAgICAgIHJhbmdlOiAwLFxuICAgICAgbWVhbjogMCxcbiAgICAgIG1hZDogMCxcbiAgICAgIGxvd2VyRmVuY2U6IDAsXG4gICAgICB1cHBlckZlbmNlOiAwLFxuICAgICAgbWVhblB1bGw6IDAsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IHNvcnRlZCA9IFsuLi52YWx1ZXNdLnNvcnQoKGEsIGIpID0+IGEgLSBiKTtcbiAgY29uc3QgbiA9IHNvcnRlZC5sZW5ndGg7XG4gIGNvbnN0IG1pbiA9IHNvcnRlZFswXTtcbiAgY29uc3QgbWF4ID0gc29ydGVkW24gLSAxXTtcbiAgY29uc3QgbWVkaWFuID0gbWVkaWFuT2ZTb3J0ZWQoc29ydGVkKTtcblxuICBsZXQgbG93ZXJIYWxmOiBudW1iZXJbXTtcbiAgbGV0IHVwcGVySGFsZjogbnVtYmVyW107XG4gIGlmIChuID09PSAxKSB7XG4gICAgbG93ZXJIYWxmID0gW3NvcnRlZFswXV07XG4gICAgdXBwZXJIYWxmID0gW3NvcnRlZFswXV07XG4gIH0gZWxzZSBpZiAobiAlIDIgPT09IDEpIHtcbiAgICBjb25zdCBtaWQgPSBNYXRoLmZsb29yKG4gLyAyKTtcbiAgICBsb3dlckhhbGYgPSBzb3J0ZWQuc2xpY2UoMCwgbWlkKTtcbiAgICB1cHBlckhhbGYgPSBzb3J0ZWQuc2xpY2UobWlkICsgMSk7XG4gIH0gZWxzZSB7XG4gICAgY29uc3QgbWlkID0gbiAvIDI7XG4gICAgbG93ZXJIYWxmID0gc29ydGVkLnNsaWNlKDAsIG1pZCk7XG4gICAgdXBwZXJIYWxmID0gc29ydGVkLnNsaWNlKG1pZCk7XG4gIH1cblxuICBjb25zdCBxMSA9IG1lZGlhbk9mU29ydGVkKGxvd2VySGFsZik7XG4gIGNvbnN0IHEzID0gbWVkaWFuT2ZTb3J0ZWQodXBwZXJIYWxmKTtcbiAgY29uc3QgaXFyID0gcTMgLSBxMTtcbiAgY29uc3QgcmFuZ2UgPSBtYXggLSBtaW47XG5cbiAgbGV0IHN1bSA9IDA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSBzdW0gKz0gc29ydGVkW2ldO1xuICBjb25zdCBtZWFuID0gc3VtIC8gbjtcblxuICBsZXQgYWJzRGV2U3VtID0gMDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIGFic0RldlN1bSArPSBNYXRoLmFicyhzb3J0ZWRbaV0gLSBtZWFuKTtcbiAgY29uc3QgbWFkID0gYWJzRGV2U3VtIC8gbjtcblxuICBjb25zdCBsb3dlckZlbmNlID0gcTEgLSAxLjUgKiBpcXI7XG4gIGNvbnN0IHVwcGVyRmVuY2UgPSBxMyArIDEuNSAqIGlxcjtcbiAgY29uc3QgbWVhblB1bGwgPSBtZWFuIC0gbWVkaWFuO1xuXG4gIHJldHVybiB7XG4gICAgY291bnQ6IG4sXG4gICAgc29ydGVkLFxuICAgIG1pbixcbiAgICBxMSxcbiAgICBtZWRpYW4sXG4gICAgcTMsXG4gICAgbWF4LFxuICAgIGlxcixcbiAgICByYW5nZSxcbiAgICBtZWFuLFxuICAgIG1hZCxcbiAgICBsb3dlckZlbmNlLFxuICAgIHVwcGVyRmVuY2UsXG4gICAgbWVhblB1bGwsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc091dGxpZXJWYWx1ZSh2YWx1ZTogbnVtYmVyLCBzdGF0czogU3RhdHNTdW1tYXJ5KTogYm9vbGVhbiB7XG4gIGlmIChzdGF0cy5jb3VudCA8IDQpIHJldHVybiBmYWxzZTtcbiAgcmV0dXJuIHZhbHVlIDwgc3RhdHMubG93ZXJGZW5jZSAtIDFlLTYgfHwgdmFsdWUgPiBzdGF0cy51cHBlckZlbmNlICsgMWUtNjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJvdW5kSGFsZih2YWw6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLnJvdW5kKHZhbCAqIDIpIC8gMjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFN0YXQodmFsOiBudW1iZXIsIGRlY2ltYWxzID0gMSk6IHN0cmluZyB7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKHZhbCkpIHJldHVybiAnLS0nO1xuICBjb25zdCByb3VuZGVkID0gTWF0aC5yb3VuZCh2YWwgKiAxMCkgLyAxMDtcbiAgaWYgKE1hdGguYWJzKHJvdW5kZWQgLSBNYXRoLnJvdW5kKHJvdW5kZWQpKSA8IDFlLTYpIHtcbiAgICByZXR1cm4gZGVjaW1hbHMgPT09IDAgPyBTdHJpbmcoTWF0aC5yb3VuZChyb3VuZGVkKSkgOiByb3VuZGVkLnRvRml4ZWQoMSk7XG4gIH1cbiAgcmV0dXJuIHJvdW5kZWQudG9GaXhlZChkZWNpbWFscyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRIYWxmKHZhbDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgciA9IHJvdW5kSGFsZih2YWwpO1xuICByZXR1cm4gTWF0aC5hYnMociAtIE1hdGgucm91bmQocikpIDwgMWUtNiA/IFN0cmluZyhNYXRoLnJvdW5kKHIpKSA6IHIudG9GaXhlZCgxKTtcbn1cblxuZXhwb3J0IGNvbnN0IEhBTkRMRV9PUkRFUjogSGFuZGxlS2V5W10gPSBbJ21pbicsICdxMScsICdtZWQnLCAncTMnLCAnbWF4J107XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wYXJlSGFuZGxlcyhcbiAgaGFuZGxlczogQm94SGFuZGxlcyxcbiAgc3RhdHM6IFN0YXRzU3VtbWFyeVxuKTogeyB2YWxpZDogYm9vbGVhbjsgZXJyb3JzOiBIYW5kbGVFcnJvck1hcDsgZXJyb3JDb3VudDogbnVtYmVyIH0ge1xuICBjb25zdCB0YXJnZXQ6IEJveEhhbmRsZXMgPSB7XG4gICAgbWluOiBzdGF0cy5taW4sXG4gICAgcTE6IHN0YXRzLnExLFxuICAgIG1lZDogc3RhdHMubWVkaWFuLFxuICAgIHEzOiBzdGF0cy5xMyxcbiAgICBtYXg6IHN0YXRzLm1heCxcbiAgfTtcblxuICBjb25zdCBlcnJvcnM6IEhhbmRsZUVycm9yTWFwID0ge307XG4gIGxldCBlcnJvckNvdW50ID0gMDtcblxuICBmb3IgKGNvbnN0IGtleSBvZiBIQU5ETEVfT1JERVIpIHtcbiAgICBjb25zdCBkaWZmID0gaGFuZGxlc1trZXldIC0gdGFyZ2V0W2tleV07XG4gICAgaWYgKE1hdGguYWJzKGRpZmYpID4gMC4wNSkge1xuICAgICAgZXJyb3JzW2tleV0gPSBkaWZmID4gMCA/ICdoaWdoJyA6ICdsb3cnO1xuICAgICAgZXJyb3JDb3VudCsrO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7XG4gICAgdmFsaWQ6IGVycm9yQ291bnQgPT09IDAsXG4gICAgZXJyb3JzLFxuICAgIGVycm9yQ291bnQsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgZm9ybWF0SGFsZiwgZm9ybWF0U3RhdCwgaXNPdXRsaWVyVmFsdWUgfSBmcm9tICcuL3N0YXRzJztcbmltcG9ydCB0eXBlIHtcbiAgQm94SGFuZGxlcyxcbiAgRG90UG9pbnQsXG4gIEdhbWVNb2RlLFxuICBIYW5kbGVFcnJvck1hcCxcbiAgSGFuZGxlS2V5LFxuICBTdGF0c1N1bW1hcnksXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENvbnNvbGVMYXlvdXQge1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgcGFkWDogbnVtYmVyO1xuICBwbG90TGVmdDogbnVtYmVyO1xuICBwbG90UmlnaHQ6IG51bWJlcjtcbiAgcGxvdFdpZHRoOiBudW1iZXI7XG4gIGRvdFRvcFk6IG51bWJlcjtcbiAgZG90QXhpc1k6IG51bWJlcjtcbiAgZnVsY3J1bVk6IG51bWJlcjtcbiAgYm94UGFuZWxUb3A6IG51bWJlcjtcbiAgYm94UGFuZWxCb3R0b206IG51bWJlcjtcbiAgYm94Q2VudGVyWTogbnVtYmVyO1xuICBib3hIZWlnaHQ6IG51bWJlcjtcbiAgZG90UmFkaXVzOiBudW1iZXI7XG4gIGhhbmRsZVJhZGl1czogbnVtYmVyO1xuICBjb21wYWN0OiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIERvdFNjcmVlblBvcyB7XG4gIGlkOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2YWx1ZTogbnVtYmVyO1xuICBvdXRsaWVyOiBib29sZWFuO1xuICBzaGlmdGluZzogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBIYW5kbGVTY3JlZW5Qb3Mge1xuICBrZXk6IEhhbmRsZUtleTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZhbHVlOiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFdpbmRTdHJlYWsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgbGVuOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyU3RhdGUge1xuICBkb3RzOiBEb3RQb2ludFtdO1xuICBzdGF0czogU3RhdHNTdW1tYXJ5O1xuICBoYW5kbGVzOiBCb3hIYW5kbGVzO1xuICBheGlzTWluOiBudW1iZXI7XG4gIGF4aXNNYXg6IG51bWJlcjtcbiAgdGlja1N0ZXA6IG51bWJlcjtcbiAgZGlzcGxheU1lYW46IG51bWJlcjtcbiAgZGlzcGxheU1lZGlhbjogbnVtYmVyO1xuICBvdmVybG9hZEFjdGl2ZTogYm9vbGVhbjtcbiAgaHVycmljYW5lQWN0aXZlOiBib29sZWFuO1xuICBndXN0Q291bnRkb3duOiBudW1iZXI7IC8vIDAuLjEgcHJvZ3Jlc3MgdG8gbmV4dCBndXN0XG4gIG1vZGU6IEdhbWVNb2RlO1xuICBzYW5kYm94QXV0b1N5bmM6IGJvb2xlYW47XG4gIGhvdmVyZWREb3RJZDogbnVtYmVyIHwgbnVsbDtcbiAgZHJhZ2dlZERvdElkOiBudW1iZXIgfCBudWxsO1xuICBob3ZlcmVkSGFuZGxlOiBIYW5kbGVLZXkgfCBudWxsO1xuICBkcmFnZ2VkSGFuZGxlOiBIYW5kbGVLZXkgfCBudWxsO1xuICBmb2N1c2VkSGFuZGxlOiBIYW5kbGVLZXkgfCBudWxsO1xuICBoYW5kbGVFcnJvcnM6IEhhbmRsZUVycm9yTWFwO1xuICBlcnJvckZsYXNoOiBudW1iZXI7XG4gIGxvY2tTd2VlcDogbnVtYmVyOyAvLyAwLi4xIHdoZW4gbG9ja2VkIHN1Y2Nlc3NmdWxseVxuICB0aW1lOiBudW1iZXI7XG4gIHdpbmRCYXNlU3BlZWQ6IG51bWJlcjtcbn1cblxuY29uc3QgSEFORExFX0xBQkVMUzogUmVjb3JkPEhhbmRsZUtleSwgc3RyaW5nPiA9IHtcbiAgbWluOiAnTUlOJyxcbiAgcTE6ICdRMScsXG4gIG1lZDogJ01FRCcsXG4gIHEzOiAnUTMnLFxuICBtYXg6ICdNQVgnLFxufTtcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5UmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBsYXlvdXQ6IENvbnNvbGVMYXlvdXQ7XG4gIHByaXZhdGUgd2luZFN0cmVha3M6IFdpbmRTdHJlYWtbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KDk2MCwgNDgwKTtcbiAgICB0aGlzLmluaXRXaW5kU3RyZWFrcyg5NjAsIDQ4MCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRXaW5kU3RyZWFrcyh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMud2luZFN0cmVha3MgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIHRoaXMud2luZFN0cmVha3MucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB3LFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogaCxcbiAgICAgICAgbGVuOiA0MCArIE1hdGgucmFuZG9tKCkgKiA5MCxcbiAgICAgICAgc3BlZWQ6IDM1ICsgTWF0aC5yYW5kb20oKSAqIDc1LFxuICAgICAgICBhbHBoYTogMC4wMyArIE1hdGgucmFuZG9tKCkgKiAwLjA2LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcmVzaXplKGNzc1dpZHRoOiBudW1iZXIsIGNzc0hlaWdodDogbnVtYmVyKTogQ29uc29sZUxheW91dCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgTWF0aC5mbG9vcihjc3NXaWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyMDAsIE1hdGguZmxvb3IoY3NzSGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodyAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt3fXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHtofXB4YDtcbiAgICB0aGlzLmxheW91dCA9IHRoaXMuY29tcHV0ZUxheW91dCh3LCBoKTtcbiAgICBpZiAodGhpcy53aW5kU3RyZWFrcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuaW5pdFdpbmRTdHJlYWtzKHcsIGgpO1xuICAgIH1cbiAgICByZXR1cm4gdGhpcy5sYXlvdXQ7XG4gIH1cblxuICBnZXRMYXlvdXQoKTogQ29uc29sZUxheW91dCB7XG4gICAgcmV0dXJuIHRoaXMubGF5b3V0O1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogQ29uc29sZUxheW91dCB7XG4gICAgY29uc3QgY29tcGFjdCA9IGggPCAzNDAgfHwgdyA8IDcwMDtcbiAgICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMzQsIE1hdGgubWluKDY4LCBNYXRoLnJvdW5kKHcgKiAwLjA2NSkpKTtcbiAgICBjb25zdCBwbG90TGVmdCA9IHBhZFg7XG4gICAgY29uc3QgcGxvdFJpZ2h0ID0gdyAtIHBhZFg7XG4gICAgY29uc3QgcGxvdFdpZHRoID0gTWF0aC5tYXgoMTIwLCBwbG90UmlnaHQgLSBwbG90TGVmdCk7XG5cbiAgICBjb25zdCBkb3RUb3BZID0gY29tcGFjdCA/IDIyIDogMzQ7XG4gICAgY29uc3QgZG90QXhpc1kgPSBNYXRoLnJvdW5kKGggKiAoY29tcGFjdCA/IDAuNDQgOiAwLjQ1KSk7XG4gICAgY29uc3QgZnVsY3J1bVkgPSBkb3RBeGlzWSArIChjb21wYWN0ID8gMjIgOiAyOCk7XG5cbiAgICBjb25zdCBib3hQYW5lbFRvcCA9IE1hdGgucm91bmQoaCAqIChjb21wYWN0ID8gMC41OSA6IDAuNjApKTtcbiAgICBjb25zdCBib3hQYW5lbEJvdHRvbSA9IE1hdGgucm91bmQoaCAtIChjb21wYWN0ID8gMTAgOiAxOCkpO1xuICAgIGNvbnN0IGJveENlbnRlclkgPSBNYXRoLnJvdW5kKChib3hQYW5lbFRvcCArIGJveFBhbmVsQm90dG9tKSAqIDAuNTIpO1xuICAgIGNvbnN0IGJveEhlaWdodCA9IE1hdGgubWF4KDI2LCBNYXRoLm1pbig0NiwgTWF0aC5yb3VuZCgoYm94UGFuZWxCb3R0b20gLSBib3hQYW5lbFRvcCkgKiAwLjM2KSkpO1xuXG4gICAgY29uc3QgZG90UmFkaXVzID0gY29tcGFjdCA/IDcuNSA6IDkuNTtcbiAgICBjb25zdCBoYW5kbGVSYWRpdXMgPSBjb21wYWN0ID8gOS41IDogMTE7XG5cbiAgICByZXR1cm4ge1xuICAgICAgdyxcbiAgICAgIGgsXG4gICAgICBwYWRYLFxuICAgICAgcGxvdExlZnQsXG4gICAgICBwbG90UmlnaHQsXG4gICAgICBwbG90V2lkdGgsXG4gICAgICBkb3RUb3BZLFxuICAgICAgZG90QXhpc1ksXG4gICAgICBmdWxjcnVtWSxcbiAgICAgIGJveFBhbmVsVG9wLFxuICAgICAgYm94UGFuZWxCb3R0b20sXG4gICAgICBib3hDZW50ZXJZLFxuICAgICAgYm94SGVpZ2h0LFxuICAgICAgZG90UmFkaXVzLFxuICAgICAgaGFuZGxlUmFkaXVzLFxuICAgICAgY29tcGFjdCxcbiAgICB9O1xuICB9XG5cbiAgdmFsdWVUb1godmFsdWU6IG51bWJlciwgYXhpc01pbjogbnVtYmVyLCBheGlzTWF4OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHsgcGxvdExlZnQsIHBsb3RXaWR0aCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgdCA9ICh2YWx1ZSAtIGF4aXNNaW4pIC8gTWF0aC5tYXgoMSwgYXhpc01heCAtIGF4aXNNaW4pO1xuICAgIHJldHVybiBwbG90TGVmdCArIHQgKiBwbG90V2lkdGg7XG4gIH1cblxuICB4VG9WYWx1ZSh4OiBudW1iZXIsIGF4aXNNaW46IG51bWJlciwgYXhpc01heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB7IHBsb3RMZWZ0LCBwbG90V2lkdGggfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHQgPSAoeCAtIHBsb3RMZWZ0KSAvIE1hdGgubWF4KDEsIHBsb3RXaWR0aCk7XG4gICAgcmV0dXJuIGF4aXNNaW4gKyB0ICogKGF4aXNNYXggLSBheGlzTWluKTtcbiAgfVxuXG4gIGdldERvdFNjcmVlblBvc2l0aW9ucyhcbiAgICBkb3RzOiBEb3RQb2ludFtdLFxuICAgIHN0YXRzOiBTdGF0c1N1bW1hcnksXG4gICAgYXhpc01pbjogbnVtYmVyLFxuICAgIGF4aXNNYXg6IG51bWJlclxuICApOiBEb3RTY3JlZW5Qb3NbXSB7XG4gICAgY29uc3QgeyBkb3RBeGlzWSwgZG90VG9wWSwgZG90UmFkaXVzIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBiaW5zID0gbmV3IE1hcDxudW1iZXIsIERvdFBvaW50W10+KCk7XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgZG90cykge1xuICAgICAgY29uc3QgYmluS2V5ID0gTWF0aC5yb3VuZChkLnZhbHVlKTtcbiAgICAgIGNvbnN0IGxpc3QgPSBiaW5zLmdldChiaW5LZXkpO1xuICAgICAgaWYgKGxpc3QpIGxpc3QucHVzaChkKTtcbiAgICAgIGVsc2UgYmlucy5zZXQoYmluS2V5LCBbZF0pO1xuICAgIH1cblxuICAgIGNvbnN0IG1heEF2YWlsSCA9IE1hdGgubWF4KDQwLCBkb3RBeGlzWSAtIGRvdFRvcFkgLSAyMik7XG4gICAgY29uc3QgcmVzdWx0OiBEb3RTY3JlZW5Qb3NbXSA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBbLCBncm91cF0gb2YgYmlucykge1xuICAgICAgZ3JvdXAuc29ydCgoYSwgYikgPT4gYS5pZCAtIGIuaWQpO1xuICAgICAgY29uc3Qgc3RlcCA9IE1hdGgubWluKGRvdFJhZGl1cyAqIDIuMjgsIG1heEF2YWlsSCAvIE1hdGgubWF4KDEsIGdyb3VwLmxlbmd0aCkpO1xuICAgICAgZ3JvdXAuZm9yRWFjaCgoZCwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHggPSB0aGlzLnZhbHVlVG9YKGQuZGlzcGxheVZhbHVlLCBheGlzTWluLCBheGlzTWF4KTtcbiAgICAgICAgY29uc3QgeSA9IGRvdEF4aXNZIC0gZG90UmFkaXVzIC0gOCAtIGlkeCAqIHN0ZXA7XG4gICAgICAgIHJlc3VsdC5wdXNoKHtcbiAgICAgICAgICBpZDogZC5pZCxcbiAgICAgICAgICB4LFxuICAgICAgICAgIHksXG4gICAgICAgICAgdmFsdWU6IGQudmFsdWUsXG4gICAgICAgICAgb3V0bGllcjogaXNPdXRsaWVyVmFsdWUoZC52YWx1ZSwgc3RhdHMpLFxuICAgICAgICAgIHNoaWZ0aW5nOiBCb29sZWFuKGQuc2hpZnRpbmcpLFxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICBnZXRIYW5kbGVTY3JlZW5Qb3NpdGlvbnMoXG4gICAgaGFuZGxlczogQm94SGFuZGxlcyxcbiAgICBheGlzTWluOiBudW1iZXIsXG4gICAgYXhpc01heDogbnVtYmVyXG4gICk6IEhhbmRsZVNjcmVlblBvc1tdIHtcbiAgICBjb25zdCB5ID0gdGhpcy5sYXlvdXQuYm94Q2VudGVyWTtcbiAgICBjb25zdCBrZXlzOiBIYW5kbGVLZXlbXSA9IFsnbWluJywgJ3ExJywgJ21lZCcsICdxMycsICdtYXgnXTtcbiAgICByZXR1cm4ga2V5cy5tYXAoKGtleSkgPT4gKHtcbiAgICAgIGtleSxcbiAgICAgIHg6IHRoaXMudmFsdWVUb1goaGFuZGxlc1trZXldLCBheGlzTWluLCBheGlzTWF4KSxcbiAgICAgIHksXG4gICAgICB2YWx1ZTogaGFuZGxlc1trZXldLFxuICAgICAgbGFiZWw6IEhBTkRMRV9MQUJFTFNba2V5XSxcbiAgICB9KSk7XG4gIH1cblxuICBzcGF3bkxvY2tQYXJ0aWNsZXMoYXhpc01pbjogbnVtYmVyLCBheGlzTWF4OiBudW1iZXIsIGhhbmRsZXM6IEJveEhhbmRsZXMpOiB2b2lkIHtcbiAgICBjb25zdCBrZXlzOiBIYW5kbGVLZXlbXSA9IFsnbWluJywgJ3ExJywgJ21lZCcsICdxMycsICdtYXgnXTtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyMzNGQzOTknLCAnIzM4YmRmOCcsICcjZmJiZjI0JywgJyNmOGZhZmMnXTtcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBrZXlzKSB7XG4gICAgICBjb25zdCBjeCA9IHRoaXMudmFsdWVUb1goaGFuZGxlc1trZXldLCBheGlzTWluLCBheGlzTWF4KTtcbiAgICAgIGNvbnN0IGN5ID0gdGhpcy5sYXlvdXQuYm94Q2VudGVyWTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTA7IGkrKykge1xuICAgICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTAgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgICBjb25zdCBzcGVlZCA9IDU1ICsgTWF0aC5yYW5kb20oKSAqIDExNTtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogY3gsXG4gICAgICAgICAgeTogY3ksXG4gICAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDIwLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZUVmZmVjdHMoZHQ6IG51bWJlciwgd2luZEZhY3RvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeyB3LCBoIH0gPSB0aGlzLmxheW91dDtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy53aW5kU3RyZWFrcykge1xuICAgICAgcy54ICs9IHMuc3BlZWQgKiB3aW5kRmFjdG9yICogZHQ7XG4gICAgICBpZiAocy54IC0gcy5sZW4gPiB3KSB7XG4gICAgICAgIHMueCA9IC1zLmxlbiAtIE1hdGgucmFuZG9tKCkgKiA2MDtcbiAgICAgICAgcy55ID0gTWF0aC5yYW5kb20oKSAqIGg7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ5ICs9IDEyMCAqIGR0O1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIC8vIDEuIFNsYXRlIGJhY2tncm91bmQgJiBzdWJ0bGUgbWV0ZW9yb2xvZ2ljYWwgcmFkYXIgYXRtb3NwaGVyZVxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCAwLCBMLmgpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwZjE3MmEnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMTExYzMzJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgTC53LCBMLmgpO1xuXG4gICAgdGhpcy5kcmF3V2luZEJhY2tncm91bmQoY3R4LCBMLCBzdGF0ZSk7XG5cbiAgICAvLyAyLiBWZXJ0aWNhbCByZWZlcmVuY2UgZ3JpZGxpbmVzICYgSVFSIGJhbmRcbiAgICB0aGlzLmRyYXdHcmlkQW5kSXFyQmFuZChjdHgsIEwsIHN0YXRlKTtcblxuICAgIC8vIDMuIExpdmUgTWVkaWFuIHZlcnRpY2FsIGRpdmlkZXIgKGJlaGluZCBkb3RzLCBjcmlzcClcbiAgICB0aGlzLmRyYXdNZWRpYW5EaXZpZGVyKGN0eCwgTCwgc3RhdGUpO1xuXG4gICAgLy8gNC4gRG90LXBsb3QgaG9yaXpvbnRhbCBheGlzICYgdGlja3NcbiAgICB0aGlzLmRyYXdEb3RBeGlzKGN0eCwgTCwgc3RhdGUpO1xuXG4gICAgLy8gNS4gTWVhbiBGdWxjcnVtIGJhbGFuY2UgcG9pbnQgJiBNZWFuIFB1bGwgZGVsdGEgYnJhY2tldFxuICAgIHRoaXMuZHJhd01lYW5GdWxjcnVtKGN0eCwgTCwgc3RhdGUpO1xuXG4gICAgLy8gNi4gRGF0YSBkb3RzIChzdGFuZGFyZCBjeWFuICsgYnJpZ2h0IGNvcmFsIG91dGxpZXJzKVxuICAgIHRoaXMuZHJhd0RvdHMoY3R4LCBMLCBzdGF0ZSk7XG5cbiAgICAvLyA3LiBCb3gtUGxvdCBDb25zdHJ1Y3Rpb24gVHJhY2sgJiA1IGRyYWdnYWJsZSBoYW5kbGVzXG4gICAgdGhpcy5kcmF3Qm94UGxvdFRyYWNrKGN0eCwgTCwgc3RhdGUpO1xuXG4gICAgLy8gOC4gQ2VsZWJyYXRpb24gcGFydGljbGVzXG4gICAgdGhpcy5kcmF3UGFydGljbGVzKGN0eCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2luZEJhY2tncm91bmQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgTDogQ29uc29sZUxheW91dCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgLy8gU3VidGxlIGNvbmNlbnRyaWMgcmFkYXIgYXJjcyBpbiB0b3AtcmlnaHQgY29ybmVyXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCByeCA9IEwudyAtIDM2O1xuICAgIGNvbnN0IHJ5ID0gMjg7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuaHVycmljYW5lQWN0aXZlXG4gICAgICA/ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjA4KSdcbiAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChsZXQgciA9IDYwOyByIDw9IDI0MDsgciArPSA2MCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyeCwgcnksIHIsIE1hdGguUEkgKiAwLjUsIE1hdGguUEkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFdpbmQgc3RyZWFtbGluZXNcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMud2luZFN0cmVha3MpIHtcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQocy54IC0gcy5sZW4sIHMueSwgcy54LCBzLnkpO1xuICAgICAgY29uc3QgdGludCA9IHN0YXRlLmh1cnJpY2FuZUFjdGl2ZSA/ICcyNTEsIDExMywgMTMzJyA6ICc1NiwgMTg5LCAyNDgnO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoJHt0aW50fSwgMClgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgYHJnYmEoJHt0aW50fSwgJHtzLmFscGhhfSlgKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKCR7dGludH0sIDApYCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHN0YXRlLmh1cnJpY2FuZUFjdGl2ZSA/IDEuNSA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHMueCAtIHMubGVuLCBzLnkpO1xuICAgICAgY3R4LmxpbmVUbyhzLngsIHMueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmlkQW5kSXFyQmFuZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBMOiBDb25zb2xlTGF5b3V0LFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZVxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IGF4aXNNaW4sIGF4aXNNYXgsIHRpY2tTdGVwLCBzdGF0cyB9ID0gc3RhdGU7XG5cbiAgICAvLyBTdWJ0bGUgdmVydGljYWwgZ3JpZGxpbmVzIGFjcm9zcyBib3RoIGRvdCBwbG90IGFuZCBib3ggcGxvdFxuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChsZXQgdiA9IGF4aXNNaW47IHYgPD0gYXhpc01heDsgdiArPSB0aWNrU3RlcCkge1xuICAgICAgY29uc3QgeCA9IHRoaXMudmFsdWVUb1godiwgYXhpc01pbiwgYXhpc01heCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjEwKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgTC5kb3RUb3BZKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgTC5ib3hQYW5lbEJvdHRvbSAtIDYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSB0cmFuc2x1Y2VudCBJUVIgcmVmZXJlbmNlIGJhbmQgYmVoaW5kIGRvdCBwbG90XG4gICAgaWYgKHN0YXRzLmNvdW50ID49IDQpIHtcbiAgICAgIGNvbnN0IHhRMSA9IHRoaXMudmFsdWVUb1goc3RhdHMucTEsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgICAgY29uc3QgeFEzID0gdGhpcy52YWx1ZVRvWChzdGF0cy5xMywgYXhpc01pbiwgYXhpc01heCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjA1KSc7XG4gICAgICBjdHguZmlsbFJlY3QoeFExLCBMLmRvdFRvcFkgKyAxMiwgTWF0aC5tYXgoMSwgeFEzIC0geFExKSwgTC5kb3RBeGlzWSAtIEwuZG90VG9wWSAtIDEyKTtcblxuICAgICAgLy8gU3VidGxlIFR1a2V5IHVwcGVyIG91dGxpZXIgZmVuY2UgbGluZSBpZiB3aXRoaW4gYXhpc1xuICAgICAgaWYgKHN0YXRzLnVwcGVyRmVuY2UgPCBheGlzTWF4ICYmIHN0YXRzLnVwcGVyRmVuY2UgPiBzdGF0cy5xMykge1xuICAgICAgICBjb25zdCBmeCA9IHRoaXMudmFsdWVUb1goc3RhdHMudXBwZXJGZW5jZSwgYXhpc01pbiwgYXhpc01heCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTEzLCAxMzMsIDAuMjgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oZngsIEwuZG90VG9wWSArIDE0KTtcbiAgICAgICAgY3R4LmxpbmVUbyhmeCwgTC5kb3RBeGlzWSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxMTMsIDEzMywgMC42NSknO1xuICAgICAgICBjdHguZm9udCA9IGA2MDAgJHtMLmNvbXBhY3QgPyA5IDogMTB9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHguZmlsbFRleHQoJ09VVExJRVIgRkVOQ0UnLCBmeCwgTC5kb3RUb3BZICsgMTApO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWVkaWFuRGl2aWRlcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBMOiBDb25zb2xlTGF5b3V0LFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZVxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IGF4aXNNaW4sIGF4aXNNYXgsIGRpc3BsYXlNZWRpYW4gfSA9IHN0YXRlO1xuICAgIGNvbnN0IG14ID0gdGhpcy52YWx1ZVRvWChkaXNwbGF5TWVkaWFuLCBheGlzTWluLCBheGlzTWF4KTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjg1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8obXgsIEwuZG90VG9wWSArIDE0KTtcbiAgICBjdHgubGluZVRvKG14LCBMLmRvdEF4aXNZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIFRvcCBNZWRpYW4gYmFkZ2UgcGlsbFxuICAgIGNvbnN0IGxhYmVsID0gYE1FRCAke2Zvcm1hdFN0YXQoc3RhdGUuc3RhdHMubWVkaWFuLCAxKX1gO1xuICAgIGN0eC5mb250ID0gYDcwMCAke0wuY29tcGFjdCA/IDEwIDogMTF9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGg7XG4gICAgY29uc3QgcHcgPSB0dyArIDE0O1xuICAgIGNvbnN0IHBoID0gTC5jb21wYWN0ID8gMTcgOiAxOTtcbiAgICBjb25zdCBweCA9IE1hdGgubWF4KEwucGxvdExlZnQsIE1hdGgubWluKEwucGxvdFJpZ2h0IC0gcHcsIG14IC0gcHcgLyAyKSk7XG4gICAgY29uc3QgcHkgPSBMLmRvdFRvcFkgLSA2O1xuXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBweCwgcHksIHB3LCBwaCwgNSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDY0ZTNiJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNlY2ZkZjUnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBweCArIHB3IC8gMiwgcHkgKyBwaCAvIDIgKyAwLjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEb3RBeGlzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIEw6IENvbnNvbGVMYXlvdXQsXG4gICAgc3RhdGU6IFJlbmRlclN0YXRlXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHsgYXhpc01pbiwgYXhpc01heCwgdGlja1N0ZXAgfSA9IHN0YXRlO1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBTZWN0aW9uIGNhcHRpb24gbGVmdFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjcyKSc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TC5jb21wYWN0ID8gMTAgOiAxMX1weCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdhbHBoYWJldGljJztcbiAgICBjdHguZmlsbFRleHQoJ0RBSUxZIFdJTkQgU1BFRUQgRE9UIFBMT1QgKE1QSCkgXHUwMEI3IERSQUcgQU5ZIERPVCcsIEwucGxvdExlZnQsIEwuZG90VG9wWSAtIDgpO1xuXG4gICAgLy8gTWFpbiBob3Jpem9udGFsIG51bWJlciBsaW5lXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM0NzU1NjknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKEwucGxvdExlZnQsIEwuZG90QXhpc1kpO1xuICAgIGN0eC5saW5lVG8oTC5wbG90UmlnaHQsIEwuZG90QXhpc1kpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIE1pbm9yIHRpY2tzIChldmVyeSAxIHVuaXQgaWYgc3BhbiA8PSA1MCwgZWxzZSBldmVyeSAyKVxuICAgIGNvbnN0IHNwYW4gPSBheGlzTWF4IC0gYXhpc01pbjtcbiAgICBjb25zdCBtaW5vclN0ZXAgPSBzcGFuIDw9IDUwID8gMSA6IDI7XG4gICAgZm9yIChsZXQgdiA9IGF4aXNNaW47IHYgPD0gYXhpc01heDsgdiArPSBtaW5vclN0ZXApIHtcbiAgICAgIGNvbnN0IHggPSB0aGlzLnZhbHVlVG9YKHYsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgICAgY29uc3QgaXNNYWpvciA9ICh2IC0gYXhpc01pbikgJSB0aWNrU3RlcCA9PT0gMDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzTWFqb3IgPyAnIzk0YTNiOCcgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjMyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNNYWpvciA/IDEuNSA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIEwuZG90QXhpc1kgLSAoaXNNYWpvciA/IDUgOiAzKSk7XG4gICAgICBjdHgubGluZVRvKHgsIEwuZG90QXhpc1kgKyAoaXNNYWpvciA/IDYgOiAzKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGlmIChpc01ham9yKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke0wuY29tcGFjdCA/IDEwIDogMTF9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICAgIGN0eC5maWxsVGV4dChTdHJpbmcodiksIHgsIEwuZG90QXhpc1kgKyA4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWVhbkZ1bGNydW0oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgTDogQ29uc29sZUxheW91dCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBheGlzTWluLCBheGlzTWF4LCBkaXNwbGF5TWVhbiwgZGlzcGxheU1lZGlhbiwgb3ZlcmxvYWRBY3RpdmUsIHN0YXRzLCB0aW1lIH0gPSBzdGF0ZTtcbiAgICBjb25zdCBtZWFuWCA9IHRoaXMudmFsdWVUb1goZGlzcGxheU1lYW4sIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgIGNvbnN0IG1lZFggPSB0aGlzLnZhbHVlVG9YKGRpc3BsYXlNZWRpYW4sIGF4aXNNaW4sIGF4aXNNYXgpO1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIGlmIChvdmVybG9hZEFjdGl2ZSkge1xuICAgICAgLy8gU2Vuc29yIE92ZXJsb2FkIHN0YXRlOiBmbGlja2VyaW5nIG9mZmxpbmUgaW5kaWNhdG9yXG4gICAgICBjb25zdCBmbGlja2VyID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aW1lICogMTQpO1xuICAgICAgY29uc3QgZnggPSB0aGlzLnZhbHVlVG9YKChheGlzTWluICsgYXhpc01heCkgKiAwLjUsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gZmxpY2tlcjtcbiAgICAgIGNvbnN0IHRleHQgPSAnXHUyNkExIFNFTlNPUiBPVkVSTE9BRCBcdTAwQjcgTUVBTiBGVUxDUlVNIE9GRkxJTkUnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TC5jb21wYWN0ID8gMTAgOiAxMX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQodGV4dCkud2lkdGg7XG4gICAgICBjb25zdCBwdyA9IHR3ICsgMTg7XG4gICAgICBjb25zdCBwaCA9IEwuY29tcGFjdCA/IDE5IDogMjE7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGZ4IC0gcHcgLyAyLCBMLmZ1bGNydW1ZIC0gMiwgcHcsIHBoLCA1KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMjAsIDUzLCAxNSwgMC43MiknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjU5ZTBiJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmVmM2M3JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dCh0ZXh0LCBmeCwgTC5mdWxjcnVtWSAtIDIgKyBwaCAvIDIpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBIaWdobGlnaHQgYmFsYW5jZSBiZWFtIHNlZ21lbnQgYmV0d2VlbiBtaW4gJiBtYXggb24gdGhlIGRvdCBheGlzXG4gICAgY29uc3QgbWluWCA9IHRoaXMudmFsdWVUb1goc3RhdHMubWluLCBheGlzTWluLCBheGlzTWF4KTtcbiAgICBjb25zdCBtYXhYID0gdGhpcy52YWx1ZVRvWChzdGF0cy5tYXgsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKG1pblgsIEwuZG90QXhpc1kpO1xuICAgIGN0eC5saW5lVG8obWF4WCwgTC5kb3RBeGlzWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWVhbi1wdWxsIGRlbHRhIGFycm93IGlmIG1lYW4gaXMgcHVsbGVkIGF3YXkgZnJvbSBtZWRpYW4gYnkgPj0gMC40XG4gICAgaWYgKE1hdGguYWJzKHN0YXRzLm1lYW5QdWxsKSA+PSAwLjQgJiYgTWF0aC5hYnMobWVhblggLSBtZWRYKSA+IDEyKSB7XG4gICAgICBjb25zdCBiYXJZID0gTC5kb3RBeGlzWSAtIDI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiNzE4NSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhtZWRYLCBiYXJZKTtcbiAgICAgIGN0eC5saW5lVG8obWVhblgsIGJhclkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTbWFsbCBwdWxsIGRlbHRhIGxhYmVsIGFib3ZlIHRoZSBmdWxjcnVtXG4gICAgICBjb25zdCBzaWduID0gc3RhdHMubWVhblB1bGwgPiAwID8gJysnIDogJyc7XG4gICAgICBjb25zdCBwdWxsVGV4dCA9IGBQVUxMICR7c2lnbn0ke3N0YXRzLm1lYW5QdWxsLnRvRml4ZWQoMSl9YDtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke0wuY29tcGFjdCA/IDkgOiAxMH1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRhNGFmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChwdWxsVGV4dCwgKG1lZFggKyBtZWFuWCkgLyAyLCBMLmZ1bGNydW1ZICsgKEwuY29tcGFjdCA/IDEyIDogMTYpKTtcbiAgICB9XG5cbiAgICAvLyBXYXJtIEFtYmVyIEZ1bGNydW0gVHJpYW5nbGUgcG9pbnRpbmcgZGlyZWN0bHkgdXAgdG8gdGhlIGF4aXMgYXQgTWVhblxuICAgIGNvbnN0IHRyaUggPSBMLmNvbXBhY3QgPyAxMSA6IDE0O1xuICAgIGNvbnN0IHRyaVcgPSBMLmNvbXBhY3QgPyAxMCA6IDEyO1xuICAgIGNvbnN0IHRpcFkgPSBMLmRvdEF4aXNZICsgMjtcblxuICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC40NSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhtZWFuWCwgdGlwWSk7XG4gICAgY3R4LmxpbmVUbyhtZWFuWCAtIHRyaVcsIHRpcFkgKyB0cmlIKTtcbiAgICBjdHgubGluZVRvKG1lYW5YICsgdHJpVywgdGlwWSArIHRyaUgpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmVmM2M3JztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBNZWFuIHBpbGwgYmVsb3cgdGhlIHRyaWFuZ2xlXG4gICAgY29uc3QgbWVhbkxhYmVsID0gYE1FQU4gJHtzdGF0cy5tZWFuLnRvRml4ZWQoMSl9YDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtMLmNvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobWVhbkxhYmVsKS53aWR0aDtcbiAgICBjb25zdCBwdyA9IHR3ICsgMTQ7XG4gICAgY29uc3QgcGggPSBMLmNvbXBhY3QgPyAxNyA6IDE5O1xuICAgIGNvbnN0IHB4ID0gTWF0aC5tYXgoTC5wbG90TGVmdCwgTWF0aC5taW4oTC5wbG90UmlnaHQgLSBwdywgbWVhblggLSBwdyAvIDIpKTtcbiAgICBjb25zdCBweSA9IHRpcFkgKyB0cmlIICsgMztcblxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcHgsIHB5LCBwdywgcGgsIDUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzQ1MWEwMyc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmVmM2M3JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChtZWFuTGFiZWwsIHB4ICsgcHcgLyAyLCBweSArIHBoIC8gMiArIDAuNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RG90cyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBMOiBDb25zb2xlTGF5b3V0LFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwb3NpdGlvbnMgPSB0aGlzLmdldERvdFNjcmVlblBvc2l0aW9ucyhcbiAgICAgIHN0YXRlLmRvdHMsXG4gICAgICBzdGF0ZS5zdGF0cyxcbiAgICAgIHN0YXRlLmF4aXNNaW4sXG4gICAgICBzdGF0ZS5heGlzTWF4XG4gICAgKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgbGV0IGhpZ2hlc3RPdXRsaWVyOiBEb3RTY3JlZW5Qb3MgfCBudWxsID0gbnVsbDtcblxuICAgIGZvciAoY29uc3QgcG9zIG9mIHBvc2l0aW9ucykge1xuICAgICAgY29uc3QgaXNEcmFnZ2VkID0gc3RhdGUuZHJhZ2dlZERvdElkID09PSBwb3MuaWQ7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzdGF0ZS5ob3ZlcmVkRG90SWQgPT09IHBvcy5pZDtcbiAgICAgIGNvbnN0IHIgPSBMLmRvdFJhZGl1cyArIChpc0RyYWdnZWQgPyAyLjUgOiBpc0hvdmVyZWQgPyAxLjUgOiAwKTtcblxuICAgICAgaWYgKHBvcy5vdXRsaWVyICYmICghaGlnaGVzdE91dGxpZXIgfHwgcG9zLnZhbHVlID4gaGlnaGVzdE91dGxpZXIudmFsdWUpKSB7XG4gICAgICAgIGhpZ2hlc3RPdXRsaWVyID0gcG9zO1xuICAgICAgfVxuXG4gICAgICAvLyBEcm9wIGd1aWRlIGxpbmUgd2hlbiBkcmFnZ2luZyBhIGRvdFxuICAgICAgaWYgKGlzRHJhZ2dlZCB8fCBpc0hvdmVyZWQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcG9zLm91dGxpZXIgPyAncmdiYSgyNTEsIDExMywgMTMzLCAwLjU1KScgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNTUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhwb3MueCwgcG9zLnkgKyByKTtcbiAgICAgICAgY3R4LmxpbmVUbyhwb3MueCwgTC5kb3RBeGlzWSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIH1cblxuICAgICAgLy8gUHVsc2luZyBjb3JhbCBoYWxvIGZvciBvdXRsaWVyIGRvdHNcbiAgICAgIGlmIChwb3Mub3V0bGllcikge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiAocG9zLnNoaWZ0aW5nID8gNyA6IDMuNSkgKyBwb3MuaWQpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByICsgNCArIHB1bHNlICogNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI0NCwgNjMsIDk0LCAkezAuMjIgKyBwdWxzZSAqIDAuMzV9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBIdXJyaWNhbmUgZ3VzdCBjb3VudGRvd24gYXJjIG9uIHNoaWZ0aW5nIGRvdHNcbiAgICAgICAgaWYgKHBvcy5zaGlmdGluZyAmJiBzdGF0ZS5odXJyaWNhbmVBY3RpdmUpIHtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhcbiAgICAgICAgICAgIHBvcy54LFxuICAgICAgICAgICAgcG9zLnksXG4gICAgICAgICAgICByICsgNy41LFxuICAgICAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAgICAgLU1hdGguUEkgLyAyICsgTWF0aC5QSSAqIDIgKiBzdGF0ZS5ndXN0Q291bnRkb3duXG4gICAgICAgICAgKTtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5ndXN0Q291bnRkb3duID4gMC43MiA/ICcjZmJiZjI0JyA6ICdyZ2JhKDI1MSwgMTEzLCAxMzMsIDAuNzUpJztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gRG90IGZpbGxcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBpZiAocG9zLm91dGxpZXIpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzRHJhZ2dlZCA/ICcjZmRhNGFmJyA6ICcjZjQzZjVlJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0RyYWdnZWQgPyAnIzdkZDNmYycgOiAnIzM4YmRmOCc7XG4gICAgICB9XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBTdWJ0bGUgaW5uZXIgc3BlY3VsYXIgaGlnaGxpZ2h0XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBvcy54IC0gciAqIDAuMjgsIHBvcy55IC0gciAqIDAuMjgsIHIgKiAwLjI4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC40NSknO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gQ3Jpc3Agb3V0bGluZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwb3MueCwgcG9zLnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRHJhZ2dlZCB8fCBpc0hvdmVyZWQgPyAnI2Y4ZmFmYycgOiAnIzBmMTcyYSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNEcmFnZ2VkIHx8IGlzSG92ZXJlZCA/IDIuMiA6IDEuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gVmFsdWUgdG9vbHRpcCB3aGVuIGhvdmVyZWQgb3IgZHJhZ2dlZFxuICAgICAgaWYgKGlzRHJhZ2dlZCB8fCBpc0hvdmVyZWQpIHtcbiAgICAgICAgY29uc3QgYmFkZ2UgPSBgJHtNYXRoLnJvdW5kKHBvcy52YWx1ZSl9IG1waGA7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke0wuY29tcGFjdCA/IDEwIDogMTF9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgICAgY29uc3QgYncgPSBjdHgubWVhc3VyZVRleHQoYmFkZ2UpLndpZHRoICsgMTI7XG4gICAgICAgIGNvbnN0IGJoID0gMTg7XG4gICAgICAgIGNvbnN0IGJ4ID0gTWF0aC5tYXgoTC5wbG90TGVmdCwgTWF0aC5taW4oTC5wbG90UmlnaHQgLSBidywgcG9zLnggLSBidyAvIDIpKTtcbiAgICAgICAgY29uc3QgYnkgPSBNYXRoLm1heCg0LCBwb3MueSAtIHIgLSBiaCAtIDYpO1xuICAgICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJ4LCBieSwgYncsIGJoLCA0KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcG9zLm91dGxpZXIgPyAnI2ZiNzE4NScgOiAnIzM4YmRmOCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoYmFkZ2UsIGJ4ICsgYncgLyAyLCBieSArIGJoIC8gMiArIDAuNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2FsbG91dCBwaWxsIGFib3ZlIHRoZSBwcmltYXJ5IGNvcmFsIG91dGxpZXIgd2hlbiBub3QgYmVpbmcgZHJhZ2dlZFxuICAgIGlmIChoaWdoZXN0T3V0bGllciAmJiBzdGF0ZS5kcmFnZ2VkRG90SWQgIT09IGhpZ2hlc3RPdXRsaWVyLmlkKSB7XG4gICAgICBjb25zdCB0YWcgPSBoaWdoZXN0T3V0bGllci5zaGlmdGluZyA/ICdIVVJSSUNBTkUgT1VUTElFUicgOiAnT1VUTElFUic7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtMLmNvbXBhY3QgPyA5IDogMTB9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHRhZykud2lkdGggKyAxMjtcbiAgICAgIGNvbnN0IHRoID0gMTY7XG4gICAgICBjb25zdCB0eCA9IE1hdGgubWF4KEwucGxvdExlZnQsIE1hdGgubWluKEwucGxvdFJpZ2h0IC0gdHcsIGhpZ2hlc3RPdXRsaWVyLnggLSB0dyAvIDIpKTtcbiAgICAgIGNvbnN0IHR5ID0gTWF0aC5tYXgoTC5kb3RUb3BZICsgMTIsIGhpZ2hlc3RPdXRsaWVyLnkgLSBMLmRvdFJhZGl1cyAtIDI0KTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgdHgsIHR5LCB0dywgdGgsIDQpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEzNiwgMTksIDU1LCAwLjkpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiNzE4NSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZTRlNic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQodGFnLCB0eCArIHR3IC8gMiwgdHkgKyB0aCAvIDIgKyAwLjUpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCb3hQbG90VHJhY2soXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgTDogQ29uc29sZUxheW91dCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBoYW5kbGVzLCBheGlzTWluLCBheGlzTWF4LCBoYW5kbGVFcnJvcnMsIGxvY2tTd2VlcCwgbW9kZSwgc2FuZGJveEF1dG9TeW5jIH0gPSBzdGF0ZTtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gUmVjZXNzZWQgc2xhdGUgY29uc29sZSBwYW5lbFxuICAgIGNvbnN0IHBhbmVsWCA9IEwucGxvdExlZnQgLSAxNDtcbiAgICBjb25zdCBwYW5lbFcgPSBMLnBsb3RXaWR0aCArIDI4O1xuICAgIGNvbnN0IHBhbmVsSCA9IEwuYm94UGFuZWxCb3R0b20gLSBMLmJveFBhbmVsVG9wO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcGFuZWxYLCBMLmJveFBhbmVsVG9wLCBwYW5lbFcsIHBhbmVsSCwgMTApO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgzMCwgNDEsIDU5LCAwLjg4KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgbG9ja1N3ZWVwID4gMFxuICAgICAgICA/IGByZ2JhKDUyLCAyMTEsIDE1MywgJHswLjQ1ICsgMC41NSAqICgxIC0gbG9ja1N3ZWVwKX0pYFxuICAgICAgICA6IHN0YXRlLmVycm9yRmxhc2ggPiAwXG4gICAgICAgICAgPyBgcmdiYSgyNDQsIDYzLCA5NCwgJHswLjQgKyAwLjU1ICogc3RhdGUuZXJyb3JGbGFzaH0pYFxuICAgICAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSBsb2NrU3dlZXAgPiAwIHx8IHN0YXRlLmVycm9yRmxhc2ggPiAwID8gMiA6IDEuMjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUGFuZWwgaGVhZGVyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNzgpJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtMLmNvbXBhY3QgPyAxMCA6IDExfXB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY29uc3QgdHJhY2tUaXRsZSA9XG4gICAgICBtb2RlID09PSAnc2FuZGJveCcgJiYgc2FuZGJveEF1dG9TeW5jXG4gICAgICAgID8gJ0ZJVkUtTlVNQkVSIFNVTU1BUlkgQk9YIFBMT1QgXHUwMEI3IEFVVE8tU1lOQ0VEIFRPIERPVFMnXG4gICAgICAgIDogJ0ZJVkUtTlVNQkVSIFNVTU1BUlkgQk9YIFBMT1QgXHUwMEI3IERSQUcgSEFORExFUyBUTyBNQVRDSCc7XG4gICAgY3R4LmZpbGxUZXh0KHRyYWNrVGl0bGUsIEwucGxvdExlZnQsIEwuYm94UGFuZWxUb3AgKyAoTC5jb21wYWN0ID8gNSA6IDcpKTtcblxuICAgIC8vIFN1YnRsZSB0cmFjayBjZW50ZXIgcmFpbFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcxLCA4NSwgMTA1LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oTC5wbG90TGVmdCwgTC5ib3hDZW50ZXJZKTtcbiAgICBjdHgubGluZVRvKEwucGxvdFJpZ2h0LCBMLmJveENlbnRlclkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFZlcnRpY2FsIHRpY2sgbWFya3MgYWxvbmcgYm94IHJhaWwgbWF0Y2hpbmcgYXhpc1xuICAgIGZvciAobGV0IHYgPSBheGlzTWluOyB2IDw9IGF4aXNNYXg7IHYgKz0gc3RhdGUudGlja1N0ZXApIHtcbiAgICAgIGNvbnN0IHggPSB0aGlzLnZhbHVlVG9YKHYsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIEwuYm94Q2VudGVyWSAtIDgpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBMLmJveENlbnRlclkgKyA4KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDb29yZGluYXRlcyBvZiB0aGUgNSBoYW5kbGVzXG4gICAgY29uc3QgeE1pbiA9IHRoaXMudmFsdWVUb1goaGFuZGxlcy5taW4sIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgIGNvbnN0IHhRMSA9IHRoaXMudmFsdWVUb1goaGFuZGxlcy5xMSwgYXhpc01pbiwgYXhpc01heCk7XG4gICAgY29uc3QgeE1lZCA9IHRoaXMudmFsdWVUb1goaGFuZGxlcy5tZWQsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgIGNvbnN0IHhRMyA9IHRoaXMudmFsdWVUb1goaGFuZGxlcy5xMywgYXhpc01pbiwgYXhpc01heCk7XG4gICAgY29uc3QgeE1heCA9IHRoaXMudmFsdWVUb1goaGFuZGxlcy5tYXgsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgIGNvbnN0IGhhbGZIID0gTC5ib3hIZWlnaHQgLyAyO1xuXG4gICAgLy8gTGVmdCB3aGlza2VyIChNaW4gLT4gUTEpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlMmU4ZjAnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeE1pbiwgTC5ib3hDZW50ZXJZKTtcbiAgICBjdHgubGluZVRvKHhRMSwgTC5ib3hDZW50ZXJZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBSaWdodCB3aGlza2VyIChRMyAtPiBNYXgpXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeFEzLCBMLmJveENlbnRlclkpO1xuICAgIGN0eC5saW5lVG8oeE1heCwgTC5ib3hDZW50ZXJZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBXaGlza2VyIGVuZGNhcHNcbiAgICBjb25zdCBjYXBIID0gaGFsZkggKiAwLjY1O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjhmYWZjJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHhNaW4sIEwuYm94Q2VudGVyWSAtIGNhcEgpO1xuICAgIGN0eC5saW5lVG8oeE1pbiwgTC5ib3hDZW50ZXJZICsgY2FwSCk7XG4gICAgY3R4Lm1vdmVUbyh4TWF4LCBMLmJveENlbnRlclkgLSBjYXBIKTtcbiAgICBjdHgubGluZVRvKHhNYXgsIEwuYm94Q2VudGVyWSArIGNhcEgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElRUiBCb3ggKFExIC0+IFEzKVxuICAgIGNvbnN0IGJveFcgPSBNYXRoLm1heCgyLCB4UTMgLSB4UTEpO1xuICAgIGN0eC5maWxsU3R5bGUgPVxuICAgICAgbG9ja1N3ZWVwID4gMCA/ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4zNiknIDogJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjIwKSc7XG4gICAgY3R4LmZpbGxSZWN0KHhRMSwgTC5ib3hDZW50ZXJZIC0gaGFsZkgsIGJveFcsIEwuYm94SGVpZ2h0KTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zdHJva2VSZWN0KHhRMSwgTC5ib3hDZW50ZXJZIC0gaGFsZkgsIGJveFcsIEwuYm94SGVpZ2h0KTtcblxuICAgIC8vIE1lZGlhbiBsaW5lIGluc2lkZSBib3hcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeE1lZCwgTC5ib3hDZW50ZXJZIC0gaGFsZkgpO1xuICAgIGN0eC5saW5lVG8oeE1lZCwgTC5ib3hDZW50ZXJZICsgaGFsZkgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExvY2staW4gZW1lcmFsZCBzd2VlcCBlZmZlY3RcbiAgICBpZiAobG9ja1N3ZWVwID4gMCAmJiBsb2NrU3dlZXAgPCAxKSB7XG4gICAgICBjb25zdCBzd2VlcFggPSBMLnBsb3RMZWZ0ICsgTC5wbG90V2lkdGggKiBsb2NrU3dlZXA7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHN3ZWVwWCAtIDUwLCAwLCBzd2VlcFggKyAxMCwgMCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1MiwgMjExLCAxNTMsIDApJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjgsICdyZ2JhKDUyLCAyMTEsIDE1MywgMC40NSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0OCwgMjUwLCAyNTIsIDAuNyknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KEwucGxvdExlZnQsIEwuYm94UGFuZWxUb3AgKyAyLCBMLnBsb3RXaWR0aCwgcGFuZWxIIC0gNCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyB0aGUgNSBkcmFnZ2FibGUgaGFuZGxlcyArIHN0YWdnZXJlZCB2YWx1ZSBwaWxsc1xuICAgIGNvbnN0IGhhbmRsZVBvc2l0aW9ucyA9IHRoaXMuZ2V0SGFuZGxlU2NyZWVuUG9zaXRpb25zKGhhbmRsZXMsIGF4aXNNaW4sIGF4aXNNYXgpO1xuICAgIGZvciAoY29uc3QgaHAgb2YgaGFuZGxlUG9zaXRpb25zKSB7XG4gICAgICBjb25zdCBpc0RyYWdnZWQgPSBzdGF0ZS5kcmFnZ2VkSGFuZGxlID09PSBocC5rZXk7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzdGF0ZS5ob3ZlcmVkSGFuZGxlID09PSBocC5rZXk7XG4gICAgICBjb25zdCBpc0ZvY3VzZWQgPSBzdGF0ZS5mb2N1c2VkSGFuZGxlID09PSBocC5rZXk7XG4gICAgICBjb25zdCBlcnJEaXIgPSBoYW5kbGVFcnJvcnNbaHAua2V5XTtcbiAgICAgIGNvbnN0IGhhc0VyciA9IEJvb2xlYW4oZXJyRGlyKTtcblxuICAgICAgLy8gVmVydGljYWwgYWxpZ25tZW50IGd1aWRlIHVwIHRvIHRoZSBkb3QgcGxvdCB3aGVuIGRyYWdnaW5nIGEgaGFuZGxlXG4gICAgICBpZiAoaXNEcmFnZ2VkKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC41NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGhwLngsIEwuZG90QXhpc1kpO1xuICAgICAgICBjdHgubGluZVRvKGhwLngsIEwuYm94Q2VudGVyWSAtIGhhbGZIKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgfVxuXG4gICAgICAvLyBIYW5kbGUga25vYlxuICAgICAgY29uc3QgciA9IEwuaGFuZGxlUmFkaXVzICsgKGlzRHJhZ2dlZCA/IDIgOiBpc0hvdmVyZWQgfHwgaXNGb2N1c2VkID8gMSA6IDApO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhocC54LCBocC55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBpZiAoaGFzRXJyKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0M2Y1ZSc7XG4gICAgICB9IGVsc2UgaWYgKGhwLmtleSA9PT0gJ21lZCcpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICAgIH0gZWxzZSBpZiAoaHAua2V5ID09PSAncTEnIHx8IGhwLmtleSA9PT0gJ3EzJykge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMzNGQzOTknO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRHJhZ2dlZCB8fCBpc0hvdmVyZWQgfHwgaXNGb2N1c2VkID8gJyNmZmZmZmYnIDogJyMwZjE3MmEnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzRHJhZ2dlZCB8fCBpc0ZvY3VzZWQgPyAyLjUgOiAxLjg7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIElubmVyIGdyaXAgZG90XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGhwLngsIGhwLnksIDIuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFN0YWdnZXJlZCBwaWxsIGxhYmVsczogTUlOLCBNRUQsIE1BWCBhYm92ZTsgUTEsIFEzIGJlbG93XG4gICAgICBjb25zdCBpc1RvcCA9IGhwLmtleSA9PT0gJ21pbicgfHwgaHAua2V5ID09PSAnbWVkJyB8fCBocC5rZXkgPT09ICdtYXgnO1xuICAgICAgY29uc3QgYXJyb3cgPSBlcnJEaXIgPT09ICdoaWdoJyA/ICcgXHUyNUM0JyA6IGVyckRpciA9PT0gJ2xvdycgPyAnIFx1MjVCQScgOiAnJztcbiAgICAgIGNvbnN0IHRleHQgPSBgJHtocC5sYWJlbH0gJHtmb3JtYXRIYWxmKGhwLnZhbHVlKX0ke2Fycm93fWA7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtMLmNvbXBhY3QgPyA5LjUgOiAxMC41fXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dCh0ZXh0KS53aWR0aDtcbiAgICAgIGNvbnN0IHB3ID0gdHcgKyAxMDtcbiAgICAgIGNvbnN0IHBoID0gTC5jb21wYWN0ID8gMTYgOiAxODtcbiAgICAgIGNvbnN0IHB4ID0gTWF0aC5tYXgoTC5wbG90TGVmdCAtIDYsIE1hdGgubWluKEwucGxvdFJpZ2h0ICsgNiAtIHB3LCBocC54IC0gcHcgLyAyKSk7XG4gICAgICBjb25zdCBweSA9IGlzVG9wXG4gICAgICAgID8gTC5ib3hDZW50ZXJZIC0gaGFsZkggLSBwaCAtIChMLmNvbXBhY3QgPyA0IDogNilcbiAgICAgICAgOiBMLmJveENlbnRlclkgKyBoYWxmSCArIChMLmNvbXBhY3QgPyA0IDogNik7XG5cbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcHgsIHB5LCBwdywgcGgsIDQpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGhhc0VyclxuICAgICAgICA/ICdyZ2JhKDEzNiwgMTksIDU1LCAwLjk0KSdcbiAgICAgICAgOiBpc0RyYWdnZWQgfHwgaXNGb2N1c2VkXG4gICAgICAgICAgPyAnIzA2NWY0NidcbiAgICAgICAgICA6ICcjMGYxNzJhJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBoYXNFcnJcbiAgICAgICAgPyAnI2ZiNzE4NSdcbiAgICAgICAgOiBpc0RyYWdnZWQgfHwgaXNIb3ZlcmVkIHx8IGlzRm9jdXNlZFxuICAgICAgICAgID8gJyMzNGQzOTknXG4gICAgICAgICAgOiAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaGFzRXJyIHx8IGlzRHJhZ2dlZCA/IDEuNSA6IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBoYXNFcnIgPyAnI2ZmZTRlNicgOiAnI2Y4ZmFmYyc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQodGV4dCwgcHggKyBwdyAvIDIsIHB5ICsgcGggLyAyICsgMC41KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcmFkaXVzID0gTWF0aC5taW4ociwgdyAvIDIsIGggLyAyKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcmFkaXVzLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcmFkaXVzKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcmFkaXVzKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJhZGl1cyk7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByYWRpdXMpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgU2NlbmFyaW9EZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNDRU5BUklPUzogU2NlbmFyaW9EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnY29hc3RhbC1icmVlemUnLFxuICAgIGluZGV4OiAwLFxuICAgIG5hbWU6ICdDb2FzdGFsIEJyZWV6ZScsXG4gICAgdGFnOiAnQkFTRUxJTkUgXHUwMEI3IFNZTU1FVFJJQycsXG4gICAgYnJpZWY6XG4gICAgICAnU2xpZGUgYW55IGRvdCB0byB3YXRjaCB0aGUgYW1iZXIgTWVhbiBmdWxjcnVtICYgZW1lcmFsZCBNZWRpYW4gbGluZSByZXNwb25kLiBUaGVuIGRyYWcgdGhlIDUgYm94LXBsb3QgaGFuZGxlcyAoTWluLCBRMSwgTWVkLCBRMywgTWF4KSB0byBtYXRjaCB0aGUgZG90cyBhbmQgTG9jayBSZXBvcnQuJyxcbiAgICBoaW50OiAnQ291bnQgOSBkb3RzOiBNZWRpYW4gaXMgdGhlIDV0aCBkb3QgKDE2KS4gUTEgaXMgbWlkcG9pbnQgb2YgbG93ZXIgNCBkb3RzICgxMyksIFEzIG9mIHVwcGVyIDQgZG90cyAoMTkpLicsXG4gICAgYXhpc01pbjogMCxcbiAgICBheGlzTWF4OiAzMCxcbiAgICB0aWNrU3RlcDogNSxcbiAgICBpbml0aWFsRG90czogWzEwLCAxMiwgMTQsIDE0LCAxNiwgMTgsIDE4LCAyMCwgMjJdLFxuICAgIGluaXRpYWxIYW5kbGVzOiB7IG1pbjogNiwgcTE6IDEwLCBtZWQ6IDE1LCBxMzogMjEsIG1heDogMjYgfSxcbiAgICB3aW5kQmFzZVNwZWVkOiAwLjQ1LFxuICB9LFxuICB7XG4gICAgaWQ6ICd2YWxsZXktZ3VzdCcsXG4gICAgaW5kZXg6IDEsXG4gICAgbmFtZTogJ1ZhbGxleSBHdXN0JyxcbiAgICB0YWc6ICdTSU5HTEUgT1VUTElFUicsXG4gICAgYnJpZWY6XG4gICAgICAnQSBzdWRkZW4gNDIgbXBoIGd1c3Qgc3Bpa2VzIHRoZSBzdGF0aW9uIGxvZyEgTm90aWNlIGhvdyB0aGUgY29yYWwgb3V0bGllciBwdWxscyB0aGUgYW1iZXIgTWVhbiBmdWxjcnVtIHJpZ2h0IHdoaWxlIHRoZSBNZWRpYW4gaG9sZHMgc3RlYWR5LiBMb2NrIHRoZSBleGFjdCA1LW51bWJlciBzdW1tYXJ5LicsXG4gICAgaGludDogJ1dpdGggOSByZWFkaW5ncywgTWVkaWFuIHN0YXlzIGF0IDE0IGV2ZW4gd2l0aCB0aGUgNDIgbXBoIG91dGxpZXIuIExvd2VyIDQ6IFs4LDEwLDEyLDEyXSBcdTIxOTIgUTEgPSAxMS4gVXBwZXIgNDogWzE1LDE2LDE4LDQyXSBcdTIxOTIgUTMgPSAxNy4nLFxuICAgIGF4aXNNaW46IDAsXG4gICAgYXhpc01heDogNDUsXG4gICAgdGlja1N0ZXA6IDUsXG4gICAgaW5pdGlhbERvdHM6IFs4LCAxMCwgMTIsIDEyLCAxNCwgMTUsIDE2LCAxOCwgNDJdLFxuICAgIGluaXRpYWxIYW5kbGVzOiB7IG1pbjogNSwgcTE6IDEyLCBtZWQ6IDIwLCBxMzogMjgsIG1heDogMzggfSxcbiAgICB3aW5kQmFzZVNwZWVkOiAwLjcyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtb3VudGFpbi1zcXVhbGwnLFxuICAgIGluZGV4OiAyLFxuICAgIG5hbWU6ICdNb3VudGFpbiBTcXVhbGwnLFxuICAgIHRhZzogJ1JJR0hULVNLRVdFRCBcdTAwQjcgTVVMVEktT1VUTElFUicsXG4gICAgYnJpZWY6XG4gICAgICAnVHdvIGhpZ2gtYWx0aXR1ZGUgc3F1YWxscyAoMzkgJiA0NSBtcGgpIHNrZXcgdGhlIHJpZGdlIGRhdGEuIENvbXBhcmUgdGhlIHdpZGUgdXBwZXIgd2hpc2tlciBhZ2FpbnN0IHRoZSB0aWdodCBJUVIgYm94LCB0aGVuIGFsaWduIGFsbCA1IHF1YXJ0aWxlIGhhbmRsZXMuJyxcbiAgICBoaW50OiAnMTEgZG90czogTWVkaWFuIGlzIHRoZSA2dGggZG90ICgxNikuIExvd2VyIDU6IFsxMCwxMiwxMiwxNCwxNV0gXHUyMTkyIFExID0gMTIuIFVwcGVyIDU6IFsxOCwyMCwyMiwzOSw0NV0gXHUyMTkyIFEzID0gMjIuJyxcbiAgICBheGlzTWluOiAwLFxuICAgIGF4aXNNYXg6IDUwLFxuICAgIHRpY2tTdGVwOiA1LFxuICAgIGluaXRpYWxEb3RzOiBbMTAsIDEyLCAxMiwgMTQsIDE1LCAxNiwgMTgsIDIwLCAyMiwgMzksIDQ1XSxcbiAgICBpbml0aWFsSGFuZGxlczogeyBtaW46IDUsIHExOiAxNSwgbWVkOiAyMiwgcTM6IDMyLCBtYXg6IDQwIH0sXG4gICAgd2luZEJhc2VTcGVlZDogMC45NSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2Vuc29yLW92ZXJsb2FkJyxcbiAgICBpbmRleDogMyxcbiAgICBuYW1lOiAnU2Vuc29yIE92ZXJsb2FkJyxcbiAgICB0YWc6ICdNRUFOIEZVTENSVU0gT0ZGTElORScsXG4gICAgYnJpZWY6XG4gICAgICAnU3Rvcm0gc3RhdGljIGhhcyBrbm9ja2VkIHRoZSBNZWFuIGZ1bGNydW0gc2Vuc29yIG9mZmxpbmUhIFJlbHkgb24gdGhlIHJlc2lzdGFudCBNZWRpYW4gYW5kIG9yZGVyZWQgZG90IGNvdW50cyB0byBsb2NrIHRoZSBtZXRlb3JvbG9naWNhbCBib3ggcGxvdC4nLFxuICAgIGhpbnQ6ICc5IGRvdHM6IE1pbiA9IDE0LCBNYXggPSA0NiwgTWVkaWFuICg1dGgpID0gMjIuIExvd2VyIDQ6IFsxNCwxNiwxOCwyMF0gXHUyMTkyIFExID0gMTcuIFVwcGVyIDQ6IFsyNCwyNiwyOCw0Nl0gXHUyMTkyIFEzID0gMjcuJyxcbiAgICBheGlzTWluOiAwLFxuICAgIGF4aXNNYXg6IDUwLFxuICAgIHRpY2tTdGVwOiA1LFxuICAgIGluaXRpYWxEb3RzOiBbMTQsIDE2LCAxOCwgMjAsIDIyLCAyNCwgMjYsIDI4LCA0Nl0sXG4gICAgaW5pdGlhbEhhbmRsZXM6IHsgbWluOiAxMCwgcTE6IDE4LCBtZWQ6IDI1LCBxMzogMzMsIG1heDogNDIgfSxcbiAgICBvdmVybG9hZDogdHJ1ZSxcbiAgICB3aW5kQmFzZVNwZWVkOiAxLjE1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdodXJyaWNhbmUtZ3VzdHMnLFxuICAgIGluZGV4OiA0LFxuICAgIG5hbWU6ICdIdXJyaWNhbmUgR3VzdHMnLFxuICAgIHRhZzogJ1NFVkVSRSBcdTAwQjcgU0hJRlRJTkcgT1VUTElFUlMnLFxuICAgIGJyaWVmOlxuICAgICAgJ0NhdGVnb3J5LTMgZ3VzdHMgc3VyZ2UgZXZlcnkgZmV3IHNlY29uZHMhIFdhdGNoIHRoZSBjb3JhbCBvdXRsaWVycyBzaGlmdCB0aGUgTWVhbiAmIE1heCB3aGlza2VyIHdoaWxlIFExLCBNZWRpYW4sIGFuZCBRMyBzdGF5IHJvY2stc29saWQuIFRyYWNrIHRoZSBwZWFrIGFuZCBsb2NrIHRoZSByZXBvcnQhJyxcbiAgICBoaW50OiAnMTEgcmVhZGluZ3M6IFExICgxOCksIE1lZGlhbiAoMjEpLCBhbmQgUTMgKDI2KSBzdGF5IHJvY2stc29saWQgd2hpbGUgdGhlIGNvcmFsIGh1cnJpY2FuZSBndXN0cyBzdXJnZSEgTWF0Y2ggTWluICgxNikgYW5kIHRyYWNrIHRoZSBsaXZlIE1heCBndXN0IGJlZm9yZSBjbGlja2luZyBMb2NrLicsXG4gICAgYXhpc01pbjogMCxcbiAgICBheGlzTWF4OiA2MCxcbiAgICB0aWNrU3RlcDogMTAsXG4gICAgaW5pdGlhbERvdHM6IFsxNiwgMTcsIDE4LCAxOSwgMjAsIDIxLCAyMiwgMjQsIDI2LCA0OCwgNTVdLFxuICAgIGluaXRpYWxIYW5kbGVzOiB7IG1pbjogMTAsIHExOiAxOCwgbWVkOiAyNiwgcTM6IDM2LCBtYXg6IDQ2IH0sXG4gICAgaHVycmljYW5lOiB0cnVlLFxuICAgIHNoaWZ0aW5nSW5kaWNlczogWzksIDEwXSxcbiAgICB3aW5kQmFzZVNwZWVkOiAxLjY1LFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBMYWJQcmVzZXQge1xuICBpZDogc3RyaW5nO1xuICBsYWJlbDogc3RyaW5nO1xuICBkb3RzOiBudW1iZXJbXTtcbn1cblxuZXhwb3J0IGNvbnN0IExBQl9QUkVTRVRTOiBMYWJQcmVzZXRbXSA9IFtcbiAge1xuICAgIGlkOiAnc3ltbWV0cmljJyxcbiAgICBsYWJlbDogJ1N5bW1ldHJpYycsXG4gICAgZG90czogWzE1LCAyMCwgMjAsIDI1LCAyNSwgMjUsIDMwLCAzMCwgMzVdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvdXRsaWVyJyxcbiAgICBsYWJlbDogJ0V4dHJlbWUgT3V0bGllcicsXG4gICAgZG90czogWzEyLCAxNCwgMTUsIDE2LCAxNiwgMTgsIDE5LCAyMCwgNTRdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiaW1vZGFsJyxcbiAgICBsYWJlbDogJ1R3byBDbHVzdGVycycsXG4gICAgZG90czogWzEwLCAxMiwgMTIsIDE0LCAyNCwgMzgsIDQwLCA0MCwgNDJdLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeVNvdW5kIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjc1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdvdXRsaWVyX3dpbmRfb2JzX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMjgsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSB0cnVlO1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHsgYmdtOiAnYXNzZXRzL2F1ZGlvL29ic2VydmF0b3J5X2JnbS5tcDMnIH0pO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBsb2FkIGZhaWx1cmUgaW4gcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHhBbmRHYWluKCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IGdhaW46IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBnYWluID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFnYWluIHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBjdHgsIGdhaW4gfTtcbiAgfVxuXG4gIC8qKiBDcmlzcCBtZWNoYW5pY2FsIGRldGVudCBzbmFwIGNsaWNrIHdoZW4gYSBkb3Qgb3IgaGFuZGxlIHNuYXBzIHRvIGEgdGljayAqL1xuICBwbGF5U25hcChub3JtYWxpemVkUG9zID0gMC41KTogdm9pZCB7XG4gICAgY29uc3Qgbm9kZXMgPSB0aGlzLmdldEN0eEFuZEdhaW4oKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGdhaW4gfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFNob3J0IHJlc29uYW50IGNsaWNrIGJvZHlcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY29uc3QgYmFzZUZyZXEgPSA2NDAgKyBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBub3JtYWxpemVkUG9zKSkgKiA0MjA7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzZUZyZXEgKiAxLjQ1LCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShiYXNlRnJlcSAqIDAuNTUsIG5vdyArIDAuMDI4KTtcblxuICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGVudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjQsIG5vdyArIDAuMDAzKTtcbiAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAzNik7XG5cbiAgICBvc2MuY29ubmVjdChlbnYpO1xuICAgIGVudi5jb25uZWN0KGdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDQpO1xuXG4gICAgLy8gQ3Jpc3AgdHJhbnNpZW50IHRpY2tcbiAgICBjb25zdCBjbGlja09zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgY2xpY2tFbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGNsaWNrT3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY2xpY2tPc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDIyMDAsIG5vdyk7XG4gICAgY2xpY2tPc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoOTAwLCBub3cgKyAwLjAxMik7XG4gICAgY2xpY2tFbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgIGNsaWNrRW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wMTUpO1xuICAgIGNsaWNrT3NjLmNvbm5lY3QoY2xpY2tFbnYpO1xuICAgIGNsaWNrRW52LmNvbm5lY3QoZ2Fpbik7XG4gICAgY2xpY2tPc2Muc3RhcnQobm93KTtcbiAgICBjbGlja09zYy5zdG9wKG5vdyArIDAuMDE4KTtcbiAgfVxuXG4gIC8qKiBTb2Z0IHN3aXRjaCBlbmdhZ2Ugd2hlbiBwaWNraW5nIHVwIGEgZG90IG9yIGhhbmRsZSAqL1xuICBwbGF5R3JhYigpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0Q3R4QW5kR2FpbigpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZ2FpbiB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzgwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1NjAsIG5vdyArIDAuMDM1KTtcbiAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBlbnYuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCBub3cgKyAwLjAwNik7XG4gICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNDUpO1xuXG4gICAgb3NjLmNvbm5lY3QoZW52KTtcbiAgICBlbnYuY29ubmVjdChnYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA1KTtcbiAgfVxuXG4gIC8qKiBVSSBidXR0b24gdGFwICovXG4gIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRDdHhBbmRHYWluKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBnYWluIH0gPSBub2RlcztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg3NjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDUyMCwgbm93ICsgMC4wMyk7XG4gICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgbm93KTtcbiAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAzNSk7XG4gICAgb3NjLmNvbm5lY3QoZW52KTtcbiAgICBlbnYuY29ubmVjdChnYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA0KTtcbiAgfVxuXG4gIC8qKiBXYXJtIGFzY2VuZGluZyBkYXRhLWxvY2sgY2hpbWUgd2hlbiBib3ggcGxvdCBtYXRjaGVzIDEwMCUgKi9cbiAgcGxheUxvY2tTdWNjZXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRDdHhBbmRHYWluKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBnYWluIH0gPSBub2RlcztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBmcmVxcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc3RhcnQgPSBub3cgKyBpZHggKiAwLjA3NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCBzdGFydCk7XG4gICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQpO1xuICAgICAgZW52LmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgc3RhcnQgKyAwLjAxNSk7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCArIDAuNDIpO1xuICAgICAgb3NjLmNvbm5lY3QoZW52KTtcbiAgICAgIGVudi5jb25uZWN0KGdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICAgIG9zYy5zdG9wKHN0YXJ0ICsgMC40NSk7XG4gICAgfSk7XG4gIH1cblxuICAvKiogU3VidGxlIGRvdWJsZS1wdWxzZSB0ZWxlbWV0cnkgYWxlcnQgYnV6eiBvbiBtaXNwbGFjZWQgcXVhcnRpbGUgKi9cbiAgcGxheUVycm9yQnV6eigpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0Q3R4QW5kR2FpbigpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZ2FpbiB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgWzAsIDAuMTJdLmZvckVhY2goKG9mZnNldCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIG9mZnNldDtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE2NSwgdCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDEzNSwgdCArIDAuMDkpO1xuXG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNTIwLCB0KTtcblxuICAgICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZW52LmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCB0ICsgMC4wMSk7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xKTtcblxuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGVudik7XG4gICAgICBlbnYuY29ubmVjdChnYWluKTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjExKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBCcmllZiB0ZWxlbWV0cnkgc3RhdGljIGNoaXJwIHdoZW4gaHVycmljYW5lIG91dGxpZXIgc2hpZnRzIG9yIHNlbnNvciBvdmVybG9hZHMgKi9cbiAgcGxheUd1c3RTaGlmdCgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0Q3R4QW5kR2FpbigpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZ2FpbiB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzIwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg2MjAsIG5vdyArIDAuMTEpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MTAsIG5vdyArIDAuMjIpO1xuXG4gICAgZW52LmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZW52LmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgbm93ICsgMC4wNCk7XG4gICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yNCk7XG5cbiAgICBvc2MuY29ubmVjdChlbnYpO1xuICAgIGVudi5jb25uZWN0KGdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMjYpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IE9ic2VydmF0b3J5UmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IExBQl9QUkVTRVRTLCBTQ0VOQVJJT1MgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeVNvdW5kIH0gZnJvbSAnLi9zb3VuZCc7XG5pbXBvcnQge1xuICBjb21wYXJlSGFuZGxlcyxcbiAgY29tcHV0ZVN0YXRzLFxuICBmb3JtYXRTdGF0LFxuICBIQU5ETEVfT1JERVIsXG4gIHJvdW5kSGFsZixcbn0gZnJvbSAnLi9zdGF0cyc7XG5pbXBvcnQgdHlwZSB7XG4gIEJveEhhbmRsZXMsXG4gIERvdFBvaW50LFxuICBHYW1lTW9kZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEhhbmRsZUVycm9yTWFwLFxuICBIYW5kbGVLZXksXG4gIFNhdmVEYXRhLFxuICBTY2VuYXJpb0RlZixcbiAgU2NyZWVuU3RhdGUsXG4gIFN0YXRzU3VtbWFyeSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkQ291bnQ6IDEsXG4gIGNvbXBsZXRlZElkczogW10sXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdEFjY3VyYWN5OiAwLFxufTtcblxuY29uc3QgR1VTVF9JTlRFUlZBTCA9IDUuNTtcblxuY2xhc3MgT3V0bGllcldpbmRPYnNlcnZhdG9yeSB7XG4gIHByaXZhdGUgcmVuZGVyZXI6IE9ic2VydmF0b3J5UmVuZGVyZXI7XG4gIHByaXZhdGUgc291bmQ6IE9ic2VydmF0b3J5U291bmQ7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZUVsOiBIVE1MRWxlbWVudDtcblxuICAvLyBHYW1lIFN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgbW9kZTogR2FtZU1vZGUgPSAnY2FtcGFpZ24nO1xuICBwcml2YXRlIHNjZW5hcmlvSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICAvLyBEYXRhICYgQm94IFBsb3RcbiAgcHJpdmF0ZSBkb3RzOiBEb3RQb2ludFtdID0gW107XG4gIHByaXZhdGUgbmV4dERvdElkID0gMTtcbiAgcHJpdmF0ZSBzdGF0czogU3RhdHNTdW1tYXJ5ID0gY29tcHV0ZVN0YXRzKFtdKTtcbiAgcHJpdmF0ZSBoYW5kbGVzOiBCb3hIYW5kbGVzID0geyBtaW46IDUsIHExOiAxMCwgbWVkOiAxNSwgcTM6IDIwLCBtYXg6IDI1IH07XG4gIHByaXZhdGUgaGFuZGxlRXJyb3JzOiBIYW5kbGVFcnJvck1hcCA9IHt9O1xuICBwcml2YXRlIHNhbmRib3hBdXRvU3luYyA9IHRydWU7XG5cbiAgLy8gU21vb3RoIEFuaW1hdGVkIFZpc3VhbCBWYWx1ZXNcbiAgcHJpdmF0ZSBkaXNwbGF5TWVhbiA9IDE1O1xuICBwcml2YXRlIGRpc3BsYXlNZWRpYW4gPSAxNTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBlcnJvckZsYXNoID0gMDtcbiAgcHJpdmF0ZSBsb2NrU3dlZXAgPSAwO1xuICBwcml2YXRlIGd1c3RUaW1lciA9IDA7XG4gIHByaXZhdGUgZ3VzdFBoYXNlID0gMDtcbiAgcHJpdmF0ZSBvdmVybG9hZEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHNob3dpbmdIaW50ID0gZmFsc2U7XG5cbiAgLy8gSW50ZXJhY3Rpb24gU3RhdGVcbiAgcHJpdmF0ZSBob3ZlcmVkRG90SWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnZWREb3RJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZEhhbmRsZTogSGFuZGxlS2V5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ2dlZEhhbmRsZTogSGFuZGxlS2V5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZm9jdXNlZEhhbmRsZTogSGFuZGxlS2V5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFNuYXBWYWw6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRvYXN0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmFmSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcblxuICAvLyBET00gUmVmZXJlbmNlc1xuICBwcml2YXRlIGVsU2NlbmFyaW9TdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby1zdHJpcCcpITtcbiAgcHJpdmF0ZSBlbFZhbE1lYW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW1lYW4nKSE7XG4gIHByaXZhdGUgZWxWYWxNZWRpYW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW1lZGlhbicpITtcbiAgcHJpdmF0ZSBlbFZhbFJhbmdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1yYW5nZScpITtcbiAgcHJpdmF0ZSBlbFZhbElxciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtaXFyJykhO1xuICBwcml2YXRlIGVsVmFsTWFkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1tYWQnKSE7XG4gIHByaXZhdGUgZWxTY2VuYXJpb1RhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby10YWcnKSE7XG4gIHByaXZhdGUgZWxTY2VuYXJpb01ldGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NlbmFyaW8tbWV0YScpITtcbiAgcHJpdmF0ZSBlbExhYlRvb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi10b29scycpITtcbiAgcHJpdmF0ZSBlbEludGVncml0eUJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnRlZ3JpdHktYm94JykhO1xuICBwcml2YXRlIGVsU2NvcmVQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Njb3JlLXBpbGwnKSE7XG4gIHByaXZhdGUgZWxCcmllZlRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtdGV4dCcpITtcbiAgcHJpdmF0ZSBlbFRvYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0JykhO1xuICBwcml2YXRlIGVsQnRuTGFiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sYWInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blJlc2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuU3VibWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdWJtaXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkF1dG9TeW5jID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hdXRvLXN5bmMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE92ZXJsYXlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXRpdGxlJykhO1xuICBwcml2YXRlIGVsT3ZlcmxheVJlc3VsdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXJlc3VsdCcpITtcbiAgcHJpdmF0ZSBlbFJlc3VsdEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQta2lja2VyJykhO1xuICBwcml2YXRlIGVsUmVzdWx0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhO1xuICBwcml2YXRlIGVsUmVzdWx0RGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtZGVzYycpITtcbiAgcHJpdmF0ZSBlbFJlc3VsdEluc2lnaHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWluc2lnaHQnKSE7XG4gIHByaXZhdGUgZWxCdG5SZXN1bHRQcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bHQtcHJpbWFyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuUmVzdWx0U2Vjb25kYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bHQtc2Vjb25kYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb2JzZXJ2YXRvcnktY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5zdGFnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlJykhO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgT2JzZXJ2YXRvcnlSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5zb3VuZCA9IG5ldyBPYnNlcnZhdG9yeVNvdW5kKCk7XG5cbiAgICB0aGlzLmxvYWRTY2VuYXJpbygwLCBmYWxzZSk7XG4gICAgdGhpcy5iaW5kVUkoKTtcbiAgICB0aGlzLmJpbmRDYW52YXNJbnB1dCgpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuXG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdm9pZCBkb2N1bWVudC5mb250cz8ucmVhZHk/LnRoZW4oKCkgPT4gdGhpcy5yZW5kZXJGcmFtZSgpKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50U2NlbmFyaW8oKTogU2NlbmFyaW9EZWYge1xuICAgIHJldHVybiBTQ0VOQVJJT1NbTWF0aC5tYXgoMCwgTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCAtIDEsIHRoaXMuc2NlbmFyaW9JbmRleCkpXTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QXhpc0JvdW5kcygpOiB7IGF4aXNNaW46IG51bWJlcjsgYXhpc01heDogbnVtYmVyOyB0aWNrU3RlcDogbnVtYmVyIH0ge1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzYW5kYm94Jykge1xuICAgICAgcmV0dXJuIHsgYXhpc01pbjogMCwgYXhpc01heDogNjAsIHRpY2tTdGVwOiAxMCB9O1xuICAgIH1cbiAgICBjb25zdCBzID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcbiAgICByZXR1cm4geyBheGlzTWluOiBzLmF4aXNNaW4sIGF4aXNNYXg6IHMuYXhpc01heCwgdGlja1N0ZXA6IHMudGlja1N0ZXAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ29ic2VydmF0b3J5X3NhdmVfdjEnLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgdW5sb2NrZWRDb3VudDogTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZENvdW50KVxuICAgICAgICAgICAgPyBNYXRoLm1heCgxLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoLCByYXcudW5sb2NrZWRDb3VudCEpKVxuICAgICAgICAgICAgOiAxLFxuICAgICAgICAgIGNvbXBsZXRlZElkczogQXJyYXkuaXNBcnJheShyYXcuY29tcGxldGVkSWRzKSA/IHJhdy5jb21wbGV0ZWRJZHMgOiBbXSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IHJhdy5oaWdoU2NvcmUhIDogMCxcbiAgICAgICAgICBiZXN0QWNjdXJhY3k6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdEFjY3VyYWN5KSA/IHJhdy5iZXN0QWNjdXJhY3khIDogMCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyU2NlbmFyaW9TdHJpcCgpO1xuICAgICAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICAgKCkgPT4gKHtcbiAgICAgICAgICBvYnNlcnZhdG9yeV9zYXZlX3YxOiB7XG4gICAgICAgICAgICAuLi50aGlzLnNhdmVEYXRhLFxuICAgICAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICAgICAgfSxcbiAgICAgICAgfSksXG4gICAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICAgKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHRvIGluLW1lbW9yeSBkZWZhdWx0c1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ29ic2VydmF0b3J5X3NhdmVfdjEnLCB0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFNjZW5hcmlvKGluZGV4OiBudW1iZXIsIHJlc2V0TGl2ZXMgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpb0luZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgY29uc3Qgc2NlbiA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG5cbiAgICBpZiAocmVzZXRMaXZlcykge1xuICAgICAgdGhpcy5saXZlcyA9IDM7XG4gICAgfVxuICAgIHRoaXMuc2hvd2luZ0hpbnQgPSBmYWxzZTtcbiAgICB0aGlzLmhhbmRsZUVycm9ycyA9IHt9O1xuICAgIHRoaXMuZXJyb3JGbGFzaCA9IDA7XG4gICAgdGhpcy5sb2NrU3dlZXAgPSAwO1xuICAgIHRoaXMuZ3VzdFRpbWVyID0gMDtcbiAgICB0aGlzLmd1c3RQaGFzZSA9IDA7XG4gICAgdGhpcy5vdmVybG9hZEFjdGl2ZSA9IEJvb2xlYW4oc2Nlbi5vdmVybG9hZCk7XG5cbiAgICB0aGlzLmRvdHMgPSBzY2VuLmluaXRpYWxEb3RzLm1hcCgodmFsLCBpKSA9PiAoe1xuICAgICAgaWQ6IHRoaXMubmV4dERvdElkKyssXG4gICAgICB2YWx1ZTogdmFsLFxuICAgICAgZGlzcGxheVZhbHVlOiB2YWwsXG4gICAgICBzaGlmdGluZzogQm9vbGVhbihzY2VuLnNoaWZ0aW5nSW5kaWNlcz8uaW5jbHVkZXMoaSkpLFxuICAgICAgYmFzZVZhbHVlOiB2YWwsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5oYW5kbGVzID0geyAuLi5zY2VuLmluaXRpYWxIYW5kbGVzIH07XG4gICAgdGhpcy5yZWNvbXB1dGVTdGF0cyh0cnVlKTtcbiAgICB0aGlzLnVwZGF0ZUhVRCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU2FuZGJveFByZXNldCh2YWx1ZXM6IG51bWJlcltdKTogdm9pZCB7XG4gICAgdGhpcy5kb3RzID0gdmFsdWVzLm1hcCgodikgPT4gKHtcbiAgICAgIGlkOiB0aGlzLm5leHREb3RJZCsrLFxuICAgICAgdmFsdWU6IHYsXG4gICAgICBkaXNwbGF5VmFsdWU6IHYsXG4gICAgfSkpO1xuICAgIHRoaXMuaGFuZGxlRXJyb3JzID0ge307XG4gICAgdGhpcy5yZWNvbXB1dGVTdGF0cyh0cnVlKTtcbiAgICBpZiAodGhpcy5zYW5kYm94QXV0b1N5bmMpIHtcbiAgICAgIHRoaXMuc3luY0hhbmRsZXNUb1N0YXRzKCk7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlSFVEKCk7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVN0YXRzKHNuYXBWaXN1YWxzID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRzID0gY29tcHV0ZVN0YXRzKHRoaXMuZG90cy5tYXAoKGQpID0+IGQudmFsdWUpKTtcbiAgICBpZiAoc25hcFZpc3VhbHMpIHtcbiAgICAgIHRoaXMuZGlzcGxheU1lYW4gPSB0aGlzLnN0YXRzLm1lYW47XG4gICAgICB0aGlzLmRpc3BsYXlNZWRpYW4gPSB0aGlzLnN0YXRzLm1lZGlhbjtcbiAgICB9XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnICYmIHRoaXMuc2FuZGJveEF1dG9TeW5jKSB7XG4gICAgICB0aGlzLnN5bmNIYW5kbGVzVG9TdGF0cygpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVN0YXRCYWRnZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0hhbmRsZXNUb1N0YXRzKCk6IHZvaWQge1xuICAgIHRoaXMuaGFuZGxlcyA9IHtcbiAgICAgIG1pbjogdGhpcy5zdGF0cy5taW4sXG4gICAgICBxMTogdGhpcy5zdGF0cy5xMSxcbiAgICAgIG1lZDogdGhpcy5zdGF0cy5tZWRpYW4sXG4gICAgICBxMzogdGhpcy5zdGF0cy5xMyxcbiAgICAgIG1heDogdGhpcy5zdGF0cy5tYXgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0V2l0aE1vZGUgPSAobW9kZTogR2FtZU1vZGUpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmVsT3ZlcmxheVRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbE92ZXJsYXlSZXN1bHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAobW9kZSA9PT0gJ3NhbmRib3gnKSB7XG4gICAgICAgIHRoaXMub3ZlcmxvYWRBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5sb2FkU2FuZGJveFByZXNldChMQUJfUFJFU0VUU1sxXS5kb3RzKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMubG9hZFNjZW5hcmlvKHRoaXMuc2NlbmFyaW9JbmRleCwgdHJ1ZSk7XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZUhVRCgpO1xuICAgIH07XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc3RhcnRXaXRoTW9kZSgnY2FtcGFpZ24nKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1sYWInKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzdGFydFdpdGhNb2RlKCdzYW5kYm94JykpO1xuXG4gICAgdGhpcy5lbEJ0bkxhYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLnNldE1vZGUodGhpcy5tb2RlID09PSAnY2FtcGFpZ24nID8gJ3NhbmRib3gnIDogJ2NhbXBhaWduJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5lbEJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5IaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2hvd2luZ0hpbnQgPSAhdGhpcy5zaG93aW5nSGludDtcbiAgICAgIHRoaXMudXBkYXRlQnJpZWZUZXh0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuc291bmQuaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnKSB7XG4gICAgICAgIHRoaXMubG9hZFNhbmRib3hQcmVzZXQoTEFCX1BSRVNFVFNbMF0uZG90cyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXgsIGZhbHNlKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdTdGF0aW9uIHJlYWRpbmdzIHJlc2V0JywgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blN1Ym1pdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLnN1Ym1pdFJlcG9ydCgpO1xuICAgIH0pO1xuXG4gICAgLy8gU2FuZGJveCBMYWIgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWRkLWRvdCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5kb3RzLmxlbmd0aCA+PSAxNykge1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnTWF4IDE3IHN0YXRpb24gcmVhZGluZ3MgcmVhY2hlZCcsIHRydWUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCB2YWwgPSBNYXRoLnJvdW5kKHRoaXMuc3RhdHMubWVkaWFuIHx8IDI1KTtcbiAgICAgIHRoaXMuZG90cy5wdXNoKHsgaWQ6IHRoaXMubmV4dERvdElkKyssIHZhbHVlOiB2YWwsIGRpc3BsYXlWYWx1ZTogdmFsIH0pO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5U25hcCh2YWwgLyA2MCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZVN0YXRzKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVtLWRvdCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBpZiAodGhpcy5kb3RzLmxlbmd0aCA8PSA1KSB7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdLZWVwIGF0IGxlYXN0IDUgcmVhZGluZ3MgZm9yIGEgYm94IHBsb3QnLCB0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5kb3RzLnBvcCgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5U25hcCgwLjMpO1xuICAgICAgdGhpcy5yZWNvbXB1dGVTdGF0cyhmYWxzZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFkZC1vdXRsaWVyJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGlmICh0aGlzLmRvdHMubGVuZ3RoID49IDE3KSB7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdNYXggMTcgc3RhdGlvbiByZWFkaW5ncyByZWFjaGVkJywgdHJ1ZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHZhbCA9IDU2O1xuICAgICAgdGhpcy5kb3RzLnB1c2goeyBpZDogdGhpcy5uZXh0RG90SWQrKywgdmFsdWU6IHZhbCwgZGlzcGxheVZhbHVlOiB2YWwgfSk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlHdXN0U2hpZnQoKTtcbiAgICAgIHRoaXMucmVjb21wdXRlU3RhdHMoZmFsc2UpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoJzU2IG1waCBvdXRsaWVyIGluamVjdGVkIFx1MjAxNCB3YXRjaCBNZWFuIHB1bGwhJywgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkF1dG9TeW5jLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2FuZGJveEF1dG9TeW5jID0gIXRoaXMuc2FuZGJveEF1dG9TeW5jO1xuICAgICAgdGhpcy5lbEJ0bkF1dG9TeW5jLnRleHRDb250ZW50ID0gYEF1dG8gQm94OiAke3RoaXMuc2FuZGJveEF1dG9TeW5jID8gJ09OJyA6ICdPRkYnfWA7XG4gICAgICB0aGlzLmVsQnRuQXV0b1N5bmMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zYW5kYm94QXV0b1N5bmMpO1xuICAgICAgaWYgKHRoaXMuc2FuZGJveEF1dG9TeW5jKSB7XG4gICAgICAgIHRoaXMuc3luY0hhbmRsZXNUb1N0YXRzKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlRXJyb3JzID0ge307XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZUhVRCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wcmVzZXQtc3ltJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMubG9hZFNhbmRib3hQcmVzZXQoTEFCX1BSRVNFVFNbMF0uZG90cyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXByZXNldC1vdXQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuc291bmQuaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5sb2FkU2FuZGJveFByZXNldChMQUJfUFJFU0VUU1sxXS5kb3RzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5SZXN1bHRQcmltYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuZWxPdmVybGF5UmVzdWx0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXgsIHRydWUpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjZW5hcmlvSW5kZXggKyAxIDwgU0NFTkFSSU9TLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgdGhpcy5sb2FkU2NlbmFyaW8odGhpcy5zY2VuYXJpb0luZGV4ICsgMSwgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgICAgIHRoaXMubG9hZFNjZW5hcmlvKDAsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blJlc3VsdFNlY29uZGFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmVsT3ZlcmxheVJlc3VsdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5zZXRNb2RlKCdzYW5kYm94Jyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNldE1vZGUobmV4dE1vZGU6IEdhbWVNb2RlKTogdm9pZCB7XG4gICAgdGhpcy5tb2RlID0gbmV4dE1vZGU7XG4gICAgdGhpcy5oYW5kbGVFcnJvcnMgPSB7fTtcbiAgICB0aGlzLnNob3dpbmdIaW50ID0gZmFsc2U7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnKSB7XG4gICAgICB0aGlzLm92ZXJsb2FkQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmxvYWRTYW5kYm94UHJlc2V0KExBQl9QUkVTRVRTWzFdLmRvdHMpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXgsIHRydWUpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZUhVRCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ2FudmFzSW5wdXQoKTogdm9pZCB7XG4gICAgY29uc3QgZ2V0Q2FudmFzUG9pbnQgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB4OiBlLmNsaWVudFggLSByZWN0LmxlZnQsXG4gICAgICAgIHk6IGUuY2xpZW50WSAtIHJlY3QudG9wLFxuICAgICAgfTtcbiAgICB9O1xuXG4gICAgY29uc3QgaGl0VGVzdEhhbmRsZSA9ICh4OiBudW1iZXIsIHk6IG51bWJlciwgaXNUb3VjaDogYm9vbGVhbik6IEhhbmRsZUtleSB8IG51bGwgPT4ge1xuICAgICAgY29uc3QgeyBheGlzTWluLCBheGlzTWF4IH0gPSB0aGlzLmdldEF4aXNCb3VuZHMoKTtcbiAgICAgIGNvbnN0IHBvc2l0aW9ucyA9IHRoaXMucmVuZGVyZXIuZ2V0SGFuZGxlU2NyZWVuUG9zaXRpb25zKHRoaXMuaGFuZGxlcywgYXhpc01pbiwgYXhpc01heCk7XG4gICAgICBjb25zdCBoaXRSID0gaXNUb3VjaCA/IDI2IDogMTk7XG4gICAgICBsZXQgYmVzdDogeyBrZXk6IEhhbmRsZUtleTsgZGlzdDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgICAgIGZvciAoY29uc3QgaHAgb2YgcG9zaXRpb25zKSB7XG4gICAgICAgIGNvbnN0IGR4ID0geCAtIGhwLng7XG4gICAgICAgIGNvbnN0IGR5ID0geSAtIGhwLnk7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICAgIGlmIChkaXN0IDw9IGhpdFIgJiYgKCFiZXN0IHx8IGRpc3QgPCBiZXN0LmRpc3QpKSB7XG4gICAgICAgICAgYmVzdCA9IHsga2V5OiBocC5rZXksIGRpc3QgfTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuIGJlc3QgPyBiZXN0LmtleSA6IG51bGw7XG4gICAgfTtcblxuICAgIGNvbnN0IGhpdFRlc3REb3QgPSAoeDogbnVtYmVyLCB5OiBudW1iZXIsIGlzVG91Y2g6IGJvb2xlYW4pOiBudW1iZXIgfCBudWxsID0+IHtcbiAgICAgIGNvbnN0IHsgYXhpc01pbiwgYXhpc01heCB9ID0gdGhpcy5nZXRBeGlzQm91bmRzKCk7XG4gICAgICBjb25zdCBwb3NpdGlvbnMgPSB0aGlzLnJlbmRlcmVyLmdldERvdFNjcmVlblBvc2l0aW9ucyhcbiAgICAgICAgdGhpcy5kb3RzLFxuICAgICAgICB0aGlzLnN0YXRzLFxuICAgICAgICBheGlzTWluLFxuICAgICAgICBheGlzTWF4XG4gICAgICApO1xuICAgICAgY29uc3QgaGl0UiA9IGlzVG91Y2ggPyAyNCA6IDE2O1xuICAgICAgbGV0IGJlc3Q6IHsgaWQ6IG51bWJlcjsgZGlzdDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgICAgIGZvciAoY29uc3QgZHAgb2YgcG9zaXRpb25zKSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHggLSBkcC54LCB5IC0gZHAueSk7XG4gICAgICAgIGlmIChkaXN0IDw9IGhpdFIgJiYgKCFiZXN0IHx8IGRpc3QgPCBiZXN0LmRpc3QpKSB7XG4gICAgICAgICAgYmVzdCA9IHsgaWQ6IGRwLmlkLCBkaXN0IH07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBiZXN0ID8gYmVzdC5pZCA6IG51bGw7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHZvaWQgdGhpcy5zb3VuZC5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBjb25zdCBwdCA9IGdldENhbnZhc1BvaW50KGUpO1xuICAgICAgY29uc3QgaXNUb3VjaCA9IGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCc7XG5cbiAgICAgIC8vIENoZWNrIGJveC1wbG90IGhhbmRsZXMgZmlyc3QgKHVubGVzcyBzYW5kYm94IGF1dG8tc3luYyBpcyBPTilcbiAgICAgIGNvbnN0IGFsbG93SGFuZGxlRHJhZyA9ICEodGhpcy5tb2RlID09PSAnc2FuZGJveCcgJiYgdGhpcy5zYW5kYm94QXV0b1N5bmMpO1xuICAgICAgaWYgKGFsbG93SGFuZGxlRHJhZykge1xuICAgICAgICBjb25zdCBoS2V5ID0gaGl0VGVzdEhhbmRsZShwdC54LCBwdC55LCBpc1RvdWNoKTtcbiAgICAgICAgaWYgKGhLZXkpIHtcbiAgICAgICAgICB0aGlzLmRyYWdnZWRIYW5kbGUgPSBoS2V5O1xuICAgICAgICAgIHRoaXMuZm9jdXNlZEhhbmRsZSA9IGhLZXk7XG4gICAgICAgICAgdGhpcy5sYXN0U25hcFZhbCA9IHRoaXMuaGFuZGxlc1toS2V5XTtcbiAgICAgICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gJ2dyYWJiaW5nJztcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlHcmFiKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGRhdGEgZG90c1xuICAgICAgY29uc3QgZG90SWQgPSBoaXRUZXN0RG90KHB0LngsIHB0LnksIGlzVG91Y2gpO1xuICAgICAgaWYgKGRvdElkICE9PSBudWxsKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dlZERvdElkID0gZG90SWQ7XG4gICAgICAgIGNvbnN0IGRvdCA9IHRoaXMuZG90cy5maW5kKChkKSA9PiBkLmlkID09PSBkb3RJZCk7XG4gICAgICAgIHRoaXMubGFzdFNuYXBWYWwgPSBkb3QgPyBkb3QudmFsdWUgOiBudWxsO1xuICAgICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9ICdncmFiYmluZyc7XG4gICAgICAgIHRoaXMuc291bmQucGxheUdyYWIoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IHB0ID0gZ2V0Q2FudmFzUG9pbnQoZSk7XG4gICAgICBjb25zdCB7IGF4aXNNaW4sIGF4aXNNYXggfSA9IHRoaXMuZ2V0QXhpc0JvdW5kcygpO1xuXG4gICAgICBpZiAodGhpcy5kcmFnZ2VkSGFuZGxlKSB7XG4gICAgICAgIGNvbnN0IHJhd1ZhbCA9IHRoaXMucmVuZGVyZXIueFRvVmFsdWUocHQueCwgYXhpc01pbiwgYXhpc01heCk7XG4gICAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChheGlzTWluLCBNYXRoLm1pbihheGlzTWF4LCByb3VuZEhhbGYocmF3VmFsKSkpO1xuICAgICAgICB0aGlzLnNldEhhbmRsZUNvbnN0cmFpbmVkKHRoaXMuZHJhZ2dlZEhhbmRsZSwgY2xhbXBlZCk7XG4gICAgICAgIGlmICh0aGlzLmxhc3RTbmFwVmFsICE9PSB0aGlzLmhhbmRsZXNbdGhpcy5kcmFnZ2VkSGFuZGxlXSkge1xuICAgICAgICAgIHRoaXMubGFzdFNuYXBWYWwgPSB0aGlzLmhhbmRsZXNbdGhpcy5kcmFnZ2VkSGFuZGxlXTtcbiAgICAgICAgICBjb25zdCBub3JtID0gKHRoaXMubGFzdFNuYXBWYWwgLSBheGlzTWluKSAvIE1hdGgubWF4KDEsIGF4aXNNYXggLSBheGlzTWluKTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlTbmFwKG5vcm0pO1xuICAgICAgICAgIGRlbGV0ZSB0aGlzLmhhbmRsZUVycm9yc1t0aGlzLmRyYWdnZWRIYW5kbGVdO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuZHJhZ2dlZERvdElkICE9PSBudWxsKSB7XG4gICAgICAgIGNvbnN0IHJhd1ZhbCA9IHRoaXMucmVuZGVyZXIueFRvVmFsdWUocHQueCwgYXhpc01pbiwgYXhpc01heCk7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBNYXRoLm1heChheGlzTWluLCBNYXRoLm1pbihheGlzTWF4LCBNYXRoLnJvdW5kKHJhd1ZhbCkpKTtcbiAgICAgICAgY29uc3QgZG90ID0gdGhpcy5kb3RzLmZpbmQoKGQpID0+IGQuaWQgPT09IHRoaXMuZHJhZ2dlZERvdElkKTtcbiAgICAgICAgaWYgKGRvdCAmJiBkb3QudmFsdWUgIT09IHNuYXBwZWQpIHtcbiAgICAgICAgICBkb3QudmFsdWUgPSBzbmFwcGVkO1xuICAgICAgICAgIGRvdC5kaXNwbGF5VmFsdWUgPSBzbmFwcGVkO1xuICAgICAgICAgIGlmIChkb3Quc2hpZnRpbmcpIHtcbiAgICAgICAgICAgIGRvdC5iYXNlVmFsdWUgPSBzbmFwcGVkO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb25zdCBub3JtID0gKHNuYXBwZWQgLSBheGlzTWluKSAvIE1hdGgubWF4KDEsIGF4aXNNYXggLSBheGlzTWluKTtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlTbmFwKG5vcm0pO1xuICAgICAgICAgIHRoaXMucmVjb21wdXRlU3RhdHMoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gSG92ZXIgc3RhdGVcbiAgICAgIGNvbnN0IGFsbG93SGFuZGxlRHJhZyA9ICEodGhpcy5tb2RlID09PSAnc2FuZGJveCcgJiYgdGhpcy5zYW5kYm94QXV0b1N5bmMpO1xuICAgICAgY29uc3QgaEtleSA9IGFsbG93SGFuZGxlRHJhZyA/IGhpdFRlc3RIYW5kbGUocHQueCwgcHQueSwgZmFsc2UpIDogbnVsbDtcbiAgICAgIHRoaXMuaG92ZXJlZEhhbmRsZSA9IGhLZXk7XG4gICAgICB0aGlzLmhvdmVyZWREb3RJZCA9IGhLZXkgPyBudWxsIDogaGl0VGVzdERvdChwdC54LCBwdC55LCBmYWxzZSk7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPVxuICAgICAgICB0aGlzLmhvdmVyZWRIYW5kbGUgfHwgdGhpcy5ob3ZlcmVkRG90SWQgIT09IG51bGwgPyAnZ3JhYicgOiAnZGVmYXVsdCc7XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmREcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ2dlZEhhbmRsZSB8fCB0aGlzLmRyYWdnZWREb3RJZCAhPT0gbnVsbCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIHRoaXMuY2FudmFzLnJlbGVhc2VQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgIC8vIElnbm9yZSBpZiBhbHJlYWR5IHJlbGVhc2VkXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuZHJhZ2dlZEhhbmRsZSA9IG51bGw7XG4gICAgICB0aGlzLmRyYWdnZWREb3RJZCA9IG51bGw7XG4gICAgICB0aGlzLmxhc3RTbmFwVmFsID0gbnVsbDtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9XG4gICAgICAgIHRoaXMuaG92ZXJlZEhhbmRsZSB8fCB0aGlzLmhvdmVyZWREb3RJZCAhPT0gbnVsbCA/ICdncmFiJyA6ICdkZWZhdWx0JztcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZTogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyAmJiAhZS5yZXBlYXQpIHtcbiAgICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgICAgdGhpcy5zdWJtaXRSZXBvcnQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnVGFiJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGN1cklkeCA9IHRoaXMuZm9jdXNlZEhhbmRsZSA/IEhBTkRMRV9PUkRFUi5pbmRleE9mKHRoaXMuZm9jdXNlZEhhbmRsZSkgOiAtMTtcbiAgICAgICAgY29uc3QgbmV4dElkeCA9IChjdXJJZHggKyAoZS5zaGlmdEtleSA/IC0xIDogMSkgKyBIQU5ETEVfT1JERVIubGVuZ3RoKSAlIEhBTkRMRV9PUkRFUi5sZW5ndGg7XG4gICAgICAgIHRoaXMuZm9jdXNlZEhhbmRsZSA9IEhBTkRMRV9PUkRFUltuZXh0SWR4XTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoXG4gICAgICAgIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdBcnJvd1JpZ2h0JykgJiZcbiAgICAgICAgISh0aGlzLm1vZGUgPT09ICdzYW5kYm94JyAmJiB0aGlzLnNhbmRib3hBdXRvU3luYylcbiAgICAgICkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICghdGhpcy5mb2N1c2VkSGFuZGxlKSB0aGlzLmZvY3VzZWRIYW5kbGUgPSAnbWVkJztcbiAgICAgICAgY29uc3Qgc3RlcCA9IGUuc2hpZnRLZXkgPyAxIDogMC41O1xuICAgICAgICBjb25zdCBkZWx0YSA9IGUua2V5ID09PSAnQXJyb3dSaWdodCcgPyBzdGVwIDogLXN0ZXA7XG4gICAgICAgIGNvbnN0IHsgYXhpc01pbiwgYXhpc01heCB9ID0gdGhpcy5nZXRBeGlzQm91bmRzKCk7XG4gICAgICAgIGNvbnN0IG5leHRWYWwgPSBNYXRoLm1heChcbiAgICAgICAgICBheGlzTWluLFxuICAgICAgICAgIE1hdGgubWluKGF4aXNNYXgsIHJvdW5kSGFsZih0aGlzLmhhbmRsZXNbdGhpcy5mb2N1c2VkSGFuZGxlXSArIGRlbHRhKSlcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5zZXRIYW5kbGVDb25zdHJhaW5lZCh0aGlzLmZvY3VzZWRIYW5kbGUsIG5leHRWYWwpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTbmFwKChuZXh0VmFsIC0gYXhpc01pbikgLyBNYXRoLm1heCgxLCBheGlzTWF4IC0gYXhpc01pbikpO1xuICAgICAgICBkZWxldGUgdGhpcy5oYW5kbGVFcnJvcnNbdGhpcy5mb2N1c2VkSGFuZGxlXTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0SGFuZGxlQ29uc3RyYWluZWQoa2V5OiBIYW5kbGVLZXksIHZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBIQU5ETEVfT1JERVIuaW5kZXhPZihrZXkpO1xuICAgIGNvbnN0IHsgYXhpc01pbiwgYXhpc01heCB9ID0gdGhpcy5nZXRBeGlzQm91bmRzKCk7XG4gICAgY29uc3QgbWluQm91bmQgPSBpZHggPiAwID8gdGhpcy5oYW5kbGVzW0hBTkRMRV9PUkRFUltpZHggLSAxXV0gOiBheGlzTWluO1xuICAgIGNvbnN0IG1heEJvdW5kID0gaWR4IDwgSEFORExFX09SREVSLmxlbmd0aCAtIDEgPyB0aGlzLmhhbmRsZXNbSEFORExFX09SREVSW2lkeCArIDFdXSA6IGF4aXNNYXg7XG4gICAgdGhpcy5oYW5kbGVzW2tleV0gPSBNYXRoLm1heChtaW5Cb3VuZCwgTWF0aC5taW4obWF4Qm91bmQsIHZhbHVlKSk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0UmVwb3J0KCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjaGVjayA9IGNvbXBhcmVIYW5kbGVzKHRoaXMuaGFuZGxlcywgdGhpcy5zdGF0cyk7XG4gICAgaWYgKGNoZWNrLnZhbGlkKSB7XG4gICAgICB0aGlzLmhhbmRsZUVycm9ycyA9IHt9O1xuICAgICAgdGhpcy5sb2NrU3dlZXAgPSAwLjAxO1xuICAgICAgY29uc3QgeyBheGlzTWluLCBheGlzTWF4IH0gPSB0aGlzLmdldEF4aXNCb3VuZHMoKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25Mb2NrUGFydGljbGVzKGF4aXNNaW4sIGF4aXNNYXgsIHRoaXMuaGFuZGxlcyk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlMb2NrU3VjY2VzcygpO1xuXG4gICAgICBpZiAodGhpcy5tb2RlID09PSAnc2FuZGJveCcpIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0V4YWN0IDUtbnVtYmVyIHN1bW1hcnkgbWF0Y2hlZCEnLCBmYWxzZSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzY2VuID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcbiAgICAgIGNvbnN0IGVhcm5lZCA9IDEwMCArIHRoaXMubGl2ZXMgKiA1MCArIHNjZW4uaW5kZXggKiAyNTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgICAgaWYgKCF0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZElkcy5pbmNsdWRlcyhzY2VuLmlkKSkge1xuICAgICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZElkcy5wdXNoKHNjZW4uaWQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NlbmFyaW9JbmRleCArIDIgPiB0aGlzLnNhdmVEYXRhLnVubG9ja2VkQ291bnQpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YS51bmxvY2tlZENvdW50ID0gTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCwgdGhpcy5zY2VuYXJpb0luZGV4ICsgMik7XG4gICAgICB9XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB0aGlzLnVwZGF0ZUhVRCgpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoYFJlcG9ydCBDZXJ0aWZpZWQhICske2Vhcm5lZH0gUFRTYCwgZmFsc2UpO1xuXG4gICAgICAvLyBTaG93IGNvbXBsZXRpb24gbW9kYWwgYWZ0ZXIgYSBjcmlzcCBiZWF0XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMubW9kZSA9PT0gJ2NhbXBhaWduJykge1xuICAgICAgICAgIHRoaXMub3BlbkNsZWFyTW9kYWwoc2NlbiwgZWFybmVkKTtcbiAgICAgICAgfVxuICAgICAgfSwgNjUwKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIE1pc3BsYWNlZCBxdWFydGlsZShzKVxuICAgIHRoaXMuaGFuZGxlRXJyb3JzID0gY2hlY2suZXJyb3JzO1xuICAgIHRoaXMuZXJyb3JGbGFzaCA9IDEuMDtcbiAgICB0aGlzLnNvdW5kLnBsYXlFcnJvckJ1enooKTtcbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKDI1KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgb24gdW5zdXBwb3J0ZWQgYnJvd3NlcnNcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBiYWRLZXlzID0gT2JqZWN0LmtleXMoY2hlY2suZXJyb3JzKVxuICAgICAgLm1hcCgoaykgPT4gay50b1VwcGVyQ2FzZSgpKVxuICAgICAgLmpvaW4oJywgJyk7XG5cbiAgICBpZiAodGhpcy5tb2RlID09PSAnc2FuZGJveCcpIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBBZGp1c3QgaGFuZGxlczogJHtiYWRLZXlzfWAsIHRydWUpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgdGhpcy51cGRhdGVIVUQoKTtcblxuICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMub3BlbkdhbWVPdmVyTW9kYWwoYmFkS2V5cyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBSZXBvcnQgcmVqZWN0ZWQgXHUyMDE0IGNoZWNrICR7YmFkS2V5c30gKCR7dGhpcy5saXZlc30gaW50ZWdyaXR5IGxlZnQpYCwgdHJ1ZSk7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNsZWFyTW9kYWwoc2NlbjogU2NlbmFyaW9EZWYsIGVhcm5lZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNGaW5hbCA9IHRoaXMuc2NlbmFyaW9JbmRleCA9PT0gU0NFTkFSSU9TLmxlbmd0aCAtIDE7XG4gICAgdGhpcy5lbFJlc3VsdEtpY2tlci50ZXh0Q29udGVudCA9IGlzRmluYWwgPyAnQUxMIFNUQVRJT05TIENFUlRJRklFRCcgOiAnTUVURU9ST0xPR0lDQUwgUkVQT1JUIExPQ0tFRCc7XG4gICAgdGhpcy5lbFJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gaXNGaW5hbFxuICAgICAgPyAnT2JzZXJ2YXRvcnkgTWFzdGVyeSBDb21wbGV0ZSEnXG4gICAgICA6IGAke3NjZW4ubmFtZX0gQ2VydGlmaWVkYDtcbiAgICB0aGlzLmVsUmVzdWx0RGVzYy50ZXh0Q29udGVudCA9IGlzRmluYWxcbiAgICAgID8gYFlvdSBjYWxpYnJhdGVkIGFsbCA1IHdlYXRoZXIgc3RhdGlvbnMgd2l0aCBhIHRvdGFsIHNjb3JlIG9mICR7dGhpcy5zY29yZX0gUFRTLiBPcGVuIFNhbmRib3ggTGFiIGFueXRpbWUgdG8gZXhwbG9yZSBjdXN0b20gZGlzdHJpYnV0aW9ucy5gXG4gICAgICA6IGBCb3ggcGxvdCBsb2NrZWQgd2l0aCBleGFjdCBmaXZlLW51bWJlciBzdW1tYXJ5ICgke3RoaXMuc3RhdHMubWlufSwgJHt0aGlzLnN0YXRzLnExfSwgJHt0aGlzLnN0YXRzLm1lZGlhbn0sICR7dGhpcy5zdGF0cy5xM30sICR7dGhpcy5zdGF0cy5tYXh9KS4gRWFybmVkICske2Vhcm5lZH0gUFRTLmA7XG5cbiAgICBjb25zdCBwdWxsID0gdGhpcy5zdGF0cy5tZWFuIC0gdGhpcy5zdGF0cy5tZWRpYW47XG4gICAgY29uc3QgcHVsbFNpZ24gPSBwdWxsID49IDAgPyAnKycgOiAnJztcbiAgICB0aGlzLmVsUmVzdWx0SW5zaWdodC50ZXh0Q29udGVudCA9XG4gICAgICBNYXRoLmFicyhwdWxsKSA+PSAwLjRcbiAgICAgICAgPyBgRGF0YSBJbnNpZ2h0OiBPdXRsaWVycyBwdWxsZWQgdGhlIE1lYW4gKCR7dGhpcy5zdGF0cy5tZWFuLnRvRml4ZWQoMSl9IG1waCkgJHtwdWxsU2lnbn0ke3B1bGwudG9GaXhlZCgxKX0gbXBoIGF3YXkgZnJvbSB0aGUgcmVzaXN0YW50IE1lZGlhbiAoJHtmb3JtYXRTdGF0KHRoaXMuc3RhdHMubWVkaWFuLCAxKX0gbXBoKS4gSVFSID0gJHtmb3JtYXRTdGF0KHRoaXMuc3RhdHMuaXFyLCAxKX0gbXBoLmBcbiAgICAgICAgOiBgRGF0YSBJbnNpZ2h0OiBJbiBhIHN5bW1ldHJpYyBkaXN0cmlidXRpb24sIE1lYW4gKCR7dGhpcy5zdGF0cy5tZWFuLnRvRml4ZWQoMSl9IG1waCkgYW5kIE1lZGlhbiAoJHtmb3JtYXRTdGF0KHRoaXMuc3RhdHMubWVkaWFuLCAxKX0gbXBoKSBhbGlnbiBjbG9zZWx5LiBJUVIgPSAke2Zvcm1hdFN0YXQodGhpcy5zdGF0cy5pcXIsIDEpfSBtcGguYDtcblxuICAgIHRoaXMuZWxCdG5SZXN1bHRQcmltYXJ5LnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdQbGF5IENhbXBhaWduIEFnYWluJyA6ICdOZXh0IFNjZW5hcmlvJztcbiAgICB0aGlzLmVsQnRuUmVzdWx0U2Vjb25kYXJ5LnRleHRDb250ZW50ID0gJ09wZW4gU2FuZGJveCBMYWInO1xuICAgIHRoaXMuZWxPdmVybGF5UmVzdWx0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2FtZU92ZXJNb2RhbChiYWRLZXlzOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmVsUmVzdWx0S2lja2VyLnRleHRDb250ZW50ID0gJ1JFUE9SVCBJTlRFR1JJVFkgREVQTEVURUQnO1xuICAgIHRoaXMuZWxSZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9ICdNZXRlb3JvbG9naWNhbCBSZXBvcnQgRmFpbGVkJztcbiAgICB0aGlzLmVsUmVzdWx0RGVzYy50ZXh0Q29udGVudCA9IGBNaXNwbGFjZWQgcXVhcnRpbGUgbG9ja3MgKCR7YmFkS2V5c30pIGNvbXByb21pc2VkIHRoZSBzdGF0aW9uIGxvZy4gUmVjYWxpYnJhdGUgdGhlIGZpdmUtbnVtYmVyIHN1bW1hcnkgYW5kIHRyeSBhZ2Fpbi5gO1xuICAgIHRoaXMuZWxSZXN1bHRJbnNpZ2h0LnRleHRDb250ZW50ID0gYFRpcDogU29ydCB0aGUgZG90cyBmcm9tIGxlZnQgdG8gcmlnaHQuIE1lZGlhbiBzcGxpdHMgdGhlIGRhdGFzZXQgaW4gaGFsZjsgUTEgYW5kIFEzIGFyZSB0aGUgbWVkaWFucyBvZiB0aGUgbG93ZXIgYW5kIHVwcGVyIGhhbHZlcy5gO1xuICAgIHRoaXMuZWxCdG5SZXN1bHRQcmltYXJ5LnRleHRDb250ZW50ID0gJ1JldHJ5IFN0YXRpb24nO1xuICAgIHRoaXMuZWxCdG5SZXN1bHRTZWNvbmRhcnkudGV4dENvbnRlbnQgPSAnUHJhY3RpY2UgaW4gTGFiJztcbiAgICB0aGlzLmVsT3ZlcmxheVJlc3VsdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1zZzogc3RyaW5nLCBpc0Vycm9yOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5lbFRvYXN0LnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuZWxUb2FzdC5jbGFzc0xpc3QudG9nZ2xlKCdlcnJvcicsIGlzRXJyb3IpO1xuICAgIHRoaXMuZWxUb2FzdC5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmVsVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgIH0sIDI2MDApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIVUQoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJTY2VuYXJpb1N0cmlwKCk7XG4gICAgdGhpcy51cGRhdGVTdGF0QmFkZ2VzKCk7XG4gICAgdGhpcy51cGRhdGVCcmllZlRleHQoKTtcblxuICAgIGNvbnN0IGlzTGFiID0gdGhpcy5tb2RlID09PSAnc2FuZGJveCc7XG4gICAgdGhpcy5lbEJ0bkxhYi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpc0xhYik7XG4gICAgdGhpcy5lbEJ0bkxhYi50ZXh0Q29udGVudCA9IGlzTGFiID8gJ0NhbXBhaWduJyA6ICdMYWIgTW9kZSc7XG4gICAgdGhpcy5lbExhYlRvb2xzLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBpc0xhYik7XG4gICAgdGhpcy5lbFNjZW5hcmlvTWV0YS5zdHlsZS5kaXNwbGF5ID0gaXNMYWIgPyAnbm9uZScgOiAnZmxleCc7XG4gICAgdGhpcy5lbEludGVncml0eUJveC5zdHlsZS5kaXNwbGF5ID0gaXNMYWIgPyAnbm9uZScgOiAnaW5saW5lLWZsZXgnO1xuICAgIHRoaXMuZWxCdG5IaW50LnN0eWxlLmRpc3BsYXkgPSBpc0xhYiA/ICdub25lJyA6ICdpbmxpbmUtZmxleCc7XG4gICAgdGhpcy5lbEJ0blN1Ym1pdC50ZXh0Q29udGVudCA9IGlzTGFiID8gJ0NoZWNrIEJveCBQbG90JyA6ICdMb2NrIFJlcG9ydCc7XG4gICAgdGhpcy5lbEJ0blN1Ym1pdC5kaXNhYmxlZCA9IGlzTGFiICYmIHRoaXMuc2FuZGJveEF1dG9TeW5jO1xuICAgIHRoaXMuZWxCdG5TdWJtaXQuc3R5bGUub3BhY2l0eSA9IGlzTGFiICYmIHRoaXMuc2FuZGJveEF1dG9TeW5jID8gJzAuNDUnIDogJzEnO1xuICAgIHRoaXMuZWxTY29yZVBpbGwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNjb3JlfSBQVFNgO1xuXG4gICAgY29uc3Qgc2NlbiA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgdGhpcy5lbFNjZW5hcmlvVGFnLnRleHRDb250ZW50ID0gc2Nlbi50YWc7XG4gICAgdGhpcy5lbFNjZW5hcmlvVGFnLmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0JywgQm9vbGVhbihzY2VuLm92ZXJsb2FkIHx8IHNjZW4uaHVycmljYW5lKSk7XG5cbiAgICAvLyBJbnRlZ3JpdHkgcGlwc1xuICAgIGNvbnN0IHBpcHMgPSB0aGlzLmVsSW50ZWdyaXR5Qm94LnF1ZXJ5U2VsZWN0b3JBbGwoJy5waXAnKTtcbiAgICBwaXBzLmZvckVhY2goKGVsLCBpZHgpID0+IHtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ2xvc3QnLCBpZHggPj0gdGhpcy5saXZlcyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN0YXRCYWRnZXMoKTogdm9pZCB7XG4gICAgY29uc3QgaGlkZU1lYW4gPSB0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicgJiYgdGhpcy5vdmVybG9hZEFjdGl2ZTtcbiAgICB0aGlzLmVsVmFsTWVhbi50ZXh0Q29udGVudCA9IGhpZGVNZWFuID8gJ09GRkxJTkUnIDogYCR7dGhpcy5zdGF0cy5tZWFuLnRvRml4ZWQoMSl9YDtcbiAgICB0aGlzLmVsVmFsTWVkaWFuLnRleHRDb250ZW50ID0gYCR7Zm9ybWF0U3RhdCh0aGlzLnN0YXRzLm1lZGlhbiwgMSl9YDtcbiAgICB0aGlzLmVsVmFsUmFuZ2UudGV4dENvbnRlbnQgPSBgJHtmb3JtYXRTdGF0KHRoaXMuc3RhdHMucmFuZ2UsIDApfWA7XG4gICAgdGhpcy5lbFZhbElxci50ZXh0Q29udGVudCA9IGAke2Zvcm1hdFN0YXQodGhpcy5zdGF0cy5pcXIsIDEpfWA7XG4gICAgdGhpcy5lbFZhbE1hZC50ZXh0Q29udGVudCA9IGhpZGVNZWFuID8gJy0tLScgOiBgJHt0aGlzLnN0YXRzLm1hZC50b0ZpeGVkKDEpfWA7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJyaWVmVGV4dCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlID09PSAnc2FuZGJveCcpIHtcbiAgICAgIHRoaXMuZWxCcmllZlRleHQuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmc+U2FuZGJveCBMYWI6PC9zdHJvbmc+IERyYWcgZG90cyBmcmVlbHksIGluamVjdCBvdXRsaWVycywgYW5kIHdhdGNoIHRoZSBhbWJlciBNZWFuIGZ1bGNydW0gc2hpZnQgZmFyIG1vcmUgdGhhbiB0aGUgZW1lcmFsZCBNZWRpYW4uJztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2NlbiA9IHRoaXMuZ2V0Q3VycmVudFNjZW5hcmlvKCk7XG4gICAgaWYgKHRoaXMuc2hvd2luZ0hpbnQpIHtcbiAgICAgIHRoaXMuZWxCcmllZlRleHQuaW5uZXJIVE1MID0gYDxzdHJvbmc+QW5hbHlzdCBIaW50Ojwvc3Ryb25nPiAke3NjZW4uaGludH1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsQnJpZWZUZXh0LmlubmVySFRNTCA9IGA8c3Ryb25nPiR7c2Nlbi5uYW1lfTo8L3N0cm9uZz4gJHtzY2VuLmJyaWVmfWA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTY2VuYXJpb1N0cmlwKCk6IHZvaWQge1xuICAgIHRoaXMuZWxTY2VuYXJpb1N0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIFNDRU5BUklPUy5mb3JFYWNoKChzY2VuLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc2Nlbi1waWxsJztcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gaWR4IDwgdGhpcy5zYXZlRGF0YS51bmxvY2tlZENvdW50O1xuICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkSWRzLmluY2x1ZGVzKHNjZW4uaWQpO1xuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2NhbXBhaWduJyAmJiBpZHggPT09IHRoaXMuc2NlbmFyaW9JbmRleCkge1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB9XG4gICAgICBpZiAoZG9uZSkgYnRuLmNsYXNzTGlzdC5hZGQoJ2RvbmUnKTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICAgIGNvbnN0IHNob3J0TmFtZSA9IHNjZW4ubmFtZS5zcGxpdCgnICcpWzBdO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7ZG9uZSA/ICdcdTI3MTMgJyA6IGAke2lkeCArIDF9LiBgfSR7c2hvcnROYW1lfWA7XG4gICAgICBidG4udGl0bGUgPSB1bmxvY2tlZCA/IHNjZW4ubmFtZSA6IGBMb2NrZWQ6IENsZWFyICR7U0NFTkFSSU9TW2lkeCAtIDFdLm5hbWV9IGZpcnN0YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdm9pZCB0aGlzLnNvdW5kLmluaXRBbmRVbmxvY2soKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgICAgICB0aGlzLm1vZGUgPSAnY2FtcGFpZ24nO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgdGhpcy5lbE92ZXJsYXlUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5lbE92ZXJsYXlSZXN1bHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMubG9hZFNjZW5hcmlvKGlkeCwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxTY2VuYXJpb1N0cmlwLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5zdGFnZUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHJlY3Qud2lkdGgsIHJlY3QuaGVpZ2h0KTtcbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0RnJhbWVUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RGcmFtZVRzKSAvIDEwMDApKTtcbiAgICAgIHRoaXMubGFzdEZyYW1lVHMgPSBub3c7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgICAgdGhpcy5yYWZJZCA9IHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuXG4gICAgLy8gU21vb3RobHkgZ2xpZGUgZnVsY3J1bSAmIG1lZGlhbiBkaXZpZGVyXG4gICAgY29uc3QgbGVycFJhdGUgPSBNYXRoLm1pbigxLCBkdCAqIDExKTtcbiAgICB0aGlzLmRpc3BsYXlNZWFuICs9ICh0aGlzLnN0YXRzLm1lYW4gLSB0aGlzLmRpc3BsYXlNZWFuKSAqIGxlcnBSYXRlO1xuICAgIHRoaXMuZGlzcGxheU1lZGlhbiArPSAodGhpcy5zdGF0cy5tZWRpYW4gLSB0aGlzLmRpc3BsYXlNZWRpYW4pICogbGVycFJhdGU7XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kb3RzKSB7XG4gICAgICBkLmRpc3BsYXlWYWx1ZSArPSAoZC52YWx1ZSAtIGQuZGlzcGxheVZhbHVlKSAqIE1hdGgubWluKDEsIGR0ICogMTQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmVycm9yRmxhc2ggPiAwKSB7XG4gICAgICB0aGlzLmVycm9yRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmVycm9yRmxhc2ggLSBkdCAqIDEuOCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmxvY2tTd2VlcCA+IDApIHtcbiAgICAgIHRoaXMubG9ja1N3ZWVwID0gTWF0aC5taW4oMSwgdGhpcy5sb2NrU3dlZXAgKyBkdCAqIDEuNik7XG4gICAgICBpZiAodGhpcy5sb2NrU3dlZXAgPj0gMSkgdGhpcy5sb2NrU3dlZXAgPSAwO1xuICAgIH1cblxuICAgIC8vIEh1cnJpY2FuZSBHdXN0cyBzaGlmdGluZyBvdXRsaWVyc1xuICAgIGNvbnN0IHNjZW4gPSB0aGlzLmdldEN1cnJlbnRTY2VuYXJpbygpO1xuICAgIGNvbnN0IGh1cnJpY2FuZU9uID0gdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicgJiYgQm9vbGVhbihzY2VuLmh1cnJpY2FuZSk7XG4gICAgaWYgKGh1cnJpY2FuZU9uICYmIHRoaXMuZHJhZ2dlZEhhbmRsZSAhPT0gJ21heCcgJiYgdGhpcy5kcmFnZ2VkRG90SWQgPT09IG51bGwpIHtcbiAgICAgIHRoaXMuZ3VzdFRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuZ3VzdFRpbWVyID49IEdVU1RfSU5URVJWQUwpIHtcbiAgICAgICAgdGhpcy5ndXN0VGltZXIgPSAwO1xuICAgICAgICB0aGlzLmd1c3RQaGFzZSA9ICh0aGlzLmd1c3RQaGFzZSArIDEpICUgNDtcbiAgICAgICAgY29uc3QgZGVsdGFzID0gW1xuICAgICAgICAgIFswLCAwXSxcbiAgICAgICAgICBbMiwgNF0sXG4gICAgICAgICAgWy0yLCAtNF0sXG4gICAgICAgICAgWzQsIDJdLFxuICAgICAgICBdO1xuICAgICAgICBjb25zdCBbZDAsIGQxXSA9IGRlbHRhc1t0aGlzLmd1c3RQaGFzZV07XG4gICAgICAgIGxldCBzaGlmdElkeCA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgZG90IG9mIHRoaXMuZG90cykge1xuICAgICAgICAgIGlmIChkb3Quc2hpZnRpbmcgJiYgZG90LmJhc2VWYWx1ZSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICBjb25zdCBkZWx0YSA9IHNoaWZ0SWR4ID09PSAwID8gZDAgOiBkMTtcbiAgICAgICAgICAgIGRvdC52YWx1ZSA9IE1hdGgubWF4KDQwLCBNYXRoLm1pbihzY2VuLmF4aXNNYXgsIGRvdC5iYXNlVmFsdWUgKyBkZWx0YSkpO1xuICAgICAgICAgICAgc2hpZnRJZHgrKztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZWNvbXB1dGVTdGF0cyhmYWxzZSk7XG4gICAgICAgIHRoaXMuc291bmQucGxheUd1c3RTaGlmdCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHdpbmRGYWN0b3IgPVxuICAgICAgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnID8gMC44IDogc2Nlbi53aW5kQmFzZVNwZWVkKSAqXG4gICAgICAoMC43NSArIE1hdGgubWluKDEuNSwgdGhpcy5zdGF0cy5tZWFuIC8gMzIpKTtcbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZUVmZmVjdHMoZHQsIHdpbmRGYWN0b3IpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCB7IGF4aXNNaW4sIGF4aXNNYXgsIHRpY2tTdGVwIH0gPSB0aGlzLmdldEF4aXNCb3VuZHMoKTtcbiAgICBjb25zdCBzY2VuID0gdGhpcy5nZXRDdXJyZW50U2NlbmFyaW8oKTtcbiAgICBjb25zdCBodXJyaWNhbmVBY3RpdmUgPSB0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicgJiYgQm9vbGVhbihzY2VuLmh1cnJpY2FuZSk7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBkb3RzOiB0aGlzLmRvdHMsXG4gICAgICBzdGF0czogdGhpcy5zdGF0cyxcbiAgICAgIGhhbmRsZXM6IHRoaXMuaGFuZGxlcyxcbiAgICAgIGF4aXNNaW4sXG4gICAgICBheGlzTWF4LFxuICAgICAgdGlja1N0ZXAsXG4gICAgICBkaXNwbGF5TWVhbjogdGhpcy5kaXNwbGF5TWVhbixcbiAgICAgIGRpc3BsYXlNZWRpYW46IHRoaXMuZGlzcGxheU1lZGlhbixcbiAgICAgIG92ZXJsb2FkQWN0aXZlOiB0aGlzLm1vZGUgPT09ICdjYW1wYWlnbicgJiYgdGhpcy5vdmVybG9hZEFjdGl2ZSxcbiAgICAgIGh1cnJpY2FuZUFjdGl2ZSxcbiAgICAgIGd1c3RDb3VudGRvd246IGh1cnJpY2FuZUFjdGl2ZSA/IE1hdGgubWluKDEsIHRoaXMuZ3VzdFRpbWVyIC8gR1VTVF9JTlRFUlZBTCkgOiAwLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgc2FuZGJveEF1dG9TeW5jOiB0aGlzLnNhbmRib3hBdXRvU3luYyxcbiAgICAgIGhvdmVyZWREb3RJZDogdGhpcy5ob3ZlcmVkRG90SWQsXG4gICAgICBkcmFnZ2VkRG90SWQ6IHRoaXMuZHJhZ2dlZERvdElkLFxuICAgICAgaG92ZXJlZEhhbmRsZTogdGhpcy5ob3ZlcmVkSGFuZGxlLFxuICAgICAgZHJhZ2dlZEhhbmRsZTogdGhpcy5kcmFnZ2VkSGFuZGxlLFxuICAgICAgZm9jdXNlZEhhbmRsZTogdGhpcy5mb2N1c2VkSGFuZGxlLFxuICAgICAgaGFuZGxlRXJyb3JzOiB0aGlzLmhhbmRsZUVycm9ycyxcbiAgICAgIGVycm9yRmxhc2g6IHRoaXMuZXJyb3JGbGFzaCxcbiAgICAgIGxvY2tTd2VlcDogdGhpcy5sb2NrU3dlZXAsXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICB3aW5kQmFzZVNwZWVkOiBzY2VuLndpbmRCYXNlU3BlZWQsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93R2FtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBzZWxmLnNjcmVlbixcbiAgICAgICAgICBtb2RlOiBzZWxmLm1vZGUsXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IHNlbGYubGl2ZXMsXG4gICAgICAgICAgc2NlbmFyaW9JbmRleDogc2VsZi5zY2VuYXJpb0luZGV4LFxuICAgICAgICAgIHNjZW5hcmlvSWQ6IHNlbGYuZ2V0Q3VycmVudFNjZW5hcmlvKCkuaWQsXG4gICAgICAgICAgdW5sb2NrZWRDb3VudDogc2VsZi5zYXZlRGF0YS51bmxvY2tlZENvdW50LFxuICAgICAgICAgIGNvbXBsZXRlZENvdW50OiBzZWxmLnNhdmVEYXRhLmNvbXBsZXRlZElkcy5sZW5ndGgsXG4gICAgICAgICAgb3ZlcmxvYWRBY3RpdmU6IHNlbGYub3ZlcmxvYWRBY3RpdmUsXG4gICAgICAgICAgc2FuZGJveEF1dG9TeW5jOiBzZWxmLnNhbmRib3hBdXRvU3luYyxcbiAgICAgICAgICBkb3RzOiBzZWxmLmRvdHMubWFwKChkKSA9PiBkLnZhbHVlKSxcbiAgICAgICAgICBoYW5kbGVzOiB7IC4uLnNlbGYuaGFuZGxlcyB9LFxuICAgICAgICAgIHN0YXRzOiB7IC4uLnNlbGYuc3RhdHMgfSxcbiAgICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICAgIHNlbGVjdGVkRG90SWQ6IHNlbGYuZHJhZ2dlZERvdElkLFxuICAgICAgICAgICAgYWN0aXZlSGFuZGxlOiBzZWxmLmRyYWdnZWRIYW5kbGUgPz8gc2VsZi5mb2N1c2VkSGFuZGxlLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RTY2VuYXJpbyhpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIHNlbGYubW9kZSA9ICdjYW1wYWlnbic7XG4gICAgICAgIHNlbGYuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICBzZWxmLmVsT3ZlcmxheVRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICBzZWxmLmVsT3ZlcmxheVJlc3VsdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgc2VsZi5sb2FkU2NlbmFyaW8oaW5kZXgsIHRydWUpO1xuICAgICAgICBzZWxmLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgc2V0TW9kZShtb2RlOiBHYW1lTW9kZSk6IHZvaWQge1xuICAgICAgICBzZWxmLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgc2VsZi5lbE92ZXJsYXlUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgc2VsZi5lbE92ZXJsYXlSZXN1bHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHNlbGYuc2V0TW9kZShtb2RlKTtcbiAgICAgICAgc2VsZi5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHN1Ym1pdFJlcG9ydCgpOiBib29sZWFuIHtcbiAgICAgICAgY29uc3Qgb2sgPSBzZWxmLnN1Ym1pdFJlcG9ydCgpO1xuICAgICAgICBzZWxmLnJlbmRlckZyYW1lKCk7XG4gICAgICAgIHJldHVybiBvaztcbiAgICAgIH0sXG4gICAgICBzZXRIYW5kbGVzKHBhcnRpYWw6IFBhcnRpYWw8Qm94SGFuZGxlcz4pOiB2b2lkIHtcbiAgICAgICAgc2VsZi5oYW5kbGVzID0geyAuLi5zZWxmLmhhbmRsZXMsIC4uLnBhcnRpYWwgfTtcbiAgICAgICAgc2VsZi5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHNuYXBIYW5kbGVzVG9BbnN3ZXIoKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc3luY0hhbmRsZXNUb1N0YXRzKCk7XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5uZXcgT3V0bGllcldpbmRPYnNlcnZhdG9yeSgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFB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
