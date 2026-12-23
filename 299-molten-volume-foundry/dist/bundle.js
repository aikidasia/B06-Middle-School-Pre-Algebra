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

// src/orders.ts
var PI_APPROX = 3.14;
function vesselVolumePi(v) {
  const r = v.radius;
  const h = v.height;
  switch (v.shape) {
    case "cylinder":
      return r * r * h;
    case "cone":
      return r * r * h / 3;
    case "sphere":
      return 4 * r * r * r / 3;
  }
}
function formatNum(n) {
  if (Math.abs(n - Math.round(n)) < 5e-3) {
    return `${Math.round(n)}`;
  }
  const fixed2 = n.toFixed(2);
  return fixed2.endsWith("0") ? n.toFixed(1) : fixed2;
}
function formatVolume(volumePi, mode) {
  if (mode === "pi") {
    const times3 = volumePi * 3;
    if (Math.abs(volumePi - Math.round(volumePi)) < 5e-3) {
      return `${Math.round(volumePi)}\u03C0 cm\xB3`;
    }
    if (Math.abs(times3 - Math.round(times3)) < 0.01) {
      return `${Math.round(times3)}/3 \u03C0 cm\xB3`;
    }
    return `${formatNum(volumePi)}\u03C0 cm\xB3`;
  }
  const dec = volumePi * PI_APPROX;
  return `\u2248 ${formatNum(dec)} cm\xB3`;
}
function shapeDisplayName(shape) {
  switch (shape) {
    case "cylinder":
      return "Cylinder";
    case "cone":
      return "Cone";
    case "sphere":
      return "Sphere";
  }
}
function formatVesselDims(v) {
  if (v.shape === "sphere") {
    return `r=${v.radius} cm`;
  }
  return `r=${v.radius}, h=${v.height} cm`;
}
var CURATED_ORDERS = [
  // Order 1: Discovery Lab — 3 Cones fill 1 equal-height Cylinder
  {
    id: 1,
    kind: "discovery",
    badge: "Discovery Lab",
    title: "3 Cones into 1 Cylinder",
    prompt: "Your crucible holds 3 full cones (r = 3, h = 6 cm). Select the matching-radius cylinder that fills to the exact brim across 3 pours!",
    totalVolumePi: 54,
    // 3 * (1/3 * pi * 3^2 * 6) = 3 * 18pi = 54pi
    pourSteps: 3,
    targetFillRatio: 1,
    sourceLabelPi: "3 Cones (r=3, h=6) = 54\u03C0 cm\xB3",
    sourceLabelDecimal: "3 Cones (r=3, h=6) \u2248 169.56 cm\xB3",
    mathTakeawayPi: "3 \xD7 (\u2153\u03C0\xB73\xB2\xB76) = 3 \xD7 18\u03C0 = 54\u03C0 cm\xB3 = Cylinder (r=3, h=6)!",
    mathTakeawayDecimal: "3 cones (56.52 cm\xB3 each) = 169.56 cm\xB3 = 1 equal-height cylinder!",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 3, height: 4, gridDivisions: 3 },
      { id: "B", label: "B", shape: "cylinder", radius: 3, height: 6, gridDivisions: 3 },
      { id: "C", label: "C", shape: "cylinder", radius: 3, height: 9, gridDivisions: 3 }
    ]
  },
  // Order 2: Discovery Lab — Sphere fills 2/3 of its bounding cylinder
  {
    id: 2,
    kind: "discovery",
    badge: "Discovery Lab",
    title: "Sphere in Bounding Cylinder",
    prompt: "Pour a molten sphere (r = 3 cm) into its bounding cylinder (r = 3, h = 2r = 6 cm) to see what fraction it fills!",
    totalVolumePi: 36,
    // 4/3 * pi * 3^3 = 36pi
    pourSteps: 1,
    targetFillRatio: 2 / 3,
    sourceLabelPi: "1 Sphere (r=3) = 36\u03C0 cm\xB3 \u2192 Target \u2154 Full",
    sourceLabelDecimal: "1 Sphere (r=3) \u2248 113.04 cm\xB3 \u2192 Target \u2154 Full",
    mathTakeawayPi: "Sphere 36\u03C0 \xF7 Bounding Cylinder 54\u03C0 = \u2154! A sphere always fills \u2154 of its bounding cylinder.",
    mathTakeawayDecimal: "113.04 \xF7 169.56 = \u2154! A sphere always fills \u2154 of its bounding cylinder.",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 3, height: 3, gridDivisions: 3 },
      { id: "B", label: "B", shape: "cylinder", radius: 3, height: 6, gridDivisions: 3 },
      { id: "C", label: "C", shape: "cylinder", radius: 3, height: 9, gridDivisions: 3 }
    ]
  },
  // Order 3: Exact Sphere-to-Cylinder Transfer
  {
    id: 3,
    kind: "volume",
    badge: "Sphere \u2192 Cylinder",
    title: "Exact Sphere Cast",
    prompt: "Pour a molten sphere (r = 3 cm) into the cylinder that fills to 100% with zero overflow.",
    totalVolumePi: 36,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Sphere (r=3 cm) \u2192 V = \u2074\u2044\u2083\u03C0r\xB3",
    sourceLabelDecimal: "Sphere (r=3 cm) \u2192 V \u2248 113.04 cm\xB3",
    mathTakeawayPi: "V_sphere = \u2074\u2044\u2083\u03C0(3\xB3) = 36\u03C0 cm\xB3. Cylinder r=3, h=4 gives \u03C0(3\xB2)(4) = 36\u03C0 cm\xB3!",
    mathTakeawayDecimal: "V_sphere \u2248 113.04 cm\xB3 matches Cylinder r=3, h=4 (3.14 \xD7 9 \xD7 4 = 113.04 cm\xB3)!",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 3, height: 3, gridDivisions: 4 },
      { id: "B", label: "B", shape: "cylinder", radius: 3, height: 4, gridDivisions: 4 },
      { id: "C", label: "C", shape: "cylinder", radius: 3, height: 6, gridDivisions: 4 }
    ]
  },
  // Order 4: Cylinder Volume Calculation
  {
    id: 4,
    kind: "volume",
    badge: "Cylinder Volume",
    title: "Amber Column Order",
    prompt: "The crucible contains 48\u03C0 cm\xB3 of molten glaze. Choose the cylinder mold with the exact matching volume.",
    totalVolumePi: 48,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Crucible Volume: 48\u03C0 cm\xB3",
    sourceLabelDecimal: "Crucible Volume: \u2248 150.72 cm\xB3",
    mathTakeawayPi: "V = \u03C0r\xB2h = \u03C0(4\xB2)(3) = 48\u03C0 cm\xB3!",
    mathTakeawayDecimal: "V = 3.14 \xD7 4\xB2 \xD7 3 = 150.72 cm\xB3!",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 2, height: 8, gridDivisions: 4 },
      { id: "B", label: "B", shape: "cylinder", radius: 4, height: 3, gridDivisions: 4 },
      { id: "C", label: "C", shape: "cylinder", radius: 3, height: 6, gridDivisions: 4 },
      { id: "D", label: "D", shape: "cylinder", radius: 4, height: 5, gridDivisions: 4 }
    ]
  },
  // Order 5: Cone Volume Calculation
  {
    id: 5,
    kind: "volume",
    badge: "Cone Volume",
    title: "Kiln Funnel Pour",
    prompt: "Compute the volume of a cone with r = 3 cm and h = 9 cm, then pour it into the exact matching cylinder.",
    totalVolumePi: 27,
    // 1/3 * 9 * 9 = 27pi
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Source Cone: r=3, h=9 cm",
    sourceLabelDecimal: "Source Cone: r=3, h=9 cm",
    mathTakeawayPi: "V_cone = \u2153\u03C0(3\xB2)(9) = 27\u03C0 cm\xB3 = Cylinder (r=3, h=3)!",
    mathTakeawayDecimal: "V_cone = \u2153 \xD7 3.14 \xD7 9 \xD7 9 = 84.78 cm\xB3 = Cylinder (r=3, h=3)!",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 3, height: 2, gridDivisions: 3 },
      { id: "B", label: "B", shape: "cylinder", radius: 3, height: 3, gridDivisions: 3 },
      { id: "C", label: "C", shape: "cylinder", radius: 3, height: 6, gridDivisions: 3 },
      { id: "D", label: "D", shape: "cylinder", radius: 3, height: 9, gridDivisions: 3 }
    ]
  },
  // Order 6: Missing Height (Cylinder)
  {
    id: 6,
    kind: "missing_dim",
    badge: "Find Missing h",
    title: "Tall Vessel Calibration",
    prompt: "A cylinder mold needs radius r = 5 cm to hold exactly 100\u03C0 cm\xB3. Which height h fits without spilling?",
    totalVolumePi: 100,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Target: 100\u03C0 cm\xB3 (r = 5 cm, h = ?)",
    sourceLabelDecimal: "Target: \u2248 314 cm\xB3 (r = 5 cm, h = ?)",
    mathTakeawayPi: "100\u03C0 = \u03C0(5\xB2)h \u2192 100 = 25h \u2192 h = 4 cm!",
    mathTakeawayDecimal: "314 \xF7 (3.14 \xD7 25) = 4 cm!",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 5, height: 2, highlightDim: "h", gridDivisions: 4 },
      { id: "B", label: "B", shape: "cylinder", radius: 5, height: 4, highlightDim: "h", gridDivisions: 4 },
      { id: "C", label: "C", shape: "cylinder", radius: 5, height: 5, highlightDim: "h", gridDivisions: 4 },
      { id: "D", label: "D", shape: "cylinder", radius: 5, height: 8, highlightDim: "h", gridDivisions: 4 }
    ]
  },
  // Order 7: Missing Radius (Cylinder)
  {
    id: 7,
    kind: "missing_dim",
    badge: "Find Missing r",
    title: "Wide Crucible Cast",
    prompt: "Pour 64\u03C0 cm\xB3 into a cylinder of height h = 4 cm. Solve for the exact radius r!",
    totalVolumePi: 64,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Target: 64\u03C0 cm\xB3 (h = 4 cm, r = ?)",
    sourceLabelDecimal: "Target: \u2248 200.96 cm\xB3 (h = 4 cm, r = ?)",
    mathTakeawayPi: "64\u03C0 = \u03C0r\xB2(4) \u2192 r\xB2 = 16 \u2192 r = 4 cm!",
    mathTakeawayDecimal: "200.96 \xF7 (3.14 \xD7 4) = 16 \u2192 r = \u221A16 = 4 cm!",
    candidates: [
      { id: "A", label: "A", shape: "cylinder", radius: 2, height: 4, highlightDim: "r", gridDivisions: 4 },
      { id: "B", label: "B", shape: "cylinder", radius: 3, height: 4, highlightDim: "r", gridDivisions: 4 },
      { id: "C", label: "C", shape: "cylinder", radius: 4, height: 4, highlightDim: "r", gridDivisions: 4 },
      { id: "D", label: "D", shape: "cylinder", radius: 6, height: 4, highlightDim: "r", gridDivisions: 4 }
    ]
  },
  // Order 8: Cone-to-Cone Missing Height
  {
    id: 8,
    kind: "missing_dim",
    badge: "Cone Missing h",
    title: "Spire Mold Tuning",
    prompt: "A cone with radius r = 4 cm must hold exactly 32\u03C0 cm\xB3 of amber glaze. Pick the cone with the right height h!",
    totalVolumePi: 32,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Target: 32\u03C0 cm\xB3 (Cone r = 4, h = ?)",
    sourceLabelDecimal: "Target: \u2248 100.48 cm\xB3 (Cone r = 4, h = ?)",
    mathTakeawayPi: "32\u03C0 = \u2153\u03C0(4\xB2)h \u2192 96 = 16h \u2192 h = 6 cm!",
    mathTakeawayDecimal: "100.48 \xD7 3 \xF7 (3.14 \xD7 16) = 6 cm!",
    candidates: [
      { id: "A", label: "A", shape: "cone", radius: 4, height: 3, highlightDim: "h", gridDivisions: 3 },
      { id: "B", label: "B", shape: "cone", radius: 4, height: 4, highlightDim: "h", gridDivisions: 3 },
      { id: "C", label: "C", shape: "cone", radius: 4, height: 6, highlightDim: "h", gridDivisions: 3 },
      { id: "D", label: "D", shape: "cone", radius: 4, height: 9, highlightDim: "h", gridDivisions: 3 }
    ]
  },
  // Order 9: Mixed Shapes — Match 36π across Sphere, Cone, Cylinder
  {
    id: 9,
    kind: "volume",
    badge: "Mixed Solids",
    title: "Artisan Trio Challenge",
    prompt: "Only one vessel on the bench holds exactly 36\u03C0 cm\xB3. Check each shape formula carefully before pouring!",
    totalVolumePi: 36,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Crucible Volume: 36\u03C0 cm\xB3",
    sourceLabelDecimal: "Crucible Volume: \u2248 113.04 cm\xB3",
    mathTakeawayPi: "Sphere (r=3): \u2074\u2044\u2083\u03C0(27) = 36\u03C0 cm\xB3! (Cone r=3,h=9 is 27\u03C0; Cyl r=2,h=8 is 32\u03C0; Cyl r=4,h=3 is 48\u03C0.)",
    mathTakeawayDecimal: "Sphere (r=3) holds 113.04 cm\xB3 exactly!",
    candidates: [
      { id: "A", label: "A", shape: "cone", radius: 3, height: 9, gridDivisions: 3 },
      { id: "B", label: "B", shape: "cylinder", radius: 2, height: 8, gridDivisions: 4 },
      { id: "C", label: "C", shape: "sphere", radius: 3, height: 6, gridDivisions: 3 },
      { id: "D", label: "D", shape: "cylinder", radius: 4, height: 3, gridDivisions: 4 }
    ]
  },
  // Order 10: Cylinder-to-Cone Conversion (Same Radius, 3× Height!)
  {
    id: 10,
    kind: "volume",
    badge: "Cylinder \u2192 Cone",
    title: "Triple-Height Rule",
    prompt: "Your crucible holds a full cylinder (r = 2, h = 4 cm). Which cone with the same radius r = 2 cm holds the exact same glaze?",
    totalVolumePi: 16,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Cylinder (r=2, h=4) = 16\u03C0 cm\xB3",
    sourceLabelDecimal: "Cylinder (r=2, h=4) \u2248 50.24 cm\xB3",
    mathTakeawayPi: "Same radius? A cone needs 3\xD7 the height! h = 3 \xD7 4 = 12 cm \u2192 \u2153\u03C0(2\xB2)(12) = 16\u03C0 cm\xB3.",
    mathTakeawayDecimal: "Cone (r=2, h=12) holds \u2153 \xD7 3.14 \xD7 4 \xD7 12 = 50.24 cm\xB3!",
    candidates: [
      { id: "A", label: "A", shape: "cone", radius: 2, height: 4, gridDivisions: 3 },
      { id: "B", label: "B", shape: "cone", radius: 2, height: 8, gridDivisions: 3 },
      { id: "C", label: "C", shape: "cone", radius: 2, height: 12, gridDivisions: 3 }
    ]
  },
  // Order 11: Large Sphere to Cone Match
  {
    id: 11,
    kind: "volume",
    badge: "Sphere \u2192 Cone",
    title: "Grand Orb Transfer",
    prompt: "Pour a large sphere of radius r = 6 cm (V = 288\u03C0 cm\xB3) into the matching cone mold.",
    totalVolumePi: 288,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Sphere (r=6) = 288\u03C0 cm\xB3",
    sourceLabelDecimal: "Sphere (r=6) \u2248 904.32 cm\xB3",
    mathTakeawayPi: "V_sphere = \u2074\u2044\u2083\u03C0(6\xB3) = 288\u03C0 cm\xB3. Cone r=6, h=24 gives \u2153\u03C0(36)(24) = 288\u03C0 cm\xB3!",
    mathTakeawayDecimal: "904.32 cm\xB3 matches Cone r=6, h=24 (h = 4r)!",
    candidates: [
      { id: "A", label: "A", shape: "cone", radius: 6, height: 12, gridDivisions: 4 },
      { id: "B", label: "B", shape: "cone", radius: 6, height: 18, gridDivisions: 4 },
      { id: "C", label: "C", shape: "cone", radius: 6, height: 24, gridDivisions: 4 }
    ]
  },
  // Order 12: Master Artisan Final — Missing Radius of a Cone
  {
    id: 12,
    kind: "missing_dim",
    badge: "Master Order",
    title: "Master Glassblower Exam",
    prompt: "Final order: Pour 75\u03C0 cm\xB3 into a cone of height h = 9 cm. Find the exact radius r to earn your Master seal!",
    totalVolumePi: 75,
    pourSteps: 1,
    targetFillRatio: 1,
    sourceLabelPi: "Target: 75\u03C0 cm\xB3 (Cone h = 9, r = ?)",
    sourceLabelDecimal: "Target: \u2248 235.5 cm\xB3 (Cone h = 9, r = ?)",
    mathTakeawayPi: "75\u03C0 = \u2153\u03C0r\xB2(9) \u2192 75 = 3r\xB2 \u2192 r\xB2 = 25 \u2192 r = 5 cm!",
    mathTakeawayDecimal: "235.5 = \u2153 \xD7 3.14 \xD7 r\xB2 \xD7 9 \u2192 r\xB2 = 25 \u2192 r = 5 cm!",
    candidates: [
      { id: "A", label: "A", shape: "cone", radius: 3, height: 9, highlightDim: "r", gridDivisions: 3 },
      { id: "B", label: "B", shape: "cone", radius: 4, height: 9, highlightDim: "r", gridDivisions: 3 },
      { id: "C", label: "C", shape: "cone", radius: 5, height: 9, highlightDim: "r", gridDivisions: 3 },
      { id: "D", label: "D", shape: "cone", radius: 6, height: 9, highlightDim: "r", gridDivisions: 3 }
    ]
  }
];
function generateEndlessOrder(orderNum) {
  const shapes = ["cylinder", "cone", "sphere"];
  const pattern = orderNum % 3;
  if (pattern === 0) {
    const r = 2 + orderNum % 4;
    const h = 3 + orderNum * 2 % 6;
    const volPi = r * r * h;
    const wrongHeights = [Math.max(1, h - 2), h + 2, h + 4];
    const heights = [wrongHeights[0], h, wrongHeights[1], wrongHeights[2]].sort((a, b) => a - b);
    const labels = ["A", "B", "C", "D"];
    return {
      id: orderNum,
      kind: "missing_dim",
      badge: `Endless #${orderNum}`,
      title: "Cylinder Calibration",
      prompt: `Crucible holds ${volPi}\u03C0 cm\xB3. Select the cylinder with radius r = ${r} cm that fits cleanly!`,
      totalVolumePi: volPi,
      pourSteps: 1,
      targetFillRatio: 1,
      sourceLabelPi: `Crucible: ${volPi}\u03C0 cm\xB3 (r = ${r}, h = ?)`,
      sourceLabelDecimal: `Crucible: \u2248 ${formatNum(volPi * PI_APPROX)} cm\xB3 (r = ${r}, h = ?)`,
      mathTakeawayPi: `V = \u03C0(${r}\xB2)(${h}) = ${volPi}\u03C0 cm\xB3!`,
      mathTakeawayDecimal: `V \u2248 3.14 \xD7 ${r * r} \xD7 ${h} = ${formatNum(volPi * PI_APPROX)} cm\xB3!`,
      candidates: heights.map((candH, i) => ({
        id: labels[i],
        label: labels[i],
        shape: "cylinder",
        radius: r,
        height: candH,
        highlightDim: "h",
        gridDivisions: 4
      }))
    };
  } else if (pattern === 1) {
    const r = 3 + orderNum % 3;
    const h = 3 * (2 + orderNum % 3);
    const volPi = r * r * h / 3;
    const labels = ["A", "B", "C", "D"];
    const hs = [h - 3, h, h + 3, h + 6];
    return {
      id: orderNum,
      kind: "volume",
      badge: `Endless #${orderNum}`,
      title: "Cone Crucible Pour",
      prompt: `Pour ${volPi}\u03C0 cm\xB3 into the matching cone mold (r = ${r} cm).`,
      totalVolumePi: volPi,
      pourSteps: 1,
      targetFillRatio: 1,
      sourceLabelPi: `Crucible: ${volPi}\u03C0 cm\xB3`,
      sourceLabelDecimal: `Crucible: \u2248 ${formatNum(volPi * PI_APPROX)} cm\xB3`,
      mathTakeawayPi: `V_cone = \u2153\u03C0(${r}\xB2)(${h}) = ${volPi}\u03C0 cm\xB3!`,
      mathTakeawayDecimal: `V_cone \u2248 ${formatNum(volPi * PI_APPROX)} cm\xB3!`,
      candidates: hs.map((candH, i) => ({
        id: labels[i],
        label: labels[i],
        shape: "cone",
        radius: r,
        height: candH,
        gridDivisions: 3
      }))
    };
  } else {
    const r = 3;
    const shape = shapes[orderNum % 2];
    const volPi = 36;
    return {
      id: orderNum,
      kind: "volume",
      badge: `Endless #${orderNum}`,
      title: "Foundry Master Pour",
      prompt: `Select the mold that holds exactly ${volPi}\u03C0 cm\xB3 of molten glaze.`,
      totalVolumePi: volPi,
      pourSteps: 1,
      targetFillRatio: 1,
      sourceLabelPi: `Crucible: ${volPi}\u03C0 cm\xB3`,
      sourceLabelDecimal: `Crucible: \u2248 ${formatNum(volPi * PI_APPROX)} cm\xB3`,
      mathTakeawayPi: shape === "cylinder" ? `Cylinder (r=3, h=4) = \u03C0(9)(4) = 36\u03C0 cm\xB3!` : `Sphere (r=3) = \u2074\u2044\u2083\u03C0(27) = 36\u03C0 cm\xB3!`,
      mathTakeawayDecimal: `Exact match: ${formatNum(volPi * PI_APPROX)} cm\xB3!`,
      candidates: [
        { id: "A", label: "A", shape: "cone", radius: 3, height: 6, gridDivisions: 3 },
        { id: "B", label: "B", shape: shape === "cylinder" ? "cylinder" : "sphere", radius: r, height: shape === "cylinder" ? 4 : 6, gridDivisions: 4 },
        { id: "C", label: "C", shape: "cylinder", radius: 3, height: 6, gridDivisions: 3 }
      ]
    };
  }
}

// src/scene.ts
import * as THREE3 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/BVH.js
import { Box3 as Box33 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/Constants.js
var CENTER = 0;
var AVERAGE = 1;
var SAH = 2;
var CONTAINED = 2;
var PRIMITIVE_INTERSECT_COST = 1.25;
var TRAVERSAL_COST = 1;
var BYTES_PER_NODE = 6 * 4 + 4 + 4;
var UINT32_PER_NODE = BYTES_PER_NODE / 4;
var IS_LEAFNODE_FLAG = 65535;
var LEAFNODE_MASK_32 = IS_LEAFNODE_FLAG << 16;
var FLOAT32_EPSILON = Math.pow(2, -24);
var SKIP_GENERATION = /* @__PURE__ */ Symbol("SKIP_GENERATION");
var DEFAULT_OPTIONS = {
  strategy: CENTER,
  maxDepth: 40,
  targetLeafSize: 10,
  useSharedArrayBuffer: false,
  setBoundingBox: true,
  onProgress: null,
  indirect: false,
  verbose: true,
  range: null,
  [SKIP_GENERATION]: false
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ArrayBoxUtilities.js
function arrayToBox(nodeIndex32, array, target) {
  target.min.x = array[nodeIndex32];
  target.min.y = array[nodeIndex32 + 1];
  target.min.z = array[nodeIndex32 + 2];
  target.max.x = array[nodeIndex32 + 3];
  target.max.y = array[nodeIndex32 + 4];
  target.max.z = array[nodeIndex32 + 5];
  return target;
}
function getLongestEdgeIndex(bounds) {
  let splitDimIdx = -1;
  let splitDist = -Infinity;
  for (let i = 0; i < 3; i++) {
    const dist = bounds[i + 3] - bounds[i];
    if (dist > splitDist) {
      splitDist = dist;
      splitDimIdx = i;
    }
  }
  return splitDimIdx;
}
function expandByPrimitiveBounds(startIndex, primitiveBounds, bounds) {
  for (let d = 0; d < 3; d++) {
    const tCenter = primitiveBounds[startIndex + 2 * d];
    const tHalf = primitiveBounds[startIndex + 2 * d + 1];
    const tMin = tCenter - tHalf;
    const tMax = tCenter + tHalf;
    if (tMin < bounds[d]) {
      bounds[d] = tMin;
    }
    if (tMax > bounds[d + 3]) {
      bounds[d + 3] = tMax;
    }
  }
}
function computeSurfaceArea(bounds) {
  const d0 = bounds[3] - bounds[0];
  const d1 = bounds[4] - bounds[1];
  const d2 = bounds[5] - bounds[2];
  return 2 * (d0 * d1 + d1 * d2 + d2 * d0);
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/nodeBufferUtils.js
function IS_LEAF(n16, uint16Array) {
  return uint16Array[n16 + 15] === IS_LEAFNODE_FLAG;
}
function OFFSET(n32, uint32Array) {
  return uint32Array[n32 + 6];
}
function COUNT(n16, uint16Array) {
  return uint16Array[n16 + 14];
}
function LEFT_NODE(n32) {
  return n32 + UINT32_PER_NODE;
}
function RIGHT_NODE(n32, uint32Array) {
  const relativeOffset = uint32Array[n32 + 6];
  return n32 + relativeOffset * UINT32_PER_NODE;
}
function SPLIT_AXIS(n32, uint32Array) {
  return uint32Array[n32 + 7];
}
function BOUNDING_DATA_INDEX(n32) {
  return n32;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/computeBoundsUtils.js
function getBounds(primitiveBounds, offset, count, target, centroidTarget) {
  let minx = Infinity;
  let miny = Infinity;
  let minz = Infinity;
  let maxx = -Infinity;
  let maxy = -Infinity;
  let maxz = -Infinity;
  let cminx = Infinity;
  let cminy = Infinity;
  let cminz = Infinity;
  let cmaxx = -Infinity;
  let cmaxy = -Infinity;
  let cmaxz = -Infinity;
  const boundsOffset = primitiveBounds.offset || 0;
  for (let i = (offset - boundsOffset) * 6, end = (offset + count - boundsOffset) * 6; i < end; i += 6) {
    const cx = primitiveBounds[i + 0];
    const hx = primitiveBounds[i + 1];
    const lx = cx - hx;
    const rx = cx + hx;
    if (lx < minx) minx = lx;
    if (rx > maxx) maxx = rx;
    if (cx < cminx) cminx = cx;
    if (cx > cmaxx) cmaxx = cx;
    const cy = primitiveBounds[i + 2];
    const hy = primitiveBounds[i + 3];
    const ly = cy - hy;
    const ry = cy + hy;
    if (ly < miny) miny = ly;
    if (ry > maxy) maxy = ry;
    if (cy < cminy) cminy = cy;
    if (cy > cmaxy) cmaxy = cy;
    const cz = primitiveBounds[i + 4];
    const hz = primitiveBounds[i + 5];
    const lz = cz - hz;
    const rz = cz + hz;
    if (lz < minz) minz = lz;
    if (rz > maxz) maxz = rz;
    if (cz < cminz) cminz = cz;
    if (cz > cmaxz) cmaxz = cz;
  }
  target[0] = minx;
  target[1] = miny;
  target[2] = minz;
  target[3] = maxx;
  target[4] = maxy;
  target[5] = maxz;
  centroidTarget[0] = cminx;
  centroidTarget[1] = cminy;
  centroidTarget[2] = cminz;
  centroidTarget[3] = cmaxx;
  centroidTarget[4] = cmaxy;
  centroidTarget[5] = cmaxz;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/splitUtils.js
var BIN_COUNT = 8;
var SWEEP_COUNT = 8;
var binCounts = /* @__PURE__ */ new Int32Array(BIN_COUNT);
var binBounds = /* @__PURE__ */ new Float32Array(BIN_COUNT * 6);
var binRightBounds = /* @__PURE__ */ new Float32Array(BIN_COUNT * 6);
var leftBounds = /* @__PURE__ */ new Float32Array(6);
var rightBounds = /* @__PURE__ */ new Float32Array(6);
var sweepOrder = /* @__PURE__ */ new Int32Array(SWEEP_COUNT);
var sweepRightBounds = /* @__PURE__ */ new Float32Array(SWEEP_COUNT * 6);
function expandBoundsAt(startIndex, primitiveBounds, bounds, offset) {
  for (let d = 0; d < 3; d++) {
    const center = primitiveBounds[startIndex + 2 * d];
    const half = primitiveBounds[startIndex + 2 * d + 1];
    const min = center - half;
    const max = center + half;
    if (min < bounds[offset + d]) bounds[offset + d] = min;
    if (max > bounds[offset + d + 3]) bounds[offset + d + 3] = max;
  }
}
function computeSurfaceAreaAt(array, offset) {
  const d0 = array[offset + 3] - array[offset];
  const d1 = array[offset + 4] - array[offset + 1];
  const d2 = array[offset + 5] - array[offset + 2];
  return 2 * (d0 * d1 + d1 * d2 + d2 * d0);
}
function getOptimalSplit(nodeBoundingData, centroidBoundingData, primitiveBounds, offset, count, strategy) {
  let axis = -1;
  let pos = 0;
  if (strategy === CENTER) {
    axis = getLongestEdgeIndex(centroidBoundingData);
    if (axis !== -1) {
      pos = (centroidBoundingData[axis] + centroidBoundingData[axis + 3]) / 2;
    }
  } else if (strategy === AVERAGE) {
    axis = getLongestEdgeIndex(nodeBoundingData);
    if (axis !== -1) {
      pos = getAverage(primitiveBounds, offset, count, axis);
    }
  } else if (strategy === SAH) {
    const rootSurfaceArea = computeSurfaceArea(nodeBoundingData);
    let bestCost = PRIMITIVE_INTERSECT_COST * count;
    const boundsOffset = primitiveBounds.offset || 0;
    const cStart = (offset - boundsOffset) * 6;
    const cEnd = (offset + count - boundsOffset) * 6;
    for (let a = 0; a < 3; a++) {
      const axisLeft = centroidBoundingData[a];
      const axisRight = centroidBoundingData[a + 3];
      const axisLength = axisRight - axisLeft;
      const binWidth = axisLength / BIN_COUNT;
      if (count < SWEEP_COUNT) {
        for (let i = 0; i < count; i++) {
          const c = cStart + i * 6;
          const center = primitiveBounds[c + 2 * a];
          let j = i;
          while (j > 0 && primitiveBounds[sweepOrder[j - 1] + 2 * a] > center) {
            sweepOrder[j] = sweepOrder[j - 1];
            j--;
          }
          sweepOrder[j] = c;
        }
        for (let d = 0; d < 3; d++) {
          leftBounds[d] = Infinity;
          leftBounds[d + 3] = -Infinity;
          rightBounds[d] = Infinity;
          rightBounds[d + 3] = -Infinity;
        }
        for (let i = count - 1; i >= 0; i--) {
          expandByPrimitiveBounds(sweepOrder[i], primitiveBounds, rightBounds);
          sweepRightBounds.set(rightBounds, i * 6);
        }
        for (let i = 0; i < count - 1; i++) {
          expandByPrimitiveBounds(sweepOrder[i], primitiveBounds, leftBounds);
          const candidate = primitiveBounds[sweepOrder[i + 1] + 2 * a];
          if (primitiveBounds[sweepOrder[i] + 2 * a] === candidate) {
            continue;
          }
          const leftCount = i + 1;
          const rightCount = count - leftCount;
          const leftProb = computeSurfaceArea(leftBounds) / rootSurfaceArea;
          const rightProb = computeSurfaceAreaAt(sweepRightBounds, leftCount * 6) / rootSurfaceArea;
          const cost = TRAVERSAL_COST + PRIMITIVE_INTERSECT_COST * (leftProb * leftCount + rightProb * rightCount);
          if (cost < bestCost) {
            axis = a;
            bestCost = cost;
            pos = candidate;
          }
        }
      } else {
        for (let i = 0; i < BIN_COUNT; i++) {
          binCounts[i] = 0;
          for (let d = 0; d < 3; d++) {
            binBounds[i * 6 + d] = Infinity;
            binBounds[i * 6 + d + 3] = -Infinity;
          }
        }
        for (let c = cStart; c < cEnd; c += 6) {
          const triCenter = primitiveBounds[c + 2 * a];
          const relativeCenter = triCenter - axisLeft;
          let binIndex = ~~(relativeCenter / binWidth);
          if (binIndex >= BIN_COUNT) binIndex = BIN_COUNT - 1;
          binCounts[binIndex]++;
          expandBoundsAt(c, primitiveBounds, binBounds, binIndex * 6);
        }
        const last = (BIN_COUNT - 1) * 6;
        for (let d = 0; d < 6; d++) {
          binRightBounds[last + d] = binBounds[last + d];
        }
        for (let i = BIN_COUNT - 2; i >= 0; i--) {
          const o = i * 6;
          const next = o + 6;
          for (let d = 0; d < 3; d++) {
            binRightBounds[o + d] = Math.min(binBounds[o + d], binRightBounds[next + d]);
            binRightBounds[o + d + 3] = Math.max(binBounds[o + d + 3], binRightBounds[next + d + 3]);
          }
        }
        let leftCount = 0;
        for (let i = 0; i < BIN_COUNT - 1; i++) {
          const o = i * 6;
          const binCount = binCounts[i];
          if (binCount !== 0) {
            for (let d = 0; d < 3; d++) {
              if (leftCount === 0) {
                leftBounds[d] = binBounds[o + d];
                leftBounds[d + 3] = binBounds[o + d + 3];
              } else {
                leftBounds[d] = Math.min(leftBounds[d], binBounds[o + d]);
                leftBounds[d + 3] = Math.max(leftBounds[d + 3], binBounds[o + d + 3]);
              }
            }
          }
          leftCount += binCount;
          let leftProb = 0;
          let rightProb = 0;
          if (leftCount !== 0) {
            leftProb = computeSurfaceArea(leftBounds) / rootSurfaceArea;
          }
          const rightCount = count - leftCount;
          if (rightCount !== 0) {
            rightProb = computeSurfaceAreaAt(binRightBounds, o + 6) / rootSurfaceArea;
          }
          const cost = TRAVERSAL_COST + PRIMITIVE_INTERSECT_COST * (leftProb * leftCount + rightProb * rightCount);
          if (cost < bestCost) {
            axis = a;
            bestCost = cost;
            pos = axisLeft + binWidth + i * binWidth;
          }
        }
      }
    }
  } else {
    console.warn(`BVH: Invalid build strategy value ${strategy} used.`);
  }
  return { axis, pos };
}
function getAverage(primitiveBounds, offset, count, axis) {
  let avg = 0;
  const boundsOffset = primitiveBounds.offset;
  for (let i = offset, end = offset + count; i < end; i++) {
    avg += primitiveBounds[(i - boundsOffset) * 6 + axis * 2];
  }
  return avg / count;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/sortUtils.js
function partition(buffer, stride, primitiveBounds, offset, count, split) {
  let left = offset;
  let right = offset + count - 1;
  const pos = split.pos;
  const axisOffset = split.axis * 2;
  const boundsOffset = primitiveBounds.offset || 0;
  while (true) {
    while (left <= right && primitiveBounds[(left - boundsOffset) * 6 + axisOffset] < pos) {
      left++;
    }
    while (left <= right && primitiveBounds[(right - boundsOffset) * 6 + axisOffset] >= pos) {
      right--;
    }
    if (left < right) {
      for (let i = 0; i < stride; i++) {
        let t0 = buffer[left * stride + i];
        buffer[left * stride + i] = buffer[right * stride + i];
        buffer[right * stride + i] = t0;
      }
      for (let i = 0; i < 6; i++) {
        const l = left - boundsOffset;
        const r = right - boundsOffset;
        const tb = primitiveBounds[l * 6 + i];
        primitiveBounds[l * 6 + i] = primitiveBounds[r * 6 + i];
        primitiveBounds[r * 6 + i] = tb;
      }
      left++;
      right--;
    } else {
      return left;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/buildTree.js
var MAX_POINTER = Math.pow(2, 32);
var _nodeBounds = /* @__PURE__ */ new Float32Array(6);
var _centroidBounds = /* @__PURE__ */ new Float32Array(6);
function buildTree(bvh, primitiveBounds, offset, count, options, loadRange) {
  const {
    maxDepth,
    verbose,
    targetLeafSize,
    _strictLeafSize = Infinity,
    strategy,
    onProgress,
    useSharedArrayBuffer = false
  } = options;
  const partitionBuffer = bvh.primitiveBuffer;
  const partitionStride = bvh.primitiveBufferStride;
  const BufferConstructor = useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer;
  const buffer = new BufferConstructor(BYTES_PER_NODE * Math.max(1, 2 * Math.ceil(count) - 1));
  const float32Array = new Float32Array(buffer);
  const uint32Array = new Uint32Array(buffer);
  const uint16Array = new Uint16Array(buffer);
  let nodeCount = 0;
  let reachedMaxDepth = false;
  getBounds(primitiveBounds, offset, count, _nodeBounds, _centroidBounds);
  splitNode(offset, count, 0);
  return buffer.slice(0, nodeCount * BYTES_PER_NODE);
  function triggerProgress(primitivesProcessed) {
    if (onProgress) {
      onProgress((primitivesProcessed - loadRange.offset) / loadRange.count);
    }
  }
  function writeLeaf(node32, offset2, count2) {
    const node16 = node32 * 2;
    uint32Array[node32 + 6] = offset2;
    uint16Array[node16 + 14] = count2;
    uint16Array[node16 + 15] = IS_LEAFNODE_FLAG;
    triggerProgress(offset2 + count2);
  }
  function splitNode(offset2, count2, depth) {
    const nodeIndex = nodeCount++;
    const node32 = nodeIndex * UINT32_PER_NODE;
    float32Array.set(_nodeBounds, node32);
    if (!reachedMaxDepth && depth >= maxDepth) {
      reachedMaxDepth = true;
      if (verbose) {
        console.warn(`BVH: Max depth of ${maxDepth} reached when generating BVH. Consider increasing maxDepth.`);
      }
    }
    const mustSplit = count2 > _strictLeafSize;
    if (count2 <= targetLeafSize && !mustSplit || depth >= maxDepth) {
      writeLeaf(node32, offset2, count2);
      return;
    }
    const split = getOptimalSplit(_nodeBounds, _centroidBounds, primitiveBounds, offset2, count2, strategy);
    let splitOffset = split.axis === -1 ? -1 : partition(partitionBuffer, partitionStride, primitiveBounds, offset2, count2, split);
    if (split.axis === -1 || splitOffset === offset2 || splitOffset === offset2 + count2) {
      if (!mustSplit) {
        writeLeaf(node32, offset2, count2);
        return;
      }
      split.axis = Math.max(0, getLongestEdgeIndex(_nodeBounds));
      splitOffset = offset2 + Math.max(1, Math.floor(count2 / 2));
    }
    uint32Array[node32 + 7] = split.axis;
    const leftCount = splitOffset - offset2;
    getBounds(primitiveBounds, offset2, leftCount, _nodeBounds, _centroidBounds);
    splitNode(offset2, leftCount, depth + 1);
    const relativeRightIndex = nodeCount - nodeIndex;
    if (relativeRightIndex > MAX_POINTER) {
      throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");
    }
    uint32Array[node32 + 6] = relativeRightIndex;
    const rightCount = count2 - leftCount;
    getBounds(primitiveBounds, splitOffset, rightCount, _nodeBounds, _centroidBounds);
    splitNode(splitOffset, rightCount, depth + 1);
  }
}
function buildPackedTree(bvh, options) {
  const rootRanges = bvh.getRootRanges(options.range);
  const firstRange = rootRanges[0];
  const lastRange = rootRanges[rootRanges.length - 1];
  const fullRange = {
    offset: firstRange.offset,
    count: lastRange.offset + lastRange.count - firstRange.offset
  };
  const primitiveBounds = new Float32Array(6 * fullRange.count);
  primitiveBounds.offset = fullRange.offset;
  bvh.computePrimitiveBounds(fullRange.offset, fullRange.count, primitiveBounds);
  bvh._roots = rootRanges.map((range) => {
    return buildTree(bvh, primitiveBounds, range.offset, range.count, options, fullRange);
  });
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/shapecast.js
import { Box3 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/PrimitivePool.js
var PrimitivePool = class {
  constructor(getNewPrimitive) {
    this._getNewPrimitive = getNewPrimitive;
    this._primitives = [];
  }
  getPrimitive() {
    const primitives = this._primitives;
    if (primitives.length === 0) {
      return this._getNewPrimitive();
    } else {
      return primitives.pop();
    }
  }
  releasePrimitive(primitive) {
    this._primitives.push(primitive);
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/BufferStack.js
var _BufferStack = class {
  constructor() {
    this.float32Array = null;
    this.uint16Array = null;
    this.uint32Array = null;
    const stack = [];
    let prevBuffer = null;
    this.setBuffer = (buffer) => {
      if (prevBuffer) {
        stack.push(prevBuffer);
      }
      prevBuffer = buffer;
      this.float32Array = new Float32Array(buffer);
      this.uint16Array = new Uint16Array(buffer);
      this.uint32Array = new Uint32Array(buffer);
    };
    this.clearBuffer = () => {
      prevBuffer = null;
      this.float32Array = null;
      this.uint16Array = null;
      this.uint32Array = null;
      if (stack.length !== 0) {
        this.setBuffer(stack.pop());
      }
    };
  }
};
var BufferStack = /* @__PURE__ */ new _BufferStack();

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/shapecast.js
var _box1;
var _box2;
var boxStack = [];
var boxPool = /* @__PURE__ */ new PrimitivePool(() => new Box3());
function shapecast(bvh, root, intersectsBounds, intersectsRange, boundsTraverseOrder, nodeOffset) {
  _box1 = boxPool.getPrimitive();
  _box2 = boxPool.getPrimitive();
  boxStack.push(_box1, _box2);
  BufferStack.setBuffer(bvh._roots[root]);
  const result = shapecastTraverse(0, bvh.geometry, intersectsBounds, intersectsRange, boundsTraverseOrder, nodeOffset);
  BufferStack.clearBuffer();
  boxPool.releasePrimitive(_box1);
  boxPool.releasePrimitive(_box2);
  boxStack.pop();
  boxStack.pop();
  const length = boxStack.length;
  if (length > 0) {
    _box2 = boxStack[length - 1];
    _box1 = boxStack[length - 2];
  }
  return result;
}
function shapecastTraverse(nodeIndex32, geometry, intersectsBoundsFunc, intersectsRangeFunc, nodeScoreFunc = null, nodeIndexOffset = 0, depth = 0) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    arrayToBox(BOUNDING_DATA_INDEX(nodeIndex32), float32Array, _box1);
    return intersectsRangeFunc(offset, count, false, depth, nodeIndexOffset + nodeIndex32 / UINT32_PER_NODE, _box1);
  } else {
    let getLeftOffset = function(nodeIndex322) {
      const { uint16Array: uint16Array2, uint32Array: uint32Array2 } = BufferStack;
      let nodeIndex162 = nodeIndex322 * 2;
      while (!IS_LEAF(nodeIndex162, uint16Array2)) {
        nodeIndex322 = LEFT_NODE(nodeIndex322);
        nodeIndex162 = nodeIndex322 * 2;
      }
      return OFFSET(nodeIndex322, uint32Array2);
    }, getRightEndOffset = function(nodeIndex322) {
      const { uint16Array: uint16Array2, uint32Array: uint32Array2 } = BufferStack;
      let nodeIndex162 = nodeIndex322 * 2;
      while (!IS_LEAF(nodeIndex162, uint16Array2)) {
        nodeIndex322 = RIGHT_NODE(nodeIndex322, uint32Array2);
        nodeIndex162 = nodeIndex322 * 2;
      }
      return OFFSET(nodeIndex322, uint32Array2) + COUNT(nodeIndex162, uint16Array2);
    };
    const left = LEFT_NODE(nodeIndex32);
    const right = RIGHT_NODE(nodeIndex32, uint32Array);
    let c1 = left;
    let c2 = right;
    let score1, score2;
    let box1, box2;
    if (nodeScoreFunc) {
      box1 = _box1;
      box2 = _box2;
      arrayToBox(BOUNDING_DATA_INDEX(c1), float32Array, box1);
      arrayToBox(BOUNDING_DATA_INDEX(c2), float32Array, box2);
      score1 = nodeScoreFunc(box1);
      score2 = nodeScoreFunc(box2);
      if (score2 < score1) {
        c1 = right;
        c2 = left;
        const temp5 = score1;
        score1 = score2;
        score2 = temp5;
        box1 = box2;
      }
    }
    if (!box1) {
      box1 = _box1;
      arrayToBox(BOUNDING_DATA_INDEX(c1), float32Array, box1);
    }
    const isC1Leaf = IS_LEAF(c1 * 2, uint16Array);
    const c1Intersection = intersectsBoundsFunc(box1, isC1Leaf, score1, depth + 1, nodeIndexOffset + c1 / UINT32_PER_NODE);
    let c1StopTraversal;
    if (c1Intersection === CONTAINED) {
      const offset = getLeftOffset(c1);
      const end = getRightEndOffset(c1);
      const count = end - offset;
      c1StopTraversal = intersectsRangeFunc(offset, count, true, depth + 1, nodeIndexOffset + c1 / UINT32_PER_NODE, box1);
    } else {
      c1StopTraversal = c1Intersection && shapecastTraverse(
        c1,
        geometry,
        intersectsBoundsFunc,
        intersectsRangeFunc,
        nodeScoreFunc,
        nodeIndexOffset,
        depth + 1
      );
    }
    if (c1StopTraversal) return true;
    box2 = _box2;
    arrayToBox(BOUNDING_DATA_INDEX(c2), float32Array, box2);
    const isC2Leaf = IS_LEAF(c2 * 2, uint16Array);
    const c2Intersection = intersectsBoundsFunc(box2, isC2Leaf, score2, depth + 1, nodeIndexOffset + c2 / UINT32_PER_NODE);
    let c2StopTraversal;
    if (c2Intersection === CONTAINED) {
      const offset = getLeftOffset(c2);
      const end = getRightEndOffset(c2);
      const count = end - offset;
      c2StopTraversal = intersectsRangeFunc(offset, count, true, depth + 1, nodeIndexOffset + c2 / UINT32_PER_NODE, box2);
    } else {
      c2StopTraversal = c2Intersection && shapecastTraverse(
        c2,
        geometry,
        intersectsBoundsFunc,
        intersectsRangeFunc,
        nodeScoreFunc,
        nodeIndexOffset,
        depth + 1
      );
    }
    if (c2StopTraversal) return true;
    return false;
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/bvhcast.js
import { Box3 as Box32, Matrix4 } from "three";
var _bufferStack1 = /* @__PURE__ */ new BufferStack.constructor();
var _bufferStack2 = /* @__PURE__ */ new BufferStack.constructor();
var _boxPool = /* @__PURE__ */ new PrimitivePool(() => new Box32());
var _leftBox1 = /* @__PURE__ */ new Box32();
var _rightBox1 = /* @__PURE__ */ new Box32();
var _leftBox2 = /* @__PURE__ */ new Box32();
var _rightBox2 = /* @__PURE__ */ new Box32();
var _active = false;
function bvhcast(bvh, otherBvh, matrixToLocal, intersectsRanges) {
  if (_active) {
    throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");
  }
  _active = true;
  const roots = bvh._roots;
  const otherRoots = otherBvh._roots;
  let result;
  let nodeOffset1 = 0;
  let nodeOffset2 = 0;
  const invMat = new Matrix4().copy(matrixToLocal).invert();
  for (let i = 0, il = roots.length; i < il; i++) {
    _bufferStack1.setBuffer(roots[i]);
    nodeOffset2 = 0;
    const localBox = _boxPool.getPrimitive();
    arrayToBox(BOUNDING_DATA_INDEX(0), _bufferStack1.float32Array, localBox);
    localBox.applyMatrix4(invMat);
    for (let j = 0, jl = otherRoots.length; j < jl; j++) {
      _bufferStack2.setBuffer(otherRoots[j]);
      result = _traverse(
        0,
        0,
        matrixToLocal,
        invMat,
        intersectsRanges,
        nodeOffset1,
        nodeOffset2,
        0,
        0,
        localBox
      );
      _bufferStack2.clearBuffer();
      nodeOffset2 += otherRoots[j].byteLength / BYTES_PER_NODE;
      if (result) {
        break;
      }
    }
    _boxPool.releasePrimitive(localBox);
    _bufferStack1.clearBuffer();
    nodeOffset1 += roots[i].byteLength / BYTES_PER_NODE;
    if (result) {
      break;
    }
  }
  _active = false;
  return result;
}
function _traverse(node1Index32, node2Index32, matrix2to1, matrix1to2, intersectsRangesFunc, node1IndexOffset = 0, node2IndexOffset = 0, depth1 = 0, depth2 = 0, currBox = null, reversed = false) {
  let bufferStack1, bufferStack2;
  if (reversed) {
    bufferStack1 = _bufferStack2;
    bufferStack2 = _bufferStack1;
  } else {
    bufferStack1 = _bufferStack1;
    bufferStack2 = _bufferStack2;
  }
  const float32Array1 = bufferStack1.float32Array, uint32Array1 = bufferStack1.uint32Array, uint16Array1 = bufferStack1.uint16Array, float32Array2 = bufferStack2.float32Array, uint32Array2 = bufferStack2.uint32Array, uint16Array2 = bufferStack2.uint16Array;
  const node1Index16 = node1Index32 * 2;
  const node2Index16 = node2Index32 * 2;
  const isLeaf1 = IS_LEAF(node1Index16, uint16Array1);
  const isLeaf2 = IS_LEAF(node2Index16, uint16Array2);
  let result = false;
  if (isLeaf2 && isLeaf1) {
    if (reversed) {
      result = intersectsRangesFunc(
        OFFSET(node2Index32, uint32Array2),
        COUNT(node2Index32 * 2, uint16Array2),
        OFFSET(node1Index32, uint32Array1),
        COUNT(node1Index32 * 2, uint16Array1),
        depth2,
        node2IndexOffset + node2Index32 / UINT32_PER_NODE,
        depth1,
        node1IndexOffset + node1Index32 / UINT32_PER_NODE
      );
    } else {
      result = intersectsRangesFunc(
        OFFSET(node1Index32, uint32Array1),
        COUNT(node1Index32 * 2, uint16Array1),
        OFFSET(node2Index32, uint32Array2),
        COUNT(node2Index32 * 2, uint16Array2),
        depth1,
        node1IndexOffset + node1Index32 / UINT32_PER_NODE,
        depth2,
        node2IndexOffset + node2Index32 / UINT32_PER_NODE
      );
    }
  } else if (isLeaf2) {
    const newBox = _boxPool.getPrimitive();
    arrayToBox(BOUNDING_DATA_INDEX(node2Index32), float32Array2, newBox);
    newBox.applyMatrix4(matrix2to1);
    const cl1 = LEFT_NODE(node1Index32);
    const cr1 = RIGHT_NODE(node1Index32, uint32Array1);
    arrayToBox(BOUNDING_DATA_INDEX(cl1), float32Array1, _leftBox1);
    arrayToBox(BOUNDING_DATA_INDEX(cr1), float32Array1, _rightBox1);
    const intersectCl1 = newBox.intersectsBox(_leftBox1);
    const intersectCr1 = newBox.intersectsBox(_rightBox1);
    result = intersectCl1 && _traverse(
      node2Index32,
      cl1,
      matrix1to2,
      matrix2to1,
      intersectsRangesFunc,
      node2IndexOffset,
      node1IndexOffset,
      depth2,
      depth1 + 1,
      newBox,
      !reversed
    ) || intersectCr1 && _traverse(
      node2Index32,
      cr1,
      matrix1to2,
      matrix2to1,
      intersectsRangesFunc,
      node2IndexOffset,
      node1IndexOffset,
      depth2,
      depth1 + 1,
      newBox,
      !reversed
    );
    _boxPool.releasePrimitive(newBox);
  } else {
    const cl2 = LEFT_NODE(node2Index32);
    const cr2 = RIGHT_NODE(node2Index32, uint32Array2);
    arrayToBox(BOUNDING_DATA_INDEX(cl2), float32Array2, _leftBox2);
    arrayToBox(BOUNDING_DATA_INDEX(cr2), float32Array2, _rightBox2);
    const leftIntersects = currBox.intersectsBox(_leftBox2);
    const rightIntersects = currBox.intersectsBox(_rightBox2);
    if (leftIntersects && rightIntersects) {
      result = _traverse(
        node1Index32,
        cl2,
        matrix2to1,
        matrix1to2,
        intersectsRangesFunc,
        node1IndexOffset,
        node2IndexOffset,
        depth1,
        depth2 + 1,
        currBox,
        reversed
      ) || _traverse(
        node1Index32,
        cr2,
        matrix2to1,
        matrix1to2,
        intersectsRangesFunc,
        node1IndexOffset,
        node2IndexOffset,
        depth1,
        depth2 + 1,
        currBox,
        reversed
      );
    } else if (leftIntersects) {
      if (isLeaf1) {
        result = _traverse(
          node1Index32,
          cl2,
          matrix2to1,
          matrix1to2,
          intersectsRangesFunc,
          node1IndexOffset,
          node2IndexOffset,
          depth1,
          depth2 + 1,
          currBox,
          reversed
        );
      } else {
        const newBox = _boxPool.getPrimitive();
        newBox.copy(_leftBox2).applyMatrix4(matrix2to1);
        const cl1 = LEFT_NODE(node1Index32);
        const cr1 = RIGHT_NODE(node1Index32, uint32Array1);
        arrayToBox(BOUNDING_DATA_INDEX(cl1), float32Array1, _leftBox1);
        arrayToBox(BOUNDING_DATA_INDEX(cr1), float32Array1, _rightBox1);
        const intersectCl1 = newBox.intersectsBox(_leftBox1);
        const intersectCr1 = newBox.intersectsBox(_rightBox1);
        result = intersectCl1 && _traverse(
          cl2,
          cl1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        ) || intersectCr1 && _traverse(
          cl2,
          cr1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        );
        _boxPool.releasePrimitive(newBox);
      }
    } else if (rightIntersects) {
      if (isLeaf1) {
        result = _traverse(
          node1Index32,
          cr2,
          matrix2to1,
          matrix1to2,
          intersectsRangesFunc,
          node1IndexOffset,
          node2IndexOffset,
          depth1,
          depth2 + 1,
          currBox,
          reversed
        );
      } else {
        const newBox = _boxPool.getPrimitive();
        newBox.copy(_rightBox2).applyMatrix4(matrix2to1);
        const cl1 = LEFT_NODE(node1Index32);
        const cr1 = RIGHT_NODE(node1Index32, uint32Array1);
        arrayToBox(BOUNDING_DATA_INDEX(cl1), float32Array1, _leftBox1);
        arrayToBox(BOUNDING_DATA_INDEX(cr1), float32Array1, _rightBox1);
        const intersectCl1 = newBox.intersectsBox(_leftBox1);
        const intersectCr1 = newBox.intersectsBox(_rightBox1);
        result = intersectCl1 && _traverse(
          cr2,
          cl1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        ) || intersectCr1 && _traverse(
          cr2,
          cr1,
          matrix1to2,
          matrix2to1,
          intersectsRangesFunc,
          node2IndexOffset,
          node1IndexOffset,
          depth2,
          depth1 + 1,
          newBox,
          !reversed
        );
        _boxPool.releasePrimitive(newBox);
      }
    }
  }
  return result;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/BVHTraversalHelper.js
var BVHTraversalHelper = new class {
  constructor() {
    let buffer = null;
    let uint32Array = null;
    let uint16Array = null;
    let traversing = false;
    this.root = null;
    this.buffer = null;
    this.uint32Array = null;
    this.uint16Array = null;
    this.setBVH = (bvh, root) => {
      if (traversing) {
        throw new Error("BVHTraversalHelper: cannot call setBVH during an active traversal.");
      }
      this.root = root;
      this.buffer = buffer = bvh._roots[root];
      this.uint16Array = uint16Array = new Uint16Array(buffer);
      this.uint32Array = uint32Array = new Uint32Array(buffer);
    };
    this.reset = () => {
      this.root = null;
      this.buffer = buffer = null;
      this.uint16Array = uint16Array = null;
      this.uint32Array = uint32Array = null;
    };
    this.getRangeStart = (node32Index) => {
      let node16Index = node32Index * 2;
      while (!IS_LEAF(node16Index, uint16Array)) {
        node32Index = LEFT_NODE(node32Index);
        node16Index = node32Index * 2;
      }
      return OFFSET(node32Index, uint32Array);
    };
    this.getRangeEnd = (node32Index) => {
      let node16Index = node32Index * 2;
      while (!IS_LEAF(node16Index, uint16Array)) {
        node32Index = RIGHT_NODE(node32Index, uint32Array);
        node16Index = node32Index * 2;
      }
      return OFFSET(node32Index, uint32Array) + COUNT(node16Index, uint16Array);
    };
    const walk = (callback, node32Index, depth) => {
      const node16Index = node32Index * 2;
      const isLeaf = IS_LEAF(node16Index, uint16Array);
      const stopTraversal = callback(depth, isLeaf, node32Index);
      if (!stopTraversal && !isLeaf) {
        const left = LEFT_NODE(node32Index);
        const right = RIGHT_NODE(node32Index, uint32Array);
        walk(callback, left, depth + 1);
        walk(callback, right, depth + 1);
      }
    };
    this.traverseBuffer = (callback) => {
      if (traversing) {
        throw new Error("BVHTraversalHelper: cannot start a traversal during an active traversal.");
      }
      traversing = true;
      try {
        walk(callback, 0, 0);
      } finally {
        traversing = false;
      }
    };
    this.traverse = (callback) => {
      this.traverseBuffer((depth, isLeaf, node32Index) => {
        if (isLeaf) {
          const node16Index = node32Index * 2;
          const offset = uint32Array[node32Index + 6];
          const count = uint16Array[node16Index + 14];
          return callback(depth, isLeaf, new Float32Array(buffer, node32Index * 4, 6), offset, count);
        } else {
          const splitAxis = SPLIT_AXIS(node32Index, uint32Array);
          return callback(depth, isLeaf, new Float32Array(buffer, node32Index * 4, 6), splitAxis);
        }
      });
    };
  }
}();

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/BVH.js
var _tempBox = /* @__PURE__ */ new Box33();
var _tempBuffer = /* @__PURE__ */ new Float32Array(6);
var BVH = class {
  constructor() {
    this._roots = null;
    this.primitiveBuffer = null;
    this.primitiveBufferStride = null;
  }
  init(options) {
    options = {
      ...DEFAULT_OPTIONS,
      ...options
    };
    if ("maxLeafSize" in options) {
      console.warn('BVH: "maxLeafSize" option has been deprecated. Use "targetLeafSize", instead.');
      options = {
        ...options,
        targetLeafSize: options.maxLeafSize
      };
    }
    buildPackedTree(this, options);
  }
  getRootRanges() {
    throw new Error("BVH: getRootRanges() not implemented");
  }
  // write the i-th primitive bounds in a 6-value min / max format to the buffer
  // starting at the given "writeOffset"
  writePrimitiveBounds() {
    throw new Error("BVH: writePrimitiveBounds() not implemented");
  }
  // writes the union bounds of all primitives in the given range in a min / max format
  // to the buffer
  writePrimitiveRangeBounds(offset, count, targetBuffer, baseIndex) {
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i = offset, end = offset + count; i < end; i++) {
      this.writePrimitiveBounds(i, _tempBuffer, 0);
      const [lx, ly, lz, rx, ry, rz] = _tempBuffer;
      if (lx < minX) minX = lx;
      if (rx > maxX) maxX = rx;
      if (ly < minY) minY = ly;
      if (ry > maxY) maxY = ry;
      if (lz < minZ) minZ = lz;
      if (rz > maxZ) maxZ = rz;
    }
    targetBuffer[baseIndex + 0] = minX;
    targetBuffer[baseIndex + 1] = minY;
    targetBuffer[baseIndex + 2] = minZ;
    targetBuffer[baseIndex + 3] = maxX;
    targetBuffer[baseIndex + 4] = maxY;
    targetBuffer[baseIndex + 5] = maxZ;
    return targetBuffer;
  }
  computePrimitiveBounds(offset, count, targetBuffer) {
    const boundsOffset = targetBuffer.offset || 0;
    for (let i = offset, end = offset + count; i < end; i++) {
      this.writePrimitiveBounds(i, _tempBuffer, 0);
      const [lx, ly, lz, rx, ry, rz] = _tempBuffer;
      const cx = (lx + rx) / 2;
      const cy = (ly + ry) / 2;
      const cz = (lz + rz) / 2;
      const hx = (rx - lx) / 2;
      const hy = (ry - ly) / 2;
      const hz = (rz - lz) / 2;
      const baseIndex = (i - boundsOffset) * 6;
      targetBuffer[baseIndex + 0] = cx;
      targetBuffer[baseIndex + 1] = hx + (Math.abs(cx) + hx) * FLOAT32_EPSILON;
      targetBuffer[baseIndex + 2] = cy;
      targetBuffer[baseIndex + 3] = hy + (Math.abs(cy) + hy) * FLOAT32_EPSILON;
      targetBuffer[baseIndex + 4] = cz;
      targetBuffer[baseIndex + 5] = hz + (Math.abs(cz) + hz) * FLOAT32_EPSILON;
    }
    return targetBuffer;
  }
  /**
   * Adjusts all primitive offsets stored in the BVH leaf nodes by the given value. Useful when
   * geometry buffers have been shifted or compacted (e.g. when merging geometries).
   * @param {number} offset
   */
  shiftPrimitiveOffsets(offset) {
    const indirectBuffer = this._indirectBuffer;
    if (indirectBuffer) {
      for (let i = 0, l = indirectBuffer.length; i < l; i++) {
        indirectBuffer[i] += offset;
      }
    } else {
      const roots = this._roots;
      for (let rootIndex = 0; rootIndex < roots.length; rootIndex++) {
        const root = roots[rootIndex];
        const uint32Array = new Uint32Array(root);
        const uint16Array = new Uint16Array(root);
        const totalNodes = root.byteLength / BYTES_PER_NODE;
        for (let node = 0; node < totalNodes; node++) {
          const node32Index = UINT32_PER_NODE * node;
          const node16Index = 2 * node32Index;
          if (IS_LEAF(node16Index, uint16Array)) {
            uint32Array[node32Index + 6] += offset;
          }
        }
      }
    }
  }
  /**
   * Traverses all nodes of the BVH, invoking a callback for each node.
   *
   * For leaf nodes the callback receives `( depth, isLeaf, boundingData, offset, count )`.
   * For internal nodes it receives `( depth, isLeaf, boundingData, splitAxis )` and may
   * return `true` to stop descending into that node's children.
   *
   * @param {Function} callback
   * @param {number} [rootIndex=0]
   */
  traverse(callback, rootIndex = 0) {
    BVHTraversalHelper.setBVH(this, rootIndex);
    BVHTraversalHelper.traverse(callback);
    BVHTraversalHelper.reset();
  }
  /**
   * Refits all BVH node bounds to reflect the current primitive positions. Faster than
   * rebuilding the BVH but produces a less optimal tree after large vertex deformations.
   */
  refit() {
    const roots = this._roots;
    for (let rootIndex = 0, rootCount = roots.length; rootIndex < rootCount; rootIndex++) {
      const buffer = roots[rootIndex];
      const uint32Array = new Uint32Array(buffer);
      const uint16Array = new Uint16Array(buffer);
      const float32Array = new Float32Array(buffer);
      const totalNodes = buffer.byteLength / BYTES_PER_NODE;
      for (let nodeIndex = totalNodes - 1; nodeIndex >= 0; nodeIndex--) {
        const nodeIndex32 = nodeIndex * UINT32_PER_NODE;
        const nodeIndex16 = nodeIndex32 * 2;
        const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
        if (isLeaf) {
          const offset = OFFSET(nodeIndex32, uint32Array);
          const count = COUNT(nodeIndex16, uint16Array);
          this.writePrimitiveRangeBounds(offset, count, _tempBuffer, 0);
          float32Array.set(_tempBuffer, nodeIndex32);
        } else {
          const left = LEFT_NODE(nodeIndex32);
          const right = RIGHT_NODE(nodeIndex32, uint32Array);
          for (let i = 0; i < 3; i++) {
            const leftMin = float32Array[left + i];
            const leftMax = float32Array[left + i + 3];
            const rightMin = float32Array[right + i];
            const rightMax = float32Array[right + i + 3];
            float32Array[nodeIndex32 + i] = leftMin < rightMin ? leftMin : rightMin;
            float32Array[nodeIndex32 + i + 3] = leftMax > rightMax ? leftMax : rightMax;
          }
        }
      }
    }
  }
  /**
   * Computes the axis-aligned bounding box of all primitives in the BVH.
   * @param {Box3} target - Target box to write the result into.
   * @returns {Box3}
   */
  getBoundingBox(target) {
    target.makeEmpty();
    const roots = this._roots;
    roots.forEach((buffer) => {
      arrayToBox(0, new Float32Array(buffer), _tempBox);
      target.union(_tempBox);
    });
    return target;
  }
  /**
   * A generalized traversal function for performing spatial queries against the BVH. Returns
   * `true` as soon as a primitive has been reported as intersected. The tree is traversed
   * depth-first; `boundsTraverseOrder` controls which child is visited first. Returning
   * `CONTAINED` from `intersectsBounds` skips further child traversal and intersects all
   * primitives in that subtree immediately.
   *
   * @param {Object} callbacks
   * @param {IntersectsBoundsCallback} callbacks.intersectsBounds
   * @param {IntersectsRangeCallback} [callbacks.intersectsRange]
   * @param {BoundsTraverseOrderCallback} [callbacks.boundsTraverseOrder]
   * @returns {boolean}
   */
  // TODO: see if we can get rid of "iterateFunc" here as well as the primitive so the function
  // API aligns with the "shapecast" implementation
  shapecast(callbacks) {
    let {
      boundsTraverseOrder,
      intersectsBounds,
      intersectsRange,
      intersectsPrimitive,
      scratchPrimitive,
      iterate
    } = callbacks;
    if (intersectsRange && intersectsPrimitive) {
      const originalIntersectsRange = intersectsRange;
      intersectsRange = (offset, count, contained, depth, nodeIndex) => {
        if (!originalIntersectsRange(offset, count, contained, depth, nodeIndex)) {
          return iterate(offset, count, this, intersectsPrimitive, contained, depth, scratchPrimitive);
        }
        return true;
      };
    } else if (!intersectsRange) {
      if (intersectsPrimitive) {
        intersectsRange = (offset, count, contained, depth) => {
          return iterate(offset, count, this, intersectsPrimitive, contained, depth, scratchPrimitive);
        };
      } else {
        intersectsRange = (offset, count, contained) => {
          return contained;
        };
      }
    }
    let result = false;
    let nodeOffset = 0;
    const roots = this._roots;
    for (let i = 0, l = roots.length; i < l; i++) {
      const root = roots[i];
      result = shapecast(this, i, intersectsBounds, intersectsRange, boundsTraverseOrder, nodeOffset);
      if (result) {
        break;
      }
      nodeOffset += root.byteLength / BYTES_PER_NODE;
    }
    return result;
  }
  /**
   * Simultaneously traverses two BVH structures to find intersecting primitive pairs. Returns
   * `true` as soon as any intersection is reported. Both trees are traversed depth-first with
   * alternating descent. `matrixToLocal` transforms `otherBvh` into the local space of this BVH.
   *
   * @param {BVH} otherBvh
   * @param {Matrix4} matrixToLocal
   * @param {Object} callbacks
   * @param {IntersectsRangesCallback} callbacks.intersectsRanges
   * @returns {boolean}
   */
  bvhcast(otherBvh, matrixToLocal, callbacks) {
    let { intersectsRanges } = callbacks;
    return bvhcast(this, otherBvh, matrixToLocal, intersectsRanges);
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/GeometryBVH.js
import { Box3 as Box34 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/BufferUtils.js
function isSharedArrayBufferSupported() {
  return typeof SharedArrayBuffer !== "undefined";
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/build/geometryUtils.js
import { BufferAttribute } from "three";
function getVertexCount(geo) {
  return geo.index ? geo.index.count : geo.attributes.position.count;
}
function getTriCount(geo) {
  return getVertexCount(geo) / 3;
}
function getIndexArray(vertexCount, BufferConstructor = ArrayBuffer) {
  if (vertexCount > 65535) {
    return new Uint32Array(new BufferConstructor(4 * vertexCount));
  } else {
    return new Uint16Array(new BufferConstructor(2 * vertexCount));
  }
}
function ensureIndex(geo, options) {
  if (!geo.index) {
    const vertexCount = geo.attributes.position.count;
    const BufferConstructor = options.useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer;
    const index = getIndexArray(vertexCount, BufferConstructor);
    geo.setIndex(new BufferAttribute(index, 1));
    for (let i = 0; i < vertexCount; i++) {
      index[i] = i;
    }
  }
}
function getFullPrimitiveRange(geo, range, stride) {
  const primitiveCount = getVertexCount(geo) / stride;
  const drawRange = range ? range : geo.drawRange;
  const start = drawRange.start / stride;
  const end = (drawRange.start + drawRange.count) / stride;
  const offset = Math.max(0, start);
  const count = Math.min(primitiveCount, end) - offset;
  return {
    offset: Math.floor(offset),
    count: Math.floor(count)
  };
}
function getPrimitiveGroupRanges(geo, stride) {
  return geo.groups.map((group) => ({
    offset: group.start / stride,
    count: group.count / stride
  }));
}
function getRootPrimitiveRanges(geo, range, stride) {
  const drawRange = getFullPrimitiveRange(geo, range, stride);
  const primitiveRanges = getPrimitiveGroupRanges(geo, stride);
  if (!primitiveRanges.length) {
    return [drawRange];
  }
  const ranges = [];
  const drawRangeStart = drawRange.offset;
  const drawRangeEnd = drawRange.offset + drawRange.count;
  const primitiveCount = getVertexCount(geo) / stride;
  const events = [];
  for (const group of primitiveRanges) {
    const { offset, count } = group;
    const groupStart = offset;
    const groupCount = isFinite(count) ? count : primitiveCount - offset;
    const groupEnd = offset + groupCount;
    if (groupStart < drawRangeEnd && groupEnd > drawRangeStart) {
      events.push({ pos: Math.max(drawRangeStart, groupStart), isStart: true });
      events.push({ pos: Math.min(drawRangeEnd, groupEnd), isStart: false });
    }
  }
  events.sort((a, b) => {
    if (a.pos !== b.pos) {
      return a.pos - b.pos;
    } else {
      return a.type === "end" ? -1 : 1;
    }
  });
  let activeGroups = 0;
  let lastPos = null;
  for (const event of events) {
    const newPos = event.pos;
    if (activeGroups !== 0 && newPos !== lastPos) {
      ranges.push({
        offset: lastPos,
        count: newPos - lastPos
      });
    }
    activeGroups += event.isStart ? 1 : -1;
    lastPos = newPos;
  }
  return ranges;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/GeometryBVH.js
function generateIndirectBuffer(ranges, useSharedArrayBuffer) {
  const lastRange = ranges[ranges.length - 1];
  const useUint32 = lastRange.offset + lastRange.count > 2 ** 16;
  const length = ranges.reduce((acc, val) => acc + val.count, 0);
  const byteCount = useUint32 ? 4 : 2;
  const buffer = useSharedArrayBuffer ? new SharedArrayBuffer(length * byteCount) : new ArrayBuffer(length * byteCount);
  const indirectBuffer = useUint32 ? new Uint32Array(buffer) : new Uint16Array(buffer);
  let index = 0;
  for (let r = 0; r < ranges.length; r++) {
    const { offset, count } = ranges[r];
    for (let i = 0; i < count; i++) {
      indirectBuffer[index + i] = offset + i;
    }
    index += count;
  }
  return indirectBuffer;
}
var GeometryBVH = class extends BVH {
  /**
   * Whether the BVH was built in indirect mode.
   * @type {boolean}
   * @readonly
   */
  get indirect() {
    return !!this._indirectBuffer;
  }
  get primitiveStride() {
    return null;
  }
  get primitiveBufferStride() {
    return this.indirect ? 1 : this.primitiveStride;
  }
  set primitiveBufferStride(v) {
  }
  get primitiveBuffer() {
    return this.indirect ? this._indirectBuffer : this.geometry.index.array;
  }
  set primitiveBuffer(v) {
  }
  constructor(geometry, options = {}) {
    if (!geometry.isBufferGeometry) {
      throw new Error("BVH: Only BufferGeometries are supported.");
    } else if (geometry.index && geometry.index.isInterleavedBufferAttribute) {
      throw new Error("BVH: InterleavedBufferAttribute is not supported for the index attribute.");
    }
    if (options.useSharedArrayBuffer && !isSharedArrayBufferSupported()) {
      throw new Error("BVH: SharedArrayBuffer is not available.");
    }
    super();
    this.geometry = geometry;
    this.resolvePrimitiveIndex = options.indirect ? (i) => this._indirectBuffer[i] : (i) => i;
    this.primitiveBuffer = null;
    this.primitiveBufferStride = null;
    this._indirectBuffer = null;
    options = {
      ...DEFAULT_OPTIONS,
      ...options
    };
    if (!options[SKIP_GENERATION]) {
      this.init(options);
    }
  }
  init(options) {
    const { geometry, primitiveStride } = this;
    if (options.indirect) {
      const ranges = getRootPrimitiveRanges(geometry, options.range, primitiveStride);
      const indirectBuffer = generateIndirectBuffer(ranges, options.useSharedArrayBuffer);
      this._indirectBuffer = indirectBuffer;
    } else {
      ensureIndex(geometry, options);
    }
    super.init(options);
    if (!geometry.boundingBox && options.setBoundingBox) {
      geometry.boundingBox = this.getBoundingBox(new Box34());
    }
  }
  // Abstract methods to be implemented by subclasses
  getRootRanges(range) {
    if (this.indirect) {
      return [{ offset: 0, count: this._indirectBuffer.length }];
    } else {
      return getRootPrimitiveRanges(this.geometry, range, this.primitiveStride);
    }
  }
  raycastObject3D() {
    throw new Error("BVH: raycastObject3D() not implemented");
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/MeshBVH.js
import { BufferAttribute as BufferAttribute2, FrontSide, Ray, Vector3 as Vector310, Matrix4 as Matrix47 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/OrientedBox.js
import { Vector3 as Vector34, Matrix4 as Matrix42, Line3 as Line33 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/SeparatingAxisBounds.js
import { Vector3 } from "three";
var SeparatingAxisBounds = class {
  constructor() {
    this.min = Infinity;
    this.max = -Infinity;
  }
  setFromPointsField(points, field) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0, l = points.length; i < l; i++) {
      const p = points[i];
      const val = p[field];
      min = val < min ? val : min;
      max = val > max ? val : max;
    }
    this.min = min;
    this.max = max;
  }
  setFromPoints(axis, points) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0, l = points.length; i < l; i++) {
      const p = points[i];
      const val = axis.dot(p);
      min = val < min ? val : min;
      max = val > max ? val : max;
    }
    this.min = min;
    this.max = max;
  }
  isSeparated(other) {
    return this.min > other.max || other.min > this.max;
  }
};
SeparatingAxisBounds.prototype.setFromBox = /* @__PURE__ */ (function() {
  const p = /* @__PURE__ */ new Vector3();
  return function setFromBox(axis, box) {
    const boxMin = box.min;
    const boxMax = box.max;
    let min = Infinity;
    let max = -Infinity;
    for (let x = 0; x <= 1; x++) {
      for (let y = 0; y <= 1; y++) {
        for (let z = 0; z <= 1; z++) {
          p.x = boxMin.x * x + boxMax.x * (1 - x);
          p.y = boxMin.y * y + boxMax.y * (1 - y);
          p.z = boxMin.z * z + boxMax.z * (1 - z);
          const val = axis.dot(p);
          min = Math.min(val, min);
          max = Math.max(val, max);
        }
      }
    }
    this.min = min;
    this.max = max;
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/ExtendedTriangle.js
import { Triangle, Vector3 as Vector33, Vector2 as Vector22, Line3 as Line32, Plane as Plane2 } from "three";

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/MathUtilities.js
import { Vector3 as Vector32, Vector2, Plane, Line3 } from "three";
var closestPointLineToLine = /* @__PURE__ */ (function() {
  const dir1 = /* @__PURE__ */ new Vector32();
  const dir2 = /* @__PURE__ */ new Vector32();
  const v02 = /* @__PURE__ */ new Vector32();
  return function closestPointLineToLine2(l1, l2, result) {
    const v0 = l1.start;
    const v10 = dir1;
    const v2 = l2.start;
    const v32 = dir2;
    v02.subVectors(v0, v2);
    dir1.subVectors(l1.end, l1.start);
    dir2.subVectors(l2.end, l2.start);
    const d0232 = v02.dot(v32);
    const d3210 = v32.dot(v10);
    const d3232 = v32.dot(v32);
    const d0210 = v02.dot(v10);
    const d1010 = v10.dot(v10);
    const denom = d1010 * d3232 - d3210 * d3210;
    let d, d2;
    if (denom !== 0) {
      d = (d0232 * d3210 - d0210 * d3232) / denom;
    } else {
      d = 0;
    }
    d2 = (d0232 + d * d3210) / d3232;
    result.x = d;
    result.y = d2;
  };
})();
var closestPointsSegmentToSegment = /* @__PURE__ */ (function() {
  const paramResult = /* @__PURE__ */ new Vector2();
  const temp14 = /* @__PURE__ */ new Vector32();
  const temp23 = /* @__PURE__ */ new Vector32();
  return function closestPointsSegmentToSegment2(l1, l2, target1, target2) {
    closestPointLineToLine(l1, l2, paramResult);
    let d = paramResult.x;
    let d2 = paramResult.y;
    if (d >= 0 && d <= 1 && d2 >= 0 && d2 <= 1) {
      l1.at(d, target1);
      l2.at(d2, target2);
      return;
    } else if (d >= 0 && d <= 1) {
      if (d2 < 0) {
        l2.at(0, target2);
      } else {
        l2.at(1, target2);
      }
      l1.closestPointToPoint(target2, true, target1);
      return;
    } else if (d2 >= 0 && d2 <= 1) {
      if (d < 0) {
        l1.at(0, target1);
      } else {
        l1.at(1, target1);
      }
      l2.closestPointToPoint(target1, true, target2);
      return;
    } else {
      let p;
      if (d < 0) {
        p = l1.start;
      } else {
        p = l1.end;
      }
      let p2;
      if (d2 < 0) {
        p2 = l2.start;
      } else {
        p2 = l2.end;
      }
      const closestPoint = temp14;
      const closestPoint2 = temp23;
      l1.closestPointToPoint(p2, true, temp14);
      l2.closestPointToPoint(p, true, temp23);
      if (closestPoint.distanceToSquared(p2) <= closestPoint2.distanceToSquared(p)) {
        target1.copy(closestPoint);
        target2.copy(p2);
        return;
      } else {
        target1.copy(p);
        target2.copy(closestPoint2);
        return;
      }
    }
  };
})();
var sphereIntersectTriangle = /* @__PURE__ */ (function() {
  const closestPointTemp = /* @__PURE__ */ new Vector32();
  const projectedPointTemp = /* @__PURE__ */ new Vector32();
  const planeTemp = /* @__PURE__ */ new Plane();
  const lineTemp = /* @__PURE__ */ new Line3();
  return function sphereIntersectTriangle2(sphere, triangle4) {
    const { radius, center } = sphere;
    const { a, b, c } = triangle4;
    lineTemp.start = a;
    lineTemp.end = b;
    const closestPoint1 = lineTemp.closestPointToPoint(center, true, closestPointTemp);
    if (closestPoint1.distanceTo(center) <= radius) return true;
    lineTemp.start = a;
    lineTemp.end = c;
    const closestPoint2 = lineTemp.closestPointToPoint(center, true, closestPointTemp);
    if (closestPoint2.distanceTo(center) <= radius) return true;
    lineTemp.start = b;
    lineTemp.end = c;
    const closestPoint3 = lineTemp.closestPointToPoint(center, true, closestPointTemp);
    if (closestPoint3.distanceTo(center) <= radius) return true;
    const plane = triangle4.getPlane(planeTemp);
    const dp = Math.abs(plane.distanceToPoint(center));
    if (dp <= radius) {
      const pp = plane.projectPoint(center, projectedPointTemp);
      const cp = triangle4.containsPoint(pp);
      if (cp) return true;
    }
    return false;
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/ExtendedTriangle.js
var componentKeys = ["x", "y", "z"];
var ZERO_EPSILON = 1e-15;
var ZERO_EPSILON_SQR = ZERO_EPSILON * ZERO_EPSILON;
function isNearZero(value) {
  return Math.abs(value) < ZERO_EPSILON;
}
var ExtendedTriangle = class extends Triangle {
  constructor(...args) {
    super(...args);
    this.isExtendedTriangle = true;
    this.satAxes = new Array(4).fill().map(() => new Vector33());
    this.satBounds = new Array(4).fill().map(() => new SeparatingAxisBounds());
    this.points = [this.a, this.b, this.c];
    this.plane = new Plane2();
    this.isDegenerateIntoSegment = false;
    this.isDegenerateIntoPoint = false;
    this.degenerateSegment = new Line32();
    this.needsUpdate = true;
  }
  /**
   * Returns whether the triangle intersects the given sphere.
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(sphere) {
    return sphereIntersectTriangle(sphere, this);
  }
  update() {
    const a = this.a;
    const b = this.b;
    const c = this.c;
    const points = this.points;
    const satAxes = this.satAxes;
    const satBounds = this.satBounds;
    const axis0 = satAxes[0];
    const sab0 = satBounds[0];
    this.getNormal(axis0);
    sab0.setFromPoints(axis0, points);
    const axis1 = satAxes[1];
    const sab1 = satBounds[1];
    axis1.subVectors(a, b);
    sab1.setFromPoints(axis1, points);
    const axis2 = satAxes[2];
    const sab2 = satBounds[2];
    axis2.subVectors(b, c);
    sab2.setFromPoints(axis2, points);
    const axis3 = satAxes[3];
    const sab3 = satBounds[3];
    axis3.subVectors(c, a);
    sab3.setFromPoints(axis3, points);
    const lengthAB = axis1.length();
    const lengthBC = axis2.length();
    const lengthCA = axis3.length();
    this.isDegenerateIntoPoint = false;
    this.isDegenerateIntoSegment = false;
    if (lengthAB < ZERO_EPSILON) {
      if (lengthBC < ZERO_EPSILON || lengthCA < ZERO_EPSILON) {
        this.isDegenerateIntoPoint = true;
      } else {
        this.isDegenerateIntoSegment = true;
        this.degenerateSegment.start.copy(a);
        this.degenerateSegment.end.copy(c);
      }
    } else if (lengthBC < ZERO_EPSILON) {
      if (lengthCA < ZERO_EPSILON) {
        this.isDegenerateIntoPoint = true;
      } else {
        this.isDegenerateIntoSegment = true;
        this.degenerateSegment.start.copy(b);
        this.degenerateSegment.end.copy(a);
      }
    } else if (lengthCA < ZERO_EPSILON) {
      this.isDegenerateIntoSegment = true;
      this.degenerateSegment.start.copy(c);
      this.degenerateSegment.end.copy(b);
    }
    this.plane.setFromNormalAndCoplanarPoint(axis0, a);
    this.needsUpdate = false;
  }
};
ExtendedTriangle.prototype.closestPointToSegment = /* @__PURE__ */ (function() {
  const point1 = /* @__PURE__ */ new Vector33();
  const point2 = /* @__PURE__ */ new Vector33();
  const edge = /* @__PURE__ */ new Line32();
  return function distanceToSegment(segment, target1 = null, target2 = null) {
    if (this.needsUpdate) {
      this.update();
    }
    const { start, end } = segment;
    const points = this.points;
    let distSq;
    let closestDistanceSq = Infinity;
    const startDist = this.plane.distanceToPoint(start);
    const endDist = this.plane.distanceToPoint(end);
    if (startDist * endDist < 0 && this.plane.intersectLine(segment, point1) !== null && this.containsPoint(point1)) {
      if (target1) target1.copy(point1);
      if (target2) target2.copy(point1);
      return 0;
    }
    for (let i = 0; i < 3; i++) {
      const nexti = (i + 1) % 3;
      edge.start.copy(points[i]);
      edge.end.copy(points[nexti]);
      closestPointsSegmentToSegment(edge, segment, point1, point2);
      distSq = point1.distanceToSquared(point2);
      if (distSq < closestDistanceSq) {
        closestDistanceSq = distSq;
        if (target1) target1.copy(point1);
        if (target2) target2.copy(point2);
      }
    }
    this.closestPointToPoint(start, point1);
    distSq = start.distanceToSquared(point1);
    if (distSq < closestDistanceSq) {
      closestDistanceSq = distSq;
      if (target1) target1.copy(point1);
      if (target2) target2.copy(start);
    }
    this.closestPointToPoint(end, point1);
    distSq = end.distanceToSquared(point1);
    if (distSq < closestDistanceSq) {
      closestDistanceSq = distSq;
      if (target1) target1.copy(point1);
      if (target2) target2.copy(end);
    }
    return Math.sqrt(closestDistanceSq);
  };
})();
ExtendedTriangle.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const saTri2 = /* @__PURE__ */ new ExtendedTriangle();
  const cachedSatBounds = /* @__PURE__ */ new SeparatingAxisBounds();
  const cachedSatBounds2 = /* @__PURE__ */ new SeparatingAxisBounds();
  const tmpVec = /* @__PURE__ */ new Vector33();
  const dir1 = /* @__PURE__ */ new Vector33();
  const dir2 = /* @__PURE__ */ new Vector33();
  const tempDir = /* @__PURE__ */ new Vector33();
  const edge1 = /* @__PURE__ */ new Line32();
  const edge2 = /* @__PURE__ */ new Line32();
  const tempPoint = /* @__PURE__ */ new Vector33();
  const bounds1 = /* @__PURE__ */ new Vector22();
  const bounds2 = /* @__PURE__ */ new Vector22();
  function coplanarIntersectsTriangle(self, other, target, suppressLog) {
    const planeNormal = tmpVec;
    if (!self.isDegenerateIntoPoint && !self.isDegenerateIntoSegment) {
      planeNormal.copy(self.plane.normal);
    } else {
      planeNormal.copy(other.plane.normal);
    }
    const satBounds1 = self.satBounds;
    const satAxes1 = self.satAxes;
    for (let i = 1; i < 4; i++) {
      const sb = satBounds1[i];
      const sa = satAxes1[i];
      cachedSatBounds.setFromPoints(sa, other.points);
      if (sb.isSeparated(cachedSatBounds)) return false;
      tempDir.copy(planeNormal).cross(sa);
      cachedSatBounds.setFromPoints(tempDir, self.points);
      cachedSatBounds2.setFromPoints(tempDir, other.points);
      if (cachedSatBounds.isSeparated(cachedSatBounds2)) return false;
    }
    const satBounds2 = other.satBounds;
    const satAxes2 = other.satAxes;
    for (let i = 1; i < 4; i++) {
      const sb = satBounds2[i];
      const sa = satAxes2[i];
      cachedSatBounds.setFromPoints(sa, self.points);
      if (sb.isSeparated(cachedSatBounds)) return false;
      tempDir.crossVectors(planeNormal, sa);
      cachedSatBounds.setFromPoints(tempDir, self.points);
      cachedSatBounds2.setFromPoints(tempDir, other.points);
      if (cachedSatBounds.isSeparated(cachedSatBounds2)) return false;
    }
    if (target) {
      if (!suppressLog) {
        console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0.");
      }
      target.start.set(0, 0, 0);
      target.end.set(0, 0, 0);
    }
    return true;
  }
  function findSingleBounds(a, b, c, aProj, bProj, cProj, aDist, bDist, cDist, bounds, edge) {
    let t = aDist / (aDist - bDist);
    bounds.x = aProj + (bProj - aProj) * t;
    edge.start.subVectors(b, a).multiplyScalar(t).add(a);
    t = aDist / (aDist - cDist);
    bounds.y = aProj + (cProj - aProj) * t;
    edge.end.subVectors(c, a).multiplyScalar(t).add(a);
  }
  function findIntersectionLineBounds(self, aProj, bProj, cProj, abDist, acDist, aDist, bDist, cDist, bounds, edge) {
    if (abDist > 0) {
      findSingleBounds(self.c, self.a, self.b, cProj, aProj, bProj, cDist, aDist, bDist, bounds, edge);
    } else if (acDist > 0) {
      findSingleBounds(self.b, self.a, self.c, bProj, aProj, cProj, bDist, aDist, cDist, bounds, edge);
    } else if (bDist * cDist > 0 || aDist != 0) {
      findSingleBounds(self.a, self.b, self.c, aProj, bProj, cProj, aDist, bDist, cDist, bounds, edge);
    } else if (bDist != 0) {
      findSingleBounds(self.b, self.a, self.c, bProj, aProj, cProj, bDist, aDist, cDist, bounds, edge);
    } else if (cDist != 0) {
      findSingleBounds(self.c, self.a, self.b, cProj, aProj, bProj, cDist, aDist, bDist, bounds, edge);
    } else {
      return true;
    }
    return false;
  }
  function intersectTriangleSegment(triangle4, degenerateTriangle, target, suppressLog) {
    const segment = degenerateTriangle.degenerateSegment;
    const startDist = triangle4.plane.distanceToPoint(segment.start);
    const endDist = triangle4.plane.distanceToPoint(segment.end);
    if (isNearZero(startDist)) {
      if (isNearZero(endDist)) {
        return coplanarIntersectsTriangle(triangle4, degenerateTriangle, target, suppressLog);
      } else {
        if (target) {
          target.start.copy(segment.start);
          target.end.copy(segment.start);
        }
        return triangle4.containsPoint(segment.start);
      }
    } else if (isNearZero(endDist)) {
      if (target) {
        target.start.copy(segment.end);
        target.end.copy(segment.end);
      }
      return triangle4.containsPoint(segment.end);
    } else {
      if (triangle4.plane.intersectLine(segment, tmpVec) != null) {
        if (target) {
          target.start.copy(tmpVec);
          target.end.copy(tmpVec);
        }
        return triangle4.containsPoint(tmpVec);
      } else {
        return false;
      }
    }
  }
  function intersectTrianglePoint(triangle4, degenerateTriangle, target) {
    const point = degenerateTriangle.a;
    if (isNearZero(triangle4.plane.distanceToPoint(point)) && triangle4.containsPoint(point)) {
      if (target) {
        target.start.copy(point);
        target.end.copy(point);
      }
      return true;
    } else {
      return false;
    }
  }
  function intersectSegmentPoint(segmentTri, pointTri, target) {
    const segment = segmentTri.degenerateSegment;
    const point = pointTri.a;
    segment.closestPointToPoint(point, true, tmpVec);
    if (point.distanceToSquared(tmpVec) < ZERO_EPSILON_SQR) {
      if (target) {
        target.start.copy(point);
        target.end.copy(point);
      }
      return true;
    } else {
      return false;
    }
  }
  function handleDegenerateCases(self, other, target, suppressLog) {
    if (self.isDegenerateIntoSegment) {
      if (other.isDegenerateIntoSegment) {
        const segment1 = self.degenerateSegment;
        const segment2 = other.degenerateSegment;
        const delta1 = dir1;
        const delta2 = dir2;
        segment1.delta(delta1);
        segment2.delta(delta2);
        const startDelta = tmpVec.subVectors(segment2.start, segment1.start);
        const denom = delta1.x * delta2.y - delta1.y * delta2.x;
        if (isNearZero(denom)) {
          return false;
        }
        const t = (startDelta.x * delta2.y - startDelta.y * delta2.x) / denom;
        const u = -(delta1.x * startDelta.y - delta1.y * startDelta.x) / denom;
        if (t < 0 || t > 1 || u < 0 || u > 1) {
          return false;
        }
        const z1 = segment1.start.z + delta1.z * t;
        const z2 = segment2.start.z + delta2.z * u;
        if (isNearZero(z1 - z2)) {
          if (target) {
            target.start.copy(segment1.start).addScaledVector(delta1, t);
            target.end.copy(segment1.start).addScaledVector(delta1, t);
          }
          return true;
        } else {
          return false;
        }
      } else if (other.isDegenerateIntoPoint) {
        return intersectSegmentPoint(self, other, target);
      } else {
        return intersectTriangleSegment(other, self, target, suppressLog);
      }
    } else if (self.isDegenerateIntoPoint) {
      if (other.isDegenerateIntoPoint) {
        if (other.a.distanceToSquared(self.a) < ZERO_EPSILON_SQR) {
          if (target) {
            target.start.copy(self.a);
            target.end.copy(self.a);
          }
          return true;
        } else {
          return false;
        }
      } else if (other.isDegenerateIntoSegment) {
        return intersectSegmentPoint(other, self, target);
      } else {
        return intersectTrianglePoint(other, self, target);
      }
    } else {
      if (other.isDegenerateIntoPoint) {
        return intersectTrianglePoint(self, other, target);
      } else if (other.isDegenerateIntoSegment) {
        return intersectTriangleSegment(self, other, target, suppressLog);
      }
    }
  }
  return function intersectsTriangle(other, target = null, suppressLog = false) {
    if (this.needsUpdate) {
      this.update();
    }
    if (!other.isExtendedTriangle) {
      saTri2.copy(other);
      saTri2.update();
      other = saTri2;
    } else if (other.needsUpdate) {
      other.update();
    }
    const res = handleDegenerateCases(this, other, target, suppressLog);
    if (res !== void 0) {
      return res;
    }
    const plane1 = this.plane;
    const plane2 = other.plane;
    let a1Dist = plane2.distanceToPoint(this.a);
    let b1Dist = plane2.distanceToPoint(this.b);
    let c1Dist = plane2.distanceToPoint(this.c);
    if (isNearZero(a1Dist))
      a1Dist = 0;
    if (isNearZero(b1Dist))
      b1Dist = 0;
    if (isNearZero(c1Dist))
      c1Dist = 0;
    const a1b1Dist = a1Dist * b1Dist;
    const a1c1Dist = a1Dist * c1Dist;
    if (a1b1Dist > 0 && a1c1Dist > 0) {
      return false;
    }
    let a2Dist = plane1.distanceToPoint(other.a);
    let b2Dist = plane1.distanceToPoint(other.b);
    let c2Dist = plane1.distanceToPoint(other.c);
    if (isNearZero(a2Dist))
      a2Dist = 0;
    if (isNearZero(b2Dist))
      b2Dist = 0;
    if (isNearZero(c2Dist))
      c2Dist = 0;
    const a2b2Dist = a2Dist * b2Dist;
    const a2c2Dist = a2Dist * c2Dist;
    if (a2b2Dist > 0 && a2c2Dist > 0) {
      return false;
    }
    dir1.copy(plane1.normal);
    dir2.copy(plane2.normal);
    const intersectionLine = dir1.cross(dir2);
    let componentIndex = 0;
    let maxComponent = Math.abs(intersectionLine.x);
    const comp1 = Math.abs(intersectionLine.y);
    if (comp1 > maxComponent) {
      maxComponent = comp1;
      componentIndex = 1;
    }
    const comp2 = Math.abs(intersectionLine.z);
    if (comp2 > maxComponent) {
      componentIndex = 2;
    }
    const key = componentKeys[componentIndex];
    const a1Proj = this.a[key];
    const b1Proj = this.b[key];
    const c1Proj = this.c[key];
    const a2Proj = other.a[key];
    const b2Proj = other.b[key];
    const c2Proj = other.c[key];
    if (findIntersectionLineBounds(this, a1Proj, b1Proj, c1Proj, a1b1Dist, a1c1Dist, a1Dist, b1Dist, c1Dist, bounds1, edge1)) {
      return coplanarIntersectsTriangle(this, other, target, suppressLog);
    }
    if (findIntersectionLineBounds(other, a2Proj, b2Proj, c2Proj, a2b2Dist, a2c2Dist, a2Dist, b2Dist, c2Dist, bounds2, edge2)) {
      return coplanarIntersectsTriangle(this, other, target, suppressLog);
    }
    if (bounds1.y < bounds1.x) {
      const tmp = bounds1.y;
      bounds1.y = bounds1.x;
      bounds1.x = tmp;
      tempPoint.copy(edge1.start);
      edge1.start.copy(edge1.end);
      edge1.end.copy(tempPoint);
    }
    if (bounds2.y < bounds2.x) {
      const tmp = bounds2.y;
      bounds2.y = bounds2.x;
      bounds2.x = tmp;
      tempPoint.copy(edge2.start);
      edge2.start.copy(edge2.end);
      edge2.end.copy(tempPoint);
    }
    if (bounds1.y < bounds2.x || bounds2.y < bounds1.x) {
      return false;
    }
    if (target) {
      if (bounds2.x > bounds1.x) {
        target.start.copy(edge2.start);
      } else {
        target.start.copy(edge1.start);
      }
      if (bounds2.y < bounds1.y) {
        target.end.copy(edge2.end);
      } else {
        target.end.copy(edge1.end);
      }
    }
    return true;
  };
})();
ExtendedTriangle.prototype.distanceToPoint = /* @__PURE__ */ (function() {
  const target = /* @__PURE__ */ new Vector33();
  return function distanceToPoint(point) {
    this.closestPointToPoint(point, target);
    return point.distanceTo(target);
  };
})();
ExtendedTriangle.prototype.distanceToTriangle = /* @__PURE__ */ (function() {
  const point = /* @__PURE__ */ new Vector33();
  const point2 = /* @__PURE__ */ new Vector33();
  const cornerFields = ["a", "b", "c"];
  const line1 = /* @__PURE__ */ new Line32();
  const line2 = /* @__PURE__ */ new Line32();
  return function distanceToTriangle(other, target1 = null, target2 = null) {
    const lineTarget = target1 || target2 ? line1 : null;
    if (this.intersectsTriangle(other, lineTarget, true)) {
      if (target1 || target2) {
        if (target1) lineTarget.getCenter(target1);
        if (target2) lineTarget.getCenter(target2);
      }
      return 0;
    }
    let closestDistanceSq = Infinity;
    for (let i = 0; i < 3; i++) {
      let dist;
      const field = cornerFields[i];
      const otherVec = other[field];
      this.closestPointToPoint(otherVec, point);
      dist = otherVec.distanceToSquared(point);
      if (dist < closestDistanceSq) {
        closestDistanceSq = dist;
        if (target1) target1.copy(point);
        if (target2) target2.copy(otherVec);
      }
      const thisVec = this[field];
      other.closestPointToPoint(thisVec, point);
      dist = thisVec.distanceToSquared(point);
      if (dist < closestDistanceSq) {
        closestDistanceSq = dist;
        if (target1) target1.copy(thisVec);
        if (target2) target2.copy(point);
      }
    }
    for (let i = 0; i < 3; i++) {
      const f11 = cornerFields[i];
      const f12 = cornerFields[(i + 1) % 3];
      line1.set(this[f11], this[f12]);
      for (let i2 = 0; i2 < 3; i2++) {
        const f21 = cornerFields[i2];
        const f22 = cornerFields[(i2 + 1) % 3];
        line2.set(other[f21], other[f22]);
        closestPointsSegmentToSegment(line1, line2, point, point2);
        const dist = point.distanceToSquared(point2);
        if (dist < closestDistanceSq) {
          closestDistanceSq = dist;
          if (target1) target1.copy(point);
          if (target2) target2.copy(point2);
        }
      }
    }
    return Math.sqrt(closestDistanceSq);
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/math/OrientedBox.js
var OrientedBox = class {
  constructor(min, max, matrix) {
    this.isOrientedBox = true;
    this.min = new Vector34();
    this.max = new Vector34();
    this.matrix = new Matrix42();
    this.invMatrix = new Matrix42();
    this.points = new Array(8).fill().map(() => new Vector34());
    this.satAxes = new Array(3).fill().map(() => new Vector34());
    this.satBounds = new Array(3).fill().map(() => new SeparatingAxisBounds());
    this.alignedSatBounds = new Array(3).fill().map(() => new SeparatingAxisBounds());
    this.needsUpdate = false;
    if (min) this.min.copy(min);
    if (max) this.max.copy(max);
    if (matrix) this.matrix.copy(matrix);
  }
  /**
   * Sets the oriented box parameters.
   * @param {Vector3} min
   * @param {Vector3} max
   * @param {Matrix4} matrix
   */
  set(min, max, matrix) {
    this.min.copy(min);
    this.max.copy(max);
    this.matrix.copy(matrix);
    this.needsUpdate = true;
  }
  copy(other) {
    this.min.copy(other.min);
    this.max.copy(other.max);
    this.matrix.copy(other.matrix);
    this.needsUpdate = true;
  }
};
OrientedBox.prototype.update = /* @__PURE__ */ (function() {
  return function update() {
    const matrix = this.matrix;
    const min = this.min;
    const max = this.max;
    const points = this.points;
    for (let x = 0; x <= 1; x++) {
      for (let y = 0; y <= 1; y++) {
        for (let z = 0; z <= 1; z++) {
          const i = (1 << 0) * x | (1 << 1) * y | (1 << 2) * z;
          const v = points[i];
          v.x = x ? max.x : min.x;
          v.y = y ? max.y : min.y;
          v.z = z ? max.z : min.z;
          v.applyMatrix4(matrix);
        }
      }
    }
    const satBounds = this.satBounds;
    const satAxes = this.satAxes;
    const minVec = points[0];
    for (let i = 0; i < 3; i++) {
      const axis = satAxes[i];
      const sb = satBounds[i];
      const index = 1 << i;
      const pi = points[index];
      axis.subVectors(minVec, pi);
      sb.setFromPoints(axis, points);
    }
    const alignedSatBounds = this.alignedSatBounds;
    alignedSatBounds[0].setFromPointsField(points, "x");
    alignedSatBounds[1].setFromPointsField(points, "y");
    alignedSatBounds[2].setFromPointsField(points, "z");
    this.invMatrix.copy(this.matrix).invert();
    this.needsUpdate = false;
  };
})();
OrientedBox.prototype.intersectsBox = /* @__PURE__ */ (function() {
  const aabbBounds = /* @__PURE__ */ new SeparatingAxisBounds();
  return function intersectsBox(box) {
    if (this.needsUpdate) {
      this.update();
    }
    const min = box.min;
    const max = box.max;
    const satBounds = this.satBounds;
    const satAxes = this.satAxes;
    const alignedSatBounds = this.alignedSatBounds;
    aabbBounds.min = min.x;
    aabbBounds.max = max.x;
    if (alignedSatBounds[0].isSeparated(aabbBounds)) return false;
    aabbBounds.min = min.y;
    aabbBounds.max = max.y;
    if (alignedSatBounds[1].isSeparated(aabbBounds)) return false;
    aabbBounds.min = min.z;
    aabbBounds.max = max.z;
    if (alignedSatBounds[2].isSeparated(aabbBounds)) return false;
    for (let i = 0; i < 3; i++) {
      const axis = satAxes[i];
      const sb = satBounds[i];
      aabbBounds.setFromBox(axis, box);
      if (sb.isSeparated(aabbBounds)) return false;
    }
    return true;
  };
})();
OrientedBox.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const saTri = /* @__PURE__ */ new ExtendedTriangle();
  const pointsArr = /* @__PURE__ */ new Array(3);
  const cachedSatBounds = /* @__PURE__ */ new SeparatingAxisBounds();
  const cachedSatBounds2 = /* @__PURE__ */ new SeparatingAxisBounds();
  const cachedAxis = /* @__PURE__ */ new Vector34();
  return function intersectsTriangle(triangle4) {
    if (this.needsUpdate) {
      this.update();
    }
    if (!triangle4.isExtendedTriangle) {
      saTri.copy(triangle4);
      saTri.update();
      triangle4 = saTri;
    } else if (triangle4.needsUpdate) {
      triangle4.update();
    }
    const satBounds = this.satBounds;
    const satAxes = this.satAxes;
    pointsArr[0] = triangle4.a;
    pointsArr[1] = triangle4.b;
    pointsArr[2] = triangle4.c;
    for (let i = 0; i < 3; i++) {
      const sb = satBounds[i];
      const sa = satAxes[i];
      cachedSatBounds.setFromPoints(sa, pointsArr);
      if (sb.isSeparated(cachedSatBounds)) return false;
    }
    const triSatBounds = triangle4.satBounds;
    const triSatAxes = triangle4.satAxes;
    const points = this.points;
    for (let i = 0; i < 3; i++) {
      const sb = triSatBounds[i];
      const sa = triSatAxes[i];
      cachedSatBounds.setFromPoints(sa, points);
      if (sb.isSeparated(cachedSatBounds)) return false;
    }
    for (let i = 0; i < 3; i++) {
      const sa1 = satAxes[i];
      for (let i2 = 0; i2 < 4; i2++) {
        const sa2 = triSatAxes[i2];
        cachedAxis.crossVectors(sa1, sa2);
        cachedSatBounds.setFromPoints(cachedAxis, pointsArr);
        cachedSatBounds2.setFromPoints(cachedAxis, points);
        if (cachedSatBounds.isSeparated(cachedSatBounds2)) return false;
      }
    }
    return true;
  };
})();
OrientedBox.prototype.closestPointToPoint = /* @__PURE__ */ (function() {
  return function closestPointToPoint2(point, target1) {
    if (this.needsUpdate) {
      this.update();
    }
    target1.copy(point).applyMatrix4(this.invMatrix).clamp(this.min, this.max).applyMatrix4(this.matrix);
    return target1;
  };
})();
OrientedBox.prototype.distanceToPoint = (function() {
  const target = new Vector34();
  return function distanceToPoint(point) {
    this.closestPointToPoint(point, target);
    return point.distanceTo(target);
  };
})();
OrientedBox.prototype.distanceToBox = /* @__PURE__ */ (function() {
  const xyzFields = ["x", "y", "z"];
  const segments1 = /* @__PURE__ */ new Array(12).fill().map(() => new Line33());
  const segments2 = /* @__PURE__ */ new Array(12).fill().map(() => new Line33());
  const point1 = /* @__PURE__ */ new Vector34();
  const point2 = /* @__PURE__ */ new Vector34();
  return function distanceToBox(box, threshold = 0, target1 = null, target2 = null) {
    if (this.needsUpdate) {
      this.update();
    }
    if (this.intersectsBox(box)) {
      if (target1 || target2) {
        box.getCenter(point2);
        this.closestPointToPoint(point2, point1);
        box.closestPointToPoint(point1, point2);
        if (target1) target1.copy(point1);
        if (target2) target2.copy(point2);
      }
      return 0;
    }
    const threshold2 = threshold * threshold;
    const min = box.min;
    const max = box.max;
    const points = this.points;
    let closestDistanceSq = Infinity;
    for (let i = 0; i < 8; i++) {
      const p = points[i];
      point2.copy(p).clamp(min, max);
      const dist = p.distanceToSquared(point2);
      if (dist < closestDistanceSq) {
        closestDistanceSq = dist;
        if (target1) target1.copy(p);
        if (target2) target2.copy(point2);
        if (dist < threshold2) return Math.sqrt(dist);
      }
    }
    let count = 0;
    for (let i = 0; i < 3; i++) {
      for (let i1 = 0; i1 <= 1; i1++) {
        for (let i2 = 0; i2 <= 1; i2++) {
          const nextIndex = (i + 1) % 3;
          const nextIndex2 = (i + 2) % 3;
          const index = i1 << nextIndex | i2 << nextIndex2;
          const index2 = 1 << i | i1 << nextIndex | i2 << nextIndex2;
          const p1 = points[index];
          const p2 = points[index2];
          const line1 = segments1[count];
          line1.set(p1, p2);
          const f1 = xyzFields[i];
          const f2 = xyzFields[nextIndex];
          const f3 = xyzFields[nextIndex2];
          const line2 = segments2[count];
          const start = line2.start;
          const end = line2.end;
          start[f1] = min[f1];
          start[f2] = i1 ? min[f2] : max[f2];
          start[f3] = i2 ? min[f3] : max[f3];
          end[f1] = max[f1];
          end[f2] = i1 ? min[f2] : max[f2];
          end[f3] = i2 ? min[f3] : max[f3];
          count++;
        }
      }
    }
    for (let x = 0; x <= 1; x++) {
      for (let y = 0; y <= 1; y++) {
        for (let z = 0; z <= 1; z++) {
          point2.x = x ? max.x : min.x;
          point2.y = y ? max.y : min.y;
          point2.z = z ? max.z : min.z;
          this.closestPointToPoint(point2, point1);
          const dist = point2.distanceToSquared(point1);
          if (dist < closestDistanceSq) {
            closestDistanceSq = dist;
            if (target1) target1.copy(point1);
            if (target2) target2.copy(point2);
            if (dist < threshold2) return Math.sqrt(dist);
          }
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const l1 = segments1[i];
      for (let i2 = 0; i2 < 12; i2++) {
        const l2 = segments2[i2];
        closestPointsSegmentToSegment(l1, l2, point1, point2);
        const dist = point1.distanceToSquared(point2);
        if (dist < closestDistanceSq) {
          closestDistanceSq = dist;
          if (target1) target1.copy(point1);
          if (target2) target2.copy(point2);
          if (dist < threshold2) return Math.sqrt(dist);
        }
      }
    }
    return Math.sqrt(closestDistanceSq);
  };
})();

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ExtendedTrianglePool.js
var ExtendedTrianglePoolBase = class extends PrimitivePool {
  constructor() {
    super(() => new ExtendedTriangle());
  }
};
var ExtendedTrianglePool = /* @__PURE__ */ new ExtendedTrianglePoolBase();

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/closestPointToPoint.js
import { Vector3 as Vector35 } from "three";
var temp = /* @__PURE__ */ new Vector35();
var temp1 = /* @__PURE__ */ new Vector35();
function closestPointToPoint(bvh, point, target = {}, minThreshold = 0, maxThreshold = Infinity) {
  const minThresholdSq = minThreshold * minThreshold;
  const maxThresholdSq = maxThreshold * maxThreshold;
  let closestDistanceSq = Infinity;
  let closestDistanceTriIndex = null;
  bvh.shapecast(
    {
      boundsTraverseOrder: (box) => {
        temp.copy(point).clamp(box.min, box.max);
        return temp.distanceToSquared(point);
      },
      intersectsBounds: (box, isLeaf, score) => {
        return score < closestDistanceSq && score < maxThresholdSq;
      },
      intersectsTriangle: (tri, triIndex) => {
        tri.closestPointToPoint(point, temp);
        const distSq = point.distanceToSquared(temp);
        if (distSq < closestDistanceSq) {
          temp1.copy(temp);
          closestDistanceSq = distSq;
          closestDistanceTriIndex = triIndex;
        }
        if (distSq < minThresholdSq) {
          return true;
        } else {
          return false;
        }
      }
    }
  );
  if (closestDistanceSq === Infinity) return null;
  const closestDistance = Math.sqrt(closestDistanceSq);
  if (!target.point) target.point = temp1.clone();
  else target.point.copy(temp1);
  target.distance = closestDistance, target.faceIndex = closestDistanceTriIndex;
  return target;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ThreeRayIntersectUtilities.js
import { Vector3 as Vector36, Vector2 as Vector23, Triangle as Triangle2, DoubleSide, BackSide, REVISION } from "three";
var IS_GT_REVISION_169 = parseInt(REVISION) >= 169;
var IS_LT_REVISION_161 = parseInt(REVISION) <= 161;
var _vA = /* @__PURE__ */ new Vector36();
var _vB = /* @__PURE__ */ new Vector36();
var _vC = /* @__PURE__ */ new Vector36();
var _uvA = /* @__PURE__ */ new Vector23();
var _uvB = /* @__PURE__ */ new Vector23();
var _uvC = /* @__PURE__ */ new Vector23();
var _normalA = /* @__PURE__ */ new Vector36();
var _normalB = /* @__PURE__ */ new Vector36();
var _normalC = /* @__PURE__ */ new Vector36();
var _intersectionPoint = /* @__PURE__ */ new Vector36();
function checkIntersection(ray, pA, pB, pC, point, side, near, far) {
  let intersect;
  if (side === BackSide) {
    intersect = ray.intersectTriangle(pC, pB, pA, true, point);
  } else {
    intersect = ray.intersectTriangle(pA, pB, pC, side !== DoubleSide, point);
  }
  if (intersect === null) return null;
  const distance = ray.origin.distanceTo(point);
  if (distance < near || distance > far) return null;
  return {
    distance,
    point: point.clone()
  };
}
function checkBufferGeometryIntersection(ray, position, normal, uv, uv1, a, b, c, side, near, far) {
  _vA.fromBufferAttribute(position, a);
  _vB.fromBufferAttribute(position, b);
  _vC.fromBufferAttribute(position, c);
  const intersection = checkIntersection(ray, _vA, _vB, _vC, _intersectionPoint, side, near, far);
  if (intersection) {
    if (uv) {
      _uvA.fromBufferAttribute(uv, a);
      _uvB.fromBufferAttribute(uv, b);
      _uvC.fromBufferAttribute(uv, c);
      intersection.uv = new Vector23();
      const res = Triangle2.getInterpolation(_intersectionPoint, _vA, _vB, _vC, _uvA, _uvB, _uvC, intersection.uv);
      if (!IS_GT_REVISION_169) {
        intersection.uv = res;
      }
    }
    if (uv1) {
      _uvA.fromBufferAttribute(uv1, a);
      _uvB.fromBufferAttribute(uv1, b);
      _uvC.fromBufferAttribute(uv1, c);
      intersection.uv1 = new Vector23();
      const res = Triangle2.getInterpolation(_intersectionPoint, _vA, _vB, _vC, _uvA, _uvB, _uvC, intersection.uv1);
      if (!IS_GT_REVISION_169) {
        intersection.uv1 = res;
      }
      if (IS_LT_REVISION_161) {
        intersection.uv2 = intersection.uv1;
      }
    }
    if (normal) {
      _normalA.fromBufferAttribute(normal, a);
      _normalB.fromBufferAttribute(normal, b);
      _normalC.fromBufferAttribute(normal, c);
      intersection.normal = new Vector36();
      const res = Triangle2.getInterpolation(_intersectionPoint, _vA, _vB, _vC, _normalA, _normalB, _normalC, intersection.normal);
      if (intersection.normal.dot(ray.direction) > 0) {
        intersection.normal.multiplyScalar(-1);
      }
      if (!IS_GT_REVISION_169) {
        intersection.normal = res;
      }
    }
    const face = {
      a,
      b,
      c,
      normal: new Vector36(),
      materialIndex: 0
    };
    Triangle2.getNormal(_vA, _vB, _vC, face.normal);
    intersection.face = face;
    intersection.faceIndex = a;
    if (IS_GT_REVISION_169) {
      const barycoord = new Vector36();
      Triangle2.getBarycoord(_intersectionPoint, _vA, _vB, _vC, barycoord);
      intersection.barycoord = barycoord;
    }
  }
  return intersection;
}
function getSide(materialOrSide) {
  return materialOrSide && materialOrSide.isMaterial ? materialOrSide.side : materialOrSide;
}
function intersectTri(geometry, materialOrSide, ray, tri, intersections, near, far) {
  const triOffset = tri * 3;
  let a = triOffset + 0;
  let b = triOffset + 1;
  let c = triOffset + 2;
  const { index, groups } = geometry;
  if (geometry.index) {
    a = index.getX(a);
    b = index.getX(b);
    c = index.getX(c);
  }
  const { position, normal, uv, uv1 } = geometry.attributes;
  if (Array.isArray(materialOrSide)) {
    const firstIndex = tri * 3;
    for (let i = 0, l = groups.length; i < l; i++) {
      const { start, count, materialIndex } = groups[i];
      if (firstIndex >= start && firstIndex < start + count) {
        const side = getSide(materialOrSide[materialIndex]);
        const intersection = checkBufferGeometryIntersection(ray, position, normal, uv, uv1, a, b, c, side, near, far);
        if (intersection) {
          intersection.faceIndex = tri;
          intersection.face.materialIndex = materialIndex;
          if (intersections) {
            intersections.push(intersection);
          } else {
            return intersection;
          }
        }
      }
    }
  } else {
    const side = getSide(materialOrSide);
    const intersection = checkBufferGeometryIntersection(ray, position, normal, uv, uv1, a, b, c, side, near, far);
    if (intersection) {
      intersection.faceIndex = tri;
      intersection.face.materialIndex = 0;
      if (intersections) {
        intersections.push(intersection);
      } else {
        return intersection;
      }
    }
  }
  return null;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/TriangleUtilities.js
import { Vector2 as Vector24, Vector3 as Vector37, Triangle as Triangle3 } from "three";
function setTriangle(tri, i, index, pos) {
  const ta = tri.a;
  const tb = tri.b;
  const tc = tri.c;
  let i0 = i;
  let i1 = i + 1;
  let i2 = i + 2;
  if (index) {
    i0 = index.getX(i0);
    i1 = index.getX(i1);
    i2 = index.getX(i2);
  }
  ta.x = pos.getX(i0);
  ta.y = pos.getY(i0);
  ta.z = pos.getZ(i0);
  tb.x = pos.getX(i1);
  tb.y = pos.getY(i1);
  tb.z = pos.getZ(i1);
  tc.x = pos.getX(i2);
  tc.y = pos.getY(i2);
  tc.z = pos.getZ(i2);
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/iterationUtils.generated.js
function intersectTris(bvh, materialOrSide, ray, offset, count, intersections, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  for (let i = offset, end = offset + count; i < end; i++) {
    intersectTri(geometry, materialOrSide, ray, i, intersections, near, far);
  }
}
function intersectClosestTri(bvh, materialOrSide, ray, offset, count, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  let dist = Infinity;
  let res = null;
  for (let i = offset, end = offset + count; i < end; i++) {
    let intersection;
    intersection = intersectTri(geometry, materialOrSide, ray, i, null, near, far);
    if (intersection && intersection.distance < dist) {
      res = intersection;
      dist = intersection.distance;
    }
  }
  return res;
}
function iterateOverTriangles(offset, count, bvh, intersectsTriangleFunc, contained, depth, triangle4) {
  const { geometry } = bvh;
  const { index } = geometry;
  const pos = geometry.attributes.position;
  for (let i = offset, l = count + offset; i < l; i++) {
    let tri;
    tri = i;
    setTriangle(triangle4, tri * 3, index, pos);
    triangle4.needsUpdate = true;
    if (intersectsTriangleFunc(triangle4, tri, contained, depth)) {
      return true;
    }
  }
  return false;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/refit.generated.js
function refit(bvh, nodeIndices = null) {
  if (nodeIndices && Array.isArray(nodeIndices)) {
    nodeIndices = new Set(nodeIndices);
  }
  const geometry = bvh.geometry;
  const indexArr = geometry.index ? geometry.index.array : null;
  const posAttr = geometry.attributes.position;
  let buffer, uint32Array, uint16Array, float32Array;
  let byteOffset = 0;
  const roots = bvh._roots;
  for (let i = 0, l = roots.length; i < l; i++) {
    buffer = roots[i];
    uint32Array = new Uint32Array(buffer);
    uint16Array = new Uint16Array(buffer);
    float32Array = new Float32Array(buffer);
    _traverse2(0, byteOffset);
    byteOffset += buffer.byteLength;
  }
  function _traverse2(nodeIndex32, byteOffset2, force = false) {
    const nodeIndex16 = nodeIndex32 * 2;
    if (IS_LEAF(nodeIndex16, uint16Array)) {
      const offset = OFFSET(nodeIndex32, uint32Array);
      const count = COUNT(nodeIndex16, uint16Array);
      let minx = Infinity;
      let miny = Infinity;
      let minz = Infinity;
      let maxx = -Infinity;
      let maxy = -Infinity;
      let maxz = -Infinity;
      for (let i = 3 * offset, l = 3 * (offset + count); i < l; i++) {
        let index = indexArr[i];
        const x = posAttr.getX(index);
        const y = posAttr.getY(index);
        const z = posAttr.getZ(index);
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
        if (z < minz) minz = z;
        if (z > maxz) maxz = z;
      }
      if (float32Array[nodeIndex32 + 0] !== minx || float32Array[nodeIndex32 + 1] !== miny || float32Array[nodeIndex32 + 2] !== minz || float32Array[nodeIndex32 + 3] !== maxx || float32Array[nodeIndex32 + 4] !== maxy || float32Array[nodeIndex32 + 5] !== maxz) {
        float32Array[nodeIndex32 + 0] = minx;
        float32Array[nodeIndex32 + 1] = miny;
        float32Array[nodeIndex32 + 2] = minz;
        float32Array[nodeIndex32 + 3] = maxx;
        float32Array[nodeIndex32 + 4] = maxy;
        float32Array[nodeIndex32 + 5] = maxz;
        return true;
      } else {
        return false;
      }
    } else {
      const left = LEFT_NODE(nodeIndex32);
      const right = RIGHT_NODE(nodeIndex32, uint32Array);
      let forceChildren = force;
      let includesLeft = false;
      let includesRight = false;
      if (nodeIndices) {
        if (!forceChildren) {
          const leftNodeId = left / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          const rightNodeId = right / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          includesLeft = nodeIndices.has(leftNodeId);
          includesRight = nodeIndices.has(rightNodeId);
          forceChildren = !includesLeft && !includesRight;
        }
      } else {
        includesLeft = true;
        includesRight = true;
      }
      const traverseLeft = forceChildren || includesLeft;
      const traverseRight = forceChildren || includesRight;
      let leftChange = false;
      if (traverseLeft) {
        leftChange = _traverse2(left, byteOffset2, forceChildren);
      }
      let rightChange = false;
      if (traverseRight) {
        rightChange = _traverse2(right, byteOffset2, forceChildren);
      }
      const didChange = leftChange || rightChange;
      if (didChange) {
        for (let i = 0; i < 3; i++) {
          const left_i = left + i;
          const right_i = right + i;
          const minLeftValue = float32Array[left_i];
          const maxLeftValue = float32Array[left_i + 3];
          const minRightValue = float32Array[right_i];
          const maxRightValue = float32Array[right_i + 3];
          float32Array[nodeIndex32 + i] = minLeftValue < minRightValue ? minLeftValue : minRightValue;
          float32Array[nodeIndex32 + i + 3] = maxLeftValue > maxRightValue ? maxLeftValue : maxRightValue;
        }
      }
      return didChange;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/intersectUtils.js
function intersectsNodeBounds(nodeIndex32, array, ray, near, far) {
  let tmin, tmax, tymin, tymax, tzmin, tzmax;
  const invdirx = 1 / ray.direction.x, invdiry = 1 / ray.direction.y, invdirz = 1 / ray.direction.z;
  const ox = ray.origin.x;
  const oy = ray.origin.y;
  const oz = ray.origin.z;
  let minx = array[nodeIndex32];
  let maxx = array[nodeIndex32 + 3];
  let miny = array[nodeIndex32 + 1];
  let maxy = array[nodeIndex32 + 3 + 1];
  let minz = array[nodeIndex32 + 2];
  let maxz = array[nodeIndex32 + 3 + 2];
  if (invdirx >= 0) {
    tmin = (minx - ox) * invdirx;
    tmax = (maxx - ox) * invdirx;
  } else {
    tmin = (maxx - ox) * invdirx;
    tmax = (minx - ox) * invdirx;
  }
  if (invdiry >= 0) {
    tymin = (miny - oy) * invdiry;
    tymax = (maxy - oy) * invdiry;
  } else {
    tymin = (maxy - oy) * invdiry;
    tymax = (miny - oy) * invdiry;
  }
  if (tmin > tymax || tymin > tmax) return false;
  if (tymin > tmin || isNaN(tmin)) tmin = tymin;
  if (tymax < tmax || isNaN(tmax)) tmax = tymax;
  if (invdirz >= 0) {
    tzmin = (minz - oz) * invdirz;
    tzmax = (maxz - oz) * invdirz;
  } else {
    tzmin = (maxz - oz) * invdirz;
    tzmax = (minz - oz) * invdirz;
  }
  if (tmin > tzmax || tzmin > tmax) return false;
  if (tzmin > tmin || tmin !== tmin) tmin = tzmin;
  if (tzmax < tmax || tmax !== tmax) tmax = tzmax;
  return tmin <= far && tmax >= near;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/utils/iterationUtils_indirect.generated.js
function intersectTris_indirect(bvh, materialOrSide, ray, offset, count, intersections, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  for (let i = offset, end = offset + count; i < end; i++) {
    let vi = _indirectBuffer ? _indirectBuffer[i] : i;
    intersectTri(geometry, materialOrSide, ray, vi, intersections, near, far);
  }
}
function intersectClosestTri_indirect(bvh, materialOrSide, ray, offset, count, near, far) {
  const { geometry, _indirectBuffer } = bvh;
  let dist = Infinity;
  let res = null;
  for (let i = offset, end = offset + count; i < end; i++) {
    let intersection;
    intersection = intersectTri(geometry, materialOrSide, ray, _indirectBuffer ? _indirectBuffer[i] : i, null, near, far);
    if (intersection && intersection.distance < dist) {
      res = intersection;
      dist = intersection.distance;
    }
  }
  return res;
}
function iterateOverTriangles_indirect(offset, count, bvh, intersectsTriangleFunc, contained, depth, triangle4) {
  const { geometry } = bvh;
  const { index } = geometry;
  const pos = geometry.attributes.position;
  for (let i = offset, l = count + offset; i < l; i++) {
    let tri;
    tri = bvh.resolveTriangleIndex(i);
    setTriangle(triangle4, tri * 3, index, pos);
    triangle4.needsUpdate = true;
    if (intersectsTriangleFunc(triangle4, tri, contained, depth)) {
      return true;
    }
  }
  return false;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycast.generated.js
function raycast(bvh, root, materialOrSide, ray, intersects, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    _raycast(0, bvh, materialOrSide, ray, intersects, near, far);
  }
  BufferStack.clearBuffer();
}
function _raycast(nodeIndex32, bvh, materialOrSide, ray, intersects, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  const nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    intersectTris(bvh, materialOrSide, ray, offset, count, intersects, near, far);
  } else {
    const leftIndex = LEFT_NODE(nodeIndex32);
    if (intersectsNodeBounds(leftIndex, float32Array, ray, near, far)) {
      _raycast(leftIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
    const rightIndex = RIGHT_NODE(nodeIndex32, uint32Array);
    if (intersectsNodeBounds(rightIndex, float32Array, ray, near, far)) {
      _raycast(rightIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycastFirst.generated.js
var _xyzFields = ["x", "y", "z"];
function raycastFirst(bvh, root, materialOrSide, ray, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  let result = null;
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    result = _raycastFirst(0, bvh, materialOrSide, ray, near, far);
  }
  BufferStack.clearBuffer();
  return result;
}
function _raycastFirst(nodeIndex32, bvh, materialOrSide, ray, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    return intersectClosestTri(bvh, materialOrSide, ray, offset, count, near, far);
  } else {
    const splitAxis = SPLIT_AXIS(nodeIndex32, uint32Array);
    const xyzAxis = _xyzFields[splitAxis];
    const rayDir = ray.direction[xyzAxis];
    const leftToRight = rayDir >= 0;
    let c1, c2;
    if (leftToRight) {
      c1 = LEFT_NODE(nodeIndex32);
      c2 = RIGHT_NODE(nodeIndex32, uint32Array);
    } else {
      c1 = RIGHT_NODE(nodeIndex32, uint32Array);
      c2 = LEFT_NODE(nodeIndex32);
    }
    const c1Intersection = intersectsNodeBounds(c1, float32Array, ray, near, far);
    const c1Result = c1Intersection ? _raycastFirst(c1, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result) {
      const point = c1Result.point[xyzAxis];
      const isOutside = leftToRight ? point <= float32Array[c2 + splitAxis] : (
        // min bounding data
        point >= float32Array[c2 + splitAxis + 3]
      );
      if (isOutside) {
        return c1Result;
      }
    }
    const c2Intersection = intersectsNodeBounds(c2, float32Array, ray, near, far);
    const c2Result = c2Intersection ? _raycastFirst(c2, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result && c2Result) {
      return c1Result.distance <= c2Result.distance ? c1Result : c2Result;
    } else {
      return c1Result || c2Result || null;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/intersectsGeometry.generated.js
import { Box3 as Box35, Matrix4 as Matrix43 } from "three";
var boundingBox = /* @__PURE__ */ new Box35();
var triangle = /* @__PURE__ */ new ExtendedTriangle();
var triangle2 = /* @__PURE__ */ new ExtendedTriangle();
var invertedMat = /* @__PURE__ */ new Matrix43();
var obb = /* @__PURE__ */ new OrientedBox();
var obb2 = /* @__PURE__ */ new OrientedBox();
function intersectsGeometry(bvh, root, otherGeometry, geometryToBvh) {
  BufferStack.setBuffer(bvh._roots[root]);
  const result = _intersectsGeometry(0, bvh, otherGeometry, geometryToBvh);
  BufferStack.clearBuffer();
  return result;
}
function _intersectsGeometry(nodeIndex32, bvh, otherGeometry, geometryToBvh, cachedObb = null) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  if (cachedObb === null) {
    if (!otherGeometry.boundingBox) {
      otherGeometry.computeBoundingBox();
    }
    obb.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
    cachedObb = obb;
  }
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const thisGeometry = bvh.geometry;
    const thisIndex = thisGeometry.index;
    const thisPos = thisGeometry.attributes.position;
    const otherIndex = otherGeometry.index;
    const otherPos = otherGeometry.attributes.position;
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    invertedMat.copy(geometryToBvh).invert();
    if (otherGeometry.boundsTree) {
      arrayToBox(BOUNDING_DATA_INDEX(nodeIndex32), float32Array, obb2);
      obb2.matrix.copy(invertedMat);
      obb2.needsUpdate = true;
      const res = otherGeometry.boundsTree.shapecast({
        intersectsBounds: (box) => obb2.intersectsBox(box),
        intersectsTriangle: (tri) => {
          tri.a.applyMatrix4(geometryToBvh);
          tri.b.applyMatrix4(geometryToBvh);
          tri.c.applyMatrix4(geometryToBvh);
          tri.needsUpdate = true;
          for (let i = offset * 3, l = (count + offset) * 3; i < l; i += 3) {
            setTriangle(triangle2, i, thisIndex, thisPos);
            triangle2.needsUpdate = true;
            if (tri.intersectsTriangle(triangle2)) {
              return true;
            }
          }
          return false;
        }
      });
      return res;
    } else {
      const otherTriangleCount = getTriCount(otherGeometry);
      for (let i = offset * 3, l = (count + offset) * 3; i < l; i += 3) {
        setTriangle(triangle, i, thisIndex, thisPos);
        triangle.a.applyMatrix4(invertedMat);
        triangle.b.applyMatrix4(invertedMat);
        triangle.c.applyMatrix4(invertedMat);
        triangle.needsUpdate = true;
        for (let i2 = 0, l2 = otherTriangleCount * 3; i2 < l2; i2 += 3) {
          setTriangle(triangle2, i2, otherIndex, otherPos);
          triangle2.needsUpdate = true;
          if (triangle.intersectsTriangle(triangle2)) {
            return true;
          }
        }
      }
    }
  } else {
    const left = LEFT_NODE(nodeIndex32);
    const right = RIGHT_NODE(nodeIndex32, uint32Array);
    arrayToBox(BOUNDING_DATA_INDEX(left), float32Array, boundingBox);
    const leftIntersection = cachedObb.intersectsBox(boundingBox) && _intersectsGeometry(left, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (leftIntersection) return true;
    arrayToBox(BOUNDING_DATA_INDEX(right), float32Array, boundingBox);
    const rightIntersection = cachedObb.intersectsBox(boundingBox) && _intersectsGeometry(right, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (rightIntersection) return true;
    return false;
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/closestPointToGeometry.generated.js
import { Matrix4 as Matrix44, Vector3 as Vector38 } from "three";
var tempMatrix = /* @__PURE__ */ new Matrix44();
var obb3 = /* @__PURE__ */ new OrientedBox();
var obb22 = /* @__PURE__ */ new OrientedBox();
var temp12 = /* @__PURE__ */ new Vector38();
var temp2 = /* @__PURE__ */ new Vector38();
var temp3 = /* @__PURE__ */ new Vector38();
var temp4 = /* @__PURE__ */ new Vector38();
function closestPointToGeometry(bvh, otherGeometry, geometryToBvh, target1 = {}, target2 = {}, minThreshold = 0, maxThreshold = Infinity) {
  if (!otherGeometry.boundingBox) {
    otherGeometry.computeBoundingBox();
  }
  obb3.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
  obb3.needsUpdate = true;
  const geometry = bvh.geometry;
  const pos = geometry.attributes.position;
  const index = geometry.index;
  const otherPos = otherGeometry.attributes.position;
  const otherIndex = otherGeometry.index;
  const triangle4 = ExtendedTrianglePool.getPrimitive();
  const triangle23 = ExtendedTrianglePool.getPrimitive();
  let tempTarget1 = temp12;
  let tempTargetDest1 = temp2;
  let tempTarget2 = null;
  let tempTargetDest2 = null;
  if (target2) {
    tempTarget2 = temp3;
    tempTargetDest2 = temp4;
  }
  let closestDistance = Infinity;
  let closestDistanceTriIndex = null;
  let closestDistanceOtherTriIndex = null;
  tempMatrix.copy(geometryToBvh).invert();
  obb22.matrix.copy(tempMatrix);
  bvh.shapecast(
    {
      boundsTraverseOrder: (box) => {
        return obb3.distanceToBox(box);
      },
      intersectsBounds: (box, isLeaf, score) => {
        if (score < closestDistance && score < maxThreshold) {
          if (isLeaf) {
            obb22.min.copy(box.min);
            obb22.max.copy(box.max);
            obb22.needsUpdate = true;
          }
          return true;
        }
        return false;
      },
      intersectsRange: (offset, count) => {
        if (otherGeometry.boundsTree) {
          const otherBvh = otherGeometry.boundsTree;
          return otherBvh.shapecast({
            boundsTraverseOrder: (box) => {
              return obb22.distanceToBox(box);
            },
            intersectsBounds: (box, isLeaf, score) => {
              return score < closestDistance && score < maxThreshold;
            },
            intersectsRange: (otherOffset, otherCount) => {
              for (let i2 = otherOffset, l2 = otherOffset + otherCount; i2 < l2; i2++) {
                setTriangle(triangle23, 3 * i2, otherIndex, otherPos);
                triangle23.a.applyMatrix4(geometryToBvh);
                triangle23.b.applyMatrix4(geometryToBvh);
                triangle23.c.applyMatrix4(geometryToBvh);
                triangle23.needsUpdate = true;
                for (let i = offset, l = offset + count; i < l; i++) {
                  setTriangle(triangle4, 3 * i, index, pos);
                  triangle4.needsUpdate = true;
                  const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
                  if (dist < closestDistance) {
                    tempTargetDest1.copy(tempTarget1);
                    if (tempTargetDest2) {
                      tempTargetDest2.copy(tempTarget2);
                    }
                    closestDistance = dist;
                    closestDistanceTriIndex = i;
                    closestDistanceOtherTriIndex = i2;
                  }
                  if (dist < minThreshold) {
                    return true;
                  }
                }
              }
            }
          });
        } else {
          const triCount = getTriCount(otherGeometry);
          for (let i2 = 0, l2 = triCount; i2 < l2; i2++) {
            setTriangle(triangle23, 3 * i2, otherIndex, otherPos);
            triangle23.a.applyMatrix4(geometryToBvh);
            triangle23.b.applyMatrix4(geometryToBvh);
            triangle23.c.applyMatrix4(geometryToBvh);
            triangle23.needsUpdate = true;
            for (let i = offset, l = offset + count; i < l; i++) {
              setTriangle(triangle4, 3 * i, index, pos);
              triangle4.needsUpdate = true;
              const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
              if (dist < closestDistance) {
                tempTargetDest1.copy(tempTarget1);
                if (tempTargetDest2) {
                  tempTargetDest2.copy(tempTarget2);
                }
                closestDistance = dist;
                closestDistanceTriIndex = i;
                closestDistanceOtherTriIndex = i2;
              }
              if (dist < minThreshold) {
                return true;
              }
            }
          }
        }
      }
    }
  );
  ExtendedTrianglePool.releasePrimitive(triangle4);
  ExtendedTrianglePool.releasePrimitive(triangle23);
  if (closestDistance === Infinity) {
    return null;
  }
  if (!target1.point) {
    target1.point = tempTargetDest1.clone();
  } else {
    target1.point.copy(tempTargetDest1);
  }
  target1.distance = closestDistance, target1.faceIndex = closestDistanceTriIndex;
  if (target2) {
    if (!target2.point) target2.point = tempTargetDest2.clone();
    else target2.point.copy(tempTargetDest2);
    target2.point.applyMatrix4(tempMatrix);
    tempTargetDest1.applyMatrix4(tempMatrix);
    target2.distance = tempTargetDest1.sub(target2.point).length();
    target2.faceIndex = closestDistanceOtherTriIndex;
  }
  return target1;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/refit_indirect.generated.js
function refit_indirect(bvh, nodeIndices = null) {
  if (nodeIndices && Array.isArray(nodeIndices)) {
    nodeIndices = new Set(nodeIndices);
  }
  const geometry = bvh.geometry;
  const indexArr = geometry.index ? geometry.index.array : null;
  const posAttr = geometry.attributes.position;
  let buffer, uint32Array, uint16Array, float32Array;
  let byteOffset = 0;
  const roots = bvh._roots;
  for (let i = 0, l = roots.length; i < l; i++) {
    buffer = roots[i];
    uint32Array = new Uint32Array(buffer);
    uint16Array = new Uint16Array(buffer);
    float32Array = new Float32Array(buffer);
    _traverse2(0, byteOffset);
    byteOffset += buffer.byteLength;
  }
  function _traverse2(nodeIndex32, byteOffset2, force = false) {
    const nodeIndex16 = nodeIndex32 * 2;
    if (IS_LEAF(nodeIndex16, uint16Array)) {
      const offset = OFFSET(nodeIndex32, uint32Array);
      const count = COUNT(nodeIndex16, uint16Array);
      let minx = Infinity;
      let miny = Infinity;
      let minz = Infinity;
      let maxx = -Infinity;
      let maxy = -Infinity;
      let maxz = -Infinity;
      for (let i = offset, l = offset + count; i < l; i++) {
        const t = 3 * bvh.resolveTriangleIndex(i);
        for (let j = 0; j < 3; j++) {
          let index = t + j;
          index = indexArr ? indexArr[index] : index;
          const x = posAttr.getX(index);
          const y = posAttr.getY(index);
          const z = posAttr.getZ(index);
          if (x < minx) minx = x;
          if (x > maxx) maxx = x;
          if (y < miny) miny = y;
          if (y > maxy) maxy = y;
          if (z < minz) minz = z;
          if (z > maxz) maxz = z;
        }
      }
      if (float32Array[nodeIndex32 + 0] !== minx || float32Array[nodeIndex32 + 1] !== miny || float32Array[nodeIndex32 + 2] !== minz || float32Array[nodeIndex32 + 3] !== maxx || float32Array[nodeIndex32 + 4] !== maxy || float32Array[nodeIndex32 + 5] !== maxz) {
        float32Array[nodeIndex32 + 0] = minx;
        float32Array[nodeIndex32 + 1] = miny;
        float32Array[nodeIndex32 + 2] = minz;
        float32Array[nodeIndex32 + 3] = maxx;
        float32Array[nodeIndex32 + 4] = maxy;
        float32Array[nodeIndex32 + 5] = maxz;
        return true;
      } else {
        return false;
      }
    } else {
      const left = LEFT_NODE(nodeIndex32);
      const right = RIGHT_NODE(nodeIndex32, uint32Array);
      let forceChildren = force;
      let includesLeft = false;
      let includesRight = false;
      if (nodeIndices) {
        if (!forceChildren) {
          const leftNodeId = left / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          const rightNodeId = right / UINT32_PER_NODE + byteOffset2 / BYTES_PER_NODE;
          includesLeft = nodeIndices.has(leftNodeId);
          includesRight = nodeIndices.has(rightNodeId);
          forceChildren = !includesLeft && !includesRight;
        }
      } else {
        includesLeft = true;
        includesRight = true;
      }
      const traverseLeft = forceChildren || includesLeft;
      const traverseRight = forceChildren || includesRight;
      let leftChange = false;
      if (traverseLeft) {
        leftChange = _traverse2(left, byteOffset2, forceChildren);
      }
      let rightChange = false;
      if (traverseRight) {
        rightChange = _traverse2(right, byteOffset2, forceChildren);
      }
      const didChange = leftChange || rightChange;
      if (didChange) {
        for (let i = 0; i < 3; i++) {
          const left_i = left + i;
          const right_i = right + i;
          const minLeftValue = float32Array[left_i];
          const maxLeftValue = float32Array[left_i + 3];
          const minRightValue = float32Array[right_i];
          const maxRightValue = float32Array[right_i + 3];
          float32Array[nodeIndex32 + i] = minLeftValue < minRightValue ? minLeftValue : minRightValue;
          float32Array[nodeIndex32 + i + 3] = maxLeftValue > maxRightValue ? maxLeftValue : maxRightValue;
        }
      }
      return didChange;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycast_indirect.generated.js
function raycast_indirect(bvh, root, materialOrSide, ray, intersects, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    _raycast2(0, bvh, materialOrSide, ray, intersects, near, far);
  }
  BufferStack.clearBuffer();
}
function _raycast2(nodeIndex32, bvh, materialOrSide, ray, intersects, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  const nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    intersectTris_indirect(bvh, materialOrSide, ray, offset, count, intersects, near, far);
  } else {
    const leftIndex = LEFT_NODE(nodeIndex32);
    if (intersectsNodeBounds(leftIndex, float32Array, ray, near, far)) {
      _raycast2(leftIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
    const rightIndex = RIGHT_NODE(nodeIndex32, uint32Array);
    if (intersectsNodeBounds(rightIndex, float32Array, ray, near, far)) {
      _raycast2(rightIndex, bvh, materialOrSide, ray, intersects, near, far);
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/raycastFirst_indirect.generated.js
var _xyzFields2 = ["x", "y", "z"];
function raycastFirst_indirect(bvh, root, materialOrSide, ray, near, far) {
  BufferStack.setBuffer(bvh._roots[root]);
  let result = null;
  if (intersectsNodeBounds(0, BufferStack.float32Array, ray, near, far)) {
    result = _raycastFirst2(0, bvh, materialOrSide, ray, near, far);
  }
  BufferStack.clearBuffer();
  return result;
}
function _raycastFirst2(nodeIndex32, bvh, materialOrSide, ray, near, far) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    return intersectClosestTri_indirect(bvh, materialOrSide, ray, offset, count, near, far);
  } else {
    const splitAxis = SPLIT_AXIS(nodeIndex32, uint32Array);
    const xyzAxis = _xyzFields2[splitAxis];
    const rayDir = ray.direction[xyzAxis];
    const leftToRight = rayDir >= 0;
    let c1, c2;
    if (leftToRight) {
      c1 = LEFT_NODE(nodeIndex32);
      c2 = RIGHT_NODE(nodeIndex32, uint32Array);
    } else {
      c1 = RIGHT_NODE(nodeIndex32, uint32Array);
      c2 = LEFT_NODE(nodeIndex32);
    }
    const c1Intersection = intersectsNodeBounds(c1, float32Array, ray, near, far);
    const c1Result = c1Intersection ? _raycastFirst2(c1, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result) {
      const point = c1Result.point[xyzAxis];
      const isOutside = leftToRight ? point <= float32Array[c2 + splitAxis] : (
        // min bounding data
        point >= float32Array[c2 + splitAxis + 3]
      );
      if (isOutside) {
        return c1Result;
      }
    }
    const c2Intersection = intersectsNodeBounds(c2, float32Array, ray, near, far);
    const c2Result = c2Intersection ? _raycastFirst2(c2, bvh, materialOrSide, ray, near, far) : null;
    if (c1Result && c2Result) {
      return c1Result.distance <= c2Result.distance ? c1Result : c2Result;
    } else {
      return c1Result || c2Result || null;
    }
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/intersectsGeometry_indirect.generated.js
import { Box3 as Box36, Matrix4 as Matrix45 } from "three";
var boundingBox2 = /* @__PURE__ */ new Box36();
var triangle3 = /* @__PURE__ */ new ExtendedTriangle();
var triangle22 = /* @__PURE__ */ new ExtendedTriangle();
var invertedMat2 = /* @__PURE__ */ new Matrix45();
var obb4 = /* @__PURE__ */ new OrientedBox();
var obb23 = /* @__PURE__ */ new OrientedBox();
function intersectsGeometry_indirect(bvh, root, otherGeometry, geometryToBvh) {
  BufferStack.setBuffer(bvh._roots[root]);
  const result = _intersectsGeometry2(0, bvh, otherGeometry, geometryToBvh);
  BufferStack.clearBuffer();
  return result;
}
function _intersectsGeometry2(nodeIndex32, bvh, otherGeometry, geometryToBvh, cachedObb = null) {
  const { float32Array, uint16Array, uint32Array } = BufferStack;
  let nodeIndex16 = nodeIndex32 * 2;
  if (cachedObb === null) {
    if (!otherGeometry.boundingBox) {
      otherGeometry.computeBoundingBox();
    }
    obb4.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
    cachedObb = obb4;
  }
  const isLeaf = IS_LEAF(nodeIndex16, uint16Array);
  if (isLeaf) {
    const thisGeometry = bvh.geometry;
    const thisIndex = thisGeometry.index;
    const thisPos = thisGeometry.attributes.position;
    const otherIndex = otherGeometry.index;
    const otherPos = otherGeometry.attributes.position;
    const offset = OFFSET(nodeIndex32, uint32Array);
    const count = COUNT(nodeIndex16, uint16Array);
    invertedMat2.copy(geometryToBvh).invert();
    if (otherGeometry.boundsTree) {
      arrayToBox(BOUNDING_DATA_INDEX(nodeIndex32), float32Array, obb23);
      obb23.matrix.copy(invertedMat2);
      obb23.needsUpdate = true;
      const res = otherGeometry.boundsTree.shapecast({
        intersectsBounds: (box) => obb23.intersectsBox(box),
        intersectsTriangle: (tri) => {
          tri.a.applyMatrix4(geometryToBvh);
          tri.b.applyMatrix4(geometryToBvh);
          tri.c.applyMatrix4(geometryToBvh);
          tri.needsUpdate = true;
          for (let i = offset, l = count + offset; i < l; i++) {
            setTriangle(triangle22, 3 * bvh.resolveTriangleIndex(i), thisIndex, thisPos);
            triangle22.needsUpdate = true;
            if (tri.intersectsTriangle(triangle22)) {
              return true;
            }
          }
          return false;
        }
      });
      return res;
    } else {
      const otherTriangleCount = getTriCount(otherGeometry);
      for (let i = offset, l = count + offset; i < l; i++) {
        const ti = bvh.resolveTriangleIndex(i);
        setTriangle(triangle3, 3 * ti, thisIndex, thisPos);
        triangle3.a.applyMatrix4(invertedMat2);
        triangle3.b.applyMatrix4(invertedMat2);
        triangle3.c.applyMatrix4(invertedMat2);
        triangle3.needsUpdate = true;
        for (let i2 = 0, l2 = otherTriangleCount * 3; i2 < l2; i2 += 3) {
          setTriangle(triangle22, i2, otherIndex, otherPos);
          triangle22.needsUpdate = true;
          if (triangle3.intersectsTriangle(triangle22)) {
            return true;
          }
        }
      }
    }
  } else {
    const left = LEFT_NODE(nodeIndex32);
    const right = RIGHT_NODE(nodeIndex32, uint32Array);
    arrayToBox(BOUNDING_DATA_INDEX(left), float32Array, boundingBox2);
    const leftIntersection = cachedObb.intersectsBox(boundingBox2) && _intersectsGeometry2(left, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (leftIntersection) return true;
    arrayToBox(BOUNDING_DATA_INDEX(right), float32Array, boundingBox2);
    const rightIntersection = cachedObb.intersectsBox(boundingBox2) && _intersectsGeometry2(right, bvh, otherGeometry, geometryToBvh, cachedObb);
    if (rightIntersection) return true;
    return false;
  }
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/cast/closestPointToGeometry_indirect.generated.js
import { Matrix4 as Matrix46, Vector3 as Vector39 } from "three";
var tempMatrix2 = /* @__PURE__ */ new Matrix46();
var obb5 = /* @__PURE__ */ new OrientedBox();
var obb24 = /* @__PURE__ */ new OrientedBox();
var temp13 = /* @__PURE__ */ new Vector39();
var temp22 = /* @__PURE__ */ new Vector39();
var temp32 = /* @__PURE__ */ new Vector39();
var temp42 = /* @__PURE__ */ new Vector39();
function closestPointToGeometry_indirect(bvh, otherGeometry, geometryToBvh, target1 = {}, target2 = {}, minThreshold = 0, maxThreshold = Infinity) {
  if (!otherGeometry.boundingBox) {
    otherGeometry.computeBoundingBox();
  }
  obb5.set(otherGeometry.boundingBox.min, otherGeometry.boundingBox.max, geometryToBvh);
  obb5.needsUpdate = true;
  const geometry = bvh.geometry;
  const pos = geometry.attributes.position;
  const index = geometry.index;
  const otherPos = otherGeometry.attributes.position;
  const otherIndex = otherGeometry.index;
  const triangle4 = ExtendedTrianglePool.getPrimitive();
  const triangle23 = ExtendedTrianglePool.getPrimitive();
  let tempTarget1 = temp13;
  let tempTargetDest1 = temp22;
  let tempTarget2 = null;
  let tempTargetDest2 = null;
  if (target2) {
    tempTarget2 = temp32;
    tempTargetDest2 = temp42;
  }
  let closestDistance = Infinity;
  let closestDistanceTriIndex = null;
  let closestDistanceOtherTriIndex = null;
  tempMatrix2.copy(geometryToBvh).invert();
  obb24.matrix.copy(tempMatrix2);
  bvh.shapecast(
    {
      boundsTraverseOrder: (box) => {
        return obb5.distanceToBox(box);
      },
      intersectsBounds: (box, isLeaf, score) => {
        if (score < closestDistance && score < maxThreshold) {
          if (isLeaf) {
            obb24.min.copy(box.min);
            obb24.max.copy(box.max);
            obb24.needsUpdate = true;
          }
          return true;
        }
        return false;
      },
      intersectsRange: (offset, count) => {
        if (otherGeometry.boundsTree) {
          const otherBvh = otherGeometry.boundsTree;
          return otherBvh.shapecast({
            boundsTraverseOrder: (box) => {
              return obb24.distanceToBox(box);
            },
            intersectsBounds: (box, isLeaf, score) => {
              return score < closestDistance && score < maxThreshold;
            },
            intersectsRange: (otherOffset, otherCount) => {
              for (let i2 = otherOffset, l2 = otherOffset + otherCount; i2 < l2; i2++) {
                const ti2 = otherBvh.resolveTriangleIndex(i2);
                setTriangle(triangle23, 3 * ti2, otherIndex, otherPos);
                triangle23.a.applyMatrix4(geometryToBvh);
                triangle23.b.applyMatrix4(geometryToBvh);
                triangle23.c.applyMatrix4(geometryToBvh);
                triangle23.needsUpdate = true;
                for (let i = offset, l = offset + count; i < l; i++) {
                  const ti = bvh.resolveTriangleIndex(i);
                  setTriangle(triangle4, 3 * ti, index, pos);
                  triangle4.needsUpdate = true;
                  const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
                  if (dist < closestDistance) {
                    tempTargetDest1.copy(tempTarget1);
                    if (tempTargetDest2) {
                      tempTargetDest2.copy(tempTarget2);
                    }
                    closestDistance = dist;
                    closestDistanceTriIndex = i;
                    closestDistanceOtherTriIndex = i2;
                  }
                  if (dist < minThreshold) {
                    return true;
                  }
                }
              }
            }
          });
        } else {
          const triCount = getTriCount(otherGeometry);
          for (let i2 = 0, l2 = triCount; i2 < l2; i2++) {
            setTriangle(triangle23, 3 * i2, otherIndex, otherPos);
            triangle23.a.applyMatrix4(geometryToBvh);
            triangle23.b.applyMatrix4(geometryToBvh);
            triangle23.c.applyMatrix4(geometryToBvh);
            triangle23.needsUpdate = true;
            for (let i = offset, l = offset + count; i < l; i++) {
              const ti = bvh.resolveTriangleIndex(i);
              setTriangle(triangle4, 3 * ti, index, pos);
              triangle4.needsUpdate = true;
              const dist = triangle4.distanceToTriangle(triangle23, tempTarget1, tempTarget2);
              if (dist < closestDistance) {
                tempTargetDest1.copy(tempTarget1);
                if (tempTargetDest2) {
                  tempTargetDest2.copy(tempTarget2);
                }
                closestDistance = dist;
                closestDistanceTriIndex = i;
                closestDistanceOtherTriIndex = i2;
              }
              if (dist < minThreshold) {
                return true;
              }
            }
          }
        }
      }
    }
  );
  ExtendedTrianglePool.releasePrimitive(triangle4);
  ExtendedTrianglePool.releasePrimitive(triangle23);
  if (closestDistance === Infinity) {
    return null;
  }
  if (!target1.point) {
    target1.point = tempTargetDest1.clone();
  } else {
    target1.point.copy(tempTargetDest1);
  }
  target1.distance = closestDistance, target1.faceIndex = closestDistanceTriIndex;
  if (target2) {
    if (!target2.point) target2.point = tempTargetDest2.clone();
    else target2.point.copy(tempTargetDest2);
    target2.point.applyMatrix4(tempMatrix2);
    tempTargetDest1.applyMatrix4(tempMatrix2);
    target2.distance = tempTargetDest1.sub(target2.point).length();
    target2.faceIndex = closestDistanceOtherTriIndex;
  }
  return target1;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/GeometryRayIntersectUtilities.js
function convertRaycastIntersect(hit, object, raycaster) {
  if (hit === null) {
    return null;
  }
  hit.point.applyMatrix4(object.matrixWorld);
  hit.distance = hit.point.distanceTo(raycaster.ray.origin);
  hit.object = object;
  return hit;
}

// ../home/sandbox/node_modules/three-mesh-bvh/src/core/MeshBVH.js
var _obb = /* @__PURE__ */ new OrientedBox();
var _ray = /* @__PURE__ */ new Ray();
var _direction = /* @__PURE__ */ new Vector310();
var _inverseMatrix = /* @__PURE__ */ new Matrix47();
var _worldScale = /* @__PURE__ */ new Vector310();
var _getters = ["getX", "getY", "getZ"];
var MeshBVH = class _MeshBVH extends GeometryBVH {
  /**
   * Generates a representation of the complete bounds tree and the geometry index buffer which
   * can be used to recreate a bounds tree using the `deserialize` function. The `serialize` and
   * `deserialize` functions can be used to generate a MeshBVH asynchronously in a background web
   * worker to prevent the main thread from stuttering. The BVH roots buffer stored in the
   * serialized representation are the same as the ones used by the original BVH so they should
   * not be modified. If `SharedArrayBuffers` are used then the same BVH memory can be used for
   * multiple BVH in multiple WebWorkers.
   *
   * @static
   * @param {MeshBVH} bvh - The BVH to serialize.
   * @param {Object} [options]
   * @param {boolean} [options.cloneBuffers=true] - If `true`, the index and BVH root buffers
   *   are cloned so the serialized data is independent of the live BVH.
   * @returns {SerializedBVH}
   */
  static serialize(bvh, options = {}) {
    options = {
      cloneBuffers: true,
      ...options
    };
    const geometry = bvh.geometry;
    const rootData = bvh._roots;
    const indirectBuffer = bvh._indirectBuffer;
    const indexAttribute = geometry.getIndex();
    const result = {
      version: 1,
      roots: null,
      index: null,
      indirectBuffer: null
    };
    if (options.cloneBuffers) {
      result.roots = rootData.map((root) => root.slice());
      result.index = indexAttribute ? indexAttribute.array.slice() : null;
      result.indirectBuffer = indirectBuffer ? indirectBuffer.slice() : null;
    } else {
      result.roots = rootData;
      result.index = indexAttribute ? indexAttribute.array : null;
      result.indirectBuffer = indirectBuffer;
    }
    return result;
  }
  /**
   * Returns a new MeshBVH instance from the serialized data. `geometry` is the geometry used
   * to generate the original BVH `data` was derived from. The root buffers stored in `data`
   * are set directly on the new BVH so the memory is shared.
   *
   * @static
   * @param {SerializedBVH} data - Serialized BVH data.
   * @param {BufferGeometry} geometry - The geometry the BVH was originally built from.
   * @param {Object} [options]
   * @param {boolean} [options.setIndex=true] - If `true`, sets `geometry.index` from the
   *   serialized index buffer (creating one if none exists).
   * @returns {MeshBVH}
   */
  static deserialize(data, geometry, options = {}) {
    options = {
      setIndex: true,
      indirect: Boolean(data.indirectBuffer),
      ...options
    };
    const { index, roots, indirectBuffer } = data;
    if (!data.version) {
      console.warn(
        "MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."
      );
      fixupVersion0(roots);
    }
    const bvh = new _MeshBVH(geometry, { ...options, [SKIP_GENERATION]: true });
    bvh._roots = roots;
    bvh._indirectBuffer = indirectBuffer || null;
    if (options.setIndex) {
      const indexAttribute = geometry.getIndex();
      if (indexAttribute === null) {
        const newIndex = new BufferAttribute2(data.index, 1, false);
        geometry.setIndex(newIndex);
      } else if (indexAttribute.array !== index) {
        indexAttribute.array.set(index);
        indexAttribute.needsUpdate = true;
      }
    }
    return bvh;
    function fixupVersion0(roots2) {
      for (let rootIndex = 0; rootIndex < roots2.length; rootIndex++) {
        const root = roots2[rootIndex];
        const uint32Array = new Uint32Array(root);
        const uint16Array = new Uint16Array(root);
        for (let node = 0, l = root.byteLength / BYTES_PER_NODE; node < l; node++) {
          const node32Index = UINT32_PER_NODE * node;
          const node16Index = 2 * node32Index;
          if (!IS_LEAF(node16Index, uint16Array)) {
            uint32Array[node32Index + 6] = uint32Array[node32Index + 6] / UINT32_PER_NODE - node;
          }
        }
      }
    }
  }
  get primitiveStride() {
    return 3;
  }
  /**
   * Helper function for use when `indirect` is set to true. This function takes a triangle
   * index in the BVH layout and returns the associated triangle index in the geometry index
   * buffer or position attribute.
   * @type {function(number): number}
   * @readonly
   */
  get resolveTriangleIndex() {
    return this.resolvePrimitiveIndex;
  }
  constructor(geometry, options = {}) {
    if (options.maxLeafTris) {
      console.warn('MeshBVH: "maxLeafTris" option has been deprecated. Use "targetLeafSize", instead.');
      options = {
        ...options,
        targetLeafSize: options.maxLeafTris
      };
    }
    super(geometry, options);
  }
  /**
   * Adjusts all triangle offsets stored in the BVH by the given offset. This is useful when the
   * triangle data has been compacted or shifted in the geometry buffers (e.g. in `BatchedMesh`
   * when geometries are compacted using the 'optimize' function or constructing a 'merged' BVH).
   * This function only adjusts the BVH to point to different triangles in the geometry. The
   * geometry's index buffer and/or position attributes must be updated separately to match.
   *
   * @param {number} offset
   * @returns {void}
   */
  // implement abstract methods from BVH base class
  shiftTriangleOffsets(offset) {
    return super.shiftPrimitiveOffsets(offset);
  }
  // write primitive bounds to the buffer - used only for validateBounds at the moment
  writePrimitiveBounds(i, targetBuffer, baseIndex) {
    const geometry = this.geometry;
    const indirectBuffer = this._indirectBuffer;
    const posAttr = geometry.attributes.position;
    const index = geometry.index ? geometry.index.array : null;
    const tri = indirectBuffer ? indirectBuffer[i] : i;
    const tri3 = tri * 3;
    let ai = tri3 + 0;
    let bi = tri3 + 1;
    let ci = tri3 + 2;
    if (index) {
      ai = index[ai];
      bi = index[bi];
      ci = index[ci];
    }
    for (let el = 0; el < 3; el++) {
      const a = posAttr[_getters[el]](ai);
      const b = posAttr[_getters[el]](bi);
      const c = posAttr[_getters[el]](ci);
      let min = a;
      if (b < min) min = b;
      if (c < min) min = c;
      let max = a;
      if (b > max) max = b;
      if (c > max) max = c;
      targetBuffer[baseIndex + el] = min;
      targetBuffer[baseIndex + el + 3] = max;
    }
    return targetBuffer;
  }
  // precomputes the bounding box for each triangle; required for quickly calculating tree splits.
  // result is an array of size count * 6 where triangle i maps to a
  // [x_center, x_delta, y_center, y_delta, z_center, z_delta] tuple starting at index (i - offset) * 6,
  // representing the center and half-extent in each dimension of triangle i
  computePrimitiveBounds(offset, count, targetBuffer) {
    const geometry = this.geometry;
    const indirectBuffer = this._indirectBuffer;
    const posAttr = geometry.attributes.position;
    const index = geometry.index ? geometry.index.array : null;
    const normalized = posAttr.normalized;
    if (offset < 0 || count + offset - targetBuffer.offset > targetBuffer.length / 6) {
      throw new Error("MeshBVH: compute triangle bounds range is invalid.");
    }
    const posArr = posAttr.array;
    const bufferOffset = posAttr.offset || 0;
    let stride = 3;
    if (posAttr.isInterleavedBufferAttribute) {
      stride = posAttr.data.stride;
    }
    const getters = ["getX", "getY", "getZ"];
    const writeOffset = targetBuffer.offset;
    for (let i = offset, l = offset + count; i < l; i++) {
      const tri = indirectBuffer ? indirectBuffer[i] : i;
      const tri3 = tri * 3;
      const boundsIndexOffset = (i - writeOffset) * 6;
      let ai = tri3 + 0;
      let bi = tri3 + 1;
      let ci = tri3 + 2;
      if (index) {
        ai = index[ai];
        bi = index[bi];
        ci = index[ci];
      }
      if (!normalized) {
        ai = ai * stride + bufferOffset;
        bi = bi * stride + bufferOffset;
        ci = ci * stride + bufferOffset;
      }
      for (let el = 0; el < 3; el++) {
        let a, b, c;
        if (normalized) {
          a = posAttr[getters[el]](ai);
          b = posAttr[getters[el]](bi);
          c = posAttr[getters[el]](ci);
        } else {
          a = posArr[ai + el];
          b = posArr[bi + el];
          c = posArr[ci + el];
        }
        let min = a;
        if (b < min) min = b;
        if (c < min) min = c;
        let max = a;
        if (b > max) max = b;
        if (c > max) max = c;
        const halfExtents = (max - min) / 2;
        const el2 = el * 2;
        targetBuffer[boundsIndexOffset + el2 + 0] = min + halfExtents;
        targetBuffer[boundsIndexOffset + el2 + 1] = halfExtents + (Math.abs(min) + halfExtents) * FLOAT32_EPSILON;
      }
    }
    return targetBuffer;
  }
  /**
   * A convenience function for performing a raycast based on a mesh. Results are formed like
   * three.js raycast results in world frame.
   *
   * @param {Object3D} object
   * @param {Raycaster} raycaster
   * @param {Array<Intersection>} [intersects=[]]
   * @returns {Array<Intersection>}
   */
  raycastObject3D(object, raycaster, intersects = []) {
    const { material } = object;
    if (material === void 0) {
      return;
    }
    _inverseMatrix.copy(object.matrixWorld).invert();
    _ray.copy(raycaster.ray).applyMatrix4(_inverseMatrix);
    _worldScale.setFromMatrixScale(object.matrixWorld);
    _direction.copy(_ray.direction).multiply(_worldScale);
    const scaleFactor = _direction.length();
    const near = raycaster.near / scaleFactor;
    const far = raycaster.far / scaleFactor;
    if (raycaster.firstHitOnly === true) {
      let hit = this.raycastFirst(_ray, material, near, far);
      hit = convertRaycastIntersect(hit, object, raycaster);
      if (hit) {
        intersects.push(hit);
      }
    } else {
      const hits = this.raycast(_ray, material, near, far);
      for (let i = 0, l = hits.length; i < l; i++) {
        const hit = convertRaycastIntersect(hits[i], object, raycaster);
        if (hit) {
          intersects.push(hit);
        }
      }
    }
    return intersects;
  }
  /**
   * Refit the node bounds to the current triangle positions. This is quicker than regenerating
   * a new BVH but will not be optimal after significant changes to the vertices. `nodeIndices`
   * is a set of node indices (provided by the `shapecast` function) that need to be refit
   * including all internal nodes.
   *
   * @param {Set<number>|Array<number>|null} [nodeIndices=null]
   */
  refit(nodeIndices = null) {
    const refitFunc = this.indirect ? refit_indirect : refit;
    return refitFunc(this, nodeIndices);
  }
  /* Core Cast Functions */
  /**
   * Returns all raycast triangle hits in unsorted order. It is expected that `ray` is in the
   * frame of the BVH already. Likewise the returned results are also provided in the local
   * frame of the BVH. The `side` identifier is used to determine the side to check when
   * raycasting or a material with the given side field can be passed. If an array of materials
   * is provided then it is expected that the geometry has groups and the appropriate material
   * side is used per group.
   *
   * Note that unlike three.js' Raycaster results the points and distances in the intersections
   * returned from this function are relative to the local frame of the MeshBVH. When using the
   * `acceleratedRaycast` function as an override for `Mesh.raycast` they are transformed into
   * world space to be consistent with three's results.
   *
   * @param {Ray} ray
   * @param {number|Material|Array<Material>} [materialOrSide=FrontSide]
   * @param {number} [near=0]
   * @param {number} [far=Infinity]
   * @returns {Array<Intersection>}
   */
  raycast(ray, materialOrSide = FrontSide, near = 0, far = Infinity) {
    const roots = this._roots;
    const intersects = [];
    const raycastFunc = this.indirect ? raycast_indirect : raycast;
    for (let i = 0, l = roots.length; i < l; i++) {
      raycastFunc(this, i, materialOrSide, ray, intersects, near, far);
    }
    return intersects;
  }
  /**
   * Returns the first raycast hit in the model. This is typically much faster than returning
   * all hits. See `raycast` for information on the side and material options as well as the
   * frame of the returned intersections.
   *
   * @param {Ray} ray
   * @param {number|Material|Array<Material>} [materialOrSide=FrontSide]
   * @param {number} [near=0]
   * @param {number} [far=Infinity]
   * @returns {Intersection|null}
   */
  raycastFirst(ray, materialOrSide = FrontSide, near = 0, far = Infinity) {
    const roots = this._roots;
    let closestResult = null;
    const raycastFirstFunc = this.indirect ? raycastFirst_indirect : raycastFirst;
    for (let i = 0, l = roots.length; i < l; i++) {
      const result = raycastFirstFunc(this, i, materialOrSide, ray, near, far);
      if (result != null && (closestResult == null || result.distance < closestResult.distance)) {
        closestResult = result;
      }
    }
    return closestResult;
  }
  /**
   * Returns whether or not the mesh intersects the given geometry.
   *
   * The `geometryToBvh` parameter is the transform of the geometry in the BVH's local frame.
   *
   * Performance improves considerably if the provided geometry also has a `boundsTree`.
   *
   * @param {BufferGeometry} otherGeometry
   * @param {Matrix4} geometryToBvh - Transform of `otherGeometry` into the local space of
   *   this BVH.
   * @returns {boolean}
   */
  intersectsGeometry(otherGeometry, geomToMesh) {
    let result = false;
    const roots = this._roots;
    const intersectsGeometryFunc = this.indirect ? intersectsGeometry_indirect : intersectsGeometry;
    for (let i = 0, l = roots.length; i < l; i++) {
      result = intersectsGeometryFunc(this, i, otherGeometry, geomToMesh);
      if (result) {
        break;
      }
    }
    return result;
  }
  /**
   * A generalized cast function that can be used to implement intersection logic for custom
   * shapes. This is used internally for `intersectsBox`, `intersectsSphere`, and more. The
   * function returns as soon as a triangle has been reported as intersected and returns `true`
   * if a triangle has been intersected.
   *
   * @param {Object} callbacks
   * @param {IntersectsBoundsCallback} callbacks.intersectsBounds
   * @param {IntersectsTriangleCallback} [callbacks.intersectsTriangle]
   * @param {IntersectsRangeCallback} [callbacks.intersectsRange]
   * @param {BoundsTraverseOrderCallback} [callbacks.boundsTraverseOrder]
   * @returns {boolean}
   */
  shapecast(callbacks) {
    const triangle4 = ExtendedTrianglePool.getPrimitive();
    const result = super.shapecast(
      {
        ...callbacks,
        intersectsPrimitive: callbacks.intersectsTriangle,
        scratchPrimitive: triangle4,
        // TODO: is the performance significant enough for the added complexity here?
        // can we just use one function?
        iterate: this.indirect ? iterateOverTriangles_indirect : iterateOverTriangles
      }
    );
    ExtendedTrianglePool.releasePrimitive(triangle4);
    return result;
  }
  /**
   * A generalized cast function that traverses two BVH structures simultaneously to perform
   * intersection tests between them. This is used internally by `intersectsGeometry`. The
   * function returns `true` as soon as a triangle pair has been reported as intersected by
   * the callbacks.
   *
   * `matrixToLocal` is a Matrix4 that transforms `otherBvh` into the local space of this BVH.
   * The other BVH's triangles are transformed by this matrix before intersection tests.
   *
   * @param {MeshBVH} otherBvh
   * @param {Matrix4} matrixToLocal - Transforms `otherBvh` into the local space of this BVH.
   * @param {Object} callbacks
   * @param {IntersectsRangesCallback} [callbacks.intersectsRanges]
   * @param {IntersectsTrianglesCallback} [callbacks.intersectsTriangles]
   * @returns {boolean}
   */
  bvhcast(otherBvh, matrixToLocal, callbacks) {
    let {
      intersectsRanges,
      intersectsTriangles
    } = callbacks;
    const triangle1 = ExtendedTrianglePool.getPrimitive();
    const indexAttr1 = this.geometry.index;
    const positionAttr1 = this.geometry.attributes.position;
    const assignTriangle1 = this.indirect ? (i1) => {
      const ti = this.resolveTriangleIndex(i1);
      setTriangle(triangle1, ti * 3, indexAttr1, positionAttr1);
    } : (i1) => {
      setTriangle(triangle1, i1 * 3, indexAttr1, positionAttr1);
    };
    const triangle23 = ExtendedTrianglePool.getPrimitive();
    const indexAttr2 = otherBvh.geometry.index;
    const positionAttr2 = otherBvh.geometry.attributes.position;
    const assignTriangle2 = otherBvh.indirect ? (i2) => {
      const ti2 = otherBvh.resolveTriangleIndex(i2);
      setTriangle(triangle23, ti2 * 3, indexAttr2, positionAttr2);
    } : (i2) => {
      setTriangle(triangle23, i2 * 3, indexAttr2, positionAttr2);
    };
    if (intersectsTriangles) {
      if (!(otherBvh instanceof _MeshBVH)) {
        throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');
      }
      const iterateOverDoubleTriangles = (offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2) => {
        for (let i2 = offset2, l2 = offset2 + count2; i2 < l2; i2++) {
          assignTriangle2(i2);
          triangle23.a.applyMatrix4(matrixToLocal);
          triangle23.b.applyMatrix4(matrixToLocal);
          triangle23.c.applyMatrix4(matrixToLocal);
          triangle23.needsUpdate = true;
          for (let i1 = offset1, l1 = offset1 + count1; i1 < l1; i1++) {
            assignTriangle1(i1);
            triangle1.needsUpdate = true;
            if (intersectsTriangles(triangle1, triangle23, i1, i2, depth1, nodeIndex1, depth2, nodeIndex2)) {
              return true;
            }
          }
        }
        return false;
      };
      if (intersectsRanges) {
        const originalIntersectsRanges = intersectsRanges;
        intersectsRanges = function(offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2) {
          if (!originalIntersectsRanges(offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2)) {
            return iterateOverDoubleTriangles(offset1, count1, offset2, count2, depth1, nodeIndex1, depth2, nodeIndex2);
          }
          return true;
        };
      } else {
        intersectsRanges = iterateOverDoubleTriangles;
      }
    }
    return super.bvhcast(otherBvh, matrixToLocal, { intersectsRanges });
  }
  /* Derived Cast Functions */
  /**
   * Returns whether or not the mesh intersects the given box.
   *
   * The `boxToBvh` parameter is the transform of the box in the meshes frame.
   *
   * @param {Box3} box
   * @param {Matrix4} boxToBvh - Transform of the box in the local space of this BVH.
   * @returns {boolean}
   */
  intersectsBox(box, boxToMesh) {
    _obb.set(box.min, box.max, boxToMesh);
    _obb.needsUpdate = true;
    return this.shapecast(
      {
        intersectsBounds: (box2) => _obb.intersectsBox(box2),
        intersectsTriangle: (tri) => _obb.intersectsTriangle(tri)
      }
    );
  }
  /**
   * Returns whether or not the mesh intersects the given sphere.
   *
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(sphere) {
    return this.shapecast(
      {
        intersectsBounds: (box) => sphere.intersectsBox(box),
        intersectsTriangle: (tri) => tri.intersectsSphere(sphere)
      }
    );
  }
  /**
   * Computes the closest distance from the geometry to the mesh and puts the closest point on
   * the mesh in `target1` (in the frame of the BVH) and the closest point on the other
   * geometry in `target2` (in the geometry frame). If `target1` is not provided a new Object
   * is created and returned from the function.
   *
   * The `geometryToBvh` parameter is the transform of the geometry in the BVH's local frame.
   *
   * If a point is found that is closer than `minThreshold` then the function will return that
   * result early. Any triangles or points outside of `maxThreshold` are ignored. If no point
   * is found within the min / max thresholds then `null` is returned and the target objects
   * are not modified.
   *
   * The returned faceIndex in `target1` and `target2` can be used with the standalone function
   * `getTriangleHitPointInfo` to obtain more information like UV coordinates, triangle normal
   * and materialIndex.
   *
   * @note This function can be very slow if `geometry` does not have a `geometry.boundsTree`
   * computed.
   *
   * @param {BufferGeometry} otherGeometry
   * @param {Matrix4} geometryToBvh - Transform of `otherGeometry` into the local space of
   *   this BVH.
   * @param {HitPointInfo} [target1={}]
   * @param {HitPointInfo} [target2={}]
   * @param {number} [minThreshold=0]
   * @param {number} [maxThreshold=Infinity]
   * @returns {HitPointInfo|null}
   */
  closestPointToGeometry(otherGeometry, geometryToBvh, target1 = {}, target2 = {}, minThreshold = 0, maxThreshold = Infinity) {
    const closestPointToGeometryFunc = this.indirect ? closestPointToGeometry_indirect : closestPointToGeometry;
    return closestPointToGeometryFunc(
      this,
      otherGeometry,
      geometryToBvh,
      target1,
      target2,
      minThreshold,
      maxThreshold
    );
  }
  /**
   * Computes the closest distance from the point to the mesh and gives additional information
   * in `target`. The target can be left undefined to default to a new object which is
   * ultimately returned by the function.
   *
   * If a point is found that is closer than `minThreshold` then the function will return that
   * result early. Any triangles or points outside of `maxThreshold` are ignored. If no point
   * is found within the min / max thresholds then `null` is returned and the `target` object
   * is not modified.
   *
   * The returned faceIndex can be used with the standalone function `getTriangleHitPointInfo`
   * to obtain more information like UV coordinates, triangle normal and materialIndex.
   *
   * @param {Vector3} point
   * @param {HitPointInfo} [target={}]
   * @param {number} [minThreshold=0]
   * @param {number} [maxThreshold=Infinity]
   * @returns {HitPointInfo|null}
   */
  closestPointToPoint(point, target = {}, minThreshold = 0, maxThreshold = Infinity) {
    return closestPointToPoint(
      this,
      point,
      target,
      minThreshold,
      maxThreshold
    );
  }
};

// ../home/sandbox/node_modules/three-mesh-bvh/src/utils/ExtensionUtilities.js
import { Mesh, Points, Line, LineLoop, LineSegments, Sphere, BatchedMesh, REVISION as REVISION2 } from "three";
var IS_REVISION_166 = parseInt(REVISION2) >= 166;
var _raycastFunctions = {
  "Mesh": Mesh.prototype.raycast,
  "Line": Line.prototype.raycast,
  "LineSegments": LineSegments.prototype.raycast,
  "LineLoop": LineLoop.prototype.raycast,
  "Points": Points.prototype.raycast,
  "BatchedMesh": BatchedMesh.prototype.raycast
};
var _mesh = /* @__PURE__ */ new Mesh();
var _batchIntersects = [];
function acceleratedRaycast(raycaster, intersects) {
  if (this.isBatchedMesh) {
    acceleratedBatchedMeshRaycast.call(this, raycaster, intersects);
  } else {
    const { geometry } = this;
    if (geometry.boundsTree) {
      geometry.boundsTree.raycastObject3D(this, raycaster, intersects);
    } else {
      let raycastFunction;
      if (this instanceof Mesh) {
        raycastFunction = _raycastFunctions.Mesh;
      } else if (this instanceof LineSegments) {
        raycastFunction = _raycastFunctions.LineSegments;
      } else if (this instanceof LineLoop) {
        raycastFunction = _raycastFunctions.LineLoop;
      } else if (this instanceof Line) {
        raycastFunction = _raycastFunctions.Line;
      } else if (this instanceof Points) {
        raycastFunction = _raycastFunctions.Points;
      } else {
        throw new Error("BVH: Fallback raycast function not found.");
      }
      raycastFunction.call(this, raycaster, intersects);
    }
  }
}
function acceleratedBatchedMeshRaycast(raycaster, intersects) {
  if (this.boundsTrees) {
    const boundsTrees = this.boundsTrees;
    const drawInfo = this._drawInfo || this._instanceInfo;
    const drawRanges = this._drawRanges || this._geometryInfo;
    const matrixWorld = this.matrixWorld;
    _mesh.material = this.material;
    _mesh.geometry = this.geometry;
    const oldBoundsTree = _mesh.geometry.boundsTree;
    const oldDrawRange = _mesh.geometry.drawRange;
    if (_mesh.geometry.boundingSphere === null) {
      _mesh.geometry.boundingSphere = new Sphere();
    }
    for (let i = 0, l = drawInfo.length; i < l; i++) {
      if (!this.getVisibleAt(i)) {
        continue;
      }
      const geometryId = drawInfo[i].geometryIndex;
      _mesh.geometry.boundsTree = boundsTrees[geometryId];
      this.getMatrixAt(i, _mesh.matrixWorld).premultiply(matrixWorld);
      if (!_mesh.geometry.boundsTree) {
        this.getBoundingBoxAt(geometryId, _mesh.geometry.boundingBox);
        this.getBoundingSphereAt(geometryId, _mesh.geometry.boundingSphere);
        const drawRange = drawRanges[geometryId];
        _mesh.geometry.setDrawRange(drawRange.start, drawRange.count);
      }
      _mesh.raycast(raycaster, _batchIntersects);
      for (let j = 0, l2 = _batchIntersects.length; j < l2; j++) {
        const intersect = _batchIntersects[j];
        intersect.object = this;
        intersect.batchId = i;
        intersects.push(intersect);
      }
      _batchIntersects.length = 0;
    }
    _mesh.geometry.boundsTree = oldBoundsTree;
    _mesh.geometry.drawRange = oldDrawRange;
    _mesh.material = null;
    _mesh.geometry = null;
  } else {
    _raycastFunctions.BatchedMesh.call(this, raycaster, intersects);
  }
}
function computeBoundsTree(options = {}) {
  const { type = MeshBVH } = options;
  this.boundsTree = new type(this, options);
  return this.boundsTree;
}
function disposeBoundsTree() {
  this.boundsTree = null;
}

// src/vessels.ts
import * as THREE from "three";
function solveSphereFillHeight(f) {
  const clamped = Math.max(0, Math.min(1, f));
  if (clamped <= 0) return 0;
  if (clamped >= 1) return 1;
  let t = clamped;
  for (let i = 0; i < 6; i++) {
    const val = 3 * t * t - 2 * t * t * t - clamped;
    const deriv = 6 * t * (1 - t);
    if (Math.abs(deriv) < 1e-5) break;
    t = Math.max(1e-3, Math.min(0.999, t - val / deriv));
  }
  return t;
}
function createVesselSharedMaterials() {
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#c8f0f6"),
    emissive: new THREE.Color("#1a3d48"),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.02,
    transmission: 0.62,
    transparent: true,
    opacity: 0.34,
    ior: 1.48,
    thickness: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#c99446"),
    roughness: 0.3,
    metalness: 0.88
  });
  const pedestalStone = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#27242c"),
    roughness: 0.78,
    metalness: 0.12
  });
  const selectionRing = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ffd369"),
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  });
  return { glass, brass, pedestalStone, selectionRing };
}
function createGridShaderMaterial(divisions, targetFraction) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uDivisions: { value: divisions },
      uTargetFrac: { value: targetFraction },
      uColor: { value: new THREE.Color("#7be8ee") },
      uTargetColor: { value: new THREE.Color("#ffd86b") },
      uTime: { value: 0 },
      uHighlight: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uDivisions;
      uniform float uTargetFrac;
      uniform vec3 uColor;
      uniform vec3 uTargetColor;
      uniform float uTime;
      uniform float uHighlight;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        float y = clamp(vUv.y, 0.0, 1.0);
        float fresnel = pow(max(1.0 - abs(dot(vNormalDir, vViewDir)), 0.0), 2.2);

        // Horizontal graduation rings at each 1/uDivisions step
        float stepCoord = y * uDivisions;
        float distLine = abs(fract(stepCoord + 0.5) - 0.5);
        float ring = 1.0 - smoothstep(0.015, 0.045, distLine);
        // Suppress very bottom & top edge artifacts
        ring *= smoothstep(0.03, 0.08, y) * (1.0 - smoothstep(0.95, 0.995, y));

        // Vertical measurement ruler ticks along front-facing meridian
        float angleDist = abs(fract(vUv.x * 4.0 + 0.5) - 0.5);
        float vTick = (1.0 - smoothstep(0.008, 0.022, angleDist)) * 0.42;

        // Subtle highlight ring if targetFraction < 0.98 (e.g. 2/3 discovery mark)
        float targetMask = 0.0;
        if (uTargetFrac < 0.98) {
          float td = abs(y - uTargetFrac);
          targetMask = 1.0 - smoothstep(0.008, 0.026, td);
        }

        float pulse = 0.85 + 0.15 * sin(uTime * 3.0);
        vec3 col = mix(uColor, uTargetColor, clamp(targetMask + uHighlight * 0.55, 0.0, 1.0));
        float alpha = (ring * 0.55 + vTick * 0.25 + fresnel * (0.28 + uHighlight * 0.35) + targetMask * 0.85) * pulse;

        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * (1.1 + uHighlight * 0.5), clamp(alpha, 0.0, 0.92));
      }
    `
  });
}
function createMoltenFluidMaterial(maxLocalY) {
  return new THREE.ShaderMaterial({
    transparent: false,
    side: THREE.DoubleSide,
    uniforms: {
      uFillY: { value: 0 },
      uMaxY: { value: maxLocalY },
      uTime: { value: 0 },
      uHeat: { value: 0.55 },
      uOverflowPulse: { value: 0 }
    },
    vertexShader: `
      varying float vLocalY;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vLocalY = position.y;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uFillY;
      uniform float uMaxY;
      uniform float uTime;
      uniform float uHeat;
      uniform float uOverflowPulse;
      varying float vLocalY;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        if (vLocalY > uFillY || uFillY <= 0.002) discard;

        float hNorm = clamp(vLocalY / max(uMaxY, 0.001), 0.0, 1.0);
        float distFromTop = max(0.0, uFillY - vLocalY);
        float topGlow = exp(-distFromTop * 6.5);

        // Swirling magma convection shimmer
        float wave = 0.5 + 0.5 * sin(vWorldPos.x * 7.5 + uTime * 2.6 + sin(vWorldPos.z * 6.0 - uTime * 1.9));
        float fresnel = pow(max(1.0 - abs(dot(vNormalDir, vViewDir)), 0.0), 1.8);

        vec3 deepAmber = vec3(0.62, 0.14, 0.01);
        vec3 moltenGold = vec3(1.08, 0.42, 0.04);
        vec3 hotCore = vec3(1.35, 0.78, 0.18);

        vec3 baseCol = mix(deepAmber, moltenGold, 0.35 + 0.42 * wave + 0.23 * hNorm);
        baseCol = mix(baseCol, hotCore, clamp(topGlow * 0.62 + uHeat * 0.22 + fresnel * 0.22, 0.0, 1.0));
        baseCol += vec3(0.45, 0.10, 0.02) * uOverflowPulse;

        gl_FragColor = vec4(baseCol, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}
var GlassVessel3D = class {
  spec;
  index;
  group = new THREE.Group();
  hitMesh;
  /** Visual dimensions in 3D world units */
  visualRadius;
  visualHeight;
  mouthLocalY;
  gridMat;
  fluidMat;
  meniscusMesh;
  meniscusMat;
  selectionRingMesh;
  rimGlowMat;
  fillFraction = 0;
  // 0..1
  selected = false;
  overflowFlash = 0;
  constructor(spec, index, scaleFactor, targetFillRatio, shared) {
    this.spec = spec;
    this.index = index;
    this.group.name = `Vessel_${spec.id}`;
    this.visualRadius = Math.max(0.32, Math.min(0.86, spec.radius * scaleFactor));
    this.visualHeight = spec.shape === "sphere" ? this.visualRadius * 2 : Math.max(0.55, Math.min(2.15, spec.height * scaleFactor));
    const pedestalH = 0.14;
    const baseY = pedestalH;
    this.mouthLocalY = baseY + this.visualHeight;
    const pedRadius = Math.max(this.visualRadius + 0.16, 0.56);
    const pedGeo = new THREE.CylinderGeometry(pedRadius * 0.94, pedRadius, pedestalH, 28);
    const pedMesh = new THREE.Mesh(pedGeo, shared.pedestalStone);
    pedMesh.position.y = pedestalH * 0.5;
    pedMesh.castShadow = true;
    pedMesh.receiveShadow = true;
    this.group.add(pedMesh);
    const brassTrimGeo = new THREE.TorusGeometry(pedRadius * 0.95, 0.032, 10, 32);
    brassTrimGeo.rotateX(Math.PI / 2);
    const brassTrim = new THREE.Mesh(brassTrimGeo, shared.brass);
    brassTrim.position.y = pedestalH;
    this.group.add(brassTrim);
    const haloGeo = new THREE.RingGeometry(pedRadius + 0.05, pedRadius + 0.16, 36);
    haloGeo.rotateX(-Math.PI / 2);
    this.selectionRingMesh = new THREE.Mesh(haloGeo, shared.selectionRing.clone());
    this.selectionRingMesh.position.y = 0.018;
    this.selectionRingMesh.visible = false;
    this.group.add(this.selectionRingMesh);
    let glassGeo;
    let gridGeo;
    let fluidGeo;
    const r = this.visualRadius;
    const h = this.visualHeight;
    if (spec.shape === "cylinder") {
      glassGeo = new THREE.CylinderGeometry(r, r, h, 36, 1, true);
      glassGeo.translate(0, h * 0.5, 0);
      gridGeo = new THREE.CylinderGeometry(r * 1.015, r * 1.015, h, 36, 1, true);
      gridGeo.translate(0, h * 0.5, 0);
      fluidGeo = new THREE.CylinderGeometry(r * 0.92, r * 0.92, h, 32, 1, false);
      fluidGeo.translate(0, h * 0.5, 0);
    } else if (spec.shape === "cone") {
      glassGeo = new THREE.CylinderGeometry(r, 0.03, h, 36, 1, true);
      glassGeo.translate(0, h * 0.5, 0);
      gridGeo = new THREE.CylinderGeometry(r * 1.018, 0.035, h, 36, 1, true);
      gridGeo.translate(0, h * 0.5, 0);
      fluidGeo = new THREE.CylinderGeometry(r * 0.92, 0.025, h, 32, 1, false);
      fluidGeo.translate(0, h * 0.5, 0);
    } else {
      glassGeo = new THREE.SphereGeometry(r, 36, 24);
      glassGeo.translate(0, r, 0);
      gridGeo = new THREE.SphereGeometry(r * 1.016, 36, 24);
      gridGeo.translate(0, r, 0);
      fluidGeo = new THREE.SphereGeometry(r * 0.93, 32, 22);
      fluidGeo.translate(0, r, 0);
    }
    const glassMesh = new THREE.Mesh(glassGeo, shared.glass);
    glassMesh.position.y = baseY;
    glassMesh.renderOrder = 3;
    this.group.add(glassMesh);
    const rimRadius = spec.shape === "sphere" ? r * 0.38 : r;
    const rimY = spec.shape === "sphere" ? baseY + h - 0.03 : baseY + h;
    const rimGeo = new THREE.TorusGeometry(rimRadius, 0.028, 10, 32);
    rimGeo.rotateX(Math.PI / 2);
    this.rimGlowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d8f3f8"),
      emissive: new THREE.Color("#42b8c4"),
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.2
    });
    const rimMesh = new THREE.Mesh(rimGeo, this.rimGlowMat);
    rimMesh.position.y = rimY;
    this.group.add(rimMesh);
    const divisions = spec.gridDivisions ?? (spec.shape === "cone" ? 3 : 4);
    this.gridMat = createGridShaderMaterial(divisions, targetFillRatio);
    const gridMesh = new THREE.Mesh(gridGeo, this.gridMat);
    gridMesh.position.y = baseY;
    gridMesh.renderOrder = 4;
    this.group.add(gridMesh);
    this.fluidMat = createMoltenFluidMaterial(h);
    const fluidMesh = new THREE.Mesh(fluidGeo, this.fluidMat);
    fluidMesh.position.y = baseY;
    fluidMesh.renderOrder = 2;
    this.group.add(fluidMesh);
    const meniscusGeo = new THREE.CircleGeometry(1, 32);
    meniscusGeo.rotateX(-Math.PI / 2);
    this.meniscusMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffaa2b")
    });
    this.meniscusMesh = new THREE.Mesh(meniscusGeo, this.meniscusMat);
    this.meniscusMesh.position.y = baseY + 0.01;
    this.meniscusMesh.visible = false;
    this.meniscusMesh.renderOrder = 2;
    this.group.add(this.meniscusMesh);
    const hitH = Math.max(1.2, this.visualHeight + 0.35);
    const hitR = Math.max(0.65, pedRadius);
    const hitGeo = new THREE.CylinderGeometry(hitR, hitR, hitH, 12);
    hitGeo.translate(0, hitH * 0.5, 0);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.userData.vesselIndex = index;
    this.group.add(this.hitMesh);
  }
  setSelected(selected) {
    this.selected = selected;
    this.selectionRingMesh.visible = selected;
    this.gridMat.uniforms.uHighlight.value = selected ? 1 : 0;
    this.rimGlowMat.emissive.set(selected ? "#ffbe4d" : "#42b8c4");
    this.rimGlowMat.emissiveIntensity = selected ? 1.15 : 0.35;
  }
  /** Set fill volume fraction [0..1] using physically accurate volume-to-height mapping per shape */
  setFillFraction(fraction) {
    this.fillFraction = Math.max(0, Math.min(1, fraction));
    const h = this.visualHeight;
    const r = this.visualRadius;
    let heightNorm = 0;
    let surfaceRadius = r * 0.91;
    if (this.fillFraction > 1e-3) {
      if (this.spec.shape === "cylinder") {
        heightNorm = this.fillFraction;
        surfaceRadius = r * 0.91;
      } else if (this.spec.shape === "cone") {
        heightNorm = Math.cbrt(this.fillFraction);
        surfaceRadius = Math.max(0.03, r * 0.91 * heightNorm);
      } else {
        heightNorm = solveSphereFillHeight(this.fillFraction);
        const yFromCenter = (heightNorm - 0.5) * 2 * r;
        const radSq = Math.max(0, r * 0.92 * (r * 0.92) - yFromCenter * yFromCenter);
        surfaceRadius = Math.sqrt(radSq);
      }
    }
    const fillY = heightNorm * h;
    this.fluidMat.uniforms.uFillY.value = fillY;
    if (this.fillFraction > 4e-3 && surfaceRadius > 0.03) {
      this.meniscusMesh.visible = true;
      this.meniscusMesh.position.y = 0.14 + fillY;
      this.meniscusMesh.scale.set(surfaceRadius, 1, surfaceRadius);
    } else {
      this.meniscusMesh.visible = false;
    }
  }
  getFillFraction() {
    return this.fillFraction;
  }
  triggerOverflowFlash() {
    this.overflowFlash = 1;
  }
  getWorldMouthPosition(out = new THREE.Vector3()) {
    out.set(0, this.mouthLocalY, 0);
    return this.group.localToWorld(out);
  }
  getWorldLabelPosition(out = new THREE.Vector3()) {
    out.set(0, -0.18, this.visualRadius + 0.35);
    return this.group.localToWorld(out);
  }
  update(dt, elapsed, heat) {
    this.gridMat.uniforms.uTime.value = elapsed;
    this.fluidMat.uniforms.uTime.value = elapsed;
    this.fluidMat.uniforms.uHeat.value = heat;
    if (this.overflowFlash > 0) {
      this.overflowFlash = Math.max(0, this.overflowFlash - dt * 1.4);
      this.fluidMat.uniforms.uOverflowPulse.value = this.overflowFlash;
    }
    if (this.selected) {
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4.5);
      this.selectionRingMesh.material.opacity = pulse;
      const s = 1 + 0.035 * Math.sin(elapsed * 4.5);
      this.selectionRingMesh.scale.set(s, 1, s);
    }
  }
  dispose() {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    this.gridMat.dispose();
    this.fluidMat.dispose();
    this.meniscusMat.dispose();
    this.rimGlowMat.dispose();
    this.selectionRingMesh.material.dispose();
  }
};

// src/shaderWarmup.ts
import * as THREE2 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  composer,
  textures = []
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE2.Light) liveVisibleLights.add(obj);
  });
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
  }
}

// src/scene.ts
THREE3.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE3.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE3.Mesh.prototype.raycast = acceleratedRaycast;
var WORKBENCH_TOP_Y = 1;
function sampleHeatColor(heat, out = new THREE3.Color()) {
  const h = Math.max(0, Math.min(1, heat));
  const c0 = new THREE3.Color("#c81d25");
  const c1 = new THREE3.Color("#ff6614");
  const c2 = new THREE3.Color("#ffc442");
  const c3 = new THREE3.Color("#fff6e0");
  if (h < 0.4) {
    return out.copy(c0).lerp(c1, h / 0.4);
  } else if (h < 0.78) {
    return out.copy(c1).lerp(c2, (h - 0.4) / 0.38);
  }
  return out.copy(c2).lerp(c3, (h - 0.78) / 0.22);
}
var FoundryScene = class {
  renderer;
  scene;
  camera;
  composer;
  bloomPass;
  sharedVesselMats;
  vessels = [];
  vesselRoot = new THREE3.Group();
  // Hero 3D models
  kilnGroup = new THREE3.Group();
  workbenchGroup = new THREE3.Group();
  cruciblePivot = new THREE3.Group();
  crucibleMoltenMat = null;
  crucibleClayMat = null;
  // Lights (constant count for zero shader recompiles)
  kilnLight;
  crucibleLight;
  accentLight;
  // Molten pouring stream
  streamMesh;
  streamMat;
  streamActive = false;
  // Overflow puddles on workshop floor
  puddles = [];
  puddleGroup = new THREE3.Group();
  // Particle system (ambient embers, pour sparks, studio bell shimmer)
  maxParticles = 220;
  particles = [];
  particleGeo;
  particlePoints;
  particlePosAttr;
  particleColAttr;
  // Crucible motion state
  cruciblePos = new THREE3.Vector3(-4.2, 3.25, -0.35);
  crucibleTargetPos = new THREE3.Vector3(-4.2, 3.25, -0.35);
  crucibleTilt = 0;
  crucibleTargetTilt = 0;
  // Camera framing
  baseCamPos = new THREE3.Vector3(0, 7.6, 11.4);
  camLookTarget = new THREE3.Vector3(0, 1.85, -0.4);
  shakeTime = 0;
  shakeIntensity = 0;
  elapsed = 0;
  heat = 0.45;
  loadedTextures = [];
  constructor(canvas) {
    this.renderer = new THREE3.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.scene.background = new THREE3.Color("#16141a");
    this.scene.fog = new THREE3.FogExp2("#16141a", 0.032);
    this.camera = new THREE3.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.2, 60);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.camLookTarget);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE3.Vector2(Math.max(1, window.innerWidth / 2), Math.max(1, window.innerHeight / 2)),
      0.32,
      0.42,
      0.88
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.sharedVesselMats = createVesselSharedMaterials();
    this.scene.add(this.vesselRoot);
    this.scene.add(this.puddleGroup);
    this.setupLights();
    this.setupEnvironment();
    this.setupPourStream();
    this.setupParticles();
    this.handleResize();
  }
  setupLights() {
    const hemi = new THREE3.HemisphereLight("#ffe6c4", "#2a3044", 1.35);
    this.scene.add(hemi);
    const key = new THREE3.DirectionalLight("#fff0d8", 2.2);
    key.position.set(6.5, 11.5, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 28;
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -5e-4;
    this.scene.add(key);
    const rim = new THREE3.DirectionalLight("#7cc8e0", 0.85);
    rim.position.set(-7.5, 6, -5);
    this.scene.add(rim);
    this.kilnLight = new THREE3.PointLight("#ff6a1c", 14, 14, 1.8);
    this.kilnLight.position.set(0, 1.9, -2.9);
    this.scene.add(this.kilnLight);
    this.crucibleLight = new THREE3.PointLight("#ff9a2e", 7.5, 9, 1.8);
    this.crucibleLight.position.copy(this.cruciblePos);
    this.scene.add(this.crucibleLight);
    this.accentLight = new THREE3.PointLight("#ffd97a", 0, 8, 1.8);
    this.accentLight.position.set(0, 2.5, 0);
    this.scene.add(this.accentLight);
  }
  setupEnvironment() {
    const texLoader = new THREE3.TextureLoader();
    const floorTex = texLoader.load("assets/textures/slate_floor.jpg");
    floorTex.colorSpace = THREE3.SRGBColorSpace;
    floorTex.wrapS = THREE3.RepeatWrapping;
    floorTex.wrapT = THREE3.RepeatWrapping;
    floorTex.repeat.set(6, 6);
    this.loadedTextures.push(floorTex);
    const floorGeo = new THREE3.PlaneGeometry(34, 34);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE3.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
      metalness: 0.08
    });
    const floor = new THREE3.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    this.scene.add(floor);
    const wallTex = texLoader.load("assets/textures/kiln_brick.jpg");
    wallTex.colorSpace = THREE3.SRGBColorSpace;
    wallTex.wrapS = THREE3.RepeatWrapping;
    wallTex.wrapT = THREE3.RepeatWrapping;
    wallTex.repeat.set(5, 2);
    this.loadedTextures.push(wallTex);
    const wallGeo = new THREE3.PlaneGeometry(26, 10);
    const wallMat = new THREE3.MeshStandardMaterial({
      map: wallTex,
      color: new THREE3.Color("#6a5d58"),
      roughness: 0.9,
      metalness: 0.04
    });
    const backWall = new THREE3.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 4.8, -6.2);
    backWall.receiveShadow = true;
    this.scene.add(backWall);
    const railMat = new THREE3.MeshStandardMaterial({
      color: "#222026",
      roughness: 0.42,
      metalness: 0.85
    });
    const railGeo = new THREE3.BoxGeometry(10.8, 0.14, 0.18);
    const rail = new THREE3.Mesh(railGeo, railMat);
    rail.position.set(0, 4.85, -0.35);
    this.scene.add(rail);
    const hearthGlowGeo = new THREE3.CircleGeometry(2.6, 32);
    hearthGlowGeo.rotateX(-Math.PI / 2);
    const hearthGlowMat = new THREE3.MeshBasicMaterial({
      color: "#ff6e1f",
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE3.AdditiveBlending
    });
    const hearthGlow = new THREE3.Mesh(hearthGlowGeo, hearthGlowMat);
    hearthGlow.position.set(0, 0.015, -3.1);
    this.scene.add(hearthGlow);
  }
  setupPourStream() {
    const curve = new THREE3.QuadraticBezierCurve3(
      new THREE3.Vector3(0, 3.2, 0),
      new THREE3.Vector3(0.25, 2.5, 0),
      new THREE3.Vector3(0.4, 1.2, 0)
    );
    const geo = new THREE3.TubeGeometry(curve, 20, 0.055, 10, false);
    this.streamMat = new THREE3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE3.Color("#ffae34") },
        uHot: { value: new THREE3.Color("#fff1c2") }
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
        uniform vec3 uColor;
        uniform vec3 uHot;
        varying vec2 vUv;
        void main() {
          float flow = 0.5 + 0.5 * sin(vUv.x * 24.0 - uTime * 18.0);
          vec3 col = mix(uColor, uHot, 0.45 + 0.45 * flow) * 1.45;
          gl_FragColor = vec4(col, 0.94);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    this.streamMesh = new THREE3.Mesh(geo, this.streamMat);
    this.streamMesh.visible = false;
    this.streamMesh.renderOrder = 5;
    this.scene.add(this.streamMesh);
  }
  setupParticles() {
    const positions = new Float32Array(this.maxParticles * 3);
    const colors = new Float32Array(this.maxParticles * 3);
    for (let i = 0; i < this.maxParticles; i++) {
      positions[i * 3 + 1] = -999;
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 0.7;
      colors[i * 3 + 2] = 0.2;
    }
    this.particleGeo = new THREE3.BufferGeometry();
    this.particlePosAttr = new THREE3.BufferAttribute(positions, 3);
    this.particleColAttr = new THREE3.BufferAttribute(colors, 3);
    this.particleGeo.setAttribute("position", this.particlePosAttr);
    this.particleGeo.setAttribute("color", this.particleColAttr);
    const mat = new THREE3.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE3.AdditiveBlending,
      depthWrite: false
    });
    this.particlePoints = new THREE3.Points(this.particleGeo, mat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }
  async loadAssetsAndWarmup() {
    const loader = new GLTFLoader();
    const [kilnGltf, benchGltf, crucibleGltf] = await Promise.all([
      loader.loadAsync("assets/models/kiln.glb"),
      loader.loadAsync("assets/models/workbench.glb"),
      loader.loadAsync("assets/models/crucible.glb")
    ]);
    kilnGltf.scene.traverse((obj) => {
      if (obj instanceof THREE3.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mat = obj.material;
        if (mat && mat.name === "KilnEmbers") {
          mat.color.set("#ff5514");
          mat.emissive.set("#ff5a16");
          mat.emissiveIntensity = 1.65;
        }
      }
    });
    kilnGltf.scene.rotation.y = Math.PI + 0.16;
    kilnGltf.scene.scale.setScalar(1.06);
    this.kilnGroup.add(kilnGltf.scene);
    this.kilnGroup.position.set(-2.65, 0, -4.7);
    this.scene.add(this.kilnGroup);
    this.kilnLight.position.set(-2.35, 1.9, -3.1);
    benchGltf.scene.traverse((obj) => {
      if (obj instanceof THREE3.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.workbenchGroup.add(benchGltf.scene);
    this.workbenchGroup.position.set(0, 0, 0);
    this.scene.add(this.workbenchGroup);
    crucibleGltf.scene.traverse((obj) => {
      if (obj instanceof THREE3.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name === "MoltenPool") {
          this.crucibleMoltenMat = obj.material;
        } else if (obj.name === "CrucibleBody" || obj.name === "CrucibleRim" || obj.name === "CrucibleSpout") {
          this.crucibleClayMat = obj.material;
        }
      }
    });
    crucibleGltf.scene.position.set(0, -0.56, 0);
    this.cruciblePivot.add(crucibleGltf.scene);
    this.cruciblePivot.position.copy(this.cruciblePos);
    this.scene.add(this.cruciblePivot);
    this.applyHeatVisuals();
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
      textures: this.loadedTextures
    });
  }
  buildOrderVessels(order) {
    for (const v of this.vessels) {
      this.vesselRoot.remove(v.group);
      v.dispose();
    }
    this.vessels = [];
    const maxR = Math.max(...order.candidates.map((c) => c.radius));
    const maxH = Math.max(
      ...order.candidates.map((c) => c.shape === "sphere" ? c.radius * 2 : c.height)
    );
    const scaleByR = 0.72 / Math.max(1, maxR);
    const scaleByH = 1.95 / Math.max(1, maxH);
    const scaleFactor = Math.min(scaleByR, scaleByH);
    const count = order.candidates.length;
    const span = count <= 3 ? 5 : 6.6;
    order.candidates.forEach((spec, idx) => {
      const vessel = new GlassVessel3D(
        spec,
        idx,
        scaleFactor,
        order.targetFillRatio,
        this.sharedVesselMats
      );
      const t = count === 1 ? 0.5 : idx / (count - 1);
      const x = -span * 0.5 + t * span;
      vessel.group.position.set(x, WORKBENCH_TOP_Y, 0.15);
      this.vesselRoot.add(vessel.group);
      this.vessels.push(vessel);
    });
    this.returnCrucibleHome();
    return this.vessels;
  }
  getVessels() {
    return this.vessels;
  }
  getHitMeshes() {
    return this.vessels.map((v) => v.hitMesh);
  }
  setHeat(heat) {
    this.heat = Math.max(0, Math.min(1, heat));
    this.applyHeatVisuals();
  }
  applyHeatVisuals() {
    const col = sampleHeatColor(this.heat);
    if (this.crucibleMoltenMat) {
      this.crucibleMoltenMat.color.copy(col);
      this.crucibleMoltenMat.emissive.copy(col);
      this.crucibleMoltenMat.emissiveIntensity = 1.4 + this.heat * 1.9;
    }
    if (this.crucibleClayMat) {
      this.crucibleClayMat.emissive.copy(col);
      this.crucibleClayMat.emissiveIntensity = 0.08 + this.heat * 0.32;
    }
    this.crucibleLight.color.copy(col);
    this.crucibleLight.intensity = 5.5 + this.heat * 6.5;
  }
  returnCrucibleHome() {
    this.crucibleTargetPos.set(-4, 3.55, -0.1);
    this.crucibleTargetTilt = 0;
    this.setStreamActive(false);
  }
  moveCrucibleToVessel(vessel) {
    const mouth = vessel.getWorldMouthPosition();
    this.crucibleTargetPos.set(mouth.x - 0.85, mouth.y + 0.95, mouth.z);
    this.crucibleTargetTilt = 0;
  }
  setCrucibleTilt(radians) {
    this.crucibleTargetTilt = radians;
  }
  setStreamActive(active, vessel) {
    this.streamActive = active;
    this.streamMesh.visible = active;
    if (active && vessel) {
      const spoutLocal = new THREE3.Vector3(0.76, 0.28, 0);
      const start = this.cruciblePivot.localToWorld(spoutLocal);
      const mouth = vessel.getWorldMouthPosition();
      const end = new THREE3.Vector3(mouth.x, Math.max(WORKBENCH_TOP_Y + 0.25, mouth.y - 0.15), mouth.z);
      const mid = new THREE3.Vector3(
        (start.x + end.x) * 0.5 + 0.12,
        start.y - 0.18,
        (start.z + end.z) * 0.5
      );
      const curve = new THREE3.QuadraticBezierCurve3(start, mid, end);
      this.streamMesh.geometry.dispose();
      this.streamMesh.geometry = new THREE3.TubeGeometry(curve, 18, 0.052, 8, false);
    }
  }
  /** Spawn a glowing molten glaze puddle on the workshop floor beneath an overflowing vessel */
  spawnOverflowPuddle(vessel) {
    const worldPos = new THREE3.Vector3();
    vessel.group.getWorldPosition(worldPos);
    const puddleMat = new THREE3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCooling: { value: 0 }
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
        uniform float uCooling;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float angle = atan(p.y, p.x);
          float wobble = 0.12 * sin(angle * 4.0 + 1.2) + 0.08 * cos(angle * 7.0 - 0.8);
          float r = length(p) + wobble;
          float mask = 1.0 - smoothstep(0.58, 0.96, r);
          if (mask < 0.02) discard;

          float core = 1.0 - smoothstep(0.0, 0.65, r);
          float shimmer = 0.5 + 0.5 * sin(r * 10.0 - uTime * 2.8);
          vec3 hotCol = mix(vec3(0.95, 0.34, 0.06), vec3(1.55, 0.92, 0.22), core * 0.7 + shimmer * 0.3);
          vec3 coolCol = vec3(0.45, 0.16, 0.06);
          vec3 col = mix(hotCol, coolCol, uCooling * 0.55);
          gl_FragColor = vec4(col, mask * 0.88);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const geo = new THREE3.PlaneGeometry(2.1, 1.75);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE3.Mesh(geo, puddleMat);
    const jitterX = (Math.random() - 0.5) * 0.45;
    mesh.position.set(worldPos.x + jitterX, 0.02 + this.puddles.length * 2e-3, 1.95 + Math.random() * 0.55);
    mesh.scale.setScalar(0.15);
    this.puddleGroup.add(mesh);
    this.puddles.push({
      mesh,
      mat: puddleMat,
      targetScale: 0.95 + Math.random() * 0.35,
      scale: 0.15,
      cooling: 0
    });
    if (this.puddles.length > 6) {
      const oldest = this.puddles.shift();
      this.puddleGroup.remove(oldest.mesh);
      oldest.mesh.geometry.dispose();
      oldest.mat.dispose();
    }
    this.triggerShake(0.28, 0.14);
    this.spawnBurst(new THREE3.Vector3(worldPos.x, WORKBENCH_TOP_Y + vessel.visualHeight, worldPos.z), 34, "#ff5e24", 2.4);
  }
  clearPuddles() {
    for (const p of this.puddles) {
      this.puddleGroup.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mat.dispose();
    }
    this.puddles = [];
  }
  spawnCelebrationBurst(vessel) {
    const pos = vessel.getWorldMouthPosition();
    this.spawnBurst(pos, 52, "#ffe07d", 3.2);
    this.accentLight.position.set(pos.x, pos.y + 0.6, pos.z + 0.5);
    this.accentLight.color.set("#ffd97a");
    this.accentLight.intensity = 14;
  }
  spawnPourSparks(vessel) {
    const pos = vessel.getWorldMouthPosition();
    this.spawnBurst(pos, 2, "#ffbe4d", 1.4);
  }
  spawnBurst(origin, count, hexColor, speed) {
    const baseCol = new THREE3.Color(hexColor);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        pos: origin.clone().add(
          new THREE3.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.25)
        ),
        vel: new THREE3.Vector3(Math.cos(angle) * spd, 0.9 + Math.random() * speed * 0.9, Math.sin(angle) * spd),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.75,
        size: 0.14,
        color: baseCol.clone().offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.15)
      });
    }
  }
  triggerShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }
  isCrucibleAtTarget() {
    return this.cruciblePos.distanceTo(this.crucibleTargetPos) < 0.08;
  }
  getCruciblePosition() {
    return this.cruciblePos;
  }
  update(dt, activeVessel) {
    this.elapsed += dt;
    this.kilnLight.intensity = 13.5 + Math.sin(this.elapsed * 7.3) * 1.6 + Math.cos(this.elapsed * 13.1) * 0.8;
    if (this.accentLight.intensity > 0.01) {
      this.accentLight.intensity = Math.max(0, this.accentLight.intensity - dt * 11);
    }
    const moveLerp = 1 - Math.exp(-7.5 * dt);
    this.cruciblePos.lerp(this.crucibleTargetPos, moveLerp);
    this.crucibleTilt += (this.crucibleTargetTilt - this.crucibleTilt) * (1 - Math.exp(-8.5 * dt));
    this.cruciblePivot.position.copy(this.cruciblePos);
    if (Math.abs(this.crucibleTargetTilt) < 0.05) {
      this.cruciblePivot.position.y += Math.sin(this.elapsed * 2.2) * 0.035;
    }
    this.cruciblePivot.rotation.z = -this.crucibleTilt;
    this.crucibleLight.position.copy(this.cruciblePivot.position).add(new THREE3.Vector3(0, 0.35, 0.3));
    if (this.streamActive && activeVessel) {
      this.streamMat.uniforms.uTime.value = this.elapsed;
      this.setStreamActive(true, activeVessel);
    }
    for (const v of this.vessels) {
      v.update(dt, this.elapsed, this.heat);
    }
    for (const p of this.puddles) {
      p.scale += (p.targetScale - p.scale) * (1 - Math.exp(-4.5 * dt));
      p.mesh.scale.set(p.scale, 1, p.scale);
      p.cooling = Math.min(1, p.cooling + dt * 0.08);
      p.mat.uniforms.uTime.value = this.elapsed;
      p.mat.uniforms.uCooling.value = p.cooling;
    }
    if (Math.random() < dt * 7.5 && this.particles.length < this.maxParticles - 40) {
      this.particles.push({
        pos: new THREE3.Vector3(-2.55 + (Math.random() - 0.5) * 1.4, 1.3 + Math.random() * 0.4, -3.5),
        vel: new THREE3.Vector3((Math.random() - 0.5) * 0.3, 0.65 + Math.random() * 0.55, 0.25 + Math.random() * 0.35),
        life: 0,
        maxLife: 1.6 + Math.random() * 1.4,
        size: 0.1,
        color: new THREE3.Color("#ff8c32")
      });
    }
    const posArr = this.particlePosAttr.array;
    const colArr = this.particleColAttr.array;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 2.4 * dt;
      p.pos.addScaledVector(p.vel, dt);
    }
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (p) {
        const fade = 1 - p.life / p.maxLife;
        posArr[i * 3] = p.pos.x;
        posArr[i * 3 + 1] = p.pos.y;
        posArr[i * 3 + 2] = p.pos.z;
        colArr[i * 3] = p.color.r * fade;
        colArr[i * 3 + 1] = p.color.g * fade;
        colArr[i * 3 + 2] = p.color.b * fade;
      } else {
        posArr[i * 3 + 1] = -999;
      }
    }
    this.particlePosAttr.needsUpdate = true;
    this.particleColAttr.needsUpdate = true;
    const camPos = this.baseCamPos.clone();
    camPos.x += Math.sin(this.elapsed * 0.35) * 0.18;
    camPos.y += Math.cos(this.elapsed * 0.28) * 0.08;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const s = this.shakeIntensity * (this.shakeTime / 0.28);
      camPos.x += (Math.random() - 0.5) * s;
      camPos.y += (Math.random() - 0.5) * s;
    }
    this.camera.position.copy(camPos);
    this.camera.lookAt(this.camLookTarget);
  }
  render() {
    this.composer.render();
  }
  handleResize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    if (aspect < 1) {
      this.camera.fov = 46;
      this.baseCamPos.set(0, 9.2, 13.8);
    } else if (aspect < 1.35) {
      this.camera.fov = 38;
      this.baseCamPos.set(0, 8, 12.2);
    } else {
      this.camera.fov = 34;
      this.baseCamPos.set(0, 7.6, 11.4);
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
  }
  dispose() {
    for (const v of this.vessels) v.dispose();
    this.clearPuddles();
    this.renderer.dispose();
  }
};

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
var FoundryAudio = class {
  mgr;
  loaded = false;
  bgmStarted = false;
  pourInterval = null;
  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: "molten_volume_foundry_muted",
      defaultSfxMinGapMs: 45
    });
  }
  async init() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: "assets/audio/foundry_bgm.mp3",
        bell: "assets/audio/bell_match.wav",
        pour: "assets/audio/pour_loop.wav",
        overflow: "assets/audio/overflow_sizzle.wav",
        underfill: "assets/audio/underfill_thud.wav",
        select: "assets/audio/select_clink.wav",
        click: "assets/audio/ui_click.wav"
      });
    } catch {
    }
  }
  unlockAndStartBgm() {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }
  playSelect() {
    this.mgr.unlock();
    this.mgr.playSfx("select", { volume: 0.55, jitter: 0.06 });
  }
  playClick() {
    this.mgr.unlock();
    this.mgr.playSfx("click", { volume: 0.48, jitter: 0.04 });
  }
  playBell() {
    this.mgr.unlock();
    this.mgr.playSfx("bell", { volume: 0.85 });
  }
  playOverflow() {
    this.mgr.unlock();
    this.mgr.playSfx("overflow", { volume: 0.82 });
  }
  playUnderfill() {
    this.mgr.unlock();
    this.mgr.playSfx("underfill", { volume: 0.7 });
  }
  startPourSound() {
    this.mgr.unlock();
    if (this.pourInterval !== null) return;
    this.mgr.playSfx("pour", { volume: 0.52, rate: 0.95 });
    this.pourInterval = window.setInterval(() => {
      this.mgr.playSfx("pour", { volume: 0.45, rate: 0.92 + Math.random() * 0.14 });
    }, 1150);
  }
  stopPourSound() {
    if (this.pourInterval !== null) {
      window.clearInterval(this.pourInterval);
      this.pourInterval = null;
    }
  }
  toggleMute() {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }
  isMuted() {
    return this.mgr.isMuted();
  }
  dispose() {
    this.stopPourSound();
    this.mgr.dispose();
  }
};

// src/main.ts
var MoltenVolumeFoundryGame = class {
  canvas;
  foundry;
  audio;
  timer = new THREE4.Timer();
  raycaster = new THREE4.Raycaster();
  pointerNdc = new THREE4.Vector2();
  paused = false;
  rafId = 0;
  currentOrder = CURATED_ORDERS[0];
  attemptsInShift = 0;
  exactMatchesInShift = 0;
  savedProgress = { bestScore: 0, bestStreak: 0 };
  // Pour simulation state
  pourProgress = 0;
  pourStartFill = 0;
  pourTargetFill = 0;
  pourWillOverflow = false;
  overflowTriggered = false;
  pourDuration = 1.35;
  sparkAccum = 0;
  // Projected 3D labels
  worldLabelsEl;
  vesselLabelEls = [];
  // DOM references
  titleOverlay = document.getElementById("title-overlay");
  btnStart = document.getElementById("btn-start");
  titleHint = document.getElementById("title-hint");
  hudLayer = document.getElementById("hud-layer");
  orderBadge = document.getElementById("order-badge");
  orderModeBadge = document.getElementById("order-mode-badge");
  orderTitle = document.getElementById("order-title");
  orderPrompt = document.getElementById("order-prompt");
  orderSourcePill = document.getElementById("order-source-pill");
  hudScore = document.getElementById("hud-score");
  hudStreak = document.getElementById("hud-streak");
  hudHeatFill = document.getElementById("hud-heat-fill");
  btnPiMode = document.getElementById("btn-pi-mode");
  btnFormulas = document.getElementById("btn-formulas");
  btnMute = document.getElementById("btn-mute");
  formulaCard = document.getElementById("formula-card");
  vesselDock = document.getElementById("vessel-dock");
  puddleWarning = document.getElementById("puddle-warning");
  btnPour = document.getElementById("btn-pour");
  feedbackBanner = document.getElementById("feedback-banner");
  feedbackTitle = document.getElementById("feedback-title");
  feedbackDetail = document.getElementById("feedback-detail");
  btnNextOrder = document.getElementById("btn-next-order");
  btnRetryOrder = document.getElementById("btn-retry-order");
  completeOverlay = document.getElementById("complete-overlay");
  sumScore = document.getElementById("sum-score");
  sumStreak = document.getElementById("sum-streak");
  sumAccuracy = document.getElementById("sum-accuracy");
  btnEndless = document.getElementById("btn-endless");
  btnRestart = document.getElementById("btn-restart");
  state = {
    screen: "title",
    score: 0,
    lives: 3,
    streak: 0,
    bestStreak: 0,
    orderIndex: 0,
    totalCuratedOrders: CURATED_ORDERS.length,
    endlessMode: false,
    selectedVesselIndex: 0,
    pourPhase: "idle",
    poursDoneInOrder: 0,
    poursRequiredInOrder: 1,
    crucibleHeat: 0.42,
    puddleCount: 0,
    slowPourActive: false,
    piMode: "pi",
    lastOutcome: null,
    player: {
      x: -4,
      y: 3.55,
      z: -0.1,
      selectedVessel: "A"
    }
  };
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.worldLabelsEl = document.getElementById("world-labels");
    this.foundry = new FoundryScene(this.canvas);
    this.audio = new FoundryAudio();
    if (window.matchMedia("(pointer: coarse)").matches) {
      this.titleHint.textContent = "Tap a glass vessel on the bench, then tap Pour Glaze";
    }
    this.bindEvents();
    this.exposeWindowHandle();
  }
  async boot() {
    await Promise.all([
      this.foundry.loadAssetsAndWarmup(),
      this.audio.init(),
      document.fonts?.ready ?? Promise.resolve(),
      loadState("foundry_progress_v1", { bestScore: 0, bestStreak: 0 }).then((s) => {
        this.savedProgress = s;
      })
    ]);
    this.loadOrder(0, false);
    this.btnStart.disabled = false;
    this.btnStart.textContent = "Enter Foundry";
    this.btnStart.setAttribute("data-gate", "ready");
    this.updateMuteLabel();
    this.timer.reset();
    this.loop(performance.now());
  }
  bindEvents() {
    window.addEventListener("resize", () => this.foundry.handleResize());
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.paused = false;
    });
    this.btnStart.addEventListener("click", () => this.startGame());
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.state.screen !== "playing" || this.state.pourPhase !== "idle") return;
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = (e.clientX - rect.left) / rect.width * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.foundry.camera);
      const hits = this.raycaster.intersectObjects(this.foundry.getHitMeshes(), false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.vesselIndex;
        if (typeof idx === "number") {
          this.selectVessel(idx);
        }
      }
    });
    this.btnPour.addEventListener("click", () => this.triggerPour());
    this.btnNextOrder.addEventListener("click", () => this.nextOrder());
    this.btnRetryOrder.addEventListener("click", () => this.retryOrder());
    this.btnPiMode.addEventListener("click", () => {
      this.audio.playClick();
      this.state.piMode = this.state.piMode === "pi" ? "decimal" : "pi";
      this.btnPiMode.textContent = this.state.piMode === "pi" ? "Mode: \u03C0" : "Mode: 3.14";
      this.btnPiMode.classList.toggle("active", this.state.piMode === "pi");
      this.refreshOrderText();
    });
    this.btnFormulas.addEventListener("click", () => {
      this.audio.playClick();
      const hidden = this.formulaCard.classList.toggle("hidden");
      this.btnFormulas.classList.toggle("active", !hidden);
    });
    this.btnMute.addEventListener("click", () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });
    this.btnEndless.addEventListener("click", () => {
      this.audio.playClick();
      this.state.endlessMode = true;
      this.completeOverlay.classList.add("hidden");
      this.state.screen = "playing";
      this.hudLayer.classList.remove("hidden");
      this.loadOrder(this.state.orderIndex + 1, true);
    });
    this.btnRestart.addEventListener("click", () => {
      this.audio.playClick();
      this.resetShift();
    });
    window.addEventListener("keydown", (e) => {
      if (this.state.screen === "title") {
        if ((e.code === "Space" || e.code === "Enter") && !this.btnStart.disabled) {
          e.preventDefault();
          this.startGame();
        }
        return;
      }
      if (this.state.screen !== "playing") return;
      if (e.code === "Digit1" || e.code === "KeyA") this.selectVessel(0);
      else if (e.code === "Digit2" || e.code === "KeyB") this.selectVessel(1);
      else if (e.code === "Digit3" || e.code === "KeyC") this.selectVessel(2);
      else if (e.code === "Digit4" || e.code === "KeyD") this.selectVessel(3);
      else if (e.code === "Space") {
        e.preventDefault();
        if (this.state.pourPhase === "idle") {
          this.triggerPour();
        } else if (this.state.pourPhase === "result") {
          if (!this.btnNextOrder.classList.contains("hidden")) {
            this.nextOrder();
          } else if (!this.btnRetryOrder.classList.contains("hidden")) {
            this.retryOrder();
          }
        }
      } else if (e.code === "Enter") {
        if (this.state.pourPhase === "result" && !this.btnNextOrder.classList.contains("hidden")) {
          this.nextOrder();
        }
      } else if (e.code === "KeyF") {
        this.btnFormulas.click();
      } else if (e.code === "KeyP") {
        this.btnPiMode.click();
      } else if (e.code === "KeyM") {
        this.btnMute.click();
      }
    });
  }
  updateMuteLabel() {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
    this.btnMute.classList.toggle("active", !muted);
  }
  startGame() {
    if (this.btnStart.disabled) return;
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.titleOverlay.classList.add("hidden");
    this.completeOverlay.classList.add("hidden");
    this.hudLayer.classList.remove("hidden");
    this.state.screen = "playing";
    this.resetShift();
  }
  resetShift() {
    this.state.score = 0;
    this.state.lives = 3;
    this.state.streak = 0;
    this.state.endlessMode = false;
    this.state.crucibleHeat = 0.42;
    this.state.puddleCount = 0;
    this.state.slowPourActive = false;
    this.attemptsInShift = 0;
    this.exactMatchesInShift = 0;
    this.foundry.clearPuddles();
    this.foundry.setHeat(this.state.crucibleHeat);
    this.completeOverlay.classList.add("hidden");
    this.hudLayer.classList.remove("hidden");
    this.state.screen = "playing";
    this.loadOrder(0, false);
    this.syncStatsHud();
  }
  loadOrder(index, endless) {
    this.state.orderIndex = index;
    this.state.endlessMode = endless;
    this.currentOrder = endless ? generateEndlessOrder(index + 1) : CURATED_ORDERS[Math.min(index, CURATED_ORDERS.length - 1)];
    this.state.pourPhase = "idle";
    this.state.poursDoneInOrder = 0;
    this.state.poursRequiredInOrder = this.currentOrder.pourSteps;
    this.state.lastOutcome = null;
    this.foundry.buildOrderVessels(this.currentOrder);
    this.hideFeedback();
    this.buildVesselDockAndLabels();
    this.selectVessel(0, true);
    this.refreshOrderText();
    this.updatePourButton();
    this.syncStatsHud();
  }
  buildVesselDockAndLabels() {
    this.vesselDock.innerHTML = "";
    this.worldLabelsEl.innerHTML = "";
    this.vesselLabelEls = [];
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    this.currentOrder.candidates.forEach((cand, idx) => {
      const btn = document.createElement("button");
      btn.className = "vessel-btn";
      btn.dataset.index = String(idx);
      const keyHint = isTouch ? "" : ` [${idx + 1}]`;
      btn.innerHTML = `
        <span class="vb-head"><span>Mold ${cand.label} \u2022 ${shapeDisplayName(cand.shape)}</span><span style="margin-left:6px;opacity:0.78;">${keyHint}</span></span>
        <span class="vb-dims">${formatVesselDims(cand)}</span>
      `;
      btn.addEventListener("click", () => this.selectVessel(idx));
      this.vesselDock.appendChild(btn);
      const tag = document.createElement("div");
      tag.className = "vessel-tag";
      tag.innerHTML = `
        <div class="tag-id">${cand.label} \u2022 ${shapeDisplayName(cand.shape)}</div>
        <div class="tag-dims">${formatVesselDims(cand)}</div>
        <div class="tag-fill"></div>
      `;
      tag.addEventListener("click", () => {
        if (this.state.screen === "playing" && this.state.pourPhase === "idle") {
          this.selectVessel(idx);
        }
      });
      this.worldLabelsEl.appendChild(tag);
      this.vesselLabelEls.push(tag);
    });
  }
  refreshOrderText() {
    const o = this.currentOrder;
    this.orderBadge.textContent = this.state.endlessMode ? `Endless #${this.state.orderIndex + 1}` : `Order ${this.state.orderIndex + 1} / ${CURATED_ORDERS.length}`;
    this.orderModeBadge.textContent = o.badge;
    this.orderModeBadge.className = `badge ${o.kind === "discovery" ? "discovery" : ""}`;
    this.orderTitle.textContent = o.title;
    this.orderPrompt.textContent = o.prompt;
    this.orderSourcePill.textContent = this.state.piMode === "pi" ? o.sourceLabelPi : o.sourceLabelDecimal;
  }
  selectVessel(index, silent = false) {
    if (this.state.pourPhase !== "idle") return;
    const vessels = this.foundry.getVessels();
    if (index < 0 || index >= vessels.length) return;
    if (this.state.poursDoneInOrder > 0 && index !== this.state.selectedVesselIndex) {
      vessels[this.state.selectedVesselIndex]?.setFillFraction(0);
      this.state.poursDoneInOrder = 0;
      this.updateVesselFillTag(this.state.selectedVesselIndex, 0);
    }
    this.state.selectedVesselIndex = index;
    this.state.player.selectedVessel = vessels[index].spec.id;
    vessels.forEach((v, i) => v.setSelected(i === index));
    const btns = this.vesselDock.querySelectorAll(".vessel-btn");
    btns.forEach((b, i) => b.classList.toggle("selected", i === index));
    this.vesselLabelEls.forEach((t, i) => t.classList.toggle("selected", i === index));
    if (!silent) this.audio.playSelect();
    this.updatePourButton();
  }
  updatePourButton() {
    const busy = this.state.pourPhase !== "idle";
    this.btnPour.disabled = busy;
    if (this.currentOrder.pourSteps > 1) {
      const stepNum = Math.min(this.currentOrder.pourSteps, this.state.poursDoneInOrder + 1);
      this.btnPour.textContent = `Pour Cone ${stepNum}/${this.currentOrder.pourSteps}`;
    } else {
      this.btnPour.textContent = "Pour Glaze";
    }
    this.puddleWarning.classList.toggle("hidden", !this.state.slowPourActive);
  }
  triggerPour() {
    if (this.state.screen !== "playing" || this.state.pourPhase !== "idle") return;
    const vessel = this.getSelectedVessel();
    if (!vessel) return;
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.hideFeedback();
    const stepVolPi = this.currentOrder.totalVolumePi / this.currentOrder.pourSteps;
    const vesselVolPi = vesselVolumePi(vessel.spec);
    const prevVolPi = stepVolPi * this.state.poursDoneInOrder;
    const nextVolPi = prevVolPi + stepVolPi;
    this.pourStartFill = Math.min(1, prevVolPi / vesselVolPi);
    const rawTarget = nextVolPi / vesselVolPi;
    this.pourWillOverflow = rawTarget > 1.015;
    this.pourTargetFill = Math.min(1, rawTarget);
    this.overflowTriggered = false;
    this.pourProgress = 0;
    const baseDur = this.currentOrder.pourSteps > 1 ? 0.95 : 1.35;
    this.pourDuration = this.state.slowPourActive ? baseDur * 1.85 : baseDur;
    this.state.pourPhase = "moving_to_vessel";
    this.foundry.moveCrucibleToVessel(vessel);
    this.updatePourButton();
  }
  getSelectedVessel() {
    return this.foundry.getVessels()[this.state.selectedVesselIndex];
  }
  resolvePour() {
    this.audio.stopPourSound();
    this.foundry.setStreamActive(false);
    this.foundry.setCrucibleTilt(0);
    const vessel = this.getSelectedVessel();
    if (!vessel) {
      this.state.pourPhase = "idle";
      return;
    }
    const vesselVolPi = vesselVolumePi(vessel.spec);
    const stepVolPi = this.currentOrder.totalVolumePi / this.currentOrder.pourSteps;
    const nextPoursDone = this.state.poursDoneInOrder + 1;
    const pouredVolPi = stepVolPi * nextPoursDone;
    const fillRatio = pouredVolPi / vesselVolPi;
    const mode = this.state.piMode;
    if (fillRatio > 1.015) {
      this.attemptsInShift++;
      this.state.streak = 0;
      this.state.crucibleHeat = Math.max(0.12, this.state.crucibleHeat - 0.22);
      this.foundry.setHeat(this.state.crucibleHeat);
      this.state.puddleCount++;
      this.state.slowPourActive = true;
      this.state.lastOutcome = "overflow";
      this.state.pourPhase = "result";
      const spilledPi = pouredVolPi - vesselVolPi;
      this.showFeedback(
        "overflow",
        "Molten Overflow!",
        `Mold ${vessel.spec.label} holds ${formatVolume(vesselVolPi, mode)}, but ${formatVolume(pouredVolPi, mode)} was poured (${formatVolume(spilledPi, mode)} spilled onto the floor \u2014 next pour slowed).`,
        false
      );
      this.syncStatsHud();
      this.foundry.returnCrucibleHome();
      return;
    }
    if (nextPoursDone < this.currentOrder.pourSteps) {
      this.state.poursDoneInOrder = nextPoursDone;
      this.state.lastOutcome = "step_complete";
      this.state.pourPhase = "idle";
      this.audio.playSelect();
      this.updateVesselFillTag(this.state.selectedVesselIndex, fillRatio);
      const pct = Math.round(fillRatio * 100);
      this.showFeedback(
        "underfill",
        `Cone ${nextPoursDone} of ${this.currentOrder.pourSteps} Poured (${pct}% Full)`,
        `Now at ${formatVolume(pouredVolPi, mode)} inside Mold ${vessel.spec.label}. Pour the next cone!`,
        false,
        true
      );
      this.updatePourButton();
      return;
    }
    this.attemptsInShift++;
    const diff = Math.abs(fillRatio - this.currentOrder.targetFillRatio);
    this.updateVesselFillTag(this.state.selectedVesselIndex, fillRatio);
    if (diff < 0.025) {
      this.exactMatchesInShift++;
      this.state.streak++;
      this.state.bestStreak = Math.max(this.state.bestStreak, this.state.streak);
      const streakBonus = Math.min(150, (this.state.streak - 1) * 25);
      this.state.score += 100 + streakBonus;
      this.state.crucibleHeat = Math.min(1, this.state.crucibleHeat + 0.14);
      this.foundry.setHeat(this.state.crucibleHeat);
      this.state.slowPourActive = false;
      this.state.lastOutcome = "exact";
      this.state.pourPhase = "result";
      this.audio.playBell();
      this.foundry.spawnCelebrationBurst(vessel);
      this.foundry.returnCrucibleHome();
      const takeaway = mode === "pi" ? this.currentOrder.mathTakeawayPi : this.currentOrder.mathTakeawayDecimal;
      this.showFeedback("exact", "Exact Match! Studio Bell Rings", takeaway, true);
      if (this.state.score > this.savedProgress.bestScore || this.state.bestStreak > this.savedProgress.bestStreak) {
        this.savedProgress = {
          bestScore: Math.max(this.savedProgress.bestScore, this.state.score),
          bestStreak: Math.max(this.savedProgress.bestStreak, this.state.bestStreak)
        };
        void saveState("foundry_progress_v1", this.savedProgress);
      }
      this.syncStatsHud();
    } else {
      this.state.streak = 0;
      this.state.crucibleHeat = Math.max(0.18, this.state.crucibleHeat - 0.08);
      this.foundry.setHeat(this.state.crucibleHeat);
      this.state.lastOutcome = "underfill";
      this.state.pourPhase = "result";
      this.audio.playUnderfill();
      this.foundry.returnCrucibleHome();
      const pct = Math.round(fillRatio * 100);
      const remainingPi = vesselVolPi - pouredVolPi;
      const fractionNote = Math.abs(fillRatio - 2 / 3) < 0.02 ? " (\u2154 full)" : Math.abs(fillRatio - 1 / 3) < 0.02 ? " (\u2153 full)" : Math.abs(fillRatio - 0.5) < 0.02 ? " (\xBD full)" : "";
      this.showFeedback(
        "underfill",
        `Underfilled \u2014 ${pct}% Full${fractionNote}`,
        `Mold ${vessel.spec.label} holds ${formatVolume(vesselVolPi, mode)}, leaving ${formatVolume(remainingPi, mode)} of empty space. Try a smaller vessel!`,
        false
      );
      this.syncStatsHud();
    }
  }
  updateVesselFillTag(index, fillRatio) {
    const tag = this.vesselLabelEls[index];
    if (!tag) return;
    const fillEl = tag.querySelector(".tag-fill");
    if (!fillEl) return;
    if (fillRatio <= 5e-3) {
      fillEl.textContent = "";
    } else if (fillRatio > 1.01) {
      fillEl.textContent = "OVERFLOW";
    } else {
      fillEl.textContent = `${Math.round(fillRatio * 100)}% full`;
    }
  }
  showFeedback(kind, title, detail, canAdvance, passiveStep = false) {
    this.feedbackBanner.className = `feedback-banner ${kind}`;
    this.feedbackTitle.textContent = title;
    this.feedbackDetail.textContent = detail;
    this.btnNextOrder.classList.toggle("hidden", !canAdvance);
    this.btnRetryOrder.classList.toggle("hidden", canAdvance || passiveStep);
    this.updatePourButton();
  }
  hideFeedback() {
    this.feedbackBanner.classList.add("hidden");
  }
  retryOrder() {
    this.audio.playClick();
    for (let i = 0; i < this.foundry.getVessels().length; i++) {
      this.foundry.getVessels()[i].setFillFraction(0);
      this.updateVesselFillTag(i, 0);
    }
    this.state.poursDoneInOrder = 0;
    this.state.pourPhase = "idle";
    this.hideFeedback();
    this.updatePourButton();
  }
  nextOrder() {
    this.audio.playClick();
    if (!this.state.endlessMode && this.state.orderIndex + 1 >= CURATED_ORDERS.length) {
      this.showCompletionModal();
      return;
    }
    this.loadOrder(this.state.orderIndex + 1, this.state.endlessMode);
  }
  showCompletionModal() {
    this.state.screen = "gameover";
    this.hudLayer.classList.add("hidden");
    this.completeOverlay.classList.remove("hidden");
    this.sumScore.textContent = String(this.state.score);
    this.sumStreak.textContent = String(this.state.bestStreak);
    const acc = this.attemptsInShift > 0 ? Math.round(this.exactMatchesInShift / this.attemptsInShift * 100) : 100;
    this.sumAccuracy.textContent = `${acc}%`;
  }
  syncStatsHud() {
    this.hudScore.textContent = String(this.state.score);
    this.hudStreak.textContent = String(this.state.streak);
    const heatPct = Math.round(15 + this.state.crucibleHeat * 85);
    this.hudHeatFill.style.width = `${heatPct}%`;
    this.puddleWarning.classList.toggle("hidden", !this.state.slowPourActive);
  }
  /** Step simulation deterministically by dt seconds */
  stepSimulation(dt) {
    const vessel = this.getSelectedVessel();
    if (this.state.pourPhase === "moving_to_vessel" && vessel) {
      if (this.foundry.isCrucibleAtTarget()) {
        this.state.pourPhase = "pouring";
        this.foundry.setCrucibleTilt(0.72);
        this.foundry.setStreamActive(true, vessel);
        this.audio.startPourSound();
      }
    } else if (this.state.pourPhase === "pouring" && vessel) {
      this.pourProgress += dt / this.pourDuration;
      const t = Math.min(1, this.pourProgress);
      const currentFill = this.pourStartFill + (this.pourTargetFill - this.pourStartFill) * t;
      vessel.setFillFraction(currentFill);
      this.sparkAccum += dt;
      if (this.sparkAccum >= 0.09) {
        this.sparkAccum = 0;
        this.foundry.spawnPourSparks(vessel);
      }
      if (this.pourWillOverflow && currentFill >= 0.99 && !this.overflowTriggered) {
        this.overflowTriggered = true;
        vessel.triggerOverflowFlash();
        this.foundry.spawnOverflowPuddle(vessel);
        this.audio.playOverflow();
        this.updateVesselFillTag(this.state.selectedVesselIndex, 1.2);
      }
      if (this.pourProgress >= 1) {
        this.resolvePour();
      }
    }
    this.foundry.update(dt, vessel);
    const cp = this.foundry.getCruciblePosition();
    this.state.player.x = Number(cp.x.toFixed(2));
    this.state.player.y = Number(cp.y.toFixed(2));
    this.state.player.z = Number(cp.z.toFixed(2));
  }
  updateWorldLabels() {
    const show = this.state.screen === "playing";
    this.worldLabelsEl.style.display = show ? "block" : "none";
    if (!show) return;
    const vessels = this.foundry.getVessels();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const proj = new THREE4.Vector3();
    for (let i = 0; i < vessels.length; i++) {
      const el = this.vesselLabelEls[i];
      if (!el) continue;
      vessels[i].getWorldLabelPosition(proj);
      proj.project(this.foundry.camera);
      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;
      el.style.left = `${Math.round(sx)}px`;
      el.style.top = `${Math.round(sy)}px`;
    }
  }
  loop = (now) => {
    this.rafId = requestAnimationFrame(this.loop);
    if (this.paused) return;
    this.timer.update(now);
    const dt = Math.min(0.05, Math.max(1e-3, this.timer.getDelta()));
    this.stepSimulation(dt);
    this.updateWorldLabels();
    this.foundry.render();
  };
  exposeWindowHandle() {
    window.game = {
      state: this.state,
      sim: (seconds) => {
        const step = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / step));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(step);
        }
        this.updateWorldLabels();
        this.foundry.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.timer.reset();
      },
      selectVessel: (index) => this.selectVessel(index),
      triggerPour: () => this.triggerPour(),
      nextOrder: () => this.nextOrder(),
      startGame: () => this.startGame()
    };
  }
};
var game = new MoltenVolumeFoundryGame();
void game.boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvb3JkZXJzLnRzIiwgIi4uL3NyYy9zY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL0JWSC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL0NvbnN0YW50cy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9BcnJheUJveFV0aWxpdGllcy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2J1aWxkL2NvbXB1dGVCb3VuZHNVdGlscy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2J1aWxkL3NwbGl0VXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9idWlsZC9zb3J0VXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9idWlsZC9idWlsZFRyZWUuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L3NoYXBlY2FzdC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9QcmltaXRpdmVQb29sLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvdXRpbHMvQnVmZmVyU3RhY2suanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L2J2aGNhc3QuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9CVkhUcmF2ZXJzYWxIZWxwZXIuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9HZW9tZXRyeUJWSC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9CdWZmZXJVdGlscy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2J1aWxkL2dlb21ldHJ5VXRpbHMuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9NZXNoQlZILmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL21hdGgvT3JpZW50ZWRCb3guanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvbWF0aC9TZXBhcmF0aW5nQXhpc0JvdW5kcy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9tYXRoL0V4dGVuZGVkVHJpYW5nbGUuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvbWF0aC9NYXRoVXRpbGl0aWVzLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL3V0aWxzL0V4dGVuZGVkVHJpYW5nbGVQb29sLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9jbG9zZXN0UG9pbnRUb1BvaW50LmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL3V0aWxzL1RocmVlUmF5SW50ZXJzZWN0VXRpbGl0aWVzLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL3V0aWxzL1RyaWFuZ2xlVXRpbGl0aWVzLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvdXRpbHMvaXRlcmF0aW9uVXRpbHMuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9yZWZpdC5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS91dGlscy9pbnRlcnNlY3RVdGlscy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL3V0aWxzL2l0ZXJhdGlvblV0aWxzX2luZGlyZWN0LmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy9jb3JlL2Nhc3QvcmF5Y2FzdC5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L3JheWNhc3RGaXJzdC5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L2ludGVyc2VjdHNHZW9tZXRyeS5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L2Nsb3Nlc3RQb2ludFRvR2VvbWV0cnkuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9yZWZpdF9pbmRpcmVjdC5nZW5lcmF0ZWQuanMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy90aHJlZS1tZXNoLWJ2aC9zcmMvY29yZS9jYXN0L3JheWNhc3RfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9yYXljYXN0Rmlyc3RfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9pbnRlcnNlY3RzR2VvbWV0cnlfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvdGhyZWUtbWVzaC1idmgvc3JjL2NvcmUvY2FzdC9jbG9zZXN0UG9pbnRUb0dlb21ldHJ5X2luZGlyZWN0LmdlbmVyYXRlZC5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9HZW9tZXRyeVJheUludGVyc2VjdFV0aWxpdGllcy5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL3RocmVlLW1lc2gtYnZoL3NyYy91dGlscy9FeHRlbnNpb25VdGlsaXRpZXMuanMiLCAiLi4vc3JjL3Zlc3NlbHMudHMiLCAiLi4vc3JjL3NoYWRlcldhcm11cC50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlLCBPcmRlclNwZWMsIFBvdXJPdXRjb21lIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQge1xuICBDVVJBVEVEX09SREVSUyxcbiAgZm9ybWF0TnVtLFxuICBmb3JtYXRWZXNzZWxEaW1zLFxuICBmb3JtYXRWb2x1bWUsXG4gIGdlbmVyYXRlRW5kbGVzc09yZGVyLFxuICBzaGFwZURpc3BsYXlOYW1lLFxuICB2ZXNzZWxWb2x1bWVQaSxcbn0gZnJvbSAnLi9vcmRlcnMnO1xuaW1wb3J0IHsgRm91bmRyeVNjZW5lIH0gZnJvbSAnLi9zY2VuZSc7XG5pbXBvcnQgeyBGb3VuZHJ5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgR2xhc3NWZXNzZWwzRCB9IGZyb20gJy4vdmVzc2Vscyc7XG5cbmludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgYmVzdFNjb3JlOiBudW1iZXI7XG4gIGJlc3RTdHJlYWs6IG51bWJlcjtcbn1cblxuY2xhc3MgTW9sdGVuVm9sdW1lRm91bmRyeUdhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZm91bmRyeTogRm91bmRyeVNjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBGb3VuZHJ5QXVkaW87XG4gIHByaXZhdGUgdGltZXIgPSBuZXcgVEhSRUUuVGltZXIoKTtcbiAgcHJpdmF0ZSByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG4gIHByaXZhdGUgcG9pbnRlck5kYyA9IG5ldyBUSFJFRS5WZWN0b3IyKCk7XG5cbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgY3VycmVudE9yZGVyOiBPcmRlclNwZWMgPSBDVVJBVEVEX09SREVSU1swXTtcbiAgcHJpdmF0ZSBhdHRlbXB0c0luU2hpZnQgPSAwO1xuICBwcml2YXRlIGV4YWN0TWF0Y2hlc0luU2hpZnQgPSAwO1xuICBwcml2YXRlIHNhdmVkUHJvZ3Jlc3M6IFNhdmVkUHJvZ3Jlc3MgPSB7IGJlc3RTY29yZTogMCwgYmVzdFN0cmVhazogMCB9O1xuXG4gIC8vIFBvdXIgc2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHBvdXJQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgcG91clN0YXJ0RmlsbCA9IDA7XG4gIHByaXZhdGUgcG91clRhcmdldEZpbGwgPSAwO1xuICBwcml2YXRlIHBvdXJXaWxsT3ZlcmZsb3cgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvdmVyZmxvd1RyaWdnZXJlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBvdXJEdXJhdGlvbiA9IDEuMzU7XG4gIHByaXZhdGUgc3BhcmtBY2N1bSA9IDA7XG5cbiAgLy8gUHJvamVjdGVkIDNEIGxhYmVsc1xuICBwcml2YXRlIHdvcmxkTGFiZWxzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZlc3NlbExhYmVsRWxzOiBIVE1MRWxlbWVudFtdID0gW107XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGludCcpITtcbiAgcHJpdmF0ZSBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gIHByaXZhdGUgb3JkZXJCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1iYWRnZScpITtcbiAgcHJpdmF0ZSBvcmRlck1vZGVCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1tb2RlLWJhZGdlJykhO1xuICBwcml2YXRlIG9yZGVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItdGl0bGUnKSE7XG4gIHByaXZhdGUgb3JkZXJQcm9tcHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItcHJvbXB0JykhO1xuICBwcml2YXRlIG9yZGVyU291cmNlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1zb3VyY2UtcGlsbCcpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgaHVkSGVhdEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhlYXQtZmlsbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blBpTW9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGktbW9kZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkZvcm11bGFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1mb3JtdWxhcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBmb3JtdWxhQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmb3JtdWxhLWNhcmQnKSE7XG4gIHByaXZhdGUgdmVzc2VsRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXNzZWwtZG9jaycpITtcbiAgcHJpdmF0ZSBwdWRkbGVXYXJuaW5nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3B1ZGRsZS13YXJuaW5nJykhO1xuICBwcml2YXRlIGJ0blBvdXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBvdXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1iYW5uZXInKSE7XG4gIHByaXZhdGUgZmVlZGJhY2tUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10aXRsZScpITtcbiAgcHJpdmF0ZSBmZWVkYmFja0RldGFpbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1kZXRhaWwnKSE7XG4gIHByaXZhdGUgYnRuTmV4dE9yZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LW9yZGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmV0cnlPcmRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmV0cnktb3JkZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzdW1TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NvcmUnKSE7XG4gIHByaXZhdGUgc3VtU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zdHJlYWsnKSE7XG4gIHByaXZhdGUgc3VtQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIGJ0bkVuZGxlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVuZGxlc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcmVhZG9ubHkgc3RhdGU6IEdhbWVTdGF0ZSA9IHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgc2NvcmU6IDAsXG4gICAgbGl2ZXM6IDMsXG4gICAgc3RyZWFrOiAwLFxuICAgIGJlc3RTdHJlYWs6IDAsXG4gICAgb3JkZXJJbmRleDogMCxcbiAgICB0b3RhbEN1cmF0ZWRPcmRlcnM6IENVUkFURURfT1JERVJTLmxlbmd0aCxcbiAgICBlbmRsZXNzTW9kZTogZmFsc2UsXG4gICAgc2VsZWN0ZWRWZXNzZWxJbmRleDogMCxcbiAgICBwb3VyUGhhc2U6ICdpZGxlJyxcbiAgICBwb3Vyc0RvbmVJbk9yZGVyOiAwLFxuICAgIHBvdXJzUmVxdWlyZWRJbk9yZGVyOiAxLFxuICAgIGNydWNpYmxlSGVhdDogMC40MixcbiAgICBwdWRkbGVDb3VudDogMCxcbiAgICBzbG93UG91ckFjdGl2ZTogZmFsc2UsXG4gICAgcGlNb2RlOiAncGknLFxuICAgIGxhc3RPdXRjb21lOiBudWxsLFxuICAgIHBsYXllcjoge1xuICAgICAgeDogLTQuMCxcbiAgICAgIHk6IDMuNTUsXG4gICAgICB6OiAtMC4xLFxuICAgICAgc2VsZWN0ZWRWZXNzZWw6ICdBJyxcbiAgICB9LFxuICB9O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy53b3JsZExhYmVsc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmxkLWxhYmVscycpITtcbiAgICB0aGlzLmZvdW5kcnkgPSBuZXcgRm91bmRyeVNjZW5lKHRoaXMuY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IEZvdW5kcnlBdWRpbygpO1xuXG4gICAgaWYgKHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpIHtcbiAgICAgIHRoaXMudGl0bGVIaW50LnRleHRDb250ZW50ID0gJ1RhcCBhIGdsYXNzIHZlc3NlbCBvbiB0aGUgYmVuY2gsIHRoZW4gdGFwIFBvdXIgR2xhemUnO1xuICAgIH1cblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBhc3luYyBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIHRoaXMuZm91bmRyeS5sb2FkQXNzZXRzQW5kV2FybXVwKCksXG4gICAgICB0aGlzLmF1ZGlvLmluaXQoKSxcbiAgICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeSA/PyBQcm9taXNlLnJlc29sdmUoKSxcbiAgICAgIGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPignZm91bmRyeV9wcm9ncmVzc192MScsIHsgYmVzdFNjb3JlOiAwLCBiZXN0U3RyZWFrOiAwIH0pLnRoZW4oKHMpID0+IHtcbiAgICAgICAgdGhpcy5zYXZlZFByb2dyZXNzID0gcztcbiAgICAgIH0pLFxuICAgIF0pO1xuXG4gICAgLy8gU3RhZ2UgT3JkZXIgMSB2ZXNzZWxzIGJlaGluZCB0aGUgbGl2ZSB0aXRsZSBzY3JlZW4gc28gdGhlIHN0dWRpbyBsb29rcyBsdW1pbm91cyByaWdodCBhd2F5XG4gICAgdGhpcy5sb2FkT3JkZXIoMCwgZmFsc2UpO1xuXG4gICAgLy8gRmxpcCBzdGFydCBnYXRlIHRvIHJlYWR5XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnRW50ZXIgRm91bmRyeSc7XG4gICAgdGhpcy5idG5TdGFydC5zZXRBdHRyaWJ1dGUoJ2RhdGEtZ2F0ZScsICdyZWFkeScpO1xuXG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB0aGlzLnRpbWVyLnJlc2V0KCk7XG4gICAgdGhpcy5sb29wKHBlcmZvcm1hbmNlLm5vdygpKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5mb3VuZHJ5LmhhbmRsZVJlc2l6ZSgpKTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIH0pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIFRpdGxlIHN0YXJ0XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRHYW1lKCkpO1xuXG4gICAgLy8gQ2FudmFzIDNEIHZlc3NlbCBwaWNraW5nXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wb3VyUGhhc2UgIT09ICdpZGxlJykgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgdGhpcy5wb2ludGVyTmRjLnggPSAoKGUuY2xpZW50WCAtIHJlY3QubGVmdCkgLyByZWN0LndpZHRoKSAqIDIgLSAxO1xuICAgICAgdGhpcy5wb2ludGVyTmRjLnkgPSAtKChlLmNsaWVudFkgLSByZWN0LnRvcCkgLyByZWN0LmhlaWdodCkgKiAyICsgMTtcbiAgICAgIHRoaXMucmF5Y2FzdGVyLnNldEZyb21DYW1lcmEodGhpcy5wb2ludGVyTmRjLCB0aGlzLmZvdW5kcnkuY2FtZXJhKTtcbiAgICAgIGNvbnN0IGhpdHMgPSB0aGlzLnJheWNhc3Rlci5pbnRlcnNlY3RPYmplY3RzKHRoaXMuZm91bmRyeS5nZXRIaXRNZXNoZXMoKSwgZmFsc2UpO1xuICAgICAgaWYgKGhpdHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBpZHggPSBoaXRzWzBdLm9iamVjdC51c2VyRGF0YS52ZXNzZWxJbmRleCBhcyBudW1iZXI7XG4gICAgICAgIGlmICh0eXBlb2YgaWR4ID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHRoaXMuc2VsZWN0VmVzc2VsKGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEhVRCBidXR0b25zXG4gICAgdGhpcy5idG5Qb3VyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy50cmlnZ2VyUG91cigpKTtcbiAgICB0aGlzLmJ0bk5leHRPcmRlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMubmV4dE9yZGVyKCkpO1xuICAgIHRoaXMuYnRuUmV0cnlPcmRlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucmV0cnlPcmRlcigpKTtcblxuICAgIHRoaXMuYnRuUGlNb2RlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhdGUucGlNb2RlID0gdGhpcy5zdGF0ZS5waU1vZGUgPT09ICdwaScgPyAnZGVjaW1hbCcgOiAncGknO1xuICAgICAgdGhpcy5idG5QaU1vZGUudGV4dENvbnRlbnQgPSB0aGlzLnN0YXRlLnBpTW9kZSA9PT0gJ3BpJyA/ICdNb2RlOiBcdTAzQzAnIDogJ01vZGU6IDMuMTQnO1xuICAgICAgdGhpcy5idG5QaU1vZGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5zdGF0ZS5waU1vZGUgPT09ICdwaScpO1xuICAgICAgdGhpcy5yZWZyZXNoT3JkZXJUZXh0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkZvcm11bGFzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGNvbnN0IGhpZGRlbiA9IHRoaXMuZm9ybXVsYUNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0bkZvcm11bGFzLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFoaWRkZW4pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FbmRsZXNzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhdGUuZW5kbGVzc01vZGUgPSB0cnVlO1xuICAgICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmxvYWRPcmRlcih0aGlzLnN0YXRlLm9yZGVySW5kZXggKyAxLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnJlc2V0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpICYmICF0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5jb2RlID09PSAnRGlnaXQxJyB8fCBlLmNvZGUgPT09ICdLZXlBJykgdGhpcy5zZWxlY3RWZXNzZWwoMCk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInIHx8IGUuY29kZSA9PT0gJ0tleUInKSB0aGlzLnNlbGVjdFZlc3NlbCgxKTtcbiAgICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MycgfHwgZS5jb2RlID09PSAnS2V5QycpIHRoaXMuc2VsZWN0VmVzc2VsKDIpO1xuICAgICAgZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQ0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykgdGhpcy5zZWxlY3RWZXNzZWwoMyk7XG4gICAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5wb3VyUGhhc2UgPT09ICdpZGxlJykge1xuICAgICAgICAgIHRoaXMudHJpZ2dlclBvdXIoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnBvdXJQaGFzZSA9PT0gJ3Jlc3VsdCcpIHtcbiAgICAgICAgICBpZiAoIXRoaXMuYnRuTmV4dE9yZGVyLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICAgIHRoaXMubmV4dE9yZGVyKCk7XG4gICAgICAgICAgfSBlbHNlIGlmICghdGhpcy5idG5SZXRyeU9yZGVyLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICAgIHRoaXMucmV0cnlPcmRlcigpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUucG91clBoYXNlID09PSAncmVzdWx0JyAmJiAhdGhpcy5idG5OZXh0T3JkZXIuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMubmV4dE9yZGVyKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5RicpIHtcbiAgICAgICAgdGhpcy5idG5Gb3JtdWxhcy5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlQJykge1xuICAgICAgICB0aGlzLmJ0blBpTW9kZS5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICB0aGlzLmJ0bk11dGUuY2xpY2soKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIW11dGVkKTtcbiAgfVxuXG4gIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5idG5TdGFydC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIHRoaXMucmVzZXRTaGlmdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RhdGUubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RhdGUuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN0YXRlLmVuZGxlc3NNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5jcnVjaWJsZUhlYXQgPSAwLjQyO1xuICAgIHRoaXMuc3RhdGUucHVkZGxlQ291bnQgPSAwO1xuICAgIHRoaXMuc3RhdGUuc2xvd1BvdXJBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmF0dGVtcHRzSW5TaGlmdCA9IDA7XG4gICAgdGhpcy5leGFjdE1hdGNoZXNJblNoaWZ0ID0gMDtcbiAgICB0aGlzLmZvdW5kcnkuY2xlYXJQdWRkbGVzKCk7XG4gICAgdGhpcy5mb3VuZHJ5LnNldEhlYXQodGhpcy5zdGF0ZS5jcnVjaWJsZUhlYXQpO1xuXG4gICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIHRoaXMubG9hZE9yZGVyKDAsIGZhbHNlKTtcbiAgICB0aGlzLnN5bmNTdGF0c0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkT3JkZXIoaW5kZXg6IG51bWJlciwgZW5kbGVzczogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUub3JkZXJJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuc3RhdGUuZW5kbGVzc01vZGUgPSBlbmRsZXNzO1xuICAgIHRoaXMuY3VycmVudE9yZGVyID0gZW5kbGVzc1xuICAgICAgPyBnZW5lcmF0ZUVuZGxlc3NPcmRlcihpbmRleCArIDEpXG4gICAgICA6IENVUkFURURfT1JERVJTW01hdGgubWluKGluZGV4LCBDVVJBVEVEX09SREVSUy5sZW5ndGggLSAxKV07XG5cbiAgICB0aGlzLnN0YXRlLnBvdXJQaGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLnN0YXRlLnBvdXJzRG9uZUluT3JkZXIgPSAwO1xuICAgIHRoaXMuc3RhdGUucG91cnNSZXF1aXJlZEluT3JkZXIgPSB0aGlzLmN1cnJlbnRPcmRlci5wb3VyU3RlcHM7XG4gICAgdGhpcy5zdGF0ZS5sYXN0T3V0Y29tZSA9IG51bGw7XG5cbiAgICB0aGlzLmZvdW5kcnkuYnVpbGRPcmRlclZlc3NlbHModGhpcy5jdXJyZW50T3JkZXIpO1xuICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG4gICAgdGhpcy5idWlsZFZlc3NlbERvY2tBbmRMYWJlbHMoKTtcbiAgICB0aGlzLnNlbGVjdFZlc3NlbCgwLCB0cnVlKTtcbiAgICB0aGlzLnJlZnJlc2hPcmRlclRleHQoKTtcbiAgICB0aGlzLnVwZGF0ZVBvdXJCdXR0b24oKTtcbiAgICB0aGlzLnN5bmNTdGF0c0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFZlc3NlbERvY2tBbmRMYWJlbHMoKTogdm9pZCB7XG4gICAgdGhpcy52ZXNzZWxEb2NrLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMud29ybGRMYWJlbHNFbC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLnZlc3NlbExhYmVsRWxzID0gW107XG5cbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIHRoaXMuY3VycmVudE9yZGVyLmNhbmRpZGF0ZXMuZm9yRWFjaCgoY2FuZCwgaWR4KSA9PiB7XG4gICAgICAvLyBCb3R0b20gZG9jayBidXR0b25cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd2ZXNzZWwtYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0LmluZGV4ID0gU3RyaW5nKGlkeCk7XG4gICAgICBjb25zdCBrZXlIaW50ID0gaXNUb3VjaCA/ICcnIDogYCBbJHtpZHggKyAxfV1gO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ2Yi1oZWFkXCI+PHNwYW4+TW9sZCAke2NhbmQubGFiZWx9IFx1MjAyMiAke3NoYXBlRGlzcGxheU5hbWUoY2FuZC5zaGFwZSl9PC9zcGFuPjxzcGFuIHN0eWxlPVwibWFyZ2luLWxlZnQ6NnB4O29wYWNpdHk6MC43ODtcIj4ke2tleUhpbnR9PC9zcGFuPjwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJ2Yi1kaW1zXCI+JHtmb3JtYXRWZXNzZWxEaW1zKGNhbmQpfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNlbGVjdFZlc3NlbChpZHgpKTtcbiAgICAgIHRoaXMudmVzc2VsRG9jay5hcHBlbmRDaGlsZChidG4pO1xuXG4gICAgICAvLyBGbG9hdGluZyAzRC1wcm9qZWN0ZWQgdGFnIHVuZGVyIGVhY2ggZ2xhc3MgdmVzc2VsXG4gICAgICBjb25zdCB0YWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHRhZy5jbGFzc05hbWUgPSAndmVzc2VsLXRhZyc7XG4gICAgICB0YWcuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidGFnLWlkXCI+JHtjYW5kLmxhYmVsfSBcdTIwMjIgJHtzaGFwZURpc3BsYXlOYW1lKGNhbmQuc2hhcGUpfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGFnLWRpbXNcIj4ke2Zvcm1hdFZlc3NlbERpbXMoY2FuZCl9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0YWctZmlsbFwiPjwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRhZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5zdGF0ZS5wb3VyUGhhc2UgPT09ICdpZGxlJykge1xuICAgICAgICAgIHRoaXMuc2VsZWN0VmVzc2VsKGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy53b3JsZExhYmVsc0VsLmFwcGVuZENoaWxkKHRhZyk7XG4gICAgICB0aGlzLnZlc3NlbExhYmVsRWxzLnB1c2godGFnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaE9yZGVyVGV4dCgpOiB2b2lkIHtcbiAgICBjb25zdCBvID0gdGhpcy5jdXJyZW50T3JkZXI7XG4gICAgdGhpcy5vcmRlckJhZGdlLnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS5lbmRsZXNzTW9kZVxuICAgICAgPyBgRW5kbGVzcyAjJHt0aGlzLnN0YXRlLm9yZGVySW5kZXggKyAxfWBcbiAgICAgIDogYE9yZGVyICR7dGhpcy5zdGF0ZS5vcmRlckluZGV4ICsgMX0gLyAke0NVUkFURURfT1JERVJTLmxlbmd0aH1gO1xuXG4gICAgdGhpcy5vcmRlck1vZGVCYWRnZS50ZXh0Q29udGVudCA9IG8uYmFkZ2U7XG4gICAgdGhpcy5vcmRlck1vZGVCYWRnZS5jbGFzc05hbWUgPSBgYmFkZ2UgJHtvLmtpbmQgPT09ICdkaXNjb3ZlcnknID8gJ2Rpc2NvdmVyeScgOiAnJ31gO1xuICAgIHRoaXMub3JkZXJUaXRsZS50ZXh0Q29udGVudCA9IG8udGl0bGU7XG4gICAgdGhpcy5vcmRlclByb21wdC50ZXh0Q29udGVudCA9IG8ucHJvbXB0O1xuICAgIHRoaXMub3JkZXJTb3VyY2VQaWxsLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuc3RhdGUucGlNb2RlID09PSAncGknID8gby5zb3VyY2VMYWJlbFBpIDogby5zb3VyY2VMYWJlbERlY2ltYWw7XG4gIH1cblxuICBzZWxlY3RWZXNzZWwoaW5kZXg6IG51bWJlciwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5wb3VyUGhhc2UgIT09ICdpZGxlJykgcmV0dXJuO1xuICAgIGNvbnN0IHZlc3NlbHMgPSB0aGlzLmZvdW5kcnkuZ2V0VmVzc2VscygpO1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gdmVzc2Vscy5sZW5ndGgpIHJldHVybjtcblxuICAgIC8vIElmIHN3aXRjaGluZyBtb2xkcyBtaWQgbXVsdGktcG91ciBkaXNjb3ZlcnksIHJlc2V0IHByZXZpb3VzIG1vbGQgZmlsbCBjbGVhbmx5XG4gICAgaWYgKHRoaXMuc3RhdGUucG91cnNEb25lSW5PcmRlciA+IDAgJiYgaW5kZXggIT09IHRoaXMuc3RhdGUuc2VsZWN0ZWRWZXNzZWxJbmRleCkge1xuICAgICAgdmVzc2Vsc1t0aGlzLnN0YXRlLnNlbGVjdGVkVmVzc2VsSW5kZXhdPy5zZXRGaWxsRnJhY3Rpb24oMCk7XG4gICAgICB0aGlzLnN0YXRlLnBvdXJzRG9uZUluT3JkZXIgPSAwO1xuICAgICAgdGhpcy51cGRhdGVWZXNzZWxGaWxsVGFnKHRoaXMuc3RhdGUuc2VsZWN0ZWRWZXNzZWxJbmRleCwgMCk7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5zZWxlY3RlZFZlc3NlbEluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRWZXNzZWwgPSB2ZXNzZWxzW2luZGV4XS5zcGVjLmlkO1xuXG4gICAgdmVzc2Vscy5mb3JFYWNoKCh2LCBpKSA9PiB2LnNldFNlbGVjdGVkKGkgPT09IGluZGV4KSk7XG5cbiAgICBjb25zdCBidG5zID0gdGhpcy52ZXNzZWxEb2NrLnF1ZXJ5U2VsZWN0b3JBbGwoJy52ZXNzZWwtYnRuJyk7XG4gICAgYnRucy5mb3JFYWNoKChiLCBpKSA9PiBiLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaSA9PT0gaW5kZXgpKTtcbiAgICB0aGlzLnZlc3NlbExhYmVsRWxzLmZvckVhY2goKHQsIGkpID0+IHQuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBpID09PSBpbmRleCkpO1xuXG4gICAgaWYgKCFzaWxlbnQpIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgIHRoaXMudXBkYXRlUG91ckJ1dHRvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQb3VyQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1c3kgPSB0aGlzLnN0YXRlLnBvdXJQaGFzZSAhPT0gJ2lkbGUnO1xuICAgIHRoaXMuYnRuUG91ci5kaXNhYmxlZCA9IGJ1c3k7XG5cbiAgICBpZiAodGhpcy5jdXJyZW50T3JkZXIucG91clN0ZXBzID4gMSkge1xuICAgICAgY29uc3Qgc3RlcE51bSA9IE1hdGgubWluKHRoaXMuY3VycmVudE9yZGVyLnBvdXJTdGVwcywgdGhpcy5zdGF0ZS5wb3Vyc0RvbmVJbk9yZGVyICsgMSk7XG4gICAgICB0aGlzLmJ0blBvdXIudGV4dENvbnRlbnQgPSBgUG91ciBDb25lICR7c3RlcE51bX0vJHt0aGlzLmN1cnJlbnRPcmRlci5wb3VyU3RlcHN9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5Qb3VyLnRleHRDb250ZW50ID0gJ1BvdXIgR2xhemUnO1xuICAgIH1cblxuICAgIHRoaXMucHVkZGxlV2FybmluZy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdGhpcy5zdGF0ZS5zbG93UG91ckFjdGl2ZSk7XG4gIH1cblxuICB0cmlnZ2VyUG91cigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBvdXJQaGFzZSAhPT0gJ2lkbGUnKSByZXR1cm47XG4gICAgY29uc3QgdmVzc2VsID0gdGhpcy5nZXRTZWxlY3RlZFZlc3NlbCgpO1xuICAgIGlmICghdmVzc2VsKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmhpZGVGZWVkYmFjaygpO1xuXG4gICAgY29uc3Qgc3RlcFZvbFBpID0gdGhpcy5jdXJyZW50T3JkZXIudG90YWxWb2x1bWVQaSAvIHRoaXMuY3VycmVudE9yZGVyLnBvdXJTdGVwcztcbiAgICBjb25zdCB2ZXNzZWxWb2xQaSA9IHZlc3NlbFZvbHVtZVBpKHZlc3NlbC5zcGVjKTtcbiAgICBjb25zdCBwcmV2Vm9sUGkgPSBzdGVwVm9sUGkgKiB0aGlzLnN0YXRlLnBvdXJzRG9uZUluT3JkZXI7XG4gICAgY29uc3QgbmV4dFZvbFBpID0gcHJldlZvbFBpICsgc3RlcFZvbFBpO1xuXG4gICAgdGhpcy5wb3VyU3RhcnRGaWxsID0gTWF0aC5taW4oMSwgcHJldlZvbFBpIC8gdmVzc2VsVm9sUGkpO1xuICAgIGNvbnN0IHJhd1RhcmdldCA9IG5leHRWb2xQaSAvIHZlc3NlbFZvbFBpO1xuICAgIHRoaXMucG91cldpbGxPdmVyZmxvdyA9IHJhd1RhcmdldCA+IDEuMDE1O1xuICAgIHRoaXMucG91clRhcmdldEZpbGwgPSBNYXRoLm1pbigxLCByYXdUYXJnZXQpO1xuICAgIHRoaXMub3ZlcmZsb3dUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBvdXJQcm9ncmVzcyA9IDA7XG5cbiAgICAvLyBPdmVyZmxvdyBwdWRkbGVzIG9uIHRoZSB3b3Jrc2hvcCBmbG9vciBzbG93IGRvd24gdGhlIG5leHQgcG91cidzIHRpbWluZy9zcGVlZCFcbiAgICBjb25zdCBiYXNlRHVyID0gdGhpcy5jdXJyZW50T3JkZXIucG91clN0ZXBzID4gMSA/IDAuOTUgOiAxLjM1O1xuICAgIHRoaXMucG91ckR1cmF0aW9uID0gdGhpcy5zdGF0ZS5zbG93UG91ckFjdGl2ZSA/IGJhc2VEdXIgKiAxLjg1IDogYmFzZUR1cjtcblxuICAgIHRoaXMuc3RhdGUucG91clBoYXNlID0gJ21vdmluZ190b192ZXNzZWwnO1xuICAgIHRoaXMuZm91bmRyeS5tb3ZlQ3J1Y2libGVUb1Zlc3NlbCh2ZXNzZWwpO1xuICAgIHRoaXMudXBkYXRlUG91ckJ1dHRvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTZWxlY3RlZFZlc3NlbCgpOiBHbGFzc1Zlc3NlbDNEIHwgdW5kZWZpbmVkIHtcbiAgICByZXR1cm4gdGhpcy5mb3VuZHJ5LmdldFZlc3NlbHMoKVt0aGlzLnN0YXRlLnNlbGVjdGVkVmVzc2VsSW5kZXhdO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlUG91cigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnN0b3BQb3VyU291bmQoKTtcbiAgICB0aGlzLmZvdW5kcnkuc2V0U3RyZWFtQWN0aXZlKGZhbHNlKTtcbiAgICB0aGlzLmZvdW5kcnkuc2V0Q3J1Y2libGVUaWx0KDApO1xuXG4gICAgY29uc3QgdmVzc2VsID0gdGhpcy5nZXRTZWxlY3RlZFZlc3NlbCgpO1xuICAgIGlmICghdmVzc2VsKSB7XG4gICAgICB0aGlzLnN0YXRlLnBvdXJQaGFzZSA9ICdpZGxlJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB2ZXNzZWxWb2xQaSA9IHZlc3NlbFZvbHVtZVBpKHZlc3NlbC5zcGVjKTtcbiAgICBjb25zdCBzdGVwVm9sUGkgPSB0aGlzLmN1cnJlbnRPcmRlci50b3RhbFZvbHVtZVBpIC8gdGhpcy5jdXJyZW50T3JkZXIucG91clN0ZXBzO1xuICAgIGNvbnN0IG5leHRQb3Vyc0RvbmUgPSB0aGlzLnN0YXRlLnBvdXJzRG9uZUluT3JkZXIgKyAxO1xuICAgIGNvbnN0IHBvdXJlZFZvbFBpID0gc3RlcFZvbFBpICogbmV4dFBvdXJzRG9uZTtcbiAgICBjb25zdCBmaWxsUmF0aW8gPSBwb3VyZWRWb2xQaSAvIHZlc3NlbFZvbFBpO1xuICAgIGNvbnN0IG1vZGUgPSB0aGlzLnN0YXRlLnBpTW9kZTtcblxuICAgIC8vIDEuIENoZWNrIE92ZXJmbG93XG4gICAgaWYgKGZpbGxSYXRpbyA+IDEuMDE1KSB7XG4gICAgICB0aGlzLmF0dGVtcHRzSW5TaGlmdCsrO1xuICAgICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5zdGF0ZS5jcnVjaWJsZUhlYXQgPSBNYXRoLm1heCgwLjEyLCB0aGlzLnN0YXRlLmNydWNpYmxlSGVhdCAtIDAuMjIpO1xuICAgICAgdGhpcy5mb3VuZHJ5LnNldEhlYXQodGhpcy5zdGF0ZS5jcnVjaWJsZUhlYXQpO1xuICAgICAgdGhpcy5zdGF0ZS5wdWRkbGVDb3VudCsrO1xuICAgICAgdGhpcy5zdGF0ZS5zbG93UG91ckFjdGl2ZSA9IHRydWU7XG4gICAgICB0aGlzLnN0YXRlLmxhc3RPdXRjb21lID0gJ292ZXJmbG93JztcbiAgICAgIHRoaXMuc3RhdGUucG91clBoYXNlID0gJ3Jlc3VsdCc7XG5cbiAgICAgIGNvbnN0IHNwaWxsZWRQaSA9IHBvdXJlZFZvbFBpIC0gdmVzc2VsVm9sUGk7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhcbiAgICAgICAgJ292ZXJmbG93JyxcbiAgICAgICAgJ01vbHRlbiBPdmVyZmxvdyEnLFxuICAgICAgICBgTW9sZCAke3Zlc3NlbC5zcGVjLmxhYmVsfSBob2xkcyAke2Zvcm1hdFZvbHVtZSh2ZXNzZWxWb2xQaSwgbW9kZSl9LCBidXQgJHtmb3JtYXRWb2x1bWUocG91cmVkVm9sUGksIG1vZGUpfSB3YXMgcG91cmVkICgke2Zvcm1hdFZvbHVtZShzcGlsbGVkUGksIG1vZGUpfSBzcGlsbGVkIG9udG8gdGhlIGZsb29yIFx1MjAxNCBuZXh0IHBvdXIgc2xvd2VkKS5gLFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICAgIHRoaXMuc3luY1N0YXRzSHVkKCk7XG4gICAgICB0aGlzLmZvdW5kcnkucmV0dXJuQ3J1Y2libGVIb21lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gSW50ZXJtZWRpYXRlIHN0ZXAgb2YgYSBtdWx0aS1wb3VyIGRpc2NvdmVyeSAoZS5nLiwgQ29uZSAxLzMgb3IgMi8zKVxuICAgIGlmIChuZXh0UG91cnNEb25lIDwgdGhpcy5jdXJyZW50T3JkZXIucG91clN0ZXBzKSB7XG4gICAgICB0aGlzLnN0YXRlLnBvdXJzRG9uZUluT3JkZXIgPSBuZXh0UG91cnNEb25lO1xuICAgICAgdGhpcy5zdGF0ZS5sYXN0T3V0Y29tZSA9ICdzdGVwX2NvbXBsZXRlJztcbiAgICAgIHRoaXMuc3RhdGUucG91clBoYXNlID0gJ2lkbGUnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2VsZWN0KCk7XG4gICAgICB0aGlzLnVwZGF0ZVZlc3NlbEZpbGxUYWcodGhpcy5zdGF0ZS5zZWxlY3RlZFZlc3NlbEluZGV4LCBmaWxsUmF0aW8pO1xuXG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKGZpbGxSYXRpbyAqIDEwMCk7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhcbiAgICAgICAgJ3VuZGVyZmlsbCcsXG4gICAgICAgIGBDb25lICR7bmV4dFBvdXJzRG9uZX0gb2YgJHt0aGlzLmN1cnJlbnRPcmRlci5wb3VyU3RlcHN9IFBvdXJlZCAoJHtwY3R9JSBGdWxsKWAsXG4gICAgICAgIGBOb3cgYXQgJHtmb3JtYXRWb2x1bWUocG91cmVkVm9sUGksIG1vZGUpfSBpbnNpZGUgTW9sZCAke3Zlc3NlbC5zcGVjLmxhYmVsfS4gUG91ciB0aGUgbmV4dCBjb25lIWAsXG4gICAgICAgIGZhbHNlLFxuICAgICAgICB0cnVlXG4gICAgICApO1xuICAgICAgdGhpcy51cGRhdGVQb3VyQnV0dG9uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMy4gRmluYWwgcG91ciBldmFsdWF0aW9uIGFnYWluc3QgdGFyZ2V0RmlsbFJhdGlvXG4gICAgdGhpcy5hdHRlbXB0c0luU2hpZnQrKztcbiAgICBjb25zdCBkaWZmID0gTWF0aC5hYnMoZmlsbFJhdGlvIC0gdGhpcy5jdXJyZW50T3JkZXIudGFyZ2V0RmlsbFJhdGlvKTtcbiAgICB0aGlzLnVwZGF0ZVZlc3NlbEZpbGxUYWcodGhpcy5zdGF0ZS5zZWxlY3RlZFZlc3NlbEluZGV4LCBmaWxsUmF0aW8pO1xuXG4gICAgaWYgKGRpZmYgPCAwLjAyNSkge1xuICAgICAgLy8gRVhBQ1QgTUFUQ0ghXG4gICAgICB0aGlzLmV4YWN0TWF0Y2hlc0luU2hpZnQrKztcbiAgICAgIHRoaXMuc3RhdGUuc3RyZWFrKys7XG4gICAgICB0aGlzLnN0YXRlLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLnN0YXRlLmJlc3RTdHJlYWssIHRoaXMuc3RhdGUuc3RyZWFrKTtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4oMTUwLCAodGhpcy5zdGF0ZS5zdHJlYWsgLSAxKSAqIDI1KTtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMTAwICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnN0YXRlLmNydWNpYmxlSGVhdCA9IE1hdGgubWluKDEuMCwgdGhpcy5zdGF0ZS5jcnVjaWJsZUhlYXQgKyAwLjE0KTtcbiAgICAgIHRoaXMuZm91bmRyeS5zZXRIZWF0KHRoaXMuc3RhdGUuY3J1Y2libGVIZWF0KTtcblxuICAgICAgLy8gQ2xlYW4gcG91ciBjb29scy9jbGVhcnMgdGhlIHNsb3cgcHVkZGxlIHBlbmFsdHlcbiAgICAgIHRoaXMuc3RhdGUuc2xvd1BvdXJBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuc3RhdGUubGFzdE91dGNvbWUgPSAnZXhhY3QnO1xuICAgICAgdGhpcy5zdGF0ZS5wb3VyUGhhc2UgPSAncmVzdWx0JztcblxuICAgICAgdGhpcy5hdWRpby5wbGF5QmVsbCgpO1xuICAgICAgdGhpcy5mb3VuZHJ5LnNwYXduQ2VsZWJyYXRpb25CdXJzdCh2ZXNzZWwpO1xuICAgICAgdGhpcy5mb3VuZHJ5LnJldHVybkNydWNpYmxlSG9tZSgpO1xuXG4gICAgICBjb25zdCB0YWtlYXdheSA9XG4gICAgICAgIG1vZGUgPT09ICdwaScgPyB0aGlzLmN1cnJlbnRPcmRlci5tYXRoVGFrZWF3YXlQaSA6IHRoaXMuY3VycmVudE9yZGVyLm1hdGhUYWtlYXdheURlY2ltYWw7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjaygnZXhhY3QnLCAnRXhhY3QgTWF0Y2ghIFN0dWRpbyBCZWxsIFJpbmdzJywgdGFrZWF3YXksIHRydWUpO1xuXG4gICAgICAvLyBTYXZlIGxpZmV0aW1lIGJlc3RzXG4gICAgICBpZiAoXG4gICAgICAgIHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnNhdmVkUHJvZ3Jlc3MuYmVzdFNjb3JlIHx8XG4gICAgICAgIHRoaXMuc3RhdGUuYmVzdFN0cmVhayA+IHRoaXMuc2F2ZWRQcm9ncmVzcy5iZXN0U3RyZWFrXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5zYXZlZFByb2dyZXNzID0ge1xuICAgICAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlZFByb2dyZXNzLmJlc3RTY29yZSwgdGhpcy5zdGF0ZS5zY29yZSksXG4gICAgICAgICAgYmVzdFN0cmVhazogTWF0aC5tYXgodGhpcy5zYXZlZFByb2dyZXNzLmJlc3RTdHJlYWssIHRoaXMuc3RhdGUuYmVzdFN0cmVhayksXG4gICAgICAgIH07XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKCdmb3VuZHJ5X3Byb2dyZXNzX3YxJywgdGhpcy5zYXZlZFByb2dyZXNzKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY1N0YXRzSHVkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFVOREVSRklMTEVEIChvdmVyc2l6ZWQgbW9sZClcbiAgICAgIHRoaXMuc3RhdGUuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc3RhdGUuY3J1Y2libGVIZWF0ID0gTWF0aC5tYXgoMC4xOCwgdGhpcy5zdGF0ZS5jcnVjaWJsZUhlYXQgLSAwLjA4KTtcbiAgICAgIHRoaXMuZm91bmRyeS5zZXRIZWF0KHRoaXMuc3RhdGUuY3J1Y2libGVIZWF0KTtcbiAgICAgIHRoaXMuc3RhdGUubGFzdE91dGNvbWUgPSAndW5kZXJmaWxsJztcbiAgICAgIHRoaXMuc3RhdGUucG91clBoYXNlID0gJ3Jlc3VsdCc7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVVuZGVyZmlsbCgpO1xuICAgICAgdGhpcy5mb3VuZHJ5LnJldHVybkNydWNpYmxlSG9tZSgpO1xuXG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKGZpbGxSYXRpbyAqIDEwMCk7XG4gICAgICBjb25zdCByZW1haW5pbmdQaSA9IHZlc3NlbFZvbFBpIC0gcG91cmVkVm9sUGk7XG4gICAgICBjb25zdCBmcmFjdGlvbk5vdGUgPVxuICAgICAgICBNYXRoLmFicyhmaWxsUmF0aW8gLSAyIC8gMykgPCAwLjAyXG4gICAgICAgICAgPyAnIChcdTIxNTQgZnVsbCknXG4gICAgICAgICAgOiBNYXRoLmFicyhmaWxsUmF0aW8gLSAxIC8gMykgPCAwLjAyXG4gICAgICAgICAgICA/ICcgKFx1MjE1MyBmdWxsKSdcbiAgICAgICAgICAgIDogTWF0aC5hYnMoZmlsbFJhdGlvIC0gMC41KSA8IDAuMDJcbiAgICAgICAgICAgICAgPyAnIChcdTAwQkQgZnVsbCknXG4gICAgICAgICAgICAgIDogJyc7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhcbiAgICAgICAgJ3VuZGVyZmlsbCcsXG4gICAgICAgIGBVbmRlcmZpbGxlZCBcdTIwMTQgJHtwY3R9JSBGdWxsJHtmcmFjdGlvbk5vdGV9YCxcbiAgICAgICAgYE1vbGQgJHt2ZXNzZWwuc3BlYy5sYWJlbH0gaG9sZHMgJHtmb3JtYXRWb2x1bWUodmVzc2VsVm9sUGksIG1vZGUpfSwgbGVhdmluZyAke2Zvcm1hdFZvbHVtZShyZW1haW5pbmdQaSwgbW9kZSl9IG9mIGVtcHR5IHNwYWNlLiBUcnkgYSBzbWFsbGVyIHZlc3NlbCFgLFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICAgIHRoaXMuc3luY1N0YXRzSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWZXNzZWxGaWxsVGFnKGluZGV4OiBudW1iZXIsIGZpbGxSYXRpbzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdGFnID0gdGhpcy52ZXNzZWxMYWJlbEVsc1tpbmRleF07XG4gICAgaWYgKCF0YWcpIHJldHVybjtcbiAgICBjb25zdCBmaWxsRWwgPSB0YWcucXVlcnlTZWxlY3RvcignLnRhZy1maWxsJyk7XG4gICAgaWYgKCFmaWxsRWwpIHJldHVybjtcbiAgICBpZiAoZmlsbFJhdGlvIDw9IDAuMDA1KSB7XG4gICAgICBmaWxsRWwudGV4dENvbnRlbnQgPSAnJztcbiAgICB9IGVsc2UgaWYgKGZpbGxSYXRpbyA+IDEuMDEpIHtcbiAgICAgIGZpbGxFbC50ZXh0Q29udGVudCA9ICdPVkVSRkxPVyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZpbGxFbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoZmlsbFJhdGlvICogMTAwKX0lIGZ1bGxgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0ZlZWRiYWNrKFxuICAgIGtpbmQ6ICdleGFjdCcgfCAnb3ZlcmZsb3cnIHwgJ3VuZGVyZmlsbCcsXG4gICAgdGl0bGU6IHN0cmluZyxcbiAgICBkZXRhaWw6IHN0cmluZyxcbiAgICBjYW5BZHZhbmNlOiBib29sZWFuLFxuICAgIHBhc3NpdmVTdGVwID0gZmFsc2VcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc05hbWUgPSBgZmVlZGJhY2stYmFubmVyICR7a2luZH1gO1xuICAgIHRoaXMuZmVlZGJhY2tUaXRsZS50ZXh0Q29udGVudCA9IHRpdGxlO1xuICAgIHRoaXMuZmVlZGJhY2tEZXRhaWwudGV4dENvbnRlbnQgPSBkZXRhaWw7XG4gICAgdGhpcy5idG5OZXh0T3JkZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWNhbkFkdmFuY2UpO1xuICAgIHRoaXMuYnRuUmV0cnlPcmRlci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBjYW5BZHZhbmNlIHx8IHBhc3NpdmVTdGVwKTtcbiAgICB0aGlzLnVwZGF0ZVBvdXJCdXR0b24oKTtcbiAgfVxuXG4gIHByaXZhdGUgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICByZXRyeU9yZGVyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmZvdW5kcnkuZ2V0VmVzc2VscygpLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0aGlzLmZvdW5kcnkuZ2V0VmVzc2VscygpW2ldLnNldEZpbGxGcmFjdGlvbigwKTtcbiAgICAgIHRoaXMudXBkYXRlVmVzc2VsRmlsbFRhZyhpLCAwKTtcbiAgICB9XG4gICAgdGhpcy5zdGF0ZS5wb3Vyc0RvbmVJbk9yZGVyID0gMDtcbiAgICB0aGlzLnN0YXRlLnBvdXJQaGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLmhpZGVGZWVkYmFjaygpO1xuICAgIHRoaXMudXBkYXRlUG91ckJ1dHRvbigpO1xuICB9XG5cbiAgbmV4dE9yZGVyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgaWYgKCF0aGlzLnN0YXRlLmVuZGxlc3NNb2RlICYmIHRoaXMuc3RhdGUub3JkZXJJbmRleCArIDEgPj0gQ1VSQVRFRF9PUkRFUlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnNob3dDb21wbGV0aW9uTW9kYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5sb2FkT3JkZXIodGhpcy5zdGF0ZS5vcmRlckluZGV4ICsgMSwgdGhpcy5zdGF0ZS5lbmRsZXNzTW9kZSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dDb21wbGV0aW9uTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb21wbGV0ZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0YXRlLnNjb3JlKTtcbiAgICB0aGlzLnN1bVN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0YXRlLmJlc3RTdHJlYWspO1xuICAgIGNvbnN0IGFjYyA9XG4gICAgICB0aGlzLmF0dGVtcHRzSW5TaGlmdCA+IDBcbiAgICAgICAgPyBNYXRoLnJvdW5kKCh0aGlzLmV4YWN0TWF0Y2hlc0luU2hpZnQgLyB0aGlzLmF0dGVtcHRzSW5TaGlmdCkgKiAxMDApXG4gICAgICAgIDogMTAwO1xuICAgIHRoaXMuc3VtQWNjdXJhY3kudGV4dENvbnRlbnQgPSBgJHthY2N9JWA7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTdGF0c0h1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RhdGUuc2NvcmUpO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RhdGUuc3RyZWFrKTtcbiAgICBjb25zdCBoZWF0UGN0ID0gTWF0aC5yb3VuZCgxNSArIHRoaXMuc3RhdGUuY3J1Y2libGVIZWF0ICogODUpO1xuICAgIHRoaXMuaHVkSGVhdEZpbGwuc3R5bGUud2lkdGggPSBgJHtoZWF0UGN0fSVgO1xuICAgIHRoaXMucHVkZGxlV2FybmluZy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdGhpcy5zdGF0ZS5zbG93UG91ckFjdGl2ZSk7XG4gIH1cblxuICAvKiogU3RlcCBzaW11bGF0aW9uIGRldGVybWluaXN0aWNhbGx5IGJ5IGR0IHNlY29uZHMgKi9cbiAgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHZlc3NlbCA9IHRoaXMuZ2V0U2VsZWN0ZWRWZXNzZWwoKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLnBvdXJQaGFzZSA9PT0gJ21vdmluZ190b192ZXNzZWwnICYmIHZlc3NlbCkge1xuICAgICAgaWYgKHRoaXMuZm91bmRyeS5pc0NydWNpYmxlQXRUYXJnZXQoKSkge1xuICAgICAgICB0aGlzLnN0YXRlLnBvdXJQaGFzZSA9ICdwb3VyaW5nJztcbiAgICAgICAgdGhpcy5mb3VuZHJ5LnNldENydWNpYmxlVGlsdCgwLjcyKTtcbiAgICAgICAgdGhpcy5mb3VuZHJ5LnNldFN0cmVhbUFjdGl2ZSh0cnVlLCB2ZXNzZWwpO1xuICAgICAgICB0aGlzLmF1ZGlvLnN0YXJ0UG91clNvdW5kKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnBvdXJQaGFzZSA9PT0gJ3BvdXJpbmcnICYmIHZlc3NlbCkge1xuICAgICAgdGhpcy5wb3VyUHJvZ3Jlc3MgKz0gZHQgLyB0aGlzLnBvdXJEdXJhdGlvbjtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCB0aGlzLnBvdXJQcm9ncmVzcyk7XG4gICAgICBjb25zdCBjdXJyZW50RmlsbCA9IHRoaXMucG91clN0YXJ0RmlsbCArICh0aGlzLnBvdXJUYXJnZXRGaWxsIC0gdGhpcy5wb3VyU3RhcnRGaWxsKSAqIHQ7XG4gICAgICB2ZXNzZWwuc2V0RmlsbEZyYWN0aW9uKGN1cnJlbnRGaWxsKTtcblxuICAgICAgLy8gUGVyaW9kaWMgc3BhcmtzIHdoaWxlIHBvdXJpbmdcbiAgICAgIHRoaXMuc3BhcmtBY2N1bSArPSBkdDtcbiAgICAgIGlmICh0aGlzLnNwYXJrQWNjdW0gPj0gMC4wOSkge1xuICAgICAgICB0aGlzLnNwYXJrQWNjdW0gPSAwO1xuICAgICAgICB0aGlzLmZvdW5kcnkuc3Bhd25Qb3VyU3BhcmtzKHZlc3NlbCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFRyaWdnZXIgb3ZlcmZsb3cgc3BpbGwgdmlzdWFscyAmIHNpenpsZSBhcyBzb29uIGFzIHZlc3NlbCBoaXRzIGJyaW1cbiAgICAgIGlmICh0aGlzLnBvdXJXaWxsT3ZlcmZsb3cgJiYgY3VycmVudEZpbGwgPj0gMC45OSAmJiAhdGhpcy5vdmVyZmxvd1RyaWdnZXJlZCkge1xuICAgICAgICB0aGlzLm92ZXJmbG93VHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgICAgdmVzc2VsLnRyaWdnZXJPdmVyZmxvd0ZsYXNoKCk7XG4gICAgICAgIHRoaXMuZm91bmRyeS5zcGF3bk92ZXJmbG93UHVkZGxlKHZlc3NlbCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheU92ZXJmbG93KCk7XG4gICAgICAgIHRoaXMudXBkYXRlVmVzc2VsRmlsbFRhZyh0aGlzLnN0YXRlLnNlbGVjdGVkVmVzc2VsSW5kZXgsIDEuMik7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnBvdXJQcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgdGhpcy5yZXNvbHZlUG91cigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZm91bmRyeS51cGRhdGUoZHQsIHZlc3NlbCk7XG5cbiAgICAvLyBTeW5jIHBsYXllciBwb3NpdGlvbiBpbiB3aW5kb3cuZ2FtZS5zdGF0ZVxuICAgIGNvbnN0IGNwID0gdGhpcy5mb3VuZHJ5LmdldENydWNpYmxlUG9zaXRpb24oKTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci54ID0gTnVtYmVyKGNwLngudG9GaXhlZCgyKSk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIueSA9IE51bWJlcihjcC55LnRvRml4ZWQoMikpO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnogPSBOdW1iZXIoY3Auei50b0ZpeGVkKDIpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlV29ybGRMYWJlbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc2hvdyA9IHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgdGhpcy53b3JsZExhYmVsc0VsLnN0eWxlLmRpc3BsYXkgPSBzaG93ID8gJ2Jsb2NrJyA6ICdub25lJztcbiAgICBpZiAoIXNob3cpIHJldHVybjtcblxuICAgIGNvbnN0IHZlc3NlbHMgPSB0aGlzLmZvdW5kcnkuZ2V0VmVzc2VscygpO1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGNvbnN0IHByb2ogPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB2ZXNzZWxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBlbCA9IHRoaXMudmVzc2VsTGFiZWxFbHNbaV07XG4gICAgICBpZiAoIWVsKSBjb250aW51ZTtcbiAgICAgIHZlc3NlbHNbaV0uZ2V0V29ybGRMYWJlbFBvc2l0aW9uKHByb2opO1xuICAgICAgcHJvai5wcm9qZWN0KHRoaXMuZm91bmRyeS5jYW1lcmEpO1xuICAgICAgY29uc3Qgc3ggPSAocHJvai54ICogMC41ICsgMC41KSAqIHc7XG4gICAgICBjb25zdCBzeSA9ICgtcHJvai55ICogMC41ICsgMC41KSAqIGg7XG4gICAgICBlbC5zdHlsZS5sZWZ0ID0gYCR7TWF0aC5yb3VuZChzeCl9cHhgO1xuICAgICAgZWwuc3R5bGUudG9wID0gYCR7TWF0aC5yb3VuZChzeSl9cHhgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIHRoaXMudGltZXIudXBkYXRlKG5vdyk7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgdGhpcy50aW1lci5nZXREZWx0YSgpKSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy51cGRhdGVXb3JsZExhYmVscygpO1xuICAgIHRoaXMuZm91bmRyeS5yZW5kZXIoKTtcbiAgfTtcblxuICBwcml2YXRlIGV4cG9zZVdpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLnN0YXRlLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gc3RlcCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKHN0ZXApO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudXBkYXRlV29ybGRMYWJlbHMoKTtcbiAgICAgICAgdGhpcy5mb3VuZHJ5LnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy50aW1lci5yZXNldCgpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFZlc3NlbDogKGluZGV4OiBudW1iZXIpID0+IHRoaXMuc2VsZWN0VmVzc2VsKGluZGV4KSxcbiAgICAgIHRyaWdnZXJQb3VyOiAoKSA9PiB0aGlzLnRyaWdnZXJQb3VyKCksXG4gICAgICBuZXh0T3JkZXI6ICgpID0+IHRoaXMubmV4dE9yZGVyKCksXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBnYW1lID0gbmV3IE1vbHRlblZvbHVtZUZvdW5kcnlHYW1lKCk7XG52b2lkIGdhbWUuYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgT3JkZXJTcGVjLCBWZXNzZWxTaGFwZSwgVmVzc2VsU3BlYyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUElfQVBQUk9YID0gMy4xNDtcblxuLyoqIEV4YWN0IHZvbHVtZSBjb2VmZmljaWVudCBpbiB0ZXJtcyBvZiBwaTogViA9IHZlc3NlbFZvbHVtZVBpKHYpICogcGkgKi9cbmV4cG9ydCBmdW5jdGlvbiB2ZXNzZWxWb2x1bWVQaSh2OiBQaWNrPFZlc3NlbFNwZWMsICdzaGFwZScgfCAncmFkaXVzJyB8ICdoZWlnaHQnPik6IG51bWJlciB7XG4gIGNvbnN0IHIgPSB2LnJhZGl1cztcbiAgY29uc3QgaCA9IHYuaGVpZ2h0O1xuICBzd2l0Y2ggKHYuc2hhcGUpIHtcbiAgICBjYXNlICdjeWxpbmRlcic6XG4gICAgICByZXR1cm4gciAqIHIgKiBoO1xuICAgIGNhc2UgJ2NvbmUnOlxuICAgICAgcmV0dXJuIChyICogciAqIGgpIC8gMztcbiAgICBjYXNlICdzcGhlcmUnOlxuICAgICAgcmV0dXJuICg0ICogciAqIHIgKiByKSAvIDM7XG4gIH1cbn1cblxuLyoqIEZvcm1hdCBhIG51bWJlciBjbGVhbmx5IHdpdGhvdXQgdWdseSBmbG9hdGluZyBwb2ludCB0YWlscyAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE51bShuOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoTWF0aC5hYnMobiAtIE1hdGgucm91bmQobikpIDwgMC4wMDUpIHtcbiAgICByZXR1cm4gYCR7TWF0aC5yb3VuZChuKX1gO1xuICB9XG4gIGNvbnN0IGZpeGVkMiA9IG4udG9GaXhlZCgyKTtcbiAgcmV0dXJuIGZpeGVkMi5lbmRzV2l0aCgnMCcpID8gbi50b0ZpeGVkKDEpIDogZml4ZWQyO1xufVxuXG4vKiogRm9ybWF0IHZvbHVtZSBpbiBlaXRoZXIgZXhhY3QgcGkgZm9ybSBvciAzLjE0IGRlY2ltYWwgZm9ybSAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFZvbHVtZSh2b2x1bWVQaTogbnVtYmVyLCBtb2RlOiAncGknIHwgJ2RlY2ltYWwnKTogc3RyaW5nIHtcbiAgaWYgKG1vZGUgPT09ICdwaScpIHtcbiAgICAvLyBDaGVjayBjb21tb24gdGhpcmRzIGZyYWN0aW9ucyBmb3IgY2xlYW4gR3JhZGUgOCBtYXRoIG5vdGF0aW9uXG4gICAgY29uc3QgdGltZXMzID0gdm9sdW1lUGkgKiAzO1xuICAgIGlmIChNYXRoLmFicyh2b2x1bWVQaSAtIE1hdGgucm91bmQodm9sdW1lUGkpKSA8IDAuMDA1KSB7XG4gICAgICByZXR1cm4gYCR7TWF0aC5yb3VuZCh2b2x1bWVQaSl9XHUwM0MwIGNtXHUwMEIzYDtcbiAgICB9XG4gICAgaWYgKE1hdGguYWJzKHRpbWVzMyAtIE1hdGgucm91bmQodGltZXMzKSkgPCAwLjAxKSB7XG4gICAgICByZXR1cm4gYCR7TWF0aC5yb3VuZCh0aW1lczMpfS8zIFx1MDNDMCBjbVx1MDBCM2A7XG4gICAgfVxuICAgIHJldHVybiBgJHtmb3JtYXROdW0odm9sdW1lUGkpfVx1MDNDMCBjbVx1MDBCM2A7XG4gIH1cbiAgY29uc3QgZGVjID0gdm9sdW1lUGkgKiBQSV9BUFBST1g7XG4gIHJldHVybiBgXHUyMjQ4ICR7Zm9ybWF0TnVtKGRlYyl9IGNtXHUwMEIzYDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNoYXBlRGlzcGxheU5hbWUoc2hhcGU6IFZlc3NlbFNoYXBlKTogc3RyaW5nIHtcbiAgc3dpdGNoIChzaGFwZSkge1xuICAgIGNhc2UgJ2N5bGluZGVyJzpcbiAgICAgIHJldHVybiAnQ3lsaW5kZXInO1xuICAgIGNhc2UgJ2NvbmUnOlxuICAgICAgcmV0dXJuICdDb25lJztcbiAgICBjYXNlICdzcGhlcmUnOlxuICAgICAgcmV0dXJuICdTcGhlcmUnO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRWZXNzZWxEaW1zKHY6IFZlc3NlbFNwZWMpOiBzdHJpbmcge1xuICBpZiAodi5zaGFwZSA9PT0gJ3NwaGVyZScpIHtcbiAgICByZXR1cm4gYHI9JHt2LnJhZGl1c30gY21gO1xuICB9XG4gIHJldHVybiBgcj0ke3YucmFkaXVzfSwgaD0ke3YuaGVpZ2h0fSBjbWA7XG59XG5cbmV4cG9ydCBjb25zdCBDVVJBVEVEX09SREVSUzogT3JkZXJTcGVjW10gPSBbXG4gIC8vIE9yZGVyIDE6IERpc2NvdmVyeSBMYWIgXHUyMDE0IDMgQ29uZXMgZmlsbCAxIGVxdWFsLWhlaWdodCBDeWxpbmRlclxuICB7XG4gICAgaWQ6IDEsXG4gICAga2luZDogJ2Rpc2NvdmVyeScsXG4gICAgYmFkZ2U6ICdEaXNjb3ZlcnkgTGFiJyxcbiAgICB0aXRsZTogJzMgQ29uZXMgaW50byAxIEN5bGluZGVyJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnWW91ciBjcnVjaWJsZSBob2xkcyAzIGZ1bGwgY29uZXMgKHIgPSAzLCBoID0gNiBjbSkuIFNlbGVjdCB0aGUgbWF0Y2hpbmctcmFkaXVzIGN5bGluZGVyIHRoYXQgZmlsbHMgdG8gdGhlIGV4YWN0IGJyaW0gYWNyb3NzIDMgcG91cnMhJyxcbiAgICB0b3RhbFZvbHVtZVBpOiA1NCwgLy8gMyAqICgxLzMgKiBwaSAqIDNeMiAqIDYpID0gMyAqIDE4cGkgPSA1NHBpXG4gICAgcG91clN0ZXBzOiAzLFxuICAgIHRhcmdldEZpbGxSYXRpbzogMS4wLFxuICAgIHNvdXJjZUxhYmVsUGk6ICczIENvbmVzIChyPTMsIGg9NikgPSA1NFx1MDNDMCBjbVx1MDBCMycsXG4gICAgc291cmNlTGFiZWxEZWNpbWFsOiAnMyBDb25lcyAocj0zLCBoPTYpIFx1MjI0OCAxNjkuNTYgY21cdTAwQjMnLFxuICAgIG1hdGhUYWtlYXdheVBpOiAnMyBcdTAwRDcgKFx1MjE1M1x1MDNDMFx1MDBCNzNcdTAwQjJcdTAwQjc2KSA9IDMgXHUwMEQ3IDE4XHUwM0MwID0gNTRcdTAzQzAgY21cdTAwQjMgPSBDeWxpbmRlciAocj0zLCBoPTYpIScsXG4gICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogJzMgY29uZXMgKDU2LjUyIGNtXHUwMEIzIGVhY2gpID0gMTY5LjU2IGNtXHUwMEIzID0gMSBlcXVhbC1oZWlnaHQgY3lsaW5kZXIhJyxcbiAgICBjYW5kaWRhdGVzOiBbXG4gICAgICB7IGlkOiAnQScsIGxhYmVsOiAnQScsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDMsIGhlaWdodDogNCwgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgICAgeyBpZDogJ0InLCBsYWJlbDogJ0InLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDYsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdDJywgbGFiZWw6ICdDJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMywgaGVpZ2h0OiA5LCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciAyOiBEaXNjb3ZlcnkgTGFiIFx1MjAxNCBTcGhlcmUgZmlsbHMgMi8zIG9mIGl0cyBib3VuZGluZyBjeWxpbmRlclxuICB7XG4gICAgaWQ6IDIsXG4gICAga2luZDogJ2Rpc2NvdmVyeScsXG4gICAgYmFkZ2U6ICdEaXNjb3ZlcnkgTGFiJyxcbiAgICB0aXRsZTogJ1NwaGVyZSBpbiBCb3VuZGluZyBDeWxpbmRlcicsXG4gICAgcHJvbXB0OlxuICAgICAgJ1BvdXIgYSBtb2x0ZW4gc3BoZXJlIChyID0gMyBjbSkgaW50byBpdHMgYm91bmRpbmcgY3lsaW5kZXIgKHIgPSAzLCBoID0gMnIgPSA2IGNtKSB0byBzZWUgd2hhdCBmcmFjdGlvbiBpdCBmaWxscyEnLFxuICAgIHRvdGFsVm9sdW1lUGk6IDM2LCAvLyA0LzMgKiBwaSAqIDNeMyA9IDM2cGlcbiAgICBwb3VyU3RlcHM6IDEsXG4gICAgdGFyZ2V0RmlsbFJhdGlvOiAyIC8gMyxcbiAgICBzb3VyY2VMYWJlbFBpOiAnMSBTcGhlcmUgKHI9MykgPSAzNlx1MDNDMCBjbVx1MDBCMyBcdTIxOTIgVGFyZ2V0IFx1MjE1NCBGdWxsJyxcbiAgICBzb3VyY2VMYWJlbERlY2ltYWw6ICcxIFNwaGVyZSAocj0zKSBcdTIyNDggMTEzLjA0IGNtXHUwMEIzIFx1MjE5MiBUYXJnZXQgXHUyMTU0IEZ1bGwnLFxuICAgIG1hdGhUYWtlYXdheVBpOiAnU3BoZXJlIDM2XHUwM0MwIFx1MDBGNyBCb3VuZGluZyBDeWxpbmRlciA1NFx1MDNDMCA9IFx1MjE1NCEgQSBzcGhlcmUgYWx3YXlzIGZpbGxzIFx1MjE1NCBvZiBpdHMgYm91bmRpbmcgY3lsaW5kZXIuJyxcbiAgICBtYXRoVGFrZWF3YXlEZWNpbWFsOiAnMTEzLjA0IFx1MDBGNyAxNjkuNTYgPSBcdTIxNTQhIEEgc3BoZXJlIGFsd2F5cyBmaWxscyBcdTIxNTQgb2YgaXRzIGJvdW5kaW5nIGN5bGluZGVyLicsXG4gICAgY2FuZGlkYXRlczogW1xuICAgICAgeyBpZDogJ0EnLCBsYWJlbDogJ0EnLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDMsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdCJywgbGFiZWw6ICdCJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMywgaGVpZ2h0OiA2LCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgICB7IGlkOiAnQycsIGxhYmVsOiAnQycsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDMsIGhlaWdodDogOSwgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gT3JkZXIgMzogRXhhY3QgU3BoZXJlLXRvLUN5bGluZGVyIFRyYW5zZmVyXG4gIHtcbiAgICBpZDogMyxcbiAgICBraW5kOiAndm9sdW1lJyxcbiAgICBiYWRnZTogJ1NwaGVyZSBcdTIxOTIgQ3lsaW5kZXInLFxuICAgIHRpdGxlOiAnRXhhY3QgU3BoZXJlIENhc3QnLFxuICAgIHByb21wdDpcbiAgICAgICdQb3VyIGEgbW9sdGVuIHNwaGVyZSAociA9IDMgY20pIGludG8gdGhlIGN5bGluZGVyIHRoYXQgZmlsbHMgdG8gMTAwJSB3aXRoIHplcm8gb3ZlcmZsb3cuJyxcbiAgICB0b3RhbFZvbHVtZVBpOiAzNixcbiAgICBwb3VyU3RlcHM6IDEsXG4gICAgdGFyZ2V0RmlsbFJhdGlvOiAxLjAsXG4gICAgc291cmNlTGFiZWxQaTogJ1NwaGVyZSAocj0zIGNtKSBcdTIxOTIgViA9IFx1MjA3NFx1MjA0NFx1MjA4M1x1MDNDMHJcdTAwQjMnLFxuICAgIHNvdXJjZUxhYmVsRGVjaW1hbDogJ1NwaGVyZSAocj0zIGNtKSBcdTIxOTIgViBcdTIyNDggMTEzLjA0IGNtXHUwMEIzJyxcbiAgICBtYXRoVGFrZWF3YXlQaTogJ1Zfc3BoZXJlID0gXHUyMDc0XHUyMDQ0XHUyMDgzXHUwM0MwKDNcdTAwQjMpID0gMzZcdTAzQzAgY21cdTAwQjMuIEN5bGluZGVyIHI9MywgaD00IGdpdmVzIFx1MDNDMCgzXHUwMEIyKSg0KSA9IDM2XHUwM0MwIGNtXHUwMEIzIScsXG4gICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogJ1Zfc3BoZXJlIFx1MjI0OCAxMTMuMDQgY21cdTAwQjMgbWF0Y2hlcyBDeWxpbmRlciByPTMsIGg9NCAoMy4xNCBcdTAwRDcgOSBcdTAwRDcgNCA9IDExMy4wNCBjbVx1MDBCMykhJyxcbiAgICBjYW5kaWRhdGVzOiBbXG4gICAgICB7IGlkOiAnQScsIGxhYmVsOiAnQScsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDMsIGhlaWdodDogMywgZ3JpZERpdmlzaW9uczogNCB9LFxuICAgICAgeyBpZDogJ0InLCBsYWJlbDogJ0InLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDQsIGdyaWREaXZpc2lvbnM6IDQgfSxcbiAgICAgIHsgaWQ6ICdDJywgbGFiZWw6ICdDJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMywgaGVpZ2h0OiA2LCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciA0OiBDeWxpbmRlciBWb2x1bWUgQ2FsY3VsYXRpb25cbiAge1xuICAgIGlkOiA0LFxuICAgIGtpbmQ6ICd2b2x1bWUnLFxuICAgIGJhZGdlOiAnQ3lsaW5kZXIgVm9sdW1lJyxcbiAgICB0aXRsZTogJ0FtYmVyIENvbHVtbiBPcmRlcicsXG4gICAgcHJvbXB0OlxuICAgICAgJ1RoZSBjcnVjaWJsZSBjb250YWlucyA0OFx1MDNDMCBjbVx1MDBCMyBvZiBtb2x0ZW4gZ2xhemUuIENob29zZSB0aGUgY3lsaW5kZXIgbW9sZCB3aXRoIHRoZSBleGFjdCBtYXRjaGluZyB2b2x1bWUuJyxcbiAgICB0b3RhbFZvbHVtZVBpOiA0OCxcbiAgICBwb3VyU3RlcHM6IDEsXG4gICAgdGFyZ2V0RmlsbFJhdGlvOiAxLjAsXG4gICAgc291cmNlTGFiZWxQaTogJ0NydWNpYmxlIFZvbHVtZTogNDhcdTAzQzAgY21cdTAwQjMnLFxuICAgIHNvdXJjZUxhYmVsRGVjaW1hbDogJ0NydWNpYmxlIFZvbHVtZTogXHUyMjQ4IDE1MC43MiBjbVx1MDBCMycsXG4gICAgbWF0aFRha2Vhd2F5UGk6ICdWID0gXHUwM0Mwclx1MDBCMmggPSBcdTAzQzAoNFx1MDBCMikoMykgPSA0OFx1MDNDMCBjbVx1MDBCMyEnLFxuICAgIG1hdGhUYWtlYXdheURlY2ltYWw6ICdWID0gMy4xNCBcdTAwRDcgNFx1MDBCMiBcdTAwRDcgMyA9IDE1MC43MiBjbVx1MDBCMyEnLFxuICAgIGNhbmRpZGF0ZXM6IFtcbiAgICAgIHsgaWQ6ICdBJywgbGFiZWw6ICdBJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMiwgaGVpZ2h0OiA4LCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgICB7IGlkOiAnQicsIGxhYmVsOiAnQicsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDQsIGhlaWdodDogMywgZ3JpZERpdmlzaW9uczogNCB9LFxuICAgICAgeyBpZDogJ0MnLCBsYWJlbDogJ0MnLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDYsIGdyaWREaXZpc2lvbnM6IDQgfSxcbiAgICAgIHsgaWQ6ICdEJywgbGFiZWw6ICdEJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogNCwgaGVpZ2h0OiA1LCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciA1OiBDb25lIFZvbHVtZSBDYWxjdWxhdGlvblxuICB7XG4gICAgaWQ6IDUsXG4gICAga2luZDogJ3ZvbHVtZScsXG4gICAgYmFkZ2U6ICdDb25lIFZvbHVtZScsXG4gICAgdGl0bGU6ICdLaWxuIEZ1bm5lbCBQb3VyJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQ29tcHV0ZSB0aGUgdm9sdW1lIG9mIGEgY29uZSB3aXRoIHIgPSAzIGNtIGFuZCBoID0gOSBjbSwgdGhlbiBwb3VyIGl0IGludG8gdGhlIGV4YWN0IG1hdGNoaW5nIGN5bGluZGVyLicsXG4gICAgdG90YWxWb2x1bWVQaTogMjcsIC8vIDEvMyAqIDkgKiA5ID0gMjdwaVxuICAgIHBvdXJTdGVwczogMSxcbiAgICB0YXJnZXRGaWxsUmF0aW86IDEuMCxcbiAgICBzb3VyY2VMYWJlbFBpOiAnU291cmNlIENvbmU6IHI9MywgaD05IGNtJyxcbiAgICBzb3VyY2VMYWJlbERlY2ltYWw6ICdTb3VyY2UgQ29uZTogcj0zLCBoPTkgY20nLFxuICAgIG1hdGhUYWtlYXdheVBpOiAnVl9jb25lID0gXHUyMTUzXHUwM0MwKDNcdTAwQjIpKDkpID0gMjdcdTAzQzAgY21cdTAwQjMgPSBDeWxpbmRlciAocj0zLCBoPTMpIScsXG4gICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogJ1ZfY29uZSA9IFx1MjE1MyBcdTAwRDcgMy4xNCBcdTAwRDcgOSBcdTAwRDcgOSA9IDg0Ljc4IGNtXHUwMEIzID0gQ3lsaW5kZXIgKHI9MywgaD0zKSEnLFxuICAgIGNhbmRpZGF0ZXM6IFtcbiAgICAgIHsgaWQ6ICdBJywgbGFiZWw6ICdBJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMywgaGVpZ2h0OiAyLCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgICB7IGlkOiAnQicsIGxhYmVsOiAnQicsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDMsIGhlaWdodDogMywgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgICAgeyBpZDogJ0MnLCBsYWJlbDogJ0MnLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDYsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdEJywgbGFiZWw6ICdEJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMywgaGVpZ2h0OiA5LCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciA2OiBNaXNzaW5nIEhlaWdodCAoQ3lsaW5kZXIpXG4gIHtcbiAgICBpZDogNixcbiAgICBraW5kOiAnbWlzc2luZ19kaW0nLFxuICAgIGJhZGdlOiAnRmluZCBNaXNzaW5nIGgnLFxuICAgIHRpdGxlOiAnVGFsbCBWZXNzZWwgQ2FsaWJyYXRpb24nLFxuICAgIHByb21wdDpcbiAgICAgICdBIGN5bGluZGVyIG1vbGQgbmVlZHMgcmFkaXVzIHIgPSA1IGNtIHRvIGhvbGQgZXhhY3RseSAxMDBcdTAzQzAgY21cdTAwQjMuIFdoaWNoIGhlaWdodCBoIGZpdHMgd2l0aG91dCBzcGlsbGluZz8nLFxuICAgIHRvdGFsVm9sdW1lUGk6IDEwMCxcbiAgICBwb3VyU3RlcHM6IDEsXG4gICAgdGFyZ2V0RmlsbFJhdGlvOiAxLjAsXG4gICAgc291cmNlTGFiZWxQaTogJ1RhcmdldDogMTAwXHUwM0MwIGNtXHUwMEIzIChyID0gNSBjbSwgaCA9ID8pJyxcbiAgICBzb3VyY2VMYWJlbERlY2ltYWw6ICdUYXJnZXQ6IFx1MjI0OCAzMTQgY21cdTAwQjMgKHIgPSA1IGNtLCBoID0gPyknLFxuICAgIG1hdGhUYWtlYXdheVBpOiAnMTAwXHUwM0MwID0gXHUwM0MwKDVcdTAwQjIpaCBcdTIxOTIgMTAwID0gMjVoIFx1MjE5MiBoID0gNCBjbSEnLFxuICAgIG1hdGhUYWtlYXdheURlY2ltYWw6ICczMTQgXHUwMEY3ICgzLjE0IFx1MDBENyAyNSkgPSA0IGNtIScsXG4gICAgY2FuZGlkYXRlczogW1xuICAgICAgeyBpZDogJ0EnLCBsYWJlbDogJ0EnLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiA1LCBoZWlnaHQ6IDIsIGhpZ2hsaWdodERpbTogJ2gnLCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgICB7IGlkOiAnQicsIGxhYmVsOiAnQicsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDUsIGhlaWdodDogNCwgaGlnaGxpZ2h0RGltOiAnaCcsIGdyaWREaXZpc2lvbnM6IDQgfSxcbiAgICAgIHsgaWQ6ICdDJywgbGFiZWw6ICdDJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogNSwgaGVpZ2h0OiA1LCBoaWdobGlnaHREaW06ICdoJywgZ3JpZERpdmlzaW9uczogNCB9LFxuICAgICAgeyBpZDogJ0QnLCBsYWJlbDogJ0QnLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiA1LCBoZWlnaHQ6IDgsIGhpZ2hsaWdodERpbTogJ2gnLCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciA3OiBNaXNzaW5nIFJhZGl1cyAoQ3lsaW5kZXIpXG4gIHtcbiAgICBpZDogNyxcbiAgICBraW5kOiAnbWlzc2luZ19kaW0nLFxuICAgIGJhZGdlOiAnRmluZCBNaXNzaW5nIHInLFxuICAgIHRpdGxlOiAnV2lkZSBDcnVjaWJsZSBDYXN0JyxcbiAgICBwcm9tcHQ6XG4gICAgICAnUG91ciA2NFx1MDNDMCBjbVx1MDBCMyBpbnRvIGEgY3lsaW5kZXIgb2YgaGVpZ2h0IGggPSA0IGNtLiBTb2x2ZSBmb3IgdGhlIGV4YWN0IHJhZGl1cyByIScsXG4gICAgdG90YWxWb2x1bWVQaTogNjQsXG4gICAgcG91clN0ZXBzOiAxLFxuICAgIHRhcmdldEZpbGxSYXRpbzogMS4wLFxuICAgIHNvdXJjZUxhYmVsUGk6ICdUYXJnZXQ6IDY0XHUwM0MwIGNtXHUwMEIzIChoID0gNCBjbSwgciA9ID8pJyxcbiAgICBzb3VyY2VMYWJlbERlY2ltYWw6ICdUYXJnZXQ6IFx1MjI0OCAyMDAuOTYgY21cdTAwQjMgKGggPSA0IGNtLCByID0gPyknLFxuICAgIG1hdGhUYWtlYXdheVBpOiAnNjRcdTAzQzAgPSBcdTAzQzByXHUwMEIyKDQpIFx1MjE5MiByXHUwMEIyID0gMTYgXHUyMTkyIHIgPSA0IGNtIScsXG4gICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogJzIwMC45NiBcdTAwRjcgKDMuMTQgXHUwMEQ3IDQpID0gMTYgXHUyMTkyIHIgPSBcdTIyMUExNiA9IDQgY20hJyxcbiAgICBjYW5kaWRhdGVzOiBbXG4gICAgICB7IGlkOiAnQScsIGxhYmVsOiAnQScsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDIsIGhlaWdodDogNCwgaGlnaGxpZ2h0RGltOiAncicsIGdyaWREaXZpc2lvbnM6IDQgfSxcbiAgICAgIHsgaWQ6ICdCJywgbGFiZWw6ICdCJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMywgaGVpZ2h0OiA0LCBoaWdobGlnaHREaW06ICdyJywgZ3JpZERpdmlzaW9uczogNCB9LFxuICAgICAgeyBpZDogJ0MnLCBsYWJlbDogJ0MnLCBzaGFwZTogJ2N5bGluZGVyJywgcmFkaXVzOiA0LCBoZWlnaHQ6IDQsIGhpZ2hsaWdodERpbTogJ3InLCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgICB7IGlkOiAnRCcsIGxhYmVsOiAnRCcsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDYsIGhlaWdodDogNCwgaGlnaGxpZ2h0RGltOiAncicsIGdyaWREaXZpc2lvbnM6IDQgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIE9yZGVyIDg6IENvbmUtdG8tQ29uZSBNaXNzaW5nIEhlaWdodFxuICB7XG4gICAgaWQ6IDgsXG4gICAga2luZDogJ21pc3NpbmdfZGltJyxcbiAgICBiYWRnZTogJ0NvbmUgTWlzc2luZyBoJyxcbiAgICB0aXRsZTogJ1NwaXJlIE1vbGQgVHVuaW5nJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQSBjb25lIHdpdGggcmFkaXVzIHIgPSA0IGNtIG11c3QgaG9sZCBleGFjdGx5IDMyXHUwM0MwIGNtXHUwMEIzIG9mIGFtYmVyIGdsYXplLiBQaWNrIHRoZSBjb25lIHdpdGggdGhlIHJpZ2h0IGhlaWdodCBoIScsXG4gICAgdG90YWxWb2x1bWVQaTogMzIsXG4gICAgcG91clN0ZXBzOiAxLFxuICAgIHRhcmdldEZpbGxSYXRpbzogMS4wLFxuICAgIHNvdXJjZUxhYmVsUGk6ICdUYXJnZXQ6IDMyXHUwM0MwIGNtXHUwMEIzIChDb25lIHIgPSA0LCBoID0gPyknLFxuICAgIHNvdXJjZUxhYmVsRGVjaW1hbDogJ1RhcmdldDogXHUyMjQ4IDEwMC40OCBjbVx1MDBCMyAoQ29uZSByID0gNCwgaCA9ID8pJyxcbiAgICBtYXRoVGFrZWF3YXlQaTogJzMyXHUwM0MwID0gXHUyMTUzXHUwM0MwKDRcdTAwQjIpaCBcdTIxOTIgOTYgPSAxNmggXHUyMTkyIGggPSA2IGNtIScsXG4gICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogJzEwMC40OCBcdTAwRDcgMyBcdTAwRjcgKDMuMTQgXHUwMEQ3IDE2KSA9IDYgY20hJyxcbiAgICBjYW5kaWRhdGVzOiBbXG4gICAgICB7IGlkOiAnQScsIGxhYmVsOiAnQScsIHNoYXBlOiAnY29uZScsIHJhZGl1czogNCwgaGVpZ2h0OiAzLCBoaWdobGlnaHREaW06ICdoJywgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgICAgeyBpZDogJ0InLCBsYWJlbDogJ0InLCBzaGFwZTogJ2NvbmUnLCByYWRpdXM6IDQsIGhlaWdodDogNCwgaGlnaGxpZ2h0RGltOiAnaCcsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdDJywgbGFiZWw6ICdDJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiA0LCBoZWlnaHQ6IDYsIGhpZ2hsaWdodERpbTogJ2gnLCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgICB7IGlkOiAnRCcsIGxhYmVsOiAnRCcsIHNoYXBlOiAnY29uZScsIHJhZGl1czogNCwgaGVpZ2h0OiA5LCBoaWdobGlnaHREaW06ICdoJywgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gT3JkZXIgOTogTWl4ZWQgU2hhcGVzIFx1MjAxNCBNYXRjaCAzNlx1MDNDMCBhY3Jvc3MgU3BoZXJlLCBDb25lLCBDeWxpbmRlclxuICB7XG4gICAgaWQ6IDksXG4gICAga2luZDogJ3ZvbHVtZScsXG4gICAgYmFkZ2U6ICdNaXhlZCBTb2xpZHMnLFxuICAgIHRpdGxlOiAnQXJ0aXNhbiBUcmlvIENoYWxsZW5nZScsXG4gICAgcHJvbXB0OlxuICAgICAgJ09ubHkgb25lIHZlc3NlbCBvbiB0aGUgYmVuY2ggaG9sZHMgZXhhY3RseSAzNlx1MDNDMCBjbVx1MDBCMy4gQ2hlY2sgZWFjaCBzaGFwZSBmb3JtdWxhIGNhcmVmdWxseSBiZWZvcmUgcG91cmluZyEnLFxuICAgIHRvdGFsVm9sdW1lUGk6IDM2LFxuICAgIHBvdXJTdGVwczogMSxcbiAgICB0YXJnZXRGaWxsUmF0aW86IDEuMCxcbiAgICBzb3VyY2VMYWJlbFBpOiAnQ3J1Y2libGUgVm9sdW1lOiAzNlx1MDNDMCBjbVx1MDBCMycsXG4gICAgc291cmNlTGFiZWxEZWNpbWFsOiAnQ3J1Y2libGUgVm9sdW1lOiBcdTIyNDggMTEzLjA0IGNtXHUwMEIzJyxcbiAgICBtYXRoVGFrZWF3YXlQaTogJ1NwaGVyZSAocj0zKTogXHUyMDc0XHUyMDQ0XHUyMDgzXHUwM0MwKDI3KSA9IDM2XHUwM0MwIGNtXHUwMEIzISAoQ29uZSByPTMsaD05IGlzIDI3XHUwM0MwOyBDeWwgcj0yLGg9OCBpcyAzMlx1MDNDMDsgQ3lsIHI9NCxoPTMgaXMgNDhcdTAzQzAuKScsXG4gICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogJ1NwaGVyZSAocj0zKSBob2xkcyAxMTMuMDQgY21cdTAwQjMgZXhhY3RseSEnLFxuICAgIGNhbmRpZGF0ZXM6IFtcbiAgICAgIHsgaWQ6ICdBJywgbGFiZWw6ICdBJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDksIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdCJywgbGFiZWw6ICdCJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogMiwgaGVpZ2h0OiA4LCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgICB7IGlkOiAnQycsIGxhYmVsOiAnQycsIHNoYXBlOiAnc3BoZXJlJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDYsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdEJywgbGFiZWw6ICdEJywgc2hhcGU6ICdjeWxpbmRlcicsIHJhZGl1czogNCwgaGVpZ2h0OiAzLCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciAxMDogQ3lsaW5kZXItdG8tQ29uZSBDb252ZXJzaW9uIChTYW1lIFJhZGl1cywgM1x1MDBENyBIZWlnaHQhKVxuICB7XG4gICAgaWQ6IDEwLFxuICAgIGtpbmQ6ICd2b2x1bWUnLFxuICAgIGJhZGdlOiAnQ3lsaW5kZXIgXHUyMTkyIENvbmUnLFxuICAgIHRpdGxlOiAnVHJpcGxlLUhlaWdodCBSdWxlJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnWW91ciBjcnVjaWJsZSBob2xkcyBhIGZ1bGwgY3lsaW5kZXIgKHIgPSAyLCBoID0gNCBjbSkuIFdoaWNoIGNvbmUgd2l0aCB0aGUgc2FtZSByYWRpdXMgciA9IDIgY20gaG9sZHMgdGhlIGV4YWN0IHNhbWUgZ2xhemU/JyxcbiAgICB0b3RhbFZvbHVtZVBpOiAxNixcbiAgICBwb3VyU3RlcHM6IDEsXG4gICAgdGFyZ2V0RmlsbFJhdGlvOiAxLjAsXG4gICAgc291cmNlTGFiZWxQaTogJ0N5bGluZGVyIChyPTIsIGg9NCkgPSAxNlx1MDNDMCBjbVx1MDBCMycsXG4gICAgc291cmNlTGFiZWxEZWNpbWFsOiAnQ3lsaW5kZXIgKHI9MiwgaD00KSBcdTIyNDggNTAuMjQgY21cdTAwQjMnLFxuICAgIG1hdGhUYWtlYXdheVBpOiAnU2FtZSByYWRpdXM/IEEgY29uZSBuZWVkcyAzXHUwMEQ3IHRoZSBoZWlnaHQhIGggPSAzIFx1MDBENyA0ID0gMTIgY20gXHUyMTkyIFx1MjE1M1x1MDNDMCgyXHUwMEIyKSgxMikgPSAxNlx1MDNDMCBjbVx1MDBCMy4nLFxuICAgIG1hdGhUYWtlYXdheURlY2ltYWw6ICdDb25lIChyPTIsIGg9MTIpIGhvbGRzIFx1MjE1MyBcdTAwRDcgMy4xNCBcdTAwRDcgNCBcdTAwRDcgMTIgPSA1MC4yNCBjbVx1MDBCMyEnLFxuICAgIGNhbmRpZGF0ZXM6IFtcbiAgICAgIHsgaWQ6ICdBJywgbGFiZWw6ICdBJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiAyLCBoZWlnaHQ6IDQsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdCJywgbGFiZWw6ICdCJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiAyLCBoZWlnaHQ6IDgsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdDJywgbGFiZWw6ICdDJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiAyLCBoZWlnaHQ6IDEyLCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciAxMTogTGFyZ2UgU3BoZXJlIHRvIENvbmUgTWF0Y2hcbiAge1xuICAgIGlkOiAxMSxcbiAgICBraW5kOiAndm9sdW1lJyxcbiAgICBiYWRnZTogJ1NwaGVyZSBcdTIxOTIgQ29uZScsXG4gICAgdGl0bGU6ICdHcmFuZCBPcmIgVHJhbnNmZXInLFxuICAgIHByb21wdDpcbiAgICAgICdQb3VyIGEgbGFyZ2Ugc3BoZXJlIG9mIHJhZGl1cyByID0gNiBjbSAoViA9IDI4OFx1MDNDMCBjbVx1MDBCMykgaW50byB0aGUgbWF0Y2hpbmcgY29uZSBtb2xkLicsXG4gICAgdG90YWxWb2x1bWVQaTogMjg4LFxuICAgIHBvdXJTdGVwczogMSxcbiAgICB0YXJnZXRGaWxsUmF0aW86IDEuMCxcbiAgICBzb3VyY2VMYWJlbFBpOiAnU3BoZXJlIChyPTYpID0gMjg4XHUwM0MwIGNtXHUwMEIzJyxcbiAgICBzb3VyY2VMYWJlbERlY2ltYWw6ICdTcGhlcmUgKHI9NikgXHUyMjQ4IDkwNC4zMiBjbVx1MDBCMycsXG4gICAgbWF0aFRha2Vhd2F5UGk6ICdWX3NwaGVyZSA9IFx1MjA3NFx1MjA0NFx1MjA4M1x1MDNDMCg2XHUwMEIzKSA9IDI4OFx1MDNDMCBjbVx1MDBCMy4gQ29uZSByPTYsIGg9MjQgZ2l2ZXMgXHUyMTUzXHUwM0MwKDM2KSgyNCkgPSAyODhcdTAzQzAgY21cdTAwQjMhJyxcbiAgICBtYXRoVGFrZWF3YXlEZWNpbWFsOiAnOTA0LjMyIGNtXHUwMEIzIG1hdGNoZXMgQ29uZSByPTYsIGg9MjQgKGggPSA0cikhJyxcbiAgICBjYW5kaWRhdGVzOiBbXG4gICAgICB7IGlkOiAnQScsIGxhYmVsOiAnQScsIHNoYXBlOiAnY29uZScsIHJhZGl1czogNiwgaGVpZ2h0OiAxMiwgZ3JpZERpdmlzaW9uczogNCB9LFxuICAgICAgeyBpZDogJ0InLCBsYWJlbDogJ0InLCBzaGFwZTogJ2NvbmUnLCByYWRpdXM6IDYsIGhlaWdodDogMTgsIGdyaWREaXZpc2lvbnM6IDQgfSxcbiAgICAgIHsgaWQ6ICdDJywgbGFiZWw6ICdDJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiA2LCBoZWlnaHQ6IDI0LCBncmlkRGl2aXNpb25zOiA0IH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBPcmRlciAxMjogTWFzdGVyIEFydGlzYW4gRmluYWwgXHUyMDE0IE1pc3NpbmcgUmFkaXVzIG9mIGEgQ29uZVxuICB7XG4gICAgaWQ6IDEyLFxuICAgIGtpbmQ6ICdtaXNzaW5nX2RpbScsXG4gICAgYmFkZ2U6ICdNYXN0ZXIgT3JkZXInLFxuICAgIHRpdGxlOiAnTWFzdGVyIEdsYXNzYmxvd2VyIEV4YW0nLFxuICAgIHByb21wdDpcbiAgICAgICdGaW5hbCBvcmRlcjogUG91ciA3NVx1MDNDMCBjbVx1MDBCMyBpbnRvIGEgY29uZSBvZiBoZWlnaHQgaCA9IDkgY20uIEZpbmQgdGhlIGV4YWN0IHJhZGl1cyByIHRvIGVhcm4geW91ciBNYXN0ZXIgc2VhbCEnLFxuICAgIHRvdGFsVm9sdW1lUGk6IDc1LFxuICAgIHBvdXJTdGVwczogMSxcbiAgICB0YXJnZXRGaWxsUmF0aW86IDEuMCxcbiAgICBzb3VyY2VMYWJlbFBpOiAnVGFyZ2V0OiA3NVx1MDNDMCBjbVx1MDBCMyAoQ29uZSBoID0gOSwgciA9ID8pJyxcbiAgICBzb3VyY2VMYWJlbERlY2ltYWw6ICdUYXJnZXQ6IFx1MjI0OCAyMzUuNSBjbVx1MDBCMyAoQ29uZSBoID0gOSwgciA9ID8pJyxcbiAgICBtYXRoVGFrZWF3YXlQaTogJzc1XHUwM0MwID0gXHUyMTUzXHUwM0Mwclx1MDBCMig5KSBcdTIxOTIgNzUgPSAzclx1MDBCMiBcdTIxOTIgclx1MDBCMiA9IDI1IFx1MjE5MiByID0gNSBjbSEnLFxuICAgIG1hdGhUYWtlYXdheURlY2ltYWw6ICcyMzUuNSA9IFx1MjE1MyBcdTAwRDcgMy4xNCBcdTAwRDcgclx1MDBCMiBcdTAwRDcgOSBcdTIxOTIgclx1MDBCMiA9IDI1IFx1MjE5MiByID0gNSBjbSEnLFxuICAgIGNhbmRpZGF0ZXM6IFtcbiAgICAgIHsgaWQ6ICdBJywgbGFiZWw6ICdBJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiAzLCBoZWlnaHQ6IDksIGhpZ2hsaWdodERpbTogJ3InLCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgICB7IGlkOiAnQicsIGxhYmVsOiAnQicsIHNoYXBlOiAnY29uZScsIHJhZGl1czogNCwgaGVpZ2h0OiA5LCBoaWdobGlnaHREaW06ICdyJywgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgICAgeyBpZDogJ0MnLCBsYWJlbDogJ0MnLCBzaGFwZTogJ2NvbmUnLCByYWRpdXM6IDUsIGhlaWdodDogOSwgaGlnaGxpZ2h0RGltOiAncicsIGdyaWREaXZpc2lvbnM6IDMgfSxcbiAgICAgIHsgaWQ6ICdEJywgbGFiZWw6ICdEJywgc2hhcGU6ICdjb25lJywgcmFkaXVzOiA2LCBoZWlnaHQ6IDksIGhpZ2hsaWdodERpbTogJ3InLCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbi8qKiBEZXRlcm1pbmlzdGljLXNlZWRlZCBwcm9jZWR1cmFsIEdyYWRlIDggb3JkZXIgZ2VuZXJhdG9yIGZvciBFbmRsZXNzIEZvdW5kcnkgbW9kZSAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlRW5kbGVzc09yZGVyKG9yZGVyTnVtOiBudW1iZXIpOiBPcmRlclNwZWMge1xuICBjb25zdCBzaGFwZXM6IFZlc3NlbFNoYXBlW10gPSBbJ2N5bGluZGVyJywgJ2NvbmUnLCAnc3BoZXJlJ107XG4gIGNvbnN0IHBhdHRlcm4gPSBvcmRlck51bSAlIDM7XG5cbiAgaWYgKHBhdHRlcm4gPT09IDApIHtcbiAgICAvLyBDeWxpbmRlciB2b2x1bWUgLyBtaXNzaW5nIGhcbiAgICBjb25zdCByID0gMiArIChvcmRlck51bSAlIDQpOyAvLyAyLi41XG4gICAgY29uc3QgaCA9IDMgKyAoKG9yZGVyTnVtICogMikgJSA2KTsgLy8gMy4uOFxuICAgIGNvbnN0IHZvbFBpID0gciAqIHIgKiBoO1xuICAgIGNvbnN0IHdyb25nSGVpZ2h0cyA9IFtNYXRoLm1heCgxLCBoIC0gMiksIGggKyAyLCBoICsgNF07XG4gICAgY29uc3QgaGVpZ2h0cyA9IFt3cm9uZ0hlaWdodHNbMF0sIGgsIHdyb25nSGVpZ2h0c1sxXSwgd3JvbmdIZWlnaHRzWzJdXS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgY29uc3QgbGFiZWxzID0gWydBJywgJ0InLCAnQycsICdEJ107XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBvcmRlck51bSxcbiAgICAgIGtpbmQ6ICdtaXNzaW5nX2RpbScsXG4gICAgICBiYWRnZTogYEVuZGxlc3MgIyR7b3JkZXJOdW19YCxcbiAgICAgIHRpdGxlOiAnQ3lsaW5kZXIgQ2FsaWJyYXRpb24nLFxuICAgICAgcHJvbXB0OiBgQ3J1Y2libGUgaG9sZHMgJHt2b2xQaX1cdTAzQzAgY21cdTAwQjMuIFNlbGVjdCB0aGUgY3lsaW5kZXIgd2l0aCByYWRpdXMgciA9ICR7cn0gY20gdGhhdCBmaXRzIGNsZWFubHkhYCxcbiAgICAgIHRvdGFsVm9sdW1lUGk6IHZvbFBpLFxuICAgICAgcG91clN0ZXBzOiAxLFxuICAgICAgdGFyZ2V0RmlsbFJhdGlvOiAxLjAsXG4gICAgICBzb3VyY2VMYWJlbFBpOiBgQ3J1Y2libGU6ICR7dm9sUGl9XHUwM0MwIGNtXHUwMEIzIChyID0gJHtyfSwgaCA9ID8pYCxcbiAgICAgIHNvdXJjZUxhYmVsRGVjaW1hbDogYENydWNpYmxlOiBcdTIyNDggJHtmb3JtYXROdW0odm9sUGkgKiBQSV9BUFBST1gpfSBjbVx1MDBCMyAociA9ICR7cn0sIGggPSA/KWAsXG4gICAgICBtYXRoVGFrZWF3YXlQaTogYFYgPSBcdTAzQzAoJHtyfVx1MDBCMikoJHtofSkgPSAke3ZvbFBpfVx1MDNDMCBjbVx1MDBCMyFgLFxuICAgICAgbWF0aFRha2Vhd2F5RGVjaW1hbDogYFYgXHUyMjQ4IDMuMTQgXHUwMEQ3ICR7ciAqIHJ9IFx1MDBENyAke2h9ID0gJHtmb3JtYXROdW0odm9sUGkgKiBQSV9BUFBST1gpfSBjbVx1MDBCMyFgLFxuICAgICAgY2FuZGlkYXRlczogaGVpZ2h0cy5tYXAoKGNhbmRILCBpKSA9PiAoe1xuICAgICAgICBpZDogbGFiZWxzW2ldLFxuICAgICAgICBsYWJlbDogbGFiZWxzW2ldLFxuICAgICAgICBzaGFwZTogJ2N5bGluZGVyJyxcbiAgICAgICAgcmFkaXVzOiByLFxuICAgICAgICBoZWlnaHQ6IGNhbmRILFxuICAgICAgICBoaWdobGlnaHREaW06ICdoJyxcbiAgICAgICAgZ3JpZERpdmlzaW9uczogNCxcbiAgICAgIH0pKSxcbiAgICB9O1xuICB9IGVsc2UgaWYgKHBhdHRlcm4gPT09IDEpIHtcbiAgICAvLyBDb25lIHZvbHVtZVxuICAgIGNvbnN0IHIgPSAzICsgKG9yZGVyTnVtICUgMyk7IC8vIDMuLjVcbiAgICBjb25zdCBoID0gMyAqICgyICsgKG9yZGVyTnVtICUgMykpOyAvLyA2LCA5LCAxMlxuICAgIGNvbnN0IHZvbFBpID0gKHIgKiByICogaCkgLyAzO1xuICAgIGNvbnN0IGxhYmVscyA9IFsnQScsICdCJywgJ0MnLCAnRCddO1xuICAgIGNvbnN0IGhzID0gW2ggLSAzLCBoLCBoICsgMywgaCArIDZdO1xuICAgIHJldHVybiB7XG4gICAgICBpZDogb3JkZXJOdW0sXG4gICAgICBraW5kOiAndm9sdW1lJyxcbiAgICAgIGJhZGdlOiBgRW5kbGVzcyAjJHtvcmRlck51bX1gLFxuICAgICAgdGl0bGU6ICdDb25lIENydWNpYmxlIFBvdXInLFxuICAgICAgcHJvbXB0OiBgUG91ciAke3ZvbFBpfVx1MDNDMCBjbVx1MDBCMyBpbnRvIHRoZSBtYXRjaGluZyBjb25lIG1vbGQgKHIgPSAke3J9IGNtKS5gLFxuICAgICAgdG90YWxWb2x1bWVQaTogdm9sUGksXG4gICAgICBwb3VyU3RlcHM6IDEsXG4gICAgICB0YXJnZXRGaWxsUmF0aW86IDEuMCxcbiAgICAgIHNvdXJjZUxhYmVsUGk6IGBDcnVjaWJsZTogJHt2b2xQaX1cdTAzQzAgY21cdTAwQjNgLFxuICAgICAgc291cmNlTGFiZWxEZWNpbWFsOiBgQ3J1Y2libGU6IFx1MjI0OCAke2Zvcm1hdE51bSh2b2xQaSAqIFBJX0FQUFJPWCl9IGNtXHUwMEIzYCxcbiAgICAgIG1hdGhUYWtlYXdheVBpOiBgVl9jb25lID0gXHUyMTUzXHUwM0MwKCR7cn1cdTAwQjIpKCR7aH0pID0gJHt2b2xQaX1cdTAzQzAgY21cdTAwQjMhYCxcbiAgICAgIG1hdGhUYWtlYXdheURlY2ltYWw6IGBWX2NvbmUgXHUyMjQ4ICR7Zm9ybWF0TnVtKHZvbFBpICogUElfQVBQUk9YKX0gY21cdTAwQjMhYCxcbiAgICAgIGNhbmRpZGF0ZXM6IGhzLm1hcCgoY2FuZEgsIGkpID0+ICh7XG4gICAgICAgIGlkOiBsYWJlbHNbaV0sXG4gICAgICAgIGxhYmVsOiBsYWJlbHNbaV0sXG4gICAgICAgIHNoYXBlOiAnY29uZScsXG4gICAgICAgIHJhZGl1czogcixcbiAgICAgICAgaGVpZ2h0OiBjYW5kSCxcbiAgICAgICAgZ3JpZERpdmlzaW9uczogMyxcbiAgICAgIH0pKSxcbiAgICB9O1xuICB9IGVsc2Uge1xuICAgIC8vIE1peGVkIHNwaGVyZSAvIGN5bGluZGVyXG4gICAgY29uc3QgciA9IDM7XG4gICAgY29uc3Qgc2hhcGUgPSBzaGFwZXNbb3JkZXJOdW0gJSAyXTtcbiAgICBjb25zdCB2b2xQaSA9IDM2O1xuICAgIHJldHVybiB7XG4gICAgICBpZDogb3JkZXJOdW0sXG4gICAgICBraW5kOiAndm9sdW1lJyxcbiAgICAgIGJhZGdlOiBgRW5kbGVzcyAjJHtvcmRlck51bX1gLFxuICAgICAgdGl0bGU6ICdGb3VuZHJ5IE1hc3RlciBQb3VyJyxcbiAgICAgIHByb21wdDogYFNlbGVjdCB0aGUgbW9sZCB0aGF0IGhvbGRzIGV4YWN0bHkgJHt2b2xQaX1cdTAzQzAgY21cdTAwQjMgb2YgbW9sdGVuIGdsYXplLmAsXG4gICAgICB0b3RhbFZvbHVtZVBpOiB2b2xQaSxcbiAgICAgIHBvdXJTdGVwczogMSxcbiAgICAgIHRhcmdldEZpbGxSYXRpbzogMS4wLFxuICAgICAgc291cmNlTGFiZWxQaTogYENydWNpYmxlOiAke3ZvbFBpfVx1MDNDMCBjbVx1MDBCM2AsXG4gICAgICBzb3VyY2VMYWJlbERlY2ltYWw6IGBDcnVjaWJsZTogXHUyMjQ4ICR7Zm9ybWF0TnVtKHZvbFBpICogUElfQVBQUk9YKX0gY21cdTAwQjNgLFxuICAgICAgbWF0aFRha2Vhd2F5UGk6XG4gICAgICAgIHNoYXBlID09PSAnY3lsaW5kZXInXG4gICAgICAgICAgPyBgQ3lsaW5kZXIgKHI9MywgaD00KSA9IFx1MDNDMCg5KSg0KSA9IDM2XHUwM0MwIGNtXHUwMEIzIWBcbiAgICAgICAgICA6IGBTcGhlcmUgKHI9MykgPSBcdTIwNzRcdTIwNDRcdTIwODNcdTAzQzAoMjcpID0gMzZcdTAzQzAgY21cdTAwQjMhYCxcbiAgICAgIG1hdGhUYWtlYXdheURlY2ltYWw6IGBFeGFjdCBtYXRjaDogJHtmb3JtYXROdW0odm9sUGkgKiBQSV9BUFBST1gpfSBjbVx1MDBCMyFgLFxuICAgICAgY2FuZGlkYXRlczogW1xuICAgICAgICB7IGlkOiAnQScsIGxhYmVsOiAnQScsIHNoYXBlOiAnY29uZScsIHJhZGl1czogMywgaGVpZ2h0OiA2LCBncmlkRGl2aXNpb25zOiAzIH0sXG4gICAgICAgIHsgaWQ6ICdCJywgbGFiZWw6ICdCJywgc2hhcGU6IHNoYXBlID09PSAnY3lsaW5kZXInID8gJ2N5bGluZGVyJyA6ICdzcGhlcmUnLCByYWRpdXM6IHIsIGhlaWdodDogc2hhcGUgPT09ICdjeWxpbmRlcicgPyA0IDogNiwgZ3JpZERpdmlzaW9uczogNCB9LFxuICAgICAgICB7IGlkOiAnQycsIGxhYmVsOiAnQycsIHNoYXBlOiAnY3lsaW5kZXInLCByYWRpdXM6IDMsIGhlaWdodDogNiwgZ3JpZERpdmlzaW9uczogMyB9LFxuICAgICAgXSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgRWZmZWN0Q29tcG9zZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvRWZmZWN0Q29tcG9zZXIuanMnO1xuaW1wb3J0IHsgUmVuZGVyUGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9SZW5kZXJQYXNzLmpzJztcbmltcG9ydCB7IFVucmVhbEJsb29tUGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9VbnJlYWxCbG9vbVBhc3MuanMnO1xuaW1wb3J0IHsgT3V0cHV0UGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9PdXRwdXRQYXNzLmpzJztcbmltcG9ydCB7IGNvbXB1dGVCb3VuZHNUcmVlLCBkaXNwb3NlQm91bmRzVHJlZSwgYWNjZWxlcmF0ZWRSYXljYXN0IH0gZnJvbSAndGhyZWUtbWVzaC1idmgnO1xuaW1wb3J0IHR5cGUgeyBPcmRlclNwZWMgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEdsYXNzVmVzc2VsM0QsIGNyZWF0ZVZlc3NlbFNoYXJlZE1hdGVyaWFscywgdHlwZSBWZXNzZWxTaGFyZWRNYXRlcmlhbHMgfSBmcm9tICcuL3Zlc3NlbHMnO1xuaW1wb3J0IHsgd2FybXVwU2hhZGVycyB9IGZyb20gJy4vc2hhZGVyV2FybXVwJztcblxuVEhSRUUuQnVmZmVyR2VvbWV0cnkucHJvdG90eXBlLmNvbXB1dGVCb3VuZHNUcmVlID0gY29tcHV0ZUJvdW5kc1RyZWU7XG5USFJFRS5CdWZmZXJHZW9tZXRyeS5wcm90b3R5cGUuZGlzcG9zZUJvdW5kc1RyZWUgPSBkaXNwb3NlQm91bmRzVHJlZTtcblRIUkVFLk1lc2gucHJvdG90eXBlLnJheWNhc3QgPSBhY2NlbGVyYXRlZFJheWNhc3Q7XG5cbmNvbnN0IFdPUktCRU5DSF9UT1BfWSA9IDEuMDtcblxuLyoqIEludGVycG9sYXRlIGNydWNpYmxlIGhlYXQgaHVlOiAwIChjaGVycnkgcmVkKSAtPiAwLjQ1IChicmlnaHQgb3JhbmdlKSAtPiAwLjc4IChtb2x0ZW4gZ29sZCkgLT4gMS4wICh3aGl0ZS1ob3QpICovXG5leHBvcnQgZnVuY3Rpb24gc2FtcGxlSGVhdENvbG9yKGhlYXQ6IG51bWJlciwgb3V0ID0gbmV3IFRIUkVFLkNvbG9yKCkpOiBUSFJFRS5Db2xvciB7XG4gIGNvbnN0IGggPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBoZWF0KSk7XG4gIGNvbnN0IGMwID0gbmV3IFRIUkVFLkNvbG9yKCcjYzgxZDI1Jyk7IC8vIENoZXJyeSByZWRcbiAgY29uc3QgYzEgPSBuZXcgVEhSRUUuQ29sb3IoJyNmZjY2MTQnKTsgLy8gQnJpZ2h0IG9yYW5nZVxuICBjb25zdCBjMiA9IG5ldyBUSFJFRS5Db2xvcignI2ZmYzQ0MicpOyAvLyBNb2x0ZW4gYW1iZXItZ29sZFxuICBjb25zdCBjMyA9IG5ldyBUSFJFRS5Db2xvcignI2ZmZjZlMCcpOyAvLyBXaGl0ZS1ob3RcblxuICBpZiAoaCA8IDAuNCkge1xuICAgIHJldHVybiBvdXQuY29weShjMCkubGVycChjMSwgaCAvIDAuNCk7XG4gIH0gZWxzZSBpZiAoaCA8IDAuNzgpIHtcbiAgICByZXR1cm4gb3V0LmNvcHkoYzEpLmxlcnAoYzIsIChoIC0gMC40KSAvIDAuMzgpO1xuICB9XG4gIHJldHVybiBvdXQuY29weShjMikubGVycChjMywgKGggLSAwLjc4KSAvIDAuMjIpO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICBwb3M6IFRIUkVFLlZlY3RvcjM7XG4gIHZlbDogVEhSRUUuVmVjdG9yMztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IFRIUkVFLkNvbG9yO1xufVxuXG5pbnRlcmZhY2UgRmxvb3JQdWRkbGUge1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICBtYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICB0YXJnZXRTY2FsZTogbnVtYmVyO1xuICBzY2FsZTogbnVtYmVyO1xuICBjb29saW5nOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBGb3VuZHJ5U2NlbmUge1xuICByZWFkb25seSByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcbiAgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICByZWFkb25seSBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICByZWFkb25seSBjb21wb3NlcjogRWZmZWN0Q29tcG9zZXI7XG4gIHJlYWRvbmx5IGJsb29tUGFzczogVW5yZWFsQmxvb21QYXNzO1xuXG4gIHByaXZhdGUgc2hhcmVkVmVzc2VsTWF0czogVmVzc2VsU2hhcmVkTWF0ZXJpYWxzO1xuICBwcml2YXRlIHZlc3NlbHM6IEdsYXNzVmVzc2VsM0RbXSA9IFtdO1xuICBwcml2YXRlIHZlc3NlbFJvb3QgPSBuZXcgVEhSRUUuR3JvdXAoKTtcblxuICAvLyBIZXJvIDNEIG1vZGVsc1xuICBwcml2YXRlIGtpbG5Hcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHdvcmtiZW5jaEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgY3J1Y2libGVQaXZvdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIGNydWNpYmxlTW9sdGVuTWF0OiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNydWNpYmxlQ2xheU1hdDogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwgfCBudWxsID0gbnVsbDtcblxuICAvLyBMaWdodHMgKGNvbnN0YW50IGNvdW50IGZvciB6ZXJvIHNoYWRlciByZWNvbXBpbGVzKVxuICBwcml2YXRlIGtpbG5MaWdodCE6IFRIUkVFLlBvaW50TGlnaHQ7XG4gIHByaXZhdGUgY3J1Y2libGVMaWdodCE6IFRIUkVFLlBvaW50TGlnaHQ7XG4gIHByaXZhdGUgYWNjZW50TGlnaHQhOiBUSFJFRS5Qb2ludExpZ2h0O1xuXG4gIC8vIE1vbHRlbiBwb3VyaW5nIHN0cmVhbVxuICBwcml2YXRlIHN0cmVhbU1lc2ghOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHN0cmVhbU1hdCE6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICBwcml2YXRlIHN0cmVhbUFjdGl2ZSA9IGZhbHNlO1xuXG4gIC8vIE92ZXJmbG93IHB1ZGRsZXMgb24gd29ya3Nob3AgZmxvb3JcbiAgcHJpdmF0ZSBwdWRkbGVzOiBGbG9vclB1ZGRsZVtdID0gW107XG4gIHByaXZhdGUgcHVkZGxlR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcblxuICAvLyBQYXJ0aWNsZSBzeXN0ZW0gKGFtYmllbnQgZW1iZXJzLCBwb3VyIHNwYXJrcywgc3R1ZGlvIGJlbGwgc2hpbW1lcilcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhQYXJ0aWNsZXMgPSAyMjA7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVHZW8hOiBUSFJFRS5CdWZmZXJHZW9tZXRyeTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZVBvaW50cyE6IFRIUkVFLlBvaW50cztcbiAgcHJpdmF0ZSBwYXJ0aWNsZVBvc0F0dHIhOiBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gIHByaXZhdGUgcGFydGljbGVDb2xBdHRyITogVEhSRUUuQnVmZmVyQXR0cmlidXRlO1xuXG4gIC8vIENydWNpYmxlIG1vdGlvbiBzdGF0ZVxuICBwcml2YXRlIGNydWNpYmxlUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoLTQuMiwgMy4yNSwgLTAuMzUpO1xuICBwcml2YXRlIGNydWNpYmxlVGFyZ2V0UG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoLTQuMiwgMy4yNSwgLTAuMzUpO1xuICBwcml2YXRlIGNydWNpYmxlVGlsdCA9IDA7XG4gIHByaXZhdGUgY3J1Y2libGVUYXJnZXRUaWx0ID0gMDtcblxuICAvLyBDYW1lcmEgZnJhbWluZ1xuICBwcml2YXRlIGJhc2VDYW1Qb3MgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCA3LjYsIDExLjQpO1xuICBwcml2YXRlIGNhbUxvb2tUYXJnZXQgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAxLjg1LCAtMC40KTtcbiAgcHJpdmF0ZSBzaGFrZVRpbWUgPSAwO1xuICBwcml2YXRlIHNoYWtlSW50ZW5zaXR5ID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBoZWF0ID0gMC40NTtcbiAgcHJpdmF0ZSBsb2FkZWRUZXh0dXJlczogVEhSRUUuVGV4dHVyZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7XG4gICAgICBjYW52YXMsXG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyxcbiAgICB9KTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAxLjUpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhkcHIpO1xuICAgIHRoaXMucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wODtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC5lbmFibGVkID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBUSFJFRS5TY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcignIzE2MTQxYScpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZ0V4cDIoJyMxNjE0MWEnLCAwLjAzMik7XG5cbiAgICB0aGlzLmNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSgzNCwgd2luZG93LmlubmVyV2lkdGggLyB3aW5kb3cuaW5uZXJIZWlnaHQsIDAuMiwgNjApO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNvcHkodGhpcy5iYXNlQ2FtUG9zKTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQodGhpcy5jYW1Mb29rVGFyZ2V0KTtcblxuICAgIHRoaXMuY29tcG9zZXIgPSBuZXcgRWZmZWN0Q29tcG9zZXIodGhpcy5yZW5kZXJlcik7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKG5ldyBSZW5kZXJQYXNzKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKSk7XG4gICAgdGhpcy5ibG9vbVBhc3MgPSBuZXcgVW5yZWFsQmxvb21QYXNzKFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjIoTWF0aC5tYXgoMSwgd2luZG93LmlubmVyV2lkdGggLyAyKSwgTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0IC8gMikpLFxuICAgICAgMC4zMixcbiAgICAgIDAuNDIsXG4gICAgICAwLjg4XG4gICAgKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3ModGhpcy5ibG9vbVBhc3MpO1xuICAgIHRoaXMuY29tcG9zZXIuYWRkUGFzcyhuZXcgT3V0cHV0UGFzcygpKTtcblxuICAgIHRoaXMuc2hhcmVkVmVzc2VsTWF0cyA9IGNyZWF0ZVZlc3NlbFNoYXJlZE1hdGVyaWFscygpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMudmVzc2VsUm9vdCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5wdWRkbGVHcm91cCk7XG5cbiAgICB0aGlzLnNldHVwTGlnaHRzKCk7XG4gICAgdGhpcy5zZXR1cEVudmlyb25tZW50KCk7XG4gICAgdGhpcy5zZXR1cFBvdXJTdHJlYW0oKTtcbiAgICB0aGlzLnNldHVwUGFydGljbGVzKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBMaWdodHMoKTogdm9pZCB7XG4gICAgLy8gV2FybS1jb29sIGFydGlzYW4gc3R1ZGlvIGZpbGwgc28gZGFyayBjaGFyY29hbCBzbGF0ZSBzdGF5cyByaWNobHkgcmVhZGFibGVcbiAgICBjb25zdCBoZW1pID0gbmV3IFRIUkVFLkhlbWlzcGhlcmVMaWdodCgnI2ZmZTZjNCcsICcjMmEzMDQ0JywgMS4zNSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICAvLyBQcmltYXJ5IHN0dWRpbyBrZXkgbGlnaHQgY2FzdGluZyBjcmlzcCBncm91bmRlZCBzaGFkb3dzXG4gICAgY29uc3Qga2V5ID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoJyNmZmYwZDgnLCAyLjIpO1xuICAgIGtleS5wb3NpdGlvbi5zZXQoNi41LCAxMS41LCA4LjApO1xuICAgIGtleS5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBrZXkuc2hhZG93Lm1hcFNpemUuc2V0KDEwMjQsIDEwMjQpO1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLm5lYXIgPSAyO1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLmZhciA9IDI4O1xuICAgIGtleS5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtODtcbiAgICBrZXkuc2hhZG93LmNhbWVyYS5yaWdodCA9IDg7XG4gICAga2V5LnNoYWRvdy5jYW1lcmEudG9wID0gNztcbiAgICBrZXkuc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtNztcbiAgICBrZXkuc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICAgIHRoaXMuc2NlbmUuYWRkKGtleSk7XG5cbiAgICAvLyBDb29sIGdsYXNzLXJpbSBjb3VudGVyIGZpbGwgZnJvbSBsZWZ0LXJlYXIgc28gZ2xhc3Mgc2lsaG91ZXR0ZXMgcG9wIGNsZWFubHlcbiAgICBjb25zdCByaW0gPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgnIzdjYzhlMCcsIDAuODUpO1xuICAgIHJpbS5wb3NpdGlvbi5zZXQoLTcuNSwgNi4wLCAtNS4wKTtcbiAgICB0aGlzLnNjZW5lLmFkZChyaW0pO1xuXG4gICAgLy8gR2xvd2luZyBraWxuIGhlYXJ0aCBsaWdodFxuICAgIHRoaXMua2lsbkxpZ2h0ID0gbmV3IFRIUkVFLlBvaW50TGlnaHQoJyNmZjZhMWMnLCAxNC4wLCAxNCwgMS44KTtcbiAgICB0aGlzLmtpbG5MaWdodC5wb3NpdGlvbi5zZXQoMCwgMS45LCAtMi45KTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmtpbG5MaWdodCk7XG5cbiAgICAvLyBEeW5hbWljIGNydWNpYmxlIGdsb3cgbGlnaHRcbiAgICB0aGlzLmNydWNpYmxlTGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgnI2ZmOWEyZScsIDcuNSwgOSwgMS44KTtcbiAgICB0aGlzLmNydWNpYmxlTGlnaHQucG9zaXRpb24uY29weSh0aGlzLmNydWNpYmxlUG9zKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmNydWNpYmxlTGlnaHQpO1xuXG4gICAgLy8gQ2VsZWJyYXRvcnkgLyBhY2NlbnQgbGlnaHQgb3ZlciBhY3RpdmUgdmVzc2VsIChzdGF5cyB2aXNpYmxlLCBpbnRlbnNpdHkgbW9kdWxhdGVkKVxuICAgIHRoaXMuYWNjZW50TGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgnI2ZmZDk3YScsIDAuMCwgOCwgMS44KTtcbiAgICB0aGlzLmFjY2VudExpZ2h0LnBvc2l0aW9uLnNldCgwLCAyLjUsIDApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuYWNjZW50TGlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cEVudmlyb25tZW50KCk6IHZvaWQge1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG5cbiAgICAvLyBEYXJrLXNsYXRlIGNoYXJjb2FsIHdvcmtzaG9wIGZsb29yIHdpdGggdGlsZWFibGUgdGV4dHVyZVxuICAgIGNvbnN0IGZsb29yVGV4ID0gdGV4TG9hZGVyLmxvYWQoJ2Fzc2V0cy90ZXh0dXJlcy9zbGF0ZV9mbG9vci5qcGcnKTtcbiAgICBmbG9vclRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgZmxvb3JUZXgud3JhcFMgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICBmbG9vclRleC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgIGZsb29yVGV4LnJlcGVhdC5zZXQoNiwgNik7XG4gICAgdGhpcy5sb2FkZWRUZXh0dXJlcy5wdXNoKGZsb29yVGV4KTtcblxuICAgIGNvbnN0IGZsb29yR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMzQsIDM0KTtcbiAgICBmbG9vckdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgY29uc3QgZmxvb3JNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiBmbG9vclRleCxcbiAgICAgIHJvdWdobmVzczogMC43OCxcbiAgICAgIG1ldGFsbmVzczogMC4wOCxcbiAgICB9KTtcbiAgICBjb25zdCBmbG9vciA9IG5ldyBUSFJFRS5NZXNoKGZsb29yR2VvLCBmbG9vck1hdCk7XG4gICAgZmxvb3IucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5zY2VuZS5hZGQoZmxvb3IpO1xuXG4gICAgLy8gU3VidGxlIGJhY2sgc3R1ZGlvIG1hc29ucnkgd2FsbCB0byBmcmFtZSB0aGUga2lsblxuICAgIGNvbnN0IHdhbGxUZXggPSB0ZXhMb2FkZXIubG9hZCgnYXNzZXRzL3RleHR1cmVzL2tpbG5fYnJpY2suanBnJyk7XG4gICAgd2FsbFRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgd2FsbFRleC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgIHdhbGxUZXgud3JhcFQgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICB3YWxsVGV4LnJlcGVhdC5zZXQoNSwgMik7XG4gICAgdGhpcy5sb2FkZWRUZXh0dXJlcy5wdXNoKHdhbGxUZXgpO1xuXG4gICAgY29uc3Qgd2FsbEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDI2LCAxMCk7XG4gICAgY29uc3Qgd2FsbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHdhbGxUZXgsXG4gICAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjNmE1ZDU4JyksXG4gICAgICByb3VnaG5lc3M6IDAuOSxcbiAgICAgIG1ldGFsbmVzczogMC4wNCxcbiAgICB9KTtcbiAgICBjb25zdCBiYWNrV2FsbCA9IG5ldyBUSFJFRS5NZXNoKHdhbGxHZW8sIHdhbGxNYXQpO1xuICAgIGJhY2tXYWxsLnBvc2l0aW9uLnNldCgwLCA0LjgsIC02LjIpO1xuICAgIGJhY2tXYWxsLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc2NlbmUuYWRkKGJhY2tXYWxsKTtcblxuICAgIC8vIE92ZXJoZWFkIGlyb24gY3JhbmUgcmFpbCBzdXBwb3J0aW5nIHRoZSBnbGlkaW5nIGNydWNpYmxlXG4gICAgY29uc3QgcmFpbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyMyMjIwMjYnLFxuICAgICAgcm91Z2huZXNzOiAwLjQyLFxuICAgICAgbWV0YWxuZXNzOiAwLjg1LFxuICAgIH0pO1xuICAgIGNvbnN0IHJhaWxHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMTAuOCwgMC4xNCwgMC4xOCk7XG4gICAgY29uc3QgcmFpbCA9IG5ldyBUSFJFRS5NZXNoKHJhaWxHZW8sIHJhaWxNYXQpO1xuICAgIHJhaWwucG9zaXRpb24uc2V0KDAsIDQuODUsIC0wLjM1KTtcbiAgICB0aGlzLnNjZW5lLmFkZChyYWlsKTtcblxuICAgIC8vIFN1YnRsZSBnbG93aW5nIGhlYXJ0aCBlbWJlciBiZWQgb24gZmxvb3IgaW4gZnJvbnQgb2Yga2lsblxuICAgIGNvbnN0IGhlYXJ0aEdsb3dHZW8gPSBuZXcgVEhSRUUuQ2lyY2xlR2VvbWV0cnkoMi42LCAzMik7XG4gICAgaGVhcnRoR2xvd0dlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgY29uc3QgaGVhcnRoR2xvd01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyNmZjZlMWYnLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjE0LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICB9KTtcbiAgICBjb25zdCBoZWFydGhHbG93ID0gbmV3IFRIUkVFLk1lc2goaGVhcnRoR2xvd0dlbywgaGVhcnRoR2xvd01hdCk7XG4gICAgaGVhcnRoR2xvdy5wb3NpdGlvbi5zZXQoMCwgMC4wMTUsIC0zLjEpO1xuICAgIHRoaXMuc2NlbmUuYWRkKGhlYXJ0aEdsb3cpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFBvdXJTdHJlYW0oKTogdm9pZCB7XG4gICAgY29uc3QgY3VydmUgPSBuZXcgVEhSRUUuUXVhZHJhdGljQmV6aWVyQ3VydmUzKFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoMCwgMy4yLCAwKSxcbiAgICAgIG5ldyBUSFJFRS5WZWN0b3IzKDAuMjUsIDIuNSwgMCksXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMygwLjQsIDEuMiwgMClcbiAgICApO1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5UdWJlR2VvbWV0cnkoY3VydmUsIDIwLCAwLjA1NSwgMTAsIGZhbHNlKTtcbiAgICB0aGlzLnN0cmVhbU1hdCA9IG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdVRpbWU6IHsgdmFsdWU6IDAgfSxcbiAgICAgICAgdUNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyNmZmFlMzQnKSB9LFxuICAgICAgICB1SG90OiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyNmZmYxYzInKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdlV2ID0gdXY7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogbW9kZWxWaWV3TWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICAgIGZyYWdtZW50U2hhZGVyOiBgXG4gICAgICAgIHVuaWZvcm0gZmxvYXQgdVRpbWU7XG4gICAgICAgIHVuaWZvcm0gdmVjMyB1Q29sb3I7XG4gICAgICAgIHVuaWZvcm0gdmVjMyB1SG90O1xuICAgICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgZmxvYXQgZmxvdyA9IDAuNSArIDAuNSAqIHNpbih2VXYueCAqIDI0LjAgLSB1VGltZSAqIDE4LjApO1xuICAgICAgICAgIHZlYzMgY29sID0gbWl4KHVDb2xvciwgdUhvdCwgMC40NSArIDAuNDUgKiBmbG93KSAqIDEuNDU7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIDAuOTQpO1xuICAgICAgICAgICNpbmNsdWRlIDx0b25lbWFwcGluZ19mcmFnbWVudD5cbiAgICAgICAgICAjaW5jbHVkZSA8Y29sb3JzcGFjZV9mcmFnbWVudD5cbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgICB0aGlzLnN0cmVhbU1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIHRoaXMuc3RyZWFtTWF0KTtcbiAgICB0aGlzLnN0cmVhbU1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3RyZWFtTWVzaC5yZW5kZXJPcmRlciA9IDU7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdHJlYW1NZXNoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBQYXJ0aWNsZXMoKTogdm9pZCB7XG4gICAgY29uc3QgcG9zaXRpb25zID0gbmV3IEZsb2F0MzJBcnJheSh0aGlzLm1heFBhcnRpY2xlcyAqIDMpO1xuICAgIGNvbnN0IGNvbG9ycyA9IG5ldyBGbG9hdDMyQXJyYXkodGhpcy5tYXhQYXJ0aWNsZXMgKiAzKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubWF4UGFydGljbGVzOyBpKyspIHtcbiAgICAgIHBvc2l0aW9uc1tpICogMyArIDFdID0gLTk5OTsgLy8gaGlkZGVuIGJlbG93IGZsb29yXG4gICAgICBjb2xvcnNbaSAqIDNdID0gMTtcbiAgICAgIGNvbG9yc1tpICogMyArIDFdID0gMC43O1xuICAgICAgY29sb3JzW2kgKiAzICsgMl0gPSAwLjI7XG4gICAgfVxuICAgIHRoaXMucGFydGljbGVHZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgICB0aGlzLnBhcnRpY2xlUG9zQXR0ciA9IG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUocG9zaXRpb25zLCAzKTtcbiAgICB0aGlzLnBhcnRpY2xlQ29sQXR0ciA9IG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUoY29sb3JzLCAzKTtcbiAgICB0aGlzLnBhcnRpY2xlR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCB0aGlzLnBhcnRpY2xlUG9zQXR0cik7XG4gICAgdGhpcy5wYXJ0aWNsZUdlby5zZXRBdHRyaWJ1dGUoJ2NvbG9yJywgdGhpcy5wYXJ0aWNsZUNvbEF0dHIpO1xuXG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLlBvaW50c01hdGVyaWFsKHtcbiAgICAgIHNpemU6IDAuMTQsXG4gICAgICB2ZXJ0ZXhDb2xvcnM6IHRydWUsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuOTIsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMucGFydGljbGVQb2ludHMgPSBuZXcgVEhSRUUuUG9pbnRzKHRoaXMucGFydGljbGVHZW8sIG1hdCk7XG4gICAgdGhpcy5wYXJ0aWNsZVBvaW50cy5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5wYXJ0aWNsZVBvaW50cyk7XG4gIH1cblxuICBhc3luYyBsb2FkQXNzZXRzQW5kV2FybXVwKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG5cbiAgICBjb25zdCBba2lsbkdsdGYsIGJlbmNoR2x0ZiwgY3J1Y2libGVHbHRmXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRlci5sb2FkQXN5bmMoJ2Fzc2V0cy9tb2RlbHMva2lsbi5nbGInKSxcbiAgICAgIGxvYWRlci5sb2FkQXN5bmMoJ2Fzc2V0cy9tb2RlbHMvd29ya2JlbmNoLmdsYicpLFxuICAgICAgbG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9jcnVjaWJsZS5nbGInKSxcbiAgICBdKTtcblxuICAgIC8vIDEuIEtpbG4gaW4gYmFja2dyb3VuZC1sZWZ0IGJlaGluZCBjcnVjaWJsZSByZXN0aW5nIHN0YXRpb24gc28gdmVzc2VscyBwb3AgY2xlYW5seSBhZ2FpbnN0IGRhcmsgYnJpY2tcbiAgICBraWxuR2x0Zi5zY2VuZS50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTWVzaCkge1xuICAgICAgICBvYmouY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgIG9iai5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgY29uc3QgbWF0ID0gb2JqLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgICBpZiAobWF0ICYmIG1hdC5uYW1lID09PSAnS2lsbkVtYmVycycpIHtcbiAgICAgICAgICBtYXQuY29sb3Iuc2V0KCcjZmY1NTE0Jyk7XG4gICAgICAgICAgbWF0LmVtaXNzaXZlLnNldCgnI2ZmNWExNicpO1xuICAgICAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDEuNjU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgICBraWxuR2x0Zi5zY2VuZS5yb3RhdGlvbi55ID0gTWF0aC5QSSArIDAuMTY7XG4gICAga2lsbkdsdGYuc2NlbmUuc2NhbGUuc2V0U2NhbGFyKDEuMDYpO1xuICAgIHRoaXMua2lsbkdyb3VwLmFkZChraWxuR2x0Zi5zY2VuZSk7XG4gICAgdGhpcy5raWxuR3JvdXAucG9zaXRpb24uc2V0KC0yLjY1LCAwLCAtNC43KTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmtpbG5Hcm91cCk7XG4gICAgdGhpcy5raWxuTGlnaHQucG9zaXRpb24uc2V0KC0yLjM1LCAxLjksIC0zLjEpO1xuXG4gICAgLy8gMi4gQXJ0aXNhbiBXb3JrYmVuY2ggaW4gZm9yZWdyb3VuZC1jZW50ZXJcbiAgICBiZW5jaEdsdGYuc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy53b3JrYmVuY2hHcm91cC5hZGQoYmVuY2hHbHRmLnNjZW5lKTtcbiAgICB0aGlzLndvcmtiZW5jaEdyb3VwLnBvc2l0aW9uLnNldCgwLCAwLCAwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLndvcmtiZW5jaEdyb3VwKTtcblxuICAgIC8vIDMuIFRpbHRpbmcgQ3J1Y2libGUgbW91bnRlZCBvbiBhIHN1c3BlbnNpb24gcGl2b3RcbiAgICBjcnVjaWJsZUdsdGYuc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICAgIGlmIChvYmoubmFtZSA9PT0gJ01vbHRlblBvb2wnKSB7XG4gICAgICAgICAgdGhpcy5jcnVjaWJsZU1vbHRlbk1hdCA9IG9iai5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgICAgICAgfSBlbHNlIGlmIChvYmoubmFtZSA9PT0gJ0NydWNpYmxlQm9keScgfHwgb2JqLm5hbWUgPT09ICdDcnVjaWJsZVJpbScgfHwgb2JqLm5hbWUgPT09ICdDcnVjaWJsZVNwb3V0Jykge1xuICAgICAgICAgIHRoaXMuY3J1Y2libGVDbGF5TWF0ID0gb2JqLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gICAgLy8gT2Zmc2V0IGNydWNpYmxlIGluc2lkZSBwaXZvdCBzbyB0cnVubmlvbiBjZW50ZXIgKHkgPSAwLjU2KSBpcyBhdCB0aGUgdGlsdCBvcmlnaW5cbiAgICBjcnVjaWJsZUdsdGYuc2NlbmUucG9zaXRpb24uc2V0KDAsIC0wLjU2LCAwKTtcbiAgICB0aGlzLmNydWNpYmxlUGl2b3QuYWRkKGNydWNpYmxlR2x0Zi5zY2VuZSk7XG4gICAgdGhpcy5jcnVjaWJsZVBpdm90LnBvc2l0aW9uLmNvcHkodGhpcy5jcnVjaWJsZVBvcyk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5jcnVjaWJsZVBpdm90KTtcblxuICAgIHRoaXMuYXBwbHlIZWF0VmlzdWFscygpO1xuXG4gICAgLy8gV2FybSB1cCBhbGwgV2ViR0wyIHNoYWRlcnMgKyBFZmZlY3RDb21wb3NlciBwYXNzZXMgYXN5bmNocm9ub3VzbHlcbiAgICBhd2FpdCB3YXJtdXBTaGFkZXJzKHtcbiAgICAgIHJlbmRlcmVyOiB0aGlzLnJlbmRlcmVyLFxuICAgICAgc2NlbmU6IHRoaXMuc2NlbmUsXG4gICAgICBjYW1lcmE6IHRoaXMuY2FtZXJhLFxuICAgICAgY29tcG9zZXI6IHRoaXMuY29tcG9zZXIsXG4gICAgICB0ZXh0dXJlczogdGhpcy5sb2FkZWRUZXh0dXJlcyxcbiAgICB9KTtcbiAgfVxuXG4gIGJ1aWxkT3JkZXJWZXNzZWxzKG9yZGVyOiBPcmRlclNwZWMpOiBHbGFzc1Zlc3NlbDNEW10ge1xuICAgIGZvciAoY29uc3QgdiBvZiB0aGlzLnZlc3NlbHMpIHtcbiAgICAgIHRoaXMudmVzc2VsUm9vdC5yZW1vdmUodi5ncm91cCk7XG4gICAgICB2LmRpc3Bvc2UoKTtcbiAgICB9XG4gICAgdGhpcy52ZXNzZWxzID0gW107XG5cbiAgICAvLyBDb21wdXRlIGEgY29uc2lzdGVudCBzY2FsZSBmYWN0b3IgYWNyb3NzIHRoaXMgb3JkZXIncyBjYW5kaWRhdGVzIHNvIHJlbGF0aXZlIHNpemVzIGFyZSBhY2N1cmF0ZSAmIHJlYWRhYmxlXG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWF4KC4uLm9yZGVyLmNhbmRpZGF0ZXMubWFwKChjKSA9PiBjLnJhZGl1cykpO1xuICAgIGNvbnN0IG1heEggPSBNYXRoLm1heChcbiAgICAgIC4uLm9yZGVyLmNhbmRpZGF0ZXMubWFwKChjKSA9PiAoYy5zaGFwZSA9PT0gJ3NwaGVyZScgPyBjLnJhZGl1cyAqIDIgOiBjLmhlaWdodCkpXG4gICAgKTtcbiAgICBjb25zdCBzY2FsZUJ5UiA9IDAuNzIgLyBNYXRoLm1heCgxLCBtYXhSKTtcbiAgICBjb25zdCBzY2FsZUJ5SCA9IDEuOTUgLyBNYXRoLm1heCgxLCBtYXhIKTtcbiAgICBjb25zdCBzY2FsZUZhY3RvciA9IE1hdGgubWluKHNjYWxlQnlSLCBzY2FsZUJ5SCk7XG5cbiAgICBjb25zdCBjb3VudCA9IG9yZGVyLmNhbmRpZGF0ZXMubGVuZ3RoO1xuICAgIGNvbnN0IHNwYW4gPSBjb3VudCA8PSAzID8gNS4wIDogNi42O1xuXG4gICAgb3JkZXIuY2FuZGlkYXRlcy5mb3JFYWNoKChzcGVjLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHZlc3NlbCA9IG5ldyBHbGFzc1Zlc3NlbDNEKFxuICAgICAgICBzcGVjLFxuICAgICAgICBpZHgsXG4gICAgICAgIHNjYWxlRmFjdG9yLFxuICAgICAgICBvcmRlci50YXJnZXRGaWxsUmF0aW8sXG4gICAgICAgIHRoaXMuc2hhcmVkVmVzc2VsTWF0c1xuICAgICAgKTtcbiAgICAgIGNvbnN0IHQgPSBjb3VudCA9PT0gMSA/IDAuNSA6IGlkeCAvIChjb3VudCAtIDEpO1xuICAgICAgY29uc3QgeCA9IC1zcGFuICogMC41ICsgdCAqIHNwYW47XG4gICAgICB2ZXNzZWwuZ3JvdXAucG9zaXRpb24uc2V0KHgsIFdPUktCRU5DSF9UT1BfWSwgMC4xNSk7XG4gICAgICB0aGlzLnZlc3NlbFJvb3QuYWRkKHZlc3NlbC5ncm91cCk7XG4gICAgICB0aGlzLnZlc3NlbHMucHVzaCh2ZXNzZWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXR1cm5DcnVjaWJsZUhvbWUoKTtcbiAgICByZXR1cm4gdGhpcy52ZXNzZWxzO1xuICB9XG5cbiAgZ2V0VmVzc2VscygpOiBHbGFzc1Zlc3NlbDNEW10ge1xuICAgIHJldHVybiB0aGlzLnZlc3NlbHM7XG4gIH1cblxuICBnZXRIaXRNZXNoZXMoKTogVEhSRUUuT2JqZWN0M0RbXSB7XG4gICAgcmV0dXJuIHRoaXMudmVzc2Vscy5tYXAoKHYpID0+IHYuaGl0TWVzaCk7XG4gIH1cblxuICBzZXRIZWF0KGhlYXQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaGVhdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGhlYXQpKTtcbiAgICB0aGlzLmFwcGx5SGVhdFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlIZWF0VmlzdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBjb2wgPSBzYW1wbGVIZWF0Q29sb3IodGhpcy5oZWF0KTtcbiAgICBpZiAodGhpcy5jcnVjaWJsZU1vbHRlbk1hdCkge1xuICAgICAgdGhpcy5jcnVjaWJsZU1vbHRlbk1hdC5jb2xvci5jb3B5KGNvbCk7XG4gICAgICB0aGlzLmNydWNpYmxlTW9sdGVuTWF0LmVtaXNzaXZlLmNvcHkoY29sKTtcbiAgICAgIHRoaXMuY3J1Y2libGVNb2x0ZW5NYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAxLjQgKyB0aGlzLmhlYXQgKiAxLjk7XG4gICAgfVxuICAgIGlmICh0aGlzLmNydWNpYmxlQ2xheU1hdCkge1xuICAgICAgdGhpcy5jcnVjaWJsZUNsYXlNYXQuZW1pc3NpdmUuY29weShjb2wpO1xuICAgICAgdGhpcy5jcnVjaWJsZUNsYXlNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwLjA4ICsgdGhpcy5oZWF0ICogMC4zMjtcbiAgICB9XG4gICAgdGhpcy5jcnVjaWJsZUxpZ2h0LmNvbG9yLmNvcHkoY29sKTtcbiAgICB0aGlzLmNydWNpYmxlTGlnaHQuaW50ZW5zaXR5ID0gNS41ICsgdGhpcy5oZWF0ICogNi41O1xuICB9XG5cbiAgcmV0dXJuQ3J1Y2libGVIb21lKCk6IHZvaWQge1xuICAgIHRoaXMuY3J1Y2libGVUYXJnZXRQb3Muc2V0KC00LjAsIDMuNTUsIC0wLjEpO1xuICAgIHRoaXMuY3J1Y2libGVUYXJnZXRUaWx0ID0gMDtcbiAgICB0aGlzLnNldFN0cmVhbUFjdGl2ZShmYWxzZSk7XG4gIH1cblxuICBtb3ZlQ3J1Y2libGVUb1Zlc3NlbCh2ZXNzZWw6IEdsYXNzVmVzc2VsM0QpOiB2b2lkIHtcbiAgICBjb25zdCBtb3V0aCA9IHZlc3NlbC5nZXRXb3JsZE1vdXRoUG9zaXRpb24oKTtcbiAgICAvLyBQb3NpdGlvbiBzcG91dCAoK1ggc2lkZSBvZiBjcnVjaWJsZSkgcmlnaHQgYWJvdmUgdGhlIHZlc3NlbCBtb3V0aFxuICAgIHRoaXMuY3J1Y2libGVUYXJnZXRQb3Muc2V0KG1vdXRoLnggLSAwLjg1LCBtb3V0aC55ICsgMC45NSwgbW91dGgueik7XG4gICAgdGhpcy5jcnVjaWJsZVRhcmdldFRpbHQgPSAwO1xuICB9XG5cbiAgc2V0Q3J1Y2libGVUaWx0KHJhZGlhbnM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY3J1Y2libGVUYXJnZXRUaWx0ID0gcmFkaWFucztcbiAgfVxuXG4gIHNldFN0cmVhbUFjdGl2ZShhY3RpdmU6IGJvb2xlYW4sIHZlc3NlbD86IEdsYXNzVmVzc2VsM0QpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVhbUFjdGl2ZSA9IGFjdGl2ZTtcbiAgICB0aGlzLnN0cmVhbU1lc2gudmlzaWJsZSA9IGFjdGl2ZTtcbiAgICBpZiAoYWN0aXZlICYmIHZlc3NlbCkge1xuICAgICAgY29uc3Qgc3BvdXRMb2NhbCA9IG5ldyBUSFJFRS5WZWN0b3IzKDAuNzYsIDAuMjgsIDApO1xuICAgICAgY29uc3Qgc3RhcnQgPSB0aGlzLmNydWNpYmxlUGl2b3QubG9jYWxUb1dvcmxkKHNwb3V0TG9jYWwpO1xuICAgICAgY29uc3QgbW91dGggPSB2ZXNzZWwuZ2V0V29ybGRNb3V0aFBvc2l0aW9uKCk7XG4gICAgICBjb25zdCBlbmQgPSBuZXcgVEhSRUUuVmVjdG9yMyhtb3V0aC54LCBNYXRoLm1heChXT1JLQkVOQ0hfVE9QX1kgKyAwLjI1LCBtb3V0aC55IC0gMC4xNSksIG1vdXRoLnopO1xuICAgICAgY29uc3QgbWlkID0gbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICAgIChzdGFydC54ICsgZW5kLngpICogMC41ICsgMC4xMixcbiAgICAgICAgc3RhcnQueSAtIDAuMTgsXG4gICAgICAgIChzdGFydC56ICsgZW5kLnopICogMC41XG4gICAgICApO1xuICAgICAgY29uc3QgY3VydmUgPSBuZXcgVEhSRUUuUXVhZHJhdGljQmV6aWVyQ3VydmUzKHN0YXJ0LCBtaWQsIGVuZCk7XG4gICAgICB0aGlzLnN0cmVhbU1lc2guZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgdGhpcy5zdHJlYW1NZXNoLmdlb21ldHJ5ID0gbmV3IFRIUkVFLlR1YmVHZW9tZXRyeShjdXJ2ZSwgMTgsIDAuMDUyLCA4LCBmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgLyoqIFNwYXduIGEgZ2xvd2luZyBtb2x0ZW4gZ2xhemUgcHVkZGxlIG9uIHRoZSB3b3Jrc2hvcCBmbG9vciBiZW5lYXRoIGFuIG92ZXJmbG93aW5nIHZlc3NlbCAqL1xuICBzcGF3bk92ZXJmbG93UHVkZGxlKHZlc3NlbDogR2xhc3NWZXNzZWwzRCk6IHZvaWQge1xuICAgIGNvbnN0IHdvcmxkUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICB2ZXNzZWwuZ3JvdXAuZ2V0V29ybGRQb3NpdGlvbih3b3JsZFBvcyk7XG5cbiAgICBjb25zdCBwdWRkbGVNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVUaW1lOiB7IHZhbHVlOiAwIH0sXG4gICAgICAgIHVDb29saW5nOiB7IHZhbHVlOiAwIH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1Q29vbGluZztcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZlYzIgcCA9ICh2VXYgLSAwLjUpICogMi4wO1xuICAgICAgICAgIGZsb2F0IGFuZ2xlID0gYXRhbihwLnksIHAueCk7XG4gICAgICAgICAgZmxvYXQgd29iYmxlID0gMC4xMiAqIHNpbihhbmdsZSAqIDQuMCArIDEuMikgKyAwLjA4ICogY29zKGFuZ2xlICogNy4wIC0gMC44KTtcbiAgICAgICAgICBmbG9hdCByID0gbGVuZ3RoKHApICsgd29iYmxlO1xuICAgICAgICAgIGZsb2F0IG1hc2sgPSAxLjAgLSBzbW9vdGhzdGVwKDAuNTgsIDAuOTYsIHIpO1xuICAgICAgICAgIGlmIChtYXNrIDwgMC4wMikgZGlzY2FyZDtcblxuICAgICAgICAgIGZsb2F0IGNvcmUgPSAxLjAgLSBzbW9vdGhzdGVwKDAuMCwgMC42NSwgcik7XG4gICAgICAgICAgZmxvYXQgc2hpbW1lciA9IDAuNSArIDAuNSAqIHNpbihyICogMTAuMCAtIHVUaW1lICogMi44KTtcbiAgICAgICAgICB2ZWMzIGhvdENvbCA9IG1peCh2ZWMzKDAuOTUsIDAuMzQsIDAuMDYpLCB2ZWMzKDEuNTUsIDAuOTIsIDAuMjIpLCBjb3JlICogMC43ICsgc2hpbW1lciAqIDAuMyk7XG4gICAgICAgICAgdmVjMyBjb29sQ29sID0gdmVjMygwLjQ1LCAwLjE2LCAwLjA2KTtcbiAgICAgICAgICB2ZWMzIGNvbCA9IG1peChob3RDb2wsIGNvb2xDb2wsIHVDb29saW5nICogMC41NSk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIG1hc2sgKiAwLjg4KTtcbiAgICAgICAgICAjaW5jbHVkZSA8dG9uZW1hcHBpbmdfZnJhZ21lbnQ+XG4gICAgICAgICAgI2luY2x1ZGUgPGNvbG9yc3BhY2VfZnJhZ21lbnQ+XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG5cbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgyLjEsIDEuNzUpO1xuICAgIGdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgcHVkZGxlTWF0KTtcbiAgICBjb25zdCBqaXR0ZXJYID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40NTtcbiAgICBtZXNoLnBvc2l0aW9uLnNldCh3b3JsZFBvcy54ICsgaml0dGVyWCwgMC4wMiArIHRoaXMucHVkZGxlcy5sZW5ndGggKiAwLjAwMiwgMS45NSArIE1hdGgucmFuZG9tKCkgKiAwLjU1KTtcbiAgICBtZXNoLnNjYWxlLnNldFNjYWxhcigwLjE1KTtcbiAgICB0aGlzLnB1ZGRsZUdyb3VwLmFkZChtZXNoKTtcblxuICAgIHRoaXMucHVkZGxlcy5wdXNoKHtcbiAgICAgIG1lc2gsXG4gICAgICBtYXQ6IHB1ZGRsZU1hdCxcbiAgICAgIHRhcmdldFNjYWxlOiAwLjk1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICBzY2FsZTogMC4xNSxcbiAgICAgIGNvb2xpbmc6IDAsXG4gICAgfSk7XG5cbiAgICAvLyBLZWVwIG1heCA2IHB1ZGRsZXMgb24gZmxvb3JcbiAgICBpZiAodGhpcy5wdWRkbGVzLmxlbmd0aCA+IDYpIHtcbiAgICAgIGNvbnN0IG9sZGVzdCA9IHRoaXMucHVkZGxlcy5zaGlmdCgpITtcbiAgICAgIHRoaXMucHVkZGxlR3JvdXAucmVtb3ZlKG9sZGVzdC5tZXNoKTtcbiAgICAgIG9sZGVzdC5tZXNoLmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAgIG9sZGVzdC5tYXQuZGlzcG9zZSgpO1xuICAgIH1cblxuICAgIHRoaXMudHJpZ2dlclNoYWtlKDAuMjgsIDAuMTQpO1xuICAgIHRoaXMuc3Bhd25CdXJzdChuZXcgVEhSRUUuVmVjdG9yMyh3b3JsZFBvcy54LCBXT1JLQkVOQ0hfVE9QX1kgKyB2ZXNzZWwudmlzdWFsSGVpZ2h0LCB3b3JsZFBvcy56KSwgMzQsICcjZmY1ZTI0JywgMi40KTtcbiAgfVxuXG4gIGNsZWFyUHVkZGxlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wdWRkbGVzKSB7XG4gICAgICB0aGlzLnB1ZGRsZUdyb3VwLnJlbW92ZShwLm1lc2gpO1xuICAgICAgcC5tZXNoLmdlb21ldHJ5LmRpc3Bvc2UoKTtcbiAgICAgIHAubWF0LmRpc3Bvc2UoKTtcbiAgICB9XG4gICAgdGhpcy5wdWRkbGVzID0gW107XG4gIH1cblxuICBzcGF3bkNlbGVicmF0aW9uQnVyc3QodmVzc2VsOiBHbGFzc1Zlc3NlbDNEKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdmVzc2VsLmdldFdvcmxkTW91dGhQb3NpdGlvbigpO1xuICAgIHRoaXMuc3Bhd25CdXJzdChwb3MsIDUyLCAnI2ZmZTA3ZCcsIDMuMik7XG4gICAgdGhpcy5hY2NlbnRMaWdodC5wb3NpdGlvbi5zZXQocG9zLngsIHBvcy55ICsgMC42LCBwb3MueiArIDAuNSk7XG4gICAgdGhpcy5hY2NlbnRMaWdodC5jb2xvci5zZXQoJyNmZmQ5N2EnKTtcbiAgICB0aGlzLmFjY2VudExpZ2h0LmludGVuc2l0eSA9IDE0LjA7XG4gIH1cblxuICBzcGF3blBvdXJTcGFya3ModmVzc2VsOiBHbGFzc1Zlc3NlbDNEKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdmVzc2VsLmdldFdvcmxkTW91dGhQb3NpdGlvbigpO1xuICAgIHRoaXMuc3Bhd25CdXJzdChwb3MsIDIsICcjZmZiZTRkJywgMS40KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdChvcmlnaW46IFRIUkVFLlZlY3RvcjMsIGNvdW50OiBudW1iZXIsIGhleENvbG9yOiBzdHJpbmcsIHNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlQ29sID0gbmV3IFRIUkVFLkNvbG9yKGhleENvbG9yKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGlmICh0aGlzLnBhcnRpY2xlcy5sZW5ndGggPj0gdGhpcy5tYXhQYXJ0aWNsZXMpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc2hpZnQoKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gKDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC44NSkgKiBzcGVlZDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBwb3M6IG9yaWdpbi5jbG9uZSgpLmFkZChcbiAgICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMygoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1LCAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjE1LCAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI1KVxuICAgICAgICApLFxuICAgICAgICB2ZWw6IG5ldyBUSFJFRS5WZWN0b3IzKE1hdGguY29zKGFuZ2xlKSAqIHNwZCwgMC45ICsgTWF0aC5yYW5kb20oKSAqIHNwZWVkICogMC45LCBNYXRoLnNpbihhbmdsZSkgKiBzcGQpLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNzUsXG4gICAgICAgIHNpemU6IDAuMTQsXG4gICAgICAgIGNvbG9yOiBiYXNlQ29sLmNsb25lKCkub2Zmc2V0SFNMKChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDQsIDAsIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMTUpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlclNoYWtlKGR1cmF0aW9uOiBudW1iZXIsIGludGVuc2l0eTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zaGFrZVRpbWUgPSBNYXRoLm1heCh0aGlzLnNoYWtlVGltZSwgZHVyYXRpb24pO1xuICAgIHRoaXMuc2hha2VJbnRlbnNpdHkgPSBNYXRoLm1heCh0aGlzLnNoYWtlSW50ZW5zaXR5LCBpbnRlbnNpdHkpO1xuICB9XG5cbiAgaXNDcnVjaWJsZUF0VGFyZ2V0KCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmNydWNpYmxlUG9zLmRpc3RhbmNlVG8odGhpcy5jcnVjaWJsZVRhcmdldFBvcykgPCAwLjA4O1xuICB9XG5cbiAgZ2V0Q3J1Y2libGVQb3NpdGlvbigpOiBUSFJFRS5WZWN0b3IzIHtcbiAgICByZXR1cm4gdGhpcy5jcnVjaWJsZVBvcztcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyLCBhY3RpdmVWZXNzZWw/OiBHbGFzc1Zlc3NlbDNEKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgLy8gU3VidGxlIGtpbG4gZmlyZSBmbGlja2VyXG4gICAgdGhpcy5raWxuTGlnaHQuaW50ZW5zaXR5ID0gMTMuNSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDcuMykgKiAxLjYgKyBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAxMy4xKSAqIDAuODtcblxuICAgIC8vIEZhZGUgY2VsZWJyYXRvcnkgYWNjZW50IGxpZ2h0IHNtb290aGx5XG4gICAgaWYgKHRoaXMuYWNjZW50TGlnaHQuaW50ZW5zaXR5ID4gMC4wMSkge1xuICAgICAgdGhpcy5hY2NlbnRMaWdodC5pbnRlbnNpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmFjY2VudExpZ2h0LmludGVuc2l0eSAtIGR0ICogMTEuMCk7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGNydWNpYmxlIHRyYXZlbCAmIHRpbHRcbiAgICBjb25zdCBtb3ZlTGVycCA9IDEgLSBNYXRoLmV4cCgtNy41ICogZHQpO1xuICAgIHRoaXMuY3J1Y2libGVQb3MubGVycCh0aGlzLmNydWNpYmxlVGFyZ2V0UG9zLCBtb3ZlTGVycCk7XG4gICAgdGhpcy5jcnVjaWJsZVRpbHQgKz0gKHRoaXMuY3J1Y2libGVUYXJnZXRUaWx0IC0gdGhpcy5jcnVjaWJsZVRpbHQpICogKDEgLSBNYXRoLmV4cCgtOC41ICogZHQpKTtcblxuICAgIHRoaXMuY3J1Y2libGVQaXZvdC5wb3NpdGlvbi5jb3B5KHRoaXMuY3J1Y2libGVQb3MpO1xuICAgIC8vIEdlbnRsZSBmbG9hdGluZyBob3ZlciBib2Igd2hlbiBpZGxlXG4gICAgaWYgKE1hdGguYWJzKHRoaXMuY3J1Y2libGVUYXJnZXRUaWx0KSA8IDAuMDUpIHtcbiAgICAgIHRoaXMuY3J1Y2libGVQaXZvdC5wb3NpdGlvbi55ICs9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMikgKiAwLjAzNTtcbiAgICB9XG4gICAgdGhpcy5jcnVjaWJsZVBpdm90LnJvdGF0aW9uLnogPSAtdGhpcy5jcnVjaWJsZVRpbHQ7XG4gICAgdGhpcy5jcnVjaWJsZUxpZ2h0LnBvc2l0aW9uLmNvcHkodGhpcy5jcnVjaWJsZVBpdm90LnBvc2l0aW9uKS5hZGQobmV3IFRIUkVFLlZlY3RvcjMoMCwgMC4zNSwgMC4zKSk7XG5cbiAgICAvLyBVcGRhdGUgc3RyZWFtIHNoYWRlciAmIGdlb21ldHJ5IGlmIHBvdXJpbmdcbiAgICBpZiAodGhpcy5zdHJlYW1BY3RpdmUgJiYgYWN0aXZlVmVzc2VsKSB7XG4gICAgICB0aGlzLnN0cmVhbU1hdC51bmlmb3Jtcy51VGltZS52YWx1ZSA9IHRoaXMuZWxhcHNlZDtcbiAgICAgIHRoaXMuc2V0U3RyZWFtQWN0aXZlKHRydWUsIGFjdGl2ZVZlc3NlbCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHZlc3NlbHNcbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy52ZXNzZWxzKSB7XG4gICAgICB2LnVwZGF0ZShkdCwgdGhpcy5lbGFwc2VkLCB0aGlzLmhlYXQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9vciBwdWRkbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHVkZGxlcykge1xuICAgICAgcC5zY2FsZSArPSAocC50YXJnZXRTY2FsZSAtIHAuc2NhbGUpICogKDEgLSBNYXRoLmV4cCgtNC41ICogZHQpKTtcbiAgICAgIHAubWVzaC5zY2FsZS5zZXQocC5zY2FsZSwgMSwgcC5zY2FsZSk7XG4gICAgICBwLmNvb2xpbmcgPSBNYXRoLm1pbigxLCBwLmNvb2xpbmcgKyBkdCAqIDAuMDgpO1xuICAgICAgcC5tYXQudW5pZm9ybXMudVRpbWUudmFsdWUgPSB0aGlzLmVsYXBzZWQ7XG4gICAgICBwLm1hdC51bmlmb3Jtcy51Q29vbGluZy52YWx1ZSA9IHAuY29vbGluZztcbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IGtpbG4gZW1iZXJzXG4gICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkdCAqIDcuNSAmJiB0aGlzLnBhcnRpY2xlcy5sZW5ndGggPCB0aGlzLm1heFBhcnRpY2xlcyAtIDQwKSB7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgcG9zOiBuZXcgVEhSRUUuVmVjdG9yMygtMi41NSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEuNCwgMS4zICsgTWF0aC5yYW5kb20oKSAqIDAuNCwgLTMuNSksXG4gICAgICAgIHZlbDogbmV3IFRIUkVFLlZlY3RvcjMoKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zLCAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsIDAuMjUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSksXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDEuNiArIE1hdGgucmFuZG9tKCkgKiAxLjQsXG4gICAgICAgIHNpemU6IDAuMSxcbiAgICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2ZmOGMzMicpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU3RlcCBwYXJ0aWNsZXNcbiAgICBjb25zdCBwb3NBcnIgPSB0aGlzLnBhcnRpY2xlUG9zQXR0ci5hcnJheSBhcyBGbG9hdDMyQXJyYXk7XG4gICAgY29uc3QgY29sQXJyID0gdGhpcy5wYXJ0aWNsZUNvbEF0dHIuYXJyYXkgYXMgRmxvYXQzMkFycmF5O1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAudmVsLnkgLT0gMi40ICogZHQ7XG4gICAgICBwLnBvcy5hZGRTY2FsZWRWZWN0b3IocC52ZWwsIGR0KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubWF4UGFydGljbGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIGlmIChwKSB7XG4gICAgICAgIGNvbnN0IGZhZGUgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgICBwb3NBcnJbaSAqIDNdID0gcC5wb3MueDtcbiAgICAgICAgcG9zQXJyW2kgKiAzICsgMV0gPSBwLnBvcy55O1xuICAgICAgICBwb3NBcnJbaSAqIDMgKyAyXSA9IHAucG9zLno7XG4gICAgICAgIGNvbEFycltpICogM10gPSBwLmNvbG9yLnIgKiBmYWRlO1xuICAgICAgICBjb2xBcnJbaSAqIDMgKyAxXSA9IHAuY29sb3IuZyAqIGZhZGU7XG4gICAgICAgIGNvbEFycltpICogMyArIDJdID0gcC5jb2xvci5iICogZmFkZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBvc0FycltpICogMyArIDFdID0gLTk5OTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5wYXJ0aWNsZVBvc0F0dHIubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMucGFydGljbGVDb2xBdHRyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuICAgIC8vIEdlbnRsZSBpc29tZXRyaWMgY2FtZXJhIGJyZWF0aGluZyArIGltcGFjdCBzaGFrZVxuICAgIGNvbnN0IGNhbVBvcyA9IHRoaXMuYmFzZUNhbVBvcy5jbG9uZSgpO1xuICAgIGNhbVBvcy54ICs9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDAuMzUpICogMC4xODtcbiAgICBjYW1Qb3MueSArPSBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAwLjI4KSAqIDAuMDg7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWUgPSBNYXRoLm1heCgwLCB0aGlzLnNoYWtlVGltZSAtIGR0KTtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNoYWtlSW50ZW5zaXR5ICogKHRoaXMuc2hha2VUaW1lIC8gMC4yOCk7XG4gICAgICBjYW1Qb3MueCArPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBzO1xuICAgICAgY2FtUG9zLnkgKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogcztcbiAgICB9XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weShjYW1Qb3MpO1xuICAgIHRoaXMuY2FtZXJhLmxvb2tBdCh0aGlzLmNhbUxvb2tUYXJnZXQpO1xuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMuY29tcG9zZXIucmVuZGVyKCk7XG4gIH1cblxuICBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICBjb25zdCBhc3BlY3QgPSB3IC8gaDtcblxuICAgIC8vIEFkanVzdCBpc29tZXRyaWMgZnJhbWluZyBzbW9vdGhseSBmb3IgbmFycm93L3BvcnRyYWl0IHZpZXdwb3J0cyBzbyBhbGwgNCB2ZXNzZWxzIHN0YXkgZnJhbWVkXG4gICAgaWYgKGFzcGVjdCA8IDEuMCkge1xuICAgICAgdGhpcy5jYW1lcmEuZm92ID0gNDY7XG4gICAgICB0aGlzLmJhc2VDYW1Qb3Muc2V0KDAsIDkuMiwgMTMuOCk7XG4gICAgfSBlbHNlIGlmIChhc3BlY3QgPCAxLjM1KSB7XG4gICAgICB0aGlzLmNhbWVyYS5mb3YgPSAzODtcbiAgICAgIHRoaXMuYmFzZUNhbVBvcy5zZXQoMCwgOC4wLCAxMi4yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYW1lcmEuZm92ID0gMzQ7XG4gICAgICB0aGlzLmJhc2VDYW1Qb3Muc2V0KDAsIDcuNiwgMTEuNCk7XG4gICAgfVxuXG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gYXNwZWN0O1xuICAgIHRoaXMuY2FtZXJhLnVwZGF0ZVByb2plY3Rpb25NYXRyaXgoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICAgIHRoaXMuY29tcG9zZXIuc2V0U2l6ZSh3LCBoKTtcbiAgICB0aGlzLmJsb29tUGFzcy5zZXRTaXplKE1hdGgubWF4KDEsIE1hdGguZmxvb3IodyAvIDIpKSwgTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihoIC8gMikpKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMudmVzc2Vscykgdi5kaXNwb3NlKCk7XG4gICAgdGhpcy5jbGVhclB1ZGRsZXMoKTtcbiAgICB0aGlzLnJlbmRlcmVyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgIi8qKiBAaW1wb3J0IHsgTWF0cml4NCB9IGZyb20gJ3RocmVlJyAqL1xuaW1wb3J0IHsgQm94MyB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEJZVEVTX1BFUl9OT0RFLCBVSU5UMzJfUEVSX05PREUsIERFRkFVTFRfT1BUSU9OUywgRkxPQVQzMl9FUFNJTE9OIH0gZnJvbSAnLi9Db25zdGFudHMuanMnO1xuaW1wb3J0IHsgYXJyYXlUb0JveCB9IGZyb20gJy4uL3V0aWxzL0FycmF5Qm94VXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IElTX0xFQUYsIExFRlRfTk9ERSwgUklHSFRfTk9ERSwgQ09VTlQsIE9GRlNFVCB9IGZyb20gJy4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IGJ1aWxkUGFja2VkVHJlZSB9IGZyb20gJy4vYnVpbGQvYnVpbGRUcmVlLmpzJztcbmltcG9ydCB7IHNoYXBlY2FzdCBhcyBzaGFwZWNhc3RGdW5jIH0gZnJvbSAnLi9jYXN0L3NoYXBlY2FzdC5qcyc7XG5pbXBvcnQgeyBidmhjYXN0IH0gZnJvbSAnLi9jYXN0L2J2aGNhc3QuanMnO1xuaW1wb3J0IHsgQlZIVHJhdmVyc2FsSGVscGVyIH0gZnJvbSAnLi9CVkhUcmF2ZXJzYWxIZWxwZXIuanMnO1xuXG5jb25zdCBfdGVtcEJveCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQm94MygpO1xuY29uc3QgX3RlbXBCdWZmZXIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggNiApO1xuXG4vKipcbiAqIEBjYWxsYmFjayBCb3VuZHNUcmF2ZXJzZU9yZGVyQ2FsbGJhY2tcbiAqIEBwYXJhbSB7Qm94M30gYm94XG4gKiBAcmV0dXJucyB7bnVtYmVyfVxuICovXG5cbi8qKlxuICogQGNhbGxiYWNrIEludGVyc2VjdHNCb3VuZHNDYWxsYmFja1xuICogQHBhcmFtIHtCb3gzfSBib3hcbiAqIEBwYXJhbSB7Ym9vbGVhbn0gaXNMZWFmXG4gKiBAcGFyYW0ge251bWJlcnx1bmRlZmluZWR9IHNjb3JlXG4gKiBAcGFyYW0ge251bWJlcn0gZGVwdGhcbiAqIEBwYXJhbSB7bnVtYmVyfSBub2RlSW5kZXhcbiAqIEByZXR1cm5zIHtudW1iZXJ9XG4gKi9cblxuLyoqXG4gKiBAY2FsbGJhY2sgSW50ZXJzZWN0c1JhbmdlQ2FsbGJhY2tcbiAqIEBwYXJhbSB7bnVtYmVyfSBvZmZzZXRcbiAqIEBwYXJhbSB7bnVtYmVyfSBjb3VudFxuICogQHBhcmFtIHtib29sZWFufSBjb250YWluZWRcbiAqIEBwYXJhbSB7bnVtYmVyfSBkZXB0aFxuICogQHBhcmFtIHtudW1iZXJ9IG5vZGVJbmRleFxuICogQHBhcmFtIHtCb3gzfSBib3hcbiAqIEByZXR1cm5zIHtib29sZWFufVxuICovXG5cbi8qKlxuICogQGNhbGxiYWNrIEludGVyc2VjdHNSYW5nZXNDYWxsYmFja1xuICogQHBhcmFtIHtudW1iZXJ9IG9mZnNldDFcbiAqIEBwYXJhbSB7bnVtYmVyfSBjb3VudDFcbiAqIEBwYXJhbSB7bnVtYmVyfSBvZmZzZXQyXG4gKiBAcGFyYW0ge251bWJlcn0gY291bnQyXG4gKiBAcGFyYW0ge251bWJlcn0gZGVwdGgxXG4gKiBAcGFyYW0ge251bWJlcn0gbm9kZUluZGV4MVxuICogQHBhcmFtIHtudW1iZXJ9IGRlcHRoMlxuICogQHBhcmFtIHtudW1iZXJ9IG5vZGVJbmRleDJcbiAqIEByZXR1cm5zIHtib29sZWFufVxuICovXG5cbi8qKlxuICogQWJzdHJhY3QgYmFzZSBjbGFzcyBmb3IgQlZIIGltcGxlbWVudGF0aW9ucy4gUHJvdmlkZXMgY29yZSB0cmVlIHRyYXZlcnNhbCBhbmQgc3BhdGlhbCBxdWVyeVxuICogbWV0aG9kcy4gU3ViY2xhc3NlcyBpbXBsZW1lbnQgcHJpbWl0aXZlLXNwZWNpZmljIGxvZ2ljIGJ5IG92ZXJyaWRpbmcgYHdyaXRlUHJpbWl0aXZlQm91bmRzYFxuICogYW5kIHJlbGF0ZWQgaW50ZXJuYWwgbWV0aG9kcy5cbiAqL1xuZXhwb3J0IGNsYXNzIEJWSCB7XG5cblx0Y29uc3RydWN0b3IoKSB7XG5cblx0XHR0aGlzLl9yb290cyA9IG51bGw7XG5cdFx0dGhpcy5wcmltaXRpdmVCdWZmZXIgPSBudWxsO1xuXHRcdHRoaXMucHJpbWl0aXZlQnVmZmVyU3RyaWRlID0gbnVsbDtcblxuXHR9XG5cblx0aW5pdCggb3B0aW9ucyApIHtcblxuXHRcdG9wdGlvbnMgPSB7XG5cdFx0XHQuLi5ERUZBVUxUX09QVElPTlMsXG5cdFx0XHQuLi5vcHRpb25zLFxuXHRcdH07XG5cblx0XHRpZiAoICdtYXhMZWFmU2l6ZScgaW4gb3B0aW9ucyApIHtcblxuXHRcdFx0Y29uc29sZS53YXJuKCAnQlZIOiBcIm1heExlYWZTaXplXCIgb3B0aW9uIGhhcyBiZWVuIGRlcHJlY2F0ZWQuIFVzZSBcInRhcmdldExlYWZTaXplXCIsIGluc3RlYWQuJyApO1xuXHRcdFx0b3B0aW9ucyA9IHtcblx0XHRcdFx0Li4ub3B0aW9ucyxcblx0XHRcdFx0dGFyZ2V0TGVhZlNpemU6IG9wdGlvbnMubWF4TGVhZlNpemUsXG5cdFx0XHR9O1xuXG5cdFx0fVxuXG5cdFx0YnVpbGRQYWNrZWRUcmVlKCB0aGlzLCBvcHRpb25zICk7XG5cblx0fVxuXG5cdGdldFJvb3RSYW5nZXMoIC8qIHJhbmdlICovICkge1xuXG5cdFx0Ly8gVE9ETzogY2FuIHdlIGF2b2lkIHBhc3NpbmcgcmFuZ2UgaW4gaGVyZT9cblx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkg6IGdldFJvb3RSYW5nZXMoKSBub3QgaW1wbGVtZW50ZWQnICk7XG5cblx0fVxuXG5cdC8vIHdyaXRlIHRoZSBpLXRoIHByaW1pdGl2ZSBib3VuZHMgaW4gYSA2LXZhbHVlIG1pbiAvIG1heCBmb3JtYXQgdG8gdGhlIGJ1ZmZlclxuXHQvLyBzdGFydGluZyBhdCB0aGUgZ2l2ZW4gXCJ3cml0ZU9mZnNldFwiXG5cdHdyaXRlUHJpbWl0aXZlQm91bmRzKCAvKiBpLCBidWZmZXIsIHdyaXRlT2Zmc2V0ICovICkge1xuXG5cdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIOiB3cml0ZVByaW1pdGl2ZUJvdW5kcygpIG5vdCBpbXBsZW1lbnRlZCcgKTtcblxuXHR9XG5cblx0Ly8gd3JpdGVzIHRoZSB1bmlvbiBib3VuZHMgb2YgYWxsIHByaW1pdGl2ZXMgaW4gdGhlIGdpdmVuIHJhbmdlIGluIGEgbWluIC8gbWF4IGZvcm1hdFxuXHQvLyB0byB0aGUgYnVmZmVyXG5cdHdyaXRlUHJpbWl0aXZlUmFuZ2VCb3VuZHMoIG9mZnNldCwgY291bnQsIHRhcmdldEJ1ZmZlciwgYmFzZUluZGV4ICkge1xuXG5cdFx0Ly8gSW5pdGlhbGl6ZSBib3VuZHNcblx0XHRsZXQgbWluWCA9IEluZmluaXR5O1xuXHRcdGxldCBtaW5ZID0gSW5maW5pdHk7XG5cdFx0bGV0IG1pblogPSBJbmZpbml0eTtcblx0XHRsZXQgbWF4WCA9IC0gSW5maW5pdHk7XG5cdFx0bGV0IG1heFkgPSAtIEluZmluaXR5O1xuXHRcdGxldCBtYXhaID0gLSBJbmZpbml0eTtcblxuXHRcdC8vIGNvbXB1dGUgdW5pb24gb2YgYWxsIGJvdW5kc1xuXHRcdGZvciAoIGxldCBpID0gb2Zmc2V0LCBlbmQgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGVuZDsgaSArKyApIHtcblxuXHRcdFx0dGhpcy53cml0ZVByaW1pdGl2ZUJvdW5kcyggaSwgX3RlbXBCdWZmZXIsIDAgKTtcblxuXHRcdFx0Ly8gY29tcHV0ZSB1bmlvblxuXHRcdFx0Y29uc3QgWyBseCwgbHksIGx6LCByeCwgcnksIHJ6IF0gPSBfdGVtcEJ1ZmZlcjtcblx0XHRcdGlmICggbHggPCBtaW5YICkgbWluWCA9IGx4O1xuXHRcdFx0aWYgKCByeCA+IG1heFggKSBtYXhYID0gcng7XG5cdFx0XHRpZiAoIGx5IDwgbWluWSApIG1pblkgPSBseTtcblx0XHRcdGlmICggcnkgPiBtYXhZICkgbWF4WSA9IHJ5O1xuXHRcdFx0aWYgKCBseiA8IG1pblogKSBtaW5aID0gbHo7XG5cdFx0XHRpZiAoIHJ6ID4gbWF4WiApIG1heFogPSByejtcblxuXHRcdH1cblxuXHRcdC8vIHdyaXRlIGJvdW5kc1xuXHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgMCBdID0gbWluWDtcblx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDEgXSA9IG1pblk7XG5cdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyAyIF0gPSBtaW5aO1xuXHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgMyBdID0gbWF4WDtcblx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDQgXSA9IG1heFk7XG5cdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyA1IF0gPSBtYXhaO1xuXG5cdFx0cmV0dXJuIHRhcmdldEJ1ZmZlcjtcblxuXHR9XG5cblx0Y29tcHV0ZVByaW1pdGl2ZUJvdW5kcyggb2Zmc2V0LCBjb3VudCwgdGFyZ2V0QnVmZmVyICkge1xuXG5cdFx0Y29uc3QgYm91bmRzT2Zmc2V0ID0gdGFyZ2V0QnVmZmVyLm9mZnNldCB8fCAwO1xuXHRcdGZvciAoIGxldCBpID0gb2Zmc2V0LCBlbmQgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGVuZDsgaSArKyApIHtcblxuXHRcdFx0dGhpcy53cml0ZVByaW1pdGl2ZUJvdW5kcyggaSwgX3RlbXBCdWZmZXIsIDAgKTtcblxuXHRcdFx0Ly8gY29uc3RydWN0aW9uIHByaW1pdGl2ZSBib3VuZHMgcmVxdWlyZXMgYSBjZW50ZXIgKyBoYWxmIGV4dGVudHMgZm9ybWF0XG5cdFx0XHRjb25zdCBbIGx4LCBseSwgbHosIHJ4LCByeSwgcnogXSA9IF90ZW1wQnVmZmVyO1xuXG5cdFx0XHRjb25zdCBjeCA9ICggbHggKyByeCApIC8gMjtcblx0XHRcdGNvbnN0IGN5ID0gKCBseSArIHJ5ICkgLyAyO1xuXHRcdFx0Y29uc3QgY3ogPSAoIGx6ICsgcnogKSAvIDI7XG5cblx0XHRcdGNvbnN0IGh4ID0gKCByeCAtIGx4ICkgLyAyO1xuXHRcdFx0Y29uc3QgaHkgPSAoIHJ5IC0gbHkgKSAvIDI7XG5cdFx0XHRjb25zdCBoeiA9ICggcnogLSBseiApIC8gMjtcblxuXHRcdFx0Y29uc3QgYmFzZUluZGV4ID0gKCBpIC0gYm91bmRzT2Zmc2V0ICkgKiA2O1xuXHRcdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyAwIF0gPSBjeDtcblx0XHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgMSBdID0gaHggKyAoIE1hdGguYWJzKCBjeCApICsgaHggKSAqIEZMT0FUMzJfRVBTSUxPTjtcblx0XHRcdHRhcmdldEJ1ZmZlclsgYmFzZUluZGV4ICsgMiBdID0gY3k7XG5cdFx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDMgXSA9IGh5ICsgKCBNYXRoLmFicyggY3kgKSArIGh5ICkgKiBGTE9BVDMyX0VQU0lMT047XG5cdFx0XHR0YXJnZXRCdWZmZXJbIGJhc2VJbmRleCArIDQgXSA9IGN6O1xuXHRcdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyA1IF0gPSBoeiArICggTWF0aC5hYnMoIGN6ICkgKyBoeiApICogRkxPQVQzMl9FUFNJTE9OO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHRhcmdldEJ1ZmZlcjtcblxuXHR9XG5cblx0LyoqXG5cdCAqIEFkanVzdHMgYWxsIHByaW1pdGl2ZSBvZmZzZXRzIHN0b3JlZCBpbiB0aGUgQlZIIGxlYWYgbm9kZXMgYnkgdGhlIGdpdmVuIHZhbHVlLiBVc2VmdWwgd2hlblxuXHQgKiBnZW9tZXRyeSBidWZmZXJzIGhhdmUgYmVlbiBzaGlmdGVkIG9yIGNvbXBhY3RlZCAoZS5nLiB3aGVuIG1lcmdpbmcgZ2VvbWV0cmllcykuXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBvZmZzZXRcblx0ICovXG5cdHNoaWZ0UHJpbWl0aXZlT2Zmc2V0cyggb2Zmc2V0ICkge1xuXG5cdFx0Y29uc3QgaW5kaXJlY3RCdWZmZXIgPSB0aGlzLl9pbmRpcmVjdEJ1ZmZlcjtcblx0XHRpZiAoIGluZGlyZWN0QnVmZmVyICkge1xuXG5cdFx0XHQvLyB0aGUgb2Zmc2V0cyBhcmUgZW1iZWRkZWQgaW4gdGhlIGluZGlyZWN0IGJ1ZmZlclxuXHRcdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gaW5kaXJlY3RCdWZmZXIubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0XHRpbmRpcmVjdEJ1ZmZlclsgaSBdICs9IG9mZnNldDtcblxuXHRcdFx0fVxuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0Ly8gb2Zmc2V0cyBhcmUgZW1iZWRkZWQgaW4gdGhlIGxlYWYgbm9kZXNcblx0XHRcdGNvbnN0IHJvb3RzID0gdGhpcy5fcm9vdHM7XG5cdFx0XHRmb3IgKCBsZXQgcm9vdEluZGV4ID0gMDsgcm9vdEluZGV4IDwgcm9vdHMubGVuZ3RoOyByb290SW5kZXggKysgKSB7XG5cblx0XHRcdFx0Y29uc3Qgcm9vdCA9IHJvb3RzWyByb290SW5kZXggXTtcblx0XHRcdFx0Y29uc3QgdWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIHJvb3QgKTtcblx0XHRcdFx0Y29uc3QgdWludDE2QXJyYXkgPSBuZXcgVWludDE2QXJyYXkoIHJvb3QgKTtcblx0XHRcdFx0Y29uc3QgdG90YWxOb2RlcyA9IHJvb3QuYnl0ZUxlbmd0aCAvIEJZVEVTX1BFUl9OT0RFO1xuXHRcdFx0XHRmb3IgKCBsZXQgbm9kZSA9IDA7IG5vZGUgPCB0b3RhbE5vZGVzOyBub2RlICsrICkge1xuXG5cdFx0XHRcdFx0Y29uc3Qgbm9kZTMySW5kZXggPSBVSU5UMzJfUEVSX05PREUgKiBub2RlO1xuXHRcdFx0XHRcdGNvbnN0IG5vZGUxNkluZGV4ID0gMiAqIG5vZGUzMkluZGV4O1xuXHRcdFx0XHRcdGlmICggSVNfTEVBRiggbm9kZTE2SW5kZXgsIHVpbnQxNkFycmF5ICkgKSB7XG5cblx0XHRcdFx0XHRcdC8vIG9mZnNldCB2YWx1ZVxuXHRcdFx0XHRcdFx0dWludDMyQXJyYXlbIG5vZGUzMkluZGV4ICsgNiBdICs9IG9mZnNldDtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHR9XG5cblx0LyoqXG5cdCAqIFRyYXZlcnNlcyBhbGwgbm9kZXMgb2YgdGhlIEJWSCwgaW52b2tpbmcgYSBjYWxsYmFjayBmb3IgZWFjaCBub2RlLlxuXHQgKlxuXHQgKiBGb3IgbGVhZiBub2RlcyB0aGUgY2FsbGJhY2sgcmVjZWl2ZXMgYCggZGVwdGgsIGlzTGVhZiwgYm91bmRpbmdEYXRhLCBvZmZzZXQsIGNvdW50IClgLlxuXHQgKiBGb3IgaW50ZXJuYWwgbm9kZXMgaXQgcmVjZWl2ZXMgYCggZGVwdGgsIGlzTGVhZiwgYm91bmRpbmdEYXRhLCBzcGxpdEF4aXMgKWAgYW5kIG1heVxuXHQgKiByZXR1cm4gYHRydWVgIHRvIHN0b3AgZGVzY2VuZGluZyBpbnRvIHRoYXQgbm9kZSdzIGNoaWxkcmVuLlxuXHQgKlxuXHQgKiBAcGFyYW0ge0Z1bmN0aW9ufSBjYWxsYmFja1xuXHQgKiBAcGFyYW0ge251bWJlcn0gW3Jvb3RJbmRleD0wXVxuXHQgKi9cblx0dHJhdmVyc2UoIGNhbGxiYWNrLCByb290SW5kZXggPSAwICkge1xuXG5cdFx0QlZIVHJhdmVyc2FsSGVscGVyLnNldEJWSCggdGhpcywgcm9vdEluZGV4ICk7XG5cdFx0QlZIVHJhdmVyc2FsSGVscGVyLnRyYXZlcnNlKCBjYWxsYmFjayApO1xuXHRcdEJWSFRyYXZlcnNhbEhlbHBlci5yZXNldCgpO1xuXG5cdH1cblxuXHQvKipcblx0ICogUmVmaXRzIGFsbCBCVkggbm9kZSBib3VuZHMgdG8gcmVmbGVjdCB0aGUgY3VycmVudCBwcmltaXRpdmUgcG9zaXRpb25zLiBGYXN0ZXIgdGhhblxuXHQgKiByZWJ1aWxkaW5nIHRoZSBCVkggYnV0IHByb2R1Y2VzIGEgbGVzcyBvcHRpbWFsIHRyZWUgYWZ0ZXIgbGFyZ2UgdmVydGV4IGRlZm9ybWF0aW9ucy5cblx0ICovXG5cdHJlZml0KCAvKiBub2RlSW5kaWNlcyA9IG51bGwgKi8gKSB7XG5cblx0XHQvLyBUT0RPOiBhZGQgc3VwcG9ydCBmb3IgXCJub2RlSW5kaWNlc1wiXG5cdFx0Ly8gaWYgKCBub2RlSW5kaWNlcyAmJiBBcnJheS5pc0FycmF5KCBub2RlSW5kaWNlcyApICkge1xuXG5cdFx0Ly8gXHRub2RlSW5kaWNlcyA9IG5ldyBTZXQoIG5vZGVJbmRpY2VzICk7XG5cblx0XHQvLyB9XG5cblx0XHRjb25zdCByb290cyA9IHRoaXMuX3Jvb3RzO1xuXHRcdGZvciAoIGxldCByb290SW5kZXggPSAwLCByb290Q291bnQgPSByb290cy5sZW5ndGg7IHJvb3RJbmRleCA8IHJvb3RDb3VudDsgcm9vdEluZGV4ICsrICkge1xuXG5cdFx0XHRjb25zdCBidWZmZXIgPSByb290c1sgcm9vdEluZGV4IF07XG5cdFx0XHRjb25zdCB1aW50MzJBcnJheSA9IG5ldyBVaW50MzJBcnJheSggYnVmZmVyICk7XG5cdFx0XHRjb25zdCB1aW50MTZBcnJheSA9IG5ldyBVaW50MTZBcnJheSggYnVmZmVyICk7XG5cdFx0XHRjb25zdCBmbG9hdDMyQXJyYXkgPSBuZXcgRmxvYXQzMkFycmF5KCBidWZmZXIgKTtcblx0XHRcdGNvbnN0IHRvdGFsTm9kZXMgPSBidWZmZXIuYnl0ZUxlbmd0aCAvIEJZVEVTX1BFUl9OT0RFO1xuXG5cdFx0XHQvLyBUcmF2ZXJzZSBub2RlcyBmcm9tIHJpZ2h0IHRvIGxlZnQgc28gY2hpbGRyZW4gYXJlIHVwZGF0ZWQgYmVmb3JlIHBhcmVudHNcblx0XHRcdGZvciAoIGxldCBub2RlSW5kZXggPSB0b3RhbE5vZGVzIC0gMTsgbm9kZUluZGV4ID49IDA7IG5vZGVJbmRleCAtLSApIHtcblxuXHRcdFx0XHRjb25zdCBub2RlSW5kZXgzMiA9IG5vZGVJbmRleCAqIFVJTlQzMl9QRVJfTk9ERTtcblx0XHRcdFx0Y29uc3Qgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cdFx0XHRcdGNvbnN0IGlzTGVhZiA9IElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cdFx0XHRcdGlmICggaXNMZWFmICkge1xuXG5cdFx0XHRcdFx0Ly8gZ2V0IHRoZSBib3VuZHNcblx0XHRcdFx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdFx0XHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRcdFx0XHRcdHRoaXMud3JpdGVQcmltaXRpdmVSYW5nZUJvdW5kcyggb2Zmc2V0LCBjb3VudCwgX3RlbXBCdWZmZXIsIDAgKTtcblxuXHRcdFx0XHRcdC8vIHdyaXRlIGRpcmVjdGx5IHRvIG5vZGUgYm91bmRzIChhbHJlYWR5IGluIG1pbi9tYXggZm9ybWF0KVxuXHRcdFx0XHRcdGZsb2F0MzJBcnJheS5zZXQoIF90ZW1wQnVmZmVyLCBub2RlSW5kZXgzMiApO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHRjb25zdCBsZWZ0ID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXHRcdFx0XHRcdGNvbnN0IHJpZ2h0ID0gUklHSFRfTk9ERSggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cblx0XHRcdFx0XHQvLyBVbmlvbiB0aGUgYm91bmRzIG9mIGxlZnQgYW5kIHJpZ2h0IGNoaWxkcmVuXG5cdFx0XHRcdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0XHRcdFx0Y29uc3QgbGVmdE1pbiA9IGZsb2F0MzJBcnJheVsgbGVmdCArIGkgXTtcblx0XHRcdFx0XHRcdGNvbnN0IGxlZnRNYXggPSBmbG9hdDMyQXJyYXlbIGxlZnQgKyBpICsgMyBdO1xuXHRcdFx0XHRcdFx0Y29uc3QgcmlnaHRNaW4gPSBmbG9hdDMyQXJyYXlbIHJpZ2h0ICsgaSBdO1xuXHRcdFx0XHRcdFx0Y29uc3QgcmlnaHRNYXggPSBmbG9hdDMyQXJyYXlbIHJpZ2h0ICsgaSArIDMgXTtcblxuXHRcdFx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIGkgXSA9IGxlZnRNaW4gPCByaWdodE1pbiA/IGxlZnRNaW4gOiByaWdodE1pbjtcblx0XHRcdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyBpICsgMyBdID0gbGVmdE1heCA+IHJpZ2h0TWF4ID8gbGVmdE1heCA6IHJpZ2h0TWF4O1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH1cblxuXHQvKipcblx0ICogQ29tcHV0ZXMgdGhlIGF4aXMtYWxpZ25lZCBib3VuZGluZyBib3ggb2YgYWxsIHByaW1pdGl2ZXMgaW4gdGhlIEJWSC5cblx0ICogQHBhcmFtIHtCb3gzfSB0YXJnZXQgLSBUYXJnZXQgYm94IHRvIHdyaXRlIHRoZSByZXN1bHQgaW50by5cblx0ICogQHJldHVybnMge0JveDN9XG5cdCAqL1xuXHRnZXRCb3VuZGluZ0JveCggdGFyZ2V0ICkge1xuXG5cdFx0dGFyZ2V0Lm1ha2VFbXB0eSgpO1xuXG5cdFx0Y29uc3Qgcm9vdHMgPSB0aGlzLl9yb290cztcblx0XHRyb290cy5mb3JFYWNoKCBidWZmZXIgPT4ge1xuXG5cdFx0XHRhcnJheVRvQm94KCAwLCBuZXcgRmxvYXQzMkFycmF5KCBidWZmZXIgKSwgX3RlbXBCb3ggKTtcblx0XHRcdHRhcmdldC51bmlvbiggX3RlbXBCb3ggKTtcblxuXHRcdH0gKTtcblxuXHRcdHJldHVybiB0YXJnZXQ7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBBIGdlbmVyYWxpemVkIHRyYXZlcnNhbCBmdW5jdGlvbiBmb3IgcGVyZm9ybWluZyBzcGF0aWFsIHF1ZXJpZXMgYWdhaW5zdCB0aGUgQlZILiBSZXR1cm5zXG5cdCAqIGB0cnVlYCBhcyBzb29uIGFzIGEgcHJpbWl0aXZlIGhhcyBiZWVuIHJlcG9ydGVkIGFzIGludGVyc2VjdGVkLiBUaGUgdHJlZSBpcyB0cmF2ZXJzZWRcblx0ICogZGVwdGgtZmlyc3Q7IGBib3VuZHNUcmF2ZXJzZU9yZGVyYCBjb250cm9scyB3aGljaCBjaGlsZCBpcyB2aXNpdGVkIGZpcnN0LiBSZXR1cm5pbmdcblx0ICogYENPTlRBSU5FRGAgZnJvbSBgaW50ZXJzZWN0c0JvdW5kc2Agc2tpcHMgZnVydGhlciBjaGlsZCB0cmF2ZXJzYWwgYW5kIGludGVyc2VjdHMgYWxsXG5cdCAqIHByaW1pdGl2ZXMgaW4gdGhhdCBzdWJ0cmVlIGltbWVkaWF0ZWx5LlxuXHQgKlxuXHQgKiBAcGFyYW0ge09iamVjdH0gY2FsbGJhY2tzXG5cdCAqIEBwYXJhbSB7SW50ZXJzZWN0c0JvdW5kc0NhbGxiYWNrfSBjYWxsYmFja3MuaW50ZXJzZWN0c0JvdW5kc1xuXHQgKiBAcGFyYW0ge0ludGVyc2VjdHNSYW5nZUNhbGxiYWNrfSBbY2FsbGJhY2tzLmludGVyc2VjdHNSYW5nZV1cblx0ICogQHBhcmFtIHtCb3VuZHNUcmF2ZXJzZU9yZGVyQ2FsbGJhY2t9IFtjYWxsYmFja3MuYm91bmRzVHJhdmVyc2VPcmRlcl1cblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHQvLyBUT0RPOiBzZWUgaWYgd2UgY2FuIGdldCByaWQgb2YgXCJpdGVyYXRlRnVuY1wiIGhlcmUgYXMgd2VsbCBhcyB0aGUgcHJpbWl0aXZlIHNvIHRoZSBmdW5jdGlvblxuXHQvLyBBUEkgYWxpZ25zIHdpdGggdGhlIFwic2hhcGVjYXN0XCIgaW1wbGVtZW50YXRpb25cblx0c2hhcGVjYXN0KCBjYWxsYmFja3MgKSB7XG5cblx0XHQvLyBUT0RPOiBjYW4gd2UgZ2V0IHJpZCBvZiBcInNjcmF0Y2hQcmltaXRpdmVcIiBhbmQgLyBvciBcIml0ZXJhdGVcIj8gT3IgbWVyZ2UgdGhlbSBzb21laG93XG5cdFx0bGV0IHtcblx0XHRcdGJvdW5kc1RyYXZlcnNlT3JkZXIsXG5cdFx0XHRpbnRlcnNlY3RzQm91bmRzLFxuXHRcdFx0aW50ZXJzZWN0c1JhbmdlLFxuXHRcdFx0aW50ZXJzZWN0c1ByaW1pdGl2ZSxcblx0XHRcdHNjcmF0Y2hQcmltaXRpdmUsXG5cdFx0XHRpdGVyYXRlLFxuXHRcdH0gPSBjYWxsYmFja3M7XG5cblx0XHQvLyB3cmFwIHRoZSBpbnRlcnNlY3RzUmFuZ2UgZnVuY3Rpb25cblx0XHRpZiAoIGludGVyc2VjdHNSYW5nZSAmJiBpbnRlcnNlY3RzUHJpbWl0aXZlICkge1xuXG5cdFx0XHRjb25zdCBvcmlnaW5hbEludGVyc2VjdHNSYW5nZSA9IGludGVyc2VjdHNSYW5nZTtcblx0XHRcdGludGVyc2VjdHNSYW5nZSA9ICggb2Zmc2V0LCBjb3VudCwgY29udGFpbmVkLCBkZXB0aCwgbm9kZUluZGV4ICkgPT4ge1xuXG5cdFx0XHRcdGlmICggISBvcmlnaW5hbEludGVyc2VjdHNSYW5nZSggb2Zmc2V0LCBjb3VudCwgY29udGFpbmVkLCBkZXB0aCwgbm9kZUluZGV4ICkgKSB7XG5cblx0XHRcdFx0XHRyZXR1cm4gaXRlcmF0ZSggb2Zmc2V0LCBjb3VudCwgdGhpcywgaW50ZXJzZWN0c1ByaW1pdGl2ZSwgY29udGFpbmVkLCBkZXB0aCwgc2NyYXRjaFByaW1pdGl2ZSApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0fTtcblxuXHRcdH0gZWxzZSBpZiAoICEgaW50ZXJzZWN0c1JhbmdlICkge1xuXG5cdFx0XHRpZiAoIGludGVyc2VjdHNQcmltaXRpdmUgKSB7XG5cblx0XHRcdFx0aW50ZXJzZWN0c1JhbmdlID0gKCBvZmZzZXQsIGNvdW50LCBjb250YWluZWQsIGRlcHRoICkgPT4ge1xuXG5cdFx0XHRcdFx0cmV0dXJuIGl0ZXJhdGUoIG9mZnNldCwgY291bnQsIHRoaXMsIGludGVyc2VjdHNQcmltaXRpdmUsIGNvbnRhaW5lZCwgZGVwdGgsIHNjcmF0Y2hQcmltaXRpdmUgKTtcblxuXHRcdFx0XHR9O1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdGludGVyc2VjdHNSYW5nZSA9ICggb2Zmc2V0LCBjb3VudCwgY29udGFpbmVkICkgPT4ge1xuXG5cdFx0XHRcdFx0cmV0dXJuIGNvbnRhaW5lZDtcblxuXHRcdFx0XHR9O1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBydW4gc2hhcGVjYXN0XG5cdFx0bGV0IHJlc3VsdCA9IGZhbHNlO1xuXHRcdGxldCBub2RlT2Zmc2V0ID0gMDtcblx0XHRjb25zdCByb290cyA9IHRoaXMuX3Jvb3RzO1xuXHRcdGZvciAoIGxldCBpID0gMCwgbCA9IHJvb3RzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHJvb3QgPSByb290c1sgaSBdO1xuXHRcdFx0cmVzdWx0ID0gc2hhcGVjYXN0RnVuYyggdGhpcywgaSwgaW50ZXJzZWN0c0JvdW5kcywgaW50ZXJzZWN0c1JhbmdlLCBib3VuZHNUcmF2ZXJzZU9yZGVyLCBub2RlT2Zmc2V0ICk7XG5cblx0XHRcdGlmICggcmVzdWx0ICkge1xuXG5cdFx0XHRcdGJyZWFrO1xuXG5cdFx0XHR9XG5cblx0XHRcdG5vZGVPZmZzZXQgKz0gcm9vdC5ieXRlTGVuZ3RoIC8gQllURVNfUEVSX05PREU7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gcmVzdWx0O1xuXG5cdH1cblxuXHQvKipcblx0ICogU2ltdWx0YW5lb3VzbHkgdHJhdmVyc2VzIHR3byBCVkggc3RydWN0dXJlcyB0byBmaW5kIGludGVyc2VjdGluZyBwcmltaXRpdmUgcGFpcnMuIFJldHVybnNcblx0ICogYHRydWVgIGFzIHNvb24gYXMgYW55IGludGVyc2VjdGlvbiBpcyByZXBvcnRlZC4gQm90aCB0cmVlcyBhcmUgdHJhdmVyc2VkIGRlcHRoLWZpcnN0IHdpdGhcblx0ICogYWx0ZXJuYXRpbmcgZGVzY2VudC4gYG1hdHJpeFRvTG9jYWxgIHRyYW5zZm9ybXMgYG90aGVyQnZoYCBpbnRvIHRoZSBsb2NhbCBzcGFjZSBvZiB0aGlzIEJWSC5cblx0ICpcblx0ICogQHBhcmFtIHtCVkh9IG90aGVyQnZoXG5cdCAqIEBwYXJhbSB7TWF0cml4NH0gbWF0cml4VG9Mb2NhbFxuXHQgKiBAcGFyYW0ge09iamVjdH0gY2FsbGJhY2tzXG5cdCAqIEBwYXJhbSB7SW50ZXJzZWN0c1Jhbmdlc0NhbGxiYWNrfSBjYWxsYmFja3MuaW50ZXJzZWN0c1Jhbmdlc1xuXHQgKiBAcmV0dXJucyB7Ym9vbGVhbn1cblx0ICovXG5cdGJ2aGNhc3QoIG90aGVyQnZoLCBtYXRyaXhUb0xvY2FsLCBjYWxsYmFja3MgKSB7XG5cblx0XHRsZXQgeyBpbnRlcnNlY3RzUmFuZ2VzIH0gPSBjYWxsYmFja3M7XG5cdFx0cmV0dXJuIGJ2aGNhc3QoIHRoaXMsIG90aGVyQnZoLCBtYXRyaXhUb0xvY2FsLCBpbnRlcnNlY3RzUmFuZ2VzICk7XG5cblxuXHR9XG5cbn1cbiIsICIvLyBTcGxpdCBzdHJhdGVneSBjb25zdGFudHNcblxuLyoqXG4gKiBPcHRpb24gZm9yIHNwbGl0dGluZyBlYWNoIEJWSCBub2RlIGRvd24gdGhlIGNlbnRlciBvZiB0aGUgbG9uZ2VzdCBheGlzIG9mIHRoZSBib3VuZHMuXG4gKlxuICogVGhpcyBpcyB0aGUgZmFzdGVzdCBjb25zdHJ1Y3Rpb24gb3B0aW9uIGFuZCB3aWxsIHlpZWxkIGEgZ29vZCwgcGVyZm9ybWFudCBib3VuZHMuXG4gKiBAdHlwZSB7bnVtYmVyfVxuICovXG5leHBvcnQgY29uc3QgQ0VOVEVSID0gMDtcblxuLyoqXG4gKiBPcHRpb24gZm9yIHNwbGl0dGluZyBlYWNoIEJWSCBub2RlIGF0IHRoZSBhdmVyYWdlIHBvaW50IGFsb25nIHRoZSBsb25nZXN0IGF4aXMgZm9yXG4gKiBhbGwgdHJpYW5nbGUgY2VudHJvaWRzIGluIHRoZSBib3VuZHMuXG4gKlxuICogVGhpcyBzdHJhdGVneSBtYXkgYmUgYmV0dGVyIHRoYW4gYENFTlRFUmAgd2l0aCBzb21lIGdlb21ldHJ5LlxuICogQHR5cGUge251bWJlcn1cbiAqL1xuZXhwb3J0IGNvbnN0IEFWRVJBR0UgPSAxO1xuXG4vKipcbiAqIE9wdGlvbiB0byB1c2UgYSBTdXJmYWNlIEFyZWEgSGV1cmlzdGljIHRvIHNwbGl0IHRoZSBib3VuZHMgbW9yZSBvcHRpbWFsbHkuIFRoaXMgU0FIXG4gKiBpbXBsZW1lbnRhdGlvbiB0ZXN0cyA4IGRpc2NyZXRlIHNwbGl0cyBpbiBlYWNoIG5vZGUgYWxvbmcgZWFjaCBheGlzIHRvIGRldGVybWluZVxuICogd2hpY2ggc3BsaXQgaXMgdGhlIGxvd2VzdCBjb3N0LCBvciBldmVyeSBwcmltaXRpdmUgY2VudGVyIGluIHNtYWxsIG5vZGVzLlxuICpcbiAqIFRoaXMgaXMgdGhlIHNsb3dlc3QgY29uc3RydWN0aW9uIG9wdGlvbiBidXQgd2lsbCB5aWVsZCB0aGUgYmVzdCBib3VuZHMgb2YgdGhlIHRocmVlXG4gKiBvcHRpb25zIGFuZCB1c2UgdGhlIGxlYXN0IG1lbW9yeS5cbiAqIEB0eXBlIHtudW1iZXJ9XG4gKi9cbmV4cG9ydCBjb25zdCBTQUggPSAyO1xuXG4vLyBUcmF2ZXJzYWwgY29uc3RhbnRzXG5cbi8qKlxuICogSW5kaWNhdGVzIHRoZSBzaGFwZSBkaWQgbm90IGludGVyc2VjdCB0aGUgZ2l2ZW4gYm91bmRpbmcgYm94LlxuICogQHR5cGUge251bWJlcn1cbiAqL1xuZXhwb3J0IGNvbnN0IE5PVF9JTlRFUlNFQ1RFRCA9IDA7XG5cbi8qKlxuICogSW5kaWNhdGVzIHRoZSBzaGFwZSBkaWQgaW50ZXJzZWN0IHRoZSBnaXZlbiBib3VuZGluZyBib3guXG4gKiBAdHlwZSB7bnVtYmVyfVxuICovXG5leHBvcnQgY29uc3QgSU5URVJTRUNURUQgPSAxO1xuXG4vKipcbiAqIEluZGljYXRlIHRoZSBzaGFwZSBlbnRpcmVseSBjb250YWlucyB0aGUgZ2l2ZW4gYm91bmRpbmcgYm94LlxuICogQHR5cGUge251bWJlcn1cbiAqL1xuZXhwb3J0IGNvbnN0IENPTlRBSU5FRCA9IDI7XG5cbi8qKlxuICogSW5kaWNhdGVzIHRoZSBzaGFwZSBpbnRlcnNlY3RlZCB0aGUgZ2l2ZW4gcmFuZ2UgYW5kIHRoZSB0cmF2ZXJzYWwgc2hvdWxkIHN0b3AuXG4gKiBAdHlwZSB7bnVtYmVyfVxuICovXG5leHBvcnQgY29uc3QgU1RPUF9UUkFWRVJTQUwgPSAzO1xuXG4vLyBTQUggY29zdCBjb25zdGFudHNcbi8vIFRPRE86IGhvbmUgdGhlc2UgY29zdHMgbW9yZS4gVGhlIHJlbGF0aXZlIGRpZmZlcmVuY2UgYmV0d2VlbiB0aGVtIHNob3VsZCBiZSB0aGVcbi8vIGRpZmZlcmVuY2UgaW4gbWVhc3VyZWQgdGltZSB0byBwZXJmb3JtIGEgcHJpbWl0aXZlIGludGVyc2VjdGlvbiB2cyB0cmF2ZXJzaW5nXG4vLyBib3VuZHMuXG4vLyBUT0RPOiBjb3VsZCBiZSB0dW5lZCBwZXIgcHJpbWl0aXZlIHR5cGUgKHRyaWFuZ2xlcyB2cyBsaW5lcyB2cyBwb2ludHMpXG5leHBvcnQgY29uc3QgUFJJTUlUSVZFX0lOVEVSU0VDVF9DT1NUID0gMS4yNTtcbmV4cG9ydCBjb25zdCBUUkFWRVJTQUxfQ09TVCA9IDE7XG5cblxuLy8gQnVpbGQgY29uc3RhbnRzXG5leHBvcnQgY29uc3QgQllURVNfUEVSX05PREUgPSA2ICogNCArIDQgKyA0O1xuZXhwb3J0IGNvbnN0IFVJTlQzMl9QRVJfTk9ERSA9IEJZVEVTX1BFUl9OT0RFIC8gNDtcbmV4cG9ydCBjb25zdCBJU19MRUFGTk9ERV9GTEFHID0gMHhGRkZGO1xuXG4vLyBCaXQgbWFza3MgZm9yIDMyIGJpdCBub2RlIGRhdGFcbmV4cG9ydCBjb25zdCBMRUFGTk9ERV9NQVNLXzMyID0gSVNfTEVBRk5PREVfRkxBRyA8PCAxNjtcblxuLy8gRVBTSUxPTiBmb3IgY29tcHV0aW5nIGZsb2F0aW5nIHBvaW50IGVycm9yIGR1cmluZyBidWlsZFxuLy8gaHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvTWFjaGluZV9lcHNpbG9uI1ZhbHVlc19mb3Jfc3RhbmRhcmRfaGFyZHdhcmVfZmxvYXRpbmdfcG9pbnRfYXJpdGhtZXRpY3NcbmV4cG9ydCBjb25zdCBGTE9BVDMyX0VQU0lMT04gPSBNYXRoLnBvdyggMiwgLSAyNCApO1xuXG5leHBvcnQgY29uc3QgU0tJUF9HRU5FUkFUSU9OID0gU3ltYm9sKCAnU0tJUF9HRU5FUkFUSU9OJyApO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9PUFRJT05TID0ge1xuXHRzdHJhdGVneTogQ0VOVEVSLFxuXHRtYXhEZXB0aDogNDAsXG5cdHRhcmdldExlYWZTaXplOiAxMCxcblx0dXNlU2hhcmVkQXJyYXlCdWZmZXI6IGZhbHNlLFxuXHRzZXRCb3VuZGluZ0JveDogdHJ1ZSxcblx0b25Qcm9ncmVzczogbnVsbCxcblx0aW5kaXJlY3Q6IGZhbHNlLFxuXHR2ZXJib3NlOiB0cnVlLFxuXHRyYW5nZTogbnVsbCxcblx0WyBTS0lQX0dFTkVSQVRJT04gXTogZmFsc2UsXG59O1xuXG4iLCAiZXhwb3J0IGZ1bmN0aW9uIGFycmF5VG9Cb3goIG5vZGVJbmRleDMyLCBhcnJheSwgdGFyZ2V0ICkge1xuXG5cdHRhcmdldC5taW4ueCA9IGFycmF5WyBub2RlSW5kZXgzMiBdO1xuXHR0YXJnZXQubWluLnkgPSBhcnJheVsgbm9kZUluZGV4MzIgKyAxIF07XG5cdHRhcmdldC5taW4ueiA9IGFycmF5WyBub2RlSW5kZXgzMiArIDIgXTtcblxuXHR0YXJnZXQubWF4LnggPSBhcnJheVsgbm9kZUluZGV4MzIgKyAzIF07XG5cdHRhcmdldC5tYXgueSA9IGFycmF5WyBub2RlSW5kZXgzMiArIDQgXTtcblx0dGFyZ2V0Lm1heC56ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgNSBdO1xuXG5cdHJldHVybiB0YXJnZXQ7XG5cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG1ha2VFbXB0eUJvdW5kcyggdGFyZ2V0ICkge1xuXG5cdHRhcmdldFsgMCBdID0gdGFyZ2V0WyAxIF0gPSB0YXJnZXRbIDIgXSA9IEluZmluaXR5O1xuXHR0YXJnZXRbIDMgXSA9IHRhcmdldFsgNCBdID0gdGFyZ2V0WyA1IF0gPSAtIEluZmluaXR5O1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRMb25nZXN0RWRnZUluZGV4KCBib3VuZHMgKSB7XG5cblx0bGV0IHNwbGl0RGltSWR4ID0gLSAxO1xuXHRsZXQgc3BsaXREaXN0ID0gLSBJbmZpbml0eTtcblxuXHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0Y29uc3QgZGlzdCA9IGJvdW5kc1sgaSArIDMgXSAtIGJvdW5kc1sgaSBdO1xuXHRcdGlmICggZGlzdCA+IHNwbGl0RGlzdCApIHtcblxuXHRcdFx0c3BsaXREaXN0ID0gZGlzdDtcblx0XHRcdHNwbGl0RGltSWR4ID0gaTtcblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIHNwbGl0RGltSWR4O1xuXG59XG5cbi8vIGV4cGFuZHMgdGhlIGdpdmVuIGJvdW5kcyBieSB0aGUgcHJvdmlkZWQgcHJpbWl0aXZlIGJvdW5kc1xuZXhwb3J0IGZ1bmN0aW9uIGV4cGFuZEJ5UHJpbWl0aXZlQm91bmRzKCBzdGFydEluZGV4LCBwcmltaXRpdmVCb3VuZHMsIGJvdW5kcyApIHtcblxuXHRmb3IgKCBsZXQgZCA9IDA7IGQgPCAzOyBkICsrICkge1xuXG5cdFx0Y29uc3QgdENlbnRlciA9IHByaW1pdGl2ZUJvdW5kc1sgc3RhcnRJbmRleCArIDIgKiBkIF07XG5cdFx0Y29uc3QgdEhhbGYgPSBwcmltaXRpdmVCb3VuZHNbIHN0YXJ0SW5kZXggKyAyICogZCArIDEgXTtcblxuXHRcdGNvbnN0IHRNaW4gPSB0Q2VudGVyIC0gdEhhbGY7XG5cdFx0Y29uc3QgdE1heCA9IHRDZW50ZXIgKyB0SGFsZjtcblxuXHRcdGlmICggdE1pbiA8IGJvdW5kc1sgZCBdICkge1xuXG5cdFx0XHRib3VuZHNbIGQgXSA9IHRNaW47XG5cblx0XHR9XG5cblx0XHRpZiAoIHRNYXggPiBib3VuZHNbIGQgKyAzIF0gKSB7XG5cblx0XHRcdGJvdW5kc1sgZCArIDMgXSA9IHRNYXg7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbi8vIGNvbXB1dGUgYm91bmRzIHN1cmZhY2UgYXJlYVxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVTdXJmYWNlQXJlYSggYm91bmRzICkge1xuXG5cdGNvbnN0IGQwID0gYm91bmRzWyAzIF0gLSBib3VuZHNbIDAgXTtcblx0Y29uc3QgZDEgPSBib3VuZHNbIDQgXSAtIGJvdW5kc1sgMSBdO1xuXHRjb25zdCBkMiA9IGJvdW5kc1sgNSBdIC0gYm91bmRzWyAyIF07XG5cblx0cmV0dXJuIDIgKiAoIGQwICogZDEgKyBkMSAqIGQyICsgZDIgKiBkMCApO1xuXG59XG4iLCAiaW1wb3J0IHsgSVNfTEVBRk5PREVfRkxBRywgVUlOVDMyX1BFUl9OT0RFIH0gZnJvbSAnLi4vQ29uc3RhbnRzLmpzJztcblxuZXhwb3J0IGZ1bmN0aW9uIElTX0xFQUYoIG4xNiwgdWludDE2QXJyYXkgKSB7XG5cblx0cmV0dXJuIHVpbnQxNkFycmF5WyBuMTYgKyAxNSBdID09PSBJU19MRUFGTk9ERV9GTEFHO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBPRkZTRVQoIG4zMiwgdWludDMyQXJyYXkgKSB7XG5cblx0cmV0dXJuIHVpbnQzMkFycmF5WyBuMzIgKyA2IF07XG5cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIENPVU5UKCBuMTYsIHVpbnQxNkFycmF5ICkge1xuXG5cdHJldHVybiB1aW50MTZBcnJheVsgbjE2ICsgMTQgXTtcblxufVxuXG4vLyBSZXR1cm5zIHRoZSB1aW50MzItYWxpZ25lZCBvZmZzZXQgb2YgdGhlIGxlZnQgY2hpbGQgbm9kZSBmb3IgcGVyZm9ybWFuY2VcbmV4cG9ydCBmdW5jdGlvbiBMRUZUX05PREUoIG4zMiApIHtcblxuXHRyZXR1cm4gbjMyICsgVUlOVDMyX1BFUl9OT0RFO1xuXG59XG5cbi8vIFJldHVybnMgdGhlIHVpbnQzMi1hbGlnbmVkIG9mZnNldCBvZiB0aGUgcmlnaHQgY2hpbGQgbm9kZSBmb3IgcGVyZm9ybWFuY2VcbmV4cG9ydCBmdW5jdGlvbiBSSUdIVF9OT0RFKCBuMzIsIHVpbnQzMkFycmF5ICkge1xuXG5cdC8vIHN0b3JlZCB2YWx1ZSBpcyByZWxhdGl2ZSBvZmZzZXQgZnJvbSBwYXJlbnQsIGNvbnZlcnQgdG8gYWJzb2x1dGUgdWludDMyIGluZGV4XG5cdGNvbnN0IHJlbGF0aXZlT2Zmc2V0ID0gdWludDMyQXJyYXlbIG4zMiArIDYgXTtcblx0cmV0dXJuIG4zMiArIHJlbGF0aXZlT2Zmc2V0ICogVUlOVDMyX1BFUl9OT0RFO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBTUExJVF9BWElTKCBuMzIsIHVpbnQzMkFycmF5ICkge1xuXG5cdHJldHVybiB1aW50MzJBcnJheVsgbjMyICsgNyBdO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBCT1VORElOR19EQVRBX0lOREVYKCBuMzIgKSB7XG5cblx0cmV0dXJuIG4zMjtcblxufVxuIiwgIi8vIGNvbXB1dGVzIHRoZSB1bmlvbiBvZiB0aGUgYm91bmRzIG9mIGFsbCBvZiB0aGUgZ2l2ZW4gcHJpbWl0aXZlcyBhbmQgcHV0cyB0aGUgcmVzdWx0aW5nIGJveCBpbiBcInRhcmdldFwiLlxuLy8gQSBib3VuZGluZyBib3ggaXMgY29tcHV0ZWQgZm9yIHRoZSBjZW50cm9pZHMgb2YgdGhlIHByaW1pdGl2ZXMsIGFzIHdlbGwsIGFuZCBwbGFjZWQgaW4gXCJjZW50cm9pZFRhcmdldFwiLlxuLy8gVGhlc2UgYXJlIGNvbXB1dGVkIHRvZ2V0aGVyIHRvIGF2b2lkIHJlZHVuZGFudCBhY2Nlc3NlcyB0byBib3VuZHMgYXJyYXkuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Qm91bmRzKCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgY291bnQsIHRhcmdldCwgY2VudHJvaWRUYXJnZXQgKSB7XG5cblx0bGV0IG1pbnggPSBJbmZpbml0eTtcblx0bGV0IG1pbnkgPSBJbmZpbml0eTtcblx0bGV0IG1pbnogPSBJbmZpbml0eTtcblx0bGV0IG1heHggPSAtIEluZmluaXR5O1xuXHRsZXQgbWF4eSA9IC0gSW5maW5pdHk7XG5cdGxldCBtYXh6ID0gLSBJbmZpbml0eTtcblxuXHRsZXQgY21pbnggPSBJbmZpbml0eTtcblx0bGV0IGNtaW55ID0gSW5maW5pdHk7XG5cdGxldCBjbWlueiA9IEluZmluaXR5O1xuXHRsZXQgY21heHggPSAtIEluZmluaXR5O1xuXHRsZXQgY21heHkgPSAtIEluZmluaXR5O1xuXHRsZXQgY21heHogPSAtIEluZmluaXR5O1xuXG5cdGNvbnN0IGJvdW5kc09mZnNldCA9IHByaW1pdGl2ZUJvdW5kcy5vZmZzZXQgfHwgMDtcblx0Zm9yICggbGV0IGkgPSAoIG9mZnNldCAtIGJvdW5kc09mZnNldCApICogNiwgZW5kID0gKCBvZmZzZXQgKyBjb3VudCAtIGJvdW5kc09mZnNldCApICogNjsgaSA8IGVuZDsgaSArPSA2ICkge1xuXG5cdFx0Y29uc3QgY3ggPSBwcmltaXRpdmVCb3VuZHNbIGkgKyAwIF07XG5cdFx0Y29uc3QgaHggPSBwcmltaXRpdmVCb3VuZHNbIGkgKyAxIF07XG5cdFx0Y29uc3QgbHggPSBjeCAtIGh4O1xuXHRcdGNvbnN0IHJ4ID0gY3ggKyBoeDtcblx0XHRpZiAoIGx4IDwgbWlueCApIG1pbnggPSBseDtcblx0XHRpZiAoIHJ4ID4gbWF4eCApIG1heHggPSByeDtcblx0XHRpZiAoIGN4IDwgY21pbnggKSBjbWlueCA9IGN4O1xuXHRcdGlmICggY3ggPiBjbWF4eCApIGNtYXh4ID0gY3g7XG5cblx0XHRjb25zdCBjeSA9IHByaW1pdGl2ZUJvdW5kc1sgaSArIDIgXTtcblx0XHRjb25zdCBoeSA9IHByaW1pdGl2ZUJvdW5kc1sgaSArIDMgXTtcblx0XHRjb25zdCBseSA9IGN5IC0gaHk7XG5cdFx0Y29uc3QgcnkgPSBjeSArIGh5O1xuXHRcdGlmICggbHkgPCBtaW55ICkgbWlueSA9IGx5O1xuXHRcdGlmICggcnkgPiBtYXh5ICkgbWF4eSA9IHJ5O1xuXHRcdGlmICggY3kgPCBjbWlueSApIGNtaW55ID0gY3k7XG5cdFx0aWYgKCBjeSA+IGNtYXh5ICkgY21heHkgPSBjeTtcblxuXHRcdGNvbnN0IGN6ID0gcHJpbWl0aXZlQm91bmRzWyBpICsgNCBdO1xuXHRcdGNvbnN0IGh6ID0gcHJpbWl0aXZlQm91bmRzWyBpICsgNSBdO1xuXHRcdGNvbnN0IGx6ID0gY3ogLSBoejtcblx0XHRjb25zdCByeiA9IGN6ICsgaHo7XG5cdFx0aWYgKCBseiA8IG1pbnogKSBtaW56ID0gbHo7XG5cdFx0aWYgKCByeiA+IG1heHogKSBtYXh6ID0gcno7XG5cdFx0aWYgKCBjeiA8IGNtaW56ICkgY21pbnogPSBjejtcblx0XHRpZiAoIGN6ID4gY21heHogKSBjbWF4eiA9IGN6O1xuXG5cdH1cblxuXHR0YXJnZXRbIDAgXSA9IG1pbng7XG5cdHRhcmdldFsgMSBdID0gbWlueTtcblx0dGFyZ2V0WyAyIF0gPSBtaW56O1xuXG5cdHRhcmdldFsgMyBdID0gbWF4eDtcblx0dGFyZ2V0WyA0IF0gPSBtYXh5O1xuXHR0YXJnZXRbIDUgXSA9IG1heHo7XG5cblx0Y2VudHJvaWRUYXJnZXRbIDAgXSA9IGNtaW54O1xuXHRjZW50cm9pZFRhcmdldFsgMSBdID0gY21pbnk7XG5cdGNlbnRyb2lkVGFyZ2V0WyAyIF0gPSBjbWluejtcblxuXHRjZW50cm9pZFRhcmdldFsgMyBdID0gY21heHg7XG5cdGNlbnRyb2lkVGFyZ2V0WyA0IF0gPSBjbWF4eTtcblx0Y2VudHJvaWRUYXJnZXRbIDUgXSA9IGNtYXh6O1xuXG59XG4iLCAiaW1wb3J0IHsgZ2V0TG9uZ2VzdEVkZ2VJbmRleCwgY29tcHV0ZVN1cmZhY2VBcmVhLCBleHBhbmRCeVByaW1pdGl2ZUJvdW5kcyB9IGZyb20gJy4uLy4uL3V0aWxzL0FycmF5Qm94VXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IENFTlRFUiwgQVZFUkFHRSwgU0FILCBQUklNSVRJVkVfSU5URVJTRUNUX0NPU1QsIFRSQVZFUlNBTF9DT1NUIH0gZnJvbSAnLi4vQ29uc3RhbnRzLmpzJztcblxuY29uc3QgQklOX0NPVU5UID0gODtcblxuLy8gbm9kZXMgd2l0aCBmZXdlciBwcmltaXRpdmVzIHRoYW4gdGhpcyB0ZXN0IGEgc3BsaXQgYXQgZXZlcnkgcHJpbWl0aXZlIGNlbnRlciBpbnN0ZWFkIG9mIGJpbm5pbmdcbmNvbnN0IFNXRUVQX0NPVU5UID0gODtcblxuLy8gcGVyIGJpbiBwcmltaXRpdmUgY291bnQgYW5kIGJvdW5kcywgYW5kIHRoZSB1bmlvbiBvZiB0aGUgYm91bmRzIGZyb20gZWFjaCBiaW4gdG8gdGhlIGxhc3RcbmNvbnN0IGJpbkNvdW50cyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgSW50MzJBcnJheSggQklOX0NPVU5UICk7XG5jb25zdCBiaW5Cb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggQklOX0NPVU5UICogNiApO1xuY29uc3QgYmluUmlnaHRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggQklOX0NPVU5UICogNiApO1xuY29uc3QgbGVmdEJvdW5kcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRmxvYXQzMkFycmF5KCA2ICk7XG5jb25zdCByaWdodEJvdW5kcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRmxvYXQzMkFycmF5KCA2ICk7XG5cbi8vIHRoZSBwcmltaXRpdmVzIG9mIGEgc21hbGwgbm9kZSBvcmRlcmVkIGFsb25nIGFuIGF4aXMsIGFuZCB0aGUgYm91bmRzIG9mIHRoZSB0YWlsIGZyb20gZWFjaCBwb3NpdGlvblxuY29uc3Qgc3dlZXBPcmRlciA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgSW50MzJBcnJheSggU1dFRVBfQ09VTlQgKTtcbmNvbnN0IHN3ZWVwUmlnaHRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggU1dFRVBfQ09VTlQgKiA2ICk7XG5cbi8vIGV4cGFuZHMgdGhlIGJvdW5kcyBzdG9yZWQgYXQgXCJvZmZzZXRcIiBpbiBcImJvdW5kc1wiIGJ5IHRoZSBwcmltaXRpdmUgYXQgXCJzdGFydEluZGV4XCJcbmZ1bmN0aW9uIGV4cGFuZEJvdW5kc0F0KCBzdGFydEluZGV4LCBwcmltaXRpdmVCb3VuZHMsIGJvdW5kcywgb2Zmc2V0ICkge1xuXG5cdGZvciAoIGxldCBkID0gMDsgZCA8IDM7IGQgKysgKSB7XG5cblx0XHRjb25zdCBjZW50ZXIgPSBwcmltaXRpdmVCb3VuZHNbIHN0YXJ0SW5kZXggKyAyICogZCBdO1xuXHRcdGNvbnN0IGhhbGYgPSBwcmltaXRpdmVCb3VuZHNbIHN0YXJ0SW5kZXggKyAyICogZCArIDEgXTtcblx0XHRjb25zdCBtaW4gPSBjZW50ZXIgLSBoYWxmO1xuXHRcdGNvbnN0IG1heCA9IGNlbnRlciArIGhhbGY7XG5cdFx0aWYgKCBtaW4gPCBib3VuZHNbIG9mZnNldCArIGQgXSApIGJvdW5kc1sgb2Zmc2V0ICsgZCBdID0gbWluO1xuXHRcdGlmICggbWF4ID4gYm91bmRzWyBvZmZzZXQgKyBkICsgMyBdICkgYm91bmRzWyBvZmZzZXQgKyBkICsgMyBdID0gbWF4O1xuXG5cdH1cblxufVxuXG5mdW5jdGlvbiBjb21wdXRlU3VyZmFjZUFyZWFBdCggYXJyYXksIG9mZnNldCApIHtcblxuXHRjb25zdCBkMCA9IGFycmF5WyBvZmZzZXQgKyAzIF0gLSBhcnJheVsgb2Zmc2V0IF07XG5cdGNvbnN0IGQxID0gYXJyYXlbIG9mZnNldCArIDQgXSAtIGFycmF5WyBvZmZzZXQgKyAxIF07XG5cdGNvbnN0IGQyID0gYXJyYXlbIG9mZnNldCArIDUgXSAtIGFycmF5WyBvZmZzZXQgKyAyIF07XG5cblx0cmV0dXJuIDIgKiAoIGQwICogZDEgKyBkMSAqIGQyICsgZDIgKiBkMCApO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRPcHRpbWFsU3BsaXQoIG5vZGVCb3VuZGluZ0RhdGEsIGNlbnRyb2lkQm91bmRpbmdEYXRhLCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgY291bnQsIHN0cmF0ZWd5ICkge1xuXG5cdGxldCBheGlzID0gLSAxO1xuXHRsZXQgcG9zID0gMDtcblxuXHQvLyBDZW50ZXJcblx0aWYgKCBzdHJhdGVneSA9PT0gQ0VOVEVSICkge1xuXG5cdFx0YXhpcyA9IGdldExvbmdlc3RFZGdlSW5kZXgoIGNlbnRyb2lkQm91bmRpbmdEYXRhICk7XG5cdFx0aWYgKCBheGlzICE9PSAtIDEgKSB7XG5cblx0XHRcdHBvcyA9ICggY2VudHJvaWRCb3VuZGluZ0RhdGFbIGF4aXMgXSArIGNlbnRyb2lkQm91bmRpbmdEYXRhWyBheGlzICsgMyBdICkgLyAyO1xuXG5cdFx0fVxuXG5cdH0gZWxzZSBpZiAoIHN0cmF0ZWd5ID09PSBBVkVSQUdFICkge1xuXG5cdFx0YXhpcyA9IGdldExvbmdlc3RFZGdlSW5kZXgoIG5vZGVCb3VuZGluZ0RhdGEgKTtcblx0XHRpZiAoIGF4aXMgIT09IC0gMSApIHtcblxuXHRcdFx0cG9zID0gZ2V0QXZlcmFnZSggcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCBheGlzICk7XG5cblx0XHR9XG5cblx0fSBlbHNlIGlmICggc3RyYXRlZ3kgPT09IFNBSCApIHtcblxuXHRcdGNvbnN0IHJvb3RTdXJmYWNlQXJlYSA9IGNvbXB1dGVTdXJmYWNlQXJlYSggbm9kZUJvdW5kaW5nRGF0YSApO1xuXHRcdGxldCBiZXN0Q29zdCA9IFBSSU1JVElWRV9JTlRFUlNFQ1RfQ09TVCAqIGNvdW50O1xuXG5cdFx0Ly8gaXRlcmF0ZSBvdmVyIGFsbCBheGVzXG5cdFx0Y29uc3QgYm91bmRzT2Zmc2V0ID0gcHJpbWl0aXZlQm91bmRzLm9mZnNldCB8fCAwO1xuXHRcdGNvbnN0IGNTdGFydCA9ICggb2Zmc2V0IC0gYm91bmRzT2Zmc2V0ICkgKiA2O1xuXHRcdGNvbnN0IGNFbmQgPSAoIG9mZnNldCArIGNvdW50IC0gYm91bmRzT2Zmc2V0ICkgKiA2O1xuXHRcdGZvciAoIGxldCBhID0gMDsgYSA8IDM7IGEgKysgKSB7XG5cblx0XHRcdGNvbnN0IGF4aXNMZWZ0ID0gY2VudHJvaWRCb3VuZGluZ0RhdGFbIGEgXTtcblx0XHRcdGNvbnN0IGF4aXNSaWdodCA9IGNlbnRyb2lkQm91bmRpbmdEYXRhWyBhICsgMyBdO1xuXHRcdFx0Y29uc3QgYXhpc0xlbmd0aCA9IGF4aXNSaWdodCAtIGF4aXNMZWZ0O1xuXHRcdFx0Y29uc3QgYmluV2lkdGggPSBheGlzTGVuZ3RoIC8gQklOX0NPVU5UO1xuXG5cdFx0XHQvLyBJZiB3ZSBoYXZlIGZld2VyIHByaW1pdGl2ZXMgdGhhbiB3ZSdyZSBwbGFubmluZyB0byBzcGxpdCB0aGVuIGp1c3QgY2hlY2sgYWxsXG5cdFx0XHQvLyB0aGUgcHJpbWl0aXZlIHBvc2l0aW9ucyBiZWNhdXNlIGl0IHdpbGwgYmUgZmFzdGVyLlxuXHRcdFx0aWYgKCBjb3VudCA8IFNXRUVQX0NPVU5UICkge1xuXG5cdFx0XHRcdC8vIG9yZGVyIHRoZSBwcmltaXRpdmVzIGJ5IGNlbnRlciBhbG9uZyB0aGUgYXhpc1xuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IGMgPSBjU3RhcnQgKyBpICogNjtcblx0XHRcdFx0XHRjb25zdCBjZW50ZXIgPSBwcmltaXRpdmVCb3VuZHNbIGMgKyAyICogYSBdO1xuXHRcdFx0XHRcdGxldCBqID0gaTtcblx0XHRcdFx0XHR3aGlsZSAoIGogPiAwICYmIHByaW1pdGl2ZUJvdW5kc1sgc3dlZXBPcmRlclsgaiAtIDEgXSArIDIgKiBhIF0gPiBjZW50ZXIgKSB7XG5cblx0XHRcdFx0XHRcdHN3ZWVwT3JkZXJbIGogXSA9IHN3ZWVwT3JkZXJbIGogLSAxIF07XG5cdFx0XHRcdFx0XHRqIC0tO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0c3dlZXBPcmRlclsgaiBdID0gYztcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0Ly8gdGhlIGJvdW5kcyBvZiB0aGUgcHJpbWl0aXZlcyBmcm9tIGVhY2ggcG9zaXRpb24gdG8gdGhlIGVuZFxuXHRcdFx0XHRmb3IgKCBsZXQgZCA9IDA7IGQgPCAzOyBkICsrICkge1xuXG5cdFx0XHRcdFx0bGVmdEJvdW5kc1sgZCBdID0gSW5maW5pdHk7XG5cdFx0XHRcdFx0bGVmdEJvdW5kc1sgZCArIDMgXSA9IC0gSW5maW5pdHk7XG5cdFx0XHRcdFx0cmlnaHRCb3VuZHNbIGQgXSA9IEluZmluaXR5O1xuXHRcdFx0XHRcdHJpZ2h0Qm91bmRzWyBkICsgMyBdID0gLSBJbmZpbml0eTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0Zm9yICggbGV0IGkgPSBjb3VudCAtIDE7IGkgPj0gMDsgaSAtLSApIHtcblxuXHRcdFx0XHRcdGV4cGFuZEJ5UHJpbWl0aXZlQm91bmRzKCBzd2VlcE9yZGVyWyBpIF0sIHByaW1pdGl2ZUJvdW5kcywgcmlnaHRCb3VuZHMgKTtcblx0XHRcdFx0XHRzd2VlcFJpZ2h0Qm91bmRzLnNldCggcmlnaHRCb3VuZHMsIGkgKiA2ICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdC8vIHN3ZWVwIHRoZSBzcGxpdHMgYmV0d2VlbiBjb25zZWN1dGl2ZSBjZW50ZXJzLCBncm93aW5nIHRoZSBsZWZ0IGJvdW5kcyBhcyB3ZSBnb1xuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCBjb3VudCAtIDE7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRleHBhbmRCeVByaW1pdGl2ZUJvdW5kcyggc3dlZXBPcmRlclsgaSBdLCBwcmltaXRpdmVCb3VuZHMsIGxlZnRCb3VuZHMgKTtcblxuXHRcdFx0XHRcdC8vIGEgcHJpbWl0aXZlIHdob3NlIGNlbnRlciBsaWVzIG9uIHRoZSBzcGxpdCBwbGFuZSBpcyBjb25zaWRlcmVkIHRvIGJlIG9uIHRoZSByaWdodFxuXHRcdFx0XHRcdC8vIHNpZGUsIHNvIGVxdWFsIGNlbnRlcnMgY2Fubm90IGJlIHNwbGl0IGFwYXJ0XG5cdFx0XHRcdFx0Y29uc3QgY2FuZGlkYXRlID0gcHJpbWl0aXZlQm91bmRzWyBzd2VlcE9yZGVyWyBpICsgMSBdICsgMiAqIGEgXTtcblx0XHRcdFx0XHRpZiAoIHByaW1pdGl2ZUJvdW5kc1sgc3dlZXBPcmRlclsgaSBdICsgMiAqIGEgXSA9PT0gY2FuZGlkYXRlICkge1xuXG5cdFx0XHRcdFx0XHRjb250aW51ZTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdC8vIGNoZWNrIHRoZSBjb3N0IG9mIHRoaXMgc3BsaXRcblx0XHRcdFx0XHRjb25zdCBsZWZ0Q291bnQgPSBpICsgMTtcblx0XHRcdFx0XHRjb25zdCByaWdodENvdW50ID0gY291bnQgLSBsZWZ0Q291bnQ7XG5cdFx0XHRcdFx0Y29uc3QgbGVmdFByb2IgPSBjb21wdXRlU3VyZmFjZUFyZWEoIGxlZnRCb3VuZHMgKSAvIHJvb3RTdXJmYWNlQXJlYTtcblx0XHRcdFx0XHRjb25zdCByaWdodFByb2IgPSBjb21wdXRlU3VyZmFjZUFyZWFBdCggc3dlZXBSaWdodEJvdW5kcywgbGVmdENvdW50ICogNiApIC8gcm9vdFN1cmZhY2VBcmVhO1xuXHRcdFx0XHRcdGNvbnN0IGNvc3QgPSBUUkFWRVJTQUxfQ09TVCArIFBSSU1JVElWRV9JTlRFUlNFQ1RfQ09TVCAqIChcblx0XHRcdFx0XHRcdGxlZnRQcm9iICogbGVmdENvdW50ICsgcmlnaHRQcm9iICogcmlnaHRDb3VudFxuXHRcdFx0XHRcdCk7XG5cblx0XHRcdFx0XHRpZiAoIGNvc3QgPCBiZXN0Q29zdCApIHtcblxuXHRcdFx0XHRcdFx0YXhpcyA9IGE7XG5cdFx0XHRcdFx0XHRiZXN0Q29zdCA9IGNvc3Q7XG5cdFx0XHRcdFx0XHRwb3MgPSBjYW5kaWRhdGU7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdC8vIHJlc2V0IHRoZSBiaW5zXG5cdFx0XHRcdGZvciAoIGxldCBpID0gMDsgaSA8IEJJTl9DT1VOVDsgaSArKyApIHtcblxuXHRcdFx0XHRcdGJpbkNvdW50c1sgaSBdID0gMDtcblx0XHRcdFx0XHRmb3IgKCBsZXQgZCA9IDA7IGQgPCAzOyBkICsrICkge1xuXG5cdFx0XHRcdFx0XHRiaW5Cb3VuZHNbIGkgKiA2ICsgZCBdID0gSW5maW5pdHk7XG5cdFx0XHRcdFx0XHRiaW5Cb3VuZHNbIGkgKiA2ICsgZCArIDMgXSA9IC0gSW5maW5pdHk7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdC8vIGl0ZXJhdGUgb3ZlciBhbGwgY2VudGVyIHBvc2l0aW9uc1xuXHRcdFx0XHRmb3IgKCBsZXQgYyA9IGNTdGFydDsgYyA8IGNFbmQ7IGMgKz0gNiApIHtcblxuXHRcdFx0XHRcdGNvbnN0IHRyaUNlbnRlciA9IHByaW1pdGl2ZUJvdW5kc1sgYyArIDIgKiBhIF07XG5cdFx0XHRcdFx0Y29uc3QgcmVsYXRpdmVDZW50ZXIgPSB0cmlDZW50ZXIgLSBheGlzTGVmdDtcblxuXHRcdFx0XHRcdC8vIGluIHRoZSBwYXJ0aXRpb24gZnVuY3Rpb24gaWYgdGhlIGNlbnRyb2lkIGxpZXMgb24gdGhlIHNwbGl0IHBsYW5lIHRoZW4gaXQgaXNcblx0XHRcdFx0XHQvLyBjb25zaWRlcmVkIHRvIGJlIG9uIHRoZSByaWdodCBzaWRlIG9mIHRoZSBzcGxpdFxuXHRcdFx0XHRcdGxldCBiaW5JbmRleCA9IH4gfiAoIHJlbGF0aXZlQ2VudGVyIC8gYmluV2lkdGggKTtcblx0XHRcdFx0XHRpZiAoIGJpbkluZGV4ID49IEJJTl9DT1VOVCApIGJpbkluZGV4ID0gQklOX0NPVU5UIC0gMTtcblxuXHRcdFx0XHRcdGJpbkNvdW50c1sgYmluSW5kZXggXSArKztcblx0XHRcdFx0XHRleHBhbmRCb3VuZHNBdCggYywgcHJpbWl0aXZlQm91bmRzLCBiaW5Cb3VuZHMsIGJpbkluZGV4ICogNiApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHQvLyBjYWNoZSB0aGUgdW5pb25lZCBib3VuZHMgZnJvbSByaWdodCB0byBsZWZ0IHNvIHdlIGRvbid0IGhhdmUgdG8gcmVnZW5lcmF0ZSB0aGVtIGVhY2ggdGltZVxuXHRcdFx0XHRjb25zdCBsYXN0ID0gKCBCSU5fQ09VTlQgLSAxICkgKiA2O1xuXHRcdFx0XHRmb3IgKCBsZXQgZCA9IDA7IGQgPCA2OyBkICsrICkge1xuXG5cdFx0XHRcdFx0YmluUmlnaHRCb3VuZHNbIGxhc3QgKyBkIF0gPSBiaW5Cb3VuZHNbIGxhc3QgKyBkIF07XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdGZvciAoIGxldCBpID0gQklOX0NPVU5UIC0gMjsgaSA+PSAwOyBpIC0tICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgbyA9IGkgKiA2O1xuXHRcdFx0XHRcdGNvbnN0IG5leHQgPSBvICsgNjtcblx0XHRcdFx0XHRmb3IgKCBsZXQgZCA9IDA7IGQgPCAzOyBkICsrICkge1xuXG5cdFx0XHRcdFx0XHRiaW5SaWdodEJvdW5kc1sgbyArIGQgXSA9IE1hdGgubWluKCBiaW5Cb3VuZHNbIG8gKyBkIF0sIGJpblJpZ2h0Qm91bmRzWyBuZXh0ICsgZCBdICk7XG5cdFx0XHRcdFx0XHRiaW5SaWdodEJvdW5kc1sgbyArIGQgKyAzIF0gPSBNYXRoLm1heCggYmluQm91bmRzWyBvICsgZCArIDMgXSwgYmluUmlnaHRCb3VuZHNbIG5leHQgKyBkICsgMyBdICk7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdGxldCBsZWZ0Q291bnQgPSAwO1xuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCBCSU5fQ09VTlQgLSAxOyBpICsrICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgbyA9IGkgKiA2O1xuXHRcdFx0XHRcdGNvbnN0IGJpbkNvdW50ID0gYmluQ291bnRzWyBpIF07XG5cblx0XHRcdFx0XHQvLyBkb24ndCBkbyBhbnl0aGluZyB3aXRoIHRoZSBib3VuZHMgaWYgdGhlIG5ldyBib3VuZHMgaGF2ZSBubyBwcmltaXRpdmVzXG5cdFx0XHRcdFx0aWYgKCBiaW5Db3VudCAhPT0gMCApIHtcblxuXHRcdFx0XHRcdFx0Zm9yICggbGV0IGQgPSAwOyBkIDwgMzsgZCArKyApIHtcblxuXHRcdFx0XHRcdFx0XHRpZiAoIGxlZnRDb3VudCA9PT0gMCApIHtcblxuXHRcdFx0XHRcdFx0XHRcdGxlZnRCb3VuZHNbIGQgXSA9IGJpbkJvdW5kc1sgbyArIGQgXTtcblx0XHRcdFx0XHRcdFx0XHRsZWZ0Qm91bmRzWyBkICsgMyBdID0gYmluQm91bmRzWyBvICsgZCArIDMgXTtcblxuXHRcdFx0XHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0XHRcdFx0bGVmdEJvdW5kc1sgZCBdID0gTWF0aC5taW4oIGxlZnRCb3VuZHNbIGQgXSwgYmluQm91bmRzWyBvICsgZCBdICk7XG5cdFx0XHRcdFx0XHRcdFx0bGVmdEJvdW5kc1sgZCArIDMgXSA9IE1hdGgubWF4KCBsZWZ0Qm91bmRzWyBkICsgMyBdLCBiaW5Cb3VuZHNbIG8gKyBkICsgMyBdICk7XG5cblx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRsZWZ0Q291bnQgKz0gYmluQ291bnQ7XG5cblx0XHRcdFx0XHQvLyBjaGVjayB0aGUgY29zdCBvZiB0aGlzIHNwbGl0XG5cdFx0XHRcdFx0bGV0IGxlZnRQcm9iID0gMDtcblx0XHRcdFx0XHRsZXQgcmlnaHRQcm9iID0gMDtcblxuXHRcdFx0XHRcdGlmICggbGVmdENvdW50ICE9PSAwICkge1xuXG5cdFx0XHRcdFx0XHRsZWZ0UHJvYiA9IGNvbXB1dGVTdXJmYWNlQXJlYSggbGVmdEJvdW5kcyApIC8gcm9vdFN1cmZhY2VBcmVhO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0Y29uc3QgcmlnaHRDb3VudCA9IGNvdW50IC0gbGVmdENvdW50O1xuXHRcdFx0XHRcdGlmICggcmlnaHRDb3VudCAhPT0gMCApIHtcblxuXHRcdFx0XHRcdFx0cmlnaHRQcm9iID0gY29tcHV0ZVN1cmZhY2VBcmVhQXQoIGJpblJpZ2h0Qm91bmRzLCBvICsgNiApIC8gcm9vdFN1cmZhY2VBcmVhO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0Y29uc3QgY29zdCA9IFRSQVZFUlNBTF9DT1NUICsgUFJJTUlUSVZFX0lOVEVSU0VDVF9DT1NUICogKFxuXHRcdFx0XHRcdFx0bGVmdFByb2IgKiBsZWZ0Q291bnQgKyByaWdodFByb2IgKiByaWdodENvdW50XG5cdFx0XHRcdFx0KTtcblxuXHRcdFx0XHRcdGlmICggY29zdCA8IGJlc3RDb3N0ICkge1xuXG5cdFx0XHRcdFx0XHRheGlzID0gYTtcblx0XHRcdFx0XHRcdGJlc3RDb3N0ID0gY29zdDtcblx0XHRcdFx0XHRcdHBvcyA9IGF4aXNMZWZ0ICsgYmluV2lkdGggKyBpICogYmluV2lkdGg7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0fSBlbHNlIHtcblxuXHRcdGNvbnNvbGUud2FybiggYEJWSDogSW52YWxpZCBidWlsZCBzdHJhdGVneSB2YWx1ZSAkeyBzdHJhdGVneSB9IHVzZWQuYCApO1xuXG5cdH1cblxuXHRyZXR1cm4geyBheGlzLCBwb3MgfTtcblxufVxuXG4vLyByZXR1cm5zIHRoZSBhdmVyYWdlIGNvb3JkaW5hdGUgb24gdGhlIHNwZWNpZmllZCBheGlzIG9mIGFsbCB0aGUgcHJvdmlkZWQgcHJpbWl0aXZlc1xuZnVuY3Rpb24gZ2V0QXZlcmFnZSggcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCBheGlzICkge1xuXG5cdGxldCBhdmcgPSAwO1xuXHRjb25zdCBib3VuZHNPZmZzZXQgPSBwcmltaXRpdmVCb3VuZHMub2Zmc2V0O1xuXHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgZW5kID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBlbmQ7IGkgKysgKSB7XG5cblx0XHRhdmcgKz0gcHJpbWl0aXZlQm91bmRzWyAoIGkgLSBib3VuZHNPZmZzZXQgKSAqIDYgKyBheGlzICogMiBdO1xuXG5cdH1cblxuXHRyZXR1cm4gYXZnIC8gY291bnQ7XG5cbn1cbiIsICIvLyByZW9yZGVycyB0aGUgcGFydGl0aW9uIGJ1ZmZlciBzdWNoIHRoYXQgZm9yIGBjb3VudGAgZWxlbWVudHMgYWZ0ZXIgYG9mZnNldGAsIGVsZW1lbnRzIG9uIHRoZSBsZWZ0IHNpZGUgb2YgdGhlIHNwbGl0XG4vLyB3aWxsIGJlIG9uIHRoZSBsZWZ0IGFuZCBlbGVtZW50cyBvbiB0aGUgcmlnaHQgc2lkZSBvZiB0aGUgc3BsaXQgd2lsbCBiZSBvbiB0aGUgcmlnaHQuIHJldHVybnMgdGhlIGluZGV4XG4vLyBvZiB0aGUgZmlyc3QgZWxlbWVudCBvbiB0aGUgcmlnaHQgc2lkZSwgb3Igb2Zmc2V0ICsgY291bnQgaWYgdGhlcmUgYXJlIG5vIGVsZW1lbnRzIG9uIHRoZSByaWdodCBzaWRlLlxuZXhwb3J0IGZ1bmN0aW9uIHBhcnRpdGlvbiggYnVmZmVyLCBzdHJpZGUsIHByaW1pdGl2ZUJvdW5kcywgb2Zmc2V0LCBjb3VudCwgc3BsaXQgKSB7XG5cblx0bGV0IGxlZnQgPSBvZmZzZXQ7XG5cdGxldCByaWdodCA9IG9mZnNldCArIGNvdW50IC0gMTtcblx0Y29uc3QgcG9zID0gc3BsaXQucG9zO1xuXHRjb25zdCBheGlzT2Zmc2V0ID0gc3BsaXQuYXhpcyAqIDI7XG5cdGNvbnN0IGJvdW5kc09mZnNldCA9IHByaW1pdGl2ZUJvdW5kcy5vZmZzZXQgfHwgMDtcblxuXHQvLyBob2FyZSBwYXJ0aXRpb25pbmcsIHNlZSBlLmcuIGh0dHBzOi8vZW4ud2lraXBlZGlhLm9yZy93aWtpL1F1aWNrc29ydCNIb2FyZV9wYXJ0aXRpb25fc2NoZW1lXG5cdHdoaWxlICggdHJ1ZSApIHtcblxuXHRcdHdoaWxlICggbGVmdCA8PSByaWdodCAmJiBwcmltaXRpdmVCb3VuZHNbICggbGVmdCAtIGJvdW5kc09mZnNldCApICogNiArIGF4aXNPZmZzZXQgXSA8IHBvcyApIHtcblxuXHRcdFx0bGVmdCArKztcblxuXHRcdH1cblxuXHRcdC8vIGlmIGEgcHJpbWl0aXZlIGNlbnRlciBsaWVzIG9uIHRoZSBwYXJ0aXRpb24gcGxhbmUgaXQgaXMgY29uc2lkZXJlZCB0byBiZSBvbiB0aGUgcmlnaHQgc2lkZVxuXHRcdHdoaWxlICggbGVmdCA8PSByaWdodCAmJiBwcmltaXRpdmVCb3VuZHNbICggcmlnaHQgLSBib3VuZHNPZmZzZXQgKSAqIDYgKyBheGlzT2Zmc2V0IF0gPj0gcG9zICkge1xuXG5cdFx0XHRyaWdodCAtLTtcblxuXHRcdH1cblxuXHRcdGlmICggbGVmdCA8IHJpZ2h0ICkge1xuXG5cdFx0XHQvLyB3ZSBuZWVkIHRvIHN3YXAgYWxsIG9mIHRoZSBpbmZvcm1hdGlvbiBhc3NvY2lhdGVkIHdpdGggdGhlIHByaW1pdGl2ZXMgYXQgaW5kZXhcblx0XHRcdC8vIGxlZnQgYW5kIHJpZ2h0OyB0aGF0J3MgdGhlIGVsZW1lbnRzIGluIHRoZSBwYXJ0aXRpb24gYnVmZmVyIGFuZCB0aGUgYm91bmRzXG5cdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCBzdHJpZGU7IGkgKysgKSB7XG5cblx0XHRcdFx0bGV0IHQwID0gYnVmZmVyWyBsZWZ0ICogc3RyaWRlICsgaSBdO1xuXHRcdFx0XHRidWZmZXJbIGxlZnQgKiBzdHJpZGUgKyBpIF0gPSBidWZmZXJbIHJpZ2h0ICogc3RyaWRlICsgaSBdO1xuXHRcdFx0XHRidWZmZXJbIHJpZ2h0ICogc3RyaWRlICsgaSBdID0gdDA7XG5cblx0XHRcdH1cblxuXHRcdFx0Ly8gc3dhcCBib3VuZHNcblx0XHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDY7IGkgKysgKSB7XG5cblx0XHRcdFx0Y29uc3QgbCA9IGxlZnQgLSBib3VuZHNPZmZzZXQ7XG5cdFx0XHRcdGNvbnN0IHIgPSByaWdodCAtIGJvdW5kc09mZnNldDtcblx0XHRcdFx0Y29uc3QgdGIgPSBwcmltaXRpdmVCb3VuZHNbIGwgKiA2ICsgaSBdO1xuXHRcdFx0XHRwcmltaXRpdmVCb3VuZHNbIGwgKiA2ICsgaSBdID0gcHJpbWl0aXZlQm91bmRzWyByICogNiArIGkgXTtcblx0XHRcdFx0cHJpbWl0aXZlQm91bmRzWyByICogNiArIGkgXSA9IHRiO1xuXG5cdFx0XHR9XG5cblx0XHRcdGxlZnQgKys7XG5cdFx0XHRyaWdodCAtLTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBsZWZ0O1xuXG5cdFx0fVxuXG5cdH1cblxufVxuIiwgImltcG9ydCB7IGdldEJvdW5kcyB9IGZyb20gJy4vY29tcHV0ZUJvdW5kc1V0aWxzLmpzJztcbmltcG9ydCB7IGdldE9wdGltYWxTcGxpdCB9IGZyb20gJy4vc3BsaXRVdGlscy5qcyc7XG5pbXBvcnQgeyBnZXRMb25nZXN0RWRnZUluZGV4IH0gZnJvbSAnLi4vLi4vdXRpbHMvQXJyYXlCb3hVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgQllURVNfUEVSX05PREUsIFVJTlQzMl9QRVJfTk9ERSwgSVNfTEVBRk5PREVfRkxBRyB9IGZyb20gJy4uL0NvbnN0YW50cy5qcyc7XG5pbXBvcnQgeyBwYXJ0aXRpb24gfSBmcm9tICcuL3NvcnRVdGlscy5qcyc7XG5cbmNvbnN0IE1BWF9QT0lOVEVSID0gTWF0aC5wb3coIDIsIDMyICk7XG5cbi8vIHRoZSBib3VuZHMgYW5kIGNlbnRyb2lkIGJvdW5kcyBvZiB0aGUgbm9kZSBhYm91dCB0byBiZSBzcGxpdFxuY29uc3QgX25vZGVCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IEZsb2F0MzJBcnJheSggNiApO1xuY29uc3QgX2NlbnRyb2lkQm91bmRzID0gLyogQF9fUFVSRV9fICovIG5ldyBGbG9hdDMyQXJyYXkoIDYgKTtcblxuLy8gQnVpbGRzIHRoZSB0cmVlIG92ZXIgdGhlIGdpdmVuIHByaW1pdGl2ZSByYW5nZSBkaXJlY3RseSBpbnRvIGEgcGFja2VkIG5vZGUgYnVmZmVyIGFuZCByZXR1cm5zXG4vLyBpdCB0cmltbWVkIHRvIHRoZSBub2RlcyB3cml0dGVuLiBOb2RlcyBhcmUgd3JpdHRlbiBkZXB0aCBmaXJzdCwgc28gYSBsZWZ0IGNoaWxkIGRpcmVjdGx5IGZvbGxvd3Ncbi8vIGl0cyBwYXJlbnQgYW5kIHRoZSByaWdodCBjaGlsZCBpcyBzdG9yZWQgYXMgYSByZWxhdGl2ZSBub2RlIG9mZnNldC5cbi8vXG4vLyBwYWNrIHN0cnVjdHVyZVxuLy8gYm91bmRpbmdEYXRhICBcdFx0XHRcdDogNiBmbG9hdDMyXG4vLyByaWdodCAvIG9mZnNldCBcdFx0XHRcdDogMSB1aW50MzJcbi8vIHNwbGl0QXhpcyAvIGlzTGVhZiArIGNvdW50IFx0OiAxIHVpbnQzMiAvIDIgdWludDE2XG5leHBvcnQgZnVuY3Rpb24gYnVpbGRUcmVlKCBidmgsIHByaW1pdGl2ZUJvdW5kcywgb2Zmc2V0LCBjb3VudCwgb3B0aW9ucywgbG9hZFJhbmdlICkge1xuXG5cdC8vIGV4cGFuZCB2YXJpYWJsZXNcblx0Y29uc3Qge1xuXHRcdG1heERlcHRoLFxuXHRcdHZlcmJvc2UsXG5cdFx0dGFyZ2V0TGVhZlNpemUsXG5cdFx0X3N0cmljdExlYWZTaXplID0gSW5maW5pdHksXG5cdFx0c3RyYXRlZ3ksXG5cdFx0b25Qcm9ncmVzcyxcblx0XHR1c2VTaGFyZWRBcnJheUJ1ZmZlciA9IGZhbHNlLFxuXHR9ID0gb3B0aW9ucztcblxuXHRjb25zdCBwYXJ0aXRpb25CdWZmZXIgPSBidmgucHJpbWl0aXZlQnVmZmVyO1xuXHRjb25zdCBwYXJ0aXRpb25TdHJpZGUgPSBidmgucHJpbWl0aXZlQnVmZmVyU3RyaWRlO1xuXG5cdC8vIGEgYmluYXJ5IHRyZWUgd2l0aCBhdCBsZWFzdCBvbmUgcHJpbWl0aXZlIHBlciBsZWFmIGhhcyBhdCBtb3N0IDJuIC0gMSBub2Rlcy4gR3JvdXAgcmFuZ2VzIHRoYXRcblx0Ly8gZG9uJ3QgbGluZSB1cCB3aXRoIHRyaWFuZ2xlcyBnaXZlIGEgZnJhY3Rpb25hbCBjb3VudC5cblx0Y29uc3QgQnVmZmVyQ29uc3RydWN0b3IgPSB1c2VTaGFyZWRBcnJheUJ1ZmZlciA/IFNoYXJlZEFycmF5QnVmZmVyIDogQXJyYXlCdWZmZXI7XG5cdGNvbnN0IGJ1ZmZlciA9IG5ldyBCdWZmZXJDb25zdHJ1Y3RvciggQllURVNfUEVSX05PREUgKiBNYXRoLm1heCggMSwgMiAqIE1hdGguY2VpbCggY291bnQgKSAtIDEgKSApO1xuXHRjb25zdCBmbG9hdDMyQXJyYXkgPSBuZXcgRmxvYXQzMkFycmF5KCBidWZmZXIgKTtcblx0Y29uc3QgdWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApO1xuXHRjb25zdCB1aW50MTZBcnJheSA9IG5ldyBVaW50MTZBcnJheSggYnVmZmVyICk7XG5cdGxldCBub2RlQ291bnQgPSAwO1xuXHRsZXQgcmVhY2hlZE1heERlcHRoID0gZmFsc2U7XG5cblx0Z2V0Qm91bmRzKCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgY291bnQsIF9ub2RlQm91bmRzLCBfY2VudHJvaWRCb3VuZHMgKTtcblx0c3BsaXROb2RlKCBvZmZzZXQsIGNvdW50LCAwICk7XG5cdHJldHVybiBidWZmZXIuc2xpY2UoIDAsIG5vZGVDb3VudCAqIEJZVEVTX1BFUl9OT0RFICk7XG5cblx0ZnVuY3Rpb24gdHJpZ2dlclByb2dyZXNzKCBwcmltaXRpdmVzUHJvY2Vzc2VkICkge1xuXG5cdFx0aWYgKCBvblByb2dyZXNzICkge1xuXG5cdFx0XHRvblByb2dyZXNzKCAoIHByaW1pdGl2ZXNQcm9jZXNzZWQgLSBsb2FkUmFuZ2Uub2Zmc2V0ICkgLyBsb2FkUmFuZ2UuY291bnQgKTtcblxuXHRcdH1cblxuXHR9XG5cblx0ZnVuY3Rpb24gd3JpdGVMZWFmKCBub2RlMzIsIG9mZnNldCwgY291bnQgKSB7XG5cblx0XHRjb25zdCBub2RlMTYgPSBub2RlMzIgKiAyO1xuXHRcdHVpbnQzMkFycmF5WyBub2RlMzIgKyA2IF0gPSBvZmZzZXQ7XG5cdFx0dWludDE2QXJyYXlbIG5vZGUxNiArIDE0IF0gPSBjb3VudDtcblx0XHR1aW50MTZBcnJheVsgbm9kZTE2ICsgMTUgXSA9IElTX0xFQUZOT0RFX0ZMQUc7XG5cdFx0dHJpZ2dlclByb2dyZXNzKCBvZmZzZXQgKyBjb3VudCApO1xuXG5cdH1cblxuXHQvLyB3cml0ZXMgdGhlIG5vZGUgd2hvc2UgYm91bmRzIGFyZSBpbiBcIl9ub2RlQm91bmRzXCIgYW5kIGVpdGhlciByZWN1cnNpdmVseSBzcGxpdHMgaXQsIGNyZWF0aW5nIGxlZnQgYW5kIHJpZ2h0XG5cdC8vIHN1YnRyZWVzIGZvciBpdCwgb3IgbWFrZXMgaXQgYSBsZWFmIG5vZGUsIHJlY29yZGluZyB0aGUgb2Zmc2V0IGFuZCBjb3VudCBvZiBpdHMgcHJpbWl0aXZlcy5cblx0ZnVuY3Rpb24gc3BsaXROb2RlKCBvZmZzZXQsIGNvdW50LCBkZXB0aCApIHtcblxuXHRcdGNvbnN0IG5vZGVJbmRleCA9IG5vZGVDb3VudCArKztcblx0XHRjb25zdCBub2RlMzIgPSBub2RlSW5kZXggKiBVSU5UMzJfUEVSX05PREU7XG5cdFx0ZmxvYXQzMkFycmF5LnNldCggX25vZGVCb3VuZHMsIG5vZGUzMiApO1xuXG5cdFx0aWYgKCAhIHJlYWNoZWRNYXhEZXB0aCAmJiBkZXB0aCA+PSBtYXhEZXB0aCApIHtcblxuXHRcdFx0cmVhY2hlZE1heERlcHRoID0gdHJ1ZTtcblx0XHRcdGlmICggdmVyYm9zZSApIHtcblxuXHRcdFx0XHRjb25zb2xlLndhcm4oIGBCVkg6IE1heCBkZXB0aCBvZiAkeyBtYXhEZXB0aCB9IHJlYWNoZWQgd2hlbiBnZW5lcmF0aW5nIEJWSC4gQ29uc2lkZXIgaW5jcmVhc2luZyBtYXhEZXB0aC5gICk7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdC8vIEEgaGFyZCBndWFyYW50ZWUgdGhhdCBubyBsZWFmIGV4Y2VlZHMgXCJfc3RyaWN0TGVhZlNpemVcIiBwcmltaXRpdmVzLiBXaGVuIHRoaXMgbm9kZSBpcyBvdmVyXG5cdFx0Ly8gdGhhdCBsaW1pdCBpdCBtdXN0IGtlZXAgc3BsaXR0aW5nIHJlZ2FyZGxlc3Mgb2YgdGhlIGhldXJpc3RpYy5cblx0XHRjb25zdCBtdXN0U3BsaXQgPSBjb3VudCA+IF9zdHJpY3RMZWFmU2l6ZTtcblxuXHRcdC8vIGVhcmx5IG91dCBpZiB3ZSd2ZSBtZXQgb3VyIGNhcGFjaXR5IC0gdW5sZXNzIHRoZSBzdHJpY3QgZ3VhcmFudGVlIHN0aWxsIHJlcXVpcmVzIGEgc3BsaXRcblx0XHRpZiAoICggY291bnQgPD0gdGFyZ2V0TGVhZlNpemUgJiYgISBtdXN0U3BsaXQgKSB8fCBkZXB0aCA+PSBtYXhEZXB0aCApIHtcblxuXHRcdFx0d3JpdGVMZWFmKCBub2RlMzIsIG9mZnNldCwgY291bnQgKTtcblx0XHRcdHJldHVybjtcblxuXHRcdH1cblxuXHRcdC8vIEZpbmQgd2hlcmUgdG8gc3BsaXQgdGhlIHZvbHVtZVxuXHRcdGNvbnN0IHNwbGl0ID0gZ2V0T3B0aW1hbFNwbGl0KCBfbm9kZUJvdW5kcywgX2NlbnRyb2lkQm91bmRzLCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgY291bnQsIHN0cmF0ZWd5ICk7XG5cdFx0bGV0IHNwbGl0T2Zmc2V0ID0gc3BsaXQuYXhpcyA9PT0gLSAxID8gLSAxIDogcGFydGl0aW9uKCBwYXJ0aXRpb25CdWZmZXIsIHBhcnRpdGlvblN0cmlkZSwgcHJpbWl0aXZlQm91bmRzLCBvZmZzZXQsIGNvdW50LCBzcGxpdCApO1xuXG5cdFx0Ly8gSWYgdGhlIGhldXJpc3RpYyBjYW4ndCBwcm9kdWNlIGEgdXNhYmxlIHNwbGl0IHRoZW4gbWFrZSBhIGxlYWYgdW5sZXNzIHRoZSBzdHJpY3QgZ3VhcmFudGVlIHJlcXVpcmVzIHRoZSBzcGxpdCAtXG5cdFx0Ly8gaW4gd2hpY2ggY2FzZSBmb3JjZSBhbiBhcmJpdHJhcnkgbWVkaWFuIHNwbGl0LiBUaGUgYXhpcyBjb21lcyBmcm9tIHRoZSBub2RlIGJvdW5kcyBzbyBwYXJhbGxlbCBhbmQgc2VyaWFsXG5cdFx0Ly8gYnVpbGRzIHByb2R1Y2UgaWRlbnRpY2FsIHRyZWVzLlxuXHRcdGlmICggc3BsaXQuYXhpcyA9PT0gLSAxIHx8IHNwbGl0T2Zmc2V0ID09PSBvZmZzZXQgfHwgc3BsaXRPZmZzZXQgPT09IG9mZnNldCArIGNvdW50ICkge1xuXG5cdFx0XHRpZiAoICEgbXVzdFNwbGl0ICkge1xuXG5cdFx0XHRcdHdyaXRlTGVhZiggbm9kZTMyLCBvZmZzZXQsIGNvdW50ICk7XG5cdFx0XHRcdHJldHVybjtcblxuXHRcdFx0fVxuXG5cdFx0XHRzcGxpdC5heGlzID0gTWF0aC5tYXgoIDAsIGdldExvbmdlc3RFZGdlSW5kZXgoIF9ub2RlQm91bmRzICkgKTtcblx0XHRcdHNwbGl0T2Zmc2V0ID0gb2Zmc2V0ICsgTWF0aC5tYXgoIDEsIE1hdGguZmxvb3IoIGNvdW50IC8gMiApICk7XG5cblx0XHR9XG5cblx0XHR1aW50MzJBcnJheVsgbm9kZTMyICsgNyBdID0gc3BsaXQuYXhpcztcblxuXHRcdC8vIHRoZSBsZWZ0IGNoaWxkIGRpcmVjdGx5IGZvbGxvd3MgdGhpcyBub2RlXG5cdFx0Y29uc3QgbGVmdENvdW50ID0gc3BsaXRPZmZzZXQgLSBvZmZzZXQ7XG5cdFx0Z2V0Qm91bmRzKCBwcmltaXRpdmVCb3VuZHMsIG9mZnNldCwgbGVmdENvdW50LCBfbm9kZUJvdW5kcywgX2NlbnRyb2lkQm91bmRzICk7XG5cdFx0c3BsaXROb2RlKCBvZmZzZXQsIGxlZnRDb3VudCwgZGVwdGggKyAxICk7XG5cblx0XHQvLyB0aGUgcmlnaHQgY2hpbGQgZm9sbG93cyB0aGUgbGVmdCBzdWJ0cmVlLCBzdG9yZWQgYXMgYW4gb2Zmc2V0IHJlbGF0aXZlIHRvIHRoaXMgbm9kZVxuXHRcdGNvbnN0IHJlbGF0aXZlUmlnaHRJbmRleCA9IG5vZGVDb3VudCAtIG5vZGVJbmRleDtcblx0XHRpZiAoIHJlbGF0aXZlUmlnaHRJbmRleCA+IE1BWF9QT0lOVEVSICkge1xuXG5cdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdNZXNoQlZIOiBDYW5ub3Qgc3RvcmUgcmVsYXRpdmUgY2hpbGQgbm9kZSBvZmZzZXQgZ3JlYXRlciB0aGFuIDMyIGJpdHMuJyApO1xuXG5cdFx0fVxuXG5cdFx0dWludDMyQXJyYXlbIG5vZGUzMiArIDYgXSA9IHJlbGF0aXZlUmlnaHRJbmRleDtcblxuXHRcdGNvbnN0IHJpZ2h0Q291bnQgPSBjb3VudCAtIGxlZnRDb3VudDtcblx0XHRnZXRCb3VuZHMoIHByaW1pdGl2ZUJvdW5kcywgc3BsaXRPZmZzZXQsIHJpZ2h0Q291bnQsIF9ub2RlQm91bmRzLCBfY2VudHJvaWRCb3VuZHMgKTtcblx0XHRzcGxpdE5vZGUoIHNwbGl0T2Zmc2V0LCByaWdodENvdW50LCBkZXB0aCArIDEgKTtcblxuXHR9XG5cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkUGFja2VkVHJlZSggYnZoLCBvcHRpb25zICkge1xuXG5cdC8vIGdldCB0aGUgcmFuZ2Ugb2YgYnVmZmVyIGRhdGEgdG8gY29uc3RydWN0IC8gYXJyYW5nZVxuXHRjb25zdCByb290UmFuZ2VzID0gYnZoLmdldFJvb3RSYW5nZXMoIG9wdGlvbnMucmFuZ2UgKTtcblx0Y29uc3QgZmlyc3RSYW5nZSA9IHJvb3RSYW5nZXNbIDAgXTtcblx0Y29uc3QgbGFzdFJhbmdlID0gcm9vdFJhbmdlc1sgcm9vdFJhbmdlcy5sZW5ndGggLSAxIF07XG5cdGNvbnN0IGZ1bGxSYW5nZSA9IHtcblx0XHRvZmZzZXQ6IGZpcnN0UmFuZ2Uub2Zmc2V0LFxuXHRcdGNvdW50OiBsYXN0UmFuZ2Uub2Zmc2V0ICsgbGFzdFJhbmdlLmNvdW50IC0gZmlyc3RSYW5nZS5vZmZzZXQsXG5cdH07XG5cblx0Ly8gY29uc3RydWN0IHRoZSBwcmltaXRpdmUgYm91bmRzIGZvciBzb3J0aW5nXG5cdGNvbnN0IHByaW1pdGl2ZUJvdW5kcyA9IG5ldyBGbG9hdDMyQXJyYXkoIDYgKiBmdWxsUmFuZ2UuY291bnQgKTtcblx0cHJpbWl0aXZlQm91bmRzLm9mZnNldCA9IGZ1bGxSYW5nZS5vZmZzZXQ7XG5cdGJ2aC5jb21wdXRlUHJpbWl0aXZlQm91bmRzKCBmdWxsUmFuZ2Uub2Zmc2V0LCBmdWxsUmFuZ2UuY291bnQsIHByaW1pdGl2ZUJvdW5kcyApO1xuXG5cdC8vIEJ1aWxkIEJWSCByb290c1xuXHRidmguX3Jvb3RzID0gcm9vdFJhbmdlcy5tYXAoIHJhbmdlID0+IHtcblxuXHRcdHJldHVybiBidWlsZFRyZWUoIGJ2aCwgcHJpbWl0aXZlQm91bmRzLCByYW5nZS5vZmZzZXQsIHJhbmdlLmNvdW50LCBvcHRpb25zLCBmdWxsUmFuZ2UgKTtcblxuXHR9ICk7XG5cbn1cbiIsICJpbXBvcnQgeyBCb3gzIH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgQ09OVEFJTkVELCBVSU5UMzJfUEVSX05PREUgfSBmcm9tICcuLi9Db25zdGFudHMuanMnO1xuaW1wb3J0IHsgYXJyYXlUb0JveCB9IGZyb20gJy4uLy4uL3V0aWxzL0FycmF5Qm94VXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IFByaW1pdGl2ZVBvb2wgfSBmcm9tICcuLi8uLi91dGlscy9QcmltaXRpdmVQb29sLmpzJztcbmltcG9ydCB7IENPVU5ULCBPRkZTRVQsIExFRlRfTk9ERSwgUklHSFRfTk9ERSwgSVNfTEVBRiwgQk9VTkRJTkdfREFUQV9JTkRFWCB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBCdWZmZXJTdGFjayB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclN0YWNrLmpzJztcblxubGV0IF9ib3gxLCBfYm94MjtcbmNvbnN0IGJveFN0YWNrID0gW107XG5jb25zdCBib3hQb29sID0gLyogQF9fUFVSRV9fICovIG5ldyBQcmltaXRpdmVQb29sKCAoKSA9PiBuZXcgQm94MygpICk7XG5cbmV4cG9ydCBmdW5jdGlvbiBzaGFwZWNhc3QoIGJ2aCwgcm9vdCwgaW50ZXJzZWN0c0JvdW5kcywgaW50ZXJzZWN0c1JhbmdlLCBib3VuZHNUcmF2ZXJzZU9yZGVyLCBub2RlT2Zmc2V0ICkge1xuXG5cdC8vIHNldHVwXG5cdF9ib3gxID0gYm94UG9vbC5nZXRQcmltaXRpdmUoKTtcblx0X2JveDIgPSBib3hQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRib3hTdGFjay5wdXNoKCBfYm94MSwgX2JveDIgKTtcblx0QnVmZmVyU3RhY2suc2V0QnVmZmVyKCBidmguX3Jvb3RzWyByb290IF0gKTtcblxuXHRjb25zdCByZXN1bHQgPSBzaGFwZWNhc3RUcmF2ZXJzZSggMCwgYnZoLmdlb21ldHJ5LCBpbnRlcnNlY3RzQm91bmRzLCBpbnRlcnNlY3RzUmFuZ2UsIGJvdW5kc1RyYXZlcnNlT3JkZXIsIG5vZGVPZmZzZXQgKTtcblxuXHQvLyBjbGVhbnVwXG5cdEJ1ZmZlclN0YWNrLmNsZWFyQnVmZmVyKCk7XG5cdGJveFBvb2wucmVsZWFzZVByaW1pdGl2ZSggX2JveDEgKTtcblx0Ym94UG9vbC5yZWxlYXNlUHJpbWl0aXZlKCBfYm94MiApO1xuXHRib3hTdGFjay5wb3AoKTtcblx0Ym94U3RhY2sucG9wKCk7XG5cblx0Y29uc3QgbGVuZ3RoID0gYm94U3RhY2subGVuZ3RoO1xuXHRpZiAoIGxlbmd0aCA+IDAgKSB7XG5cblx0XHRfYm94MiA9IGJveFN0YWNrWyBsZW5ndGggLSAxIF07XG5cdFx0X2JveDEgPSBib3hTdGFja1sgbGVuZ3RoIC0gMiBdO1xuXG5cdH1cblxuXHRyZXR1cm4gcmVzdWx0O1xuXG59XG5cbmZ1bmN0aW9uIHNoYXBlY2FzdFRyYXZlcnNlKFxuXHRub2RlSW5kZXgzMixcblx0Z2VvbWV0cnksXG5cdGludGVyc2VjdHNCb3VuZHNGdW5jLFxuXHRpbnRlcnNlY3RzUmFuZ2VGdW5jLFxuXHRub2RlU2NvcmVGdW5jID0gbnVsbCxcblx0bm9kZUluZGV4T2Zmc2V0ID0gMCwgLy8gb2Zmc2V0IGZvciB1bmlxdWUgbm9kZSBpZGVudGlmaWVyXG5cdGRlcHRoID0gMFxuKSB7XG5cblx0Y29uc3QgeyBmbG9hdDMyQXJyYXksIHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdGxldCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblxuXHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIG5vZGVJbmRleDMyICksIGZsb2F0MzJBcnJheSwgX2JveDEgKTtcblx0XHRyZXR1cm4gaW50ZXJzZWN0c1JhbmdlRnVuYyggb2Zmc2V0LCBjb3VudCwgZmFsc2UsIGRlcHRoLCBub2RlSW5kZXhPZmZzZXQgKyBub2RlSW5kZXgzMiAvIFVJTlQzMl9QRVJfTk9ERSwgX2JveDEgKTtcblxuXHR9IGVsc2Uge1xuXG5cdFx0Y29uc3QgbGVmdCA9IExFRlRfTk9ERSggbm9kZUluZGV4MzIgKTtcblx0XHRjb25zdCByaWdodCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGxldCBjMSA9IGxlZnQ7XG5cdFx0bGV0IGMyID0gcmlnaHQ7XG5cblx0XHRsZXQgc2NvcmUxLCBzY29yZTI7XG5cdFx0bGV0IGJveDEsIGJveDI7XG5cdFx0aWYgKCBub2RlU2NvcmVGdW5jICkge1xuXG5cdFx0XHRib3gxID0gX2JveDE7XG5cdFx0XHRib3gyID0gX2JveDI7XG5cblx0XHRcdC8vIGJvdW5kaW5nIGRhdGEgaXMgbm90IG9mZnNldFxuXHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggYzEgKSwgZmxvYXQzMkFycmF5LCBib3gxICk7XG5cdFx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBjMiApLCBmbG9hdDMyQXJyYXksIGJveDIgKTtcblxuXHRcdFx0c2NvcmUxID0gbm9kZVNjb3JlRnVuYyggYm94MSApO1xuXHRcdFx0c2NvcmUyID0gbm9kZVNjb3JlRnVuYyggYm94MiApO1xuXG5cdFx0XHRpZiAoIHNjb3JlMiA8IHNjb3JlMSApIHtcblxuXHRcdFx0XHRjMSA9IHJpZ2h0O1xuXHRcdFx0XHRjMiA9IGxlZnQ7XG5cblx0XHRcdFx0Y29uc3QgdGVtcCA9IHNjb3JlMTtcblx0XHRcdFx0c2NvcmUxID0gc2NvcmUyO1xuXHRcdFx0XHRzY29yZTIgPSB0ZW1wO1xuXG5cdFx0XHRcdGJveDEgPSBib3gyO1xuXHRcdFx0XHQvLyBib3gyIGlzIGFsd2F5cyBzZXQgYmVmb3JlIHVzZSBiZWxvd1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBDaGVjayBib3ggMSBpbnRlcnNlY3Rpb25cblx0XHRpZiAoICEgYm94MSApIHtcblxuXHRcdFx0Ym94MSA9IF9ib3gxO1xuXHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggYzEgKSwgZmxvYXQzMkFycmF5LCBib3gxICk7XG5cblx0XHR9XG5cblx0XHRjb25zdCBpc0MxTGVhZiA9IElTX0xFQUYoIGMxICogMiwgdWludDE2QXJyYXkgKTtcblx0XHRjb25zdCBjMUludGVyc2VjdGlvbiA9IGludGVyc2VjdHNCb3VuZHNGdW5jKCBib3gxLCBpc0MxTGVhZiwgc2NvcmUxLCBkZXB0aCArIDEsIG5vZGVJbmRleE9mZnNldCArIGMxIC8gVUlOVDMyX1BFUl9OT0RFICk7XG5cblx0XHRsZXQgYzFTdG9wVHJhdmVyc2FsO1xuXHRcdGlmICggYzFJbnRlcnNlY3Rpb24gPT09IENPTlRBSU5FRCApIHtcblxuXHRcdFx0Y29uc3Qgb2Zmc2V0ID0gZ2V0TGVmdE9mZnNldCggYzEgKTtcblx0XHRcdGNvbnN0IGVuZCA9IGdldFJpZ2h0RW5kT2Zmc2V0KCBjMSApO1xuXHRcdFx0Y29uc3QgY291bnQgPSBlbmQgLSBvZmZzZXQ7XG5cblx0XHRcdGMxU3RvcFRyYXZlcnNhbCA9IGludGVyc2VjdHNSYW5nZUZ1bmMoIG9mZnNldCwgY291bnQsIHRydWUsIGRlcHRoICsgMSwgbm9kZUluZGV4T2Zmc2V0ICsgYzEgLyBVSU5UMzJfUEVSX05PREUsIGJveDEgKTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdGMxU3RvcFRyYXZlcnNhbCA9XG5cdFx0XHRcdGMxSW50ZXJzZWN0aW9uICYmXG5cdFx0XHRcdHNoYXBlY2FzdFRyYXZlcnNlKFxuXHRcdFx0XHRcdGMxLFxuXHRcdFx0XHRcdGdlb21ldHJ5LFxuXHRcdFx0XHRcdGludGVyc2VjdHNCb3VuZHNGdW5jLFxuXHRcdFx0XHRcdGludGVyc2VjdHNSYW5nZUZ1bmMsXG5cdFx0XHRcdFx0bm9kZVNjb3JlRnVuYyxcblx0XHRcdFx0XHRub2RlSW5kZXhPZmZzZXQsXG5cdFx0XHRcdFx0ZGVwdGggKyAxXG5cdFx0XHRcdCk7XG5cblx0XHR9XG5cblx0XHRpZiAoIGMxU3RvcFRyYXZlcnNhbCApIHJldHVybiB0cnVlO1xuXG5cdFx0Ly8gQ2hlY2sgYm94IDIgaW50ZXJzZWN0aW9uXG5cdFx0Ly8gY2FjaGVkIGJveDIgd2lsbCBoYXZlIGJlZW4gb3ZlcndyaXR0ZW4gYnkgcHJldmlvdXMgdHJhdmVyc2FsXG5cdFx0Ym94MiA9IF9ib3gyO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGMyICksIGZsb2F0MzJBcnJheSwgYm94MiApO1xuXG5cdFx0Y29uc3QgaXNDMkxlYWYgPSBJU19MRUFGKCBjMiAqIDIsIHVpbnQxNkFycmF5ICk7XG5cdFx0Y29uc3QgYzJJbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RzQm91bmRzRnVuYyggYm94MiwgaXNDMkxlYWYsIHNjb3JlMiwgZGVwdGggKyAxLCBub2RlSW5kZXhPZmZzZXQgKyBjMiAvIFVJTlQzMl9QRVJfTk9ERSApO1xuXG5cdFx0bGV0IGMyU3RvcFRyYXZlcnNhbDtcblx0XHRpZiAoIGMySW50ZXJzZWN0aW9uID09PSBDT05UQUlORUQgKSB7XG5cblx0XHRcdGNvbnN0IG9mZnNldCA9IGdldExlZnRPZmZzZXQoIGMyICk7XG5cdFx0XHRjb25zdCBlbmQgPSBnZXRSaWdodEVuZE9mZnNldCggYzIgKTtcblx0XHRcdGNvbnN0IGNvdW50ID0gZW5kIC0gb2Zmc2V0O1xuXG5cdFx0XHRjMlN0b3BUcmF2ZXJzYWwgPSBpbnRlcnNlY3RzUmFuZ2VGdW5jKCBvZmZzZXQsIGNvdW50LCB0cnVlLCBkZXB0aCArIDEsIG5vZGVJbmRleE9mZnNldCArIGMyIC8gVUlOVDMyX1BFUl9OT0RFLCBib3gyICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRjMlN0b3BUcmF2ZXJzYWwgPVxuXHRcdFx0XHRjMkludGVyc2VjdGlvbiAmJlxuXHRcdFx0XHRzaGFwZWNhc3RUcmF2ZXJzZShcblx0XHRcdFx0XHRjMixcblx0XHRcdFx0XHRnZW9tZXRyeSxcblx0XHRcdFx0XHRpbnRlcnNlY3RzQm91bmRzRnVuYyxcblx0XHRcdFx0XHRpbnRlcnNlY3RzUmFuZ2VGdW5jLFxuXHRcdFx0XHRcdG5vZGVTY29yZUZ1bmMsXG5cdFx0XHRcdFx0bm9kZUluZGV4T2Zmc2V0LFxuXHRcdFx0XHRcdGRlcHRoICsgMVxuXHRcdFx0XHQpO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCBjMlN0b3BUcmF2ZXJzYWwgKSByZXR1cm4gdHJ1ZTtcblxuXHRcdHJldHVybiBmYWxzZTtcblxuXHRcdC8vIERlZmluZSB0aGVzZSBpbnNpZGUgdGhlIGZ1bmN0aW9uIHNvIGl0IGhhcyBhY2Nlc3MgdG8gdGhlIGxvY2FsIHZhcmlhYmxlcyBuZWVkZWRcblx0XHQvLyB3aGVuIGNvbnZlcnRpbmcgdG8gdGhlIGJ1ZmZlciBlcXVpdmFsZW50c1xuXHRcdGZ1bmN0aW9uIGdldExlZnRPZmZzZXQoIG5vZGVJbmRleDMyICkge1xuXG5cdFx0XHRjb25zdCB7IHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdFx0XHRsZXQgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cblx0XHRcdC8vIHRyYXZlcnNlIHVudGlsIHdlIGZpbmQgYSBsZWFmXG5cdFx0XHR3aGlsZSAoICEgSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICkgKSB7XG5cblx0XHRcdFx0bm9kZUluZGV4MzIgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0XHRcdG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0fVxuXG5cdFx0ZnVuY3Rpb24gZ2V0UmlnaHRFbmRPZmZzZXQoIG5vZGVJbmRleDMyICkge1xuXG5cdFx0XHRjb25zdCB7IHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdFx0XHRsZXQgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cblx0XHRcdC8vIHRyYXZlcnNlIHVudGlsIHdlIGZpbmQgYSBsZWFmXG5cdFx0XHR3aGlsZSAoICEgSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICkgKSB7XG5cblx0XHRcdFx0Ly8gYWRqdXN0IG9mZnNldCB0byBwb2ludCB0byB0aGUgcmlnaHQgbm9kZVxuXHRcdFx0XHRub2RlSW5kZXgzMiA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdFx0XHRub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblxuXHRcdFx0fVxuXG5cdFx0XHQvLyByZXR1cm4gdGhlIGVuZCBvZmZzZXQgb2YgdGhlIHRyaWFuZ2xlIHJhbmdlXG5cdFx0XHRyZXR1cm4gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKSArIENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblxuXHRcdH1cblxuXHR9XG5cbn1cbiIsICJleHBvcnQgY2xhc3MgUHJpbWl0aXZlUG9vbCB7XG5cblx0Y29uc3RydWN0b3IoIGdldE5ld1ByaW1pdGl2ZSApIHtcblxuXHRcdHRoaXMuX2dldE5ld1ByaW1pdGl2ZSA9IGdldE5ld1ByaW1pdGl2ZTtcblx0XHR0aGlzLl9wcmltaXRpdmVzID0gW107XG5cblx0fVxuXG5cdGdldFByaW1pdGl2ZSgpIHtcblxuXHRcdGNvbnN0IHByaW1pdGl2ZXMgPSB0aGlzLl9wcmltaXRpdmVzO1xuXHRcdGlmICggcHJpbWl0aXZlcy5sZW5ndGggPT09IDAgKSB7XG5cblx0XHRcdHJldHVybiB0aGlzLl9nZXROZXdQcmltaXRpdmUoKTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBwcmltaXRpdmVzLnBvcCgpO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRyZWxlYXNlUHJpbWl0aXZlKCBwcmltaXRpdmUgKSB7XG5cblx0XHR0aGlzLl9wcmltaXRpdmVzLnB1c2goIHByaW1pdGl2ZSApO1xuXG5cdH1cblxufVxuIiwgImNsYXNzIF9CdWZmZXJTdGFjayB7XG5cblx0Y29uc3RydWN0b3IoKSB7XG5cblx0XHR0aGlzLmZsb2F0MzJBcnJheSA9IG51bGw7XG5cdFx0dGhpcy51aW50MTZBcnJheSA9IG51bGw7XG5cdFx0dGhpcy51aW50MzJBcnJheSA9IG51bGw7XG5cblx0XHRjb25zdCBzdGFjayA9IFtdO1xuXHRcdGxldCBwcmV2QnVmZmVyID0gbnVsbDtcblx0XHR0aGlzLnNldEJ1ZmZlciA9IGJ1ZmZlciA9PiB7XG5cblx0XHRcdGlmICggcHJldkJ1ZmZlciApIHtcblxuXHRcdFx0XHRzdGFjay5wdXNoKCBwcmV2QnVmZmVyICk7XG5cblx0XHRcdH1cblxuXHRcdFx0cHJldkJ1ZmZlciA9IGJ1ZmZlcjtcblx0XHRcdHRoaXMuZmxvYXQzMkFycmF5ID0gbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyICk7XG5cdFx0XHR0aGlzLnVpbnQxNkFycmF5ID0gbmV3IFVpbnQxNkFycmF5KCBidWZmZXIgKTtcblx0XHRcdHRoaXMudWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApO1xuXG5cdFx0fTtcblxuXHRcdHRoaXMuY2xlYXJCdWZmZXIgPSAoKSA9PiB7XG5cblx0XHRcdHByZXZCdWZmZXIgPSBudWxsO1xuXHRcdFx0dGhpcy5mbG9hdDMyQXJyYXkgPSBudWxsO1xuXHRcdFx0dGhpcy51aW50MTZBcnJheSA9IG51bGw7XG5cdFx0XHR0aGlzLnVpbnQzMkFycmF5ID0gbnVsbDtcblxuXHRcdFx0aWYgKCBzdGFjay5sZW5ndGggIT09IDAgKSB7XG5cblx0XHRcdFx0dGhpcy5zZXRCdWZmZXIoIHN0YWNrLnBvcCgpICk7XG5cblx0XHRcdH1cblxuXHRcdH07XG5cblx0fVxuXG59XG5cbmV4cG9ydCBjb25zdCBCdWZmZXJTdGFjayA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgX0J1ZmZlclN0YWNrKCk7XG4iLCAiaW1wb3J0IHsgQm94MywgTWF0cml4NCB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEJ1ZmZlclN0YWNrIH0gZnJvbSAnLi4vdXRpbHMvQnVmZmVyU3RhY2suanMnO1xuaW1wb3J0IHsgQk9VTkRJTkdfREFUQV9JTkRFWCwgQ09VTlQsIElTX0xFQUYsIExFRlRfTk9ERSwgT0ZGU0VULCBSSUdIVF9OT0RFIH0gZnJvbSAnLi4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IGFycmF5VG9Cb3ggfSBmcm9tICcuLi8uLi91dGlscy9BcnJheUJveFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBQcmltaXRpdmVQb29sIH0gZnJvbSAnLi4vLi4vdXRpbHMvUHJpbWl0aXZlUG9vbC5qcyc7XG5pbXBvcnQgeyBCWVRFU19QRVJfTk9ERSwgVUlOVDMyX1BFUl9OT0RFIH0gZnJvbSAnLi4vQ29uc3RhbnRzLmpzJztcblxuY29uc3QgX2J1ZmZlclN0YWNrMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQnVmZmVyU3RhY2suY29uc3RydWN0b3IoKTtcbmNvbnN0IF9idWZmZXJTdGFjazIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEJ1ZmZlclN0YWNrLmNvbnN0cnVjdG9yKCk7XG5jb25zdCBfYm94UG9vbCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgUHJpbWl0aXZlUG9vbCggKCkgPT4gbmV3IEJveDMoKSApO1xuY29uc3QgX2xlZnRCb3gxID0gLyogQF9fUFVSRV9fICovIG5ldyBCb3gzKCk7XG5jb25zdCBfcmlnaHRCb3gxID0gLyogQF9fUFVSRV9fICovIG5ldyBCb3gzKCk7XG5cbmNvbnN0IF9sZWZ0Qm94MiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQm94MygpO1xuY29uc3QgX3JpZ2h0Qm94MiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQm94MygpO1xuXG5sZXQgX2FjdGl2ZSA9IGZhbHNlO1xuXG5leHBvcnQgZnVuY3Rpb24gYnZoY2FzdCggYnZoLCBvdGhlckJ2aCwgbWF0cml4VG9Mb2NhbCwgaW50ZXJzZWN0c1JhbmdlcyApIHtcblxuXHRpZiAoIF9hY3RpdmUgKSB7XG5cblx0XHR0aHJvdyBuZXcgRXJyb3IoICdNZXNoQlZIOiBSZWN1cnNpdmUgY2FsbHMgdG8gYnZoY2FzdCBub3Qgc3VwcG9ydGVkLicgKTtcblxuXHR9XG5cblx0X2FjdGl2ZSA9IHRydWU7XG5cblx0Y29uc3Qgcm9vdHMgPSBidmguX3Jvb3RzO1xuXHRjb25zdCBvdGhlclJvb3RzID0gb3RoZXJCdmguX3Jvb3RzO1xuXHRsZXQgcmVzdWx0O1xuXHRsZXQgbm9kZU9mZnNldDEgPSAwO1xuXHRsZXQgbm9kZU9mZnNldDIgPSAwO1xuXHRjb25zdCBpbnZNYXQgPSBuZXcgTWF0cml4NCgpLmNvcHkoIG1hdHJpeFRvTG9jYWwgKS5pbnZlcnQoKTtcblxuXHQvLyBpdGVyYXRlIG92ZXIgdGhlIGZpcnN0IHNldCBvZiByb290c1xuXHRmb3IgKCBsZXQgaSA9IDAsIGlsID0gcm9vdHMubGVuZ3RoOyBpIDwgaWw7IGkgKysgKSB7XG5cblx0XHRfYnVmZmVyU3RhY2sxLnNldEJ1ZmZlciggcm9vdHNbIGkgXSApO1xuXHRcdG5vZGVPZmZzZXQyID0gMDtcblxuXHRcdC8vIHByZXAgdGhlIGluaXRpYWwgcm9vdCBib3hcblx0XHRjb25zdCBsb2NhbEJveCA9IF9ib3hQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIDAgKSwgX2J1ZmZlclN0YWNrMS5mbG9hdDMyQXJyYXksIGxvY2FsQm94ICk7XG5cdFx0bG9jYWxCb3guYXBwbHlNYXRyaXg0KCBpbnZNYXQgKTtcblxuXHRcdC8vIGl0ZXJhdGUgb3ZlciB0aGUgc2Vjb25kIHNldCBvZiByb290c1xuXHRcdGZvciAoIGxldCBqID0gMCwgamwgPSBvdGhlclJvb3RzLmxlbmd0aDsgaiA8IGpsOyBqICsrICkge1xuXG5cdFx0XHRfYnVmZmVyU3RhY2syLnNldEJ1ZmZlciggb3RoZXJSb290c1sgaiBdICk7XG5cblx0XHRcdHJlc3VsdCA9IF90cmF2ZXJzZShcblx0XHRcdFx0MCwgMCwgbWF0cml4VG9Mb2NhbCwgaW52TWF0LCBpbnRlcnNlY3RzUmFuZ2VzLFxuXHRcdFx0XHRub2RlT2Zmc2V0MSwgbm9kZU9mZnNldDIsIDAsIDAsXG5cdFx0XHRcdGxvY2FsQm94LFxuXHRcdFx0KTtcblxuXHRcdFx0X2J1ZmZlclN0YWNrMi5jbGVhckJ1ZmZlcigpO1xuXHRcdFx0bm9kZU9mZnNldDIgKz0gb3RoZXJSb290c1sgaiBdLmJ5dGVMZW5ndGggLyBCWVRFU19QRVJfTk9ERTtcblxuXHRcdFx0aWYgKCByZXN1bHQgKSB7XG5cblx0XHRcdFx0YnJlYWs7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdC8vIHJlbGVhc2Ugc3RhY2sgaW5mb1xuXHRcdF9ib3hQb29sLnJlbGVhc2VQcmltaXRpdmUoIGxvY2FsQm94ICk7XG5cdFx0X2J1ZmZlclN0YWNrMS5jbGVhckJ1ZmZlcigpO1xuXHRcdG5vZGVPZmZzZXQxICs9IHJvb3RzWyBpIF0uYnl0ZUxlbmd0aCAvIEJZVEVTX1BFUl9OT0RFO1xuXG5cdFx0aWYgKCByZXN1bHQgKSB7XG5cblx0XHRcdGJyZWFrO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRfYWN0aXZlID0gZmFsc2U7XG5cdHJldHVybiByZXN1bHQ7XG5cbn1cblxuZnVuY3Rpb24gX3RyYXZlcnNlKFxuXHRub2RlMUluZGV4MzIsXG5cdG5vZGUySW5kZXgzMixcblx0bWF0cml4MnRvMSxcblx0bWF0cml4MXRvMixcblx0aW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cblx0Ly8gb2Zmc2V0cyBmb3IgaWRzXG5cdG5vZGUxSW5kZXhPZmZzZXQgPSAwLFxuXHRub2RlMkluZGV4T2Zmc2V0ID0gMCxcblxuXHQvLyB0cmVlIGRlcHRoXG5cdGRlcHRoMSA9IDAsXG5cdGRlcHRoMiA9IDAsXG5cblx0Y3VyckJveCA9IG51bGwsXG5cdHJldmVyc2VkID0gZmFsc2UsXG5cbikge1xuXG5cdC8vIGdldCB0aGUgYnVmZmVyIHN0YWNrcyBhc3NvY2lhdGVkIHdpdGggdGhlIGN1cnJlbnQgaW5kaWNlc1xuXHRsZXQgYnVmZmVyU3RhY2sxLCBidWZmZXJTdGFjazI7XG5cdGlmICggcmV2ZXJzZWQgKSB7XG5cblx0XHRidWZmZXJTdGFjazEgPSBfYnVmZmVyU3RhY2syO1xuXHRcdGJ1ZmZlclN0YWNrMiA9IF9idWZmZXJTdGFjazE7XG5cblx0fSBlbHNlIHtcblxuXHRcdGJ1ZmZlclN0YWNrMSA9IF9idWZmZXJTdGFjazE7XG5cdFx0YnVmZmVyU3RhY2syID0gX2J1ZmZlclN0YWNrMjtcblxuXHR9XG5cblx0Ly8gZ2V0IHRoZSBsb2NhbCBpbnN0YW5jZXMgb2YgdGhlIHR5cGVkIGJ1ZmZlcnNcblx0Y29uc3Rcblx0XHRmbG9hdDMyQXJyYXkxID0gYnVmZmVyU3RhY2sxLmZsb2F0MzJBcnJheSxcblx0XHR1aW50MzJBcnJheTEgPSBidWZmZXJTdGFjazEudWludDMyQXJyYXksXG5cdFx0dWludDE2QXJyYXkxID0gYnVmZmVyU3RhY2sxLnVpbnQxNkFycmF5LFxuXHRcdGZsb2F0MzJBcnJheTIgPSBidWZmZXJTdGFjazIuZmxvYXQzMkFycmF5LFxuXHRcdHVpbnQzMkFycmF5MiA9IGJ1ZmZlclN0YWNrMi51aW50MzJBcnJheSxcblx0XHR1aW50MTZBcnJheTIgPSBidWZmZXJTdGFjazIudWludDE2QXJyYXk7XG5cblx0Y29uc3Qgbm9kZTFJbmRleDE2ID0gbm9kZTFJbmRleDMyICogMjtcblx0Y29uc3Qgbm9kZTJJbmRleDE2ID0gbm9kZTJJbmRleDMyICogMjtcblx0Y29uc3QgaXNMZWFmMSA9IElTX0xFQUYoIG5vZGUxSW5kZXgxNiwgdWludDE2QXJyYXkxICk7XG5cdGNvbnN0IGlzTGVhZjIgPSBJU19MRUFGKCBub2RlMkluZGV4MTYsIHVpbnQxNkFycmF5MiApO1xuXHRsZXQgcmVzdWx0ID0gZmFsc2U7XG5cdGlmICggaXNMZWFmMiAmJiBpc0xlYWYxICkge1xuXG5cdFx0Ly8gaWYgYm90aCBib3VuZHMgYXJlIGxlYWYgbm9kZXMgdGhlbiBmaXJlIHRoZSBjYWxsYmFjayBpZiB0aGUgYm94ZXMgaW50ZXJzZWN0XG5cdFx0Ly8gTm90ZSB0aGUgXCJub2RlSW5kZXhcIiB2YWx1ZXMgYXJlIGp1c3QgaW50ZW5kZWQgdG8gYmUgdXNlZCBhcyB1bmlxdWUgaWRlbnRpZmllcnMgaW4gdGhlIHRyZWUgYW5kXG5cdFx0Ly8gbm90IHVzZWQgZm9yIGFjY2Vzc2luZyBkYXRhXG5cdFx0aWYgKCByZXZlcnNlZCApIHtcblxuXHRcdFx0cmVzdWx0ID0gaW50ZXJzZWN0c1Jhbmdlc0Z1bmMoXG5cdFx0XHRcdE9GRlNFVCggbm9kZTJJbmRleDMyLCB1aW50MzJBcnJheTIgKSwgQ09VTlQoIG5vZGUySW5kZXgzMiAqIDIsIHVpbnQxNkFycmF5MiApLFxuXHRcdFx0XHRPRkZTRVQoIG5vZGUxSW5kZXgzMiwgdWludDMyQXJyYXkxICksIENPVU5UKCBub2RlMUluZGV4MzIgKiAyLCB1aW50MTZBcnJheTEgKSxcblx0XHRcdFx0ZGVwdGgyLCBub2RlMkluZGV4T2Zmc2V0ICsgbm9kZTJJbmRleDMyIC8gVUlOVDMyX1BFUl9OT0RFLFxuXHRcdFx0XHRkZXB0aDEsIG5vZGUxSW5kZXhPZmZzZXQgKyBub2RlMUluZGV4MzIgLyBVSU5UMzJfUEVSX05PREUsXG5cdFx0XHQpO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cmVzdWx0ID0gaW50ZXJzZWN0c1Jhbmdlc0Z1bmMoXG5cdFx0XHRcdE9GRlNFVCggbm9kZTFJbmRleDMyLCB1aW50MzJBcnJheTEgKSwgQ09VTlQoIG5vZGUxSW5kZXgzMiAqIDIsIHVpbnQxNkFycmF5MSApLFxuXHRcdFx0XHRPRkZTRVQoIG5vZGUySW5kZXgzMiwgdWludDMyQXJyYXkyICksIENPVU5UKCBub2RlMkluZGV4MzIgKiAyLCB1aW50MTZBcnJheTIgKSxcblx0XHRcdFx0ZGVwdGgxLCBub2RlMUluZGV4T2Zmc2V0ICsgbm9kZTFJbmRleDMyIC8gVUlOVDMyX1BFUl9OT0RFLFxuXHRcdFx0XHRkZXB0aDIsIG5vZGUySW5kZXhPZmZzZXQgKyBub2RlMkluZGV4MzIgLyBVSU5UMzJfUEVSX05PREUsXG5cdFx0XHQpO1xuXG5cdFx0fVxuXG5cdH0gZWxzZSBpZiAoIGlzTGVhZjIgKSB7XG5cblx0XHQvLyBTV0FQXG5cdFx0Ly8gSWYgd2UndmUgdHJhdmVyc2VkIHRvIHRoZSBsZWFmIG5vZGUgb24gdGhlIG90aGVyIGJ2aCB0aGVuIHdlIG5lZWQgdG8gc3dhcCBvdmVyXG5cdFx0Ly8gdG8gdHJhdmVyc2UgZG93biB0aGUgZmlyc3Qgb25lXG5cblx0XHQvLyBnZXQgdGhlIG5ldyBib3ggdG8gdXNlXG5cdFx0Y29uc3QgbmV3Qm94ID0gX2JveFBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggbm9kZTJJbmRleDMyICksIGZsb2F0MzJBcnJheTIsIG5ld0JveCApO1xuXHRcdG5ld0JveC5hcHBseU1hdHJpeDQoIG1hdHJpeDJ0bzEgKTtcblxuXHRcdC8vIGdldCB0aGUgY2hpbGQgYm91bmRzIHRvIGNoZWNrIGJlZm9yZSB0cmF2ZXJzYWxcblx0XHRjb25zdCBjbDEgPSBMRUZUX05PREUoIG5vZGUxSW5kZXgzMiApO1xuXHRcdGNvbnN0IGNyMSA9IFJJR0hUX05PREUoIG5vZGUxSW5kZXgzMiwgdWludDMyQXJyYXkxICk7XG5cdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggY2wxICksIGZsb2F0MzJBcnJheTEsIF9sZWZ0Qm94MSApO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNyMSApLCBmbG9hdDMyQXJyYXkxLCBfcmlnaHRCb3gxICk7XG5cblx0XHQvLyBwcmVjb21wdXRlIHRoZSBpbnRlcnNlY3Rpb25zIG90aGVyd2lzZSB0aGUgZ2xvYmFsIGJveGVzIHdpbGwgYmUgbW9kaWZpZWQgZHVyaW5nIHRyYXZlcnNhbFxuXHRcdGNvbnN0IGludGVyc2VjdENsMSA9IG5ld0JveC5pbnRlcnNlY3RzQm94KCBfbGVmdEJveDEgKTtcblx0XHRjb25zdCBpbnRlcnNlY3RDcjEgPSBuZXdCb3guaW50ZXJzZWN0c0JveCggX3JpZ2h0Qm94MSApO1xuXHRcdHJlc3VsdCA9IChcblx0XHRcdGludGVyc2VjdENsMSAmJiBfdHJhdmVyc2UoXG5cdFx0XHRcdG5vZGUySW5kZXgzMiwgY2wxLCBtYXRyaXgxdG8yLCBtYXRyaXgydG8xLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0bm9kZTJJbmRleE9mZnNldCwgbm9kZTFJbmRleE9mZnNldCwgZGVwdGgyLCBkZXB0aDEgKyAxLFxuXHRcdFx0XHRuZXdCb3gsICEgcmV2ZXJzZWQsXG5cdFx0XHQpXG5cdFx0KSB8fCAoXG5cdFx0XHRpbnRlcnNlY3RDcjEgJiYgX3RyYXZlcnNlKFxuXHRcdFx0XHRub2RlMkluZGV4MzIsIGNyMSwgbWF0cml4MXRvMiwgbWF0cml4MnRvMSwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdG5vZGUySW5kZXhPZmZzZXQsIG5vZGUxSW5kZXhPZmZzZXQsIGRlcHRoMiwgZGVwdGgxICsgMSxcblx0XHRcdFx0bmV3Qm94LCAhIHJldmVyc2VkLFxuXHRcdFx0KVxuXHRcdCk7XG5cblx0XHRfYm94UG9vbC5yZWxlYXNlUHJpbWl0aXZlKCBuZXdCb3ggKTtcblxuXHR9IGVsc2Uge1xuXG5cdFx0Ly8gaWYgbmVpdGhlciBhcmUgbGVhdmVzIHRoZW4gd2Ugc2hvdWxkIHN3YXAgaWYgb25lIG9mIHRoZSBjaGlsZHJlbiBkb2VzIG5vdFxuXHRcdC8vIGludGVyc2VjdCB3aXRoIHRoZSBjdXJyZW50IGJvdW5kc1xuXG5cdFx0Ly8gZ2V0IHRoZSBjaGlsZCBib3VuZHMgdG8gY2hlY2tcblx0XHRjb25zdCBjbDIgPSBMRUZUX05PREUoIG5vZGUySW5kZXgzMiApO1xuXHRcdGNvbnN0IGNyMiA9IFJJR0hUX05PREUoIG5vZGUySW5kZXgzMiwgdWludDMyQXJyYXkyICk7XG5cdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggY2wyICksIGZsb2F0MzJBcnJheTIsIF9sZWZ0Qm94MiApO1xuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNyMiApLCBmbG9hdDMyQXJyYXkyLCBfcmlnaHRCb3gyICk7XG5cblx0XHRjb25zdCBsZWZ0SW50ZXJzZWN0cyA9IGN1cnJCb3guaW50ZXJzZWN0c0JveCggX2xlZnRCb3gyICk7XG5cdFx0Y29uc3QgcmlnaHRJbnRlcnNlY3RzID0gY3VyckJveC5pbnRlcnNlY3RzQm94KCBfcmlnaHRCb3gyICk7XG5cdFx0aWYgKCBsZWZ0SW50ZXJzZWN0cyAmJiByaWdodEludGVyc2VjdHMgKSB7XG5cblx0XHRcdC8vIGNvbnRpbnVlIHRvIHRyYXZlcnNlIGJvdGggY2hpbGRyZW4gaWYgdGhleSBib3RoIGludGVyc2VjdFxuXHRcdFx0cmVzdWx0ID0gX3RyYXZlcnNlKFxuXHRcdFx0XHRub2RlMUluZGV4MzIsIGNsMiwgbWF0cml4MnRvMSwgbWF0cml4MXRvMiwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdG5vZGUxSW5kZXhPZmZzZXQsIG5vZGUySW5kZXhPZmZzZXQsIGRlcHRoMSwgZGVwdGgyICsgMSxcblx0XHRcdFx0Y3VyckJveCwgcmV2ZXJzZWQsXG5cdFx0XHQpIHx8IF90cmF2ZXJzZShcblx0XHRcdFx0bm9kZTFJbmRleDMyLCBjcjIsIG1hdHJpeDJ0bzEsIG1hdHJpeDF0bzIsIGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXHRcdFx0XHRub2RlMUluZGV4T2Zmc2V0LCBub2RlMkluZGV4T2Zmc2V0LCBkZXB0aDEsIGRlcHRoMiArIDEsXG5cdFx0XHRcdGN1cnJCb3gsIHJldmVyc2VkLFxuXHRcdFx0KTtcblxuXHRcdH0gZWxzZSBpZiAoIGxlZnRJbnRlcnNlY3RzICkge1xuXG5cdFx0XHRpZiAoIGlzTGVhZjEgKSB7XG5cblx0XHRcdFx0Ly8gaWYgdGhlIGN1cnJlbnQgYm94IGlzIGEgbGVhZiB0aGVuIGp1c3QgY29udGludWVcblx0XHRcdFx0cmVzdWx0ID0gX3RyYXZlcnNlKFxuXHRcdFx0XHRcdG5vZGUxSW5kZXgzMiwgY2wyLCBtYXRyaXgydG8xLCBtYXRyaXgxdG8yLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0XHRub2RlMUluZGV4T2Zmc2V0LCBub2RlMkluZGV4T2Zmc2V0LCBkZXB0aDEsIGRlcHRoMiArIDEsXG5cdFx0XHRcdFx0Y3VyckJveCwgcmV2ZXJzZWQsXG5cdFx0XHRcdCk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0Ly8gU1dBUFxuXHRcdFx0XHQvLyBpZiBvbmx5IG9uZSBib3ggaW50ZXJzZWN0cyB0aGVuIHdlIGhhdmUgdG8gc3dhcCB0byB0aGUgb3RoZXIgYnZoIHRvIGNvbnRpbnVlXG5cdFx0XHRcdGNvbnN0IG5ld0JveCA9IF9ib3hQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRcdFx0XHRuZXdCb3guY29weSggX2xlZnRCb3gyICkuYXBwbHlNYXRyaXg0KCBtYXRyaXgydG8xICk7XG5cblx0XHRcdFx0Y29uc3QgY2wxID0gTEVGVF9OT0RFKCBub2RlMUluZGV4MzIgKTtcblx0XHRcdFx0Y29uc3QgY3IxID0gUklHSFRfTk9ERSggbm9kZTFJbmRleDMyLCB1aW50MzJBcnJheTEgKTtcblx0XHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggY2wxICksIGZsb2F0MzJBcnJheTEsIF9sZWZ0Qm94MSApO1xuXHRcdFx0XHRhcnJheVRvQm94KCBCT1VORElOR19EQVRBX0lOREVYKCBjcjEgKSwgZmxvYXQzMkFycmF5MSwgX3JpZ2h0Qm94MSApO1xuXG5cdFx0XHRcdC8vIHByZWNvbXB1dGUgdGhlIGludGVyc2VjdGlvbnMgb3RoZXJ3aXNlIHRoZSBnbG9iYWwgYm94ZXMgd2lsbCBiZSBtb2RpZmllZCBkdXJpbmcgdHJhdmVyc2FsXG5cdFx0XHRcdGNvbnN0IGludGVyc2VjdENsMSA9IG5ld0JveC5pbnRlcnNlY3RzQm94KCBfbGVmdEJveDEgKTtcblx0XHRcdFx0Y29uc3QgaW50ZXJzZWN0Q3IxID0gbmV3Qm94LmludGVyc2VjdHNCb3goIF9yaWdodEJveDEgKTtcblx0XHRcdFx0cmVzdWx0ID0gKFxuXHRcdFx0XHRcdGludGVyc2VjdENsMSAmJiBfdHJhdmVyc2UoXG5cdFx0XHRcdFx0XHRjbDIsIGNsMSwgbWF0cml4MXRvMiwgbWF0cml4MnRvMSwgaW50ZXJzZWN0c1Jhbmdlc0Z1bmMsXG5cdFx0XHRcdFx0XHRub2RlMkluZGV4T2Zmc2V0LCBub2RlMUluZGV4T2Zmc2V0LCBkZXB0aDIsIGRlcHRoMSArIDEsXG5cdFx0XHRcdFx0XHRuZXdCb3gsICEgcmV2ZXJzZWQsXG5cdFx0XHRcdFx0KVxuXHRcdFx0XHQpIHx8IChcblx0XHRcdFx0XHRpbnRlcnNlY3RDcjEgJiYgX3RyYXZlcnNlKFxuXHRcdFx0XHRcdFx0Y2wyLCBjcjEsIG1hdHJpeDF0bzIsIG1hdHJpeDJ0bzEsIGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXHRcdFx0XHRcdFx0bm9kZTJJbmRleE9mZnNldCwgbm9kZTFJbmRleE9mZnNldCwgZGVwdGgyLCBkZXB0aDEgKyAxLFxuXHRcdFx0XHRcdFx0bmV3Qm94LCAhIHJldmVyc2VkLFxuXHRcdFx0XHRcdClcblx0XHRcdFx0KTtcblxuXHRcdFx0XHRfYm94UG9vbC5yZWxlYXNlUHJpbWl0aXZlKCBuZXdCb3ggKTtcblxuXHRcdFx0fVxuXG5cdFx0fSBlbHNlIGlmICggcmlnaHRJbnRlcnNlY3RzICkge1xuXG5cdFx0XHRpZiAoIGlzTGVhZjEgKSB7XG5cblx0XHRcdFx0Ly8gaWYgdGhlIGN1cnJlbnQgYm94IGlzIGEgbGVhZiB0aGVuIGp1c3QgY29udGludWVcblx0XHRcdFx0cmVzdWx0ID0gX3RyYXZlcnNlKFxuXHRcdFx0XHRcdG5vZGUxSW5kZXgzMiwgY3IyLCBtYXRyaXgydG8xLCBtYXRyaXgxdG8yLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0XHRub2RlMUluZGV4T2Zmc2V0LCBub2RlMkluZGV4T2Zmc2V0LCBkZXB0aDEsIGRlcHRoMiArIDEsXG5cdFx0XHRcdFx0Y3VyckJveCwgcmV2ZXJzZWQsXG5cdFx0XHRcdCk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0Ly8gU1dBUFxuXHRcdFx0XHQvLyBpZiBvbmx5IG9uZSBib3ggaW50ZXJzZWN0cyB0aGVuIHdlIGhhdmUgdG8gc3dhcCB0byB0aGUgb3RoZXIgYnZoIHRvIGNvbnRpbnVlXG5cdFx0XHRcdGNvbnN0IG5ld0JveCA9IF9ib3hQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRcdFx0XHRuZXdCb3guY29weSggX3JpZ2h0Qm94MiApLmFwcGx5TWF0cml4NCggbWF0cml4MnRvMSApO1xuXG5cdFx0XHRcdGNvbnN0IGNsMSA9IExFRlRfTk9ERSggbm9kZTFJbmRleDMyICk7XG5cdFx0XHRcdGNvbnN0IGNyMSA9IFJJR0hUX05PREUoIG5vZGUxSW5kZXgzMiwgdWludDMyQXJyYXkxICk7XG5cdFx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGNsMSApLCBmbG9hdDMyQXJyYXkxLCBfbGVmdEJveDEgKTtcblx0XHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggY3IxICksIGZsb2F0MzJBcnJheTEsIF9yaWdodEJveDEgKTtcblxuXHRcdFx0XHQvLyBwcmVjb21wdXRlIHRoZSBpbnRlcnNlY3Rpb25zIG90aGVyd2lzZSB0aGUgZ2xvYmFsIGJveGVzIHdpbGwgYmUgbW9kaWZpZWQgZHVyaW5nIHRyYXZlcnNhbFxuXHRcdFx0XHRjb25zdCBpbnRlcnNlY3RDbDEgPSBuZXdCb3guaW50ZXJzZWN0c0JveCggX2xlZnRCb3gxICk7XG5cdFx0XHRcdGNvbnN0IGludGVyc2VjdENyMSA9IG5ld0JveC5pbnRlcnNlY3RzQm94KCBfcmlnaHRCb3gxICk7XG5cdFx0XHRcdHJlc3VsdCA9IChcblx0XHRcdFx0XHRpbnRlcnNlY3RDbDEgJiYgX3RyYXZlcnNlKFxuXHRcdFx0XHRcdFx0Y3IyLCBjbDEsIG1hdHJpeDF0bzIsIG1hdHJpeDJ0bzEsIGludGVyc2VjdHNSYW5nZXNGdW5jLFxuXHRcdFx0XHRcdFx0bm9kZTJJbmRleE9mZnNldCwgbm9kZTFJbmRleE9mZnNldCwgZGVwdGgyLCBkZXB0aDEgKyAxLFxuXHRcdFx0XHRcdFx0bmV3Qm94LCAhIHJldmVyc2VkLFxuXHRcdFx0XHRcdClcblx0XHRcdFx0KSB8fCAoXG5cdFx0XHRcdFx0aW50ZXJzZWN0Q3IxICYmIF90cmF2ZXJzZShcblx0XHRcdFx0XHRcdGNyMiwgY3IxLCBtYXRyaXgxdG8yLCBtYXRyaXgydG8xLCBpbnRlcnNlY3RzUmFuZ2VzRnVuYyxcblx0XHRcdFx0XHRcdG5vZGUySW5kZXhPZmZzZXQsIG5vZGUxSW5kZXhPZmZzZXQsIGRlcHRoMiwgZGVwdGgxICsgMSxcblx0XHRcdFx0XHRcdG5ld0JveCwgISByZXZlcnNlZCxcblx0XHRcdFx0XHQpXG5cdFx0XHRcdCk7XG5cblx0XHRcdFx0X2JveFBvb2wucmVsZWFzZVByaW1pdGl2ZSggbmV3Qm94ICk7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIHJlc3VsdDtcblxufVxuXG4iLCAiaW1wb3J0IHsgQ09VTlQsIElTX0xFQUYsIExFRlRfTk9ERSwgT0ZGU0VULCBSSUdIVF9OT0RFLCBTUExJVF9BWElTIH0gZnJvbSAnLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuXG5leHBvcnQgY29uc3QgQlZIVHJhdmVyc2FsSGVscGVyID0gbmV3ICggY2xhc3Mge1xuXG5cdGNvbnN0cnVjdG9yKCkge1xuXG5cdFx0bGV0IGJ1ZmZlciA9IG51bGw7XG5cdFx0bGV0IHVpbnQzMkFycmF5ID0gbnVsbDtcblx0XHRsZXQgdWludDE2QXJyYXkgPSBudWxsO1xuXHRcdGxldCB0cmF2ZXJzaW5nID0gZmFsc2U7XG5cblx0XHR0aGlzLnJvb3QgPSBudWxsO1xuXHRcdHRoaXMuYnVmZmVyID0gbnVsbDtcblx0XHR0aGlzLnVpbnQzMkFycmF5ID0gbnVsbDtcblx0XHR0aGlzLnVpbnQxNkFycmF5ID0gbnVsbDtcblxuXHRcdHRoaXMuc2V0QlZIID0gKCBidmgsIHJvb3QgKSA9PiB7XG5cblx0XHRcdGlmICggdHJhdmVyc2luZyApIHtcblxuXHRcdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkhUcmF2ZXJzYWxIZWxwZXI6IGNhbm5vdCBjYWxsIHNldEJWSCBkdXJpbmcgYW4gYWN0aXZlIHRyYXZlcnNhbC4nICk7XG5cblx0XHRcdH1cblxuXHRcdFx0dGhpcy5yb290ID0gcm9vdDtcblx0XHRcdHRoaXMuYnVmZmVyID0gYnVmZmVyID0gYnZoLl9yb290c1sgcm9vdCBdO1xuXHRcdFx0dGhpcy51aW50MTZBcnJheSA9IHVpbnQxNkFycmF5ID0gbmV3IFVpbnQxNkFycmF5KCBidWZmZXIgKTtcblx0XHRcdHRoaXMudWludDMyQXJyYXkgPSB1aW50MzJBcnJheSA9IG5ldyBVaW50MzJBcnJheSggYnVmZmVyICk7XG5cblx0XHR9O1xuXG5cdFx0dGhpcy5yZXNldCA9ICgpID0+IHtcblxuXHRcdFx0dGhpcy5yb290ID0gbnVsbDtcblx0XHRcdHRoaXMuYnVmZmVyID0gYnVmZmVyID0gbnVsbDtcblx0XHRcdHRoaXMudWludDE2QXJyYXkgPSB1aW50MTZBcnJheSA9IG51bGw7XG5cdFx0XHR0aGlzLnVpbnQzMkFycmF5ID0gdWludDMyQXJyYXkgPSBudWxsO1xuXG5cdFx0fTtcblxuXHRcdHRoaXMuZ2V0UmFuZ2VTdGFydCA9IG5vZGUzMkluZGV4ID0+IHtcblxuXHRcdFx0bGV0IG5vZGUxNkluZGV4ID0gbm9kZTMySW5kZXggKiAyO1xuXHRcdFx0d2hpbGUgKCAhIElTX0xFQUYoIG5vZGUxNkluZGV4LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRcdG5vZGUzMkluZGV4ID0gTEVGVF9OT0RFKCBub2RlMzJJbmRleCApO1xuXHRcdFx0XHRub2RlMTZJbmRleCA9IG5vZGUzMkluZGV4ICogMjtcblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gT0ZGU0VUKCBub2RlMzJJbmRleCwgdWludDMyQXJyYXkgKTtcblxuXHRcdH07XG5cblx0XHR0aGlzLmdldFJhbmdlRW5kID0gbm9kZTMySW5kZXggPT4ge1xuXG5cdFx0XHRsZXQgbm9kZTE2SW5kZXggPSBub2RlMzJJbmRleCAqIDI7XG5cdFx0XHR3aGlsZSAoICEgSVNfTEVBRiggbm9kZTE2SW5kZXgsIHVpbnQxNkFycmF5ICkgKSB7XG5cblx0XHRcdFx0bm9kZTMySW5kZXggPSBSSUdIVF9OT0RFKCBub2RlMzJJbmRleCwgdWludDMyQXJyYXkgKTtcblx0XHRcdFx0bm9kZTE2SW5kZXggPSBub2RlMzJJbmRleCAqIDI7XG5cblx0XHRcdH1cblxuXHRcdFx0cmV0dXJuIE9GRlNFVCggbm9kZTMySW5kZXgsIHVpbnQzMkFycmF5ICkgKyBDT1VOVCggbm9kZTE2SW5kZXgsIHVpbnQxNkFycmF5ICk7XG5cblx0XHR9O1xuXG5cdFx0Ly8gaW50ZXJuYWwgcmVjdXJzaXZlIHdhbGsgLSB0aGUgcHVibGljIFwidHJhdmVyc2VCdWZmZXJcIiB3cmFwcyB0aGlzIHdpdGggdGhlIHJlLWVudHJhbmN5IGd1YXJkXG5cdFx0Y29uc3Qgd2FsayA9ICggY2FsbGJhY2ssIG5vZGUzMkluZGV4LCBkZXB0aCApID0+IHtcblxuXHRcdFx0Y29uc3Qgbm9kZTE2SW5kZXggPSBub2RlMzJJbmRleCAqIDI7XG5cdFx0XHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlMTZJbmRleCwgdWludDE2QXJyYXkgKTtcblx0XHRcdGNvbnN0IHN0b3BUcmF2ZXJzYWwgPSBjYWxsYmFjayggZGVwdGgsIGlzTGVhZiwgbm9kZTMySW5kZXggKTtcblx0XHRcdGlmICggISBzdG9wVHJhdmVyc2FsICYmICEgaXNMZWFmICkge1xuXG5cdFx0XHRcdGNvbnN0IGxlZnQgPSBMRUZUX05PREUoIG5vZGUzMkluZGV4ICk7XG5cdFx0XHRcdGNvbnN0IHJpZ2h0ID0gUklHSFRfTk9ERSggbm9kZTMySW5kZXgsIHVpbnQzMkFycmF5ICk7XG5cdFx0XHRcdHdhbGsoIGNhbGxiYWNrLCBsZWZ0LCBkZXB0aCArIDEgKTtcblx0XHRcdFx0d2FsayggY2FsbGJhY2ssIHJpZ2h0LCBkZXB0aCArIDEgKTtcblxuXHRcdFx0fVxuXG5cdFx0fTtcblxuXHRcdHRoaXMudHJhdmVyc2VCdWZmZXIgPSBjYWxsYmFjayA9PiB7XG5cblx0XHRcdGlmICggdHJhdmVyc2luZyApIHtcblxuXHRcdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkhUcmF2ZXJzYWxIZWxwZXI6IGNhbm5vdCBzdGFydCBhIHRyYXZlcnNhbCBkdXJpbmcgYW4gYWN0aXZlIHRyYXZlcnNhbC4nICk7XG5cblx0XHRcdH1cblxuXHRcdFx0dHJhdmVyc2luZyA9IHRydWU7XG5cdFx0XHR0cnkge1xuXG5cdFx0XHRcdHdhbGsoIGNhbGxiYWNrLCAwLCAwICk7XG5cblx0XHRcdH0gZmluYWxseSB7XG5cblx0XHRcdFx0dHJhdmVyc2luZyA9IGZhbHNlO1xuXG5cdFx0XHR9XG5cblx0XHR9O1xuXG5cdFx0dGhpcy50cmF2ZXJzZSA9IGNhbGxiYWNrID0+IHtcblxuXHRcdFx0dGhpcy50cmF2ZXJzZUJ1ZmZlciggKCBkZXB0aCwgaXNMZWFmLCBub2RlMzJJbmRleCApID0+IHtcblxuXHRcdFx0XHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdFx0XHRcdGNvbnN0IG5vZGUxNkluZGV4ID0gbm9kZTMySW5kZXggKiAyO1xuXHRcdFx0XHRcdGNvbnN0IG9mZnNldCA9IHVpbnQzMkFycmF5WyBub2RlMzJJbmRleCArIDYgXTtcblx0XHRcdFx0XHRjb25zdCBjb3VudCA9IHVpbnQxNkFycmF5WyBub2RlMTZJbmRleCArIDE0IF07XG5cdFx0XHRcdFx0cmV0dXJuIGNhbGxiYWNrKCBkZXB0aCwgaXNMZWFmLCBuZXcgRmxvYXQzMkFycmF5KCBidWZmZXIsIG5vZGUzMkluZGV4ICogNCwgNiApLCBvZmZzZXQsIGNvdW50ICk7XG5cblx0XHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRcdGNvbnN0IHNwbGl0QXhpcyA9IFNQTElUX0FYSVMoIG5vZGUzMkluZGV4LCB1aW50MzJBcnJheSApO1xuXHRcdFx0XHRcdHJldHVybiBjYWxsYmFjayggZGVwdGgsIGlzTGVhZiwgbmV3IEZsb2F0MzJBcnJheSggYnVmZmVyLCBub2RlMzJJbmRleCAqIDQsIDYgKSwgc3BsaXRBeGlzICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9ICk7XG5cblx0XHR9O1xuXG5cdH1cblxufSApKCk7XG4iLCAiLyoqIEBpbXBvcnQgeyBCdWZmZXJHZW9tZXRyeSB9IGZyb20gJ3RocmVlJyAqL1xuaW1wb3J0IHsgQm94MyB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IFNLSVBfR0VORVJBVElPTiwgREVGQVVMVF9PUFRJT05TIH0gZnJvbSAnLi9Db25zdGFudHMuanMnO1xuaW1wb3J0IHsgaXNTaGFyZWRBcnJheUJ1ZmZlclN1cHBvcnRlZCB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IGVuc3VyZUluZGV4LCBnZXRSb290UHJpbWl0aXZlUmFuZ2VzIH0gZnJvbSAnLi9idWlsZC9nZW9tZXRyeVV0aWxzLmpzJztcbmltcG9ydCB7IEJWSCB9IGZyb20gJy4vQlZILmpzJztcblxuLy8gY29uc3RydWN0IGEgbmV3IGJ1ZmZlciB0aGF0IHBvaW50cyB0byB0aGUgc2V0IG9mIHRyaWFuZ2xlcyByZXByZXNlbnRlZCBieSB0aGUgZ2l2ZW4gcmFuZ2VzXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVJbmRpcmVjdEJ1ZmZlciggcmFuZ2VzLCB1c2VTaGFyZWRBcnJheUJ1ZmZlciApIHtcblxuXHRjb25zdCBsYXN0UmFuZ2UgPSByYW5nZXNbIHJhbmdlcy5sZW5ndGggLSAxIF07XG5cdGNvbnN0IHVzZVVpbnQzMiA9IGxhc3RSYW5nZS5vZmZzZXQgKyBsYXN0UmFuZ2UuY291bnQgPiAyICoqIDE2O1xuXG5cdC8vIHVzZSBnZXRSb290SW5kZXhSYW5nZXMgd2hpY2ggZXhjbHVkZXMgZ2Fwc1xuXHRjb25zdCBsZW5ndGggPSByYW5nZXMucmVkdWNlKCAoIGFjYywgdmFsICkgPT4gYWNjICsgdmFsLmNvdW50LCAwICk7XG5cdGNvbnN0IGJ5dGVDb3VudCA9IHVzZVVpbnQzMiA/IDQgOiAyO1xuXHRjb25zdCBidWZmZXIgPSB1c2VTaGFyZWRBcnJheUJ1ZmZlciA/IG5ldyBTaGFyZWRBcnJheUJ1ZmZlciggbGVuZ3RoICogYnl0ZUNvdW50ICkgOiBuZXcgQXJyYXlCdWZmZXIoIGxlbmd0aCAqIGJ5dGVDb3VudCApO1xuXHRjb25zdCBpbmRpcmVjdEJ1ZmZlciA9IHVzZVVpbnQzMiA/IG5ldyBVaW50MzJBcnJheSggYnVmZmVyICkgOiBuZXcgVWludDE2QXJyYXkoIGJ1ZmZlciApO1xuXG5cdC8vIGNvbnN0cnVjdCBhIGNvbXBhY3QgZm9ybSBvZiB0aGUgdHJpYW5nbGVzIGluIHRoZXNlIHJhbmdlc1xuXHRsZXQgaW5kZXggPSAwO1xuXHRmb3IgKCBsZXQgciA9IDA7IHIgPCByYW5nZXMubGVuZ3RoOyByICsrICkge1xuXG5cdFx0Y29uc3QgeyBvZmZzZXQsIGNvdW50IH0gPSByYW5nZXNbIHIgXTtcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSArKyApIHtcblxuXHRcdFx0aW5kaXJlY3RCdWZmZXJbIGluZGV4ICsgaSBdID0gb2Zmc2V0ICsgaTtcblxuXHRcdH1cblxuXHRcdGluZGV4ICs9IGNvdW50O1xuXG5cdH1cblxuXHRyZXR1cm4gaW5kaXJlY3RCdWZmZXI7XG5cbn1cblxuLyoqXG4gKiBBYnN0cmFjdCBiYXNlIGNsYXNzIGZvciBnZW9tZXRyeS1iYWNrZWQgQlZIIGltcGxlbWVudGF0aW9ucy4gSGFuZGxlcyBnZW9tZXRyeVxuICogaW5kZXhpbmcsIGluZGlyZWN0IG1vZGUsIGFuZCBib3VuZGluZyBib3ggaW5pdGlhbGl6YXRpb24uIFN1YmNsYXNzZXMgaW1wbGVtZW50XG4gKiBwcmltaXRpdmUtc3BlY2lmaWMgYm91bmRzIGNvbXB1dGF0aW9uIGFuZCByYXljYXN0aW5nIHZpYSBgd3JpdGVQcmltaXRpdmVCb3VuZHNgXG4gKiBhbmQgYHJheWNhc3RPYmplY3QzRGAuXG4gKlxuICogQHBhcmFtIHtCdWZmZXJHZW9tZXRyeX0gZ2VvbWV0cnlcbiAqIEBwYXJhbSB7T2JqZWN0fSBbb3B0aW9uc11cbiAqIEBwYXJhbSB7bnVtYmVyfSBbb3B0aW9ucy5zdHJhdGVneT1DRU5URVJdIC0gU3BsaXQgc3RyYXRlZ3k6IGBDRU5URVJgLCBgQVZFUkFHRWAsIG9yIGBTQUhgLlxuICogQHBhcmFtIHtudW1iZXJ9IFtvcHRpb25zLm1heERlcHRoPTQwXSAtIE1heGltdW0gdHJlZSBkZXB0aC4gTm90ZSB0aGF0IHRoaXMgY2FuIGNhdXNlIHRoZSB0YXJnZXQgbGVhZiBzaXplIHRvIG5vdFxuICogYmUgbWV0IGlmIHRoZSB0cmVlIGlzIHRydW5jYXRlZC5cbiAqIEBwYXJhbSB7bnVtYmVyfSBbb3B0aW9ucy50YXJnZXRMZWFmU2l6ZT0xMF0gLSBUaGUgdGFyZ2V0IG51bWJlciBvZiBwcmltaXRpdmVzIHBlciBsZWFmIG5vZGUuIE5vdGUgdGhhdCB0aGlzIGlzXG4gKiBhIHNvZnQgbGltaXQgYW5kIGdlbmVyYXRpb24gc3RyYXRlZ2llcyBsaWtlIFNBSCB3aWxsIHRlcm1pbmF0ZSBlYXJseSBpZiB0aGUgaGV1cmlzdGljIGRldGVybWluZXMuXG4gKiBAcGFyYW0ge2Jvb2xlYW59IFtvcHRpb25zLnNldEJvdW5kaW5nQm94PXRydWVdIC0gU2V0IGBnZW9tZXRyeS5ib3VuZGluZ0JveGAgaWYgbm90IGFscmVhZHkgcHJlc2VudC5cbiAqIEBwYXJhbSB7Ym9vbGVhbn0gW29wdGlvbnMudXNlU2hhcmVkQXJyYXlCdWZmZXI9ZmFsc2VdIC0gVXNlIGBTaGFyZWRBcnJheUJ1ZmZlcmAgZm9yIEJWSCByb290IGJ1ZmZlcnMuXG4gKiBAcGFyYW0ge2Jvb2xlYW59IFtvcHRpb25zLmluZGlyZWN0PWZhbHNlXSAtIEJ1aWxkIHVzaW5nIGFuIGluZGlyZWN0IGJ1ZmZlciwgbGVhdmluZyB0aGUgb3JpZ2luYWwgaW5kZXggdW5tb2RpZmllZC5cbiAqIEBwYXJhbSB7Ym9vbGVhbn0gW29wdGlvbnMudmVyYm9zZT10cnVlXSAtIExvZyBidWlsZCBwcm9ncmVzcyB0byB0aGUgY29uc29sZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb258bnVsbH0gW29wdGlvbnMub25Qcm9ncmVzcz1udWxsXSAtIENhbGxlZCB3aXRoIGEgcHJvZ3Jlc3MgdmFsdWUgaW4gWzAsIDFdIGR1cmluZyBidWlsZC5cbiAqIEBwYXJhbSB7T2JqZWN0fG51bGx9IFtvcHRpb25zLnJhbmdlPW51bGxdIC0gUmVzdHJpY3QgdGhlIEJWSCB0byBhIHNwZWNpZmljIGdlb21ldHJ5IGdyb3VwIHJhbmdlLlxuICogQGV4dGVuZHMgQlZIXG4gKi9cbmV4cG9ydCBjbGFzcyBHZW9tZXRyeUJWSCBleHRlbmRzIEJWSCB7XG5cblx0LyoqXG5cdCAqIFdoZXRoZXIgdGhlIEJWSCB3YXMgYnVpbHQgaW4gaW5kaXJlY3QgbW9kZS5cblx0ICogQHR5cGUge2Jvb2xlYW59XG5cdCAqIEByZWFkb25seVxuXHQgKi9cblx0Z2V0IGluZGlyZWN0KCkge1xuXG5cdFx0cmV0dXJuICEgISB0aGlzLl9pbmRpcmVjdEJ1ZmZlcjtcblxuXHR9XG5cblx0Z2V0IHByaW1pdGl2ZVN0cmlkZSgpIHtcblxuXHRcdHJldHVybiBudWxsO1xuXG5cdH1cblxuXHRnZXQgcHJpbWl0aXZlQnVmZmVyU3RyaWRlKCkge1xuXG5cdFx0cmV0dXJuIHRoaXMuaW5kaXJlY3QgPyAxIDogdGhpcy5wcmltaXRpdmVTdHJpZGU7XG5cblx0fVxuXHRzZXQgcHJpbWl0aXZlQnVmZmVyU3RyaWRlKCB2ICkge31cblxuXHRnZXQgcHJpbWl0aXZlQnVmZmVyKCkge1xuXG5cdFx0cmV0dXJuIHRoaXMuaW5kaXJlY3QgPyB0aGlzLl9pbmRpcmVjdEJ1ZmZlciA6IHRoaXMuZ2VvbWV0cnkuaW5kZXguYXJyYXk7XG5cblx0fVxuXHRzZXQgcHJpbWl0aXZlQnVmZmVyKCB2ICkge31cblxuXHRjb25zdHJ1Y3RvciggZ2VvbWV0cnksIG9wdGlvbnMgPSB7fSApIHtcblxuXHRcdGlmICggISBnZW9tZXRyeS5pc0J1ZmZlckdlb21ldHJ5ICkge1xuXG5cdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkg6IE9ubHkgQnVmZmVyR2VvbWV0cmllcyBhcmUgc3VwcG9ydGVkLicgKTtcblxuXHRcdH0gZWxzZSBpZiAoIGdlb21ldHJ5LmluZGV4ICYmIGdlb21ldHJ5LmluZGV4LmlzSW50ZXJsZWF2ZWRCdWZmZXJBdHRyaWJ1dGUgKSB7XG5cblx0XHRcdHRocm93IG5ldyBFcnJvciggJ0JWSDogSW50ZXJsZWF2ZWRCdWZmZXJBdHRyaWJ1dGUgaXMgbm90IHN1cHBvcnRlZCBmb3IgdGhlIGluZGV4IGF0dHJpYnV0ZS4nICk7XG5cblx0XHR9XG5cblx0XHRpZiAoIG9wdGlvbnMudXNlU2hhcmVkQXJyYXlCdWZmZXIgJiYgISBpc1NoYXJlZEFycmF5QnVmZmVyU3VwcG9ydGVkKCkgKSB7XG5cblx0XHRcdHRocm93IG5ldyBFcnJvciggJ0JWSDogU2hhcmVkQXJyYXlCdWZmZXIgaXMgbm90IGF2YWlsYWJsZS4nICk7XG5cblx0XHR9XG5cblx0XHRzdXBlcigpO1xuXG5cdFx0Ly8gcmV0YWluIHJlZmVyZW5jZXMgdG8gdGhlIGdlb21ldHJ5IHNvIHdlIGNhbiB1c2UgdGhlbSBpdCB3aXRob3V0IGhhdmluZyB0b1xuXHRcdC8vIHRha2UgYSBnZW9tZXRyeSByZWZlcmVuY2UgaW4gZXZlcnkgZnVuY3Rpb24uXG5cblx0XHQvKipcblx0XHQgKiBUaGUgZ2VvbWV0cnkgdGhpcyBCVkggd2FzIGJ1aWx0IGZyb20uXG5cdFx0ICogQHR5cGUge0J1ZmZlckdlb21ldHJ5fVxuXHRcdCAqIEByZWFkb25seVxuXHRcdCAqL1xuXHRcdHRoaXMuZ2VvbWV0cnkgPSBnZW9tZXRyeTtcblx0XHR0aGlzLnJlc29sdmVQcmltaXRpdmVJbmRleCA9IG9wdGlvbnMuaW5kaXJlY3QgPyBpID0+IHRoaXMuX2luZGlyZWN0QnVmZmVyWyBpIF0gOiBpID0+IGk7XG5cdFx0dGhpcy5wcmltaXRpdmVCdWZmZXIgPSBudWxsO1xuXHRcdHRoaXMucHJpbWl0aXZlQnVmZmVyU3RyaWRlID0gbnVsbDtcblx0XHR0aGlzLl9pbmRpcmVjdEJ1ZmZlciA9IG51bGw7XG5cblx0XHRvcHRpb25zID0ge1xuXHRcdFx0Li4uREVGQVVMVF9PUFRJT05TLFxuXHRcdFx0Li4ub3B0aW9ucyxcblx0XHR9O1xuXG5cdFx0Ly8gYnVpbGQgdGhlIEJWSCB1bmxlc3Mgd2UncmUgZGVzZXJpYWxpemluZ1xuXHRcdGlmICggISBvcHRpb25zWyBTS0lQX0dFTkVSQVRJT04gXSApIHtcblxuXHRcdFx0dGhpcy5pbml0KCBvcHRpb25zICk7XG5cblx0XHR9XG5cblx0fVxuXG5cdGluaXQoIG9wdGlvbnMgKSB7XG5cblx0XHRjb25zdCB7IGdlb21ldHJ5LCBwcmltaXRpdmVTdHJpZGUgfSA9IHRoaXM7XG5cblx0XHRpZiAoIG9wdGlvbnMuaW5kaXJlY3QgKSB7XG5cblx0XHRcdC8vIGNvbnN0cnVjdCBhbiBidWZmZXIgdGhhdCBpcyBpbmRpcmVjdGx5IHNvcnRzIHRoZSB0cmlhbmdsZXMgdXNlZCBmb3IgdGhlIEJWSFxuXHRcdFx0Y29uc3QgcmFuZ2VzID0gZ2V0Um9vdFByaW1pdGl2ZVJhbmdlcyggZ2VvbWV0cnksIG9wdGlvbnMucmFuZ2UsIHByaW1pdGl2ZVN0cmlkZSApO1xuXHRcdFx0Y29uc3QgaW5kaXJlY3RCdWZmZXIgPSBnZW5lcmF0ZUluZGlyZWN0QnVmZmVyKCByYW5nZXMsIG9wdGlvbnMudXNlU2hhcmVkQXJyYXlCdWZmZXIgKTtcblx0XHRcdHRoaXMuX2luZGlyZWN0QnVmZmVyID0gaW5kaXJlY3RCdWZmZXI7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRlbnN1cmVJbmRleCggZ2VvbWV0cnksIG9wdGlvbnMgKTtcblxuXHRcdH1cblxuXHRcdHN1cGVyLmluaXQoIG9wdGlvbnMgKTtcblxuXHRcdGlmICggISBnZW9tZXRyeS5ib3VuZGluZ0JveCAmJiBvcHRpb25zLnNldEJvdW5kaW5nQm94ICkge1xuXG5cdFx0XHRnZW9tZXRyeS5ib3VuZGluZ0JveCA9IHRoaXMuZ2V0Qm91bmRpbmdCb3goIG5ldyBCb3gzKCkgKTtcblxuXHRcdH1cblxuXHR9XG5cblx0Ly8gQWJzdHJhY3QgbWV0aG9kcyB0byBiZSBpbXBsZW1lbnRlZCBieSBzdWJjbGFzc2VzXG5cdGdldFJvb3RSYW5nZXMoIHJhbmdlICkge1xuXG5cdFx0Ly8gVE9ETzogY2FuIHdlIGF2b2lkIHBhc3Npbmcgb3B0aW9ucyBpbiBoZXJlXG5cdFx0aWYgKCB0aGlzLmluZGlyZWN0ICkge1xuXG5cdFx0XHRyZXR1cm4gWyB7IG9mZnNldDogMCwgY291bnQ6IHRoaXMuX2luZGlyZWN0QnVmZmVyLmxlbmd0aCB9IF07XG5cblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBnZXRSb290UHJpbWl0aXZlUmFuZ2VzKCB0aGlzLmdlb21ldHJ5LCByYW5nZSwgdGhpcy5wcmltaXRpdmVTdHJpZGUgKTtcblxuXHRcdH1cblxuXHR9XG5cblx0cmF5Y2FzdE9iamVjdDNEKCAvKiBvYmplY3QsIHJheWNhc3RlciwgaW50ZXJzZWN0cyA9IFtdICovICkge1xuXG5cdFx0dGhyb3cgbmV3IEVycm9yKCAnQlZIOiByYXljYXN0T2JqZWN0M0QoKSBub3QgaW1wbGVtZW50ZWQnICk7XG5cblx0fVxuXG59XG4iLCAiZXhwb3J0IGZ1bmN0aW9uIGlzU2hhcmVkQXJyYXlCdWZmZXJTdXBwb3J0ZWQoKSB7XG5cblx0cmV0dXJuIHR5cGVvZiBTaGFyZWRBcnJheUJ1ZmZlciAhPT0gJ3VuZGVmaW5lZCc7XG5cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbnZlcnRUb0J1ZmZlclR5cGUoIGFycmF5LCBCdWZmZXJDb25zdHJ1Y3RvciApIHtcblxuXHRpZiAoIGFycmF5ID09PSBudWxsICkge1xuXG5cdFx0cmV0dXJuIGFycmF5O1xuXG5cdH0gZWxzZSBpZiAoIGFycmF5LmJ1ZmZlciApIHtcblxuXHRcdGNvbnN0IGJ1ZmZlciA9IGFycmF5LmJ1ZmZlcjtcblx0XHRpZiAoIGJ1ZmZlci5jb25zdHJ1Y3RvciA9PT0gQnVmZmVyQ29uc3RydWN0b3IgKSB7XG5cblx0XHRcdHJldHVybiBhcnJheTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IEFycmF5Q29uc3RydWN0b3IgPSBhcnJheS5jb25zdHJ1Y3Rvcjtcblx0XHRjb25zdCByZXN1bHQgPSBuZXcgQXJyYXlDb25zdHJ1Y3RvciggbmV3IEJ1ZmZlckNvbnN0cnVjdG9yKCBidWZmZXIuYnl0ZUxlbmd0aCApICk7XG5cdFx0cmVzdWx0LnNldCggYXJyYXkgKTtcblx0XHRyZXR1cm4gcmVzdWx0O1xuXG5cdH0gZWxzZSB7XG5cblx0XHRpZiAoIGFycmF5LmNvbnN0cnVjdG9yID09PSBCdWZmZXJDb25zdHJ1Y3RvciApIHtcblxuXHRcdFx0cmV0dXJuIGFycmF5O1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgcmVzdWx0ID0gbmV3IEJ1ZmZlckNvbnN0cnVjdG9yKCBhcnJheS5ieXRlTGVuZ3RoICk7XG5cdFx0bmV3IFVpbnQ4QXJyYXkoIHJlc3VsdCApLnNldCggbmV3IFVpbnQ4QXJyYXkoIGFycmF5ICkgKTtcblx0XHRyZXR1cm4gcmVzdWx0O1xuXG5cdH1cblxufVxuIiwgImltcG9ydCB7IEJ1ZmZlckF0dHJpYnV0ZSB9IGZyb20gJ3RocmVlJztcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFZlcnRleENvdW50KCBnZW8gKSB7XG5cblx0cmV0dXJuIGdlby5pbmRleCA/IGdlby5pbmRleC5jb3VudCA6IGdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uLmNvdW50O1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRUcmlDb3VudCggZ2VvICkge1xuXG5cdHJldHVybiBnZXRWZXJ0ZXhDb3VudCggZ2VvICkgLyAzO1xuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRJbmRleEFycmF5KCB2ZXJ0ZXhDb3VudCwgQnVmZmVyQ29uc3RydWN0b3IgPSBBcnJheUJ1ZmZlciApIHtcblxuXHRpZiAoIHZlcnRleENvdW50ID4gNjU1MzUgKSB7XG5cblx0XHRyZXR1cm4gbmV3IFVpbnQzMkFycmF5KCBuZXcgQnVmZmVyQ29uc3RydWN0b3IoIDQgKiB2ZXJ0ZXhDb3VudCApICk7XG5cblx0fSBlbHNlIHtcblxuXHRcdHJldHVybiBuZXcgVWludDE2QXJyYXkoIG5ldyBCdWZmZXJDb25zdHJ1Y3RvciggMiAqIHZlcnRleENvdW50ICkgKTtcblxuXHR9XG5cbn1cblxuLy8gZW5zdXJlcyB0aGF0IGFuIGluZGV4IGlzIHByZXNlbnQgb24gdGhlIGdlb21ldHJ5XG5leHBvcnQgZnVuY3Rpb24gZW5zdXJlSW5kZXgoIGdlbywgb3B0aW9ucyApIHtcblxuXHRpZiAoICEgZ2VvLmluZGV4ICkge1xuXG5cdFx0Y29uc3QgdmVydGV4Q291bnQgPSBnZW8uYXR0cmlidXRlcy5wb3NpdGlvbi5jb3VudDtcblx0XHRjb25zdCBCdWZmZXJDb25zdHJ1Y3RvciA9IG9wdGlvbnMudXNlU2hhcmVkQXJyYXlCdWZmZXIgPyBTaGFyZWRBcnJheUJ1ZmZlciA6IEFycmF5QnVmZmVyO1xuXHRcdGNvbnN0IGluZGV4ID0gZ2V0SW5kZXhBcnJheSggdmVydGV4Q291bnQsIEJ1ZmZlckNvbnN0cnVjdG9yICk7XG5cdFx0Z2VvLnNldEluZGV4KCBuZXcgQnVmZmVyQXR0cmlidXRlKCBpbmRleCwgMSApICk7XG5cblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCB2ZXJ0ZXhDb3VudDsgaSArKyApIHtcblxuXHRcdFx0aW5kZXhbIGkgXSA9IGk7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbi8vIENvbXB1dGVzIHRoZSBzZXQgb2YgeyBvZmZzZXQsIGNvdW50IH0gcmFuZ2VzIHdoaWNoIG5lZWQgaW5kZXBlbmRlbnQgQlZIIHJvb3RzLiBFYWNoXG4vLyByZWdpb24gaW4gdGhlIGdlb21ldHJ5IGluZGV4IHRoYXQgYmVsb25ncyB0byBhIGRpZmZlcmVudCBzZXQgb2YgbWF0ZXJpYWwgZ3JvdXBzIHJlcXVpcmVzXG4vLyBhIHNlcGFyYXRlIEJWSCByb290LCBzbyB0aGF0IHRyaWFuZ2xlcyBpbmRpY2VzIGJlbG9uZ2luZyB0byBvbmUgZ3JvdXAgbmV2ZXIgZ2V0IHN3YXBwZWRcbi8vIHdpdGggdHJpYW5nbGUgaW5kaWNlcyBiZWxvbmdzIHRvIGFub3RoZXIgZ3JvdXAuIEZvciBleGFtcGxlLCBpZiB0aGUgZ3JvdXBzIHdlcmUgbGlrZSB0aGlzOlxuLy9cbi8vIFstLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXVxuLy8gfF9fX19fX19fX19fX19fX19fX3xcbi8vICAgZzAgPSBbMCwgMjBdICB8X19fX19fX19fX19fX19fX19fX19fX3x8X19fX19fX19fX19fX19fX19fX19ffFxuLy8gICAgICAgICAgICAgICAgICAgICAgZzEgPSBbMTYsIDQwXSAgICAgICAgICAgZzIgPSBbNDEsIDYwXVxuLy9cbi8vIHdlIHdvdWxkIG5lZWQgZm91ciBCVkggcm9vdHM6IFswLCAxNV0sIFsxNiwgMjBdLCBbMjEsIDQwXSwgWzQxLCA2MF0uXG5mdW5jdGlvbiBnZXRGdWxsUHJpbWl0aXZlUmFuZ2UoIGdlbywgcmFuZ2UsIHN0cmlkZSApIHtcblxuXHRjb25zdCBwcmltaXRpdmVDb3VudCA9IGdldFZlcnRleENvdW50KCBnZW8gKSAvIHN0cmlkZTtcblx0Y29uc3QgZHJhd1JhbmdlID0gcmFuZ2UgPyByYW5nZSA6IGdlby5kcmF3UmFuZ2U7XG5cdGNvbnN0IHN0YXJ0ID0gZHJhd1JhbmdlLnN0YXJ0IC8gc3RyaWRlO1xuXHRjb25zdCBlbmQgPSAoIGRyYXdSYW5nZS5zdGFydCArIGRyYXdSYW5nZS5jb3VudCApIC8gc3RyaWRlO1xuXG5cdGNvbnN0IG9mZnNldCA9IE1hdGgubWF4KCAwLCBzdGFydCApO1xuXHRjb25zdCBjb3VudCA9IE1hdGgubWluKCBwcmltaXRpdmVDb3VudCwgZW5kICkgLSBvZmZzZXQ7XG5cdHJldHVybiB7XG5cdFx0b2Zmc2V0OiBNYXRoLmZsb29yKCBvZmZzZXQgKSxcblx0XHRjb3VudDogTWF0aC5mbG9vciggY291bnQgKSxcblx0fTtcblxufVxuXG5mdW5jdGlvbiBnZXRQcmltaXRpdmVHcm91cFJhbmdlcyggZ2VvLCBzdHJpZGUgKSB7XG5cblx0cmV0dXJuIGdlby5ncm91cHMubWFwKCBncm91cCA9PiAoIHtcblx0XHRvZmZzZXQ6IGdyb3VwLnN0YXJ0IC8gc3RyaWRlLFxuXHRcdGNvdW50OiBncm91cC5jb3VudCAvIHN0cmlkZSxcblx0fSApKTtcblxufVxuXG4vLyBGdW5jdGlvbiB0aGF0IGV4dHJhY3RzIGEgc2V0IG9mIG11dHVhbGx5IGV4Y2x1c2l2ZSByYW5nZXMgcmVwcmVzZW50aW5nIHRoZSBwcmltaXRpdmVzIGJlaW5nXG4vLyBkcmF3biBhcyBkZXRlcm1pbmVkIGJ5IHRoZSBnZW9tZXRyeSBncm91cHMsIGRyYXcgcmFuZ2UsIGFuZCB1c2VyIHNwZWNpZmllZCByYW5nZVxuZXhwb3J0IGZ1bmN0aW9uIGdldFJvb3RQcmltaXRpdmVSYW5nZXMoIGdlbywgcmFuZ2UsIHN0cmlkZSApIHtcblxuXHRjb25zdCBkcmF3UmFuZ2UgPSBnZXRGdWxsUHJpbWl0aXZlUmFuZ2UoIGdlbywgcmFuZ2UsIHN0cmlkZSApO1xuXHRjb25zdCBwcmltaXRpdmVSYW5nZXMgPSBnZXRQcmltaXRpdmVHcm91cFJhbmdlcyggZ2VvLCBzdHJpZGUgKTtcblx0aWYgKCAhIHByaW1pdGl2ZVJhbmdlcy5sZW5ndGggKSB7XG5cblx0XHRyZXR1cm4gWyBkcmF3UmFuZ2UgXTtcblxuXHR9XG5cblx0Y29uc3QgcmFuZ2VzID0gW107XG5cdGNvbnN0IGRyYXdSYW5nZVN0YXJ0ID0gZHJhd1JhbmdlLm9mZnNldDtcblx0Y29uc3QgZHJhd1JhbmdlRW5kID0gZHJhd1JhbmdlLm9mZnNldCArIGRyYXdSYW5nZS5jb3VudDtcblxuXHQvLyBDcmVhdGUgZXZlbnRzIGZvciBncm91cCBib3VuZGFyaWVzXG5cdGNvbnN0IHByaW1pdGl2ZUNvdW50ID0gZ2V0VmVydGV4Q291bnQoIGdlbyApIC8gc3RyaWRlO1xuXHRjb25zdCBldmVudHMgPSBbXTtcblx0Zm9yICggY29uc3QgZ3JvdXAgb2YgcHJpbWl0aXZlUmFuZ2VzICkge1xuXG5cdFx0Ly8gQWNjb3VudCBmb3IgY2FzZXMgd2hlcmUgZ3JvdXAgc2l6ZSBpcyBzZXQgdG8gSW5maW5pdHlcblx0XHRjb25zdCB7IG9mZnNldCwgY291bnQgfSA9IGdyb3VwO1xuXHRcdGNvbnN0IGdyb3VwU3RhcnQgPSBvZmZzZXQ7XG5cdFx0Y29uc3QgZ3JvdXBDb3VudCA9IGlzRmluaXRlKCBjb3VudCApID8gY291bnQgOiAoIHByaW1pdGl2ZUNvdW50IC0gb2Zmc2V0ICk7XG5cdFx0Y29uc3QgZ3JvdXBFbmQgPSAoIG9mZnNldCArIGdyb3VwQ291bnQgKTtcblxuXHRcdC8vIE9ubHkgYWRkIGV2ZW50cyBpZiB0aGUgZ3JvdXAgaW50ZXJzZWN0cyB3aXRoIHRoZSBkcmF3IHJhbmdlXG5cdFx0aWYgKCBncm91cFN0YXJ0IDwgZHJhd1JhbmdlRW5kICYmIGdyb3VwRW5kID4gZHJhd1JhbmdlU3RhcnQgKSB7XG5cblx0XHRcdGV2ZW50cy5wdXNoKCB7IHBvczogTWF0aC5tYXgoIGRyYXdSYW5nZVN0YXJ0LCBncm91cFN0YXJ0ICksIGlzU3RhcnQ6IHRydWUgfSApO1xuXHRcdFx0ZXZlbnRzLnB1c2goIHsgcG9zOiBNYXRoLm1pbiggZHJhd1JhbmdlRW5kLCBncm91cEVuZCApLCBpc1N0YXJ0OiBmYWxzZSB9ICk7XG5cblx0XHR9XG5cblx0fVxuXG5cdC8vIFNvcnQgZXZlbnRzIGJ5IHBvc2l0aW9uLCB3aXRoICdlbmQnIGV2ZW50cyBiZWZvcmUgJ3N0YXJ0JyBldmVudHMgYXQgdGhlIHNhbWUgcG9zaXRpb25cblx0ZXZlbnRzLnNvcnQoICggYSwgYiApID0+IHtcblxuXHRcdGlmICggYS5wb3MgIT09IGIucG9zICkge1xuXG5cdFx0XHRyZXR1cm4gYS5wb3MgLSBiLnBvcztcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBhLnR5cGUgPT09ICdlbmQnID8gLSAxIDogMTtcblxuXHRcdH1cblxuXHR9ICk7XG5cblx0Ly8gc3dlZXAgdGhyb3VnaCBldmVudHMgYW5kIGNyZWF0ZSByYW5nZXMgd2hlcmUgYWN0aXZlR3JvdXBzID4gMFxuXHRsZXQgYWN0aXZlR3JvdXBzID0gMDtcblx0bGV0IGxhc3RQb3MgPSBudWxsO1xuXHRmb3IgKCBjb25zdCBldmVudCBvZiBldmVudHMgKSB7XG5cblx0XHRjb25zdCBuZXdQb3MgPSBldmVudC5wb3M7XG5cdFx0aWYgKCBhY3RpdmVHcm91cHMgIT09IDAgJiYgbmV3UG9zICE9PSBsYXN0UG9zICkge1xuXG5cdFx0XHRyYW5nZXMucHVzaCgge1xuXHRcdFx0XHRvZmZzZXQ6IGxhc3RQb3MsXG5cdFx0XHRcdGNvdW50OiBuZXdQb3MgLSBsYXN0UG9zLFxuXHRcdFx0fSApO1xuXG5cdFx0fVxuXG5cdFx0YWN0aXZlR3JvdXBzICs9IGV2ZW50LmlzU3RhcnQgPyAxIDogLSAxO1xuXHRcdGxhc3RQb3MgPSBuZXdQb3M7XG5cblx0fVxuXG5cdHJldHVybiByYW5nZXM7XG5cbn1cbiIsICIvKiogQGltcG9ydCB7IEJ1ZmZlckdlb21ldHJ5LCBTcGhlcmUsIEJveDMsIEludGVyc2VjdGlvbiwgTWF0ZXJpYWwsIE9iamVjdDNELCBSYXljYXN0ZXIgfSBmcm9tICd0aHJlZScgKi9cbi8qKiBAaW1wb3J0IHsgRXh0ZW5kZWRUcmlhbmdsZSB9IGZyb20gJy4uL21hdGgvRXh0ZW5kZWRUcmlhbmdsZS5qcycgKi9cbi8qKiBAaW1wb3J0IHsgSW50ZXJzZWN0c0JvdW5kc0NhbGxiYWNrLCBJbnRlcnNlY3RzUmFuZ2VDYWxsYmFjaywgQm91bmRzVHJhdmVyc2VPcmRlckNhbGxiYWNrLCBJbnRlcnNlY3RzUmFuZ2VzQ2FsbGJhY2sgfSBmcm9tICcuL0JWSC5qcycgKi9cbmltcG9ydCB7IEJ1ZmZlckF0dHJpYnV0ZSwgRnJvbnRTaWRlLCBSYXksIFZlY3RvcjMsIE1hdHJpeDQgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBTS0lQX0dFTkVSQVRJT04sIEJZVEVTX1BFUl9OT0RFLCBVSU5UMzJfUEVSX05PREUsIEZMT0FUMzJfRVBTSUxPTiB9IGZyb20gJy4vQ29uc3RhbnRzLmpzJztcbmltcG9ydCB7IE9yaWVudGVkQm94IH0gZnJvbSAnLi4vbWF0aC9PcmllbnRlZEJveC5qcyc7XG5pbXBvcnQgeyBFeHRlbmRlZFRyaWFuZ2xlUG9vbCB9IGZyb20gJy4uL3V0aWxzL0V4dGVuZGVkVHJpYW5nbGVQb29sLmpzJztcbmltcG9ydCB7IGNsb3Nlc3RQb2ludFRvUG9pbnQgfSBmcm9tICcuL2Nhc3QvY2xvc2VzdFBvaW50VG9Qb2ludC5qcyc7XG5pbXBvcnQgeyBJU19MRUFGIH0gZnJvbSAnLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuXG5pbXBvcnQgeyBpdGVyYXRlT3ZlclRyaWFuZ2xlcyB9IGZyb20gJy4vdXRpbHMvaXRlcmF0aW9uVXRpbHMuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IHJlZml0IH0gZnJvbSAnLi9jYXN0L3JlZml0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyByYXljYXN0IH0gZnJvbSAnLi9jYXN0L3JheWNhc3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IHJheWNhc3RGaXJzdCB9IGZyb20gJy4vY2FzdC9yYXljYXN0Rmlyc3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IGludGVyc2VjdHNHZW9tZXRyeSB9IGZyb20gJy4vY2FzdC9pbnRlcnNlY3RzR2VvbWV0cnkuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IGNsb3Nlc3RQb2ludFRvR2VvbWV0cnkgfSBmcm9tICcuL2Nhc3QvY2xvc2VzdFBvaW50VG9HZW9tZXRyeS5nZW5lcmF0ZWQuanMnO1xuXG5pbXBvcnQgeyBpdGVyYXRlT3ZlclRyaWFuZ2xlc19pbmRpcmVjdCB9IGZyb20gJy4vdXRpbHMvaXRlcmF0aW9uVXRpbHNfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IHJlZml0X2luZGlyZWN0IH0gZnJvbSAnLi9jYXN0L3JlZml0X2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyByYXljYXN0X2luZGlyZWN0IH0gZnJvbSAnLi9jYXN0L3JheWNhc3RfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IHJheWNhc3RGaXJzdF9pbmRpcmVjdCB9IGZyb20gJy4vY2FzdC9yYXljYXN0Rmlyc3RfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IGludGVyc2VjdHNHZW9tZXRyeV9pbmRpcmVjdCB9IGZyb20gJy4vY2FzdC9pbnRlcnNlY3RzR2VvbWV0cnlfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzJztcbmltcG9ydCB7IGNsb3Nlc3RQb2ludFRvR2VvbWV0cnlfaW5kaXJlY3QgfSBmcm9tICcuL2Nhc3QvY2xvc2VzdFBvaW50VG9HZW9tZXRyeV9pbmRpcmVjdC5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBjb252ZXJ0UmF5Y2FzdEludGVyc2VjdCB9IGZyb20gJy4uL3V0aWxzL0dlb21ldHJ5UmF5SW50ZXJzZWN0VXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IEdlb21ldHJ5QlZIIH0gZnJvbSAnLi9HZW9tZXRyeUJWSC5qcyc7XG5cbmNvbnN0IF9vYmIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5jb25zdCBfcmF5ID0gLyogQF9fUFVSRV9fICovIG5ldyBSYXkoKTtcbmNvbnN0IF9kaXJlY3Rpb24gPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IF9pbnZlcnNlTWF0cml4ID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXRyaXg0KCk7XG5jb25zdCBfd29ybGRTY2FsZSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgX2dldHRlcnMgPSBbICdnZXRYJywgJ2dldFknLCAnZ2V0WicgXTtcblxuLyoqXG4gKiBAY2FsbGJhY2sgSW50ZXJzZWN0c1RyaWFuZ2xlQ2FsbGJhY2tcbiAqIEBwYXJhbSB7RXh0ZW5kZWRUcmlhbmdsZX0gdHJpYW5nbGUgLSBUaGUgdHJpYW5nbGUgcHJpbWl0aXZlIGluIGxvY2FsIHNwYWNlLlxuICogQHBhcmFtIHtudW1iZXJ9IHRyaWFuZ2xlSW5kZXggLSBUaGUgaW5kZXggb2YgdGhlIHRyaWFuZ2xlIGluIHRoZSBnZW9tZXRyeS5cbiAqIEBwYXJhbSB7Ym9vbGVhbn0gY29udGFpbmVkIC0gV2hldGhlciB0aGUgbm9kZSBib3VuZHMgYXJlIGZ1bGx5IGNvbnRhaW5lZCBieSB0aGUgcXVlcnkgc2hhcGUuXG4gKiBAcGFyYW0ge251bWJlcn0gZGVwdGggLSBUaGUgZGVwdGggb2YgdGhlIG5vZGUgaW4gdGhlIHRyZWUuXG4gKiBAcmV0dXJucyB7Ym9vbGVhbn0gUmV0dXJuIGB0cnVlYCB0byBzdG9wIHRyYXZlcnNhbC5cbiAqL1xuXG4vKipcbiAqIEBjYWxsYmFjayBJbnRlcnNlY3RzVHJpYW5nbGVzQ2FsbGJhY2tcbiAqIEBwYXJhbSB7RXh0ZW5kZWRUcmlhbmdsZX0gdHJpYW5nbGUxIC0gVHJpYW5nbGUgZnJvbSB0aGlzIEJWSCBpbiBsb2NhbCBzcGFjZS5cbiAqIEBwYXJhbSB7RXh0ZW5kZWRUcmlhbmdsZX0gdHJpYW5nbGUyIC0gVHJpYW5nbGUgZnJvbSBgb3RoZXJCdmhgLCB0cmFuc2Zvcm1lZCBpbnRvIGxvY2FsIHNwYWNlLlxuICogQHBhcmFtIHtudW1iZXJ9IHRyaWFuZ2xlSW5kZXgxIC0gVHJpYW5nbGUgaW5kZXggaW4gdGhlIGZpcnN0IGdlb21ldHJ5LlxuICogQHBhcmFtIHtudW1iZXJ9IHRyaWFuZ2xlSW5kZXgyIC0gVHJpYW5nbGUgaW5kZXggaW4gdGhlIHNlY29uZCBnZW9tZXRyeS5cbiAqIEBwYXJhbSB7bnVtYmVyfSBkZXB0aDEgLSBEZXB0aCBvZiB0aGUgbm9kZSBpbiB0aGUgZmlyc3QgQlZILlxuICogQHBhcmFtIHtudW1iZXJ9IG5vZGVJbmRleDEgLSBOb2RlIGluZGV4IGluIHRoZSBmaXJzdCBCVkguXG4gKiBAcGFyYW0ge251bWJlcn0gZGVwdGgyIC0gRGVwdGggb2YgdGhlIG5vZGUgaW4gdGhlIHNlY29uZCBCVkguXG4gKiBAcGFyYW0ge251bWJlcn0gbm9kZUluZGV4MiAtIE5vZGUgaW5kZXggaW4gdGhlIHNlY29uZCBCVkguXG4gKiBAcmV0dXJucyB7Ym9vbGVhbn0gUmV0dXJuIGB0cnVlYCB0byBzdG9wIHRyYXZlcnNhbC5cbiAqL1xuXG4vKipcbiAqIFBsYWluLW9iamVjdCByZXByZXNlbnRhdGlvbiBvZiBhIGBNZXNoQlZIYCBwcm9kdWNlZCBieSBgTWVzaEJWSC5zZXJpYWxpemVgIGFuZFxuICogY29uc3VtZWQgYnkgYE1lc2hCVkguZGVzZXJpYWxpemVgLiBTdWl0YWJsZSBmb3IgdHJhbnNmZXIgYWNyb3NzIFdlYldvcmtlciBib3VuZGFyaWVzXG4gKiBvciBzdG9yYWdlLCB3aXRoIG9wdGlvbmFsIGJ1ZmZlciBzaGFyaW5nIHZpYSBgU2hhcmVkQXJyYXlCdWZmZXJgLlxuICpcbiAqIEB0eXBlZGVmIHtPYmplY3R9IFNlcmlhbGl6ZWRCVkhcbiAqIEBwcm9wZXJ0eSB7QXJyYXk8QXJyYXlCdWZmZXI+fSByb290cyAtIEJWSCByb290IG5vZGUgYnVmZmVycy5cbiAqIEBwcm9wZXJ0eSB7SW50MzJBcnJheXxVaW50MzJBcnJheXxVaW50MTZBcnJheXxudWxsfSBpbmRleCAtIFNlcmlhbGl6ZWQgZ2VvbWV0cnkgaW5kZXggYnVmZmVyLlxuICogQHByb3BlcnR5IHtVaW50MzJBcnJheXxVaW50MTZBcnJheXxudWxsfSBpbmRpcmVjdEJ1ZmZlciAtIEluZGlyZWN0IHByaW1pdGl2ZSBpbmRleCBidWZmZXIsIG9yIGBudWxsYFxuICogICBpZiB0aGUgQlZIIHdhcyBub3QgYnVpbHQgaW4gaW5kaXJlY3QgbW9kZS5cbiAqL1xuXG4vKipcbiAqIEB0eXBlZGVmIHtPYmplY3R9IEhpdFBvaW50SW5mb1xuICogQHByb3BlcnR5IHtWZWN0b3IzfSBwb2ludCAtIFRoZSBjbG9zZXN0IHBvaW50IG9uIHRoZSBtZXNoIHN1cmZhY2UuXG4gKiBAcHJvcGVydHkge251bWJlcn0gZGlzdGFuY2UgLSBEaXN0YW5jZSBmcm9tIHRoZSBxdWVyeSBwb2ludCB0byB0aGUgY2xvc2VzdCBwb2ludC5cbiAqIEBwcm9wZXJ0eSB7bnVtYmVyfSBmYWNlSW5kZXggLSBJbmRleCBvZiB0aGUgdHJpYW5nbGUgY29udGFpbmluZyB0aGUgY2xvc2VzdCBwb2ludC4gQ2FuIGJlXG4gKiAgIHBhc3NlZCB0byBgZ2V0VHJpYW5nbGVIaXRQb2ludEluZm9gIHRvIHJldHJpZXZlIFVWLCBub3JtYWwsIGFuZCBtYXRlcmlhbCBpbmRleC5cbiAqL1xuXG4vKipcbiAqIFRoZSBNZXNoQlZIIGdlbmVyYXRpb24gcHJvY2VzcyBtb2RpZmllcyB0aGUgZ2VvbWV0cnkncyBpbmRleCBidWZmZXJBdHRyaWJ1dGUgaW4gcGxhY2UgdG8gc2F2ZVxuICogbWVtb3J5LiBUaGUgQlZIIGNvbnN0cnVjdGlvbiB3aWxsIHVzZSB0aGUgZ2VvbWV0cnkncyBib3VuZGluZ0JveCBpZiBpdCBleGlzdHMgb3Igc2V0IGl0IGlmIGl0XG4gKiBkb2VzIG5vdC4gVGhlIEJWSCB3aWxsIG5vIGxvbmdlciB3b3JrIGNvcnJlY3RseSBpZiB0aGUgaW5kZXggYnVmZmVyIGlzIG1vZGlmaWVkLlxuICpcbiAqIE9ubHkgdHJpYW5nbGVzIHdpdGhpbiB0aGUgZ2VvbWV0cnkncyBkcmF3IHJhbmdlIChvciBwcm92aWRlZCBgcmFuZ2VgIG9wdGlvbikgYXJlIGluY2x1ZGVkIGluIHRoZVxuICogQlZILiBXaGVuIGEgZ2VvbWV0cnkgaGFzIG11bHRpcGxlIGdyb3Vwcywgb25seSB0cmlhbmdsZXMgd2l0aGluIHRoZSBkZWZpbmVkIGdyb3VwIHJhbmdlcyBhcmVcbiAqIGluY2x1ZGVkLiBUcmlhbmdsZXMgaW4gZ2FwcyBiZXR3ZWVuIGdyb3VwcyBhcmUgZXhjbHVkZWQuXG4gKlxuICogTm90ZSB0aGF0IGFsbCBxdWVyeSBmdW5jdGlvbnMgZXhwZWN0IGFyZ3VtZW50cyBpbiBsb2NhbCBzcGFjZSBvZiB0aGUgQlZIIGFuZCByZXR1cm4gcmVzdWx0cyBpblxuICogbG9jYWwgc3BhY2UsIGFzIHdlbGwuIElmIHdvcmxkIHNwYWNlIHJlc3VsdHMgYXJlIG5lZWRlZCB0aGV5IG11c3QgYmUgdHJhbnNmb3JtZWQgaW50byB3b3JsZCBzcGFjZVxuICogdXNpbmcgYG9iamVjdC5tYXRyaXhXb3JsZGAuXG4gKlxuICogQHBhcmFtIHtCdWZmZXJHZW9tZXRyeX0gZ2VvbWV0cnlcbiAqIEBwYXJhbSB7T2JqZWN0fSBbb3B0aW9uc10gLSBTYW1lIG9wdGlvbnMgYXMge0BsaW5rIEdlb21ldHJ5QlZIfS5cbiAqIEBleHRlbmRzIEdlb21ldHJ5QlZIXG4gKi9cbmV4cG9ydCBjbGFzcyBNZXNoQlZIIGV4dGVuZHMgR2VvbWV0cnlCVkgge1xuXG5cdC8qKlxuXHQgKiBHZW5lcmF0ZXMgYSByZXByZXNlbnRhdGlvbiBvZiB0aGUgY29tcGxldGUgYm91bmRzIHRyZWUgYW5kIHRoZSBnZW9tZXRyeSBpbmRleCBidWZmZXIgd2hpY2hcblx0ICogY2FuIGJlIHVzZWQgdG8gcmVjcmVhdGUgYSBib3VuZHMgdHJlZSB1c2luZyB0aGUgYGRlc2VyaWFsaXplYCBmdW5jdGlvbi4gVGhlIGBzZXJpYWxpemVgIGFuZFxuXHQgKiBgZGVzZXJpYWxpemVgIGZ1bmN0aW9ucyBjYW4gYmUgdXNlZCB0byBnZW5lcmF0ZSBhIE1lc2hCVkggYXN5bmNocm9ub3VzbHkgaW4gYSBiYWNrZ3JvdW5kIHdlYlxuXHQgKiB3b3JrZXIgdG8gcHJldmVudCB0aGUgbWFpbiB0aHJlYWQgZnJvbSBzdHV0dGVyaW5nLiBUaGUgQlZIIHJvb3RzIGJ1ZmZlciBzdG9yZWQgaW4gdGhlXG5cdCAqIHNlcmlhbGl6ZWQgcmVwcmVzZW50YXRpb24gYXJlIHRoZSBzYW1lIGFzIHRoZSBvbmVzIHVzZWQgYnkgdGhlIG9yaWdpbmFsIEJWSCBzbyB0aGV5IHNob3VsZFxuXHQgKiBub3QgYmUgbW9kaWZpZWQuIElmIGBTaGFyZWRBcnJheUJ1ZmZlcnNgIGFyZSB1c2VkIHRoZW4gdGhlIHNhbWUgQlZIIG1lbW9yeSBjYW4gYmUgdXNlZCBmb3Jcblx0ICogbXVsdGlwbGUgQlZIIGluIG11bHRpcGxlIFdlYldvcmtlcnMuXG5cdCAqXG5cdCAqIEBzdGF0aWNcblx0ICogQHBhcmFtIHtNZXNoQlZIfSBidmggLSBUaGUgQlZIIHRvIHNlcmlhbGl6ZS5cblx0ICogQHBhcmFtIHtPYmplY3R9IFtvcHRpb25zXVxuXHQgKiBAcGFyYW0ge2Jvb2xlYW59IFtvcHRpb25zLmNsb25lQnVmZmVycz10cnVlXSAtIElmIGB0cnVlYCwgdGhlIGluZGV4IGFuZCBCVkggcm9vdCBidWZmZXJzXG5cdCAqICAgYXJlIGNsb25lZCBzbyB0aGUgc2VyaWFsaXplZCBkYXRhIGlzIGluZGVwZW5kZW50IG9mIHRoZSBsaXZlIEJWSC5cblx0ICogQHJldHVybnMge1NlcmlhbGl6ZWRCVkh9XG5cdCAqL1xuXHRzdGF0aWMgc2VyaWFsaXplKCBidmgsIG9wdGlvbnMgPSB7fSApIHtcblxuXHRcdG9wdGlvbnMgPSB7XG5cdFx0XHRjbG9uZUJ1ZmZlcnM6IHRydWUsXG5cdFx0XHQuLi5vcHRpb25zLFxuXHRcdH07XG5cblx0XHRjb25zdCBnZW9tZXRyeSA9IGJ2aC5nZW9tZXRyeTtcblx0XHRjb25zdCByb290RGF0YSA9IGJ2aC5fcm9vdHM7XG5cdFx0Y29uc3QgaW5kaXJlY3RCdWZmZXIgPSBidmguX2luZGlyZWN0QnVmZmVyO1xuXHRcdGNvbnN0IGluZGV4QXR0cmlidXRlID0gZ2VvbWV0cnkuZ2V0SW5kZXgoKTtcblx0XHRjb25zdCByZXN1bHQgPSB7XG5cdFx0XHR2ZXJzaW9uOiAxLFxuXHRcdFx0cm9vdHM6IG51bGwsXG5cdFx0XHRpbmRleDogbnVsbCxcblx0XHRcdGluZGlyZWN0QnVmZmVyOiBudWxsLFxuXHRcdH07XG5cdFx0aWYgKCBvcHRpb25zLmNsb25lQnVmZmVycyApIHtcblxuXHRcdFx0cmVzdWx0LnJvb3RzID0gcm9vdERhdGEubWFwKCByb290ID0+IHJvb3Quc2xpY2UoKSApO1xuXHRcdFx0cmVzdWx0LmluZGV4ID0gaW5kZXhBdHRyaWJ1dGUgPyBpbmRleEF0dHJpYnV0ZS5hcnJheS5zbGljZSgpIDogbnVsbDtcblx0XHRcdHJlc3VsdC5pbmRpcmVjdEJ1ZmZlciA9IGluZGlyZWN0QnVmZmVyID8gaW5kaXJlY3RCdWZmZXIuc2xpY2UoKSA6IG51bGw7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXN1bHQucm9vdHMgPSByb290RGF0YTtcblx0XHRcdHJlc3VsdC5pbmRleCA9IGluZGV4QXR0cmlidXRlID8gaW5kZXhBdHRyaWJ1dGUuYXJyYXkgOiBudWxsO1xuXHRcdFx0cmVzdWx0LmluZGlyZWN0QnVmZmVyID0gaW5kaXJlY3RCdWZmZXI7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gcmVzdWx0O1xuXG5cdH1cblxuXHQvKipcblx0ICogUmV0dXJucyBhIG5ldyBNZXNoQlZIIGluc3RhbmNlIGZyb20gdGhlIHNlcmlhbGl6ZWQgZGF0YS4gYGdlb21ldHJ5YCBpcyB0aGUgZ2VvbWV0cnkgdXNlZFxuXHQgKiB0byBnZW5lcmF0ZSB0aGUgb3JpZ2luYWwgQlZIIGBkYXRhYCB3YXMgZGVyaXZlZCBmcm9tLiBUaGUgcm9vdCBidWZmZXJzIHN0b3JlZCBpbiBgZGF0YWBcblx0ICogYXJlIHNldCBkaXJlY3RseSBvbiB0aGUgbmV3IEJWSCBzbyB0aGUgbWVtb3J5IGlzIHNoYXJlZC5cblx0ICpcblx0ICogQHN0YXRpY1xuXHQgKiBAcGFyYW0ge1NlcmlhbGl6ZWRCVkh9IGRhdGEgLSBTZXJpYWxpemVkIEJWSCBkYXRhLlxuXHQgKiBAcGFyYW0ge0J1ZmZlckdlb21ldHJ5fSBnZW9tZXRyeSAtIFRoZSBnZW9tZXRyeSB0aGUgQlZIIHdhcyBvcmlnaW5hbGx5IGJ1aWx0IGZyb20uXG5cdCAqIEBwYXJhbSB7T2JqZWN0fSBbb3B0aW9uc11cblx0ICogQHBhcmFtIHtib29sZWFufSBbb3B0aW9ucy5zZXRJbmRleD10cnVlXSAtIElmIGB0cnVlYCwgc2V0cyBgZ2VvbWV0cnkuaW5kZXhgIGZyb20gdGhlXG5cdCAqICAgc2VyaWFsaXplZCBpbmRleCBidWZmZXIgKGNyZWF0aW5nIG9uZSBpZiBub25lIGV4aXN0cykuXG5cdCAqIEByZXR1cm5zIHtNZXNoQlZIfVxuXHQgKi9cblx0c3RhdGljIGRlc2VyaWFsaXplKCBkYXRhLCBnZW9tZXRyeSwgb3B0aW9ucyA9IHt9ICkge1xuXG5cdFx0b3B0aW9ucyA9IHtcblx0XHRcdHNldEluZGV4OiB0cnVlLFxuXHRcdFx0aW5kaXJlY3Q6IEJvb2xlYW4oIGRhdGEuaW5kaXJlY3RCdWZmZXIgKSxcblx0XHRcdC4uLm9wdGlvbnMsXG5cdFx0fTtcblxuXHRcdGNvbnN0IHsgaW5kZXgsIHJvb3RzLCBpbmRpcmVjdEJ1ZmZlciB9ID0gZGF0YTtcblxuXHRcdC8vIGhhbmRsZSBiYWNrd2FyZHMgY29tcGF0aWJpbGl0eSBieSBmaXhpbmcgdXAgdGhlIGJ1ZmZlciByb290c1xuXHRcdC8vIHNlZSBpc3N1ZSBna2pvaG5zb24vdGhyZWUtbWVzaC1idmgjNzU5XG5cdFx0aWYgKCAhIGRhdGEudmVyc2lvbiApIHtcblxuXHRcdFx0Y29uc29sZS53YXJuKFxuXHRcdFx0XHQnTWVzaEJWSC5kZXNlcmlhbGl6ZTogU2VyaWFsaXphdGlvbiBmb3JtYXQgaGFzIGJlZW4gY2hhbmdlZCBhbmQgd2lsbCBiZSBmaXhlZCB1cC4gJyArXG5cdFx0XHRcdCdJdCBpcyByZWNvbW1lbmRlZCB0byByZWdlbmVyYXRlIGFueSBzdG9yZWQgc2VyaWFsaXplZCBkYXRhLidcblx0XHRcdCk7XG5cdFx0XHRmaXh1cFZlcnNpb24wKCByb290cyApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgYnZoID0gbmV3IE1lc2hCVkgoIGdlb21ldHJ5LCB7IC4uLm9wdGlvbnMsIFsgU0tJUF9HRU5FUkFUSU9OIF06IHRydWUgfSApO1xuXHRcdGJ2aC5fcm9vdHMgPSByb290cztcblx0XHRidmguX2luZGlyZWN0QnVmZmVyID0gaW5kaXJlY3RCdWZmZXIgfHwgbnVsbDtcblxuXHRcdGlmICggb3B0aW9ucy5zZXRJbmRleCApIHtcblxuXHRcdFx0Y29uc3QgaW5kZXhBdHRyaWJ1dGUgPSBnZW9tZXRyeS5nZXRJbmRleCgpO1xuXHRcdFx0aWYgKCBpbmRleEF0dHJpYnV0ZSA9PT0gbnVsbCApIHtcblxuXHRcdFx0XHRjb25zdCBuZXdJbmRleCA9IG5ldyBCdWZmZXJBdHRyaWJ1dGUoIGRhdGEuaW5kZXgsIDEsIGZhbHNlICk7XG5cdFx0XHRcdGdlb21ldHJ5LnNldEluZGV4KCBuZXdJbmRleCApO1xuXG5cdFx0XHR9IGVsc2UgaWYgKCBpbmRleEF0dHJpYnV0ZS5hcnJheSAhPT0gaW5kZXggKSB7XG5cblx0XHRcdFx0aW5kZXhBdHRyaWJ1dGUuYXJyYXkuc2V0KCBpbmRleCApO1xuXHRcdFx0XHRpbmRleEF0dHJpYnV0ZS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHJldHVybiBidmg7XG5cblx0XHQvLyBjb252ZXJ0IHZlcnNpb24gMCBzZXJpYWxpemVkIGRhdGEgKHVpbnQzMiBpbmRpY2VzKSB0byB2ZXJzaW9uIDEgKG5vZGUgaW5kaWNlcylcblx0XHRmdW5jdGlvbiBmaXh1cFZlcnNpb24wKCByb290cyApIHtcblxuXHRcdFx0Zm9yICggbGV0IHJvb3RJbmRleCA9IDA7IHJvb3RJbmRleCA8IHJvb3RzLmxlbmd0aDsgcm9vdEluZGV4ICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IHJvb3QgPSByb290c1sgcm9vdEluZGV4IF07XG5cdFx0XHRcdGNvbnN0IHVpbnQzMkFycmF5ID0gbmV3IFVpbnQzMkFycmF5KCByb290ICk7XG5cdFx0XHRcdGNvbnN0IHVpbnQxNkFycmF5ID0gbmV3IFVpbnQxNkFycmF5KCByb290ICk7XG5cblx0XHRcdFx0Ly8gaXRlcmF0ZSBvdmVyIG5vZGVzIGFuZCBjb252ZXJ0IHJpZ2h0IGNoaWxkIG9mZnNldHNcblx0XHRcdFx0Zm9yICggbGV0IG5vZGUgPSAwLCBsID0gcm9vdC5ieXRlTGVuZ3RoIC8gQllURVNfUEVSX05PREU7IG5vZGUgPCBsOyBub2RlICsrICkge1xuXG5cdFx0XHRcdFx0Y29uc3Qgbm9kZTMySW5kZXggPSBVSU5UMzJfUEVSX05PREUgKiBub2RlO1xuXHRcdFx0XHRcdGNvbnN0IG5vZGUxNkluZGV4ID0gMiAqIG5vZGUzMkluZGV4O1xuXHRcdFx0XHRcdGlmICggISBJU19MRUFGKCBub2RlMTZJbmRleCwgdWludDE2QXJyYXkgKSApIHtcblxuXHRcdFx0XHRcdFx0Ly8gY29udmVydCBhYnNvbHV0ZSByaWdodCBjaGlsZCBvZmZzZXQgdG8gcmVsYXRpdmUgb2Zmc2V0XG5cdFx0XHRcdFx0XHR1aW50MzJBcnJheVsgbm9kZTMySW5kZXggKyA2IF0gPSB1aW50MzJBcnJheVsgbm9kZTMySW5kZXggKyA2IF0gLyBVSU5UMzJfUEVSX05PREUgLSBub2RlO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH1cblxuXHRnZXQgcHJpbWl0aXZlU3RyaWRlKCkge1xuXG5cdFx0cmV0dXJuIDM7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBIZWxwZXIgZnVuY3Rpb24gZm9yIHVzZSB3aGVuIGBpbmRpcmVjdGAgaXMgc2V0IHRvIHRydWUuIFRoaXMgZnVuY3Rpb24gdGFrZXMgYSB0cmlhbmdsZVxuXHQgKiBpbmRleCBpbiB0aGUgQlZIIGxheW91dCBhbmQgcmV0dXJucyB0aGUgYXNzb2NpYXRlZCB0cmlhbmdsZSBpbmRleCBpbiB0aGUgZ2VvbWV0cnkgaW5kZXhcblx0ICogYnVmZmVyIG9yIHBvc2l0aW9uIGF0dHJpYnV0ZS5cblx0ICogQHR5cGUge2Z1bmN0aW9uKG51bWJlcik6IG51bWJlcn1cblx0ICogQHJlYWRvbmx5XG5cdCAqL1xuXHRnZXQgcmVzb2x2ZVRyaWFuZ2xlSW5kZXgoKSB7XG5cblx0XHRyZXR1cm4gdGhpcy5yZXNvbHZlUHJpbWl0aXZlSW5kZXg7XG5cblx0fVxuXG5cdGNvbnN0cnVjdG9yKCBnZW9tZXRyeSwgb3B0aW9ucyA9IHt9ICkge1xuXG5cdFx0aWYgKCBvcHRpb25zLm1heExlYWZUcmlzICkge1xuXG5cdFx0XHRjb25zb2xlLndhcm4oICdNZXNoQlZIOiBcIm1heExlYWZUcmlzXCIgb3B0aW9uIGhhcyBiZWVuIGRlcHJlY2F0ZWQuIFVzZSBcInRhcmdldExlYWZTaXplXCIsIGluc3RlYWQuJyApO1xuXHRcdFx0b3B0aW9ucyA9IHtcblx0XHRcdFx0Li4ub3B0aW9ucyxcblx0XHRcdFx0dGFyZ2V0TGVhZlNpemU6IG9wdGlvbnMubWF4TGVhZlRyaXMsXG5cdFx0XHR9O1xuXG5cdFx0fVxuXG5cdFx0c3VwZXIoIGdlb21ldHJ5LCBvcHRpb25zICk7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBBZGp1c3RzIGFsbCB0cmlhbmdsZSBvZmZzZXRzIHN0b3JlZCBpbiB0aGUgQlZIIGJ5IHRoZSBnaXZlbiBvZmZzZXQuIFRoaXMgaXMgdXNlZnVsIHdoZW4gdGhlXG5cdCAqIHRyaWFuZ2xlIGRhdGEgaGFzIGJlZW4gY29tcGFjdGVkIG9yIHNoaWZ0ZWQgaW4gdGhlIGdlb21ldHJ5IGJ1ZmZlcnMgKGUuZy4gaW4gYEJhdGNoZWRNZXNoYFxuXHQgKiB3aGVuIGdlb21ldHJpZXMgYXJlIGNvbXBhY3RlZCB1c2luZyB0aGUgJ29wdGltaXplJyBmdW5jdGlvbiBvciBjb25zdHJ1Y3RpbmcgYSAnbWVyZ2VkJyBCVkgpLlxuXHQgKiBUaGlzIGZ1bmN0aW9uIG9ubHkgYWRqdXN0cyB0aGUgQlZIIHRvIHBvaW50IHRvIGRpZmZlcmVudCB0cmlhbmdsZXMgaW4gdGhlIGdlb21ldHJ5LiBUaGVcblx0ICogZ2VvbWV0cnkncyBpbmRleCBidWZmZXIgYW5kL29yIHBvc2l0aW9uIGF0dHJpYnV0ZXMgbXVzdCBiZSB1cGRhdGVkIHNlcGFyYXRlbHkgdG8gbWF0Y2guXG5cdCAqXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBvZmZzZXRcblx0ICogQHJldHVybnMge3ZvaWR9XG5cdCAqL1xuXHQvLyBpbXBsZW1lbnQgYWJzdHJhY3QgbWV0aG9kcyBmcm9tIEJWSCBiYXNlIGNsYXNzXG5cdHNoaWZ0VHJpYW5nbGVPZmZzZXRzKCBvZmZzZXQgKSB7XG5cblx0XHRyZXR1cm4gc3VwZXIuc2hpZnRQcmltaXRpdmVPZmZzZXRzKCBvZmZzZXQgKTtcblxuXHR9XG5cblx0Ly8gd3JpdGUgcHJpbWl0aXZlIGJvdW5kcyB0byB0aGUgYnVmZmVyIC0gdXNlZCBvbmx5IGZvciB2YWxpZGF0ZUJvdW5kcyBhdCB0aGUgbW9tZW50XG5cdHdyaXRlUHJpbWl0aXZlQm91bmRzKCBpLCB0YXJnZXRCdWZmZXIsIGJhc2VJbmRleCApIHtcblxuXHRcdGNvbnN0IGdlb21ldHJ5ID0gdGhpcy5nZW9tZXRyeTtcblx0XHRjb25zdCBpbmRpcmVjdEJ1ZmZlciA9IHRoaXMuX2luZGlyZWN0QnVmZmVyO1xuXHRcdGNvbnN0IHBvc0F0dHIgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRcdGNvbnN0IGluZGV4ID0gZ2VvbWV0cnkuaW5kZXggPyBnZW9tZXRyeS5pbmRleC5hcnJheSA6IG51bGw7XG5cblx0XHRjb25zdCB0cmkgPSBpbmRpcmVjdEJ1ZmZlciA/IGluZGlyZWN0QnVmZmVyWyBpIF0gOiBpO1xuXHRcdGNvbnN0IHRyaTMgPSB0cmkgKiAzO1xuXG5cdFx0bGV0IGFpID0gdHJpMyArIDA7XG5cdFx0bGV0IGJpID0gdHJpMyArIDE7XG5cdFx0bGV0IGNpID0gdHJpMyArIDI7XG5cblx0XHRpZiAoIGluZGV4ICkge1xuXG5cdFx0XHRhaSA9IGluZGV4WyBhaSBdO1xuXHRcdFx0YmkgPSBpbmRleFsgYmkgXTtcblx0XHRcdGNpID0gaW5kZXhbIGNpIF07XG5cblx0XHR9XG5cblx0XHRmb3IgKCBsZXQgZWwgPSAwOyBlbCA8IDM7IGVsICsrICkge1xuXG5cdFx0XHRjb25zdCBhID0gcG9zQXR0clsgX2dldHRlcnNbIGVsIF0gXSggYWkgKTtcblx0XHRcdGNvbnN0IGIgPSBwb3NBdHRyWyBfZ2V0dGVyc1sgZWwgXSBdKCBiaSApO1xuXHRcdFx0Y29uc3QgYyA9IHBvc0F0dHJbIF9nZXR0ZXJzWyBlbCBdIF0oIGNpICk7XG5cblx0XHRcdGxldCBtaW4gPSBhO1xuXHRcdFx0aWYgKCBiIDwgbWluICkgbWluID0gYjtcblx0XHRcdGlmICggYyA8IG1pbiApIG1pbiA9IGM7XG5cblx0XHRcdGxldCBtYXggPSBhO1xuXHRcdFx0aWYgKCBiID4gbWF4ICkgbWF4ID0gYjtcblx0XHRcdGlmICggYyA+IG1heCApIG1heCA9IGM7XG5cblx0XHRcdC8vIFdyaXRlIGluIG1pbi9tYXggZm9ybWF0IFttaW54LCBtaW55LCBtaW56LCBtYXh4LCBtYXh5LCBtYXh6XVxuXHRcdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyBlbCBdID0gbWluO1xuXHRcdFx0dGFyZ2V0QnVmZmVyWyBiYXNlSW5kZXggKyBlbCArIDMgXSA9IG1heDtcblxuXHRcdH1cblxuXHRcdHJldHVybiB0YXJnZXRCdWZmZXI7XG5cblx0fVxuXG5cdC8vIHByZWNvbXB1dGVzIHRoZSBib3VuZGluZyBib3ggZm9yIGVhY2ggdHJpYW5nbGU7IHJlcXVpcmVkIGZvciBxdWlja2x5IGNhbGN1bGF0aW5nIHRyZWUgc3BsaXRzLlxuXHQvLyByZXN1bHQgaXMgYW4gYXJyYXkgb2Ygc2l6ZSBjb3VudCAqIDYgd2hlcmUgdHJpYW5nbGUgaSBtYXBzIHRvIGFcblx0Ly8gW3hfY2VudGVyLCB4X2RlbHRhLCB5X2NlbnRlciwgeV9kZWx0YSwgel9jZW50ZXIsIHpfZGVsdGFdIHR1cGxlIHN0YXJ0aW5nIGF0IGluZGV4IChpIC0gb2Zmc2V0KSAqIDYsXG5cdC8vIHJlcHJlc2VudGluZyB0aGUgY2VudGVyIGFuZCBoYWxmLWV4dGVudCBpbiBlYWNoIGRpbWVuc2lvbiBvZiB0cmlhbmdsZSBpXG5cdGNvbXB1dGVQcmltaXRpdmVCb3VuZHMoIG9mZnNldCwgY291bnQsIHRhcmdldEJ1ZmZlciApIHtcblxuXHRcdGNvbnN0IGdlb21ldHJ5ID0gdGhpcy5nZW9tZXRyeTtcblx0XHRjb25zdCBpbmRpcmVjdEJ1ZmZlciA9IHRoaXMuX2luZGlyZWN0QnVmZmVyO1xuXHRcdGNvbnN0IHBvc0F0dHIgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRcdGNvbnN0IGluZGV4ID0gZ2VvbWV0cnkuaW5kZXggPyBnZW9tZXRyeS5pbmRleC5hcnJheSA6IG51bGw7XG5cdFx0Y29uc3Qgbm9ybWFsaXplZCA9IHBvc0F0dHIubm9ybWFsaXplZDtcblxuXHRcdGlmICggb2Zmc2V0IDwgMCB8fCBjb3VudCArIG9mZnNldCAtIHRhcmdldEJ1ZmZlci5vZmZzZXQgPiB0YXJnZXRCdWZmZXIubGVuZ3RoIC8gNiApIHtcblxuXHRcdFx0dGhyb3cgbmV3IEVycm9yKCAnTWVzaEJWSDogY29tcHV0ZSB0cmlhbmdsZSBib3VuZHMgcmFuZ2UgaXMgaW52YWxpZC4nICk7XG5cblx0XHR9XG5cblx0XHQvLyB1c2VkIGZvciBub24tbm9ybWFsaXplZCBwb3NpdGlvbnNcblx0XHRjb25zdCBwb3NBcnIgPSBwb3NBdHRyLmFycmF5O1xuXG5cdFx0Ly8gc3VwcG9ydCBmb3IgYW4gaW50ZXJsZWF2ZWQgcG9zaXRpb24gYnVmZmVyXG5cdFx0Y29uc3QgYnVmZmVyT2Zmc2V0ID0gcG9zQXR0ci5vZmZzZXQgfHwgMDtcblx0XHRsZXQgc3RyaWRlID0gMztcblx0XHRpZiAoIHBvc0F0dHIuaXNJbnRlcmxlYXZlZEJ1ZmZlckF0dHJpYnV0ZSApIHtcblxuXHRcdFx0c3RyaWRlID0gcG9zQXR0ci5kYXRhLnN0cmlkZTtcblxuXHRcdH1cblxuXHRcdC8vIHVzZWQgZm9yIG5vcm1hbGl6ZWQgcG9zaXRpb25zXG5cdFx0Y29uc3QgZ2V0dGVycyA9IFsgJ2dldFgnLCAnZ2V0WScsICdnZXRaJyBdO1xuXHRcdGNvbnN0IHdyaXRlT2Zmc2V0ID0gdGFyZ2V0QnVmZmVyLm9mZnNldDtcblxuXHRcdC8vIGl0ZXJhdGUgb3ZlciB0aGUgdHJpYW5nbGUgcmFuZ2Vcblx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IG9mZnNldCArIGNvdW50OyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgdHJpID0gaW5kaXJlY3RCdWZmZXIgPyBpbmRpcmVjdEJ1ZmZlclsgaSBdIDogaTtcblx0XHRcdGNvbnN0IHRyaTMgPSB0cmkgKiAzO1xuXHRcdFx0Y29uc3QgYm91bmRzSW5kZXhPZmZzZXQgPSAoIGkgLSB3cml0ZU9mZnNldCApICogNjtcblxuXHRcdFx0bGV0IGFpID0gdHJpMyArIDA7XG5cdFx0XHRsZXQgYmkgPSB0cmkzICsgMTtcblx0XHRcdGxldCBjaSA9IHRyaTMgKyAyO1xuXG5cdFx0XHRpZiAoIGluZGV4ICkge1xuXG5cdFx0XHRcdGFpID0gaW5kZXhbIGFpIF07XG5cdFx0XHRcdGJpID0gaW5kZXhbIGJpIF07XG5cdFx0XHRcdGNpID0gaW5kZXhbIGNpIF07XG5cblx0XHRcdH1cblxuXHRcdFx0Ly8gd2UgYWRkIHRoZSBzdHJpZGUgYW5kIG9mZnNldCBoZXJlIHNpbmNlIHdlIGFjY2VzcyB0aGUgYXJyYXkgZGlyZWN0bHlcblx0XHRcdC8vIGJlbG93IGZvciB0aGUgc2FrZSBvZiBwZXJmb3JtYW5jZVxuXHRcdFx0aWYgKCAhIG5vcm1hbGl6ZWQgKSB7XG5cblx0XHRcdFx0YWkgPSBhaSAqIHN0cmlkZSArIGJ1ZmZlck9mZnNldDtcblx0XHRcdFx0YmkgPSBiaSAqIHN0cmlkZSArIGJ1ZmZlck9mZnNldDtcblx0XHRcdFx0Y2kgPSBjaSAqIHN0cmlkZSArIGJ1ZmZlck9mZnNldDtcblxuXHRcdFx0fVxuXG5cdFx0XHRmb3IgKCBsZXQgZWwgPSAwOyBlbCA8IDM7IGVsICsrICkge1xuXG5cdFx0XHRcdGxldCBhLCBiLCBjO1xuXG5cdFx0XHRcdGlmICggbm9ybWFsaXplZCApIHtcblxuXHRcdFx0XHRcdGEgPSBwb3NBdHRyWyBnZXR0ZXJzWyBlbCBdIF0oIGFpICk7XG5cdFx0XHRcdFx0YiA9IHBvc0F0dHJbIGdldHRlcnNbIGVsIF0gXSggYmkgKTtcblx0XHRcdFx0XHRjID0gcG9zQXR0clsgZ2V0dGVyc1sgZWwgXSBdKCBjaSApO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHRhID0gcG9zQXJyWyBhaSArIGVsIF07XG5cdFx0XHRcdFx0YiA9IHBvc0FyclsgYmkgKyBlbCBdO1xuXHRcdFx0XHRcdGMgPSBwb3NBcnJbIGNpICsgZWwgXTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0bGV0IG1pbiA9IGE7XG5cdFx0XHRcdGlmICggYiA8IG1pbiApIG1pbiA9IGI7XG5cdFx0XHRcdGlmICggYyA8IG1pbiApIG1pbiA9IGM7XG5cblx0XHRcdFx0bGV0IG1heCA9IGE7XG5cdFx0XHRcdGlmICggYiA+IG1heCApIG1heCA9IGI7XG5cdFx0XHRcdGlmICggYyA+IG1heCApIG1heCA9IGM7XG5cblx0XHRcdFx0Ly8gSW5jcmVhc2UgdGhlIGJvdW5kcyBzaXplIGJ5IGZsb2F0MzIgZXBzaWxvbiB0byBhdm9pZCBwcmVjaXNpb24gZXJyb3JzIHdoZW5cblx0XHRcdFx0Ly8gY29udmVydGluZyB0byAzMiBiaXQgZmxvYXQuIFNjYWxlIHRoZSBlcHNpbG9uIGJ5IHRoZSBzaXplIG9mIHRoZSBudW1iZXJzIGJlaW5nXG5cdFx0XHRcdC8vIHdvcmtlZCB3aXRoLlxuXHRcdFx0XHRjb25zdCBoYWxmRXh0ZW50cyA9ICggbWF4IC0gbWluICkgLyAyO1xuXHRcdFx0XHRjb25zdCBlbDIgPSBlbCAqIDI7XG5cdFx0XHRcdHRhcmdldEJ1ZmZlclsgYm91bmRzSW5kZXhPZmZzZXQgKyBlbDIgKyAwIF0gPSBtaW4gKyBoYWxmRXh0ZW50cztcblx0XHRcdFx0dGFyZ2V0QnVmZmVyWyBib3VuZHNJbmRleE9mZnNldCArIGVsMiArIDEgXSA9IGhhbGZFeHRlbnRzICsgKCBNYXRoLmFicyggbWluICkgKyBoYWxmRXh0ZW50cyApICogRkxPQVQzMl9FUFNJTE9OO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gdGFyZ2V0QnVmZmVyO1xuXG5cdH1cblxuXHQvKipcblx0ICogQSBjb252ZW5pZW5jZSBmdW5jdGlvbiBmb3IgcGVyZm9ybWluZyBhIHJheWNhc3QgYmFzZWQgb24gYSBtZXNoLiBSZXN1bHRzIGFyZSBmb3JtZWQgbGlrZVxuXHQgKiB0aHJlZS5qcyByYXljYXN0IHJlc3VsdHMgaW4gd29ybGQgZnJhbWUuXG5cdCAqXG5cdCAqIEBwYXJhbSB7T2JqZWN0M0R9IG9iamVjdFxuXHQgKiBAcGFyYW0ge1JheWNhc3Rlcn0gcmF5Y2FzdGVyXG5cdCAqIEBwYXJhbSB7QXJyYXk8SW50ZXJzZWN0aW9uPn0gW2ludGVyc2VjdHM9W11dXG5cdCAqIEByZXR1cm5zIHtBcnJheTxJbnRlcnNlY3Rpb24+fVxuXHQgKi9cblx0cmF5Y2FzdE9iamVjdDNEKCBvYmplY3QsIHJheWNhc3RlciwgaW50ZXJzZWN0cyA9IFtdICkge1xuXG5cdFx0Y29uc3QgeyBtYXRlcmlhbCB9ID0gb2JqZWN0O1xuXHRcdGlmICggbWF0ZXJpYWwgPT09IHVuZGVmaW5lZCApIHtcblxuXHRcdFx0cmV0dXJuO1xuXG5cdFx0fVxuXG5cdFx0X2ludmVyc2VNYXRyaXguY29weSggb2JqZWN0Lm1hdHJpeFdvcmxkICkuaW52ZXJ0KCk7XG5cdFx0X3JheS5jb3B5KCByYXljYXN0ZXIucmF5ICkuYXBwbHlNYXRyaXg0KCBfaW52ZXJzZU1hdHJpeCApO1xuXG5cdFx0X3dvcmxkU2NhbGUuc2V0RnJvbU1hdHJpeFNjYWxlKCBvYmplY3QubWF0cml4V29ybGQgKTtcblx0XHRfZGlyZWN0aW9uLmNvcHkoIF9yYXkuZGlyZWN0aW9uICkubXVsdGlwbHkoIF93b3JsZFNjYWxlICk7XG5cblx0XHRjb25zdCBzY2FsZUZhY3RvciA9IF9kaXJlY3Rpb24ubGVuZ3RoKCk7XG5cdFx0Y29uc3QgbmVhciA9IHJheWNhc3Rlci5uZWFyIC8gc2NhbGVGYWN0b3I7XG5cdFx0Y29uc3QgZmFyID0gcmF5Y2FzdGVyLmZhciAvIHNjYWxlRmFjdG9yO1xuXG5cdFx0aWYgKCByYXljYXN0ZXIuZmlyc3RIaXRPbmx5ID09PSB0cnVlICkge1xuXG5cdFx0XHRsZXQgaGl0ID0gdGhpcy5yYXljYXN0Rmlyc3QoIF9yYXksIG1hdGVyaWFsLCBuZWFyLCBmYXIgKTtcblx0XHRcdGhpdCA9IGNvbnZlcnRSYXljYXN0SW50ZXJzZWN0KCBoaXQsIG9iamVjdCwgcmF5Y2FzdGVyICk7XG5cdFx0XHRpZiAoIGhpdCApIHtcblxuXHRcdFx0XHRpbnRlcnNlY3RzLnB1c2goIGhpdCApO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRjb25zdCBoaXRzID0gdGhpcy5yYXljYXN0KCBfcmF5LCBtYXRlcmlhbCwgbmVhciwgZmFyICk7XG5cdFx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSBoaXRzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0Y29uc3QgaGl0ID0gY29udmVydFJheWNhc3RJbnRlcnNlY3QoIGhpdHNbIGkgXSwgb2JqZWN0LCByYXljYXN0ZXIgKTtcblx0XHRcdFx0aWYgKCBoaXQgKSB7XG5cblx0XHRcdFx0XHRpbnRlcnNlY3RzLnB1c2goIGhpdCApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIGludGVyc2VjdHM7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBSZWZpdCB0aGUgbm9kZSBib3VuZHMgdG8gdGhlIGN1cnJlbnQgdHJpYW5nbGUgcG9zaXRpb25zLiBUaGlzIGlzIHF1aWNrZXIgdGhhbiByZWdlbmVyYXRpbmdcblx0ICogYSBuZXcgQlZIIGJ1dCB3aWxsIG5vdCBiZSBvcHRpbWFsIGFmdGVyIHNpZ25pZmljYW50IGNoYW5nZXMgdG8gdGhlIHZlcnRpY2VzLiBgbm9kZUluZGljZXNgXG5cdCAqIGlzIGEgc2V0IG9mIG5vZGUgaW5kaWNlcyAocHJvdmlkZWQgYnkgdGhlIGBzaGFwZWNhc3RgIGZ1bmN0aW9uKSB0aGF0IG5lZWQgdG8gYmUgcmVmaXRcblx0ICogaW5jbHVkaW5nIGFsbCBpbnRlcm5hbCBub2Rlcy5cblx0ICpcblx0ICogQHBhcmFtIHtTZXQ8bnVtYmVyPnxBcnJheTxudW1iZXI+fG51bGx9IFtub2RlSW5kaWNlcz1udWxsXVxuXHQgKi9cblx0cmVmaXQoIG5vZGVJbmRpY2VzID0gbnVsbCApIHtcblxuXHRcdGNvbnN0IHJlZml0RnVuYyA9IHRoaXMuaW5kaXJlY3QgPyByZWZpdF9pbmRpcmVjdCA6IHJlZml0O1xuXHRcdHJldHVybiByZWZpdEZ1bmMoIHRoaXMsIG5vZGVJbmRpY2VzICk7XG5cblx0fVxuXG5cdC8qIENvcmUgQ2FzdCBGdW5jdGlvbnMgKi9cblxuXHQvKipcblx0ICogUmV0dXJucyBhbGwgcmF5Y2FzdCB0cmlhbmdsZSBoaXRzIGluIHVuc29ydGVkIG9yZGVyLiBJdCBpcyBleHBlY3RlZCB0aGF0IGByYXlgIGlzIGluIHRoZVxuXHQgKiBmcmFtZSBvZiB0aGUgQlZIIGFscmVhZHkuIExpa2V3aXNlIHRoZSByZXR1cm5lZCByZXN1bHRzIGFyZSBhbHNvIHByb3ZpZGVkIGluIHRoZSBsb2NhbFxuXHQgKiBmcmFtZSBvZiB0aGUgQlZILiBUaGUgYHNpZGVgIGlkZW50aWZpZXIgaXMgdXNlZCB0byBkZXRlcm1pbmUgdGhlIHNpZGUgdG8gY2hlY2sgd2hlblxuXHQgKiByYXljYXN0aW5nIG9yIGEgbWF0ZXJpYWwgd2l0aCB0aGUgZ2l2ZW4gc2lkZSBmaWVsZCBjYW4gYmUgcGFzc2VkLiBJZiBhbiBhcnJheSBvZiBtYXRlcmlhbHNcblx0ICogaXMgcHJvdmlkZWQgdGhlbiBpdCBpcyBleHBlY3RlZCB0aGF0IHRoZSBnZW9tZXRyeSBoYXMgZ3JvdXBzIGFuZCB0aGUgYXBwcm9wcmlhdGUgbWF0ZXJpYWxcblx0ICogc2lkZSBpcyB1c2VkIHBlciBncm91cC5cblx0ICpcblx0ICogTm90ZSB0aGF0IHVubGlrZSB0aHJlZS5qcycgUmF5Y2FzdGVyIHJlc3VsdHMgdGhlIHBvaW50cyBhbmQgZGlzdGFuY2VzIGluIHRoZSBpbnRlcnNlY3Rpb25zXG5cdCAqIHJldHVybmVkIGZyb20gdGhpcyBmdW5jdGlvbiBhcmUgcmVsYXRpdmUgdG8gdGhlIGxvY2FsIGZyYW1lIG9mIHRoZSBNZXNoQlZILiBXaGVuIHVzaW5nIHRoZVxuXHQgKiBgYWNjZWxlcmF0ZWRSYXljYXN0YCBmdW5jdGlvbiBhcyBhbiBvdmVycmlkZSBmb3IgYE1lc2gucmF5Y2FzdGAgdGhleSBhcmUgdHJhbnNmb3JtZWQgaW50b1xuXHQgKiB3b3JsZCBzcGFjZSB0byBiZSBjb25zaXN0ZW50IHdpdGggdGhyZWUncyByZXN1bHRzLlxuXHQgKlxuXHQgKiBAcGFyYW0ge1JheX0gcmF5XG5cdCAqIEBwYXJhbSB7bnVtYmVyfE1hdGVyaWFsfEFycmF5PE1hdGVyaWFsPn0gW21hdGVyaWFsT3JTaWRlPUZyb250U2lkZV1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFtuZWFyPTBdXG5cdCAqIEBwYXJhbSB7bnVtYmVyfSBbZmFyPUluZmluaXR5XVxuXHQgKiBAcmV0dXJucyB7QXJyYXk8SW50ZXJzZWN0aW9uPn1cblx0ICovXG5cdHJheWNhc3QoIHJheSwgbWF0ZXJpYWxPclNpZGUgPSBGcm9udFNpZGUsIG5lYXIgPSAwLCBmYXIgPSBJbmZpbml0eSApIHtcblxuXHRcdGNvbnN0IHJvb3RzID0gdGhpcy5fcm9vdHM7XG5cdFx0Y29uc3QgaW50ZXJzZWN0cyA9IFtdO1xuXHRcdGNvbnN0IHJheWNhc3RGdW5jID0gdGhpcy5pbmRpcmVjdCA/IHJheWNhc3RfaW5kaXJlY3QgOiByYXljYXN0O1xuXHRcdGZvciAoIGxldCBpID0gMCwgbCA9IHJvb3RzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdHJheWNhc3RGdW5jKCB0aGlzLCBpLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXHRcdH1cblxuXHRcdHJldHVybiBpbnRlcnNlY3RzO1xuXG5cdH1cblxuXHQvKipcblx0ICogUmV0dXJucyB0aGUgZmlyc3QgcmF5Y2FzdCBoaXQgaW4gdGhlIG1vZGVsLiBUaGlzIGlzIHR5cGljYWxseSBtdWNoIGZhc3RlciB0aGFuIHJldHVybmluZ1xuXHQgKiBhbGwgaGl0cy4gU2VlIGByYXljYXN0YCBmb3IgaW5mb3JtYXRpb24gb24gdGhlIHNpZGUgYW5kIG1hdGVyaWFsIG9wdGlvbnMgYXMgd2VsbCBhcyB0aGVcblx0ICogZnJhbWUgb2YgdGhlIHJldHVybmVkIGludGVyc2VjdGlvbnMuXG5cdCAqXG5cdCAqIEBwYXJhbSB7UmF5fSByYXlcblx0ICogQHBhcmFtIHtudW1iZXJ8TWF0ZXJpYWx8QXJyYXk8TWF0ZXJpYWw+fSBbbWF0ZXJpYWxPclNpZGU9RnJvbnRTaWRlXVxuXHQgKiBAcGFyYW0ge251bWJlcn0gW25lYXI9MF1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFtmYXI9SW5maW5pdHldXG5cdCAqIEByZXR1cm5zIHtJbnRlcnNlY3Rpb258bnVsbH1cblx0ICovXG5cdHJheWNhc3RGaXJzdCggcmF5LCBtYXRlcmlhbE9yU2lkZSA9IEZyb250U2lkZSwgbmVhciA9IDAsIGZhciA9IEluZmluaXR5ICkge1xuXG5cdFx0Y29uc3Qgcm9vdHMgPSB0aGlzLl9yb290cztcblx0XHRsZXQgY2xvc2VzdFJlc3VsdCA9IG51bGw7XG5cblx0XHRjb25zdCByYXljYXN0Rmlyc3RGdW5jID0gdGhpcy5pbmRpcmVjdCA/IHJheWNhc3RGaXJzdF9pbmRpcmVjdCA6IHJheWNhc3RGaXJzdDtcblx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSByb290cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCByZXN1bHQgPSByYXljYXN0Rmlyc3RGdW5jKCB0aGlzLCBpLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKTtcblx0XHRcdGlmICggcmVzdWx0ICE9IG51bGwgJiYgKCBjbG9zZXN0UmVzdWx0ID09IG51bGwgfHwgcmVzdWx0LmRpc3RhbmNlIDwgY2xvc2VzdFJlc3VsdC5kaXN0YW5jZSApICkge1xuXG5cdFx0XHRcdGNsb3Nlc3RSZXN1bHQgPSByZXN1bHQ7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHJldHVybiBjbG9zZXN0UmVzdWx0O1xuXG5cdH1cblxuXHQvKipcblx0ICogUmV0dXJucyB3aGV0aGVyIG9yIG5vdCB0aGUgbWVzaCBpbnRlcnNlY3RzIHRoZSBnaXZlbiBnZW9tZXRyeS5cblx0ICpcblx0ICogVGhlIGBnZW9tZXRyeVRvQnZoYCBwYXJhbWV0ZXIgaXMgdGhlIHRyYW5zZm9ybSBvZiB0aGUgZ2VvbWV0cnkgaW4gdGhlIEJWSCdzIGxvY2FsIGZyYW1lLlxuXHQgKlxuXHQgKiBQZXJmb3JtYW5jZSBpbXByb3ZlcyBjb25zaWRlcmFibHkgaWYgdGhlIHByb3ZpZGVkIGdlb21ldHJ5IGFsc28gaGFzIGEgYGJvdW5kc1RyZWVgLlxuXHQgKlxuXHQgKiBAcGFyYW0ge0J1ZmZlckdlb21ldHJ5fSBvdGhlckdlb21ldHJ5XG5cdCAqIEBwYXJhbSB7TWF0cml4NH0gZ2VvbWV0cnlUb0J2aCAtIFRyYW5zZm9ybSBvZiBgb3RoZXJHZW9tZXRyeWAgaW50byB0aGUgbG9jYWwgc3BhY2Ugb2Zcblx0ICogICB0aGlzIEJWSC5cblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHRpbnRlcnNlY3RzR2VvbWV0cnkoIG90aGVyR2VvbWV0cnksIGdlb21Ub01lc2ggKSB7XG5cblx0XHRsZXQgcmVzdWx0ID0gZmFsc2U7XG5cdFx0Y29uc3Qgcm9vdHMgPSB0aGlzLl9yb290cztcblx0XHRjb25zdCBpbnRlcnNlY3RzR2VvbWV0cnlGdW5jID0gdGhpcy5pbmRpcmVjdCA/IGludGVyc2VjdHNHZW9tZXRyeV9pbmRpcmVjdCA6IGludGVyc2VjdHNHZW9tZXRyeTtcblx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSByb290cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRyZXN1bHQgPSBpbnRlcnNlY3RzR2VvbWV0cnlGdW5jKCB0aGlzLCBpLCBvdGhlckdlb21ldHJ5LCBnZW9tVG9NZXNoICk7XG5cblx0XHRcdGlmICggcmVzdWx0ICkge1xuXG5cdFx0XHRcdGJyZWFrO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gcmVzdWx0O1xuXG5cdH1cblxuXHQvKipcblx0ICogQSBnZW5lcmFsaXplZCBjYXN0IGZ1bmN0aW9uIHRoYXQgY2FuIGJlIHVzZWQgdG8gaW1wbGVtZW50IGludGVyc2VjdGlvbiBsb2dpYyBmb3IgY3VzdG9tXG5cdCAqIHNoYXBlcy4gVGhpcyBpcyB1c2VkIGludGVybmFsbHkgZm9yIGBpbnRlcnNlY3RzQm94YCwgYGludGVyc2VjdHNTcGhlcmVgLCBhbmQgbW9yZS4gVGhlXG5cdCAqIGZ1bmN0aW9uIHJldHVybnMgYXMgc29vbiBhcyBhIHRyaWFuZ2xlIGhhcyBiZWVuIHJlcG9ydGVkIGFzIGludGVyc2VjdGVkIGFuZCByZXR1cm5zIGB0cnVlYFxuXHQgKiBpZiBhIHRyaWFuZ2xlIGhhcyBiZWVuIGludGVyc2VjdGVkLlxuXHQgKlxuXHQgKiBAcGFyYW0ge09iamVjdH0gY2FsbGJhY2tzXG5cdCAqIEBwYXJhbSB7SW50ZXJzZWN0c0JvdW5kc0NhbGxiYWNrfSBjYWxsYmFja3MuaW50ZXJzZWN0c0JvdW5kc1xuXHQgKiBAcGFyYW0ge0ludGVyc2VjdHNUcmlhbmdsZUNhbGxiYWNrfSBbY2FsbGJhY2tzLmludGVyc2VjdHNUcmlhbmdsZV1cblx0ICogQHBhcmFtIHtJbnRlcnNlY3RzUmFuZ2VDYWxsYmFja30gW2NhbGxiYWNrcy5pbnRlcnNlY3RzUmFuZ2VdXG5cdCAqIEBwYXJhbSB7Qm91bmRzVHJhdmVyc2VPcmRlckNhbGxiYWNrfSBbY2FsbGJhY2tzLmJvdW5kc1RyYXZlcnNlT3JkZXJdXG5cdCAqIEByZXR1cm5zIHtib29sZWFufVxuXHQgKi9cblx0c2hhcGVjYXN0KCBjYWxsYmFja3MgKSB7XG5cblx0XHRjb25zdCB0cmlhbmdsZSA9IEV4dGVuZGVkVHJpYW5nbGVQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRcdGNvbnN0IHJlc3VsdCA9IHN1cGVyLnNoYXBlY2FzdChcblx0XHRcdHtcblx0XHRcdFx0Li4uY2FsbGJhY2tzLFxuXHRcdFx0XHRpbnRlcnNlY3RzUHJpbWl0aXZlOiBjYWxsYmFja3MuaW50ZXJzZWN0c1RyaWFuZ2xlLFxuXHRcdFx0XHRzY3JhdGNoUHJpbWl0aXZlOiB0cmlhbmdsZSxcblxuXHRcdFx0XHQvLyBUT0RPOiBpcyB0aGUgcGVyZm9ybWFuY2Ugc2lnbmlmaWNhbnQgZW5vdWdoIGZvciB0aGUgYWRkZWQgY29tcGxleGl0eSBoZXJlP1xuXHRcdFx0XHQvLyBjYW4gd2UganVzdCB1c2Ugb25lIGZ1bmN0aW9uP1xuXHRcdFx0XHRpdGVyYXRlOiB0aGlzLmluZGlyZWN0ID8gaXRlcmF0ZU92ZXJUcmlhbmdsZXNfaW5kaXJlY3QgOiBpdGVyYXRlT3ZlclRyaWFuZ2xlcyxcblx0XHRcdH1cblx0XHQpO1xuXHRcdEV4dGVuZGVkVHJpYW5nbGVQb29sLnJlbGVhc2VQcmltaXRpdmUoIHRyaWFuZ2xlICk7XG5cblx0XHRyZXR1cm4gcmVzdWx0O1xuXG5cdH1cblxuXHQvKipcblx0ICogQSBnZW5lcmFsaXplZCBjYXN0IGZ1bmN0aW9uIHRoYXQgdHJhdmVyc2VzIHR3byBCVkggc3RydWN0dXJlcyBzaW11bHRhbmVvdXNseSB0byBwZXJmb3JtXG5cdCAqIGludGVyc2VjdGlvbiB0ZXN0cyBiZXR3ZWVuIHRoZW0uIFRoaXMgaXMgdXNlZCBpbnRlcm5hbGx5IGJ5IGBpbnRlcnNlY3RzR2VvbWV0cnlgLiBUaGVcblx0ICogZnVuY3Rpb24gcmV0dXJucyBgdHJ1ZWAgYXMgc29vbiBhcyBhIHRyaWFuZ2xlIHBhaXIgaGFzIGJlZW4gcmVwb3J0ZWQgYXMgaW50ZXJzZWN0ZWQgYnlcblx0ICogdGhlIGNhbGxiYWNrcy5cblx0ICpcblx0ICogYG1hdHJpeFRvTG9jYWxgIGlzIGEgTWF0cml4NCB0aGF0IHRyYW5zZm9ybXMgYG90aGVyQnZoYCBpbnRvIHRoZSBsb2NhbCBzcGFjZSBvZiB0aGlzIEJWSC5cblx0ICogVGhlIG90aGVyIEJWSCdzIHRyaWFuZ2xlcyBhcmUgdHJhbnNmb3JtZWQgYnkgdGhpcyBtYXRyaXggYmVmb3JlIGludGVyc2VjdGlvbiB0ZXN0cy5cblx0ICpcblx0ICogQHBhcmFtIHtNZXNoQlZIfSBvdGhlckJ2aFxuXHQgKiBAcGFyYW0ge01hdHJpeDR9IG1hdHJpeFRvTG9jYWwgLSBUcmFuc2Zvcm1zIGBvdGhlckJ2aGAgaW50byB0aGUgbG9jYWwgc3BhY2Ugb2YgdGhpcyBCVkguXG5cdCAqIEBwYXJhbSB7T2JqZWN0fSBjYWxsYmFja3Ncblx0ICogQHBhcmFtIHtJbnRlcnNlY3RzUmFuZ2VzQ2FsbGJhY2t9IFtjYWxsYmFja3MuaW50ZXJzZWN0c1Jhbmdlc11cblx0ICogQHBhcmFtIHtJbnRlcnNlY3RzVHJpYW5nbGVzQ2FsbGJhY2t9IFtjYWxsYmFja3MuaW50ZXJzZWN0c1RyaWFuZ2xlc11cblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHRidmhjYXN0KCBvdGhlckJ2aCwgbWF0cml4VG9Mb2NhbCwgY2FsbGJhY2tzICkge1xuXG5cdFx0bGV0IHtcblx0XHRcdGludGVyc2VjdHNSYW5nZXMsXG5cdFx0XHRpbnRlcnNlY3RzVHJpYW5nbGVzLFxuXHRcdH0gPSBjYWxsYmFja3M7XG5cblx0XHRjb25zdCB0cmlhbmdsZTEgPSBFeHRlbmRlZFRyaWFuZ2xlUG9vbC5nZXRQcmltaXRpdmUoKTtcblx0XHRjb25zdCBpbmRleEF0dHIxID0gdGhpcy5nZW9tZXRyeS5pbmRleDtcblx0XHRjb25zdCBwb3NpdGlvbkF0dHIxID0gdGhpcy5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRcdGNvbnN0IGFzc2lnblRyaWFuZ2xlMSA9IHRoaXMuaW5kaXJlY3QgP1xuXHRcdFx0aTEgPT4ge1xuXG5cblx0XHRcdFx0Y29uc3QgdGkgPSB0aGlzLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpMSApO1xuXHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUxLCB0aSAqIDMsIGluZGV4QXR0cjEsIHBvc2l0aW9uQXR0cjEgKTtcblxuXHRcdFx0fSA6XG5cdFx0XHRpMSA9PiB7XG5cblx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlMSwgaTEgKiAzLCBpbmRleEF0dHIxLCBwb3NpdGlvbkF0dHIxICk7XG5cblx0XHRcdH07XG5cblx0XHRjb25zdCB0cmlhbmdsZTIgPSBFeHRlbmRlZFRyaWFuZ2xlUG9vbC5nZXRQcmltaXRpdmUoKTtcblx0XHRjb25zdCBpbmRleEF0dHIyID0gb3RoZXJCdmguZ2VvbWV0cnkuaW5kZXg7XG5cdFx0Y29uc3QgcG9zaXRpb25BdHRyMiA9IG90aGVyQnZoLmdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cdFx0Y29uc3QgYXNzaWduVHJpYW5nbGUyID0gb3RoZXJCdmguaW5kaXJlY3QgP1xuXHRcdFx0aTIgPT4ge1xuXG5cdFx0XHRcdGNvbnN0IHRpMiA9IG90aGVyQnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpMiApO1xuXHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCB0aTIgKiAzLCBpbmRleEF0dHIyLCBwb3NpdGlvbkF0dHIyICk7XG5cblx0XHRcdH0gOlxuXHRcdFx0aTIgPT4ge1xuXG5cdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZTIsIGkyICogMywgaW5kZXhBdHRyMiwgcG9zaXRpb25BdHRyMiApO1xuXG5cdFx0XHR9O1xuXG5cdFx0Ly8gZ2VuZXJhdGUgdHJpYW5nbGUgY2FsbGJhY2sgaWYgbmVlZGVkXG5cdFx0aWYgKCBpbnRlcnNlY3RzVHJpYW5nbGVzICkge1xuXG5cdFx0XHRpZiAoICEgKCBvdGhlckJ2aCBpbnN0YW5jZW9mIE1lc2hCVkggKSApIHtcblxuXHRcdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdNZXNoQlZIOiBcImludGVyc2VjdHNUcmlhbmdsZXNcIiBjYWxsYmFjayBjYW4gb25seSBiZSB1c2VkIHdpdGggYW5vdGhlciBNZXNoQlZILicgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRjb25zdCBpdGVyYXRlT3ZlckRvdWJsZVRyaWFuZ2xlcyA9ICggb2Zmc2V0MSwgY291bnQxLCBvZmZzZXQyLCBjb3VudDIsIGRlcHRoMSwgbm9kZUluZGV4MSwgZGVwdGgyLCBub2RlSW5kZXgyICkgPT4ge1xuXG5cdFx0XHRcdGZvciAoIGxldCBpMiA9IG9mZnNldDIsIGwyID0gb2Zmc2V0MiArIGNvdW50MjsgaTIgPCBsMjsgaTIgKysgKSB7XG5cblx0XHRcdFx0XHRhc3NpZ25UcmlhbmdsZTIoIGkyICk7XG5cblx0XHRcdFx0XHR0cmlhbmdsZTIuYS5hcHBseU1hdHJpeDQoIG1hdHJpeFRvTG9jYWwgKTtcblx0XHRcdFx0XHR0cmlhbmdsZTIuYi5hcHBseU1hdHJpeDQoIG1hdHJpeFRvTG9jYWwgKTtcblx0XHRcdFx0XHR0cmlhbmdsZTIuYy5hcHBseU1hdHJpeDQoIG1hdHJpeFRvTG9jYWwgKTtcblx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0Zm9yICggbGV0IGkxID0gb2Zmc2V0MSwgbDEgPSBvZmZzZXQxICsgY291bnQxOyBpMSA8IGwxOyBpMSArKyApIHtcblxuXHRcdFx0XHRcdFx0YXNzaWduVHJpYW5nbGUxKCBpMSApO1xuXG5cdFx0XHRcdFx0XHR0cmlhbmdsZTEubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRpZiAoIGludGVyc2VjdHNUcmlhbmdsZXMoIHRyaWFuZ2xlMSwgdHJpYW5nbGUyLCBpMSwgaTIsIGRlcHRoMSwgbm9kZUluZGV4MSwgZGVwdGgyLCBub2RlSW5kZXgyICkgKSB7XG5cblx0XHRcdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR9O1xuXG5cdFx0XHRpZiAoIGludGVyc2VjdHNSYW5nZXMgKSB7XG5cblx0XHRcdFx0Y29uc3Qgb3JpZ2luYWxJbnRlcnNlY3RzUmFuZ2VzID0gaW50ZXJzZWN0c1Jhbmdlcztcblx0XHRcdFx0aW50ZXJzZWN0c1JhbmdlcyA9IGZ1bmN0aW9uICggb2Zmc2V0MSwgY291bnQxLCBvZmZzZXQyLCBjb3VudDIsIGRlcHRoMSwgbm9kZUluZGV4MSwgZGVwdGgyLCBub2RlSW5kZXgyICkge1xuXG5cdFx0XHRcdFx0aWYgKCAhIG9yaWdpbmFsSW50ZXJzZWN0c1Jhbmdlcyggb2Zmc2V0MSwgY291bnQxLCBvZmZzZXQyLCBjb3VudDIsIGRlcHRoMSwgbm9kZUluZGV4MSwgZGVwdGgyLCBub2RlSW5kZXgyICkgKSB7XG5cblx0XHRcdFx0XHRcdHJldHVybiBpdGVyYXRlT3ZlckRvdWJsZVRyaWFuZ2xlcyggb2Zmc2V0MSwgY291bnQxLCBvZmZzZXQyLCBjb3VudDIsIGRlcHRoMSwgbm9kZUluZGV4MSwgZGVwdGgyLCBub2RlSW5kZXgyICk7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHR9O1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdGludGVyc2VjdHNSYW5nZXMgPSBpdGVyYXRlT3ZlckRvdWJsZVRyaWFuZ2xlcztcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHN1cGVyLmJ2aGNhc3QoIG90aGVyQnZoLCBtYXRyaXhUb0xvY2FsLCB7IGludGVyc2VjdHNSYW5nZXMgfSApO1xuXG5cdH1cblxuXG5cdC8qIERlcml2ZWQgQ2FzdCBGdW5jdGlvbnMgKi9cblxuXHQvKipcblx0ICogUmV0dXJucyB3aGV0aGVyIG9yIG5vdCB0aGUgbWVzaCBpbnRlcnNlY3RzIHRoZSBnaXZlbiBib3guXG5cdCAqXG5cdCAqIFRoZSBgYm94VG9CdmhgIHBhcmFtZXRlciBpcyB0aGUgdHJhbnNmb3JtIG9mIHRoZSBib3ggaW4gdGhlIG1lc2hlcyBmcmFtZS5cblx0ICpcblx0ICogQHBhcmFtIHtCb3gzfSBib3hcblx0ICogQHBhcmFtIHtNYXRyaXg0fSBib3hUb0J2aCAtIFRyYW5zZm9ybSBvZiB0aGUgYm94IGluIHRoZSBsb2NhbCBzcGFjZSBvZiB0aGlzIEJWSC5cblx0ICogQHJldHVybnMge2Jvb2xlYW59XG5cdCAqL1xuXHRpbnRlcnNlY3RzQm94KCBib3gsIGJveFRvTWVzaCApIHtcblxuXHRcdF9vYmIuc2V0KCBib3gubWluLCBib3gubWF4LCBib3hUb01lc2ggKTtcblx0XHRfb2JiLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdHJldHVybiB0aGlzLnNoYXBlY2FzdChcblx0XHRcdHtcblx0XHRcdFx0aW50ZXJzZWN0c0JvdW5kczogYm94ID0+IF9vYmIuaW50ZXJzZWN0c0JveCggYm94ICksXG5cdFx0XHRcdGludGVyc2VjdHNUcmlhbmdsZTogdHJpID0+IF9vYmIuaW50ZXJzZWN0c1RyaWFuZ2xlKCB0cmkgKVxuXHRcdFx0fVxuXHRcdCk7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBSZXR1cm5zIHdoZXRoZXIgb3Igbm90IHRoZSBtZXNoIGludGVyc2VjdHMgdGhlIGdpdmVuIHNwaGVyZS5cblx0ICpcblx0ICogQHBhcmFtIHtTcGhlcmV9IHNwaGVyZVxuXHQgKiBAcmV0dXJucyB7Ym9vbGVhbn1cblx0ICovXG5cdGludGVyc2VjdHNTcGhlcmUoIHNwaGVyZSApIHtcblxuXHRcdHJldHVybiB0aGlzLnNoYXBlY2FzdChcblx0XHRcdHtcblx0XHRcdFx0aW50ZXJzZWN0c0JvdW5kczogYm94ID0+IHNwaGVyZS5pbnRlcnNlY3RzQm94KCBib3ggKSxcblx0XHRcdFx0aW50ZXJzZWN0c1RyaWFuZ2xlOiB0cmkgPT4gdHJpLmludGVyc2VjdHNTcGhlcmUoIHNwaGVyZSApXG5cdFx0XHR9XG5cdFx0KTtcblxuXHR9XG5cblx0LyoqXG5cdCAqIENvbXB1dGVzIHRoZSBjbG9zZXN0IGRpc3RhbmNlIGZyb20gdGhlIGdlb21ldHJ5IHRvIHRoZSBtZXNoIGFuZCBwdXRzIHRoZSBjbG9zZXN0IHBvaW50IG9uXG5cdCAqIHRoZSBtZXNoIGluIGB0YXJnZXQxYCAoaW4gdGhlIGZyYW1lIG9mIHRoZSBCVkgpIGFuZCB0aGUgY2xvc2VzdCBwb2ludCBvbiB0aGUgb3RoZXJcblx0ICogZ2VvbWV0cnkgaW4gYHRhcmdldDJgIChpbiB0aGUgZ2VvbWV0cnkgZnJhbWUpLiBJZiBgdGFyZ2V0MWAgaXMgbm90IHByb3ZpZGVkIGEgbmV3IE9iamVjdFxuXHQgKiBpcyBjcmVhdGVkIGFuZCByZXR1cm5lZCBmcm9tIHRoZSBmdW5jdGlvbi5cblx0ICpcblx0ICogVGhlIGBnZW9tZXRyeVRvQnZoYCBwYXJhbWV0ZXIgaXMgdGhlIHRyYW5zZm9ybSBvZiB0aGUgZ2VvbWV0cnkgaW4gdGhlIEJWSCdzIGxvY2FsIGZyYW1lLlxuXHQgKlxuXHQgKiBJZiBhIHBvaW50IGlzIGZvdW5kIHRoYXQgaXMgY2xvc2VyIHRoYW4gYG1pblRocmVzaG9sZGAgdGhlbiB0aGUgZnVuY3Rpb24gd2lsbCByZXR1cm4gdGhhdFxuXHQgKiByZXN1bHQgZWFybHkuIEFueSB0cmlhbmdsZXMgb3IgcG9pbnRzIG91dHNpZGUgb2YgYG1heFRocmVzaG9sZGAgYXJlIGlnbm9yZWQuIElmIG5vIHBvaW50XG5cdCAqIGlzIGZvdW5kIHdpdGhpbiB0aGUgbWluIC8gbWF4IHRocmVzaG9sZHMgdGhlbiBgbnVsbGAgaXMgcmV0dXJuZWQgYW5kIHRoZSB0YXJnZXQgb2JqZWN0c1xuXHQgKiBhcmUgbm90IG1vZGlmaWVkLlxuXHQgKlxuXHQgKiBUaGUgcmV0dXJuZWQgZmFjZUluZGV4IGluIGB0YXJnZXQxYCBhbmQgYHRhcmdldDJgIGNhbiBiZSB1c2VkIHdpdGggdGhlIHN0YW5kYWxvbmUgZnVuY3Rpb25cblx0ICogYGdldFRyaWFuZ2xlSGl0UG9pbnRJbmZvYCB0byBvYnRhaW4gbW9yZSBpbmZvcm1hdGlvbiBsaWtlIFVWIGNvb3JkaW5hdGVzLCB0cmlhbmdsZSBub3JtYWxcblx0ICogYW5kIG1hdGVyaWFsSW5kZXguXG5cdCAqXG5cdCAqIEBub3RlIFRoaXMgZnVuY3Rpb24gY2FuIGJlIHZlcnkgc2xvdyBpZiBgZ2VvbWV0cnlgIGRvZXMgbm90IGhhdmUgYSBgZ2VvbWV0cnkuYm91bmRzVHJlZWBcblx0ICogY29tcHV0ZWQuXG5cdCAqXG5cdCAqIEBwYXJhbSB7QnVmZmVyR2VvbWV0cnl9IG90aGVyR2VvbWV0cnlcblx0ICogQHBhcmFtIHtNYXRyaXg0fSBnZW9tZXRyeVRvQnZoIC0gVHJhbnNmb3JtIG9mIGBvdGhlckdlb21ldHJ5YCBpbnRvIHRoZSBsb2NhbCBzcGFjZSBvZlxuXHQgKiAgIHRoaXMgQlZILlxuXHQgKiBAcGFyYW0ge0hpdFBvaW50SW5mb30gW3RhcmdldDE9e31dXG5cdCAqIEBwYXJhbSB7SGl0UG9pbnRJbmZvfSBbdGFyZ2V0Mj17fV1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFttaW5UaHJlc2hvbGQ9MF1cblx0ICogQHBhcmFtIHtudW1iZXJ9IFttYXhUaHJlc2hvbGQ9SW5maW5pdHldXG5cdCAqIEByZXR1cm5zIHtIaXRQb2ludEluZm98bnVsbH1cblx0ICovXG5cdGNsb3Nlc3RQb2ludFRvR2VvbWV0cnkoIG90aGVyR2VvbWV0cnksIGdlb21ldHJ5VG9CdmgsIHRhcmdldDEgPSB7IH0sIHRhcmdldDIgPSB7IH0sIG1pblRocmVzaG9sZCA9IDAsIG1heFRocmVzaG9sZCA9IEluZmluaXR5ICkge1xuXG5cdFx0Y29uc3QgY2xvc2VzdFBvaW50VG9HZW9tZXRyeUZ1bmMgPSB0aGlzLmluZGlyZWN0ID8gY2xvc2VzdFBvaW50VG9HZW9tZXRyeV9pbmRpcmVjdCA6IGNsb3Nlc3RQb2ludFRvR2VvbWV0cnk7XG5cdFx0cmV0dXJuIGNsb3Nlc3RQb2ludFRvR2VvbWV0cnlGdW5jKFxuXHRcdFx0dGhpcyxcblx0XHRcdG90aGVyR2VvbWV0cnksXG5cdFx0XHRnZW9tZXRyeVRvQnZoLFxuXHRcdFx0dGFyZ2V0MSxcblx0XHRcdHRhcmdldDIsXG5cdFx0XHRtaW5UaHJlc2hvbGQsXG5cdFx0XHRtYXhUaHJlc2hvbGQsXG5cdFx0KTtcblxuXHR9XG5cblx0LyoqXG5cdCAqIENvbXB1dGVzIHRoZSBjbG9zZXN0IGRpc3RhbmNlIGZyb20gdGhlIHBvaW50IHRvIHRoZSBtZXNoIGFuZCBnaXZlcyBhZGRpdGlvbmFsIGluZm9ybWF0aW9uXG5cdCAqIGluIGB0YXJnZXRgLiBUaGUgdGFyZ2V0IGNhbiBiZSBsZWZ0IHVuZGVmaW5lZCB0byBkZWZhdWx0IHRvIGEgbmV3IG9iamVjdCB3aGljaCBpc1xuXHQgKiB1bHRpbWF0ZWx5IHJldHVybmVkIGJ5IHRoZSBmdW5jdGlvbi5cblx0ICpcblx0ICogSWYgYSBwb2ludCBpcyBmb3VuZCB0aGF0IGlzIGNsb3NlciB0aGFuIGBtaW5UaHJlc2hvbGRgIHRoZW4gdGhlIGZ1bmN0aW9uIHdpbGwgcmV0dXJuIHRoYXRcblx0ICogcmVzdWx0IGVhcmx5LiBBbnkgdHJpYW5nbGVzIG9yIHBvaW50cyBvdXRzaWRlIG9mIGBtYXhUaHJlc2hvbGRgIGFyZSBpZ25vcmVkLiBJZiBubyBwb2ludFxuXHQgKiBpcyBmb3VuZCB3aXRoaW4gdGhlIG1pbiAvIG1heCB0aHJlc2hvbGRzIHRoZW4gYG51bGxgIGlzIHJldHVybmVkIGFuZCB0aGUgYHRhcmdldGAgb2JqZWN0XG5cdCAqIGlzIG5vdCBtb2RpZmllZC5cblx0ICpcblx0ICogVGhlIHJldHVybmVkIGZhY2VJbmRleCBjYW4gYmUgdXNlZCB3aXRoIHRoZSBzdGFuZGFsb25lIGZ1bmN0aW9uIGBnZXRUcmlhbmdsZUhpdFBvaW50SW5mb2Bcblx0ICogdG8gb2J0YWluIG1vcmUgaW5mb3JtYXRpb24gbGlrZSBVViBjb29yZGluYXRlcywgdHJpYW5nbGUgbm9ybWFsIGFuZCBtYXRlcmlhbEluZGV4LlxuXHQgKlxuXHQgKiBAcGFyYW0ge1ZlY3RvcjN9IHBvaW50XG5cdCAqIEBwYXJhbSB7SGl0UG9pbnRJbmZvfSBbdGFyZ2V0PXt9XVxuXHQgKiBAcGFyYW0ge251bWJlcn0gW21pblRocmVzaG9sZD0wXVxuXHQgKiBAcGFyYW0ge251bWJlcn0gW21heFRocmVzaG9sZD1JbmZpbml0eV1cblx0ICogQHJldHVybnMge0hpdFBvaW50SW5mb3xudWxsfVxuXHQgKi9cblx0Y2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQsIHRhcmdldCA9IHsgfSwgbWluVGhyZXNob2xkID0gMCwgbWF4VGhyZXNob2xkID0gSW5maW5pdHkgKSB7XG5cblx0XHRyZXR1cm4gY2xvc2VzdFBvaW50VG9Qb2ludChcblx0XHRcdHRoaXMsXG5cdFx0XHRwb2ludCxcblx0XHRcdHRhcmdldCxcblx0XHRcdG1pblRocmVzaG9sZCxcblx0XHRcdG1heFRocmVzaG9sZCxcblx0XHQpO1xuXG5cdH1cblxufVxuIiwgIi8qKiBAaW1wb3J0IHsgQm94MywgVHJpYW5nbGUgfSBmcm9tICd0aHJlZScgKi9cbmltcG9ydCB7IFZlY3RvcjMsIE1hdHJpeDQsIExpbmUzIH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgU2VwYXJhdGluZ0F4aXNCb3VuZHMgfSBmcm9tICcuL1NlcGFyYXRpbmdBeGlzQm91bmRzLmpzJztcbmltcG9ydCB7IEV4dGVuZGVkVHJpYW5nbGUgfSBmcm9tICcuL0V4dGVuZGVkVHJpYW5nbGUuanMnO1xuaW1wb3J0IHsgY2xvc2VzdFBvaW50c1NlZ21lbnRUb1NlZ21lbnQgfSBmcm9tICcuL01hdGhVdGlsaXRpZXMuanMnO1xuXG4vKipcbiAqIEFuIG9yaWVudGVkIHZlcnNpb24gb2YgdGhyZWUuanMnIEJveDMgY2xhc3MuIEEgdmFyaWV0eSBvZiBkZXJpdmF0aXZlIHZhbHVlcyBhcmUgY2FjaGVkIG9uIHRoZVxuICogb2JqZWN0IHRvIGFjY2VsZXJhdGUgdGhlIGludGVyc2VjdGlvbiBmdW5jdGlvbnMuIGAubmVlZHNVcGRhdGVgIG11c3QgYmUgc2V0IHRvIHRydWUgd2hlblxuICogbW9kaWZ5aW5nIHRoZSBib3ggcGFyYW1ldGVycy5cbiAqXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFttaW5dXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFttYXhdXG4gKiBAcGFyYW0ge01hdHJpeDR9IFttYXRyaXhdXG4gKi9cbmV4cG9ydCBjbGFzcyBPcmllbnRlZEJveCB7XG5cblx0Y29uc3RydWN0b3IoIG1pbiwgbWF4LCBtYXRyaXggKSB7XG5cblx0XHR0aGlzLmlzT3JpZW50ZWRCb3ggPSB0cnVlO1xuXG5cdFx0LyoqIEB0eXBlIHtWZWN0b3IzfSAqL1xuXHRcdHRoaXMubWluID0gbmV3IFZlY3RvcjMoKTtcblxuXHRcdC8qKiBAdHlwZSB7VmVjdG9yM30gKi9cblx0XHR0aGlzLm1heCA9IG5ldyBWZWN0b3IzKCk7XG5cblx0XHQvKipcblx0XHQgKiBNYXRyaXggdHJhbnNmb3JtYXRpb24gYXBwbGllZCB0byB0aGUgYm94LlxuXHRcdCAqIEB0eXBlIHtNYXRyaXg0fVxuXHRcdCAqL1xuXHRcdHRoaXMubWF0cml4ID0gbmV3IE1hdHJpeDQoKTtcblx0XHR0aGlzLmludk1hdHJpeCA9IG5ldyBNYXRyaXg0KCk7XG5cdFx0dGhpcy5wb2ludHMgPSBuZXcgQXJyYXkoIDggKS5maWxsKCkubWFwKCAoKSA9PiBuZXcgVmVjdG9yMygpICk7XG5cdFx0dGhpcy5zYXRBeGVzID0gbmV3IEFycmF5KCAzICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IFZlY3RvcjMoKSApO1xuXHRcdHRoaXMuc2F0Qm91bmRzID0gbmV3IEFycmF5KCAzICkuZmlsbCgpLm1hcCggKCkgPT4gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCkgKTtcblx0XHR0aGlzLmFsaWduZWRTYXRCb3VuZHMgPSBuZXcgQXJyYXkoIDMgKS5maWxsKCkubWFwKCAoKSA9PiBuZXcgU2VwYXJhdGluZ0F4aXNCb3VuZHMoKSApO1xuXHRcdC8qKlxuXHRcdCAqIEluZGljYXRlcyB0aGF0IHRoZSBib3VuZGluZyBib3ggZmllbGRzIGhhdmUgY2hhbmdlZCBzbyBjYWNoZWQgdmFyaWFibGVzIHRvIGFjY2VsZXJhdGVcblx0XHQgKiBvdGhlciBmdW5jdGlvbiBleGVjdXRpb24gY2FuIGJlIHVwZGF0ZWQuIE11c3QgYmUgc2V0IHRvIHRydWUgYWZ0ZXIgbW9kaWZ5aW5nIHRoZVxuXHRcdCAqIG9yaWVudGVkIGJveCBgbWluYCwgYG1heGAsIGBtYXRyaXhgIGZpZWxkcy5cblx0XHQgKiBAdHlwZSB7Ym9vbGVhbn1cblx0XHQgKi9cblx0XHR0aGlzLm5lZWRzVXBkYXRlID0gZmFsc2U7XG5cblx0XHRpZiAoIG1pbiApIHRoaXMubWluLmNvcHkoIG1pbiApO1xuXHRcdGlmICggbWF4ICkgdGhpcy5tYXguY29weSggbWF4ICk7XG5cdFx0aWYgKCBtYXRyaXggKSB0aGlzLm1hdHJpeC5jb3B5KCBtYXRyaXggKTtcblxuXHR9XG5cblx0LyoqXG5cdCAqIFNldHMgdGhlIG9yaWVudGVkIGJveCBwYXJhbWV0ZXJzLlxuXHQgKiBAcGFyYW0ge1ZlY3RvcjN9IG1pblxuXHQgKiBAcGFyYW0ge1ZlY3RvcjN9IG1heFxuXHQgKiBAcGFyYW0ge01hdHJpeDR9IG1hdHJpeFxuXHQgKi9cblx0c2V0KCBtaW4sIG1heCwgbWF0cml4ICkge1xuXG5cdFx0dGhpcy5taW4uY29weSggbWluICk7XG5cdFx0dGhpcy5tYXguY29weSggbWF4ICk7XG5cdFx0dGhpcy5tYXRyaXguY29weSggbWF0cml4ICk7XG5cdFx0dGhpcy5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0fVxuXG5cdGNvcHkoIG90aGVyICkge1xuXG5cdFx0dGhpcy5taW4uY29weSggb3RoZXIubWluICk7XG5cdFx0dGhpcy5tYXguY29weSggb3RoZXIubWF4ICk7XG5cdFx0dGhpcy5tYXRyaXguY29weSggb3RoZXIubWF0cml4ICk7XG5cdFx0dGhpcy5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0fVxuXG59XG5cbk9yaWVudGVkQm94LnByb3RvdHlwZS51cGRhdGUgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRyZXR1cm4gZnVuY3Rpb24gdXBkYXRlKCkge1xuXG5cdFx0Y29uc3QgbWF0cml4ID0gdGhpcy5tYXRyaXg7XG5cdFx0Y29uc3QgbWluID0gdGhpcy5taW47XG5cdFx0Y29uc3QgbWF4ID0gdGhpcy5tYXg7XG5cblx0XHRjb25zdCBwb2ludHMgPSB0aGlzLnBvaW50cztcblx0XHRmb3IgKCBsZXQgeCA9IDA7IHggPD0gMTsgeCArKyApIHtcblxuXHRcdFx0Zm9yICggbGV0IHkgPSAwOyB5IDw9IDE7IHkgKysgKSB7XG5cblx0XHRcdFx0Zm9yICggbGV0IHogPSAwOyB6IDw9IDE7IHogKysgKSB7XG5cblx0XHRcdFx0XHRjb25zdCBpID0gKCAoIDEgPDwgMCApICogeCApIHwgKCAoIDEgPDwgMSApICogeSApIHwgKCAoIDEgPDwgMiApICogeiApO1xuXHRcdFx0XHRcdGNvbnN0IHYgPSBwb2ludHNbIGkgXTtcblx0XHRcdFx0XHR2LnggPSB4ID8gbWF4LnggOiBtaW4ueDtcblx0XHRcdFx0XHR2LnkgPSB5ID8gbWF4LnkgOiBtaW4ueTtcblx0XHRcdFx0XHR2LnogPSB6ID8gbWF4LnogOiBtaW4uejtcblxuXHRcdFx0XHRcdHYuYXBwbHlNYXRyaXg0KCBtYXRyaXggKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdGNvbnN0IHNhdEJvdW5kcyA9IHRoaXMuc2F0Qm91bmRzO1xuXHRcdGNvbnN0IHNhdEF4ZXMgPSB0aGlzLnNhdEF4ZXM7XG5cdFx0Y29uc3QgbWluVmVjID0gcG9pbnRzWyAwIF07XG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgYXhpcyA9IHNhdEF4ZXNbIGkgXTtcblx0XHRcdGNvbnN0IHNiID0gc2F0Qm91bmRzWyBpIF07XG5cdFx0XHRjb25zdCBpbmRleCA9IDEgPDwgaTtcblx0XHRcdGNvbnN0IHBpID0gcG9pbnRzWyBpbmRleCBdO1xuXG5cdFx0XHRheGlzLnN1YlZlY3RvcnMoIG1pblZlYywgcGkgKTtcblx0XHRcdHNiLnNldEZyb21Qb2ludHMoIGF4aXMsIHBvaW50cyApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgYWxpZ25lZFNhdEJvdW5kcyA9IHRoaXMuYWxpZ25lZFNhdEJvdW5kcztcblx0XHRhbGlnbmVkU2F0Qm91bmRzWyAwIF0uc2V0RnJvbVBvaW50c0ZpZWxkKCBwb2ludHMsICd4JyApO1xuXHRcdGFsaWduZWRTYXRCb3VuZHNbIDEgXS5zZXRGcm9tUG9pbnRzRmllbGQoIHBvaW50cywgJ3knICk7XG5cdFx0YWxpZ25lZFNhdEJvdW5kc1sgMiBdLnNldEZyb21Qb2ludHNGaWVsZCggcG9pbnRzLCAneicgKTtcblxuXHRcdHRoaXMuaW52TWF0cml4LmNvcHkoIHRoaXMubWF0cml4ICkuaW52ZXJ0KCk7XG5cdFx0dGhpcy5uZWVkc1VwZGF0ZSA9IGZhbHNlO1xuXG5cdH07XG5cbn0gKSgpO1xuXG4vKipcbiAqIFJldHVybnMgdHJ1ZSBpZiBpbnRlcnNlY3Rpbmcgd2l0aCB0aGUgcHJvdmlkZWQgYm94LlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge0JveDN9IGJveFxuICogQHJldHVybnMge2Jvb2xlYW59XG4gKi9cbk9yaWVudGVkQm94LnByb3RvdHlwZS5pbnRlcnNlY3RzQm94ID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgYWFiYkJvdW5kcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2VwYXJhdGluZ0F4aXNCb3VuZHMoKTtcblx0cmV0dXJuIGZ1bmN0aW9uIGludGVyc2VjdHNCb3goIGJveCApIHtcblxuXHRcdC8vIFRPRE86IHNob3VsZCB0aGlzIGJlIGRvaW5nIFNBVCBhZ2FpbnN0IHRoZSBBQUJCP1xuXHRcdGlmICggdGhpcy5uZWVkc1VwZGF0ZSApIHtcblxuXHRcdFx0dGhpcy51cGRhdGUoKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IG1pbiA9IGJveC5taW47XG5cdFx0Y29uc3QgbWF4ID0gYm94Lm1heDtcblx0XHRjb25zdCBzYXRCb3VuZHMgPSB0aGlzLnNhdEJvdW5kcztcblx0XHRjb25zdCBzYXRBeGVzID0gdGhpcy5zYXRBeGVzO1xuXHRcdGNvbnN0IGFsaWduZWRTYXRCb3VuZHMgPSB0aGlzLmFsaWduZWRTYXRCb3VuZHM7XG5cblx0XHRhYWJiQm91bmRzLm1pbiA9IG1pbi54O1xuXHRcdGFhYmJCb3VuZHMubWF4ID0gbWF4Lng7XG5cdFx0aWYgKCBhbGlnbmVkU2F0Qm91bmRzWyAwIF0uaXNTZXBhcmF0ZWQoIGFhYmJCb3VuZHMgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdGFhYmJCb3VuZHMubWluID0gbWluLnk7XG5cdFx0YWFiYkJvdW5kcy5tYXggPSBtYXgueTtcblx0XHRpZiAoIGFsaWduZWRTYXRCb3VuZHNbIDEgXS5pc1NlcGFyYXRlZCggYWFiYkJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0YWFiYkJvdW5kcy5taW4gPSBtaW4uejtcblx0XHRhYWJiQm91bmRzLm1heCA9IG1heC56O1xuXHRcdGlmICggYWxpZ25lZFNhdEJvdW5kc1sgMiBdLmlzU2VwYXJhdGVkKCBhYWJiQm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBheGlzID0gc2F0QXhlc1sgaSBdO1xuXHRcdFx0Y29uc3Qgc2IgPSBzYXRCb3VuZHNbIGkgXTtcblx0XHRcdGFhYmJCb3VuZHMuc2V0RnJvbUJveCggYXhpcywgYm94ICk7XG5cdFx0XHRpZiAoIHNiLmlzU2VwYXJhdGVkKCBhYWJiQm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gdHJ1ZTtcblxuXHR9O1xuXG59ICkoKTtcblxuLyoqXG4gKiBSZXR1cm5zIHRydWUgaWYgaW50ZXJzZWN0aW5nIHdpdGggdGhlIHByb3ZpZGVkIHRyaWFuZ2xlLlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge1RyaWFuZ2xlfSB0cmlhbmdsZVxuICogQHJldHVybnMge2Jvb2xlYW59XG4gKi9cbk9yaWVudGVkQm94LnByb3RvdHlwZS5pbnRlcnNlY3RzVHJpYW5nbGUgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRjb25zdCBzYVRyaSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRXh0ZW5kZWRUcmlhbmdsZSgpO1xuXHRjb25zdCBwb2ludHNBcnIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEFycmF5KCAzICk7XG5cdGNvbnN0IGNhY2hlZFNhdEJvdW5kcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2VwYXJhdGluZ0F4aXNCb3VuZHMoKTtcblx0Y29uc3QgY2FjaGVkU2F0Qm91bmRzMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2VwYXJhdGluZ0F4aXNCb3VuZHMoKTtcblx0Y29uc3QgY2FjaGVkQXhpcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRyZXR1cm4gZnVuY3Rpb24gaW50ZXJzZWN0c1RyaWFuZ2xlKCB0cmlhbmdsZSApIHtcblxuXHRcdGlmICggdGhpcy5uZWVkc1VwZGF0ZSApIHtcblxuXHRcdFx0dGhpcy51cGRhdGUoKTtcblxuXHRcdH1cblxuXHRcdGlmICggISB0cmlhbmdsZS5pc0V4dGVuZGVkVHJpYW5nbGUgKSB7XG5cblx0XHRcdHNhVHJpLmNvcHkoIHRyaWFuZ2xlICk7XG5cdFx0XHRzYVRyaS51cGRhdGUoKTtcblx0XHRcdHRyaWFuZ2xlID0gc2FUcmk7XG5cblx0XHR9IGVsc2UgaWYgKCB0cmlhbmdsZS5uZWVkc1VwZGF0ZSApIHtcblxuXHRcdFx0dHJpYW5nbGUudXBkYXRlKCk7XG5cblx0XHR9XG5cblx0XHRjb25zdCBzYXRCb3VuZHMgPSB0aGlzLnNhdEJvdW5kcztcblx0XHRjb25zdCBzYXRBeGVzID0gdGhpcy5zYXRBeGVzO1xuXG5cdFx0cG9pbnRzQXJyWyAwIF0gPSB0cmlhbmdsZS5hO1xuXHRcdHBvaW50c0FyclsgMSBdID0gdHJpYW5nbGUuYjtcblx0XHRwb2ludHNBcnJbIDIgXSA9IHRyaWFuZ2xlLmM7XG5cblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBzYiA9IHNhdEJvdW5kc1sgaSBdO1xuXHRcdFx0Y29uc3Qgc2EgPSBzYXRBeGVzWyBpIF07XG5cdFx0XHRjYWNoZWRTYXRCb3VuZHMuc2V0RnJvbVBvaW50cyggc2EsIHBvaW50c0FyciApO1xuXHRcdFx0aWYgKCBzYi5pc1NlcGFyYXRlZCggY2FjaGVkU2F0Qm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHRjb25zdCB0cmlTYXRCb3VuZHMgPSB0cmlhbmdsZS5zYXRCb3VuZHM7XG5cdFx0Y29uc3QgdHJpU2F0QXhlcyA9IHRyaWFuZ2xlLnNhdEF4ZXM7XG5cdFx0Y29uc3QgcG9pbnRzID0gdGhpcy5wb2ludHM7XG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3Qgc2IgPSB0cmlTYXRCb3VuZHNbIGkgXTtcblx0XHRcdGNvbnN0IHNhID0gdHJpU2F0QXhlc1sgaSBdO1xuXHRcdFx0Y2FjaGVkU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIHNhLCBwb2ludHMgKTtcblx0XHRcdGlmICggc2IuaXNTZXBhcmF0ZWQoIGNhY2hlZFNhdEJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0Ly8gY2hlY2sgY3Jvc3NlZCBheGVzXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgMzsgaSArKyApIHtcblxuXHRcdFx0Y29uc3Qgc2ExID0gc2F0QXhlc1sgaSBdO1xuXHRcdFx0Zm9yICggbGV0IGkyID0gMDsgaTIgPCA0OyBpMiArKyApIHtcblxuXHRcdFx0XHRjb25zdCBzYTIgPSB0cmlTYXRBeGVzWyBpMiBdO1xuXHRcdFx0XHRjYWNoZWRBeGlzLmNyb3NzVmVjdG9ycyggc2ExLCBzYTIgKTtcblx0XHRcdFx0Y2FjaGVkU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIGNhY2hlZEF4aXMsIHBvaW50c0FyciApO1xuXHRcdFx0XHRjYWNoZWRTYXRCb3VuZHMyLnNldEZyb21Qb2ludHMoIGNhY2hlZEF4aXMsIHBvaW50cyApO1xuXHRcdFx0XHRpZiAoIGNhY2hlZFNhdEJvdW5kcy5pc1NlcGFyYXRlZCggY2FjaGVkU2F0Qm91bmRzMiApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gdHJ1ZTtcblxuXHR9O1xuXG59ICkoKTtcblxuLyoqXG4gKiBSZXR1cm5zIHRoZSBkaXN0YW5jZSB0byB0aGUgcHJvdmlkZWQgcG9pbnQuIFNldHMgYHRhcmdldGAgdG8gdGhlIGNsb3Nlc3QgcG9pbnQgb24gdGhlIHN1cmZhY2VcbiAqIG9mIHRoZSBib3ggaWYgcHJvdmlkZWQuXG4gKiBAZnVuY3Rpb25cbiAqIEBwYXJhbSB7VmVjdG9yM30gcG9pbnRcbiAqIEBwYXJhbSB7VmVjdG9yM30gdGFyZ2V0XG4gKiBAcmV0dXJucyB7bnVtYmVyfVxuICovXG5PcmllbnRlZEJveC5wcm90b3R5cGUuY2xvc2VzdFBvaW50VG9Qb2ludCA9ICggZnVuY3Rpb24gKCkge1xuXG5cdHJldHVybiBmdW5jdGlvbiBjbG9zZXN0UG9pbnRUb1BvaW50KCBwb2ludCwgdGFyZ2V0MSApIHtcblxuXHRcdGlmICggdGhpcy5uZWVkc1VwZGF0ZSApIHtcblxuXHRcdFx0dGhpcy51cGRhdGUoKTtcblxuXHRcdH1cblxuXHRcdHRhcmdldDFcblx0XHRcdC5jb3B5KCBwb2ludCApXG5cdFx0XHQuYXBwbHlNYXRyaXg0KCB0aGlzLmludk1hdHJpeCApXG5cdFx0XHQuY2xhbXAoIHRoaXMubWluLCB0aGlzLm1heCApXG5cdFx0XHQuYXBwbHlNYXRyaXg0KCB0aGlzLm1hdHJpeCApO1xuXG5cdFx0cmV0dXJuIHRhcmdldDE7XG5cblx0fTtcblxufSApKCk7XG5cbi8qKlxuICogUmV0dXJucyB0aGUgZGlzdGFuY2UgdG8gdGhlIHByb3ZpZGVkIHBvaW50LlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IHBvaW50XG4gKiBAcmV0dXJucyB7bnVtYmVyfVxuICovXG5PcmllbnRlZEJveC5wcm90b3R5cGUuZGlzdGFuY2VUb1BvaW50ID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgdGFyZ2V0ID0gbmV3IFZlY3RvcjMoKTtcblx0cmV0dXJuIGZ1bmN0aW9uIGRpc3RhbmNlVG9Qb2ludCggcG9pbnQgKSB7XG5cblx0XHR0aGlzLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50LCB0YXJnZXQgKTtcblx0XHRyZXR1cm4gcG9pbnQuZGlzdGFuY2VUbyggdGFyZ2V0ICk7XG5cblx0fTtcblxufSApKCk7XG5cbi8qKlxuICogUmV0dXJucyB0aGUgZGlzdGFuY2UgdG8gdGhlIHByb3ZpZGVkIGJveC4gYHRocmVzaG9sZGAgaXMgYW4gb3B0aW9uYWwgZGlzdGFuY2UgdG8gcmV0dXJuIGVhcmx5XG4gKiBpZiB0aGUgZGlzdGFuY2UgaXMgZm91bmQgdG8gYmUgd2l0aGluIGl0LiBgdGFyZ2V0MWAgYW5kIGB0YXJnZXQyYCBhcmUgc2V0IHRvIHRoZSBwb2ludHMgb24gdGhlXG4gKiBzdXJmYWNlIG9mIHRoaXMgYm94IGFuZCB0aGUgYGJveGAgYXJndW1lbnQgcmVzcGVjdGl2ZWx5LlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge0JveDN9IGJveFxuICogQHBhcmFtIHtudW1iZXJ9IFt0aHJlc2hvbGQ9MF1cbiAqIEBwYXJhbSB7VmVjdG9yM30gW3RhcmdldDFdXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFt0YXJnZXQyXVxuICogQHJldHVybnMge251bWJlcn1cbiAqL1xuT3JpZW50ZWRCb3gucHJvdG90eXBlLmRpc3RhbmNlVG9Cb3ggPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRjb25zdCB4eXpGaWVsZHMgPSBbICd4JywgJ3knLCAneicgXTtcblx0Y29uc3Qgc2VnbWVudHMxID0gLyogQF9fUFVSRV9fICovIG5ldyBBcnJheSggMTIgKS5maWxsKCkubWFwKCAoKSA9PiBuZXcgTGluZTMoKSApO1xuXHRjb25zdCBzZWdtZW50czIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEFycmF5KCAxMiApLmZpbGwoKS5tYXAoICgpID0+IG5ldyBMaW5lMygpICk7XG5cblx0Y29uc3QgcG9pbnQxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHBvaW50MiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXG5cdC8vIGVhcmx5IG91dCBpZiB3ZSBmaW5kIGEgdmFsdWUgYmVsb3cgdGhyZXNob2xkXG5cdHJldHVybiBmdW5jdGlvbiBkaXN0YW5jZVRvQm94KCBib3gsIHRocmVzaG9sZCA9IDAsIHRhcmdldDEgPSBudWxsLCB0YXJnZXQyID0gbnVsbCApIHtcblxuXHRcdGlmICggdGhpcy5uZWVkc1VwZGF0ZSApIHtcblxuXHRcdFx0dGhpcy51cGRhdGUoKTtcblxuXHRcdH1cblxuXHRcdGlmICggdGhpcy5pbnRlcnNlY3RzQm94KCBib3ggKSApIHtcblxuXHRcdFx0aWYgKCB0YXJnZXQxIHx8IHRhcmdldDIgKSB7XG5cblx0XHRcdFx0Ym94LmdldENlbnRlciggcG9pbnQyICk7XG5cdFx0XHRcdHRoaXMuY2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQyLCBwb2ludDEgKTtcblx0XHRcdFx0Ym94LmNsb3Nlc3RQb2ludFRvUG9pbnQoIHBvaW50MSwgcG9pbnQyICk7XG5cblx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludDEgKTtcblx0XHRcdFx0aWYgKCB0YXJnZXQyICkgdGFyZ2V0Mi5jb3B5KCBwb2ludDIgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gMDtcblxuXHRcdH1cblxuXHRcdGNvbnN0IHRocmVzaG9sZDIgPSB0aHJlc2hvbGQgKiB0aHJlc2hvbGQ7XG5cdFx0Y29uc3QgbWluID0gYm94Lm1pbjtcblx0XHRjb25zdCBtYXggPSBib3gubWF4O1xuXHRcdGNvbnN0IHBvaW50cyA9IHRoaXMucG9pbnRzO1xuXG5cblx0XHQvLyBpdGVyYXRlIG92ZXIgZXZlcnkgZWRnZSBhbmQgY29tcGFyZSBkaXN0YW5jZXNcblx0XHRsZXQgY2xvc2VzdERpc3RhbmNlU3EgPSBJbmZpbml0eTtcblxuXHRcdC8vIGNoZWNrIG92ZXIgYWxsIHRoZXNlIHBvaW50c1xuXHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDg7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHAgPSBwb2ludHNbIGkgXTtcblx0XHRcdHBvaW50Mi5jb3B5KCBwICkuY2xhbXAoIG1pbiwgbWF4ICk7XG5cblx0XHRcdGNvbnN0IGRpc3QgPSBwLmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludDIgKTtcblx0XHRcdGlmICggZGlzdCA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVNxID0gZGlzdDtcblx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwICk7XG5cdFx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggcG9pbnQyICk7XG5cblx0XHRcdFx0aWYgKCBkaXN0IDwgdGhyZXNob2xkMiApIHJldHVybiBNYXRoLnNxcnQoIGRpc3QgKTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0Ly8gZ2VuZXJhdGUgYW5kIGNoZWNrIGFsbCBsaW5lIHNlZ21lbnQgZGlzdGFuY2VzXG5cdFx0bGV0IGNvdW50ID0gMDtcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRmb3IgKCBsZXQgaTEgPSAwOyBpMSA8PSAxOyBpMSArKyApIHtcblxuXHRcdFx0XHRmb3IgKCBsZXQgaTIgPSAwOyBpMiA8PSAxOyBpMiArKyApIHtcblxuXHRcdFx0XHRcdGNvbnN0IG5leHRJbmRleCA9ICggaSArIDEgKSAlIDM7XG5cdFx0XHRcdFx0Y29uc3QgbmV4dEluZGV4MiA9ICggaSArIDIgKSAlIDM7XG5cblx0XHRcdFx0XHQvLyBnZXQgb2JiIGxpbmUgc2VnbWVudHNcblx0XHRcdFx0XHRjb25zdCBpbmRleCA9IGkxIDw8IG5leHRJbmRleCB8IGkyIDw8IG5leHRJbmRleDI7XG5cdFx0XHRcdFx0Y29uc3QgaW5kZXgyID0gMSA8PCBpIHwgaTEgPDwgbmV4dEluZGV4IHwgaTIgPDwgbmV4dEluZGV4Mjtcblx0XHRcdFx0XHRjb25zdCBwMSA9IHBvaW50c1sgaW5kZXggXTtcblx0XHRcdFx0XHRjb25zdCBwMiA9IHBvaW50c1sgaW5kZXgyIF07XG5cdFx0XHRcdFx0Y29uc3QgbGluZTEgPSBzZWdtZW50czFbIGNvdW50IF07XG5cdFx0XHRcdFx0bGluZTEuc2V0KCBwMSwgcDIgKTtcblxuXG5cdFx0XHRcdFx0Ly8gZ2V0IGFhYmIgbGluZSBzZWdtZW50c1xuXHRcdFx0XHRcdGNvbnN0IGYxID0geHl6RmllbGRzWyBpIF07XG5cdFx0XHRcdFx0Y29uc3QgZjIgPSB4eXpGaWVsZHNbIG5leHRJbmRleCBdO1xuXHRcdFx0XHRcdGNvbnN0IGYzID0geHl6RmllbGRzWyBuZXh0SW5kZXgyIF07XG5cdFx0XHRcdFx0Y29uc3QgbGluZTIgPSBzZWdtZW50czJbIGNvdW50IF07XG5cdFx0XHRcdFx0Y29uc3Qgc3RhcnQgPSBsaW5lMi5zdGFydDtcblx0XHRcdFx0XHRjb25zdCBlbmQgPSBsaW5lMi5lbmQ7XG5cblx0XHRcdFx0XHRzdGFydFsgZjEgXSA9IG1pblsgZjEgXTtcblx0XHRcdFx0XHRzdGFydFsgZjIgXSA9IGkxID8gbWluWyBmMiBdIDogbWF4WyBmMiBdO1xuXHRcdFx0XHRcdHN0YXJ0WyBmMyBdID0gaTIgPyBtaW5bIGYzIF0gOiBtYXhbIGYzIF07XG5cblx0XHRcdFx0XHRlbmRbIGYxIF0gPSBtYXhbIGYxIF07XG5cdFx0XHRcdFx0ZW5kWyBmMiBdID0gaTEgPyBtaW5bIGYyIF0gOiBtYXhbIGYyIF07XG5cdFx0XHRcdFx0ZW5kWyBmMyBdID0gaTIgPyBtaW5bIGYzIF0gOiBtYXhbIGYzIF07XG5cblx0XHRcdFx0XHRjb3VudCArKztcblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdC8vIGNoZWNrIGFsbCB0aGUgb3RoZXIgYm94ZXMgcG9pbnRcblx0XHRmb3IgKCBsZXQgeCA9IDA7IHggPD0gMTsgeCArKyApIHtcblxuXHRcdFx0Zm9yICggbGV0IHkgPSAwOyB5IDw9IDE7IHkgKysgKSB7XG5cblx0XHRcdFx0Zm9yICggbGV0IHogPSAwOyB6IDw9IDE7IHogKysgKSB7XG5cblx0XHRcdFx0XHRwb2ludDIueCA9IHggPyBtYXgueCA6IG1pbi54O1xuXHRcdFx0XHRcdHBvaW50Mi55ID0geSA/IG1heC55IDogbWluLnk7XG5cdFx0XHRcdFx0cG9pbnQyLnogPSB6ID8gbWF4LnogOiBtaW4uejtcblxuXHRcdFx0XHRcdHRoaXMuY2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQyLCBwb2ludDEgKTtcblx0XHRcdFx0XHRjb25zdCBkaXN0ID0gcG9pbnQyLmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludDEgKTtcblx0XHRcdFx0XHRpZiAoIGRpc3QgPCBjbG9zZXN0RGlzdGFuY2VTcSApIHtcblxuXHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlU3EgPSBkaXN0O1xuXHRcdFx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludDEgKTtcblx0XHRcdFx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggcG9pbnQyICk7XG5cblx0XHRcdFx0XHRcdGlmICggZGlzdCA8IHRocmVzaG9sZDIgKSByZXR1cm4gTWF0aC5zcXJ0KCBkaXN0ICk7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAxMjsgaSArKyApIHtcblxuXHRcdFx0Y29uc3QgbDEgPSBzZWdtZW50czFbIGkgXTtcblx0XHRcdGZvciAoIGxldCBpMiA9IDA7IGkyIDwgMTI7IGkyICsrICkge1xuXG5cdFx0XHRcdGNvbnN0IGwyID0gc2VnbWVudHMyWyBpMiBdO1xuXHRcdFx0XHRjbG9zZXN0UG9pbnRzU2VnbWVudFRvU2VnbWVudCggbDEsIGwyLCBwb2ludDEsIHBvaW50MiApO1xuXHRcdFx0XHRjb25zdCBkaXN0ID0gcG9pbnQxLmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludDIgKTtcblx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3Q7XG5cdFx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludDEgKTtcblx0XHRcdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHBvaW50MiApO1xuXG5cdFx0XHRcdFx0aWYgKCBkaXN0IDwgdGhyZXNob2xkMiApIHJldHVybiBNYXRoLnNxcnQoIGRpc3QgKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHJldHVybiBNYXRoLnNxcnQoIGNsb3Nlc3REaXN0YW5jZVNxICk7XG5cblx0fTtcblxufSApKCk7XG4iLCAiaW1wb3J0IHsgVmVjdG9yMyB9IGZyb20gJ3RocmVlJztcblxuZXhwb3J0IGNsYXNzIFNlcGFyYXRpbmdBeGlzQm91bmRzIHtcblxuXHRjb25zdHJ1Y3RvcigpIHtcblxuXHRcdHRoaXMubWluID0gSW5maW5pdHk7XG5cdFx0dGhpcy5tYXggPSAtIEluZmluaXR5O1xuXG5cdH1cblxuXHRzZXRGcm9tUG9pbnRzRmllbGQoIHBvaW50cywgZmllbGQgKSB7XG5cblx0XHRsZXQgbWluID0gSW5maW5pdHk7XG5cdFx0bGV0IG1heCA9IC0gSW5maW5pdHk7XG5cdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gcG9pbnRzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHAgPSBwb2ludHNbIGkgXTtcblx0XHRcdGNvbnN0IHZhbCA9IHBbIGZpZWxkIF07XG5cdFx0XHRtaW4gPSB2YWwgPCBtaW4gPyB2YWwgOiBtaW47XG5cdFx0XHRtYXggPSB2YWwgPiBtYXggPyB2YWwgOiBtYXg7XG5cblx0XHR9XG5cblx0XHR0aGlzLm1pbiA9IG1pbjtcblx0XHR0aGlzLm1heCA9IG1heDtcblxuXHR9XG5cblx0c2V0RnJvbVBvaW50cyggYXhpcywgcG9pbnRzICkge1xuXG5cdFx0bGV0IG1pbiA9IEluZmluaXR5O1xuXHRcdGxldCBtYXggPSAtIEluZmluaXR5O1xuXHRcdGZvciAoIGxldCBpID0gMCwgbCA9IHBvaW50cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBwID0gcG9pbnRzWyBpIF07XG5cdFx0XHRjb25zdCB2YWwgPSBheGlzLmRvdCggcCApO1xuXHRcdFx0bWluID0gdmFsIDwgbWluID8gdmFsIDogbWluO1xuXHRcdFx0bWF4ID0gdmFsID4gbWF4ID8gdmFsIDogbWF4O1xuXG5cdFx0fVxuXG5cdFx0dGhpcy5taW4gPSBtaW47XG5cdFx0dGhpcy5tYXggPSBtYXg7XG5cblx0fVxuXG5cdGlzU2VwYXJhdGVkKCBvdGhlciApIHtcblxuXHRcdHJldHVybiB0aGlzLm1pbiA+IG90aGVyLm1heCB8fCBvdGhlci5taW4gPiB0aGlzLm1heDtcblxuXHR9XG5cbn1cblxuU2VwYXJhdGluZ0F4aXNCb3VuZHMucHJvdG90eXBlLnNldEZyb21Cb3ggPSAoIGZ1bmN0aW9uICgpIHtcblxuXHRjb25zdCBwID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBzZXRGcm9tQm94KCBheGlzLCBib3ggKSB7XG5cblx0XHRjb25zdCBib3hNaW4gPSBib3gubWluO1xuXHRcdGNvbnN0IGJveE1heCA9IGJveC5tYXg7XG5cdFx0bGV0IG1pbiA9IEluZmluaXR5O1xuXHRcdGxldCBtYXggPSAtIEluZmluaXR5O1xuXHRcdGZvciAoIGxldCB4ID0gMDsgeCA8PSAxOyB4ICsrICkge1xuXG5cdFx0XHRmb3IgKCBsZXQgeSA9IDA7IHkgPD0gMTsgeSArKyApIHtcblxuXHRcdFx0XHRmb3IgKCBsZXQgeiA9IDA7IHogPD0gMTsgeiArKyApIHtcblxuXHRcdFx0XHRcdHAueCA9IGJveE1pbi54ICogeCArIGJveE1heC54ICogKCAxIC0geCApO1xuXHRcdFx0XHRcdHAueSA9IGJveE1pbi55ICogeSArIGJveE1heC55ICogKCAxIC0geSApO1xuXHRcdFx0XHRcdHAueiA9IGJveE1pbi56ICogeiArIGJveE1heC56ICogKCAxIC0geiApO1xuXG5cdFx0XHRcdFx0Y29uc3QgdmFsID0gYXhpcy5kb3QoIHAgKTtcblx0XHRcdFx0XHRtaW4gPSBNYXRoLm1pbiggdmFsLCBtaW4gKTtcblx0XHRcdFx0XHRtYXggPSBNYXRoLm1heCggdmFsLCBtYXggKTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdHRoaXMubWluID0gbWluO1xuXHRcdHRoaXMubWF4ID0gbWF4O1xuXG5cdH07XG5cbn0gKSgpO1xuXG5leHBvcnQgY29uc3QgYXJlSW50ZXJzZWN0aW5nID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgY2FjaGVTYXRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBhcmVJbnRlcnNlY3RpbmcoIHNoYXBlMSwgc2hhcGUyICkge1xuXG5cdFx0Y29uc3QgcG9pbnRzMSA9IHNoYXBlMS5wb2ludHM7XG5cdFx0Y29uc3Qgc2F0QXhlczEgPSBzaGFwZTEuc2F0QXhlcztcblx0XHRjb25zdCBzYXRCb3VuZHMxID0gc2hhcGUxLnNhdEJvdW5kcztcblxuXHRcdGNvbnN0IHBvaW50czIgPSBzaGFwZTIucG9pbnRzO1xuXHRcdGNvbnN0IHNhdEF4ZXMyID0gc2hhcGUyLnNhdEF4ZXM7XG5cdFx0Y29uc3Qgc2F0Qm91bmRzMiA9IHNoYXBlMi5zYXRCb3VuZHM7XG5cblx0XHQvLyBjaGVjayBheGVzIG9mIHRoZSBmaXJzdCBzaGFwZVxuXHRcdGZvciAoIGxldCBpID0gMDsgaSA8IDM7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHNiID0gc2F0Qm91bmRzMVsgaSBdO1xuXHRcdFx0Y29uc3Qgc2EgPSBzYXRBeGVzMVsgaSBdO1xuXHRcdFx0Y2FjaGVTYXRCb3VuZHMuc2V0RnJvbVBvaW50cyggc2EsIHBvaW50czIgKTtcblx0XHRcdGlmICggc2IuaXNTZXBhcmF0ZWQoIGNhY2hlU2F0Qm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHQvLyBjaGVjayBheGVzIG9mIHRoZSBzZWNvbmQgc2hhcGVcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBzYiA9IHNhdEJvdW5kczJbIGkgXTtcblx0XHRcdGNvbnN0IHNhID0gc2F0QXhlczJbIGkgXTtcblx0XHRcdGNhY2hlU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIHNhLCBwb2ludHMxICk7XG5cdFx0XHRpZiAoIHNiLmlzU2VwYXJhdGVkKCBjYWNoZVNhdEJvdW5kcyApICkgcmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdH07XG5cbn0gKSgpO1xuIiwgIi8qKiBAaW1wb3J0IHsgU3BoZXJlIH0gZnJvbSAndGhyZWUnICovXG5pbXBvcnQgeyBUcmlhbmdsZSwgVmVjdG9yMywgVmVjdG9yMiwgTGluZTMsIFBsYW5lIH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgU2VwYXJhdGluZ0F4aXNCb3VuZHMgfSBmcm9tICcuL1NlcGFyYXRpbmdBeGlzQm91bmRzLmpzJztcbmltcG9ydCB7IGNsb3Nlc3RQb2ludHNTZWdtZW50VG9TZWdtZW50LCBzcGhlcmVJbnRlcnNlY3RUcmlhbmdsZSB9IGZyb20gJy4vTWF0aFV0aWxpdGllcy5qcyc7XG5cbmNvbnN0IGNvbXBvbmVudEtleXMgPSBbICd4JywgJ3knLCAneicgXTtcbmNvbnN0IFpFUk9fRVBTSUxPTiA9IDFlLTE1O1xuY29uc3QgWkVST19FUFNJTE9OX1NRUiA9IFpFUk9fRVBTSUxPTiAqIFpFUk9fRVBTSUxPTjtcbmZ1bmN0aW9uIGlzTmVhclplcm8oIHZhbHVlICkge1xuXG5cdHJldHVybiBNYXRoLmFicyggdmFsdWUgKSA8IFpFUk9fRVBTSUxPTjtcblxufVxuXG4vKipcbiAqIEFuIGV4dGVuZGVkIHZlcnNpb24gb2YgdGhyZWUuanMnIFRyaWFuZ2xlIGNsYXNzLiBBIHZhcmlldHkgb2YgZGVyaXZhdGl2ZSB2YWx1ZXMgYXJlIGNhY2hlZCBvblxuICogdGhlIG9iamVjdCB0byBhY2NlbGVyYXRlIHRoZSBpbnRlcnNlY3Rpb24gZnVuY3Rpb25zLiBgLm5lZWRzVXBkYXRlYCBtdXN0IGJlIHNldCB0byB0cnVlIHdoZW5cbiAqIG1vZGlmeWluZyB0aGUgdHJpYW5nbGUgcGFyYW1ldGVycy5cbiAqIEBleHRlbmRzIFRyaWFuZ2xlXG4gKi9cbmV4cG9ydCBjbGFzcyBFeHRlbmRlZFRyaWFuZ2xlIGV4dGVuZHMgVHJpYW5nbGUge1xuXG5cdGNvbnN0cnVjdG9yKCAuLi5hcmdzICkge1xuXG5cdFx0c3VwZXIoIC4uLmFyZ3MgKTtcblxuXHRcdHRoaXMuaXNFeHRlbmRlZFRyaWFuZ2xlID0gdHJ1ZTtcblx0XHR0aGlzLnNhdEF4ZXMgPSBuZXcgQXJyYXkoIDQgKS5maWxsKCkubWFwKCAoKSA9PiBuZXcgVmVjdG9yMygpICk7XG5cdFx0dGhpcy5zYXRCb3VuZHMgPSBuZXcgQXJyYXkoIDQgKS5maWxsKCkubWFwKCAoKSA9PiBuZXcgU2VwYXJhdGluZ0F4aXNCb3VuZHMoKSApO1xuXHRcdHRoaXMucG9pbnRzID0gWyB0aGlzLmEsIHRoaXMuYiwgdGhpcy5jIF07XG5cdFx0dGhpcy5wbGFuZSA9IG5ldyBQbGFuZSgpO1xuXHRcdHRoaXMuaXNEZWdlbmVyYXRlSW50b1NlZ21lbnQgPSBmYWxzZTtcblx0XHR0aGlzLmlzRGVnZW5lcmF0ZUludG9Qb2ludCA9IGZhbHNlO1xuXHRcdHRoaXMuZGVnZW5lcmF0ZVNlZ21lbnQgPSBuZXcgTGluZTMoKTtcblxuXHRcdC8qKlxuXHRcdCAqIEluZGljYXRlcyB0aGF0IHRoZSB0cmlhbmdsZSBmaWVsZHMgaGF2ZSBjaGFuZ2VkIHNvIGNhY2hlZCB2YXJpYWJsZXMgdG8gYWNjZWxlcmF0ZSBvdGhlclxuXHRcdCAqIGZ1bmN0aW9uIGV4ZWN1dGlvbiBjYW4gYmUgdXBkYXRlZC4gTXVzdCBiZSBzZXQgdG8gdHJ1ZSBhZnRlciBtb2RpZnlpbmcgdGhlIHRyaWFuZ2xlXG5cdFx0ICogYGFgLCBgYmAsIGBjYCBmaWVsZHMuXG5cdFx0ICogQHR5cGUge2Jvb2xlYW59XG5cdFx0ICovXG5cdFx0dGhpcy5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0fVxuXG5cdC8qKlxuXHQgKiBSZXR1cm5zIHdoZXRoZXIgdGhlIHRyaWFuZ2xlIGludGVyc2VjdHMgdGhlIGdpdmVuIHNwaGVyZS5cblx0ICogQHBhcmFtIHtTcGhlcmV9IHNwaGVyZVxuXHQgKiBAcmV0dXJucyB7Ym9vbGVhbn1cblx0ICovXG5cdGludGVyc2VjdHNTcGhlcmUoIHNwaGVyZSApIHtcblxuXHRcdHJldHVybiBzcGhlcmVJbnRlcnNlY3RUcmlhbmdsZSggc3BoZXJlLCB0aGlzICk7XG5cblx0fVxuXG5cdHVwZGF0ZSgpIHtcblxuXHRcdGNvbnN0IGEgPSB0aGlzLmE7XG5cdFx0Y29uc3QgYiA9IHRoaXMuYjtcblx0XHRjb25zdCBjID0gdGhpcy5jO1xuXHRcdGNvbnN0IHBvaW50cyA9IHRoaXMucG9pbnRzO1xuXG5cdFx0Y29uc3Qgc2F0QXhlcyA9IHRoaXMuc2F0QXhlcztcblx0XHRjb25zdCBzYXRCb3VuZHMgPSB0aGlzLnNhdEJvdW5kcztcblxuXHRcdGNvbnN0IGF4aXMwID0gc2F0QXhlc1sgMCBdO1xuXHRcdGNvbnN0IHNhYjAgPSBzYXRCb3VuZHNbIDAgXTtcblx0XHR0aGlzLmdldE5vcm1hbCggYXhpczAgKTtcblx0XHRzYWIwLnNldEZyb21Qb2ludHMoIGF4aXMwLCBwb2ludHMgKTtcblxuXHRcdGNvbnN0IGF4aXMxID0gc2F0QXhlc1sgMSBdO1xuXHRcdGNvbnN0IHNhYjEgPSBzYXRCb3VuZHNbIDEgXTtcblx0XHRheGlzMS5zdWJWZWN0b3JzKCBhLCBiICk7XG5cdFx0c2FiMS5zZXRGcm9tUG9pbnRzKCBheGlzMSwgcG9pbnRzICk7XG5cblx0XHRjb25zdCBheGlzMiA9IHNhdEF4ZXNbIDIgXTtcblx0XHRjb25zdCBzYWIyID0gc2F0Qm91bmRzWyAyIF07XG5cdFx0YXhpczIuc3ViVmVjdG9ycyggYiwgYyApO1xuXHRcdHNhYjIuc2V0RnJvbVBvaW50cyggYXhpczIsIHBvaW50cyApO1xuXG5cdFx0Y29uc3QgYXhpczMgPSBzYXRBeGVzWyAzIF07XG5cdFx0Y29uc3Qgc2FiMyA9IHNhdEJvdW5kc1sgMyBdO1xuXHRcdGF4aXMzLnN1YlZlY3RvcnMoIGMsIGEgKTtcblx0XHRzYWIzLnNldEZyb21Qb2ludHMoIGF4aXMzLCBwb2ludHMgKTtcblxuXHRcdGNvbnN0IGxlbmd0aEFCID0gYXhpczEubGVuZ3RoKCk7XG5cdFx0Y29uc3QgbGVuZ3RoQkMgPSBheGlzMi5sZW5ndGgoKTtcblx0XHRjb25zdCBsZW5ndGhDQSA9IGF4aXMzLmxlbmd0aCgpO1xuXG5cdFx0dGhpcy5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgPSBmYWxzZTtcblx0XHR0aGlzLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ID0gZmFsc2U7XG5cblx0XHRpZiAoIGxlbmd0aEFCIDwgWkVST19FUFNJTE9OICkge1xuXG5cdFx0XHRpZiAoIGxlbmd0aEJDIDwgWkVST19FUFNJTE9OIHx8IGxlbmd0aENBIDwgWkVST19FUFNJTE9OICkge1xuXG5cdFx0XHRcdHRoaXMuaXNEZWdlbmVyYXRlSW50b1BvaW50ID0gdHJ1ZTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHR0aGlzLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ID0gdHJ1ZTtcblx0XHRcdFx0dGhpcy5kZWdlbmVyYXRlU2VnbWVudC5zdGFydC5jb3B5KCBhICk7XG5cdFx0XHRcdHRoaXMuZGVnZW5lcmF0ZVNlZ21lbnQuZW5kLmNvcHkoIGMgKTtcblxuXHRcdFx0fVxuXG5cdFx0fSBlbHNlIGlmICggbGVuZ3RoQkMgPCBaRVJPX0VQU0lMT04gKSB7XG5cblx0XHRcdGlmICggbGVuZ3RoQ0EgPCBaRVJPX0VQU0lMT04gKSB7XG5cblx0XHRcdFx0dGhpcy5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgPSB0cnVlO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHRoaXMuaXNEZWdlbmVyYXRlSW50b1NlZ21lbnQgPSB0cnVlO1xuXHRcdFx0XHR0aGlzLmRlZ2VuZXJhdGVTZWdtZW50LnN0YXJ0LmNvcHkoIGIgKTtcblx0XHRcdFx0dGhpcy5kZWdlbmVyYXRlU2VnbWVudC5lbmQuY29weSggYSApO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2UgaWYgKCBsZW5ndGhDQSA8IFpFUk9fRVBTSUxPTiApIHtcblxuXHRcdFx0dGhpcy5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCA9IHRydWU7XG5cdFx0XHR0aGlzLmRlZ2VuZXJhdGVTZWdtZW50LnN0YXJ0LmNvcHkoIGMgKTtcblx0XHRcdHRoaXMuZGVnZW5lcmF0ZVNlZ21lbnQuZW5kLmNvcHkoIGIgKTtcblxuXHRcdH1cblxuXHRcdHRoaXMucGxhbmUuc2V0RnJvbU5vcm1hbEFuZENvcGxhbmFyUG9pbnQoIGF4aXMwLCBhICk7XG5cblx0XHR0aGlzLm5lZWRzVXBkYXRlID0gZmFsc2U7XG5cblx0fVxuXG59XG5cbi8qKlxuICogUmV0dXJucyB0aGUgZGlzdGFuY2UgdG8gdGhlIHByb3ZpZGVkIGxpbmUgc2VnbWVudC4gYHRhcmdldDFgIGFuZCBgdGFyZ2V0MmAgYXJlIHNldCB0byB0aGVcbiAqIGNsb3Nlc3QgcG9pbnRzIG9uIHRoZSB0cmlhbmdsZSBhbmQgc2VnbWVudCByZXNwZWN0aXZlbHkuXG4gKiBAZnVuY3Rpb25cbiAqIEBwYXJhbSB7TGluZTN9IHNlZ21lbnRcbiAqIEBwYXJhbSB7VmVjdG9yM30gW3RhcmdldDFdXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFt0YXJnZXQyXVxuICogQHJldHVybnMge251bWJlcn1cbiAqL1xuRXh0ZW5kZWRUcmlhbmdsZS5wcm90b3R5cGUuY2xvc2VzdFBvaW50VG9TZWdtZW50ID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgcG9pbnQxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHBvaW50MiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBlZGdlID0gLyogQF9fUFVSRV9fICovIG5ldyBMaW5lMygpO1xuXG5cdHJldHVybiBmdW5jdGlvbiBkaXN0YW5jZVRvU2VnbWVudCggc2VnbWVudCwgdGFyZ2V0MSA9IG51bGwsIHRhcmdldDIgPSBudWxsICkge1xuXG5cdFx0aWYgKCB0aGlzLm5lZWRzVXBkYXRlICkge1xuXG5cdFx0XHR0aGlzLnVwZGF0ZSgpO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgeyBzdGFydCwgZW5kIH0gPSBzZWdtZW50O1xuXHRcdGNvbnN0IHBvaW50cyA9IHRoaXMucG9pbnRzO1xuXHRcdGxldCBkaXN0U3E7XG5cdFx0bGV0IGNsb3Nlc3REaXN0YW5jZVNxID0gSW5maW5pdHk7XG5cblx0XHRjb25zdCBzdGFydERpc3QgPSB0aGlzLnBsYW5lLmRpc3RhbmNlVG9Qb2ludCggc3RhcnQgKTtcblx0XHRjb25zdCBlbmREaXN0ID0gdGhpcy5wbGFuZS5kaXN0YW5jZVRvUG9pbnQoIGVuZCApO1xuXHRcdGlmIChcblx0XHRcdHN0YXJ0RGlzdCAqIGVuZERpc3QgPCAwICYmXG5cdFx0XHR0aGlzLnBsYW5lLmludGVyc2VjdExpbmUoIHNlZ21lbnQsIHBvaW50MSApICE9PSBudWxsICYmXG5cdFx0XHR0aGlzLmNvbnRhaW5zUG9pbnQoIHBvaW50MSApXG5cdFx0KSB7XG5cblx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQxICk7XG5cdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHBvaW50MSApO1xuXHRcdFx0cmV0dXJuIDA7XG5cblx0XHR9XG5cblx0XHQvLyBjaGVjayB0aGUgdHJpYW5nbGUgZWRnZXNcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBuZXh0aSA9ICggaSArIDEgKSAlIDM7XG5cdFx0XHRlZGdlLnN0YXJ0LmNvcHkoIHBvaW50c1sgaSBdICk7XG5cdFx0XHRlZGdlLmVuZC5jb3B5KCBwb2ludHNbIG5leHRpIF0gKTtcblxuXHRcdFx0Y2xvc2VzdFBvaW50c1NlZ21lbnRUb1NlZ21lbnQoIGVkZ2UsIHNlZ21lbnQsIHBvaW50MSwgcG9pbnQyICk7XG5cblx0XHRcdGRpc3RTcSA9IHBvaW50MS5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQyICk7XG5cdFx0XHRpZiAoIGRpc3RTcSA8IGNsb3Nlc3REaXN0YW5jZVNxICkge1xuXG5cdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVNxID0gZGlzdFNxO1xuXHRcdFx0XHRpZiAoIHRhcmdldDEgKSB0YXJnZXQxLmNvcHkoIHBvaW50MSApO1xuXHRcdFx0XHRpZiAoIHRhcmdldDIgKSB0YXJnZXQyLmNvcHkoIHBvaW50MiApO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBjaGVjayBlbmQgcG9pbnRzXG5cdFx0dGhpcy5jbG9zZXN0UG9pbnRUb1BvaW50KCBzdGFydCwgcG9pbnQxICk7XG5cdFx0ZGlzdFNxID0gc3RhcnQuZGlzdGFuY2VUb1NxdWFyZWQoIHBvaW50MSApO1xuXHRcdGlmICggZGlzdFNxIDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdGNsb3Nlc3REaXN0YW5jZVNxID0gZGlzdFNxO1xuXHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludDEgKTtcblx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggc3RhcnQgKTtcblxuXHRcdH1cblxuXHRcdHRoaXMuY2xvc2VzdFBvaW50VG9Qb2ludCggZW5kLCBwb2ludDEgKTtcblx0XHRkaXN0U3EgPSBlbmQuZGlzdGFuY2VUb1NxdWFyZWQoIHBvaW50MSApO1xuXHRcdGlmICggZGlzdFNxIDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdGNsb3Nlc3REaXN0YW5jZVNxID0gZGlzdFNxO1xuXHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludDEgKTtcblx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggZW5kICk7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gTWF0aC5zcXJ0KCBjbG9zZXN0RGlzdGFuY2VTcSApO1xuXG5cdH07XG5cbn0gKSgpO1xuXG4vKipcbiAqIFJldHVybnMgd2hldGhlciB0aGUgdHJpYW5nbGVzIGludGVyc2VjdC4gYHRhcmdldGAgaXMgc2V0IHRvIHRoZSBsaW5lIHNlZ21lbnQgcmVwcmVzZW50aW5nXG4gKiB0aGUgaW50ZXJzZWN0aW9uLlxuICogQGZ1bmN0aW9uXG4gKiBAcGFyYW0ge1RyaWFuZ2xlfSBvdGhlclxuICogQHBhcmFtIHtMaW5lM30gW3RhcmdldF1cbiAqIEBwYXJhbSB7Ym9vbGVhbn0gW3N1cHByZXNzTG9nPWZhbHNlXVxuICogQHJldHVybnMge2Jvb2xlYW59XG4gKi9cbkV4dGVuZGVkVHJpYW5nbGUucHJvdG90eXBlLmludGVyc2VjdHNUcmlhbmdsZSA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IHNhVHJpMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRXh0ZW5kZWRUcmlhbmdsZSgpO1xuXHRjb25zdCBjYWNoZWRTYXRCb3VuZHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCk7XG5cdGNvbnN0IGNhY2hlZFNhdEJvdW5kczIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNlcGFyYXRpbmdBeGlzQm91bmRzKCk7XG5cdGNvbnN0IHRtcFZlYyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBkaXIxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IGRpcjIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgdGVtcERpciA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBlZGdlMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTGluZTMoKTtcblx0Y29uc3QgZWRnZTIgPSAvKiBAX19QVVJFX18gKi8gbmV3IExpbmUzKCk7XG5cdGNvbnN0IHRlbXBQb2ludCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBib3VuZHMxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5cdGNvbnN0IGJvdW5kczIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcblxuXHRmdW5jdGlvbiBjb3BsYW5hckludGVyc2VjdHNUcmlhbmdsZSggc2VsZiwgb3RoZXIsIHRhcmdldCwgc3VwcHJlc3NMb2cgKSB7XG5cblx0XHQvLyBQZXJmb3JtIHNlcGFyYXRpbmcgYXhpcyBpbnRlcnNlY3Rpb24gdGVzdCBvbmx5IGZvciBjb3BsYW5hciB0cmlhbmdsZXNcblx0XHQvLyBUaGVyZSBzaG91bGQgYmUgYXQgbGVhc3Qgb25lIG5vbi1kZWdlbmVyYXRlIHRyaWFuZ2xlIHdoZW4gY2FsbGluZyB0aGlzXG5cdFx0Ly8gT3RoZXJ3aXNlIHdlIHdvbid0IGtub3cgdGhlIHBsYW5lIG5vcm1hbFxuXHRcdGNvbnN0IHBsYW5lTm9ybWFsID0gdG1wVmVjO1xuXHRcdGlmICggISBzZWxmLmlzRGVnZW5lcmF0ZUludG9Qb2ludCAmJiAhIHNlbGYuaXNEZWdlbmVyYXRlSW50b1NlZ21lbnQgKSB7XG5cblx0XHRcdHBsYW5lTm9ybWFsLmNvcHkoIHNlbGYucGxhbmUubm9ybWFsICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRwbGFuZU5vcm1hbC5jb3B5KCBvdGhlci5wbGFuZS5ub3JtYWwgKTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IHNhdEJvdW5kczEgPSBzZWxmLnNhdEJvdW5kcztcblx0XHRjb25zdCBzYXRBeGVzMSA9IHNlbGYuc2F0QXhlcztcblx0XHRmb3IgKCBsZXQgaSA9IDE7IGkgPCA0OyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBzYiA9IHNhdEJvdW5kczFbIGkgXTtcblx0XHRcdGNvbnN0IHNhID0gc2F0QXhlczFbIGkgXTtcblx0XHRcdGNhY2hlZFNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCBzYSwgb3RoZXIucG9pbnRzICk7XG5cdFx0XHRpZiAoIHNiLmlzU2VwYXJhdGVkKCBjYWNoZWRTYXRCb3VuZHMgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdFx0dGVtcERpci5jb3B5KCBwbGFuZU5vcm1hbCApLmNyb3NzKCBzYSApO1xuXHRcdFx0Y2FjaGVkU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIHRlbXBEaXIsIHNlbGYucG9pbnRzICk7XG5cdFx0XHRjYWNoZWRTYXRCb3VuZHMyLnNldEZyb21Qb2ludHMoIHRlbXBEaXIsIG90aGVyLnBvaW50cyApO1xuXHRcdFx0aWYgKCBjYWNoZWRTYXRCb3VuZHMuaXNTZXBhcmF0ZWQoIGNhY2hlZFNhdEJvdW5kczIgKSApIHJldHVybiBmYWxzZTtcblxuXHRcdH1cblxuXHRcdGNvbnN0IHNhdEJvdW5kczIgPSBvdGhlci5zYXRCb3VuZHM7XG5cdFx0Y29uc3Qgc2F0QXhlczIgPSBvdGhlci5zYXRBeGVzO1xuXHRcdGZvciAoIGxldCBpID0gMTsgaSA8IDQ7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHNiID0gc2F0Qm91bmRzMlsgaSBdO1xuXHRcdFx0Y29uc3Qgc2EgPSBzYXRBeGVzMlsgaSBdO1xuXHRcdFx0Y2FjaGVkU2F0Qm91bmRzLnNldEZyb21Qb2ludHMoIHNhLCBzZWxmLnBvaW50cyApO1xuXHRcdFx0aWYgKCBzYi5pc1NlcGFyYXRlZCggY2FjaGVkU2F0Qm91bmRzICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHRcdHRlbXBEaXIuY3Jvc3NWZWN0b3JzKCBwbGFuZU5vcm1hbCwgc2EgKTtcblx0XHRcdGNhY2hlZFNhdEJvdW5kcy5zZXRGcm9tUG9pbnRzKCB0ZW1wRGlyLCBzZWxmLnBvaW50cyApO1xuXHRcdFx0Y2FjaGVkU2F0Qm91bmRzMi5zZXRGcm9tUG9pbnRzKCB0ZW1wRGlyLCBvdGhlci5wb2ludHMgKTtcblx0XHRcdGlmICggY2FjaGVkU2F0Qm91bmRzLmlzU2VwYXJhdGVkKCBjYWNoZWRTYXRCb3VuZHMyICkgKSByZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHRpZiAoIHRhcmdldCApIHtcblxuXHRcdFx0Ly8gVE9ETyBmaW5kIHR3byBwb2ludHMgdGhhdCBpbnRlcnNlY3Qgb24gdGhlIGVkZ2VzIGFuZCBtYWtlIHRoYXQgdGhlIHJlc3VsdFxuXHRcdFx0aWYgKCAhIHN1cHByZXNzTG9nICkge1xuXG5cdFx0XHRcdGNvbnNvbGUud2FybiggJ0V4dGVuZGVkVHJpYW5nbGUuaW50ZXJzZWN0c1RyaWFuZ2xlOiBUcmlhbmdsZXMgYXJlIGNvcGxhbmFyIHdoaWNoIGRvZXMgbm90IHN1cHBvcnQgYW4gb3V0cHV0IGVkZ2UuIFNldHRpbmcgZWRnZSB0byAwLCAwLCAwLicgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHR0YXJnZXQuc3RhcnQuc2V0KCAwLCAwLCAwICk7XG5cdFx0XHR0YXJnZXQuZW5kLnNldCggMCwgMCwgMCApO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHRydWU7XG5cblx0fVxuXG5cdGZ1bmN0aW9uIGZpbmRTaW5nbGVCb3VuZHMoIGEsIGIsIGMsIGFQcm9qLCBiUHJvaiwgY1Byb2osIGFEaXN0LCBiRGlzdCwgY0Rpc3QsIGJvdW5kcywgZWRnZSApIHtcblxuXHRcdGxldCB0ID0gYURpc3QgLyAoIGFEaXN0IC0gYkRpc3QgKTtcblx0XHRib3VuZHMueCA9IGFQcm9qICsgKCBiUHJvaiAtIGFQcm9qICkgKiB0O1xuXHRcdGVkZ2Uuc3RhcnQuc3ViVmVjdG9ycyggYiwgYSApLm11bHRpcGx5U2NhbGFyKCB0ICkuYWRkKCBhICk7XG5cblx0XHR0ID0gYURpc3QgLyAoIGFEaXN0IC0gY0Rpc3QgKTtcblx0XHRib3VuZHMueSA9IGFQcm9qICsgKCBjUHJvaiAtIGFQcm9qICkgKiB0O1xuXHRcdGVkZ2UuZW5kLnN1YlZlY3RvcnMoIGMsIGEgKS5tdWx0aXBseVNjYWxhciggdCApLmFkZCggYSApO1xuXG5cdH1cblxuXHQvKipcblx0ICogQ2FsY3VsYXRlcyBpbnRlcnNlY3Rpb24gc2VnbWVudCBvZiBhIHRyaWFuZ2xlIHdpdGggaW50ZXJzZWN0aW9uIGxpbmUuXG5cdCAqIEludGVyc2VjdGlvbiBsaW5lIGlzIHNuYXBwZWQgdG8gaXRzIGJpZ2dlc3QgY29tcG9uZW50LlxuXHQgKiBBbmQgdHJpYW5nbGUgcG9pbnRzIGFyZSBwYXNzZWQgYXMgYSBwcm9qZWN0aW9uIG9uIHRoYXQgY29tcG9uZW50LlxuXHQgKiBAcmV0dXJucyB7Ym9vbGVhbn0gd2hldGhlciB0aGlzIGlzIGEgY29wbGFuYXIgY2FzZSBvciBub3Rcblx0ICovXG5cdGZ1bmN0aW9uIGZpbmRJbnRlcnNlY3Rpb25MaW5lQm91bmRzKCBzZWxmLCBhUHJvaiwgYlByb2osIGNQcm9qLCBhYkRpc3QsIGFjRGlzdCwgYURpc3QsIGJEaXN0LCBjRGlzdCwgYm91bmRzLCBlZGdlICkge1xuXG5cdFx0aWYgKCBhYkRpc3QgPiAwICkge1xuXG5cdFx0XHQvLyB0aGVuIGJjRGlzdCA8IDBcblx0XHRcdGZpbmRTaW5nbGVCb3VuZHMoIHNlbGYuYywgc2VsZi5hLCBzZWxmLmIsIGNQcm9qLCBhUHJvaiwgYlByb2osIGNEaXN0LCBhRGlzdCwgYkRpc3QsIGJvdW5kcywgZWRnZSApO1xuXG5cdFx0fSBlbHNlIGlmICggYWNEaXN0ID4gMCApIHtcblxuXHRcdFx0ZmluZFNpbmdsZUJvdW5kcyggc2VsZi5iLCBzZWxmLmEsIHNlbGYuYywgYlByb2osIGFQcm9qLCBjUHJvaiwgYkRpc3QsIGFEaXN0LCBjRGlzdCwgYm91bmRzLCBlZGdlICk7XG5cblx0XHR9IGVsc2UgaWYgKCBiRGlzdCAqIGNEaXN0ID4gMCB8fCBhRGlzdCAhPSAwICkge1xuXG5cdFx0XHRmaW5kU2luZ2xlQm91bmRzKCBzZWxmLmEsIHNlbGYuYiwgc2VsZi5jLCBhUHJvaiwgYlByb2osIGNQcm9qLCBhRGlzdCwgYkRpc3QsIGNEaXN0LCBib3VuZHMsIGVkZ2UgKTtcblxuXHRcdH0gZWxzZSBpZiAoIGJEaXN0ICE9IDAgKSB7XG5cblx0XHRcdGZpbmRTaW5nbGVCb3VuZHMoIHNlbGYuYiwgc2VsZi5hLCBzZWxmLmMsIGJQcm9qLCBhUHJvaiwgY1Byb2osIGJEaXN0LCBhRGlzdCwgY0Rpc3QsIGJvdW5kcywgZWRnZSApO1xuXG5cdFx0fSBlbHNlIGlmICggY0Rpc3QgIT0gMCApIHtcblxuXHRcdFx0ZmluZFNpbmdsZUJvdW5kcyggc2VsZi5jLCBzZWxmLmEsIHNlbGYuYiwgY1Byb2osIGFQcm9qLCBiUHJvaiwgY0Rpc3QsIGFEaXN0LCBiRGlzdCwgYm91bmRzLCBlZGdlICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdH1cblxuXHRcdHJldHVybiBmYWxzZTtcblxuXHR9XG5cblx0ZnVuY3Rpb24gaW50ZXJzZWN0VHJpYW5nbGVTZWdtZW50KCB0cmlhbmdsZSwgZGVnZW5lcmF0ZVRyaWFuZ2xlLCB0YXJnZXQsIHN1cHByZXNzTG9nICkge1xuXG5cdFx0Y29uc3Qgc2VnbWVudCA9IGRlZ2VuZXJhdGVUcmlhbmdsZS5kZWdlbmVyYXRlU2VnbWVudDtcblx0XHRjb25zdCBzdGFydERpc3QgPSB0cmlhbmdsZS5wbGFuZS5kaXN0YW5jZVRvUG9pbnQoIHNlZ21lbnQuc3RhcnQgKTtcblx0XHRjb25zdCBlbmREaXN0ID0gdHJpYW5nbGUucGxhbmUuZGlzdGFuY2VUb1BvaW50KCBzZWdtZW50LmVuZCApO1xuXHRcdGlmICggaXNOZWFyWmVybyggc3RhcnREaXN0ICkgKSB7XG5cblx0XHRcdGlmICggaXNOZWFyWmVybyggZW5kRGlzdCApICkge1xuXG5cdFx0XHRcdHJldHVybiBjb3BsYW5hckludGVyc2VjdHNUcmlhbmdsZSggdHJpYW5nbGUsIGRlZ2VuZXJhdGVUcmlhbmdsZSwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdC8vIElzIHRoaXMgZmluZSB0byBtb2RpZnkgdGFyZ2V0IGV2ZW4gaWYgdGhlcmUgbWlnaHQgYmUgbm8gaW50ZXJzZWN0aW9uP1xuXHRcdFx0XHRpZiAoIHRhcmdldCApIHtcblxuXHRcdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCBzZWdtZW50LnN0YXJ0ICk7XG5cdFx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCBzZWdtZW50LnN0YXJ0ICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdHJldHVybiB0cmlhbmdsZS5jb250YWluc1BvaW50KCBzZWdtZW50LnN0YXJ0ICk7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSBpZiAoIGlzTmVhclplcm8oIGVuZERpc3QgKSApIHtcblxuXHRcdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdFx0dGFyZ2V0LnN0YXJ0LmNvcHkoIHNlZ21lbnQuZW5kICk7XG5cdFx0XHRcdHRhcmdldC5lbmQuY29weSggc2VnbWVudC5lbmQgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRyZXR1cm4gdHJpYW5nbGUuY29udGFpbnNQb2ludCggc2VnbWVudC5lbmQgKTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdGlmICggdHJpYW5nbGUucGxhbmUuaW50ZXJzZWN0TGluZSggc2VnbWVudCwgdG1wVmVjICkgIT0gbnVsbCApIHtcblxuXHRcdFx0XHRpZiAoIHRhcmdldCApIHtcblxuXHRcdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCB0bXBWZWMgKTtcblx0XHRcdFx0XHR0YXJnZXQuZW5kLmNvcHkoIHRtcFZlYyApO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRyZXR1cm4gdHJpYW5nbGUuY29udGFpbnNQb2ludCggdG1wVmVjICk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0fVxuXG5cdGZ1bmN0aW9uIGludGVyc2VjdFRyaWFuZ2xlUG9pbnQoIHRyaWFuZ2xlLCBkZWdlbmVyYXRlVHJpYW5nbGUsIHRhcmdldCApIHtcblxuXHRcdGNvbnN0IHBvaW50ID0gZGVnZW5lcmF0ZVRyaWFuZ2xlLmE7XG5cblx0XHRpZiAoIGlzTmVhclplcm8oIHRyaWFuZ2xlLnBsYW5lLmRpc3RhbmNlVG9Qb2ludCggcG9pbnQgKSApICYmIHRyaWFuZ2xlLmNvbnRhaW5zUG9pbnQoIHBvaW50ICkgKSB7XG5cblx0XHRcdGlmICggdGFyZ2V0ICkge1xuXG5cdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCBwb2ludCApO1xuXHRcdFx0XHR0YXJnZXQuZW5kLmNvcHkoIHBvaW50ICk7XG5cblx0XHRcdH1cblxuXHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0fVxuXG5cdGZ1bmN0aW9uIGludGVyc2VjdFNlZ21lbnRQb2ludCggc2VnbWVudFRyaSwgcG9pbnRUcmksIHRhcmdldCApIHtcblxuXHRcdGNvbnN0IHNlZ21lbnQgPSBzZWdtZW50VHJpLmRlZ2VuZXJhdGVTZWdtZW50O1xuXHRcdGNvbnN0IHBvaW50ID0gcG9pbnRUcmkuYTtcblxuXHRcdHNlZ21lbnQuY2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQsIHRydWUsIHRtcFZlYyApO1xuXG5cdFx0aWYgKCBwb2ludC5kaXN0YW5jZVRvU3F1YXJlZCggdG1wVmVjICkgPCBaRVJPX0VQU0lMT05fU1FSICkge1xuXG5cdFx0XHRpZiAoIHRhcmdldCApIHtcblxuXHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggcG9pbnQgKTtcblx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCBwb2ludCApO1xuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRmdW5jdGlvbiBoYW5kbGVEZWdlbmVyYXRlQ2FzZXMoIHNlbGYsIG90aGVyLCB0YXJnZXQsIHN1cHByZXNzTG9nICkge1xuXG5cdFx0aWYgKCBzZWxmLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ICkge1xuXG5cdFx0XHRpZiAoIG90aGVyLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ICkge1xuXG5cdFx0XHRcdC8vIFRPRE86IHJlcGxhY2Ugd2l0aCBMaW5lLmRpc3RhbmNlU3FUb0xpbmUzIGFmdGVyIHIxNzlcblx0XHRcdFx0Y29uc3Qgc2VnbWVudDEgPSBzZWxmLmRlZ2VuZXJhdGVTZWdtZW50O1xuXHRcdFx0XHRjb25zdCBzZWdtZW50MiA9IG90aGVyLmRlZ2VuZXJhdGVTZWdtZW50O1xuXHRcdFx0XHRjb25zdCBkZWx0YTEgPSBkaXIxO1xuXHRcdFx0XHRjb25zdCBkZWx0YTIgPSBkaXIyO1xuXHRcdFx0XHRzZWdtZW50MS5kZWx0YSggZGVsdGExICk7XG5cdFx0XHRcdHNlZ21lbnQyLmRlbHRhKCBkZWx0YTIgKTtcblx0XHRcdFx0Y29uc3Qgc3RhcnREZWx0YSA9IHRtcFZlYy5zdWJWZWN0b3JzKCBzZWdtZW50Mi5zdGFydCwgc2VnbWVudDEuc3RhcnQgKTtcblxuXHRcdFx0XHRjb25zdCBkZW5vbSA9IGRlbHRhMS54ICogZGVsdGEyLnkgLSBkZWx0YTEueSAqIGRlbHRhMi54O1xuXHRcdFx0XHRpZiAoIGlzTmVhclplcm8oIGRlbm9tICkgKSB7XG5cblx0XHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdGNvbnN0IHQgPSAoIHN0YXJ0RGVsdGEueCAqIGRlbHRhMi55IC0gc3RhcnREZWx0YS55ICogZGVsdGEyLnggKSAvIGRlbm9tO1xuXHRcdFx0XHRjb25zdCB1ID0gLSAoIGRlbHRhMS54ICogc3RhcnREZWx0YS55IC0gZGVsdGExLnkgKiBzdGFydERlbHRhLnggKSAvIGRlbm9tO1xuXG5cdFx0XHRcdGlmICggdCA8IDAgfHwgdCA+IDEgfHwgdSA8IDAgfHwgdSA+IDEgKSB7XG5cblx0XHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdGNvbnN0IHoxID0gc2VnbWVudDEuc3RhcnQueiArIGRlbHRhMS56ICogdDtcblx0XHRcdFx0Y29uc3QgejIgPSBzZWdtZW50Mi5zdGFydC56ICsgZGVsdGEyLnogKiB1O1xuXG5cdFx0XHRcdGlmICggaXNOZWFyWmVybyggejEgLSB6MiApICkge1xuXG5cdFx0XHRcdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCBzZWdtZW50MS5zdGFydCApLmFkZFNjYWxlZFZlY3RvciggZGVsdGExLCB0ICk7XG5cdFx0XHRcdFx0XHR0YXJnZXQuZW5kLmNvcHkoIHNlZ21lbnQxLnN0YXJ0ICkuYWRkU2NhbGVkVmVjdG9yKCBkZWx0YTEsIHQgKTtcblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9IGVsc2UgaWYgKCBvdGhlci5pc0RlZ2VuZXJhdGVJbnRvUG9pbnQgKSB7XG5cblx0XHRcdFx0cmV0dXJuIGludGVyc2VjdFNlZ21lbnRQb2ludCggc2VsZiwgb3RoZXIsIHRhcmdldCApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHJldHVybiBpbnRlcnNlY3RUcmlhbmdsZVNlZ21lbnQoIG90aGVyLCBzZWxmLCB0YXJnZXQsIHN1cHByZXNzTG9nICk7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSBpZiAoIHNlbGYuaXNEZWdlbmVyYXRlSW50b1BvaW50ICkge1xuXG5cdFx0XHRpZiAoIG90aGVyLmlzRGVnZW5lcmF0ZUludG9Qb2ludCApIHtcblxuXHRcdFx0XHRpZiAoIG90aGVyLmEuZGlzdGFuY2VUb1NxdWFyZWQoIHNlbGYuYSApIDwgWkVST19FUFNJTE9OX1NRUiApIHtcblxuXHRcdFx0XHRcdGlmICggdGFyZ2V0ICkge1xuXG5cdFx0XHRcdFx0XHR0YXJnZXQuc3RhcnQuY29weSggc2VsZi5hICk7XG5cdFx0XHRcdFx0XHR0YXJnZXQuZW5kLmNvcHkoIHNlbGYuYSApO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH0gZWxzZSBpZiAoIG90aGVyLmlzRGVnZW5lcmF0ZUludG9TZWdtZW50ICkge1xuXG5cdFx0XHRcdHJldHVybiBpbnRlcnNlY3RTZWdtZW50UG9pbnQoIG90aGVyLCBzZWxmLCB0YXJnZXQgKTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRyZXR1cm4gaW50ZXJzZWN0VHJpYW5nbGVQb2ludCggb3RoZXIsIHNlbGYsIHRhcmdldCApO1xuXG5cdFx0XHR9XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRpZiAoIG90aGVyLmlzRGVnZW5lcmF0ZUludG9Qb2ludCApIHtcblxuXHRcdFx0XHRyZXR1cm4gaW50ZXJzZWN0VHJpYW5nbGVQb2ludCggc2VsZiwgb3RoZXIsIHRhcmdldCApO1xuXG5cdFx0XHR9IGVsc2UgaWYgKCBvdGhlci5pc0RlZ2VuZXJhdGVJbnRvU2VnbWVudCApIHtcblxuXHRcdFx0XHRyZXR1cm4gaW50ZXJzZWN0VHJpYW5nbGVTZWdtZW50KCBzZWxmLCBvdGhlciwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApO1xuXG5cdFx0XHR9IC8qIGVsc2UgdGhpcyBpcyBhIGdlbmVyYWwgdHJpYW5nbGUtdHJhaW5nbGUgY2FzZSwgc28gcmV0dXJuIHVuZGVmaW5lZCAqL1xuXG5cdFx0fVxuXG5cdH1cblxuXHQvKiBUT0RPOiBJZiB0aGUgdHJpYW5nbGVzIGFyZSBjb3BsYW5hciBhbmQgaW50ZXJzZWN0aW5nIHRoZSB0YXJnZXQgaXMgbm9uc2Vuc2ljYWwuIEl0IHNob3VsZCBhdCBsZWFzdFxuXHQgKiBiZSBhIGxpbmUgY29udGFpbmVkIGJ5IGJvdGggdHJpYW5nbGVzIGlmIG5vdCBhIGRpZmZlcmVudCBzcGVjaWFsIGNhc2Ugc29tZWhvdyByZXByZXNlbnRlZCBpbiB0aGUgcmV0dXJuIHJlc3VsdC5cblx0ICpcblx0ICogR2VuZXJhbCB0cmlhbmdsZSBpbnRlcnNlY3Rpb24gY29kZSBpcyBiYXNlZCBvbiBNb2xsZXIncyBhbGdvcml0aG0gZnJvbSBoZXJlOiBodHRwczovL3dlYi5zdGFuZm9yZC5lZHUvY2xhc3MvY3MyNzcvcmVzb3VyY2VzL3BhcGVycy9Nb2xsZXIxOTk3Yi5wZGZcblx0ICogUmVmZXJlbmNlIGltcGxlbWVudGF0aW9uIGZyb20gaGVyZTogaHR0cHM6Ly9naXRodWIuY29tL2VyaWNoNjY2L2pndC1jb2RlL2Jsb2IvbWFzdGVyL1ZvbHVtZV8wOC9OdW1iZXJfMS9TaGVuMjAwMy90cmlfdHJpX3Rlc3QvaW5jbHVkZS9Nb2xsZXI5Ny5jI0w1NzBcblx0ICogQWxsIGRlZ2VuZXJhY2llcyBhcmUgaGFuZGxlZCBiZWZvcmUgdGhlIGdlbmVyYWwgYWxnb3JpdGhtLlxuXHQgKiBDb3BsYW5hciBjaGVjayBpcyBkaWZmZXJlbnQgZnJvbSBNb2xsZXIncyBhbmQgYmFzZWQgb24gU0FUIHRlc3RzLlxuXHQgKi9cblx0cmV0dXJuIGZ1bmN0aW9uIGludGVyc2VjdHNUcmlhbmdsZSggb3RoZXIsIHRhcmdldCA9IG51bGwsIHN1cHByZXNzTG9nID0gZmFsc2UgKSB7XG5cblx0XHRpZiAoIHRoaXMubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdHRoaXMudXBkYXRlKCk7XG5cblx0XHR9XG5cblx0XHRpZiAoICEgb3RoZXIuaXNFeHRlbmRlZFRyaWFuZ2xlICkge1xuXG5cdFx0XHRzYVRyaTIuY29weSggb3RoZXIgKTtcblx0XHRcdHNhVHJpMi51cGRhdGUoKTtcblx0XHRcdG90aGVyID0gc2FUcmkyO1xuXG5cdFx0fSBlbHNlIGlmICggb3RoZXIubmVlZHNVcGRhdGUgKSB7XG5cblx0XHRcdG90aGVyLnVwZGF0ZSgpO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgcmVzID0gaGFuZGxlRGVnZW5lcmF0ZUNhc2VzKCB0aGlzLCBvdGhlciwgdGFyZ2V0LCBzdXBwcmVzc0xvZyApO1xuXHRcdGlmICggcmVzICE9PSB1bmRlZmluZWQgKSB7XG5cblx0XHRcdHJldHVybiByZXM7XG5cblx0XHR9XG5cblx0XHRjb25zdCBwbGFuZTEgPSB0aGlzLnBsYW5lO1xuXHRcdGNvbnN0IHBsYW5lMiA9IG90aGVyLnBsYW5lO1xuXG5cdFx0bGV0IGExRGlzdCA9IHBsYW5lMi5kaXN0YW5jZVRvUG9pbnQoIHRoaXMuYSApO1xuXHRcdGxldCBiMURpc3QgPSBwbGFuZTIuZGlzdGFuY2VUb1BvaW50KCB0aGlzLmIgKTtcblx0XHRsZXQgYzFEaXN0ID0gcGxhbmUyLmRpc3RhbmNlVG9Qb2ludCggdGhpcy5jICk7XG5cblx0XHRpZiAoIGlzTmVhclplcm8oIGExRGlzdCApIClcblx0XHRcdGExRGlzdCA9IDA7XG5cblx0XHRpZiAoIGlzTmVhclplcm8oIGIxRGlzdCApIClcblx0XHRcdGIxRGlzdCA9IDA7XG5cblx0XHRpZiAoIGlzTmVhclplcm8oIGMxRGlzdCApIClcblx0XHRcdGMxRGlzdCA9IDA7XG5cblx0XHRjb25zdCBhMWIxRGlzdCA9IGExRGlzdCAqIGIxRGlzdDtcblx0XHRjb25zdCBhMWMxRGlzdCA9IGExRGlzdCAqIGMxRGlzdDtcblx0XHRpZiAoIGExYjFEaXN0ID4gMCAmJiBhMWMxRGlzdCA+IDAgKSB7XG5cblx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdH1cblxuXHRcdGxldCBhMkRpc3QgPSBwbGFuZTEuZGlzdGFuY2VUb1BvaW50KCBvdGhlci5hICk7XG5cdFx0bGV0IGIyRGlzdCA9IHBsYW5lMS5kaXN0YW5jZVRvUG9pbnQoIG90aGVyLmIgKTtcblx0XHRsZXQgYzJEaXN0ID0gcGxhbmUxLmRpc3RhbmNlVG9Qb2ludCggb3RoZXIuYyApO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCBhMkRpc3QgKSApXG5cdFx0XHRhMkRpc3QgPSAwO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCBiMkRpc3QgKSApXG5cdFx0XHRiMkRpc3QgPSAwO1xuXG5cdFx0aWYgKCBpc05lYXJaZXJvKCBjMkRpc3QgKSApXG5cdFx0XHRjMkRpc3QgPSAwO1xuXG5cdFx0Y29uc3QgYTJiMkRpc3QgPSBhMkRpc3QgKiBiMkRpc3Q7XG5cdFx0Y29uc3QgYTJjMkRpc3QgPSBhMkRpc3QgKiBjMkRpc3Q7XG5cdFx0aWYgKCBhMmIyRGlzdCA+IDAgJiYgYTJjMkRpc3QgPiAwICkge1xuXG5cdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHR9XG5cblx0XHRkaXIxLmNvcHkoIHBsYW5lMS5ub3JtYWwgKTtcblx0XHRkaXIyLmNvcHkoIHBsYW5lMi5ub3JtYWwgKTtcblx0XHRjb25zdCBpbnRlcnNlY3Rpb25MaW5lID0gZGlyMS5jcm9zcyggZGlyMiApO1xuXG5cdFx0bGV0IGNvbXBvbmVudEluZGV4ID0gMDtcblx0XHRsZXQgbWF4Q29tcG9uZW50ID0gTWF0aC5hYnMoIGludGVyc2VjdGlvbkxpbmUueCApO1xuXHRcdGNvbnN0IGNvbXAxID0gTWF0aC5hYnMoIGludGVyc2VjdGlvbkxpbmUueSApO1xuXHRcdGlmICggY29tcDEgPiBtYXhDb21wb25lbnQgKSB7XG5cblx0XHRcdG1heENvbXBvbmVudCA9IGNvbXAxO1xuXHRcdFx0Y29tcG9uZW50SW5kZXggPSAxO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgY29tcDIgPSBNYXRoLmFicyggaW50ZXJzZWN0aW9uTGluZS56ICk7XG5cdFx0aWYgKCBjb21wMiA+IG1heENvbXBvbmVudCApIHtcblxuXHRcdFx0Y29tcG9uZW50SW5kZXggPSAyO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3Qga2V5ID0gY29tcG9uZW50S2V5c1sgY29tcG9uZW50SW5kZXggXTtcblx0XHRjb25zdCBhMVByb2ogPSB0aGlzLmFbIGtleSBdO1xuXHRcdGNvbnN0IGIxUHJvaiA9IHRoaXMuYlsga2V5IF07XG5cdFx0Y29uc3QgYzFQcm9qID0gdGhpcy5jWyBrZXkgXTtcblxuXHRcdGNvbnN0IGEyUHJvaiA9IG90aGVyLmFbIGtleSBdO1xuXHRcdGNvbnN0IGIyUHJvaiA9IG90aGVyLmJbIGtleSBdO1xuXHRcdGNvbnN0IGMyUHJvaiA9IG90aGVyLmNbIGtleSBdO1xuXG5cdFx0aWYgKCBmaW5kSW50ZXJzZWN0aW9uTGluZUJvdW5kcyggdGhpcywgYTFQcm9qLCBiMVByb2osIGMxUHJvaiwgYTFiMURpc3QsIGExYzFEaXN0LCBhMURpc3QsIGIxRGlzdCwgYzFEaXN0LCBib3VuZHMxLCBlZGdlMSApICkge1xuXG5cdFx0XHRyZXR1cm4gY29wbGFuYXJJbnRlcnNlY3RzVHJpYW5nbGUoIHRoaXMsIG90aGVyLCB0YXJnZXQsIHN1cHByZXNzTG9nICk7XG5cblx0XHR9XG5cblx0XHRpZiAoIGZpbmRJbnRlcnNlY3Rpb25MaW5lQm91bmRzKCBvdGhlciwgYTJQcm9qLCBiMlByb2osIGMyUHJvaiwgYTJiMkRpc3QsIGEyYzJEaXN0LCBhMkRpc3QsIGIyRGlzdCwgYzJEaXN0LCBib3VuZHMyLCBlZGdlMiApICkge1xuXG5cdFx0XHRyZXR1cm4gY29wbGFuYXJJbnRlcnNlY3RzVHJpYW5nbGUoIHRoaXMsIG90aGVyLCB0YXJnZXQsIHN1cHByZXNzTG9nICk7XG5cblx0XHR9XG5cblx0XHRpZiAoIGJvdW5kczEueSA8IGJvdW5kczEueCApIHtcblxuXHRcdFx0Y29uc3QgdG1wID0gYm91bmRzMS55O1xuXHRcdFx0Ym91bmRzMS55ID0gYm91bmRzMS54O1xuXHRcdFx0Ym91bmRzMS54ID0gdG1wO1xuXG5cdFx0XHR0ZW1wUG9pbnQuY29weSggZWRnZTEuc3RhcnQgKTtcblx0XHRcdGVkZ2UxLnN0YXJ0LmNvcHkoIGVkZ2UxLmVuZCApO1xuXHRcdFx0ZWRnZTEuZW5kLmNvcHkoIHRlbXBQb2ludCApO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCBib3VuZHMyLnkgPCBib3VuZHMyLnggKSB7XG5cblx0XHRcdGNvbnN0IHRtcCA9IGJvdW5kczIueTtcblx0XHRcdGJvdW5kczIueSA9IGJvdW5kczIueDtcblx0XHRcdGJvdW5kczIueCA9IHRtcDtcblxuXHRcdFx0dGVtcFBvaW50LmNvcHkoIGVkZ2UyLnN0YXJ0ICk7XG5cdFx0XHRlZGdlMi5zdGFydC5jb3B5KCBlZGdlMi5lbmQgKTtcblx0XHRcdGVkZ2UyLmVuZC5jb3B5KCB0ZW1wUG9pbnQgKTtcblxuXHRcdH1cblxuXHRcdGlmICggYm91bmRzMS55IDwgYm91bmRzMi54IHx8IGJvdW5kczIueSA8IGJvdW5kczEueCApIHtcblxuXHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0fVxuXG5cdFx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRcdGlmICggYm91bmRzMi54ID4gYm91bmRzMS54ICkge1xuXG5cdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCBlZGdlMi5zdGFydCApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHRhcmdldC5zdGFydC5jb3B5KCBlZGdlMS5zdGFydCApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGlmICggYm91bmRzMi55IDwgYm91bmRzMS55ICkge1xuXG5cdFx0XHRcdHRhcmdldC5lbmQuY29weSggZWRnZTIuZW5kICk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0dGFyZ2V0LmVuZC5jb3B5KCBlZGdlMS5lbmQgKTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIHRydWU7XG5cblx0fTtcblxufSApKCk7XG5cblxuLyoqXG4gKiBSZXR1cm5zIHRoZSBkaXN0YW5jZSB0byB0aGUgcHJvdmlkZWQgcG9pbnQuXG4gKiBAZnVuY3Rpb25cbiAqIEBwYXJhbSB7VmVjdG9yM30gcG9pbnRcbiAqIEByZXR1cm5zIHtudW1iZXJ9XG4gKi9cbkV4dGVuZGVkVHJpYW5nbGUucHJvdG90eXBlLmRpc3RhbmNlVG9Qb2ludCA9ICggZnVuY3Rpb24gKCkge1xuXG5cdGNvbnN0IHRhcmdldCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRyZXR1cm4gZnVuY3Rpb24gZGlzdGFuY2VUb1BvaW50KCBwb2ludCApIHtcblxuXHRcdHRoaXMuY2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQsIHRhcmdldCApO1xuXHRcdHJldHVybiBwb2ludC5kaXN0YW5jZVRvKCB0YXJnZXQgKTtcblxuXHR9O1xuXG59ICkoKTtcblxuXG4vKipcbiAqIFJldHVybnMgdGhlIGRpc3RhbmNlIHRvIHRoZSBwcm92aWRlZCB0cmlhbmdsZS5cbiAqIEBmdW5jdGlvblxuICogQHBhcmFtIHtUcmlhbmdsZX0gb3RoZXJcbiAqIEBwYXJhbSB7VmVjdG9yM30gW3RhcmdldDFdXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IFt0YXJnZXQyXVxuICogQHJldHVybnMge251bWJlcn1cbiAqL1xuRXh0ZW5kZWRUcmlhbmdsZS5wcm90b3R5cGUuZGlzdGFuY2VUb1RyaWFuZ2xlID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Y29uc3QgcG9pbnQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgcG9pbnQyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IGNvcm5lckZpZWxkcyA9IFsgJ2EnLCAnYicsICdjJyBdO1xuXHRjb25zdCBsaW5lMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTGluZTMoKTtcblx0Y29uc3QgbGluZTIgPSAvKiBAX19QVVJFX18gKi8gbmV3IExpbmUzKCk7XG5cblx0cmV0dXJuIGZ1bmN0aW9uIGRpc3RhbmNlVG9UcmlhbmdsZSggb3RoZXIsIHRhcmdldDEgPSBudWxsLCB0YXJnZXQyID0gbnVsbCApIHtcblxuXHRcdGNvbnN0IGxpbmVUYXJnZXQgPSB0YXJnZXQxIHx8IHRhcmdldDIgPyBsaW5lMSA6IG51bGw7XG5cdFx0Ly8gYGludGVyc2VjdHNUcmlhbmdsZWAgcmV0dXJucyBhIHplcm8tbGVuZ3RoIHNlZ21lbnQgZm9yIGNvcGxhbmFyXG5cdFx0Ly8gaW50ZXJzZWN0aW5nIHRyaWFuZ2xlcywgd2hpY2ggaXMgZmluZSBmb3Igb3VyIHB1cnBvc2VzIGhlcmUuIFdlXG5cdFx0Ly8gZG9uJ3QgbmVlZCB0aGUgc2VnbWVudCBpdHNlbGYgaW4gdGhpcyBmdW5jdGlvbi4gU28gd2UgY2FuIHN1cHByZXNzXG5cdFx0Ly8gdGhlIHdhcm5pbmcgYWJvdXQgY29wbGFuYXIgdHJpYW5nbGVzLlxuXHRcdGlmICggdGhpcy5pbnRlcnNlY3RzVHJpYW5nbGUoIG90aGVyLCBsaW5lVGFyZ2V0LCB0cnVlICkgKSB7XG5cblx0XHRcdGlmICggdGFyZ2V0MSB8fCB0YXJnZXQyICkge1xuXG5cdFx0XHRcdGlmICggdGFyZ2V0MSApIGxpbmVUYXJnZXQuZ2V0Q2VudGVyKCB0YXJnZXQxICk7XG5cdFx0XHRcdGlmICggdGFyZ2V0MiApIGxpbmVUYXJnZXQuZ2V0Q2VudGVyKCB0YXJnZXQyICk7XG5cblx0XHRcdH1cblxuXHRcdFx0cmV0dXJuIDA7XG5cblx0XHR9XG5cblx0XHRsZXQgY2xvc2VzdERpc3RhbmNlU3EgPSBJbmZpbml0eTtcblxuXHRcdC8vIGNoZWNrIGFsbCBwb2ludCBkaXN0YW5jZXNcblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRsZXQgZGlzdDtcblx0XHRcdGNvbnN0IGZpZWxkID0gY29ybmVyRmllbGRzWyBpIF07XG5cdFx0XHRjb25zdCBvdGhlclZlYyA9IG90aGVyWyBmaWVsZCBdO1xuXHRcdFx0dGhpcy5jbG9zZXN0UG9pbnRUb1BvaW50KCBvdGhlclZlYywgcG9pbnQgKTtcblxuXHRcdFx0ZGlzdCA9IG90aGVyVmVjLmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludCApO1xuXG5cdFx0XHRpZiAoIGRpc3QgPCBjbG9zZXN0RGlzdGFuY2VTcSApIHtcblxuXHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3Q7XG5cdFx0XHRcdGlmICggdGFyZ2V0MSApIHRhcmdldDEuY29weSggcG9pbnQgKTtcblx0XHRcdFx0aWYgKCB0YXJnZXQyICkgdGFyZ2V0Mi5jb3B5KCBvdGhlclZlYyApO1xuXG5cdFx0XHR9XG5cblxuXHRcdFx0Y29uc3QgdGhpc1ZlYyA9IHRoaXNbIGZpZWxkIF07XG5cdFx0XHRvdGhlci5jbG9zZXN0UG9pbnRUb1BvaW50KCB0aGlzVmVjLCBwb2ludCApO1xuXG5cdFx0XHRkaXN0ID0gdGhpc1ZlYy5kaXN0YW5jZVRvU3F1YXJlZCggcG9pbnQgKTtcblxuXHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlU3EgPSBkaXN0O1xuXHRcdFx0XHRpZiAoIHRhcmdldDEgKSB0YXJnZXQxLmNvcHkoIHRoaXNWZWMgKTtcblx0XHRcdFx0aWYgKCB0YXJnZXQyICkgdGFyZ2V0Mi5jb3B5KCBwb2ludCApO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRjb25zdCBmMTEgPSBjb3JuZXJGaWVsZHNbIGkgXTtcblx0XHRcdGNvbnN0IGYxMiA9IGNvcm5lckZpZWxkc1sgKCBpICsgMSApICUgMyBdO1xuXHRcdFx0bGluZTEuc2V0KCB0aGlzWyBmMTEgXSwgdGhpc1sgZjEyIF0gKTtcblx0XHRcdGZvciAoIGxldCBpMiA9IDA7IGkyIDwgMzsgaTIgKysgKSB7XG5cblx0XHRcdFx0Y29uc3QgZjIxID0gY29ybmVyRmllbGRzWyBpMiBdO1xuXHRcdFx0XHRjb25zdCBmMjIgPSBjb3JuZXJGaWVsZHNbICggaTIgKyAxICkgJSAzIF07XG5cdFx0XHRcdGxpbmUyLnNldCggb3RoZXJbIGYyMSBdLCBvdGhlclsgZjIyIF0gKTtcblxuXHRcdFx0XHRjbG9zZXN0UG9pbnRzU2VnbWVudFRvU2VnbWVudCggbGluZTEsIGxpbmUyLCBwb2ludCwgcG9pbnQyICk7XG5cblx0XHRcdFx0Y29uc3QgZGlzdCA9IHBvaW50LmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludDIgKTtcblx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlU3EgKSB7XG5cblx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3Q7XG5cdFx0XHRcdFx0aWYgKCB0YXJnZXQxICkgdGFyZ2V0MS5jb3B5KCBwb2ludCApO1xuXHRcdFx0XHRcdGlmICggdGFyZ2V0MiApIHRhcmdldDIuY29weSggcG9pbnQyICk7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gTWF0aC5zcXJ0KCBjbG9zZXN0RGlzdGFuY2VTcSApO1xuXG5cdH07XG5cbn0gKSgpO1xuIiwgImltcG9ydCB7IFZlY3RvcjMsIFZlY3RvcjIsIFBsYW5lLCBMaW5lMyB9IGZyb20gJ3RocmVlJztcblxuZXhwb3J0IGNvbnN0IGNsb3Nlc3RQb2ludExpbmVUb0xpbmUgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHQvLyBodHRwczovL2dpdGh1Yi5jb20vanVqL01hdGhHZW9MaWIvYmxvYi9tYXN0ZXIvc3JjL0dlb21ldHJ5L0xpbmUuY3BwI0w1NlxuXHRjb25zdCBkaXIxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IGRpcjIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgdjAyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBjbG9zZXN0UG9pbnRMaW5lVG9MaW5lKCBsMSwgbDIsIHJlc3VsdCApIHtcblxuXHRcdGNvbnN0IHYwID0gbDEuc3RhcnQ7XG5cdFx0Y29uc3QgdjEwID0gZGlyMTtcblx0XHRjb25zdCB2MiA9IGwyLnN0YXJ0O1xuXHRcdGNvbnN0IHYzMiA9IGRpcjI7XG5cblx0XHR2MDIuc3ViVmVjdG9ycyggdjAsIHYyICk7XG5cdFx0ZGlyMS5zdWJWZWN0b3JzKCBsMS5lbmQsIGwxLnN0YXJ0ICk7XG5cdFx0ZGlyMi5zdWJWZWN0b3JzKCBsMi5lbmQsIGwyLnN0YXJ0ICk7XG5cblx0XHQvLyBmbG9hdCBkMDIzMiA9IHYwMi5Eb3QodjMyKTtcblx0XHRjb25zdCBkMDIzMiA9IHYwMi5kb3QoIHYzMiApO1xuXG5cdFx0Ly8gZmxvYXQgZDMyMTAgPSB2MzIuRG90KHYxMCk7XG5cdFx0Y29uc3QgZDMyMTAgPSB2MzIuZG90KCB2MTAgKTtcblxuXHRcdC8vIGZsb2F0IGQzMjMyID0gdjMyLkRvdCh2MzIpO1xuXHRcdGNvbnN0IGQzMjMyID0gdjMyLmRvdCggdjMyICk7XG5cblx0XHQvLyBmbG9hdCBkMDIxMCA9IHYwMi5Eb3QodjEwKTtcblx0XHRjb25zdCBkMDIxMCA9IHYwMi5kb3QoIHYxMCApO1xuXG5cdFx0Ly8gZmxvYXQgZDEwMTAgPSB2MTAuRG90KHYxMCk7XG5cdFx0Y29uc3QgZDEwMTAgPSB2MTAuZG90KCB2MTAgKTtcblxuXHRcdC8vIGZsb2F0IGRlbm9tID0gZDEwMTAqZDMyMzIgLSBkMzIxMCpkMzIxMDtcblx0XHRjb25zdCBkZW5vbSA9IGQxMDEwICogZDMyMzIgLSBkMzIxMCAqIGQzMjEwO1xuXG5cdFx0bGV0IGQsIGQyO1xuXHRcdGlmICggZGVub20gIT09IDAgKSB7XG5cblx0XHRcdGQgPSAoIGQwMjMyICogZDMyMTAgLSBkMDIxMCAqIGQzMjMyICkgLyBkZW5vbTtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdGQgPSAwO1xuXG5cdFx0fVxuXG5cdFx0ZDIgPSAoIGQwMjMyICsgZCAqIGQzMjEwICkgLyBkMzIzMjtcblxuXHRcdHJlc3VsdC54ID0gZDtcblx0XHRyZXN1bHQueSA9IGQyO1xuXG5cdH07XG5cbn0gKSgpO1xuXG5leHBvcnQgY29uc3QgY2xvc2VzdFBvaW50c1NlZ21lbnRUb1NlZ21lbnQgPSAoIGZ1bmN0aW9uICgpIHtcblxuXHQvLyBodHRwczovL2dpdGh1Yi5jb20vanVqL01hdGhHZW9MaWIvYmxvYi9tYXN0ZXIvc3JjL0dlb21ldHJ5L0xpbmVTZWdtZW50LmNwcCNMMTg3XG5cdGNvbnN0IHBhcmFtUmVzdWx0ID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IyKCk7XG5cdGNvbnN0IHRlbXAxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdGNvbnN0IHRlbXAyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cdHJldHVybiBmdW5jdGlvbiBjbG9zZXN0UG9pbnRzU2VnbWVudFRvU2VnbWVudCggbDEsIGwyLCB0YXJnZXQxLCB0YXJnZXQyICkge1xuXG5cdFx0Y2xvc2VzdFBvaW50TGluZVRvTGluZSggbDEsIGwyLCBwYXJhbVJlc3VsdCApO1xuXG5cdFx0bGV0IGQgPSBwYXJhbVJlc3VsdC54O1xuXHRcdGxldCBkMiA9IHBhcmFtUmVzdWx0Lnk7XG5cdFx0aWYgKCBkID49IDAgJiYgZCA8PSAxICYmIGQyID49IDAgJiYgZDIgPD0gMSApIHtcblxuXHRcdFx0bDEuYXQoIGQsIHRhcmdldDEgKTtcblx0XHRcdGwyLmF0KCBkMiwgdGFyZ2V0MiApO1xuXG5cdFx0XHRyZXR1cm47XG5cblx0XHR9IGVsc2UgaWYgKCBkID49IDAgJiYgZCA8PSAxICkge1xuXG5cdFx0XHQvLyBPbmx5IGQyIGlzIG91dCBvZiBib3VuZHMuXG5cdFx0XHRpZiAoIGQyIDwgMCApIHtcblxuXHRcdFx0XHRsMi5hdCggMCwgdGFyZ2V0MiApO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdGwyLmF0KCAxLCB0YXJnZXQyICk7XG5cblx0XHRcdH1cblxuXHRcdFx0bDEuY2xvc2VzdFBvaW50VG9Qb2ludCggdGFyZ2V0MiwgdHJ1ZSwgdGFyZ2V0MSApO1xuXHRcdFx0cmV0dXJuO1xuXG5cdFx0fSBlbHNlIGlmICggZDIgPj0gMCAmJiBkMiA8PSAxICkge1xuXG5cdFx0XHQvLyBPbmx5IGQgaXMgb3V0IG9mIGJvdW5kcy5cblx0XHRcdGlmICggZCA8IDAgKSB7XG5cblx0XHRcdFx0bDEuYXQoIDAsIHRhcmdldDEgKTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRsMS5hdCggMSwgdGFyZ2V0MSApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGwyLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHRhcmdldDEsIHRydWUsIHRhcmdldDIgKTtcblx0XHRcdHJldHVybjtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdC8vIEJvdGggdSBhbmQgdTIgYXJlIG91dCBvZiBib3VuZHMuXG5cdFx0XHRsZXQgcDtcblx0XHRcdGlmICggZCA8IDAgKSB7XG5cblx0XHRcdFx0cCA9IGwxLnN0YXJ0O1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHAgPSBsMS5lbmQ7XG5cblx0XHRcdH1cblxuXHRcdFx0bGV0IHAyO1xuXHRcdFx0aWYgKCBkMiA8IDAgKSB7XG5cblx0XHRcdFx0cDIgPSBsMi5zdGFydDtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRwMiA9IGwyLmVuZDtcblxuXHRcdFx0fVxuXG5cdFx0XHRjb25zdCBjbG9zZXN0UG9pbnQgPSB0ZW1wMTtcblx0XHRcdGNvbnN0IGNsb3Nlc3RQb2ludDIgPSB0ZW1wMjtcblx0XHRcdGwxLmNsb3Nlc3RQb2ludFRvUG9pbnQoIHAyLCB0cnVlLCB0ZW1wMSApO1xuXHRcdFx0bDIuY2xvc2VzdFBvaW50VG9Qb2ludCggcCwgdHJ1ZSwgdGVtcDIgKTtcblxuXHRcdFx0aWYgKCBjbG9zZXN0UG9pbnQuZGlzdGFuY2VUb1NxdWFyZWQoIHAyICkgPD0gY2xvc2VzdFBvaW50Mi5kaXN0YW5jZVRvU3F1YXJlZCggcCApICkge1xuXG5cdFx0XHRcdHRhcmdldDEuY29weSggY2xvc2VzdFBvaW50ICk7XG5cdFx0XHRcdHRhcmdldDIuY29weSggcDIgKTtcblx0XHRcdFx0cmV0dXJuO1xuXG5cdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdHRhcmdldDEuY29weSggcCApO1xuXHRcdFx0XHR0YXJnZXQyLmNvcHkoIGNsb3Nlc3RQb2ludDIgKTtcblx0XHRcdFx0cmV0dXJuO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0fTtcblxufSApKCk7XG5cblxuZXhwb3J0IGNvbnN0IHNwaGVyZUludGVyc2VjdFRyaWFuZ2xlID0gKCBmdW5jdGlvbiAoKSB7XG5cblx0Ly8gaHR0cHM6Ly9zdGFja292ZXJmbG93LmNvbS9xdWVzdGlvbnMvMzQwNDM5NTUvZGV0ZWN0LWNvbGxpc2lvbi1iZXR3ZWVuLXNwaGVyZS1hbmQtdHJpYW5nbGUtaW4tdGhyZWUtanNcblx0Y29uc3QgY2xvc2VzdFBvaW50VGVtcCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXHRjb25zdCBwcm9qZWN0ZWRQb2ludFRlbXAgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblx0Y29uc3QgcGxhbmVUZW1wID0gLyogQF9fUFVSRV9fICovIG5ldyBQbGFuZSgpO1xuXHRjb25zdCBsaW5lVGVtcCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTGluZTMoKTtcblx0cmV0dXJuIGZ1bmN0aW9uIHNwaGVyZUludGVyc2VjdFRyaWFuZ2xlKCBzcGhlcmUsIHRyaWFuZ2xlICkge1xuXG5cdFx0Y29uc3QgeyByYWRpdXMsIGNlbnRlciB9ID0gc3BoZXJlO1xuXHRcdGNvbnN0IHsgYSwgYiwgYyB9ID0gdHJpYW5nbGU7XG5cblx0XHQvLyBwaGFzZSAxXG5cdFx0bGluZVRlbXAuc3RhcnQgPSBhO1xuXHRcdGxpbmVUZW1wLmVuZCA9IGI7XG5cdFx0Y29uc3QgY2xvc2VzdFBvaW50MSA9IGxpbmVUZW1wLmNsb3Nlc3RQb2ludFRvUG9pbnQoIGNlbnRlciwgdHJ1ZSwgY2xvc2VzdFBvaW50VGVtcCApO1xuXHRcdGlmICggY2xvc2VzdFBvaW50MS5kaXN0YW5jZVRvKCBjZW50ZXIgKSA8PSByYWRpdXMgKSByZXR1cm4gdHJ1ZTtcblxuXHRcdGxpbmVUZW1wLnN0YXJ0ID0gYTtcblx0XHRsaW5lVGVtcC5lbmQgPSBjO1xuXHRcdGNvbnN0IGNsb3Nlc3RQb2ludDIgPSBsaW5lVGVtcC5jbG9zZXN0UG9pbnRUb1BvaW50KCBjZW50ZXIsIHRydWUsIGNsb3Nlc3RQb2ludFRlbXAgKTtcblx0XHRpZiAoIGNsb3Nlc3RQb2ludDIuZGlzdGFuY2VUbyggY2VudGVyICkgPD0gcmFkaXVzICkgcmV0dXJuIHRydWU7XG5cblx0XHRsaW5lVGVtcC5zdGFydCA9IGI7XG5cdFx0bGluZVRlbXAuZW5kID0gYztcblx0XHRjb25zdCBjbG9zZXN0UG9pbnQzID0gbGluZVRlbXAuY2xvc2VzdFBvaW50VG9Qb2ludCggY2VudGVyLCB0cnVlLCBjbG9zZXN0UG9pbnRUZW1wICk7XG5cdFx0aWYgKCBjbG9zZXN0UG9pbnQzLmRpc3RhbmNlVG8oIGNlbnRlciApIDw9IHJhZGl1cyApIHJldHVybiB0cnVlO1xuXG5cdFx0Ly8gcGhhc2UgMlxuXHRcdGNvbnN0IHBsYW5lID0gdHJpYW5nbGUuZ2V0UGxhbmUoIHBsYW5lVGVtcCApO1xuXHRcdGNvbnN0IGRwID0gTWF0aC5hYnMoIHBsYW5lLmRpc3RhbmNlVG9Qb2ludCggY2VudGVyICkgKTtcblx0XHRpZiAoIGRwIDw9IHJhZGl1cyApIHtcblxuXHRcdFx0Y29uc3QgcHAgPSBwbGFuZS5wcm9qZWN0UG9pbnQoIGNlbnRlciwgcHJvamVjdGVkUG9pbnRUZW1wICk7XG5cdFx0XHRjb25zdCBjcCA9IHRyaWFuZ2xlLmNvbnRhaW5zUG9pbnQoIHBwICk7XG5cdFx0XHRpZiAoIGNwICkgcmV0dXJuIHRydWU7XG5cblx0XHR9XG5cblx0XHRyZXR1cm4gZmFsc2U7XG5cblx0fTtcblxufSApKCk7XG4iLCAiaW1wb3J0IHsgRXh0ZW5kZWRUcmlhbmdsZSB9IGZyb20gJy4uL21hdGgvRXh0ZW5kZWRUcmlhbmdsZS5qcyc7XG5pbXBvcnQgeyBQcmltaXRpdmVQb29sIH0gZnJvbSAnLi9QcmltaXRpdmVQb29sLmpzJztcblxuY2xhc3MgRXh0ZW5kZWRUcmlhbmdsZVBvb2xCYXNlIGV4dGVuZHMgUHJpbWl0aXZlUG9vbCB7XG5cblx0Y29uc3RydWN0b3IoKSB7XG5cblx0XHRzdXBlciggKCkgPT4gbmV3IEV4dGVuZGVkVHJpYW5nbGUoKSApO1xuXG5cdH1cblxufVxuXG5leHBvcnQgY29uc3QgRXh0ZW5kZWRUcmlhbmdsZVBvb2wgPSAvKiBAX19QVVJFX18gKi8gbmV3IEV4dGVuZGVkVHJpYW5nbGVQb29sQmFzZSgpO1xuIiwgImltcG9ydCB7IFZlY3RvcjMgfSBmcm9tICd0aHJlZSc7XG5cbmNvbnN0IHRlbXAgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXAxID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cbmV4cG9ydCBmdW5jdGlvbiBjbG9zZXN0UG9pbnRUb1BvaW50KFxuXHRidmgsXG5cdHBvaW50LFxuXHR0YXJnZXQgPSB7IH0sXG5cdG1pblRocmVzaG9sZCA9IDAsXG5cdG1heFRocmVzaG9sZCA9IEluZmluaXR5LFxuKSB7XG5cblx0Ly8gZWFybHkgb3V0IGlmIHVuZGVyIG1pblRocmVzaG9sZFxuXHQvLyBza2lwIGNoZWNraW5nIGlmIG92ZXIgbWF4VGhyZXNob2xkXG5cdC8vIHNldCBtaW5UaHJlc2hvbGQgPSBtYXhUaHJlc2hvbGQgdG8gcXVpY2tseSBjaGVjayBpZiBhIHBvaW50IGlzIHdpdGhpbiBhIHRocmVzaG9sZFxuXHQvLyByZXR1cm5zIEluZmluaXR5IGlmIG5vIHZhbHVlIGZvdW5kXG5cdGNvbnN0IG1pblRocmVzaG9sZFNxID0gbWluVGhyZXNob2xkICogbWluVGhyZXNob2xkO1xuXHRjb25zdCBtYXhUaHJlc2hvbGRTcSA9IG1heFRocmVzaG9sZCAqIG1heFRocmVzaG9sZDtcblx0bGV0IGNsb3Nlc3REaXN0YW5jZVNxID0gSW5maW5pdHk7XG5cdGxldCBjbG9zZXN0RGlzdGFuY2VUcmlJbmRleCA9IG51bGw7XG5cdGJ2aC5zaGFwZWNhc3QoXG5cblx0XHR7XG5cblx0XHRcdGJvdW5kc1RyYXZlcnNlT3JkZXI6IGJveCA9PiB7XG5cblx0XHRcdFx0dGVtcC5jb3B5KCBwb2ludCApLmNsYW1wKCBib3gubWluLCBib3gubWF4ICk7XG5cdFx0XHRcdHJldHVybiB0ZW1wLmRpc3RhbmNlVG9TcXVhcmVkKCBwb2ludCApO1xuXG5cdFx0XHR9LFxuXG5cdFx0XHRpbnRlcnNlY3RzQm91bmRzOiAoIGJveCwgaXNMZWFmLCBzY29yZSApID0+IHtcblxuXHRcdFx0XHRyZXR1cm4gc2NvcmUgPCBjbG9zZXN0RGlzdGFuY2VTcSAmJiBzY29yZSA8IG1heFRocmVzaG9sZFNxO1xuXG5cdFx0XHR9LFxuXG5cdFx0XHRpbnRlcnNlY3RzVHJpYW5nbGU6ICggdHJpLCB0cmlJbmRleCApID0+IHtcblxuXHRcdFx0XHR0cmkuY2xvc2VzdFBvaW50VG9Qb2ludCggcG9pbnQsIHRlbXAgKTtcblx0XHRcdFx0Y29uc3QgZGlzdFNxID0gcG9pbnQuZGlzdGFuY2VUb1NxdWFyZWQoIHRlbXAgKTtcblx0XHRcdFx0aWYgKCBkaXN0U3EgPCBjbG9zZXN0RGlzdGFuY2VTcSApIHtcblxuXHRcdFx0XHRcdHRlbXAxLmNvcHkoIHRlbXAgKTtcblx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VTcSA9IGRpc3RTcTtcblx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VUcmlJbmRleCA9IHRyaUluZGV4O1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0XHRpZiAoIGRpc3RTcSA8IG1pblRocmVzaG9sZFNxICkge1xuXG5cdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH0sXG5cblx0XHR9XG5cblx0KTtcblxuXHRpZiAoIGNsb3Nlc3REaXN0YW5jZVNxID09PSBJbmZpbml0eSApIHJldHVybiBudWxsO1xuXG5cdGNvbnN0IGNsb3Nlc3REaXN0YW5jZSA9IE1hdGguc3FydCggY2xvc2VzdERpc3RhbmNlU3EgKTtcblxuXHRpZiAoICEgdGFyZ2V0LnBvaW50ICkgdGFyZ2V0LnBvaW50ID0gdGVtcDEuY2xvbmUoKTtcblx0ZWxzZSB0YXJnZXQucG9pbnQuY29weSggdGVtcDEgKTtcblx0dGFyZ2V0LmRpc3RhbmNlID0gY2xvc2VzdERpc3RhbmNlLFxuXHR0YXJnZXQuZmFjZUluZGV4ID0gY2xvc2VzdERpc3RhbmNlVHJpSW5kZXg7XG5cblx0cmV0dXJuIHRhcmdldDtcblxufVxuIiwgImltcG9ydCB7IFZlY3RvcjMsIFZlY3RvcjIsIFRyaWFuZ2xlLCBEb3VibGVTaWRlLCBCYWNrU2lkZSwgUkVWSVNJT04gfSBmcm9tICd0aHJlZSc7XG5cbmNvbnN0IElTX0dUX1JFVklTSU9OXzE2OSA9IHBhcnNlSW50KCBSRVZJU0lPTiApID49IDE2OTtcbmNvbnN0IElTX0xUX1JFVklTSU9OXzE2MSA9IHBhcnNlSW50KCBSRVZJU0lPTiApIDw9IDE2MTtcblxuLy8gUmlwcGVkIGFuZCBtb2RpZmllZCBGcm9tIFRIUkVFLmpzIE1lc2ggcmF5Y2FzdFxuLy8gaHR0cHM6Ly9naXRodWIuY29tL21yZG9vYi90aHJlZS5qcy9ibG9iLzBhYTg3Yzk5OWZlNjFlMjE2YzExMzNmYmE3YTk1NzcyYjUwM2VkZGYvc3JjL29iamVjdHMvTWVzaC5qcyNMMTE1XG5jb25zdCBfdkEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IF92QiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgX3ZDID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5cbmNvbnN0IF91dkEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcbmNvbnN0IF91dkIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcbmNvbnN0IF91dkMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcblxuY29uc3QgX25vcm1hbEEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IF9ub3JtYWxCID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCBfbm9ybWFsQyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXG5jb25zdCBfaW50ZXJzZWN0aW9uUG9pbnQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmZ1bmN0aW9uIGNoZWNrSW50ZXJzZWN0aW9uKCByYXksIHBBLCBwQiwgcEMsIHBvaW50LCBzaWRlLCBuZWFyLCBmYXIgKSB7XG5cblx0bGV0IGludGVyc2VjdDtcblx0aWYgKCBzaWRlID09PSBCYWNrU2lkZSApIHtcblxuXHRcdGludGVyc2VjdCA9IHJheS5pbnRlcnNlY3RUcmlhbmdsZSggcEMsIHBCLCBwQSwgdHJ1ZSwgcG9pbnQgKTtcblxuXHR9IGVsc2Uge1xuXG5cdFx0aW50ZXJzZWN0ID0gcmF5LmludGVyc2VjdFRyaWFuZ2xlKCBwQSwgcEIsIHBDLCBzaWRlICE9PSBEb3VibGVTaWRlLCBwb2ludCApO1xuXG5cdH1cblxuXHRpZiAoIGludGVyc2VjdCA9PT0gbnVsbCApIHJldHVybiBudWxsO1xuXG5cdGNvbnN0IGRpc3RhbmNlID0gcmF5Lm9yaWdpbi5kaXN0YW5jZVRvKCBwb2ludCApO1xuXG5cdGlmICggZGlzdGFuY2UgPCBuZWFyIHx8IGRpc3RhbmNlID4gZmFyICkgcmV0dXJuIG51bGw7XG5cblx0cmV0dXJuIHtcblxuXHRcdGRpc3RhbmNlOiBkaXN0YW5jZSxcblx0XHRwb2ludDogcG9pbnQuY2xvbmUoKSxcblxuXHR9O1xuXG59XG5cbmZ1bmN0aW9uIGNoZWNrQnVmZmVyR2VvbWV0cnlJbnRlcnNlY3Rpb24oIHJheSwgcG9zaXRpb24sIG5vcm1hbCwgdXYsIHV2MSwgYSwgYiwgYywgc2lkZSwgbmVhciwgZmFyICkge1xuXG5cdF92QS5mcm9tQnVmZmVyQXR0cmlidXRlKCBwb3NpdGlvbiwgYSApO1xuXHRfdkIuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggcG9zaXRpb24sIGIgKTtcblx0X3ZDLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHBvc2l0aW9uLCBjICk7XG5cblx0Y29uc3QgaW50ZXJzZWN0aW9uID0gY2hlY2tJbnRlcnNlY3Rpb24oIHJheSwgX3ZBLCBfdkIsIF92QywgX2ludGVyc2VjdGlvblBvaW50LCBzaWRlLCBuZWFyLCBmYXIgKTtcblxuXHRpZiAoIGludGVyc2VjdGlvbiApIHtcblxuXHRcdGlmICggdXYgKSB7XG5cblx0XHRcdF91dkEuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXYsIGEgKTtcblx0XHRcdF91dkIuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXYsIGIgKTtcblx0XHRcdF91dkMuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXYsIGMgKTtcblxuXHRcdFx0aW50ZXJzZWN0aW9uLnV2ID0gbmV3IFZlY3RvcjIoKTtcblx0XHRcdGNvbnN0IHJlcyA9IFRyaWFuZ2xlLmdldEludGVycG9sYXRpb24oIF9pbnRlcnNlY3Rpb25Qb2ludCwgX3ZBLCBfdkIsIF92QywgX3V2QSwgX3V2QiwgX3V2QywgaW50ZXJzZWN0aW9uLnV2ICk7XG5cdFx0XHRpZiAoICEgSVNfR1RfUkVWSVNJT05fMTY5ICkge1xuXG5cdFx0XHRcdGludGVyc2VjdGlvbi51diA9IHJlcztcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0aWYgKCB1djEgKSB7XG5cblx0XHRcdF91dkEuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXYxLCBhICk7XG5cdFx0XHRfdXZCLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2MSwgYiApO1xuXHRcdFx0X3V2Qy5mcm9tQnVmZmVyQXR0cmlidXRlKCB1djEsIGMgKTtcblxuXHRcdFx0aW50ZXJzZWN0aW9uLnV2MSA9IG5ldyBWZWN0b3IyKCk7XG5cdFx0XHRjb25zdCByZXMgPSBUcmlhbmdsZS5nZXRJbnRlcnBvbGF0aW9uKCBfaW50ZXJzZWN0aW9uUG9pbnQsIF92QSwgX3ZCLCBfdkMsIF91dkEsIF91dkIsIF91dkMsIGludGVyc2VjdGlvbi51djEgKTtcblx0XHRcdGlmICggISBJU19HVF9SRVZJU0lPTl8xNjkgKSB7XG5cblx0XHRcdFx0aW50ZXJzZWN0aW9uLnV2MSA9IHJlcztcblxuXHRcdFx0fVxuXG5cdFx0XHRpZiAoIElTX0xUX1JFVklTSU9OXzE2MSApIHtcblxuXHRcdFx0XHRpbnRlcnNlY3Rpb24udXYyID0gaW50ZXJzZWN0aW9uLnV2MTtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdFx0aWYgKCBub3JtYWwgKSB7XG5cblx0XHRcdF9ub3JtYWxBLmZyb21CdWZmZXJBdHRyaWJ1dGUoIG5vcm1hbCwgYSApO1xuXHRcdFx0X25vcm1hbEIuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggbm9ybWFsLCBiICk7XG5cdFx0XHRfbm9ybWFsQy5mcm9tQnVmZmVyQXR0cmlidXRlKCBub3JtYWwsIGMgKTtcblxuXHRcdFx0aW50ZXJzZWN0aW9uLm5vcm1hbCA9IG5ldyBWZWN0b3IzKCk7XG5cdFx0XHRjb25zdCByZXMgPSBUcmlhbmdsZS5nZXRJbnRlcnBvbGF0aW9uKCBfaW50ZXJzZWN0aW9uUG9pbnQsIF92QSwgX3ZCLCBfdkMsIF9ub3JtYWxBLCBfbm9ybWFsQiwgX25vcm1hbEMsIGludGVyc2VjdGlvbi5ub3JtYWwgKTtcblx0XHRcdGlmICggaW50ZXJzZWN0aW9uLm5vcm1hbC5kb3QoIHJheS5kaXJlY3Rpb24gKSA+IDAgKSB7XG5cblx0XHRcdFx0aW50ZXJzZWN0aW9uLm5vcm1hbC5tdWx0aXBseVNjYWxhciggLSAxICk7XG5cblx0XHRcdH1cblxuXHRcdFx0aWYgKCAhIElTX0dUX1JFVklTSU9OXzE2OSApIHtcblxuXHRcdFx0XHRpbnRlcnNlY3Rpb24ubm9ybWFsID0gcmVzO1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHRjb25zdCBmYWNlID0ge1xuXHRcdFx0YTogYSxcblx0XHRcdGI6IGIsXG5cdFx0XHRjOiBjLFxuXHRcdFx0bm9ybWFsOiBuZXcgVmVjdG9yMygpLFxuXHRcdFx0bWF0ZXJpYWxJbmRleDogMFxuXHRcdH07XG5cblx0XHRUcmlhbmdsZS5nZXROb3JtYWwoIF92QSwgX3ZCLCBfdkMsIGZhY2Uubm9ybWFsICk7XG5cblx0XHRpbnRlcnNlY3Rpb24uZmFjZSA9IGZhY2U7XG5cdFx0aW50ZXJzZWN0aW9uLmZhY2VJbmRleCA9IGE7XG5cblx0XHRpZiAoIElTX0dUX1JFVklTSU9OXzE2OSApIHtcblxuXHRcdFx0Y29uc3QgYmFyeWNvb3JkID0gbmV3IFZlY3RvcjMoKTtcblx0XHRcdFRyaWFuZ2xlLmdldEJhcnljb29yZCggX2ludGVyc2VjdGlvblBvaW50LCBfdkEsIF92QiwgX3ZDLCBiYXJ5Y29vcmQgKTtcblxuXHRcdFx0aW50ZXJzZWN0aW9uLmJhcnljb29yZCA9IGJhcnljb29yZDtcblxuXHRcdH1cblxuXHR9XG5cblx0cmV0dXJuIGludGVyc2VjdGlvbjtcblxufVxuXG5mdW5jdGlvbiBnZXRTaWRlKCBtYXRlcmlhbE9yU2lkZSApIHtcblxuXHRyZXR1cm4gbWF0ZXJpYWxPclNpZGUgJiYgbWF0ZXJpYWxPclNpZGUuaXNNYXRlcmlhbCA/IG1hdGVyaWFsT3JTaWRlLnNpZGUgOiBtYXRlcmlhbE9yU2lkZTtcblxufVxuXG4vLyBodHRwczovL2dpdGh1Yi5jb20vbXJkb29iL3RocmVlLmpzL2Jsb2IvMGFhODdjOTk5ZmU2MWUyMTZjMTEzM2ZiYTdhOTU3NzJiNTAzZWRkZi9zcmMvb2JqZWN0cy9NZXNoLmpzI0wyNThcbmV4cG9ydCBmdW5jdGlvbiBpbnRlcnNlY3RUcmkoIGdlb21ldHJ5LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCB0cmksIGludGVyc2VjdGlvbnMsIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB0cmlPZmZzZXQgPSB0cmkgKiAzO1xuXHRsZXQgYSA9IHRyaU9mZnNldCArIDA7XG5cdGxldCBiID0gdHJpT2Zmc2V0ICsgMTtcblx0bGV0IGMgPSB0cmlPZmZzZXQgKyAyO1xuXG5cdGNvbnN0IHsgaW5kZXgsIGdyb3VwcyB9ID0gZ2VvbWV0cnk7XG5cdGlmICggZ2VvbWV0cnkuaW5kZXggKSB7XG5cblx0XHRhID0gaW5kZXguZ2V0WCggYSApO1xuXHRcdGIgPSBpbmRleC5nZXRYKCBiICk7XG5cdFx0YyA9IGluZGV4LmdldFgoIGMgKTtcblxuXHR9XG5cblx0Y29uc3QgeyBwb3NpdGlvbiwgbm9ybWFsLCB1diwgdXYxIH0gPSBnZW9tZXRyeS5hdHRyaWJ1dGVzO1xuXHRpZiAoIEFycmF5LmlzQXJyYXkoIG1hdGVyaWFsT3JTaWRlICkgKSB7XG5cblx0XHQvLyBjaGVjayB3aGljaCBncm91cHMgYSB0cmlhbmdsZSBpcyBwcmVzZW50IGluIGFuZCBydW4gdGhlIGludGVyc2VjdGlvbnNcblx0XHQvLyBUT0RPOiB3ZSBzaG91bGRuJ3QgbmVlZCB0byBydW4gYW5kIGludGVyc2VjdGlvbiB0ZXN0IG11bHRpcGxlIHRpbWVzXG5cdFx0Y29uc3QgZmlyc3RJbmRleCA9IHRyaSAqIDM7XG5cdFx0Zm9yICggbGV0IGkgPSAwLCBsID0gZ3JvdXBzLmxlbmd0aDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdGNvbnN0IHsgc3RhcnQsIGNvdW50LCBtYXRlcmlhbEluZGV4IH0gPSBncm91cHNbIGkgXTtcblx0XHRcdGlmICggZmlyc3RJbmRleCA+PSBzdGFydCAmJiBmaXJzdEluZGV4IDwgc3RhcnQgKyBjb3VudCApIHtcblxuXHRcdFx0XHRjb25zdCBzaWRlID0gZ2V0U2lkZSggbWF0ZXJpYWxPclNpZGVbIG1hdGVyaWFsSW5kZXggXSApO1xuXHRcdFx0XHRjb25zdCBpbnRlcnNlY3Rpb24gPSBjaGVja0J1ZmZlckdlb21ldHJ5SW50ZXJzZWN0aW9uKCByYXksIHBvc2l0aW9uLCBub3JtYWwsIHV2LCB1djEsIGEsIGIsIGMsIHNpZGUsIG5lYXIsIGZhciApO1xuXHRcdFx0XHRpZiAoIGludGVyc2VjdGlvbiApIHtcblxuXHRcdFx0XHRcdGludGVyc2VjdGlvbi5mYWNlSW5kZXggPSB0cmk7XG5cdFx0XHRcdFx0aW50ZXJzZWN0aW9uLmZhY2UubWF0ZXJpYWxJbmRleCA9IG1hdGVyaWFsSW5kZXg7XG5cblx0XHRcdFx0XHRpZiAoIGludGVyc2VjdGlvbnMgKSB7XG5cblx0XHRcdFx0XHRcdGludGVyc2VjdGlvbnMucHVzaCggaW50ZXJzZWN0aW9uICk7XG5cblx0XHRcdFx0XHR9IGVsc2Uge1xuXG5cdFx0XHRcdFx0XHRyZXR1cm4gaW50ZXJzZWN0aW9uO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH0gZWxzZSB7XG5cblx0XHQvLyBydW4gdGhlIGludGVyc2VjdGlvbiBmb3IgdGhlIHNpbmdsZSBtYXRlcmlhbFxuXHRcdGNvbnN0IHNpZGUgPSBnZXRTaWRlKCBtYXRlcmlhbE9yU2lkZSApO1xuXHRcdGNvbnN0IGludGVyc2VjdGlvbiA9IGNoZWNrQnVmZmVyR2VvbWV0cnlJbnRlcnNlY3Rpb24oIHJheSwgcG9zaXRpb24sIG5vcm1hbCwgdXYsIHV2MSwgYSwgYiwgYywgc2lkZSwgbmVhciwgZmFyICk7XG5cdFx0aWYgKCBpbnRlcnNlY3Rpb24gKSB7XG5cblx0XHRcdGludGVyc2VjdGlvbi5mYWNlSW5kZXggPSB0cmk7XG5cdFx0XHRpbnRlcnNlY3Rpb24uZmFjZS5tYXRlcmlhbEluZGV4ID0gMDtcblxuXHRcdFx0aWYgKCBpbnRlcnNlY3Rpb25zICkge1xuXG5cdFx0XHRcdGludGVyc2VjdGlvbnMucHVzaCggaW50ZXJzZWN0aW9uICk7XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0cmV0dXJuIGludGVyc2VjdGlvbjtcblxuXHRcdFx0fVxuXG5cdFx0fVxuXG5cdH1cblxuXHRyZXR1cm4gbnVsbDtcblxufVxuIiwgIi8qKiBAaW1wb3J0IHsgQnVmZmVyR2VvbWV0cnkgfSBmcm9tICd0aHJlZScgKi9cbmltcG9ydCB7IFZlY3RvcjIsIFZlY3RvcjMsIFRyaWFuZ2xlIH0gZnJvbSAndGhyZWUnO1xuXG4vLyBzZXRzIHRoZSB2ZXJ0aWNlcyBvZiB0cmlhbmdsZSBgdHJpYCB3aXRoIHRoZSAzIHZlcnRpY2VzIGFmdGVyIGlcbmV4cG9ydCBmdW5jdGlvbiBzZXRUcmlhbmdsZSggdHJpLCBpLCBpbmRleCwgcG9zICkge1xuXG5cdGNvbnN0IHRhID0gdHJpLmE7XG5cdGNvbnN0IHRiID0gdHJpLmI7XG5cdGNvbnN0IHRjID0gdHJpLmM7XG5cblx0bGV0IGkwID0gaTtcblx0bGV0IGkxID0gaSArIDE7XG5cdGxldCBpMiA9IGkgKyAyO1xuXHRpZiAoIGluZGV4ICkge1xuXG5cdFx0aTAgPSBpbmRleC5nZXRYKCBpMCApO1xuXHRcdGkxID0gaW5kZXguZ2V0WCggaTEgKTtcblx0XHRpMiA9IGluZGV4LmdldFgoIGkyICk7XG5cblx0fVxuXG5cdHRhLnggPSBwb3MuZ2V0WCggaTAgKTtcblx0dGEueSA9IHBvcy5nZXRZKCBpMCApO1xuXHR0YS56ID0gcG9zLmdldFooIGkwICk7XG5cblx0dGIueCA9IHBvcy5nZXRYKCBpMSApO1xuXHR0Yi55ID0gcG9zLmdldFkoIGkxICk7XG5cdHRiLnogPSBwb3MuZ2V0WiggaTEgKTtcblxuXHR0Yy54ID0gcG9zLmdldFgoIGkyICk7XG5cdHRjLnkgPSBwb3MuZ2V0WSggaTIgKTtcblx0dGMueiA9IHBvcy5nZXRaKCBpMiApO1xuXG59XG5cbmNvbnN0IHRlbXBWMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgdGVtcFYyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wVjMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXBVVjEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcbmNvbnN0IHRlbXBVVjIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcbmNvbnN0IHRlbXBVVjMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjIoKTtcblxuLyoqXG4gKiBAdHlwZWRlZiB7T2JqZWN0fSBIaXRUcmlhbmdsZUluZm9cbiAqIEBwcm9wZXJ0eSB7eyBhOiBudW1iZXIsIGI6IG51bWJlciwgYzogbnVtYmVyLCBtYXRlcmlhbEluZGV4OiBudW1iZXIsIG5vcm1hbDogVmVjdG9yMyB9fSBmYWNlXG4gKiAgIFRyaWFuZ2xlIHZlcnRleCBpbmRpY2VzLCBtYXRlcmlhbCBpbmRleCwgYW5kIGZhY2Ugbm9ybWFsLlxuICogQHByb3BlcnR5IHtWZWN0b3IyfG51bGx9IHV2IC0gVVYgY29vcmRpbmF0ZXMgYXQgdGhlIGhpdCBwb2ludCwgb3IgYG51bGxgIGlmIG5vIFVWIGF0dHJpYnV0ZSBpcyBwcmVzZW50LlxuICogQHByb3BlcnR5IHtWZWN0b3IzfSBiYXJ5Y29vcmQgLSBCYXJ5Y2VudHJpYyBjb29yZGluYXRlcyBvZiB0aGUgaGl0IHBvaW50IHdpdGhpbiB0aGUgdHJpYW5nbGUuXG4gKi9cblxuLyoqXG4gKiBDb21wdXRlcyBoaXQtcG9pbnQgaW5mb3JtYXRpb24gZm9yIGEgcG9pbnQgb24gYSB0cmlhbmdsZSB3aXRoaW4gYSBgQnVmZmVyR2VvbWV0cnlgLiBSZXR1cm5zXG4gKiB0aGUgZmFjZSB2ZXJ0ZXggaW5kaWNlcywgZmFjZSBub3JtYWwsIG1hdGVyaWFsIGluZGV4LCBVViBjb29yZGluYXRlcywgYW5kIGJhcnljZW50cmljIGNvb3JkaW5hdGVzLlxuICogVXNlZnVsIGZvciByZXRyaWV2aW5nIGRldGFpbGVkIGhpdCBkYXRhIGFmdGVyIGEgY2FsbCB0byBgTWVzaEJWSC5jbG9zZXN0UG9pbnRUb1BvaW50YCBvclxuICogYE1lc2hCVkguY2xvc2VzdFBvaW50VG9HZW9tZXRyeWAuXG4gKlxuICogQHNlY3Rpb24gRnVuY3Rpb25zXG4gKiBAcGFyYW0ge1ZlY3RvcjN9IHBvaW50IC0gVGhlIHBvaW50IG9uIHRoZSB0cmlhbmdsZSBzdXJmYWNlIChpbiB0aGUgZ2VvbWV0cnkncyBsb2NhbCBzcGFjZSkuXG4gKiBAcGFyYW0ge0J1ZmZlckdlb21ldHJ5fSBnZW9tZXRyeSAtIFRoZSBnZW9tZXRyeSBjb250YWluaW5nIHRoZSB0cmlhbmdsZS5cbiAqIEBwYXJhbSB7bnVtYmVyfSB0cmlhbmdsZUluZGV4IC0gVGhlIGluZGV4IG9mIHRoZSB0cmlhbmdsZSB3aXRoaW4gdGhlIGdlb21ldHJ5LlxuICogQHBhcmFtIHtIaXRUcmlhbmdsZUluZm99IFt0YXJnZXRdIC0gT3B0aW9uYWwgb2JqZWN0IHRvIHdyaXRlIHJlc3VsdHMgaW50by4gUmV1c2VzIGV4aXN0aW5nXG4gKiAgIGBmYWNlYCwgYHV2YCwgYW5kIGBiYXJ5Y29vcmRgIHN1Yi1vYmplY3RzIGlmIHByZXNlbnQuXG4gKiBAcmV0dXJucyB7SGl0VHJpYW5nbGVJbmZvfVxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0VHJpYW5nbGVIaXRQb2ludEluZm8oIHBvaW50LCBnZW9tZXRyeSwgdHJpYW5nbGVJbmRleCwgdGFyZ2V0ICkge1xuXG5cdGNvbnN0IGluZGljZXMgPSBnZW9tZXRyeS5nZXRJbmRleCgpLmFycmF5O1xuXHRjb25zdCBwb3NpdGlvbnMgPSBnZW9tZXRyeS5nZXRBdHRyaWJ1dGUoICdwb3NpdGlvbicgKTtcblx0Y29uc3QgdXZzID0gZ2VvbWV0cnkuZ2V0QXR0cmlidXRlKCAndXYnICk7XG5cblx0Y29uc3QgYSA9IGluZGljZXNbIHRyaWFuZ2xlSW5kZXggKiAzIF07XG5cdGNvbnN0IGIgPSBpbmRpY2VzWyB0cmlhbmdsZUluZGV4ICogMyArIDEgXTtcblx0Y29uc3QgYyA9IGluZGljZXNbIHRyaWFuZ2xlSW5kZXggKiAzICsgMiBdO1xuXG5cdHRlbXBWMS5mcm9tQnVmZmVyQXR0cmlidXRlKCBwb3NpdGlvbnMsIGEgKTtcblx0dGVtcFYyLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHBvc2l0aW9ucywgYiApO1xuXHR0ZW1wVjMuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggcG9zaXRpb25zLCBjICk7XG5cblx0Ly8gZmluZCB0aGUgYXNzb2NpYXRlZCBtYXRlcmlhbCBpbmRleFxuXHRsZXQgbWF0ZXJpYWxJbmRleCA9IDA7XG5cdGNvbnN0IGdyb3VwcyA9IGdlb21ldHJ5Lmdyb3Vwcztcblx0Y29uc3QgZmlyc3RWZXJ0ZXhJbmRleCA9IHRyaWFuZ2xlSW5kZXggKiAzO1xuXHRmb3IgKCBsZXQgaSA9IDAsIGwgPSBncm91cHMubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdGNvbnN0IGdyb3VwID0gZ3JvdXBzWyBpIF07XG5cdFx0Y29uc3QgeyBzdGFydCwgY291bnQgfSA9IGdyb3VwO1xuXHRcdGlmICggZmlyc3RWZXJ0ZXhJbmRleCA+PSBzdGFydCAmJiBmaXJzdFZlcnRleEluZGV4IDwgc3RhcnQgKyBjb3VudCApIHtcblxuXHRcdFx0bWF0ZXJpYWxJbmRleCA9IGdyb3VwLm1hdGVyaWFsSW5kZXg7XG5cdFx0XHRicmVhaztcblxuXHRcdH1cblxuXHR9XG5cblx0Ly8gZXh0cmFjdCBiYXJ5Y29vcmRcblx0Y29uc3QgYmFyeWNvb3JkID0gdGFyZ2V0ICYmIHRhcmdldC5iYXJ5Y29vcmQgPyB0YXJnZXQuYmFyeWNvb3JkIDogbmV3IFZlY3RvcjMoKTtcblx0VHJpYW5nbGUuZ2V0QmFyeWNvb3JkKCBwb2ludCwgdGVtcFYxLCB0ZW1wVjIsIHRlbXBWMywgYmFyeWNvb3JkICk7XG5cblx0Ly8gZXh0cmFjdCB1dnNcblx0bGV0IHV2ID0gbnVsbDtcblx0aWYgKCB1dnMgKSB7XG5cblx0XHR0ZW1wVVYxLmZyb21CdWZmZXJBdHRyaWJ1dGUoIHV2cywgYSApO1xuXHRcdHRlbXBVVjIuZnJvbUJ1ZmZlckF0dHJpYnV0ZSggdXZzLCBiICk7XG5cdFx0dGVtcFVWMy5mcm9tQnVmZmVyQXR0cmlidXRlKCB1dnMsIGMgKTtcblxuXHRcdGlmICggdGFyZ2V0ICYmIHRhcmdldC51diApIHV2ID0gdGFyZ2V0LnV2O1xuXHRcdGVsc2UgdXYgPSBuZXcgVmVjdG9yMigpO1xuXG5cdFx0VHJpYW5nbGUuZ2V0SW50ZXJwb2xhdGlvbiggcG9pbnQsIHRlbXBWMSwgdGVtcFYyLCB0ZW1wVjMsIHRlbXBVVjEsIHRlbXBVVjIsIHRlbXBVVjMsIHV2ICk7XG5cblx0fVxuXG5cdC8vIGFkanVzdCB0aGUgcHJvdmlkZWQgdGFyZ2V0IG9yIGNyZWF0ZSBhIG5ldyBvbmVcblx0aWYgKCB0YXJnZXQgKSB7XG5cblx0XHRpZiAoICEgdGFyZ2V0LmZhY2UgKSB0YXJnZXQuZmFjZSA9IHsgfTtcblx0XHR0YXJnZXQuZmFjZS5hID0gYTtcblx0XHR0YXJnZXQuZmFjZS5iID0gYjtcblx0XHR0YXJnZXQuZmFjZS5jID0gYztcblx0XHR0YXJnZXQuZmFjZS5tYXRlcmlhbEluZGV4ID0gbWF0ZXJpYWxJbmRleDtcblx0XHRpZiAoICEgdGFyZ2V0LmZhY2Uubm9ybWFsICkgdGFyZ2V0LmZhY2Uubm9ybWFsID0gbmV3IFZlY3RvcjMoKTtcblx0XHRUcmlhbmdsZS5nZXROb3JtYWwoIHRlbXBWMSwgdGVtcFYyLCB0ZW1wVjMsIHRhcmdldC5mYWNlLm5vcm1hbCApO1xuXG5cdFx0aWYgKCB1diApIHRhcmdldC51diA9IHV2O1xuXHRcdHRhcmdldC5iYXJ5Y29vcmQgPSBiYXJ5Y29vcmQ7XG5cblx0XHRyZXR1cm4gdGFyZ2V0O1xuXG5cdH0gZWxzZSB7XG5cblx0XHRyZXR1cm4ge1xuXHRcdFx0ZmFjZToge1xuXHRcdFx0XHRhOiBhLFxuXHRcdFx0XHRiOiBiLFxuXHRcdFx0XHRjOiBjLFxuXHRcdFx0XHRtYXRlcmlhbEluZGV4OiBtYXRlcmlhbEluZGV4LFxuXHRcdFx0XHRub3JtYWw6IFRyaWFuZ2xlLmdldE5vcm1hbCggdGVtcFYxLCB0ZW1wVjIsIHRlbXBWMywgbmV3IFZlY3RvcjMoKSApXG5cdFx0XHR9LFxuXHRcdFx0dXY6IHV2LFxuXHRcdFx0YmFyeWNvb3JkOiBiYXJ5Y29vcmQsXG5cdFx0fTtcblxuXHR9XG5cbn1cbiIsICJpbXBvcnQgeyBpbnRlcnNlY3RUcmkgfSBmcm9tICcuLi8uLi91dGlscy9UaHJlZVJheUludGVyc2VjdFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBzZXRUcmlhbmdsZSB9IGZyb20gJy4uLy4uL3V0aWxzL1RyaWFuZ2xlVXRpbGl0aWVzLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJpdGVyYXRpb25VdGlscy50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbmZ1bmN0aW9uIGludGVyc2VjdFRyaXMoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgaW50ZXJzZWN0aW9ucywgbmVhciwgZmFyICkge1xuXG5cdGNvbnN0IHsgZ2VvbWV0cnksIF9pbmRpcmVjdEJ1ZmZlciB9ID0gYnZoO1xuXHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgZW5kID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBlbmQ7IGkgKysgKSB7XG5cblxuXHRcdGludGVyc2VjdFRyaSggZ2VvbWV0cnksIG1hdGVyaWFsT3JTaWRlLCByYXksIGksIGludGVyc2VjdGlvbnMsIG5lYXIsIGZhciApO1xuXG5cblx0fVxuXG59XG5cbmZ1bmN0aW9uIGludGVyc2VjdENsb3Nlc3RUcmkoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgbmVhciwgZmFyICkge1xuXG5cdGNvbnN0IHsgZ2VvbWV0cnksIF9pbmRpcmVjdEJ1ZmZlciB9ID0gYnZoO1xuXHRsZXQgZGlzdCA9IEluZmluaXR5O1xuXHRsZXQgcmVzID0gbnVsbDtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGVuZCA9IG9mZnNldCArIGNvdW50OyBpIDwgZW5kOyBpICsrICkge1xuXG5cdFx0bGV0IGludGVyc2VjdGlvbjtcblxuXHRcdGludGVyc2VjdGlvbiA9IGludGVyc2VjdFRyaSggZ2VvbWV0cnksIG1hdGVyaWFsT3JTaWRlLCByYXksIGksIG51bGwsIG5lYXIsIGZhciApO1xuXG5cblx0XHRpZiAoIGludGVyc2VjdGlvbiAmJiBpbnRlcnNlY3Rpb24uZGlzdGFuY2UgPCBkaXN0ICkge1xuXG5cdFx0XHRyZXMgPSBpbnRlcnNlY3Rpb247XG5cdFx0XHRkaXN0ID0gaW50ZXJzZWN0aW9uLmRpc3RhbmNlO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRyZXR1cm4gcmVzO1xuXG59XG5cbmZ1bmN0aW9uIGl0ZXJhdGVPdmVyVHJpYW5nbGVzKFxuXHRvZmZzZXQsXG5cdGNvdW50LFxuXHRidmgsXG5cdGludGVyc2VjdHNUcmlhbmdsZUZ1bmMsXG5cdGNvbnRhaW5lZCxcblx0ZGVwdGgsXG5cdHRyaWFuZ2xlXG4pIHtcblxuXHRjb25zdCB7IGdlb21ldHJ5IH0gPSBidmg7XG5cdGNvbnN0IHsgaW5kZXggfSA9IGdlb21ldHJ5O1xuXHRjb25zdCBwb3MgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IGNvdW50ICsgb2Zmc2V0OyBpIDwgbDsgaSArKyApIHtcblxuXHRcdGxldCB0cmk7XG5cblx0XHR0cmkgPSBpO1xuXG5cdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCB0cmkgKiAzLCBpbmRleCwgcG9zICk7XG5cdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0aWYgKCBpbnRlcnNlY3RzVHJpYW5nbGVGdW5jKCB0cmlhbmdsZSwgdHJpLCBjb250YWluZWQsIGRlcHRoICkgKSB7XG5cblx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRyZXR1cm4gZmFsc2U7XG5cbn1cblxuZXhwb3J0IHsgaW50ZXJzZWN0Q2xvc2VzdFRyaSwgaW50ZXJzZWN0VHJpcywgaXRlcmF0ZU92ZXJUcmlhbmdsZXMgfTtcbiIsICJpbXBvcnQgeyBVSU5UMzJfUEVSX05PREUsIEJZVEVTX1BFUl9OT0RFIH0gZnJvbSAnLi4vQ29uc3RhbnRzLmpzJztcbmltcG9ydCB7IElTX0xFQUYsIE9GRlNFVCwgQ09VTlQsIExFRlRfTk9ERSwgUklHSFRfTk9ERSB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwicmVmaXQudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5mdW5jdGlvbiByZWZpdCggYnZoLCBub2RlSW5kaWNlcyA9IG51bGwgKSB7XG5cblx0aWYgKCBub2RlSW5kaWNlcyAmJiBBcnJheS5pc0FycmF5KCBub2RlSW5kaWNlcyApICkge1xuXG5cdFx0bm9kZUluZGljZXMgPSBuZXcgU2V0KCBub2RlSW5kaWNlcyApO1xuXG5cdH1cblxuXHRjb25zdCBnZW9tZXRyeSA9IGJ2aC5nZW9tZXRyeTtcblx0Y29uc3QgaW5kZXhBcnIgPSBnZW9tZXRyeS5pbmRleCA/IGdlb21ldHJ5LmluZGV4LmFycmF5IDogbnVsbDtcblx0Y29uc3QgcG9zQXR0ciA9IGdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cblx0bGV0IGJ1ZmZlciwgdWludDMyQXJyYXksIHVpbnQxNkFycmF5LCBmbG9hdDMyQXJyYXk7XG5cdGxldCBieXRlT2Zmc2V0ID0gMDtcblx0Y29uc3Qgcm9vdHMgPSBidmguX3Jvb3RzO1xuXHRmb3IgKCBsZXQgaSA9IDAsIGwgPSByb290cy5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0YnVmZmVyID0gcm9vdHNbIGkgXTtcblx0XHR1aW50MzJBcnJheSA9IG5ldyBVaW50MzJBcnJheSggYnVmZmVyICk7XG5cdFx0dWludDE2QXJyYXkgPSBuZXcgVWludDE2QXJyYXkoIGJ1ZmZlciApO1xuXHRcdGZsb2F0MzJBcnJheSA9IG5ldyBGbG9hdDMyQXJyYXkoIGJ1ZmZlciApO1xuXG5cdFx0X3RyYXZlcnNlKCAwLCBieXRlT2Zmc2V0ICk7XG5cdFx0Ynl0ZU9mZnNldCArPSBidWZmZXIuYnl0ZUxlbmd0aDtcblxuXHR9XG5cblx0ZnVuY3Rpb24gX3RyYXZlcnNlKCBub2RlSW5kZXgzMiwgYnl0ZU9mZnNldCwgZm9yY2UgPSBmYWxzZSApIHtcblxuXHRcdGNvbnN0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXHRcdGlmICggSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICkgKSB7XG5cblx0XHRcdGNvbnN0IG9mZnNldCA9IE9GRlNFVCggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0XHRjb25zdCBjb3VudCA9IENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblxuXHRcdFx0bGV0IG1pbnggPSBJbmZpbml0eTtcblx0XHRcdGxldCBtaW55ID0gSW5maW5pdHk7XG5cdFx0XHRsZXQgbWlueiA9IEluZmluaXR5O1xuXHRcdFx0bGV0IG1heHggPSAtIEluZmluaXR5O1xuXHRcdFx0bGV0IG1heHkgPSAtIEluZmluaXR5O1xuXHRcdFx0bGV0IG1heHogPSAtIEluZmluaXR5O1xuXG5cblx0XHRcdGZvciAoIGxldCBpID0gMyAqIG9mZnNldCwgbCA9IDMgKiAoIG9mZnNldCArIGNvdW50ICk7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRcdGxldCBpbmRleCA9IGluZGV4QXJyWyBpIF07XG5cdFx0XHRcdGNvbnN0IHggPSBwb3NBdHRyLmdldFgoIGluZGV4ICk7XG5cdFx0XHRcdGNvbnN0IHkgPSBwb3NBdHRyLmdldFkoIGluZGV4ICk7XG5cdFx0XHRcdGNvbnN0IHogPSBwb3NBdHRyLmdldFooIGluZGV4ICk7XG5cblx0XHRcdFx0aWYgKCB4IDwgbWlueCApIG1pbnggPSB4O1xuXHRcdFx0XHRpZiAoIHggPiBtYXh4ICkgbWF4eCA9IHg7XG5cblx0XHRcdFx0aWYgKCB5IDwgbWlueSApIG1pbnkgPSB5O1xuXHRcdFx0XHRpZiAoIHkgPiBtYXh5ICkgbWF4eSA9IHk7XG5cblx0XHRcdFx0aWYgKCB6IDwgbWlueiApIG1pbnogPSB6O1xuXHRcdFx0XHRpZiAoIHogPiBtYXh6ICkgbWF4eiA9IHo7XG5cblx0XHRcdH1cblxuXG5cdFx0XHRpZiAoXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAwIF0gIT09IG1pbnggfHxcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDEgXSAhPT0gbWlueSB8fFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMiBdICE9PSBtaW56IHx8XG5cblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDMgXSAhPT0gbWF4eCB8fFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNCBdICE9PSBtYXh5IHx8XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyA1IF0gIT09IG1heHpcblx0XHRcdCkge1xuXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAwIF0gPSBtaW54O1xuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMSBdID0gbWlueTtcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDIgXSA9IG1pbno7XG5cblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDMgXSA9IG1heHg7XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyA0IF0gPSBtYXh5O1xuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNSBdID0gbWF4ejtcblxuXHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdGNvbnN0IGxlZnQgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0XHRjb25zdCByaWdodCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0XHQvLyB0aGUgaWRlbnRpZnlpbmcgbm9kZSBpbmRpY2VzIHByb3ZpZGVkIGJ5IHRoZSBzaGFwZWNhc3QgZnVuY3Rpb24gaW5jbHVkZSBvZmZzZXRzIG9mIGFsbFxuXHRcdFx0Ly8gcm9vdCBidWZmZXJzIHRvIGd1YXJhbnRlZSB0aGV5J3JlIHVuaXF1ZSBiZXR3ZWVuIHJvb3RzIHNvIG9mZnNldCBsZWZ0IGFuZCByaWdodCBpbmRpY2VzIGhlcmUuXG5cdFx0XHRsZXQgZm9yY2VDaGlsZHJlbiA9IGZvcmNlO1xuXHRcdFx0bGV0IGluY2x1ZGVzTGVmdCA9IGZhbHNlO1xuXHRcdFx0bGV0IGluY2x1ZGVzUmlnaHQgPSBmYWxzZTtcblxuXHRcdFx0aWYgKCBub2RlSW5kaWNlcyApIHtcblxuXHRcdFx0XHQvLyBpZiB3ZSBzZWUgdGhhdCBuZWl0aGVyIHRoZSBsZWZ0IG9yIHJpZ2h0IGNoaWxkIGFyZSBpbmNsdWRlZCBpbiB0aGUgc2V0IHRoYXQgbmVlZCB0byBiZSB1cGRhdGVkXG5cdFx0XHRcdC8vIHRoZW4gd2UgYXNzdW1lIHRoYXQgYWxsIGNoaWxkcmVuIG5lZWQgdG8gYmUgdXBkYXRlZC5cblx0XHRcdFx0aWYgKCAhIGZvcmNlQ2hpbGRyZW4gKSB7XG5cblx0XHRcdFx0XHRjb25zdCBsZWZ0Tm9kZUlkID0gbGVmdCAvIFVJTlQzMl9QRVJfTk9ERSArIGJ5dGVPZmZzZXQgLyBCWVRFU19QRVJfTk9ERTtcblx0XHRcdFx0XHRjb25zdCByaWdodE5vZGVJZCA9IHJpZ2h0IC8gVUlOVDMyX1BFUl9OT0RFICsgYnl0ZU9mZnNldCAvIEJZVEVTX1BFUl9OT0RFO1xuXHRcdFx0XHRcdGluY2x1ZGVzTGVmdCA9IG5vZGVJbmRpY2VzLmhhcyggbGVmdE5vZGVJZCApO1xuXHRcdFx0XHRcdGluY2x1ZGVzUmlnaHQgPSBub2RlSW5kaWNlcy5oYXMoIHJpZ2h0Tm9kZUlkICk7XG5cdFx0XHRcdFx0Zm9yY2VDaGlsZHJlbiA9ICEgaW5jbHVkZXNMZWZ0ICYmICEgaW5jbHVkZXNSaWdodDtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0aW5jbHVkZXNMZWZ0ID0gdHJ1ZTtcblx0XHRcdFx0aW5jbHVkZXNSaWdodCA9IHRydWU7XG5cblx0XHRcdH1cblxuXHRcdFx0Y29uc3QgdHJhdmVyc2VMZWZ0ID0gZm9yY2VDaGlsZHJlbiB8fCBpbmNsdWRlc0xlZnQ7XG5cdFx0XHRjb25zdCB0cmF2ZXJzZVJpZ2h0ID0gZm9yY2VDaGlsZHJlbiB8fCBpbmNsdWRlc1JpZ2h0O1xuXG5cdFx0XHRsZXQgbGVmdENoYW5nZSA9IGZhbHNlO1xuXHRcdFx0aWYgKCB0cmF2ZXJzZUxlZnQgKSB7XG5cblx0XHRcdFx0bGVmdENoYW5nZSA9IF90cmF2ZXJzZSggbGVmdCwgYnl0ZU9mZnNldCwgZm9yY2VDaGlsZHJlbiApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGxldCByaWdodENoYW5nZSA9IGZhbHNlO1xuXHRcdFx0aWYgKCB0cmF2ZXJzZVJpZ2h0ICkge1xuXG5cdFx0XHRcdHJpZ2h0Q2hhbmdlID0gX3RyYXZlcnNlKCByaWdodCwgYnl0ZU9mZnNldCwgZm9yY2VDaGlsZHJlbiApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGNvbnN0IGRpZENoYW5nZSA9IGxlZnRDaGFuZ2UgfHwgcmlnaHRDaGFuZ2U7XG5cdFx0XHRpZiAoIGRpZENoYW5nZSApIHtcblxuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgbGVmdF9pID0gbGVmdCArIGk7XG5cdFx0XHRcdFx0Y29uc3QgcmlnaHRfaSA9IHJpZ2h0ICsgaTtcblx0XHRcdFx0XHRjb25zdCBtaW5MZWZ0VmFsdWUgPSBmbG9hdDMyQXJyYXlbIGxlZnRfaSBdO1xuXHRcdFx0XHRcdGNvbnN0IG1heExlZnRWYWx1ZSA9IGZsb2F0MzJBcnJheVsgbGVmdF9pICsgMyBdO1xuXHRcdFx0XHRcdGNvbnN0IG1pblJpZ2h0VmFsdWUgPSBmbG9hdDMyQXJyYXlbIHJpZ2h0X2kgXTtcblx0XHRcdFx0XHRjb25zdCBtYXhSaWdodFZhbHVlID0gZmxvYXQzMkFycmF5WyByaWdodF9pICsgMyBdO1xuXG5cdFx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIGkgXSA9IG1pbkxlZnRWYWx1ZSA8IG1pblJpZ2h0VmFsdWUgPyBtaW5MZWZ0VmFsdWUgOiBtaW5SaWdodFZhbHVlO1xuXHRcdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyBpICsgMyBdID0gbWF4TGVmdFZhbHVlID4gbWF4UmlnaHRWYWx1ZSA/IG1heExlZnRWYWx1ZSA6IG1heFJpZ2h0VmFsdWU7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiBkaWRDaGFuZ2U7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IHJlZml0IH07XG4iLCAiXG5leHBvcnQgZnVuY3Rpb24gaW50ZXJzZWN0c05vZGVCb3VuZHMoIG5vZGVJbmRleDMyLCBhcnJheSwgcmF5LCBuZWFyLCBmYXIgKSB7XG5cblx0Ly8gVGhpcyBmdW5jdGlvbiBwZXJmb3JtcyBpbnRlcnNlY3Rpb24gdGVzdHMgc2ltaWxhciB0byBSYXkuaW50ZXJzZWN0Qm94IGluIHRocmVlLmpzLFxuXHQvLyB3aXRoIHRoZSBkaWZmZXJlbmNlIHRoYXQgdGhlIGJveCB2YWx1ZXMgYXJlIHJlYWQgZnJvbSBhbiBhcnJheSB0byBpbXByb3ZlIHBlcmZvcm1hbmNlLlxuXG5cdGxldCB0bWluLCB0bWF4LCB0eW1pbiwgdHltYXgsIHR6bWluLCB0em1heDtcblxuXHRjb25zdCBpbnZkaXJ4ID0gMSAvIHJheS5kaXJlY3Rpb24ueCxcblx0XHRpbnZkaXJ5ID0gMSAvIHJheS5kaXJlY3Rpb24ueSxcblx0XHRpbnZkaXJ6ID0gMSAvIHJheS5kaXJlY3Rpb24uejtcblxuXHRjb25zdCBveCA9IHJheS5vcmlnaW4ueDtcblx0Y29uc3Qgb3kgPSByYXkub3JpZ2luLnk7XG5cdGNvbnN0IG96ID0gcmF5Lm9yaWdpbi56O1xuXG5cdGxldCBtaW54ID0gYXJyYXlbIG5vZGVJbmRleDMyIF07XG5cdGxldCBtYXh4ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgMyBdO1xuXG5cdGxldCBtaW55ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgMSBdO1xuXHRsZXQgbWF4eSA9IGFycmF5WyBub2RlSW5kZXgzMiArIDMgKyAxIF07XG5cblx0bGV0IG1pbnogPSBhcnJheVsgbm9kZUluZGV4MzIgKyAyIF07XG5cdGxldCBtYXh6ID0gYXJyYXlbIG5vZGVJbmRleDMyICsgMyArIDIgXTtcblxuXHRpZiAoIGludmRpcnggPj0gMCApIHtcblxuXHRcdHRtaW4gPSAoIG1pbnggLSBveCApICogaW52ZGlyeDtcblx0XHR0bWF4ID0gKCBtYXh4IC0gb3ggKSAqIGludmRpcng7XG5cblx0fSBlbHNlIHtcblxuXHRcdHRtaW4gPSAoIG1heHggLSBveCApICogaW52ZGlyeDtcblx0XHR0bWF4ID0gKCBtaW54IC0gb3ggKSAqIGludmRpcng7XG5cblx0fVxuXG5cdGlmICggaW52ZGlyeSA+PSAwICkge1xuXG5cdFx0dHltaW4gPSAoIG1pbnkgLSBveSApICogaW52ZGlyeTtcblx0XHR0eW1heCA9ICggbWF4eSAtIG95ICkgKiBpbnZkaXJ5O1xuXG5cdH0gZWxzZSB7XG5cblx0XHR0eW1pbiA9ICggbWF4eSAtIG95ICkgKiBpbnZkaXJ5O1xuXHRcdHR5bWF4ID0gKCBtaW55IC0gb3kgKSAqIGludmRpcnk7XG5cblx0fVxuXG5cdGlmICggKCB0bWluID4gdHltYXggKSB8fCAoIHR5bWluID4gdG1heCApICkgcmV0dXJuIGZhbHNlO1xuXG5cdGlmICggdHltaW4gPiB0bWluIHx8IGlzTmFOKCB0bWluICkgKSB0bWluID0gdHltaW47XG5cblx0aWYgKCB0eW1heCA8IHRtYXggfHwgaXNOYU4oIHRtYXggKSApIHRtYXggPSB0eW1heDtcblxuXHRpZiAoIGludmRpcnogPj0gMCApIHtcblxuXHRcdHR6bWluID0gKCBtaW56IC0gb3ogKSAqIGludmRpcno7XG5cdFx0dHptYXggPSAoIG1heHogLSBveiApICogaW52ZGlyejtcblxuXHR9IGVsc2Uge1xuXG5cdFx0dHptaW4gPSAoIG1heHogLSBveiApICogaW52ZGlyejtcblx0XHR0em1heCA9ICggbWlueiAtIG96ICkgKiBpbnZkaXJ6O1xuXG5cdH1cblxuXHRpZiAoICggdG1pbiA+IHR6bWF4ICkgfHwgKCB0em1pbiA+IHRtYXggKSApIHJldHVybiBmYWxzZTtcblxuXHRpZiAoIHR6bWluID4gdG1pbiB8fCB0bWluICE9PSB0bWluICkgdG1pbiA9IHR6bWluO1xuXG5cdGlmICggdHptYXggPCB0bWF4IHx8IHRtYXggIT09IHRtYXggKSB0bWF4ID0gdHptYXg7XG5cblx0Ly9yZXR1cm4gcG9pbnQgY2xvc2VzdCB0byB0aGUgcmF5IChwb3NpdGl2ZSBzaWRlKVxuXG5cdHJldHVybiB0bWluIDw9IGZhciAmJiB0bWF4ID49IG5lYXI7XG5cbn1cbiIsICJpbXBvcnQgeyBpbnRlcnNlY3RUcmkgfSBmcm9tICcuLi8uLi91dGlscy9UaHJlZVJheUludGVyc2VjdFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBzZXRUcmlhbmdsZSB9IGZyb20gJy4uLy4uL3V0aWxzL1RyaWFuZ2xlVXRpbGl0aWVzLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJpdGVyYXRpb25VdGlscy50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbmZ1bmN0aW9uIGludGVyc2VjdFRyaXNfaW5kaXJlY3QoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgaW50ZXJzZWN0aW9ucywgbmVhciwgZmFyICkge1xuXG5cdGNvbnN0IHsgZ2VvbWV0cnksIF9pbmRpcmVjdEJ1ZmZlciB9ID0gYnZoO1xuXHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgZW5kID0gb2Zmc2V0ICsgY291bnQ7IGkgPCBlbmQ7IGkgKysgKSB7XG5cblx0XHRsZXQgdmkgPSBfaW5kaXJlY3RCdWZmZXIgPyBfaW5kaXJlY3RCdWZmZXJbIGkgXSA6IGk7XG5cdFx0aW50ZXJzZWN0VHJpKCBnZW9tZXRyeSwgbWF0ZXJpYWxPclNpZGUsIHJheSwgdmksIGludGVyc2VjdGlvbnMsIG5lYXIsIGZhciApO1xuXG5cblx0fVxuXG59XG5cbmZ1bmN0aW9uIGludGVyc2VjdENsb3Nlc3RUcmlfaW5kaXJlY3QoIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgb2Zmc2V0LCBjb3VudCwgbmVhciwgZmFyICkge1xuXG5cdGNvbnN0IHsgZ2VvbWV0cnksIF9pbmRpcmVjdEJ1ZmZlciB9ID0gYnZoO1xuXHRsZXQgZGlzdCA9IEluZmluaXR5O1xuXHRsZXQgcmVzID0gbnVsbDtcblx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGVuZCA9IG9mZnNldCArIGNvdW50OyBpIDwgZW5kOyBpICsrICkge1xuXG5cdFx0bGV0IGludGVyc2VjdGlvbjtcblx0XHRpbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RUcmkoIGdlb21ldHJ5LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBfaW5kaXJlY3RCdWZmZXIgPyBfaW5kaXJlY3RCdWZmZXJbIGkgXSA6IGksIG51bGwsIG5lYXIsIGZhciApO1xuXG5cblx0XHRpZiAoIGludGVyc2VjdGlvbiAmJiBpbnRlcnNlY3Rpb24uZGlzdGFuY2UgPCBkaXN0ICkge1xuXG5cdFx0XHRyZXMgPSBpbnRlcnNlY3Rpb247XG5cdFx0XHRkaXN0ID0gaW50ZXJzZWN0aW9uLmRpc3RhbmNlO1xuXG5cdFx0fVxuXG5cdH1cblxuXHRyZXR1cm4gcmVzO1xuXG59XG5cbmZ1bmN0aW9uIGl0ZXJhdGVPdmVyVHJpYW5nbGVzX2luZGlyZWN0KFxuXHRvZmZzZXQsXG5cdGNvdW50LFxuXHRidmgsXG5cdGludGVyc2VjdHNUcmlhbmdsZUZ1bmMsXG5cdGNvbnRhaW5lZCxcblx0ZGVwdGgsXG5cdHRyaWFuZ2xlXG4pIHtcblxuXHRjb25zdCB7IGdlb21ldHJ5IH0gPSBidmg7XG5cdGNvbnN0IHsgaW5kZXggfSA9IGdlb21ldHJ5O1xuXHRjb25zdCBwb3MgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IGNvdW50ICsgb2Zmc2V0OyBpIDwgbDsgaSArKyApIHtcblxuXHRcdGxldCB0cmk7XG5cdFx0dHJpID0gYnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpICk7XG5cblx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUsIHRyaSAqIDMsIGluZGV4LCBwb3MgKTtcblx0XHR0cmlhbmdsZS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRpZiAoIGludGVyc2VjdHNUcmlhbmdsZUZ1bmMoIHRyaWFuZ2xlLCB0cmksIGNvbnRhaW5lZCwgZGVwdGggKSApIHtcblxuXHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHR9XG5cblx0fVxuXG5cdHJldHVybiBmYWxzZTtcblxufVxuXG5leHBvcnQgeyBpbnRlcnNlY3RDbG9zZXN0VHJpX2luZGlyZWN0LCBpbnRlcnNlY3RUcmlzX2luZGlyZWN0LCBpdGVyYXRlT3ZlclRyaWFuZ2xlc19pbmRpcmVjdCB9O1xuIiwgImltcG9ydCB7IGludGVyc2VjdHNOb2RlQm91bmRzIH0gZnJvbSAnLi4vdXRpbHMvaW50ZXJzZWN0VXRpbHMuanMnO1xuaW1wb3J0IHsgSVNfTEVBRiwgT0ZGU0VULCBDT1VOVCwgTEVGVF9OT0RFLCBSSUdIVF9OT0RFIH0gZnJvbSAnLi4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IEJ1ZmZlclN0YWNrIH0gZnJvbSAnLi4vdXRpbHMvQnVmZmVyU3RhY2suanMnO1xuaW1wb3J0IHsgaW50ZXJzZWN0VHJpcyB9IGZyb20gJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzLmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzX2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJyYXljYXN0LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5mdW5jdGlvbiByYXljYXN0KCBidmgsIHJvb3QsIG1hdGVyaWFsT3JTaWRlLCByYXksIGludGVyc2VjdHMsIG5lYXIsIGZhciApIHtcblxuXHRCdWZmZXJTdGFjay5zZXRCdWZmZXIoIGJ2aC5fcm9vdHNbIHJvb3QgXSApO1xuXHRpZiAoIGludGVyc2VjdHNOb2RlQm91bmRzKCAwLCBCdWZmZXJTdGFjay5mbG9hdDMyQXJyYXksIHJheSwgbmVhciwgZmFyICkgKSB7XG5cblx0XHRfcmF5Y2FzdCggMCwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXHR9XG5cblx0QnVmZmVyU3RhY2suY2xlYXJCdWZmZXIoKTtcblxufVxuXG5mdW5jdGlvbiBfcmF5Y2FzdCggbm9kZUluZGV4MzIsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICkge1xuXG5cdGNvbnN0IHsgZmxvYXQzMkFycmF5LCB1aW50MTZBcnJheSwgdWludDMyQXJyYXkgfSA9IEJ1ZmZlclN0YWNrO1xuXHRjb25zdCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblx0Y29uc3QgaXNMZWFmID0gSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cdGlmICggaXNMZWFmICkge1xuXG5cdFx0Y29uc3Qgb2Zmc2V0ID0gT0ZGU0VUKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRjb25zdCBjb3VudCA9IENPVU5UKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblxuXG5cdFx0aW50ZXJzZWN0VHJpcyggYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBvZmZzZXQsIGNvdW50LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXG5cdH0gZWxzZSB7XG5cblx0XHRjb25zdCBsZWZ0SW5kZXggPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggbGVmdEluZGV4LCBmbG9hdDMyQXJyYXksIHJheSwgbmVhciwgZmFyICkgKSB7XG5cblx0XHRcdF9yYXljYXN0KCBsZWZ0SW5kZXgsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblx0XHR9XG5cblx0XHRjb25zdCByaWdodEluZGV4ID0gUklHSFRfTk9ERSggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggcmlnaHRJbmRleCwgZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0XHRfcmF5Y2FzdCggcmlnaHRJbmRleCwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXHRcdH1cblxuXHR9XG5cbn1cblxuZXhwb3J0IHsgcmF5Y2FzdCB9O1xuIiwgImltcG9ydCB7IElTX0xFQUYsIE9GRlNFVCwgQ09VTlQsIFNQTElUX0FYSVMsIExFRlRfTk9ERSwgUklHSFRfTk9ERSB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBCdWZmZXJTdGFjayB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclN0YWNrLmpzJztcbmltcG9ydCB7IGludGVyc2VjdHNOb2RlQm91bmRzIH0gZnJvbSAnLi4vdXRpbHMvaW50ZXJzZWN0VXRpbHMuanMnO1xuaW1wb3J0IHsgaW50ZXJzZWN0Q2xvc2VzdFRyaSB9IGZyb20gJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzLmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzX2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcInJheWNhc3RGaXJzdC50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5jb25zdCBfeHl6RmllbGRzID0gWyAneCcsICd5JywgJ3onIF07XG5cbmZ1bmN0aW9uIHJheWNhc3RGaXJzdCggYnZoLCByb290LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKSB7XG5cblx0QnVmZmVyU3RhY2suc2V0QnVmZmVyKCBidmguX3Jvb3RzWyByb290IF0gKTtcblxuXHRsZXQgcmVzdWx0ID0gbnVsbDtcblx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggMCwgQnVmZmVyU3RhY2suZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0cmVzdWx0ID0gX3JheWNhc3RGaXJzdCggMCwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKTtcblxuXHR9XG5cblx0QnVmZmVyU3RhY2suY2xlYXJCdWZmZXIoKTtcblxuXHRyZXR1cm4gcmVzdWx0O1xuXG59XG5cbmZ1bmN0aW9uIF9yYXljYXN0Rmlyc3QoIG5vZGVJbmRleDMyLCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGZsb2F0MzJBcnJheSwgdWludDE2QXJyYXksIHVpbnQzMkFycmF5IH0gPSBCdWZmZXJTdGFjaztcblx0bGV0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdGNvbnN0IGlzTGVhZiA9IElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdGNvbnN0IG9mZnNldCA9IE9GRlNFVCggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0Y29uc3QgY291bnQgPSBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblxuXHRcdC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBuby11bnJlYWNoYWJsZVxuXHRcdHJldHVybiBpbnRlcnNlY3RDbG9zZXN0VHJpKCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG9mZnNldCwgY291bnQsIG5lYXIsIGZhciApO1xuXG5cblx0fSBlbHNlIHtcblxuXHRcdC8vIGNvbnNpZGVyIHRoZSBwb3NpdGlvbiBvZiB0aGUgc3BsaXQgcGxhbmUgd2l0aCByZXNwZWN0IHRvIHRoZSBvbmNvbWluZyByYXk7IHdoaWNoZXZlciBkaXJlY3Rpb25cblx0XHQvLyB0aGUgcmF5IGlzIGNvbWluZyBmcm9tLCBsb29rIGZvciBhbiBpbnRlcnNlY3Rpb24gYW1vbmcgdGhhdCBzaWRlIG9mIHRoZSB0cmVlIGZpcnN0XG5cdFx0Y29uc3Qgc3BsaXRBeGlzID0gU1BMSVRfQVhJUyggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0Y29uc3QgeHl6QXhpcyA9IF94eXpGaWVsZHNbIHNwbGl0QXhpcyBdO1xuXHRcdGNvbnN0IHJheURpciA9IHJheS5kaXJlY3Rpb25bIHh5ekF4aXMgXTtcblx0XHRjb25zdCBsZWZ0VG9SaWdodCA9IHJheURpciA+PSAwO1xuXG5cdFx0Ly8gYzEgaXMgdGhlIGNoaWxkIHRvIGNoZWNrIGZpcnN0XG5cdFx0bGV0IGMxLCBjMjtcblx0XHRpZiAoIGxlZnRUb1JpZ2h0ICkge1xuXG5cdFx0XHRjMSA9IExFRlRfTk9ERSggbm9kZUluZGV4MzIgKTtcblx0XHRcdGMyID0gUklHSFRfTk9ERSggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRjMSA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdFx0YzIgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cblx0XHR9XG5cblx0XHRjb25zdCBjMUludGVyc2VjdGlvbiA9IGludGVyc2VjdHNOb2RlQm91bmRzKCBjMSwgZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApO1xuXHRcdGNvbnN0IGMxUmVzdWx0ID0gYzFJbnRlcnNlY3Rpb24gPyBfcmF5Y2FzdEZpcnN0KCBjMSwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKSA6IG51bGw7XG5cblx0XHQvLyBpZiB3ZSBnb3QgYW4gaW50ZXJzZWN0aW9uIGluIHRoZSBmaXJzdCBub2RlIGFuZCBpdCdzIGNsb3NlciB0aGFuIHRoZSBzZWNvbmQgbm9kZSdzIGJvdW5kaW5nXG5cdFx0Ly8gYm94LCB3ZSBkb24ndCBuZWVkIHRvIGNvbnNpZGVyIHRoZSBzZWNvbmQgbm9kZSBiZWNhdXNlIGl0IGNvdWxkbid0IHBvc3NpYmx5IGJlIGEgYmV0dGVyIHJlc3VsdFxuXHRcdGlmICggYzFSZXN1bHQgKSB7XG5cblx0XHRcdC8vIGNoZWNrIGlmIHRoZSBwb2ludCBpcyB3aXRoaW4gdGhlIHNlY29uZCBib3VuZHNcblx0XHRcdC8vIFwicG9pbnRcIiBpcyBpbiB0aGUgbG9jYWwgZnJhbWUgb2YgdGhlIGJ2aFxuXHRcdFx0Y29uc3QgcG9pbnQgPSBjMVJlc3VsdC5wb2ludFsgeHl6QXhpcyBdO1xuXHRcdFx0Y29uc3QgaXNPdXRzaWRlID0gbGVmdFRvUmlnaHQgP1xuXHRcdFx0XHRwb2ludCA8PSBmbG9hdDMyQXJyYXlbIGMyICsgc3BsaXRBeGlzIF0gOiAvLyBtaW4gYm91bmRpbmcgZGF0YVxuXHRcdFx0XHRwb2ludCA+PSBmbG9hdDMyQXJyYXlbIGMyICsgc3BsaXRBeGlzICsgMyBdOyAvLyBtYXggYm91bmRpbmcgZGF0YVxuXG5cdFx0XHRpZiAoIGlzT3V0c2lkZSApIHtcblxuXHRcdFx0XHRyZXR1cm4gYzFSZXN1bHQ7XG5cblx0XHRcdH1cblxuXHRcdH1cblxuXHRcdC8vIGVpdGhlciB0aGVyZSB3YXMgbm8gaW50ZXJzZWN0aW9uIGluIHRoZSBmaXJzdCBub2RlLCBvciB0aGVyZSBjb3VsZCBzdGlsbCBiZSBhIGNsb3NlclxuXHRcdC8vIGludGVyc2VjdGlvbiBpbiB0aGUgc2Vjb25kLCBzbyBjaGVjayB0aGUgc2Vjb25kIG5vZGUgYW5kIHRoZW4gdGFrZSB0aGUgYmV0dGVyIG9mIHRoZSB0d29cblx0XHRjb25zdCBjMkludGVyc2VjdGlvbiA9IGludGVyc2VjdHNOb2RlQm91bmRzKCBjMiwgZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApO1xuXHRcdGNvbnN0IGMyUmVzdWx0ID0gYzJJbnRlcnNlY3Rpb24gPyBfcmF5Y2FzdEZpcnN0KCBjMiwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKSA6IG51bGw7XG5cblx0XHRpZiAoIGMxUmVzdWx0ICYmIGMyUmVzdWx0ICkge1xuXG5cdFx0XHRyZXR1cm4gYzFSZXN1bHQuZGlzdGFuY2UgPD0gYzJSZXN1bHQuZGlzdGFuY2UgPyBjMVJlc3VsdCA6IGMyUmVzdWx0O1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0cmV0dXJuIGMxUmVzdWx0IHx8IGMyUmVzdWx0IHx8IG51bGw7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IHJheWNhc3RGaXJzdCB9O1xuIiwgImltcG9ydCB7IEJveDMsIE1hdHJpeDQgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmllbnRlZEJveCB9IGZyb20gJy4uLy4uL21hdGgvT3JpZW50ZWRCb3guanMnO1xuaW1wb3J0IHsgRXh0ZW5kZWRUcmlhbmdsZSB9IGZyb20gJy4uLy4uL21hdGgvRXh0ZW5kZWRUcmlhbmdsZS5qcyc7XG5pbXBvcnQgeyBzZXRUcmlhbmdsZSB9IGZyb20gJy4uLy4uL3V0aWxzL1RyaWFuZ2xlVXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IGFycmF5VG9Cb3ggfSBmcm9tICcuLi8uLi91dGlscy9BcnJheUJveFV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBJU19MRUFGLCBPRkZTRVQsIENPVU5ULCBCT1VORElOR19EQVRBX0lOREVYLCBMRUZUX05PREUsIFJJR0hUX05PREUgfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuaW1wb3J0IHsgQnVmZmVyU3RhY2sgfSBmcm9tICcuLi91dGlscy9CdWZmZXJTdGFjay5qcyc7XG5pbXBvcnQgeyBnZXRUcmlDb3VudCB9IGZyb20gJy4uL2J1aWxkL2dlb21ldHJ5VXRpbHMuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJpbnRlcnNlY3RzR2VvbWV0cnkudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIGVzbGludC1kaXNhYmxlIGluZGVudCAqL1xuXG5jb25zdCBib3VuZGluZ0JveCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgQm94MygpO1xuY29uc3QgdHJpYW5nbGUgPSAvKiBAX19QVVJFX18gKi8gbmV3IEV4dGVuZGVkVHJpYW5nbGUoKTtcbmNvbnN0IHRyaWFuZ2xlMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgRXh0ZW5kZWRUcmlhbmdsZSgpO1xuY29uc3QgaW52ZXJ0ZWRNYXQgPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hdHJpeDQoKTtcblxuY29uc3Qgb2JiID0gLyogQF9fUFVSRV9fICovIG5ldyBPcmllbnRlZEJveCgpO1xuY29uc3Qgb2JiMiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgT3JpZW50ZWRCb3goKTtcblxuZnVuY3Rpb24gaW50ZXJzZWN0c0dlb21ldHJ5KCBidmgsIHJvb3QsIG90aGVyR2VvbWV0cnksIGdlb21ldHJ5VG9CdmggKSB7XG5cblx0QnVmZmVyU3RhY2suc2V0QnVmZmVyKCBidmguX3Jvb3RzWyByb290IF0gKTtcblx0Y29uc3QgcmVzdWx0ID0gX2ludGVyc2VjdHNHZW9tZXRyeSggMCwgYnZoLCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoICk7XG5cdEJ1ZmZlclN0YWNrLmNsZWFyQnVmZmVyKCk7XG5cblx0cmV0dXJuIHJlc3VsdDtcblxufVxuXG5mdW5jdGlvbiBfaW50ZXJzZWN0c0dlb21ldHJ5KCBub2RlSW5kZXgzMiwgYnZoLCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoLCBjYWNoZWRPYmIgPSBudWxsICkge1xuXG5cdGNvbnN0IHsgZmxvYXQzMkFycmF5LCB1aW50MTZBcnJheSwgdWludDMyQXJyYXkgfSA9IEJ1ZmZlclN0YWNrO1xuXHRsZXQgbm9kZUluZGV4MTYgPSBub2RlSW5kZXgzMiAqIDI7XG5cblx0aWYgKCBjYWNoZWRPYmIgPT09IG51bGwgKSB7XG5cblx0XHRpZiAoICEgb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveCApIHtcblxuXHRcdFx0b3RoZXJHZW9tZXRyeS5jb21wdXRlQm91bmRpbmdCb3goKTtcblxuXHRcdH1cblxuXHRcdG9iYi5zZXQoIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3gubWluLCBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94Lm1heCwgZ2VvbWV0cnlUb0J2aCApO1xuXHRcdGNhY2hlZE9iYiA9IG9iYjtcblxuXHR9XG5cblx0Y29uc3QgaXNMZWFmID0gSVNfTEVBRiggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cdGlmICggaXNMZWFmICkge1xuXG5cdFx0Y29uc3QgdGhpc0dlb21ldHJ5ID0gYnZoLmdlb21ldHJ5O1xuXHRcdGNvbnN0IHRoaXNJbmRleCA9IHRoaXNHZW9tZXRyeS5pbmRleDtcblx0XHRjb25zdCB0aGlzUG9zID0gdGhpc0dlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cblx0XHRjb25zdCBvdGhlckluZGV4ID0gb3RoZXJHZW9tZXRyeS5pbmRleDtcblx0XHRjb25zdCBvdGhlclBvcyA9IG90aGVyR2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblxuXHRcdGNvbnN0IG9mZnNldCA9IE9GRlNFVCggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0Y29uc3QgY291bnQgPSBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblx0XHQvLyBnZXQgdGhlIGludmVyc2Ugb2YgdGhlIGdlb21ldHJ5IG1hdHJpeCBzbyB3ZSBjYW4gdHJhbnNmb3JtIG91ciB0cmlhbmdsZXMgaW50byB0aGVcblx0XHQvLyBnZW9tZXRyeSBzcGFjZSB3ZSdyZSB0cnlpbmcgdG8gdGVzdC4gV2UgYXNzdW1lIHRoZXJlIGFyZSBmZXdlciB0cmlhbmdsZXMgYmVpbmcgY2hlY2tlZFxuXHRcdC8vIGhlcmUuXG5cdFx0aW52ZXJ0ZWRNYXQuY29weSggZ2VvbWV0cnlUb0J2aCApLmludmVydCgpO1xuXG5cdFx0aWYgKCBvdGhlckdlb21ldHJ5LmJvdW5kc1RyZWUgKSB7XG5cblx0XHRcdC8vIGlmIHRoZXJlJ3MgYSBib3VuZHMgdHJlZVxuXHRcdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggbm9kZUluZGV4MzIgKSwgZmxvYXQzMkFycmF5LCBvYmIyICk7XG5cdFx0XHRvYmIyLm1hdHJpeC5jb3B5KCBpbnZlcnRlZE1hdCApO1xuXHRcdFx0b2JiMi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdC8vIFRPRE86IHVzZSBhIHRyaWFuZ2xlIGl0ZXJhdGlvbiBmdW5jdGlvbiBoZXJlXG5cdFx0XHRjb25zdCByZXMgPSBvdGhlckdlb21ldHJ5LmJvdW5kc1RyZWUuc2hhcGVjYXN0KCB7XG5cblx0XHRcdFx0aW50ZXJzZWN0c0JvdW5kczogYm94ID0+IG9iYjIuaW50ZXJzZWN0c0JveCggYm94ICksXG5cblx0XHRcdFx0aW50ZXJzZWN0c1RyaWFuZ2xlOiB0cmkgPT4ge1xuXG5cdFx0XHRcdFx0dHJpLmEuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0dHJpLmIuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0dHJpLmMuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0dHJpLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXG5cdFx0XHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQgKiAzLCBsID0gKCBjb3VudCArIG9mZnNldCApICogMzsgaSA8IGw7IGkgKz0gMyApIHtcblxuXHRcdFx0XHRcdFx0Ly8gdGhpcyB0cmlhbmdsZSBuZWVkcyB0byBiZSB0cmFuc2Zvcm1lZCBpbnRvIHRoZSBjdXJyZW50IEJWSCBjb29yZGluYXRlIGZyYW1lXG5cdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCBpLCB0aGlzSW5kZXgsIHRoaXNQb3MgKTtcblx0XHRcdFx0XHRcdHRyaWFuZ2xlMi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cdFx0XHRcdFx0XHRpZiAoIHRyaS5pbnRlcnNlY3RzVHJpYW5nbGUoIHRyaWFuZ2xlMiApICkge1xuXG5cdFx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHR9XG5cblxuXHRcdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH0gKTtcblxuXHRcdFx0cmV0dXJuIHJlcztcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdC8vIGlmIHdlJ3JlIGp1c3QgZGVhbGluZyB3aXRoIHJhdyBnZW9tZXRyeVxuXHRcdFx0Y29uc3Qgb3RoZXJUcmlhbmdsZUNvdW50ID0gZ2V0VHJpQ291bnQoIG90aGVyR2VvbWV0cnkgKTtcblxuXG5cdFx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCAqIDMsIGwgPSAoIGNvdW50ICsgb2Zmc2V0ICkgKiAzOyBpIDwgbDsgaSArPSAzICkge1xuXG5cdFx0XHRcdC8vIHRoaXMgdHJpYW5nbGUgbmVlZHMgdG8gYmUgdHJhbnNmb3JtZWQgaW50byB0aGUgY3VycmVudCBCVkggY29vcmRpbmF0ZSBmcmFtZVxuXHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUsIGksIHRoaXNJbmRleCwgdGhpc1BvcyApO1xuXG5cblx0XHRcdFx0dHJpYW5nbGUuYS5hcHBseU1hdHJpeDQoIGludmVydGVkTWF0ICk7XG5cdFx0XHRcdHRyaWFuZ2xlLmIuYXBwbHlNYXRyaXg0KCBpbnZlcnRlZE1hdCApO1xuXHRcdFx0XHR0cmlhbmdsZS5jLmFwcGx5TWF0cml4NCggaW52ZXJ0ZWRNYXQgKTtcblx0XHRcdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdGZvciAoIGxldCBpMiA9IDAsIGwyID0gb3RoZXJUcmlhbmdsZUNvdW50ICogMzsgaTIgPCBsMjsgaTIgKz0gMyApIHtcblxuXHRcdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZTIsIGkyLCBvdGhlckluZGV4LCBvdGhlclBvcyApO1xuXHRcdFx0XHRcdHRyaWFuZ2xlMi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRpZiAoIHRyaWFuZ2xlLmludGVyc2VjdHNUcmlhbmdsZSggdHJpYW5nbGUyICkgKSB7XG5cblx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXG5cdFx0XHR9XG5cblxuXHRcdH1cblxuXHR9IGVsc2Uge1xuXG5cdFx0Y29uc3QgbGVmdCA9IExFRlRfTk9ERSggbm9kZUluZGV4MzIgKTtcblx0XHRjb25zdCByaWdodCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggbGVmdCApLCBmbG9hdDMyQXJyYXksIGJvdW5kaW5nQm94ICk7XG5cdFx0Y29uc3QgbGVmdEludGVyc2VjdGlvbiA9XG5cdFx0XHRjYWNoZWRPYmIuaW50ZXJzZWN0c0JveCggYm91bmRpbmdCb3ggKSAmJlxuXHRcdFx0X2ludGVyc2VjdHNHZW9tZXRyeSggbGVmdCwgYnZoLCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoLCBjYWNoZWRPYmIgKTtcblxuXHRcdGlmICggbGVmdEludGVyc2VjdGlvbiApIHJldHVybiB0cnVlO1xuXG5cdFx0YXJyYXlUb0JveCggQk9VTkRJTkdfREFUQV9JTkRFWCggcmlnaHQgKSwgZmxvYXQzMkFycmF5LCBib3VuZGluZ0JveCApO1xuXHRcdGNvbnN0IHJpZ2h0SW50ZXJzZWN0aW9uID1cblx0XHRcdGNhY2hlZE9iYi5pbnRlcnNlY3RzQm94KCBib3VuZGluZ0JveCApICYmXG5cdFx0XHRfaW50ZXJzZWN0c0dlb21ldHJ5KCByaWdodCwgYnZoLCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoLCBjYWNoZWRPYmIgKTtcblxuXHRcdGlmICggcmlnaHRJbnRlcnNlY3Rpb24gKSByZXR1cm4gdHJ1ZTtcblxuXHRcdHJldHVybiBmYWxzZTtcblxuXHR9XG5cbn1cblxuZXhwb3J0IHsgaW50ZXJzZWN0c0dlb21ldHJ5IH07XG4iLCAiaW1wb3J0IHsgTWF0cml4NCwgVmVjdG9yMyB9IGZyb20gJ3RocmVlJztcbmltcG9ydCB7IE9yaWVudGVkQm94IH0gZnJvbSAnLi4vLi4vbWF0aC9PcmllbnRlZEJveC5qcyc7XG5pbXBvcnQgeyBzZXRUcmlhbmdsZSB9IGZyb20gJy4uLy4uL3V0aWxzL1RyaWFuZ2xlVXRpbGl0aWVzLmpzJztcbmltcG9ydCB7IGdldFRyaUNvdW50IH0gZnJvbSAnLi4vYnVpbGQvZ2VvbWV0cnlVdGlscy5qcyc7XG5pbXBvcnQgeyBFeHRlbmRlZFRyaWFuZ2xlUG9vbCB9IGZyb20gJy4uLy4uL3V0aWxzL0V4dGVuZGVkVHJpYW5nbGVQb29sLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcImNsb3Nlc3RQb2ludFRvR2VvbWV0cnkudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbmNvbnN0IHRlbXBNYXRyaXggPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hdHJpeDQoKTtcbmNvbnN0IG9iYiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgT3JpZW50ZWRCb3goKTtcbmNvbnN0IG9iYjIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5jb25zdCB0ZW1wMSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgdGVtcDIgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXAzID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wNCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuXG5mdW5jdGlvbiBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5KFxuXHRidmgsXG5cdG90aGVyR2VvbWV0cnksXG5cdGdlb21ldHJ5VG9CdmgsXG5cdHRhcmdldDEgPSB7IH0sXG5cdHRhcmdldDIgPSB7IH0sXG5cdG1pblRocmVzaG9sZCA9IDAsXG5cdG1heFRocmVzaG9sZCA9IEluZmluaXR5LFxuKSB7XG5cblx0aWYgKCAhIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3ggKSB7XG5cblx0XHRvdGhlckdlb21ldHJ5LmNvbXB1dGVCb3VuZGluZ0JveCgpO1xuXG5cdH1cblxuXHRvYmIuc2V0KCBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94Lm1pbiwgb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveC5tYXgsIGdlb21ldHJ5VG9CdmggKTtcblx0b2JiLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRjb25zdCBnZW9tZXRyeSA9IGJ2aC5nZW9tZXRyeTtcblx0Y29uc3QgcG9zID0gZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbjtcblx0Y29uc3QgaW5kZXggPSBnZW9tZXRyeS5pbmRleDtcblx0Y29uc3Qgb3RoZXJQb3MgPSBvdGhlckdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cdGNvbnN0IG90aGVySW5kZXggPSBvdGhlckdlb21ldHJ5LmluZGV4O1xuXHRjb25zdCB0cmlhbmdsZSA9IEV4dGVuZGVkVHJpYW5nbGVQb29sLmdldFByaW1pdGl2ZSgpO1xuXHRjb25zdCB0cmlhbmdsZTIgPSBFeHRlbmRlZFRyaWFuZ2xlUG9vbC5nZXRQcmltaXRpdmUoKTtcblxuXHRsZXQgdGVtcFRhcmdldDEgPSB0ZW1wMTtcblx0bGV0IHRlbXBUYXJnZXREZXN0MSA9IHRlbXAyO1xuXHRsZXQgdGVtcFRhcmdldDIgPSBudWxsO1xuXHRsZXQgdGVtcFRhcmdldERlc3QyID0gbnVsbDtcblxuXHRpZiAoIHRhcmdldDIgKSB7XG5cblx0XHR0ZW1wVGFyZ2V0MiA9IHRlbXAzO1xuXHRcdHRlbXBUYXJnZXREZXN0MiA9IHRlbXA0O1xuXG5cdH1cblxuXHRsZXQgY2xvc2VzdERpc3RhbmNlID0gSW5maW5pdHk7XG5cdGxldCBjbG9zZXN0RGlzdGFuY2VUcmlJbmRleCA9IG51bGw7XG5cdGxldCBjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4ID0gbnVsbDtcblx0dGVtcE1hdHJpeC5jb3B5KCBnZW9tZXRyeVRvQnZoICkuaW52ZXJ0KCk7XG5cdG9iYjIubWF0cml4LmNvcHkoIHRlbXBNYXRyaXggKTtcblx0YnZoLnNoYXBlY2FzdChcblx0XHR7XG5cblx0XHRcdGJvdW5kc1RyYXZlcnNlT3JkZXI6IGJveCA9PiB7XG5cblx0XHRcdFx0cmV0dXJuIG9iYi5kaXN0YW5jZVRvQm94KCBib3ggKTtcblxuXHRcdFx0fSxcblxuXHRcdFx0aW50ZXJzZWN0c0JvdW5kczogKCBib3gsIGlzTGVhZiwgc2NvcmUgKSA9PiB7XG5cblx0XHRcdFx0aWYgKCBzY29yZSA8IGNsb3Nlc3REaXN0YW5jZSAmJiBzY29yZSA8IG1heFRocmVzaG9sZCApIHtcblxuXHRcdFx0XHRcdC8vIGlmIHdlIGtub3cgdGhlIHRyaWFuZ2xlcyBvZiB0aGlzIGJvdW5kcyB3aWxsIGJlIGludGVyc2VjdGVkIG5leHQgdGhlblxuXHRcdFx0XHRcdC8vIHNhdmUgdGhlIGJvdW5kcyB0byB1c2UgZHVyaW5nIHRyaWFuZ2xlIGNoZWNrcy5cblx0XHRcdFx0XHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdFx0XHRcdFx0b2JiMi5taW4uY29weSggYm94Lm1pbiApO1xuXHRcdFx0XHRcdFx0b2JiMi5tYXguY29weSggYm94Lm1heCApO1xuXHRcdFx0XHRcdFx0b2JiMi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHR9XG5cblx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHR9LFxuXG5cdFx0XHRpbnRlcnNlY3RzUmFuZ2U6ICggb2Zmc2V0LCBjb3VudCApID0+IHtcblxuXHRcdFx0XHRpZiAoIG90aGVyR2VvbWV0cnkuYm91bmRzVHJlZSApIHtcblxuXHRcdFx0XHRcdC8vIGlmIHRoZSBvdGhlciBnZW9tZXRyeSBoYXMgYSBidmggdGhlbiB1c2UgdGhlIGFjY2VsZXJhdGVkIHBhdGggd2hlcmUgd2UgdXNlIHNoYXBlY2FzdCB0byBmaW5kXG5cdFx0XHRcdFx0Ly8gdGhlIGNsb3Nlc3QgYm91bmRzIGluIHRoZSBvdGhlciBnZW9tZXRyeSB0byBjaGVjay5cblx0XHRcdFx0XHRjb25zdCBvdGhlckJ2aCA9IG90aGVyR2VvbWV0cnkuYm91bmRzVHJlZTtcblx0XHRcdFx0XHRyZXR1cm4gb3RoZXJCdmguc2hhcGVjYXN0KCB7XG5cdFx0XHRcdFx0XHRib3VuZHNUcmF2ZXJzZU9yZGVyOiBib3ggPT4ge1xuXG5cdFx0XHRcdFx0XHRcdHJldHVybiBvYmIyLmRpc3RhbmNlVG9Cb3goIGJveCApO1xuXG5cdFx0XHRcdFx0XHR9LFxuXG5cdFx0XHRcdFx0XHRpbnRlcnNlY3RzQm91bmRzOiAoIGJveCwgaXNMZWFmLCBzY29yZSApID0+IHtcblxuXHRcdFx0XHRcdFx0XHRyZXR1cm4gc2NvcmUgPCBjbG9zZXN0RGlzdGFuY2UgJiYgc2NvcmUgPCBtYXhUaHJlc2hvbGQ7XG5cblx0XHRcdFx0XHRcdH0sXG5cblx0XHRcdFx0XHRcdGludGVyc2VjdHNSYW5nZTogKCBvdGhlck9mZnNldCwgb3RoZXJDb3VudCApID0+IHtcblxuXHRcdFx0XHRcdFx0XHRmb3IgKCBsZXQgaTIgPSBvdGhlck9mZnNldCwgbDIgPSBvdGhlck9mZnNldCArIG90aGVyQ291bnQ7IGkyIDwgbDI7IGkyICsrICkge1xuXG5cblx0XHRcdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCAzICogaTIsIG90aGVySW5kZXgsIG90aGVyUG9zICk7XG5cblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIuYS5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIuYi5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIuYy5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGw7IGkgKysgKSB7XG5cblxuXHRcdFx0XHRcdFx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCAzICogaSwgaW5kZXgsIHBvcyApO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRcdFx0XHRcdGNvbnN0IGRpc3QgPSB0cmlhbmdsZS5kaXN0YW5jZVRvVHJpYW5nbGUoIHRyaWFuZ2xlMiwgdGVtcFRhcmdldDEsIHRlbXBUYXJnZXQyICk7XG5cdFx0XHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBjbG9zZXN0RGlzdGFuY2UgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QxLmNvcHkoIHRlbXBUYXJnZXQxICk7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0aWYgKCB0ZW1wVGFyZ2V0RGVzdDIgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0XHR0ZW1wVGFyZ2V0RGVzdDIuY29weSggdGVtcFRhcmdldDIgKTtcblxuXHRcdFx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlID0gZGlzdDtcblx0XHRcdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSBpO1xuXHRcdFx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4ID0gaTI7XG5cblx0XHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHRcdFx0Ly8gc3RvcCB0cmF2ZXJzYWwgaWYgd2UgZmluZCBhIHBvaW50IHRoYXQncyB1bmRlciB0aGUgZ2l2ZW4gdGhyZXNob2xkXG5cdFx0XHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBtaW5UaHJlc2hvbGQgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdH0sXG5cdFx0XHRcdFx0fSApO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHQvLyBJZiBubyBib3VuZHMgdHJlZSB0aGVuIHdlJ2xsIGp1c3QgY2hlY2sgZXZlcnkgdHJpYW5nbGUuXG5cdFx0XHRcdFx0Y29uc3QgdHJpQ291bnQgPSBnZXRUcmlDb3VudCggb3RoZXJHZW9tZXRyeSApO1xuXHRcdFx0XHRcdGZvciAoIGxldCBpMiA9IDAsIGwyID0gdHJpQ291bnQ7IGkyIDwgbDI7IGkyICsrICkge1xuXG5cdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCAzICogaTIsIG90aGVySW5kZXgsIG90aGVyUG9zICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIuYS5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdHRyaWFuZ2xlMi5iLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLmMuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IG9mZnNldCArIGNvdW50OyBpIDwgbDsgaSArKyApIHtcblxuXG5cdFx0XHRcdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZSwgMyAqIGksIGluZGV4LCBwb3MgKTtcblxuXHRcdFx0XHRcdFx0XHR0cmlhbmdsZS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRcdFx0Y29uc3QgZGlzdCA9IHRyaWFuZ2xlLmRpc3RhbmNlVG9UcmlhbmdsZSggdHJpYW5nbGUyLCB0ZW1wVGFyZ2V0MSwgdGVtcFRhcmdldDIgKTtcblx0XHRcdFx0XHRcdFx0aWYgKCBkaXN0IDwgY2xvc2VzdERpc3RhbmNlICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QxLmNvcHkoIHRlbXBUYXJnZXQxICk7XG5cblx0XHRcdFx0XHRcdFx0XHRpZiAoIHRlbXBUYXJnZXREZXN0MiApIHtcblxuXHRcdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QyLmNvcHkoIHRlbXBUYXJnZXQyICk7XG5cblx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2UgPSBkaXN0O1xuXHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZVRyaUluZGV4ID0gaTtcblx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4ID0gaTI7XG5cblx0XHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0XHRcdC8vIHN0b3AgdHJhdmVyc2FsIGlmIHdlIGZpbmQgYSBwb2ludCB0aGF0J3MgdW5kZXIgdGhlIGdpdmVuIHRocmVzaG9sZFxuXHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBtaW5UaHJlc2hvbGQgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdH1cblxuXHRcdFx0XHR9XG5cblx0XHRcdH0sXG5cblx0XHR9XG5cblx0KTtcblxuXHRFeHRlbmRlZFRyaWFuZ2xlUG9vbC5yZWxlYXNlUHJpbWl0aXZlKCB0cmlhbmdsZSApO1xuXHRFeHRlbmRlZFRyaWFuZ2xlUG9vbC5yZWxlYXNlUHJpbWl0aXZlKCB0cmlhbmdsZTIgKTtcblxuXHRpZiAoIGNsb3Nlc3REaXN0YW5jZSA9PT0gSW5maW5pdHkgKSB7XG5cblx0XHRyZXR1cm4gbnVsbDtcblxuXHR9XG5cblx0aWYgKCAhIHRhcmdldDEucG9pbnQgKSB7XG5cblx0XHR0YXJnZXQxLnBvaW50ID0gdGVtcFRhcmdldERlc3QxLmNsb25lKCk7XG5cblx0fSBlbHNlIHtcblxuXHRcdHRhcmdldDEucG9pbnQuY29weSggdGVtcFRhcmdldERlc3QxICk7XG5cblx0fVxuXG5cdHRhcmdldDEuZGlzdGFuY2UgPSBjbG9zZXN0RGlzdGFuY2UsXG5cdHRhcmdldDEuZmFjZUluZGV4ID0gY2xvc2VzdERpc3RhbmNlVHJpSW5kZXg7XG5cblx0aWYgKCB0YXJnZXQyICkge1xuXG5cdFx0aWYgKCAhIHRhcmdldDIucG9pbnQgKSB0YXJnZXQyLnBvaW50ID0gdGVtcFRhcmdldERlc3QyLmNsb25lKCk7XG5cdFx0ZWxzZSB0YXJnZXQyLnBvaW50LmNvcHkoIHRlbXBUYXJnZXREZXN0MiApO1xuXHRcdHRhcmdldDIucG9pbnQuYXBwbHlNYXRyaXg0KCB0ZW1wTWF0cml4ICk7XG5cdFx0dGVtcFRhcmdldERlc3QxLmFwcGx5TWF0cml4NCggdGVtcE1hdHJpeCApO1xuXHRcdHRhcmdldDIuZGlzdGFuY2UgPSB0ZW1wVGFyZ2V0RGVzdDEuc3ViKCB0YXJnZXQyLnBvaW50ICkubGVuZ3RoKCk7XG5cdFx0dGFyZ2V0Mi5mYWNlSW5kZXggPSBjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4O1xuXG5cdH1cblxuXHRyZXR1cm4gdGFyZ2V0MTtcblxufVxuXG5leHBvcnQgeyBjbG9zZXN0UG9pbnRUb0dlb21ldHJ5IH07XG4iLCAiaW1wb3J0IHsgVUlOVDMyX1BFUl9OT0RFLCBCWVRFU19QRVJfTk9ERSB9IGZyb20gJy4uL0NvbnN0YW50cy5qcyc7XG5pbXBvcnQgeyBJU19MRUFGLCBPRkZTRVQsIENPVU5ULCBMRUZUX05PREUsIFJJR0hUX05PREUgfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcInJlZml0LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuZnVuY3Rpb24gcmVmaXRfaW5kaXJlY3QoIGJ2aCwgbm9kZUluZGljZXMgPSBudWxsICkge1xuXG5cdGlmICggbm9kZUluZGljZXMgJiYgQXJyYXkuaXNBcnJheSggbm9kZUluZGljZXMgKSApIHtcblxuXHRcdG5vZGVJbmRpY2VzID0gbmV3IFNldCggbm9kZUluZGljZXMgKTtcblxuXHR9XG5cblx0Y29uc3QgZ2VvbWV0cnkgPSBidmguZ2VvbWV0cnk7XG5cdGNvbnN0IGluZGV4QXJyID0gZ2VvbWV0cnkuaW5kZXggPyBnZW9tZXRyeS5pbmRleC5hcnJheSA6IG51bGw7XG5cdGNvbnN0IHBvc0F0dHIgPSBnZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXG5cdGxldCBidWZmZXIsIHVpbnQzMkFycmF5LCB1aW50MTZBcnJheSwgZmxvYXQzMkFycmF5O1xuXHRsZXQgYnl0ZU9mZnNldCA9IDA7XG5cdGNvbnN0IHJvb3RzID0gYnZoLl9yb290cztcblx0Zm9yICggbGV0IGkgPSAwLCBsID0gcm9vdHMubGVuZ3RoOyBpIDwgbDsgaSArKyApIHtcblxuXHRcdGJ1ZmZlciA9IHJvb3RzWyBpIF07XG5cdFx0dWludDMyQXJyYXkgPSBuZXcgVWludDMyQXJyYXkoIGJ1ZmZlciApO1xuXHRcdHVpbnQxNkFycmF5ID0gbmV3IFVpbnQxNkFycmF5KCBidWZmZXIgKTtcblx0XHRmbG9hdDMyQXJyYXkgPSBuZXcgRmxvYXQzMkFycmF5KCBidWZmZXIgKTtcblxuXHRcdF90cmF2ZXJzZSggMCwgYnl0ZU9mZnNldCApO1xuXHRcdGJ5dGVPZmZzZXQgKz0gYnVmZmVyLmJ5dGVMZW5ndGg7XG5cblx0fVxuXG5cdGZ1bmN0aW9uIF90cmF2ZXJzZSggbm9kZUluZGV4MzIsIGJ5dGVPZmZzZXQsIGZvcmNlID0gZmFsc2UgKSB7XG5cblx0XHRjb25zdCBub2RlSW5kZXgxNiA9IG5vZGVJbmRleDMyICogMjtcblx0XHRpZiAoIElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApICkge1xuXG5cdFx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdFx0Y29uc3QgY291bnQgPSBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblx0XHRcdGxldCBtaW54ID0gSW5maW5pdHk7XG5cdFx0XHRsZXQgbWlueSA9IEluZmluaXR5O1xuXHRcdFx0bGV0IG1pbnogPSBJbmZpbml0eTtcblx0XHRcdGxldCBtYXh4ID0gLSBJbmZpbml0eTtcblx0XHRcdGxldCBtYXh5ID0gLSBJbmZpbml0eTtcblx0XHRcdGxldCBtYXh6ID0gLSBJbmZpbml0eTtcblxuXHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0Y29uc3QgdCA9IDMgKiBidmgucmVzb2x2ZVRyaWFuZ2xlSW5kZXgoIGkgKTtcblx0XHRcdFx0Zm9yICggbGV0IGogPSAwOyBqIDwgMzsgaiArKyApIHtcblxuXHRcdFx0XHRcdGxldCBpbmRleCA9IHQgKyBqO1xuXHRcdFx0XHRcdGluZGV4ID0gaW5kZXhBcnIgPyBpbmRleEFyclsgaW5kZXggXSA6IGluZGV4O1xuXG5cdFx0XHRcdFx0Y29uc3QgeCA9IHBvc0F0dHIuZ2V0WCggaW5kZXggKTtcblx0XHRcdFx0XHRjb25zdCB5ID0gcG9zQXR0ci5nZXRZKCBpbmRleCApO1xuXHRcdFx0XHRcdGNvbnN0IHogPSBwb3NBdHRyLmdldFooIGluZGV4ICk7XG5cblx0XHRcdFx0XHRpZiAoIHggPCBtaW54ICkgbWlueCA9IHg7XG5cdFx0XHRcdFx0aWYgKCB4ID4gbWF4eCApIG1heHggPSB4O1xuXG5cdFx0XHRcdFx0aWYgKCB5IDwgbWlueSApIG1pbnkgPSB5O1xuXHRcdFx0XHRcdGlmICggeSA+IG1heHkgKSBtYXh5ID0geTtcblxuXHRcdFx0XHRcdGlmICggeiA8IG1pbnogKSBtaW56ID0gejtcblx0XHRcdFx0XHRpZiAoIHogPiBtYXh6ICkgbWF4eiA9IHo7XG5cblxuXHRcdFx0XHR9XG5cblx0XHRcdH1cblxuXG5cdFx0XHRpZiAoXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAwIF0gIT09IG1pbnggfHxcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDEgXSAhPT0gbWlueSB8fFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMiBdICE9PSBtaW56IHx8XG5cblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDMgXSAhPT0gbWF4eCB8fFxuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNCBdICE9PSBtYXh5IHx8XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyA1IF0gIT09IG1heHpcblx0XHRcdCkge1xuXG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyAwIF0gPSBtaW54O1xuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgMSBdID0gbWlueTtcblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDIgXSA9IG1pbno7XG5cblx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIDMgXSA9IG1heHg7XG5cdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyA0IF0gPSBtYXh5O1xuXHRcdFx0XHRmbG9hdDMyQXJyYXlbIG5vZGVJbmRleDMyICsgNSBdID0gbWF4ejtcblxuXHRcdFx0XHRyZXR1cm4gdHJ1ZTtcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHRyZXR1cm4gZmFsc2U7XG5cblx0XHRcdH1cblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdGNvbnN0IGxlZnQgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0XHRjb25zdCByaWdodCA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0XHQvLyB0aGUgaWRlbnRpZnlpbmcgbm9kZSBpbmRpY2VzIHByb3ZpZGVkIGJ5IHRoZSBzaGFwZWNhc3QgZnVuY3Rpb24gaW5jbHVkZSBvZmZzZXRzIG9mIGFsbFxuXHRcdFx0Ly8gcm9vdCBidWZmZXJzIHRvIGd1YXJhbnRlZSB0aGV5J3JlIHVuaXF1ZSBiZXR3ZWVuIHJvb3RzIHNvIG9mZnNldCBsZWZ0IGFuZCByaWdodCBpbmRpY2VzIGhlcmUuXG5cdFx0XHRsZXQgZm9yY2VDaGlsZHJlbiA9IGZvcmNlO1xuXHRcdFx0bGV0IGluY2x1ZGVzTGVmdCA9IGZhbHNlO1xuXHRcdFx0bGV0IGluY2x1ZGVzUmlnaHQgPSBmYWxzZTtcblxuXHRcdFx0aWYgKCBub2RlSW5kaWNlcyApIHtcblxuXHRcdFx0XHQvLyBpZiB3ZSBzZWUgdGhhdCBuZWl0aGVyIHRoZSBsZWZ0IG9yIHJpZ2h0IGNoaWxkIGFyZSBpbmNsdWRlZCBpbiB0aGUgc2V0IHRoYXQgbmVlZCB0byBiZSB1cGRhdGVkXG5cdFx0XHRcdC8vIHRoZW4gd2UgYXNzdW1lIHRoYXQgYWxsIGNoaWxkcmVuIG5lZWQgdG8gYmUgdXBkYXRlZC5cblx0XHRcdFx0aWYgKCAhIGZvcmNlQ2hpbGRyZW4gKSB7XG5cblx0XHRcdFx0XHRjb25zdCBsZWZ0Tm9kZUlkID0gbGVmdCAvIFVJTlQzMl9QRVJfTk9ERSArIGJ5dGVPZmZzZXQgLyBCWVRFU19QRVJfTk9ERTtcblx0XHRcdFx0XHRjb25zdCByaWdodE5vZGVJZCA9IHJpZ2h0IC8gVUlOVDMyX1BFUl9OT0RFICsgYnl0ZU9mZnNldCAvIEJZVEVTX1BFUl9OT0RFO1xuXHRcdFx0XHRcdGluY2x1ZGVzTGVmdCA9IG5vZGVJbmRpY2VzLmhhcyggbGVmdE5vZGVJZCApO1xuXHRcdFx0XHRcdGluY2x1ZGVzUmlnaHQgPSBub2RlSW5kaWNlcy5oYXMoIHJpZ2h0Tm9kZUlkICk7XG5cdFx0XHRcdFx0Zm9yY2VDaGlsZHJlbiA9ICEgaW5jbHVkZXNMZWZ0ICYmICEgaW5jbHVkZXNSaWdodDtcblxuXHRcdFx0XHR9XG5cblx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0aW5jbHVkZXNMZWZ0ID0gdHJ1ZTtcblx0XHRcdFx0aW5jbHVkZXNSaWdodCA9IHRydWU7XG5cblx0XHRcdH1cblxuXHRcdFx0Y29uc3QgdHJhdmVyc2VMZWZ0ID0gZm9yY2VDaGlsZHJlbiB8fCBpbmNsdWRlc0xlZnQ7XG5cdFx0XHRjb25zdCB0cmF2ZXJzZVJpZ2h0ID0gZm9yY2VDaGlsZHJlbiB8fCBpbmNsdWRlc1JpZ2h0O1xuXG5cdFx0XHRsZXQgbGVmdENoYW5nZSA9IGZhbHNlO1xuXHRcdFx0aWYgKCB0cmF2ZXJzZUxlZnQgKSB7XG5cblx0XHRcdFx0bGVmdENoYW5nZSA9IF90cmF2ZXJzZSggbGVmdCwgYnl0ZU9mZnNldCwgZm9yY2VDaGlsZHJlbiApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGxldCByaWdodENoYW5nZSA9IGZhbHNlO1xuXHRcdFx0aWYgKCB0cmF2ZXJzZVJpZ2h0ICkge1xuXG5cdFx0XHRcdHJpZ2h0Q2hhbmdlID0gX3RyYXZlcnNlKCByaWdodCwgYnl0ZU9mZnNldCwgZm9yY2VDaGlsZHJlbiApO1xuXG5cdFx0XHR9XG5cblx0XHRcdGNvbnN0IGRpZENoYW5nZSA9IGxlZnRDaGFuZ2UgfHwgcmlnaHRDaGFuZ2U7XG5cdFx0XHRpZiAoIGRpZENoYW5nZSApIHtcblxuXHRcdFx0XHRmb3IgKCBsZXQgaSA9IDA7IGkgPCAzOyBpICsrICkge1xuXG5cdFx0XHRcdFx0Y29uc3QgbGVmdF9pID0gbGVmdCArIGk7XG5cdFx0XHRcdFx0Y29uc3QgcmlnaHRfaSA9IHJpZ2h0ICsgaTtcblx0XHRcdFx0XHRjb25zdCBtaW5MZWZ0VmFsdWUgPSBmbG9hdDMyQXJyYXlbIGxlZnRfaSBdO1xuXHRcdFx0XHRcdGNvbnN0IG1heExlZnRWYWx1ZSA9IGZsb2F0MzJBcnJheVsgbGVmdF9pICsgMyBdO1xuXHRcdFx0XHRcdGNvbnN0IG1pblJpZ2h0VmFsdWUgPSBmbG9hdDMyQXJyYXlbIHJpZ2h0X2kgXTtcblx0XHRcdFx0XHRjb25zdCBtYXhSaWdodFZhbHVlID0gZmxvYXQzMkFycmF5WyByaWdodF9pICsgMyBdO1xuXG5cdFx0XHRcdFx0ZmxvYXQzMkFycmF5WyBub2RlSW5kZXgzMiArIGkgXSA9IG1pbkxlZnRWYWx1ZSA8IG1pblJpZ2h0VmFsdWUgPyBtaW5MZWZ0VmFsdWUgOiBtaW5SaWdodFZhbHVlO1xuXHRcdFx0XHRcdGZsb2F0MzJBcnJheVsgbm9kZUluZGV4MzIgKyBpICsgMyBdID0gbWF4TGVmdFZhbHVlID4gbWF4UmlnaHRWYWx1ZSA/IG1heExlZnRWYWx1ZSA6IG1heFJpZ2h0VmFsdWU7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHR9XG5cblx0XHRcdHJldHVybiBkaWRDaGFuZ2U7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IHJlZml0X2luZGlyZWN0IH07XG4iLCAiaW1wb3J0IHsgaW50ZXJzZWN0c05vZGVCb3VuZHMgfSBmcm9tICcuLi91dGlscy9pbnRlcnNlY3RVdGlscy5qcyc7XG5pbXBvcnQgeyBJU19MRUFGLCBPRkZTRVQsIENPVU5ULCBMRUZUX05PREUsIFJJR0hUX05PREUgfSBmcm9tICcuLi91dGlscy9ub2RlQnVmZmVyVXRpbHMuanMnO1xuaW1wb3J0IHsgQnVmZmVyU3RhY2sgfSBmcm9tICcuLi91dGlscy9CdWZmZXJTdGFjay5qcyc7XG5pbXBvcnQgJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzLmdlbmVyYXRlZC5qcyc7XG5pbXBvcnQgeyBpbnRlcnNlY3RUcmlzX2luZGlyZWN0IH0gZnJvbSAnLi4vdXRpbHMvaXRlcmF0aW9uVXRpbHNfaW5kaXJlY3QuZ2VuZXJhdGVkLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcInJheWNhc3QudGVtcGxhdGUuanNcIi4gKi9cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbmZ1bmN0aW9uIHJheWNhc3RfaW5kaXJlY3QoIGJ2aCwgcm9vdCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICkge1xuXG5cdEJ1ZmZlclN0YWNrLnNldEJ1ZmZlciggYnZoLl9yb290c1sgcm9vdCBdICk7XG5cdGlmICggaW50ZXJzZWN0c05vZGVCb3VuZHMoIDAsIEJ1ZmZlclN0YWNrLmZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKSApIHtcblxuXHRcdF9yYXljYXN0KCAwLCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIGludGVyc2VjdHMsIG5lYXIsIGZhciApO1xuXG5cdH1cblxuXHRCdWZmZXJTdGFjay5jbGVhckJ1ZmZlcigpO1xuXG59XG5cbmZ1bmN0aW9uIF9yYXljYXN0KCBub2RlSW5kZXgzMiwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKSB7XG5cblx0Y29uc3QgeyBmbG9hdDMyQXJyYXksIHVpbnQxNkFycmF5LCB1aW50MzJBcnJheSB9ID0gQnVmZmVyU3RhY2s7XG5cdGNvbnN0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXHRjb25zdCBpc0xlYWYgPSBJU19MRUFGKCBub2RlSW5kZXgxNiwgdWludDE2QXJyYXkgKTtcblx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cdFx0aW50ZXJzZWN0VHJpc19pbmRpcmVjdCggYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBvZmZzZXQsIGNvdW50LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXG5cdH0gZWxzZSB7XG5cblx0XHRjb25zdCBsZWZ0SW5kZXggPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggbGVmdEluZGV4LCBmbG9hdDMyQXJyYXksIHJheSwgbmVhciwgZmFyICkgKSB7XG5cblx0XHRcdF9yYXljYXN0KCBsZWZ0SW5kZXgsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgaW50ZXJzZWN0cywgbmVhciwgZmFyICk7XG5cblx0XHR9XG5cblx0XHRjb25zdCByaWdodEluZGV4ID0gUklHSFRfTk9ERSggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggcmlnaHRJbmRleCwgZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0XHRfcmF5Y2FzdCggcmlnaHRJbmRleCwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBpbnRlcnNlY3RzLCBuZWFyLCBmYXIgKTtcblxuXHRcdH1cblxuXHR9XG5cbn1cblxuZXhwb3J0IHsgcmF5Y2FzdF9pbmRpcmVjdCB9O1xuIiwgImltcG9ydCB7IElTX0xFQUYsIE9GRlNFVCwgQ09VTlQsIFNQTElUX0FYSVMsIExFRlRfTk9ERSwgUklHSFRfTk9ERSB9IGZyb20gJy4uL3V0aWxzL25vZGVCdWZmZXJVdGlscy5qcyc7XG5pbXBvcnQgeyBCdWZmZXJTdGFjayB9IGZyb20gJy4uL3V0aWxzL0J1ZmZlclN0YWNrLmpzJztcbmltcG9ydCB7IGludGVyc2VjdHNOb2RlQm91bmRzIH0gZnJvbSAnLi4vdXRpbHMvaW50ZXJzZWN0VXRpbHMuanMnO1xuaW1wb3J0ICcuLi91dGlscy9pdGVyYXRpb25VdGlscy5nZW5lcmF0ZWQuanMnO1xuaW1wb3J0IHsgaW50ZXJzZWN0Q2xvc2VzdFRyaV9pbmRpcmVjdCB9IGZyb20gJy4uL3V0aWxzL2l0ZXJhdGlvblV0aWxzX2luZGlyZWN0LmdlbmVyYXRlZC5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cbi8qIFRoaXMgZmlsZSBpcyBnZW5lcmF0ZWQgZnJvbSBcInJheWNhc3RGaXJzdC50ZW1wbGF0ZS5qc1wiLiAqL1xuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5jb25zdCBfeHl6RmllbGRzID0gWyAneCcsICd5JywgJ3onIF07XG5cbmZ1bmN0aW9uIHJheWNhc3RGaXJzdF9pbmRpcmVjdCggYnZoLCByb290LCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKSB7XG5cblx0QnVmZmVyU3RhY2suc2V0QnVmZmVyKCBidmguX3Jvb3RzWyByb290IF0gKTtcblxuXHRsZXQgcmVzdWx0ID0gbnVsbDtcblx0aWYgKCBpbnRlcnNlY3RzTm9kZUJvdW5kcyggMCwgQnVmZmVyU3RhY2suZmxvYXQzMkFycmF5LCByYXksIG5lYXIsIGZhciApICkge1xuXG5cdFx0cmVzdWx0ID0gX3JheWNhc3RGaXJzdCggMCwgYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBuZWFyLCBmYXIgKTtcblxuXHR9XG5cblx0QnVmZmVyU3RhY2suY2xlYXJCdWZmZXIoKTtcblxuXHRyZXR1cm4gcmVzdWx0O1xuXG59XG5cbmZ1bmN0aW9uIF9yYXljYXN0Rmlyc3QoIG5vZGVJbmRleDMyLCBidmgsIG1hdGVyaWFsT3JTaWRlLCByYXksIG5lYXIsIGZhciApIHtcblxuXHRjb25zdCB7IGZsb2F0MzJBcnJheSwgdWludDE2QXJyYXksIHVpbnQzMkFycmF5IH0gPSBCdWZmZXJTdGFjaztcblx0bGV0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdGNvbnN0IGlzTGVhZiA9IElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdGNvbnN0IG9mZnNldCA9IE9GRlNFVCggbm9kZUluZGV4MzIsIHVpbnQzMkFycmF5ICk7XG5cdFx0Y29uc3QgY291bnQgPSBDT1VOVCggbm9kZUluZGV4MTYsIHVpbnQxNkFycmF5ICk7XG5cblx0XHRyZXR1cm4gaW50ZXJzZWN0Q2xvc2VzdFRyaV9pbmRpcmVjdCggYnZoLCBtYXRlcmlhbE9yU2lkZSwgcmF5LCBvZmZzZXQsIGNvdW50LCBuZWFyLCBmYXIgKTtcblxuXG5cdH0gZWxzZSB7XG5cblx0XHQvLyBjb25zaWRlciB0aGUgcG9zaXRpb24gb2YgdGhlIHNwbGl0IHBsYW5lIHdpdGggcmVzcGVjdCB0byB0aGUgb25jb21pbmcgcmF5OyB3aGljaGV2ZXIgZGlyZWN0aW9uXG5cdFx0Ly8gdGhlIHJheSBpcyBjb21pbmcgZnJvbSwgbG9vayBmb3IgYW4gaW50ZXJzZWN0aW9uIGFtb25nIHRoYXQgc2lkZSBvZiB0aGUgdHJlZSBmaXJzdFxuXHRcdGNvbnN0IHNwbGl0QXhpcyA9IFNQTElUX0FYSVMoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IHh5ekF4aXMgPSBfeHl6RmllbGRzWyBzcGxpdEF4aXMgXTtcblx0XHRjb25zdCByYXlEaXIgPSByYXkuZGlyZWN0aW9uWyB4eXpBeGlzIF07XG5cdFx0Y29uc3QgbGVmdFRvUmlnaHQgPSByYXlEaXIgPj0gMDtcblxuXHRcdC8vIGMxIGlzIHRoZSBjaGlsZCB0byBjaGVjayBmaXJzdFxuXHRcdGxldCBjMSwgYzI7XG5cdFx0aWYgKCBsZWZ0VG9SaWdodCApIHtcblxuXHRcdFx0YzEgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0XHRjMiA9IFJJR0hUX05PREUoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0YzEgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblx0XHRcdGMyID0gTEVGVF9OT0RFKCBub2RlSW5kZXgzMiApO1xuXG5cdFx0fVxuXG5cdFx0Y29uc3QgYzFJbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RzTm9kZUJvdW5kcyggYzEsIGZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKTtcblx0XHRjb25zdCBjMVJlc3VsdCA9IGMxSW50ZXJzZWN0aW9uID8gX3JheWNhc3RGaXJzdCggYzEsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICkgOiBudWxsO1xuXG5cdFx0Ly8gaWYgd2UgZ290IGFuIGludGVyc2VjdGlvbiBpbiB0aGUgZmlyc3Qgbm9kZSBhbmQgaXQncyBjbG9zZXIgdGhhbiB0aGUgc2Vjb25kIG5vZGUncyBib3VuZGluZ1xuXHRcdC8vIGJveCwgd2UgZG9uJ3QgbmVlZCB0byBjb25zaWRlciB0aGUgc2Vjb25kIG5vZGUgYmVjYXVzZSBpdCBjb3VsZG4ndCBwb3NzaWJseSBiZSBhIGJldHRlciByZXN1bHRcblx0XHRpZiAoIGMxUmVzdWx0ICkge1xuXG5cdFx0XHQvLyBjaGVjayBpZiB0aGUgcG9pbnQgaXMgd2l0aGluIHRoZSBzZWNvbmQgYm91bmRzXG5cdFx0XHQvLyBcInBvaW50XCIgaXMgaW4gdGhlIGxvY2FsIGZyYW1lIG9mIHRoZSBidmhcblx0XHRcdGNvbnN0IHBvaW50ID0gYzFSZXN1bHQucG9pbnRbIHh5ekF4aXMgXTtcblx0XHRcdGNvbnN0IGlzT3V0c2lkZSA9IGxlZnRUb1JpZ2h0ID9cblx0XHRcdFx0cG9pbnQgPD0gZmxvYXQzMkFycmF5WyBjMiArIHNwbGl0QXhpcyBdIDogLy8gbWluIGJvdW5kaW5nIGRhdGFcblx0XHRcdFx0cG9pbnQgPj0gZmxvYXQzMkFycmF5WyBjMiArIHNwbGl0QXhpcyArIDMgXTsgLy8gbWF4IGJvdW5kaW5nIGRhdGFcblxuXHRcdFx0aWYgKCBpc091dHNpZGUgKSB7XG5cblx0XHRcdFx0cmV0dXJuIGMxUmVzdWx0O1xuXG5cdFx0XHR9XG5cblx0XHR9XG5cblx0XHQvLyBlaXRoZXIgdGhlcmUgd2FzIG5vIGludGVyc2VjdGlvbiBpbiB0aGUgZmlyc3Qgbm9kZSwgb3IgdGhlcmUgY291bGQgc3RpbGwgYmUgYSBjbG9zZXJcblx0XHQvLyBpbnRlcnNlY3Rpb24gaW4gdGhlIHNlY29uZCwgc28gY2hlY2sgdGhlIHNlY29uZCBub2RlIGFuZCB0aGVuIHRha2UgdGhlIGJldHRlciBvZiB0aGUgdHdvXG5cdFx0Y29uc3QgYzJJbnRlcnNlY3Rpb24gPSBpbnRlcnNlY3RzTm9kZUJvdW5kcyggYzIsIGZsb2F0MzJBcnJheSwgcmF5LCBuZWFyLCBmYXIgKTtcblx0XHRjb25zdCBjMlJlc3VsdCA9IGMySW50ZXJzZWN0aW9uID8gX3JheWNhc3RGaXJzdCggYzIsIGJ2aCwgbWF0ZXJpYWxPclNpZGUsIHJheSwgbmVhciwgZmFyICkgOiBudWxsO1xuXG5cdFx0aWYgKCBjMVJlc3VsdCAmJiBjMlJlc3VsdCApIHtcblxuXHRcdFx0cmV0dXJuIGMxUmVzdWx0LmRpc3RhbmNlIDw9IGMyUmVzdWx0LmRpc3RhbmNlID8gYzFSZXN1bHQgOiBjMlJlc3VsdDtcblxuXHRcdH0gZWxzZSB7XG5cblx0XHRcdHJldHVybiBjMVJlc3VsdCB8fCBjMlJlc3VsdCB8fCBudWxsO1xuXG5cdFx0fVxuXG5cdH1cblxufVxuXG5leHBvcnQgeyByYXljYXN0Rmlyc3RfaW5kaXJlY3QgfTtcbiIsICJpbXBvcnQgeyBCb3gzLCBNYXRyaXg0IH0gZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgT3JpZW50ZWRCb3ggfSBmcm9tICcuLi8uLi9tYXRoL09yaWVudGVkQm94LmpzJztcbmltcG9ydCB7IEV4dGVuZGVkVHJpYW5nbGUgfSBmcm9tICcuLi8uLi9tYXRoL0V4dGVuZGVkVHJpYW5nbGUuanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi8uLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBhcnJheVRvQm94IH0gZnJvbSAnLi4vLi4vdXRpbHMvQXJyYXlCb3hVdGlsaXRpZXMuanMnO1xuaW1wb3J0IHsgSVNfTEVBRiwgT0ZGU0VULCBDT1VOVCwgQk9VTkRJTkdfREFUQV9JTkRFWCwgTEVGVF9OT0RFLCBSSUdIVF9OT0RFIH0gZnJvbSAnLi4vdXRpbHMvbm9kZUJ1ZmZlclV0aWxzLmpzJztcbmltcG9ydCB7IEJ1ZmZlclN0YWNrIH0gZnJvbSAnLi4vdXRpbHMvQnVmZmVyU3RhY2suanMnO1xuaW1wb3J0IHsgZ2V0VHJpQ291bnQgfSBmcm9tICcuLi9idWlsZC9nZW9tZXRyeVV0aWxzLmpzJztcblxuLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuLyogVGhpcyBmaWxlIGlzIGdlbmVyYXRlZCBmcm9tIFwiaW50ZXJzZWN0c0dlb21ldHJ5LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBlc2xpbnQtZGlzYWJsZSBpbmRlbnQgKi9cblxuY29uc3QgYm91bmRpbmdCb3ggPSAvKiBAX19QVVJFX18gKi8gbmV3IEJveDMoKTtcbmNvbnN0IHRyaWFuZ2xlID0gLyogQF9fUFVSRV9fICovIG5ldyBFeHRlbmRlZFRyaWFuZ2xlKCk7XG5jb25zdCB0cmlhbmdsZTIgPSAvKiBAX19QVVJFX18gKi8gbmV3IEV4dGVuZGVkVHJpYW5nbGUoKTtcbmNvbnN0IGludmVydGVkTWF0ID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXRyaXg0KCk7XG5cbmNvbnN0IG9iYiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgT3JpZW50ZWRCb3goKTtcbmNvbnN0IG9iYjIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5cbmZ1bmN0aW9uIGludGVyc2VjdHNHZW9tZXRyeV9pbmRpcmVjdCggYnZoLCByb290LCBvdGhlckdlb21ldHJ5LCBnZW9tZXRyeVRvQnZoICkge1xuXG5cdEJ1ZmZlclN0YWNrLnNldEJ1ZmZlciggYnZoLl9yb290c1sgcm9vdCBdICk7XG5cdGNvbnN0IHJlc3VsdCA9IF9pbnRlcnNlY3RzR2VvbWV0cnkoIDAsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCApO1xuXHRCdWZmZXJTdGFjay5jbGVhckJ1ZmZlcigpO1xuXG5cdHJldHVybiByZXN1bHQ7XG5cbn1cblxuZnVuY3Rpb24gX2ludGVyc2VjdHNHZW9tZXRyeSggbm9kZUluZGV4MzIsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCwgY2FjaGVkT2JiID0gbnVsbCApIHtcblxuXHRjb25zdCB7IGZsb2F0MzJBcnJheSwgdWludDE2QXJyYXksIHVpbnQzMkFycmF5IH0gPSBCdWZmZXJTdGFjaztcblx0bGV0IG5vZGVJbmRleDE2ID0gbm9kZUluZGV4MzIgKiAyO1xuXG5cdGlmICggY2FjaGVkT2JiID09PSBudWxsICkge1xuXG5cdFx0aWYgKCAhIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3ggKSB7XG5cblx0XHRcdG90aGVyR2VvbWV0cnkuY29tcHV0ZUJvdW5kaW5nQm94KCk7XG5cblx0XHR9XG5cblx0XHRvYmIuc2V0KCBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94Lm1pbiwgb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveC5tYXgsIGdlb21ldHJ5VG9CdmggKTtcblx0XHRjYWNoZWRPYmIgPSBvYmI7XG5cblx0fVxuXG5cdGNvbnN0IGlzTGVhZiA9IElTX0xFQUYoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXHRpZiAoIGlzTGVhZiApIHtcblxuXHRcdGNvbnN0IHRoaXNHZW9tZXRyeSA9IGJ2aC5nZW9tZXRyeTtcblx0XHRjb25zdCB0aGlzSW5kZXggPSB0aGlzR2VvbWV0cnkuaW5kZXg7XG5cdFx0Y29uc3QgdGhpc1BvcyA9IHRoaXNHZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXG5cdFx0Y29uc3Qgb3RoZXJJbmRleCA9IG90aGVyR2VvbWV0cnkuaW5kZXg7XG5cdFx0Y29uc3Qgb3RoZXJQb3MgPSBvdGhlckdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cblx0XHRjb25zdCBvZmZzZXQgPSBPRkZTRVQoIG5vZGVJbmRleDMyLCB1aW50MzJBcnJheSApO1xuXHRcdGNvbnN0IGNvdW50ID0gQ09VTlQoIG5vZGVJbmRleDE2LCB1aW50MTZBcnJheSApO1xuXG5cdFx0Ly8gZ2V0IHRoZSBpbnZlcnNlIG9mIHRoZSBnZW9tZXRyeSBtYXRyaXggc28gd2UgY2FuIHRyYW5zZm9ybSBvdXIgdHJpYW5nbGVzIGludG8gdGhlXG5cdFx0Ly8gZ2VvbWV0cnkgc3BhY2Ugd2UncmUgdHJ5aW5nIHRvIHRlc3QuIFdlIGFzc3VtZSB0aGVyZSBhcmUgZmV3ZXIgdHJpYW5nbGVzIGJlaW5nIGNoZWNrZWRcblx0XHQvLyBoZXJlLlxuXHRcdGludmVydGVkTWF0LmNvcHkoIGdlb21ldHJ5VG9CdmggKS5pbnZlcnQoKTtcblxuXHRcdGlmICggb3RoZXJHZW9tZXRyeS5ib3VuZHNUcmVlICkge1xuXG5cdFx0XHQvLyBpZiB0aGVyZSdzIGEgYm91bmRzIHRyZWVcblx0XHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIG5vZGVJbmRleDMyICksIGZsb2F0MzJBcnJheSwgb2JiMiApO1xuXHRcdFx0b2JiMi5tYXRyaXguY29weSggaW52ZXJ0ZWRNYXQgKTtcblx0XHRcdG9iYjIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHQvLyBUT0RPOiB1c2UgYSB0cmlhbmdsZSBpdGVyYXRpb24gZnVuY3Rpb24gaGVyZVxuXHRcdFx0Y29uc3QgcmVzID0gb3RoZXJHZW9tZXRyeS5ib3VuZHNUcmVlLnNoYXBlY2FzdCgge1xuXG5cdFx0XHRcdGludGVyc2VjdHNCb3VuZHM6IGJveCA9PiBvYmIyLmludGVyc2VjdHNCb3goIGJveCApLFxuXG5cdFx0XHRcdGludGVyc2VjdHNUcmlhbmdsZTogdHJpID0+IHtcblxuXHRcdFx0XHRcdHRyaS5hLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdHRyaS5iLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdHRyaS5jLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdHRyaS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IGNvdW50ICsgb2Zmc2V0OyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0XHRcdFx0Ly8gdGhpcyB0cmlhbmdsZSBuZWVkcyB0byBiZSB0cmFuc2Zvcm1lZCBpbnRvIHRoZSBjdXJyZW50IEJWSCBjb29yZGluYXRlIGZyYW1lXG5cdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCAzICogYnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpICksIHRoaXNJbmRleCwgdGhpc1BvcyApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblx0XHRcdFx0XHRcdGlmICggdHJpLmludGVyc2VjdHNUcmlhbmdsZSggdHJpYW5nbGUyICkgKSB7XG5cblx0XHRcdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdH1cblxuXG5cdFx0XHRcdFx0cmV0dXJuIGZhbHNlO1xuXG5cdFx0XHRcdH1cblxuXHRcdFx0fSApO1xuXG5cdFx0XHRyZXR1cm4gcmVzO1xuXG5cdFx0fSBlbHNlIHtcblxuXHRcdFx0Ly8gaWYgd2UncmUganVzdCBkZWFsaW5nIHdpdGggcmF3IGdlb21ldHJ5XG5cdFx0XHRjb25zdCBvdGhlclRyaWFuZ2xlQ291bnQgPSBnZXRUcmlDb3VudCggb3RoZXJHZW9tZXRyeSApO1xuXG5cdFx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IGNvdW50ICsgb2Zmc2V0OyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0XHQvLyB0aGlzIHRyaWFuZ2xlIG5lZWRzIHRvIGJlIHRyYW5zZm9ybWVkIGludG8gdGhlIGN1cnJlbnQgQlZIIGNvb3JkaW5hdGUgZnJhbWVcblx0XHRcdFx0Y29uc3QgdGkgPSBidmgucmVzb2x2ZVRyaWFuZ2xlSW5kZXgoIGkgKTtcblx0XHRcdFx0c2V0VHJpYW5nbGUoIHRyaWFuZ2xlLCAzICogdGksIHRoaXNJbmRleCwgdGhpc1BvcyApO1xuXG5cblx0XHRcdFx0dHJpYW5nbGUuYS5hcHBseU1hdHJpeDQoIGludmVydGVkTWF0ICk7XG5cdFx0XHRcdHRyaWFuZ2xlLmIuYXBwbHlNYXRyaXg0KCBpbnZlcnRlZE1hdCApO1xuXHRcdFx0XHR0cmlhbmdsZS5jLmFwcGx5TWF0cml4NCggaW52ZXJ0ZWRNYXQgKTtcblx0XHRcdFx0dHJpYW5nbGUubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdGZvciAoIGxldCBpMiA9IDAsIGwyID0gb3RoZXJUcmlhbmdsZUNvdW50ICogMzsgaTIgPCBsMjsgaTIgKz0gMyApIHtcblxuXHRcdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZTIsIGkyLCBvdGhlckluZGV4LCBvdGhlclBvcyApO1xuXHRcdFx0XHRcdHRyaWFuZ2xlMi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRpZiAoIHRyaWFuZ2xlLmludGVyc2VjdHNUcmlhbmdsZSggdHJpYW5nbGUyICkgKSB7XG5cblx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fVxuXG5cblx0XHR9XG5cblx0fSBlbHNlIHtcblxuXHRcdGNvbnN0IGxlZnQgPSBMRUZUX05PREUoIG5vZGVJbmRleDMyICk7XG5cdFx0Y29uc3QgcmlnaHQgPSBSSUdIVF9OT0RFKCBub2RlSW5kZXgzMiwgdWludDMyQXJyYXkgKTtcblxuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIGxlZnQgKSwgZmxvYXQzMkFycmF5LCBib3VuZGluZ0JveCApO1xuXHRcdGNvbnN0IGxlZnRJbnRlcnNlY3Rpb24gPVxuXHRcdFx0Y2FjaGVkT2JiLmludGVyc2VjdHNCb3goIGJvdW5kaW5nQm94ICkgJiZcblx0XHRcdF9pbnRlcnNlY3RzR2VvbWV0cnkoIGxlZnQsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCwgY2FjaGVkT2JiICk7XG5cblx0XHRpZiAoIGxlZnRJbnRlcnNlY3Rpb24gKSByZXR1cm4gdHJ1ZTtcblxuXHRcdGFycmF5VG9Cb3goIEJPVU5ESU5HX0RBVEFfSU5ERVgoIHJpZ2h0ICksIGZsb2F0MzJBcnJheSwgYm91bmRpbmdCb3ggKTtcblx0XHRjb25zdCByaWdodEludGVyc2VjdGlvbiA9XG5cdFx0XHRjYWNoZWRPYmIuaW50ZXJzZWN0c0JveCggYm91bmRpbmdCb3ggKSAmJlxuXHRcdFx0X2ludGVyc2VjdHNHZW9tZXRyeSggcmlnaHQsIGJ2aCwgb3RoZXJHZW9tZXRyeSwgZ2VvbWV0cnlUb0J2aCwgY2FjaGVkT2JiICk7XG5cblx0XHRpZiAoIHJpZ2h0SW50ZXJzZWN0aW9uICkgcmV0dXJuIHRydWU7XG5cblx0XHRyZXR1cm4gZmFsc2U7XG5cblx0fVxuXG59XG5cbmV4cG9ydCB7IGludGVyc2VjdHNHZW9tZXRyeV9pbmRpcmVjdCB9O1xuIiwgImltcG9ydCB7IE1hdHJpeDQsIFZlY3RvcjMgfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmllbnRlZEJveCB9IGZyb20gJy4uLy4uL21hdGgvT3JpZW50ZWRCb3guanMnO1xuaW1wb3J0IHsgc2V0VHJpYW5nbGUgfSBmcm9tICcuLi8uLi91dGlscy9UcmlhbmdsZVV0aWxpdGllcy5qcyc7XG5pbXBvcnQgeyBnZXRUcmlDb3VudCB9IGZyb20gJy4uL2J1aWxkL2dlb21ldHJ5VXRpbHMuanMnO1xuaW1wb3J0IHsgRXh0ZW5kZWRUcmlhbmdsZVBvb2wgfSBmcm9tICcuLi8uLi91dGlscy9FeHRlbmRlZFRyaWFuZ2xlUG9vbC5qcyc7XG5cbi8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG4vKiBUaGlzIGZpbGUgaXMgZ2VuZXJhdGVkIGZyb20gXCJjbG9zZXN0UG9pbnRUb0dlb21ldHJ5LnRlbXBsYXRlLmpzXCIuICovXG4vKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG5jb25zdCB0ZW1wTWF0cml4ID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXRyaXg0KCk7XG5jb25zdCBvYmIgPSAvKiBAX19QVVJFX18gKi8gbmV3IE9yaWVudGVkQm94KCk7XG5jb25zdCBvYmIyID0gLyogQF9fUFVSRV9fICovIG5ldyBPcmllbnRlZEJveCgpO1xuY29uc3QgdGVtcDEgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcbmNvbnN0IHRlbXAyID0gLyogQF9fUFVSRV9fICovIG5ldyBWZWN0b3IzKCk7XG5jb25zdCB0ZW1wMyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgVmVjdG9yMygpO1xuY29uc3QgdGVtcDQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFZlY3RvcjMoKTtcblxuZnVuY3Rpb24gY2xvc2VzdFBvaW50VG9HZW9tZXRyeV9pbmRpcmVjdChcblx0YnZoLFxuXHRvdGhlckdlb21ldHJ5LFxuXHRnZW9tZXRyeVRvQnZoLFxuXHR0YXJnZXQxID0geyB9LFxuXHR0YXJnZXQyID0geyB9LFxuXHRtaW5UaHJlc2hvbGQgPSAwLFxuXHRtYXhUaHJlc2hvbGQgPSBJbmZpbml0eSxcbikge1xuXG5cdGlmICggISBvdGhlckdlb21ldHJ5LmJvdW5kaW5nQm94ICkge1xuXG5cdFx0b3RoZXJHZW9tZXRyeS5jb21wdXRlQm91bmRpbmdCb3goKTtcblxuXHR9XG5cblx0b2JiLnNldCggb3RoZXJHZW9tZXRyeS5ib3VuZGluZ0JveC5taW4sIG90aGVyR2VvbWV0cnkuYm91bmRpbmdCb3gubWF4LCBnZW9tZXRyeVRvQnZoICk7XG5cdG9iYi5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0Y29uc3QgZ2VvbWV0cnkgPSBidmguZ2VvbWV0cnk7XG5cdGNvbnN0IHBvcyA9IGdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb247XG5cdGNvbnN0IGluZGV4ID0gZ2VvbWV0cnkuaW5kZXg7XG5cdGNvbnN0IG90aGVyUG9zID0gb3RoZXJHZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuXHRjb25zdCBvdGhlckluZGV4ID0gb3RoZXJHZW9tZXRyeS5pbmRleDtcblx0Y29uc3QgdHJpYW5nbGUgPSBFeHRlbmRlZFRyaWFuZ2xlUG9vbC5nZXRQcmltaXRpdmUoKTtcblx0Y29uc3QgdHJpYW5nbGUyID0gRXh0ZW5kZWRUcmlhbmdsZVBvb2wuZ2V0UHJpbWl0aXZlKCk7XG5cblx0bGV0IHRlbXBUYXJnZXQxID0gdGVtcDE7XG5cdGxldCB0ZW1wVGFyZ2V0RGVzdDEgPSB0ZW1wMjtcblx0bGV0IHRlbXBUYXJnZXQyID0gbnVsbDtcblx0bGV0IHRlbXBUYXJnZXREZXN0MiA9IG51bGw7XG5cblx0aWYgKCB0YXJnZXQyICkge1xuXG5cdFx0dGVtcFRhcmdldDIgPSB0ZW1wMztcblx0XHR0ZW1wVGFyZ2V0RGVzdDIgPSB0ZW1wNDtcblxuXHR9XG5cblx0bGV0IGNsb3Nlc3REaXN0YW5jZSA9IEluZmluaXR5O1xuXHRsZXQgY2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSBudWxsO1xuXHRsZXQgY2xvc2VzdERpc3RhbmNlT3RoZXJUcmlJbmRleCA9IG51bGw7XG5cdHRlbXBNYXRyaXguY29weSggZ2VvbWV0cnlUb0J2aCApLmludmVydCgpO1xuXHRvYmIyLm1hdHJpeC5jb3B5KCB0ZW1wTWF0cml4ICk7XG5cdGJ2aC5zaGFwZWNhc3QoXG5cdFx0e1xuXG5cdFx0XHRib3VuZHNUcmF2ZXJzZU9yZGVyOiBib3ggPT4ge1xuXG5cdFx0XHRcdHJldHVybiBvYmIuZGlzdGFuY2VUb0JveCggYm94ICk7XG5cblx0XHRcdH0sXG5cblx0XHRcdGludGVyc2VjdHNCb3VuZHM6ICggYm94LCBpc0xlYWYsIHNjb3JlICkgPT4ge1xuXG5cdFx0XHRcdGlmICggc2NvcmUgPCBjbG9zZXN0RGlzdGFuY2UgJiYgc2NvcmUgPCBtYXhUaHJlc2hvbGQgKSB7XG5cblx0XHRcdFx0XHQvLyBpZiB3ZSBrbm93IHRoZSB0cmlhbmdsZXMgb2YgdGhpcyBib3VuZHMgd2lsbCBiZSBpbnRlcnNlY3RlZCBuZXh0IHRoZW5cblx0XHRcdFx0XHQvLyBzYXZlIHRoZSBib3VuZHMgdG8gdXNlIGR1cmluZyB0cmlhbmdsZSBjaGVja3MuXG5cdFx0XHRcdFx0aWYgKCBpc0xlYWYgKSB7XG5cblx0XHRcdFx0XHRcdG9iYjIubWluLmNvcHkoIGJveC5taW4gKTtcblx0XHRcdFx0XHRcdG9iYjIubWF4LmNvcHkoIGJveC5tYXggKTtcblx0XHRcdFx0XHRcdG9iYjIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0fVxuXG5cdFx0XHRcdHJldHVybiBmYWxzZTtcblxuXHRcdFx0fSxcblxuXHRcdFx0aW50ZXJzZWN0c1JhbmdlOiAoIG9mZnNldCwgY291bnQgKSA9PiB7XG5cblx0XHRcdFx0aWYgKCBvdGhlckdlb21ldHJ5LmJvdW5kc1RyZWUgKSB7XG5cblx0XHRcdFx0XHQvLyBpZiB0aGUgb3RoZXIgZ2VvbWV0cnkgaGFzIGEgYnZoIHRoZW4gdXNlIHRoZSBhY2NlbGVyYXRlZCBwYXRoIHdoZXJlIHdlIHVzZSBzaGFwZWNhc3QgdG8gZmluZFxuXHRcdFx0XHRcdC8vIHRoZSBjbG9zZXN0IGJvdW5kcyBpbiB0aGUgb3RoZXIgZ2VvbWV0cnkgdG8gY2hlY2suXG5cdFx0XHRcdFx0Y29uc3Qgb3RoZXJCdmggPSBvdGhlckdlb21ldHJ5LmJvdW5kc1RyZWU7XG5cdFx0XHRcdFx0cmV0dXJuIG90aGVyQnZoLnNoYXBlY2FzdCgge1xuXHRcdFx0XHRcdFx0Ym91bmRzVHJhdmVyc2VPcmRlcjogYm94ID0+IHtcblxuXHRcdFx0XHRcdFx0XHRyZXR1cm4gb2JiMi5kaXN0YW5jZVRvQm94KCBib3ggKTtcblxuXHRcdFx0XHRcdFx0fSxcblxuXHRcdFx0XHRcdFx0aW50ZXJzZWN0c0JvdW5kczogKCBib3gsIGlzTGVhZiwgc2NvcmUgKSA9PiB7XG5cblx0XHRcdFx0XHRcdFx0cmV0dXJuIHNjb3JlIDwgY2xvc2VzdERpc3RhbmNlICYmIHNjb3JlIDwgbWF4VGhyZXNob2xkO1xuXG5cdFx0XHRcdFx0XHR9LFxuXG5cdFx0XHRcdFx0XHRpbnRlcnNlY3RzUmFuZ2U6ICggb3RoZXJPZmZzZXQsIG90aGVyQ291bnQgKSA9PiB7XG5cblx0XHRcdFx0XHRcdFx0Zm9yICggbGV0IGkyID0gb3RoZXJPZmZzZXQsIGwyID0gb3RoZXJPZmZzZXQgKyBvdGhlckNvdW50OyBpMiA8IGwyOyBpMiArKyApIHtcblxuXHRcdFx0XHRcdFx0XHRcdGNvbnN0IHRpMiA9IG90aGVyQnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpMiApO1xuXHRcdFx0XHRcdFx0XHRcdHNldFRyaWFuZ2xlKCB0cmlhbmdsZTIsIDMgKiB0aTIsIG90aGVySW5kZXgsIG90aGVyUG9zICk7XG5cblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIuYS5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIuYi5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIuYy5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdFx0Zm9yICggbGV0IGkgPSBvZmZzZXQsIGwgPSBvZmZzZXQgKyBjb3VudDsgaSA8IGw7IGkgKysgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdGNvbnN0IHRpID0gYnZoLnJlc29sdmVUcmlhbmdsZUluZGV4KCBpICk7XG5cdFx0XHRcdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUsIDMgKiB0aSwgaW5kZXgsIHBvcyApO1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR0cmlhbmdsZS5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cblx0XHRcdFx0XHRcdFx0XHRcdGNvbnN0IGRpc3QgPSB0cmlhbmdsZS5kaXN0YW5jZVRvVHJpYW5nbGUoIHRyaWFuZ2xlMiwgdGVtcFRhcmdldDEsIHRlbXBUYXJnZXQyICk7XG5cdFx0XHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBjbG9zZXN0RGlzdGFuY2UgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0dGVtcFRhcmdldERlc3QxLmNvcHkoIHRlbXBUYXJnZXQxICk7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0aWYgKCB0ZW1wVGFyZ2V0RGVzdDIgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0XHR0ZW1wVGFyZ2V0RGVzdDIuY29weSggdGVtcFRhcmdldDIgKTtcblxuXHRcdFx0XHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlID0gZGlzdDtcblx0XHRcdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSBpO1xuXHRcdFx0XHRcdFx0XHRcdFx0XHRjbG9zZXN0RGlzdGFuY2VPdGhlclRyaUluZGV4ID0gaTI7XG5cblx0XHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHRcdFx0Ly8gc3RvcCB0cmF2ZXJzYWwgaWYgd2UgZmluZCBhIHBvaW50IHRoYXQncyB1bmRlciB0aGUgZ2l2ZW4gdGhyZXNob2xkXG5cdFx0XHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBtaW5UaHJlc2hvbGQgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHRcdFx0cmV0dXJuIHRydWU7XG5cblx0XHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdH0sXG5cdFx0XHRcdFx0fSApO1xuXG5cdFx0XHRcdH0gZWxzZSB7XG5cblx0XHRcdFx0XHQvLyBJZiBubyBib3VuZHMgdHJlZSB0aGVuIHdlJ2xsIGp1c3QgY2hlY2sgZXZlcnkgdHJpYW5nbGUuXG5cdFx0XHRcdFx0Y29uc3QgdHJpQ291bnQgPSBnZXRUcmlDb3VudCggb3RoZXJHZW9tZXRyeSApO1xuXHRcdFx0XHRcdGZvciAoIGxldCBpMiA9IDAsIGwyID0gdHJpQ291bnQ7IGkyIDwgbDI7IGkyICsrICkge1xuXG5cdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUyLCAzICogaTIsIG90aGVySW5kZXgsIG90aGVyUG9zICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIuYS5hcHBseU1hdHJpeDQoIGdlb21ldHJ5VG9CdmggKTtcblx0XHRcdFx0XHRcdHRyaWFuZ2xlMi5iLmFwcGx5TWF0cml4NCggZ2VvbWV0cnlUb0J2aCApO1xuXHRcdFx0XHRcdFx0dHJpYW5nbGUyLmMuYXBwbHlNYXRyaXg0KCBnZW9tZXRyeVRvQnZoICk7XG5cdFx0XHRcdFx0XHR0cmlhbmdsZTIubmVlZHNVcGRhdGUgPSB0cnVlO1xuXG5cdFx0XHRcdFx0XHRmb3IgKCBsZXQgaSA9IG9mZnNldCwgbCA9IG9mZnNldCArIGNvdW50OyBpIDwgbDsgaSArKyApIHtcblxuXHRcdFx0XHRcdFx0XHRjb25zdCB0aSA9IGJ2aC5yZXNvbHZlVHJpYW5nbGVJbmRleCggaSApO1xuXHRcdFx0XHRcdFx0XHRzZXRUcmlhbmdsZSggdHJpYW5nbGUsIDMgKiB0aSwgaW5kZXgsIHBvcyApO1xuXG5cdFx0XHRcdFx0XHRcdHRyaWFuZ2xlLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuXHRcdFx0XHRcdFx0XHRjb25zdCBkaXN0ID0gdHJpYW5nbGUuZGlzdGFuY2VUb1RyaWFuZ2xlKCB0cmlhbmdsZTIsIHRlbXBUYXJnZXQxLCB0ZW1wVGFyZ2V0MiApO1xuXHRcdFx0XHRcdFx0XHRpZiAoIGRpc3QgPCBjbG9zZXN0RGlzdGFuY2UgKSB7XG5cblx0XHRcdFx0XHRcdFx0XHR0ZW1wVGFyZ2V0RGVzdDEuY29weSggdGVtcFRhcmdldDEgKTtcblxuXHRcdFx0XHRcdFx0XHRcdGlmICggdGVtcFRhcmdldERlc3QyICkge1xuXG5cdFx0XHRcdFx0XHRcdFx0XHR0ZW1wVGFyZ2V0RGVzdDIuY29weSggdGVtcFRhcmdldDIgKTtcblxuXHRcdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZSA9IGRpc3Q7XG5cdFx0XHRcdFx0XHRcdFx0Y2xvc2VzdERpc3RhbmNlVHJpSW5kZXggPSBpO1xuXHRcdFx0XHRcdFx0XHRcdGNsb3Nlc3REaXN0YW5jZU90aGVyVHJpSW5kZXggPSBpMjtcblxuXHRcdFx0XHRcdFx0XHR9XG5cblx0XHRcdFx0XHRcdFx0Ly8gc3RvcCB0cmF2ZXJzYWwgaWYgd2UgZmluZCBhIHBvaW50IHRoYXQncyB1bmRlciB0aGUgZ2l2ZW4gdGhyZXNob2xkXG5cdFx0XHRcdFx0XHRcdGlmICggZGlzdCA8IG1pblRocmVzaG9sZCApIHtcblxuXHRcdFx0XHRcdFx0XHRcdHJldHVybiB0cnVlO1xuXG5cdFx0XHRcdFx0XHRcdH1cblxuXHRcdFx0XHRcdFx0fVxuXG5cdFx0XHRcdFx0fVxuXG5cdFx0XHRcdH1cblxuXHRcdFx0fSxcblxuXHRcdH1cblxuXHQpO1xuXG5cdEV4dGVuZGVkVHJpYW5nbGVQb29sLnJlbGVhc2VQcmltaXRpdmUoIHRyaWFuZ2xlICk7XG5cdEV4dGVuZGVkVHJpYW5nbGVQb29sLnJlbGVhc2VQcmltaXRpdmUoIHRyaWFuZ2xlMiApO1xuXG5cdGlmICggY2xvc2VzdERpc3RhbmNlID09PSBJbmZpbml0eSApIHtcblxuXHRcdHJldHVybiBudWxsO1xuXG5cdH1cblxuXHRpZiAoICEgdGFyZ2V0MS5wb2ludCApIHtcblxuXHRcdHRhcmdldDEucG9pbnQgPSB0ZW1wVGFyZ2V0RGVzdDEuY2xvbmUoKTtcblxuXHR9IGVsc2Uge1xuXG5cdFx0dGFyZ2V0MS5wb2ludC5jb3B5KCB0ZW1wVGFyZ2V0RGVzdDEgKTtcblxuXHR9XG5cblx0dGFyZ2V0MS5kaXN0YW5jZSA9IGNsb3Nlc3REaXN0YW5jZSxcblx0dGFyZ2V0MS5mYWNlSW5kZXggPSBjbG9zZXN0RGlzdGFuY2VUcmlJbmRleDtcblxuXHRpZiAoIHRhcmdldDIgKSB7XG5cblx0XHRpZiAoICEgdGFyZ2V0Mi5wb2ludCApIHRhcmdldDIucG9pbnQgPSB0ZW1wVGFyZ2V0RGVzdDIuY2xvbmUoKTtcblx0XHRlbHNlIHRhcmdldDIucG9pbnQuY29weSggdGVtcFRhcmdldERlc3QyICk7XG5cdFx0dGFyZ2V0Mi5wb2ludC5hcHBseU1hdHJpeDQoIHRlbXBNYXRyaXggKTtcblx0XHR0ZW1wVGFyZ2V0RGVzdDEuYXBwbHlNYXRyaXg0KCB0ZW1wTWF0cml4ICk7XG5cdFx0dGFyZ2V0Mi5kaXN0YW5jZSA9IHRlbXBUYXJnZXREZXN0MS5zdWIoIHRhcmdldDIucG9pbnQgKS5sZW5ndGgoKTtcblx0XHR0YXJnZXQyLmZhY2VJbmRleCA9IGNsb3Nlc3REaXN0YW5jZU90aGVyVHJpSW5kZXg7XG5cblx0fVxuXG5cdHJldHVybiB0YXJnZXQxO1xuXG59XG5cbmV4cG9ydCB7IGNsb3Nlc3RQb2ludFRvR2VvbWV0cnlfaW5kaXJlY3QgfTtcbiIsICIvLyBjb252ZXJ0cyB0aGUgZ2l2ZW4gQlZIIHJheWNhc3QgaW50ZXJzZWN0aW9uIHRvIGFsaWduIHdpdGggdGhlIHRocmVlLmpzIHJheWNhc3Rcbi8vIHN0cnVjdHVyZSAoaW5jbHVkZSBvYmplY3QsIHdvcmxkIHNwYWNlIGRpc3RhbmNlIGFuZCBwb2ludCkuXG5leHBvcnQgZnVuY3Rpb24gY29udmVydFJheWNhc3RJbnRlcnNlY3QoIGhpdCwgb2JqZWN0LCByYXljYXN0ZXIgKSB7XG5cblx0aWYgKCBoaXQgPT09IG51bGwgKSB7XG5cblx0XHRyZXR1cm4gbnVsbDtcblxuXHR9XG5cblx0aGl0LnBvaW50LmFwcGx5TWF0cml4NCggb2JqZWN0Lm1hdHJpeFdvcmxkICk7XG5cdGhpdC5kaXN0YW5jZSA9IGhpdC5wb2ludC5kaXN0YW5jZVRvKCByYXljYXN0ZXIucmF5Lm9yaWdpbiApO1xuXHRoaXQub2JqZWN0ID0gb2JqZWN0O1xuXG5cdHJldHVybiBoaXQ7XG5cbn1cbiIsICIvKiogQGltcG9ydCB7IFJheWNhc3RlciwgSW50ZXJzZWN0aW9uIH0gZnJvbSAndGhyZWUnICovXG4vKiogQGltcG9ydCB7IEdlb21ldHJ5QlZIIH0gZnJvbSAnLi4vY29yZS9HZW9tZXRyeUJWSC5qcycgKi9cbmltcG9ydCB7IE1lc2gsIFBvaW50cywgTGluZSwgTGluZUxvb3AsIExpbmVTZWdtZW50cywgU3BoZXJlLCBCYXRjaGVkTWVzaCwgUkVWSVNJT04gfSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBNZXNoQlZIIH0gZnJvbSAnLi4vY29yZS9NZXNoQlZILmpzJztcblxuY29uc3QgSVNfUkVWSVNJT05fMTY2ID0gcGFyc2VJbnQoIFJFVklTSU9OICkgPj0gMTY2O1xuXG4vLyBUT0RPOiBob3cgY2FuIHdlIGV4cGFuZCB0aGVzZSByYXljYXN0IGZ1bmN0aW9ucz9cbmNvbnN0IF9yYXljYXN0RnVuY3Rpb25zID0ge1xuXHQnTWVzaCc6IE1lc2gucHJvdG90eXBlLnJheWNhc3QsXG5cdCdMaW5lJzogTGluZS5wcm90b3R5cGUucmF5Y2FzdCxcblx0J0xpbmVTZWdtZW50cyc6IExpbmVTZWdtZW50cy5wcm90b3R5cGUucmF5Y2FzdCxcblx0J0xpbmVMb29wJzogTGluZUxvb3AucHJvdG90eXBlLnJheWNhc3QsXG5cdCdQb2ludHMnOiBQb2ludHMucHJvdG90eXBlLnJheWNhc3QsXG5cdCdCYXRjaGVkTWVzaCc6IEJhdGNoZWRNZXNoLnByb3RvdHlwZS5yYXljYXN0LFxufTtcblxuY29uc3QgX21lc2ggPSAvKiBAX19QVVJFX18gKi8gbmV3IE1lc2goKTtcbmNvbnN0IF9iYXRjaEludGVyc2VjdHMgPSBbXTtcblxuLyoqXG4gKiBBbiBhY2NlbGVyYXRlZCByYXljYXN0IGZ1bmN0aW9uIHdpdGggdGhlIHNhbWUgc2lnbmF0dXJlIGFzIGBUSFJFRS5NZXNoLnJheWNhc3RgLiBVc2VzIHRoZSBCVkhcbiAqIGZvciByYXljYXN0aW5nIGlmIGl0J3MgYXZhaWxhYmxlIG90aGVyd2lzZSBpdCBmYWxscyBiYWNrIHRvIHRoZSBidWlsdC1pbiBhcHByb2FjaC4gVGhlIHJlc3VsdHNcbiAqIG9mIHRoZSBmdW5jdGlvbiBhcmUgZGVzaWduZWQgdG8gYmUgaWRlbnRpY2FsIHRvIHRoZSByZXN1bHRzIG9mIHRoZSBjb252ZW50aW9uYWxcbiAqIGBUSFJFRS5NZXNoLnJheWNhc3RgIHJlc3VsdHMuXG4gKlxuICogSWYgdGhlIHJheWNhc3RlciBvYmplY3QgYmVpbmcgdXNlZCBoYXMgYSBwcm9wZXJ0eSBgZmlyc3RIaXRPbmx5YCBzZXQgdG8gYHRydWVgLCB0aGVuIHRoZVxuICogcmF5Y2FzdGluZyB3aWxsIHRlcm1pbmF0ZSBhcyBzb29uIGFzIGl0IGZpbmRzIHRoZSBjbG9zZXN0IGludGVyc2VjdGlvbiB0byB0aGUgcmF5J3Mgb3JpZ2luIGFuZFxuICogcmV0dXJuIG9ubHkgdGhhdCBpbnRlcnNlY3Rpb24uIFRoaXMgaXMgdHlwaWNhbGx5IHNldmVyYWwgdGltZXMgZmFzdGVyIHRoYW4gc2VhcmNoaW5nIGZvciBhbGxcbiAqIGludGVyc2VjdGlvbnMuXG4gKlxuICogQHNlY3Rpb24gRXh0ZW5zaW9uIFV0aWxpdGllc1xuICogQHBhcmFtIHtSYXljYXN0ZXJ9IHJheWNhc3RlclxuICogQHBhcmFtIHtBcnJheTxJbnRlcnNlY3Rpb24+fSBpbnRlcnNlY3RzXG4gKiBAcmV0dXJucyB7dm9pZH1cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFjY2VsZXJhdGVkUmF5Y2FzdCggcmF5Y2FzdGVyLCBpbnRlcnNlY3RzICkge1xuXG5cdGlmICggdGhpcy5pc0JhdGNoZWRNZXNoICkge1xuXG5cdFx0YWNjZWxlcmF0ZWRCYXRjaGVkTWVzaFJheWNhc3QuY2FsbCggdGhpcywgcmF5Y2FzdGVyLCBpbnRlcnNlY3RzICk7XG5cblx0fSBlbHNlIHtcblxuXHRcdGNvbnN0IHsgZ2VvbWV0cnkgfSA9IHRoaXM7XG5cdFx0aWYgKCBnZW9tZXRyeS5ib3VuZHNUcmVlICkge1xuXG5cdFx0XHRnZW9tZXRyeS5ib3VuZHNUcmVlLnJheWNhc3RPYmplY3QzRCggdGhpcywgcmF5Y2FzdGVyLCBpbnRlcnNlY3RzICk7XG5cblx0XHR9IGVsc2Uge1xuXG5cdFx0XHRsZXQgcmF5Y2FzdEZ1bmN0aW9uO1xuXHRcdFx0aWYgKCB0aGlzIGluc3RhbmNlb2YgTWVzaCApIHtcblxuXHRcdFx0XHRyYXljYXN0RnVuY3Rpb24gPSBfcmF5Y2FzdEZ1bmN0aW9ucy5NZXNoO1xuXG5cdFx0XHR9IGVsc2UgaWYgKCB0aGlzIGluc3RhbmNlb2YgTGluZVNlZ21lbnRzICkge1xuXG5cdFx0XHRcdHJheWNhc3RGdW5jdGlvbiA9IF9yYXljYXN0RnVuY3Rpb25zLkxpbmVTZWdtZW50cztcblxuXHRcdFx0fSBlbHNlIGlmICggdGhpcyBpbnN0YW5jZW9mIExpbmVMb29wICkge1xuXG5cdFx0XHRcdHJheWNhc3RGdW5jdGlvbiA9IF9yYXljYXN0RnVuY3Rpb25zLkxpbmVMb29wO1xuXG5cdFx0XHR9IGVsc2UgaWYgKCB0aGlzIGluc3RhbmNlb2YgTGluZSApIHtcblxuXHRcdFx0XHRyYXljYXN0RnVuY3Rpb24gPSBfcmF5Y2FzdEZ1bmN0aW9ucy5MaW5lO1xuXG5cdFx0XHR9IGVsc2UgaWYgKCB0aGlzIGluc3RhbmNlb2YgUG9pbnRzICkge1xuXG5cdFx0XHRcdHJheWNhc3RGdW5jdGlvbiA9IF9yYXljYXN0RnVuY3Rpb25zLlBvaW50cztcblxuXHRcdFx0fSBlbHNlIHtcblxuXHRcdFx0XHR0aHJvdyBuZXcgRXJyb3IoICdCVkg6IEZhbGxiYWNrIHJheWNhc3QgZnVuY3Rpb24gbm90IGZvdW5kLicgKTtcblxuXHRcdFx0fVxuXG5cdFx0XHRyYXljYXN0RnVuY3Rpb24uY2FsbCggdGhpcywgcmF5Y2FzdGVyLCBpbnRlcnNlY3RzICk7XG5cblx0XHR9XG5cblx0fVxuXG59XG5cbmZ1bmN0aW9uIGFjY2VsZXJhdGVkQmF0Y2hlZE1lc2hSYXljYXN0KCByYXljYXN0ZXIsIGludGVyc2VjdHMgKSB7XG5cblx0aWYgKCB0aGlzLmJvdW5kc1RyZWVzICkge1xuXG5cdFx0Ly8gVE9ETzogcmVtb3ZlIHVzZSBvZiBnZW9tZXRyeSBpbmZvLCBpbnN0YW5jZSBpbmZvIHdoZW4gcjE3MCBpcyBtaW5pbXVtIHZlcnNpb25cblx0XHRjb25zdCBib3VuZHNUcmVlcyA9IHRoaXMuYm91bmRzVHJlZXM7XG5cdFx0Y29uc3QgZHJhd0luZm8gPSB0aGlzLl9kcmF3SW5mbyB8fCB0aGlzLl9pbnN0YW5jZUluZm87XG5cdFx0Y29uc3QgZHJhd1JhbmdlcyA9IHRoaXMuX2RyYXdSYW5nZXMgfHwgdGhpcy5fZ2VvbWV0cnlJbmZvO1xuXHRcdGNvbnN0IG1hdHJpeFdvcmxkID0gdGhpcy5tYXRyaXhXb3JsZDtcblxuXHRcdF9tZXNoLm1hdGVyaWFsID0gdGhpcy5tYXRlcmlhbDtcblx0XHRfbWVzaC5nZW9tZXRyeSA9IHRoaXMuZ2VvbWV0cnk7XG5cblx0XHRjb25zdCBvbGRCb3VuZHNUcmVlID0gX21lc2guZ2VvbWV0cnkuYm91bmRzVHJlZTtcblx0XHRjb25zdCBvbGREcmF3UmFuZ2UgPSBfbWVzaC5nZW9tZXRyeS5kcmF3UmFuZ2U7XG5cblx0XHRpZiAoIF9tZXNoLmdlb21ldHJ5LmJvdW5kaW5nU3BoZXJlID09PSBudWxsICkge1xuXG5cdFx0XHRfbWVzaC5nZW9tZXRyeS5ib3VuZGluZ1NwaGVyZSA9IG5ldyBTcGhlcmUoKTtcblxuXHRcdH1cblxuXHRcdC8vIFRPRE86IHByb3ZpZGUgbmV3IG1ldGhvZCB0byBnZXQgaW5zdGFuY2VzIGNvdW50IGluc3RlYWQgb2YgJ2RyYXdJbmZvLmxlbmd0aCdcblx0XHRmb3IgKCBsZXQgaSA9IDAsIGwgPSBkcmF3SW5mby5sZW5ndGg7IGkgPCBsOyBpICsrICkge1xuXG5cdFx0XHRpZiAoICEgdGhpcy5nZXRWaXNpYmxlQXQoIGkgKSApIHtcblxuXHRcdFx0XHRjb250aW51ZTtcblxuXHRcdFx0fVxuXG5cdFx0XHQvLyBUT0RPOiB1c2UgZ2V0R2VvbWV0cnlJbmRleFxuXHRcdFx0Y29uc3QgZ2VvbWV0cnlJZCA9IGRyYXdJbmZvWyBpIF0uZ2VvbWV0cnlJbmRleDtcblxuXHRcdFx0X21lc2guZ2VvbWV0cnkuYm91bmRzVHJlZSA9IGJvdW5kc1RyZWVzWyBnZW9tZXRyeUlkIF07XG5cblx0XHRcdHRoaXMuZ2V0TWF0cml4QXQoIGksIF9tZXNoLm1hdHJpeFdvcmxkICkucHJlbXVsdGlwbHkoIG1hdHJpeFdvcmxkICk7XG5cblx0XHRcdGlmICggISBfbWVzaC5nZW9tZXRyeS5ib3VuZHNUcmVlICkge1xuXG5cdFx0XHRcdHRoaXMuZ2V0Qm91bmRpbmdCb3hBdCggZ2VvbWV0cnlJZCwgX21lc2guZ2VvbWV0cnkuYm91bmRpbmdCb3ggKTtcblx0XHRcdFx0dGhpcy5nZXRCb3VuZGluZ1NwaGVyZUF0KCBnZW9tZXRyeUlkLCBfbWVzaC5nZW9tZXRyeS5ib3VuZGluZ1NwaGVyZSApO1xuXG5cdFx0XHRcdGNvbnN0IGRyYXdSYW5nZSA9IGRyYXdSYW5nZXNbIGdlb21ldHJ5SWQgXTtcblx0XHRcdFx0X21lc2guZ2VvbWV0cnkuc2V0RHJhd1JhbmdlKCBkcmF3UmFuZ2Uuc3RhcnQsIGRyYXdSYW5nZS5jb3VudCApO1xuXG5cdFx0XHR9XG5cblx0XHRcdF9tZXNoLnJheWNhc3QoIHJheWNhc3RlciwgX2JhdGNoSW50ZXJzZWN0cyApO1xuXG5cdFx0XHRmb3IgKCBsZXQgaiA9IDAsIGwgPSBfYmF0Y2hJbnRlcnNlY3RzLmxlbmd0aDsgaiA8IGw7IGogKysgKSB7XG5cblx0XHRcdFx0Y29uc3QgaW50ZXJzZWN0ID0gX2JhdGNoSW50ZXJzZWN0c1sgaiBdO1xuXHRcdFx0XHRpbnRlcnNlY3Qub2JqZWN0ID0gdGhpcztcblx0XHRcdFx0aW50ZXJzZWN0LmJhdGNoSWQgPSBpO1xuXHRcdFx0XHRpbnRlcnNlY3RzLnB1c2goIGludGVyc2VjdCApO1xuXG5cdFx0XHR9XG5cblx0XHRcdF9iYXRjaEludGVyc2VjdHMubGVuZ3RoID0gMDtcblxuXHRcdH1cblxuXHRcdF9tZXNoLmdlb21ldHJ5LmJvdW5kc1RyZWUgPSBvbGRCb3VuZHNUcmVlO1xuXHRcdF9tZXNoLmdlb21ldHJ5LmRyYXdSYW5nZSA9IG9sZERyYXdSYW5nZTtcblx0XHRfbWVzaC5tYXRlcmlhbCA9IG51bGw7XG5cdFx0X21lc2guZ2VvbWV0cnkgPSBudWxsO1xuXG5cdH0gZWxzZSB7XG5cblx0XHRfcmF5Y2FzdEZ1bmN0aW9ucy5CYXRjaGVkTWVzaC5jYWxsKCB0aGlzLCByYXljYXN0ZXIsIGludGVyc2VjdHMgKTtcblxuXHR9XG5cbn1cblxuLyoqXG4gKiBBIHByZS1tYWRlIEJ1ZmZlckdlb21ldHJ5IGV4dGVuc2lvbiBmdW5jdGlvbiB0aGF0IGJ1aWxkcyBhIG5ldyBCVkgsIGFzc2lnbnMgaXQgdG8gYGJvdW5kc1RyZWVgXG4gKiBmb3IgQnVmZmVyR2VvbWV0cnksIGFuZCBhcHBsaWVzIHRoZSBuZXcgaW5kZXggYnVmZmVyIHRvIHRoZSBnZW9tZXRyeS4gQ29tcGFyYWJsZSB0b1xuICogYGNvbXB1dGVCb3VuZGluZ0JveGAgYW5kIGBjb21wdXRlQm91bmRpbmdTcGhlcmVgLlxuICpcbiAqIGBgYGpzXG4gKiBUSFJFRS5CdWZmZXJHZW9tZXRyeS5wcm90b3R5cGUuY29tcHV0ZUJvdW5kc1RyZWUgPSBjb21wdXRlQm91bmRzVHJlZTtcbiAqIGBgYFxuICpcbiAqIEBzZWN0aW9uIEV4dGVuc2lvbiBVdGlsaXRpZXNcbiAqIEBwYXJhbSB7T2JqZWN0fSBbb3B0aW9uc11cbiAqIEByZXR1cm5zIHtHZW9tZXRyeUJWSH1cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVCb3VuZHNUcmVlKCBvcHRpb25zID0ge30gKSB7XG5cblx0Y29uc3QgeyB0eXBlID0gTWVzaEJWSCB9ID0gb3B0aW9ucztcblx0dGhpcy5ib3VuZHNUcmVlID0gbmV3IHR5cGUoIHRoaXMsIG9wdGlvbnMgKTtcblx0cmV0dXJuIHRoaXMuYm91bmRzVHJlZTtcblxufVxuXG4vKipcbiAqIEEgQnVmZmVyR2VvbWV0cnkgZXh0ZW5zaW9uIGZ1bmN0aW9uIHRoYXQgZGlzcG9zZXMgb2YgdGhlIEJWSC5cbiAqXG4gKiBgYGBqc1xuICogVEhSRUUuQnVmZmVyR2VvbWV0cnkucHJvdG90eXBlLmRpc3Bvc2VCb3VuZHNUcmVlID0gZGlzcG9zZUJvdW5kc1RyZWU7XG4gKiBgYGBcbiAqXG4gKiBAc2VjdGlvbiBFeHRlbnNpb24gVXRpbGl0aWVzXG4gKiBAcmV0dXJucyB7dm9pZH1cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRpc3Bvc2VCb3VuZHNUcmVlKCkge1xuXG5cdHRoaXMuYm91bmRzVHJlZSA9IG51bGw7XG5cbn1cblxuLyoqXG4gKiBFcXVpdmFsZW50IG9mIGBjb21wdXRlQm91bmRzVHJlZWAgZm9yIGBCYXRjaGVkTWVzaGAuIENyZWF0ZXMgdGhlXG4gKiBgQmF0Y2hlZE1lc2guYm91bmRzVHJlZXNgIGFycmF5IGlmIGl0IGRvZXMgbm90IGV4aXN0LiBJZiBgaW5kZXhgIGlzIGAtMWBcbiAqIEJWSHMgZm9yIGFsbCBhdmFpbGFibGUgZ2VvbWV0cmllcyBhcmUgZ2VuZXJhdGVkIGFuZCB0aGUgZnVsbCBhcnJheSBpc1xuICogcmV0dXJuZWQ7IG90aGVyd2lzZSBvbmx5IHRoZSBCVkggYXQgdGhhdCBnZW9tZXRyeSBpbmRleCBpcyBnZW5lcmF0ZWQgYW5kXG4gKiByZXR1cm5lZC5cbiAqXG4gKiBgYGBqc1xuICogVEhSRUUuQmF0Y2hlZE1lc2gucHJvdG90eXBlLmNvbXB1dGVCb3VuZHNUcmVlID0gY29tcHV0ZUJhdGNoZWRCb3VuZHNUcmVlO1xuICogYGBgXG4gKlxuICogQHNlY3Rpb24gRXh0ZW5zaW9uIFV0aWxpdGllc1xuICogQHBhcmFtIHtudW1iZXJ9IFtpbmRleD0tMV1cbiAqIEBwYXJhbSB7T2JqZWN0fSBbb3B0aW9uc11cbiAqIEByZXR1cm5zIHtHZW9tZXRyeUJWSCB8IEFycmF5PEdlb21ldHJ5QlZIPiB8IG51bGx9XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQmF0Y2hlZEJvdW5kc1RyZWUoIGluZGV4ID0gLSAxLCBvcHRpb25zID0ge30gKSB7XG5cblx0aWYgKCAhIElTX1JFVklTSU9OXzE2NiApIHtcblxuXHRcdHRocm93IG5ldyBFcnJvciggJ0JhdGNoZWRNZXNoOiBUaHJlZSByMTY2KyBpcyByZXF1aXJlZCB0byBjb21wdXRlIGJvdW5kcyB0cmVlcy4nICk7XG5cblx0fVxuXG5cdG9wdGlvbnMgPSB7XG5cdFx0Li4ub3B0aW9ucyxcblx0XHRyYW5nZTogbnVsbFxuXHR9O1xuXG5cdGNvbnN0IGRyYXdSYW5nZXMgPSB0aGlzLl9kcmF3UmFuZ2VzIHx8IHRoaXMuX2dlb21ldHJ5SW5mbztcblx0Y29uc3QgZ2VvbWV0cnlDb3VudCA9IHRoaXMuX2dlb21ldHJ5Q291bnQ7XG5cdGlmICggISB0aGlzLmJvdW5kc1RyZWVzICkge1xuXG5cdFx0dGhpcy5ib3VuZHNUcmVlcyA9IG5ldyBBcnJheSggZ2VvbWV0cnlDb3VudCApLmZpbGwoIG51bGwgKTtcblxuXHR9XG5cblx0Y29uc3QgYm91bmRzVHJlZXMgPSB0aGlzLmJvdW5kc1RyZWVzO1xuXHR3aGlsZSAoIGJvdW5kc1RyZWVzLmxlbmd0aCA8IGdlb21ldHJ5Q291bnQgKSB7XG5cblx0XHRib3VuZHNUcmVlcy5wdXNoKCBudWxsICk7XG5cblx0fVxuXG5cdGlmICggaW5kZXggPCAwICkge1xuXG5cdFx0Zm9yICggbGV0IGkgPSAwOyBpIDwgZ2VvbWV0cnlDb3VudDsgaSArKyApIHtcblxuXHRcdFx0b3B0aW9ucy5yYW5nZSA9IGRyYXdSYW5nZXNbIGkgXTtcblx0XHRcdGJvdW5kc1RyZWVzWyBpIF0gPSBuZXcgTWVzaEJWSCggdGhpcy5nZW9tZXRyeSwgb3B0aW9ucyApO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIGJvdW5kc1RyZWVzO1xuXG5cdH0gZWxzZSB7XG5cblx0XHRpZiAoIGluZGV4IDwgZHJhd1Jhbmdlcy5sZW5ndGggKSB7XG5cblx0XHRcdG9wdGlvbnMucmFuZ2UgPSBkcmF3UmFuZ2VzWyBpbmRleCBdO1xuXHRcdFx0Ym91bmRzVHJlZXNbIGluZGV4IF0gPSBuZXcgTWVzaEJWSCggdGhpcy5nZW9tZXRyeSwgb3B0aW9ucyApO1xuXG5cdFx0fVxuXG5cdFx0cmV0dXJuIGJvdW5kc1RyZWVzWyBpbmRleCBdIHx8IG51bGw7XG5cblx0fVxuXG59XG5cbi8qKlxuICogRXF1aXZhbGVudCBvZiBgZGlzcG9zZUJvdW5kc1RyZWVgIGZvciBgQmF0Y2hlZE1lc2hgLiBTZXRzIGVudHJpZXMgaW5cbiAqIGBCYXRjaGVkTWVzaC5ib3VuZHNUcmVlc2AgdG8gYG51bGxgLiBJZiBgaW5kZXhgIGlzIGAtMWAgYWxsIEJWSHMgYXJlXG4gKiBkaXNwb3NlZDsgb3RoZXJ3aXNlIG9ubHkgdGhlIEJWSCBhdCB0aGF0IGdlb21ldHJ5IGluZGV4IGlzIGRpc3Bvc2VkLlxuICpcbiAqIGBgYGpzXG4gKiBUSFJFRS5CYXRjaGVkTWVzaC5wcm90b3R5cGUuZGlzcG9zZUJvdW5kc1RyZWUgPSBkaXNwb3NlQmF0Y2hlZEJvdW5kc1RyZWU7XG4gKiBgYGBcbiAqXG4gKiBAc2VjdGlvbiBFeHRlbnNpb24gVXRpbGl0aWVzXG4gKiBAcGFyYW0ge251bWJlcn0gW2luZGV4PS0xXVxuICogQHJldHVybnMge3ZvaWR9XG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkaXNwb3NlQmF0Y2hlZEJvdW5kc1RyZWUoIGluZGV4ID0gLSAxICkge1xuXG5cdGlmICggaW5kZXggPCAwICkge1xuXG5cdFx0dGhpcy5ib3VuZHNUcmVlcy5maWxsKCBudWxsICk7XG5cblx0fSBlbHNlIHtcblxuXHRcdGlmICggaW5kZXggPCB0aGlzLmJvdW5kc1RyZWVzLmxlbmd0aCApIHtcblxuXHRcdFx0dGhpcy5ib3VuZHNUcmVlc1sgaW5kZXggXSA9IG51bGw7XG5cblx0XHR9XG5cblx0fVxuXG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUgeyBWZXNzZWxTcGVjIH0gZnJvbSAnLi90eXBlcyc7XG5cbi8qKlxuICogU29sdmUgbm9ybWFsaXplZCBoZWlnaHQgdCBpbiBbMCwgMV0gZm9yIGEgc3BoZXJlIGZpbGxlZCB0byB2b2x1bWUgZnJhY3Rpb24gZiBpbiBbMCwgMV0uXG4gKiBWb2x1bWUgb2Ygc3BoZXJpY2FsIGNhcCBvZiBoZWlnaHQgeSA9IDIqcip0OiBWKHQpL1ZfdG90YWwgPSAzdF4yIC0gMnReMyA9IGYuXG4gKi9cbmZ1bmN0aW9uIHNvbHZlU3BoZXJlRmlsbEhlaWdodChmOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgZikpO1xuICBpZiAoY2xhbXBlZCA8PSAwKSByZXR1cm4gMDtcbiAgaWYgKGNsYW1wZWQgPj0gMSkgcmV0dXJuIDE7XG4gIGxldCB0ID0gY2xhbXBlZDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICBjb25zdCB2YWwgPSAzICogdCAqIHQgLSAyICogdCAqIHQgKiB0IC0gY2xhbXBlZDtcbiAgICBjb25zdCBkZXJpdiA9IDYgKiB0ICogKDEgLSB0KTtcbiAgICBpZiAoTWF0aC5hYnMoZGVyaXYpIDwgMWUtNSkgYnJlYWs7XG4gICAgdCA9IE1hdGgubWF4KDAuMDAxLCBNYXRoLm1pbigwLjk5OSwgdCAtIHZhbCAvIGRlcml2KSk7XG4gIH1cbiAgcmV0dXJuIHQ7XG59XG5cbi8qKiBTaGFyZWQgbWF0ZXJpYWxzIGNyZWF0ZWQgb25jZSB0byBrZWVwIFdlYkdMIHNoYWRlciBwZXJtdXRhdGlvbnMgbWluaW1hbCAqL1xuZXhwb3J0IGludGVyZmFjZSBWZXNzZWxTaGFyZWRNYXRlcmlhbHMge1xuICBnbGFzczogVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWw7XG4gIGJyYXNzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgcGVkZXN0YWxTdG9uZTogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gIHNlbGVjdGlvblJpbmc6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlVmVzc2VsU2hhcmVkTWF0ZXJpYWxzKCk6IFZlc3NlbFNoYXJlZE1hdGVyaWFscyB7XG4gIGNvbnN0IGdsYXNzID0gbmV3IFRIUkVFLk1lc2hQaHlzaWNhbE1hdGVyaWFsKHtcbiAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjYzhmMGY2JyksXG4gICAgZW1pc3NpdmU6IG5ldyBUSFJFRS5Db2xvcignIzFhM2Q0OCcpLFxuICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjIyLFxuICAgIHJvdWdobmVzczogMC4wOCxcbiAgICBtZXRhbG5lc3M6IDAuMDIsXG4gICAgdHJhbnNtaXNzaW9uOiAwLjYyLFxuICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgIG9wYWNpdHk6IDAuMzQsXG4gICAgaW9yOiAxLjQ4LFxuICAgIHRoaWNrbmVzczogMC4yNSxcbiAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICB9KTtcblxuICBjb25zdCBicmFzcyA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2M5OTQ0NicpLFxuICAgIHJvdWdobmVzczogMC4zLFxuICAgIG1ldGFsbmVzczogMC44OCxcbiAgfSk7XG5cbiAgY29uc3QgcGVkZXN0YWxTdG9uZSA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignIzI3MjQyYycpLFxuICAgIHJvdWdobmVzczogMC43OCxcbiAgICBtZXRhbG5lc3M6IDAuMTIsXG4gIH0pO1xuXG4gIGNvbnN0IHNlbGVjdGlvblJpbmcgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyNmZmQzNjknKSxcbiAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICBvcGFjaXR5OiAwLjg1LFxuICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gIH0pO1xuXG4gIHJldHVybiB7IGdsYXNzLCBicmFzcywgcGVkZXN0YWxTdG9uZSwgc2VsZWN0aW9uUmluZyB9O1xufVxuXG4vKipcbiAqIEN1c3RvbSB0cmFuc2x1Y2VudCBleHRlcmlvciBtZWFzdXJlbWVudCBncmlkIHNoYWRlciBmb3IgdmVzc2VsczpcbiAqIFJlbmRlcnMgbHVtaW5vdXMgaG9yaXpvbnRhbCBncmFkdWF0aW9uIHJpbmdzICh0aGlyZHMvcXVhcnRlcnMpIGFuZCBzdWJ0bGUgdmVydGljYWwgc2NhbGUgdGlja3MuXG4gKi9cbmZ1bmN0aW9uIGNyZWF0ZUdyaWRTaGFkZXJNYXRlcmlhbChkaXZpc2lvbnM6IG51bWJlciwgdGFyZ2V0RnJhY3Rpb246IG51bWJlcik6IFRIUkVFLlNoYWRlck1hdGVyaWFsIHtcbiAgcmV0dXJuIG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgc2lkZTogVEhSRUUuRnJvbnRTaWRlLFxuICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgIHVuaWZvcm1zOiB7XG4gICAgICB1RGl2aXNpb25zOiB7IHZhbHVlOiBkaXZpc2lvbnMgfSxcbiAgICAgIHVUYXJnZXRGcmFjOiB7IHZhbHVlOiB0YXJnZXRGcmFjdGlvbiB9LFxuICAgICAgdUNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyM3YmU4ZWUnKSB9LFxuICAgICAgdVRhcmdldENvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyNmZmQ4NmInKSB9LFxuICAgICAgdVRpbWU6IHsgdmFsdWU6IDAgfSxcbiAgICAgIHVIaWdobGlnaHQ6IHsgdmFsdWU6IDAgfSxcbiAgICB9LFxuICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgIHZhcnlpbmcgdmVjMyB2Tm9ybWFsRGlyO1xuICAgICAgdmFyeWluZyB2ZWMzIHZWaWV3RGlyO1xuICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgdmVjNCBtdlBvcyA9IG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIHZOb3JtYWxEaXIgPSBub3JtYWxpemUobm9ybWFsTWF0cml4ICogbm9ybWFsKTtcbiAgICAgICAgdlZpZXdEaXIgPSBub3JtYWxpemUoLW12UG9zLnh5eik7XG4gICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG12UG9zO1xuICAgICAgfVxuICAgIGAsXG4gICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgIHVuaWZvcm0gZmxvYXQgdURpdmlzaW9ucztcbiAgICAgIHVuaWZvcm0gZmxvYXQgdVRhcmdldEZyYWM7XG4gICAgICB1bmlmb3JtIHZlYzMgdUNvbG9yO1xuICAgICAgdW5pZm9ybSB2ZWMzIHVUYXJnZXRDb2xvcjtcbiAgICAgIHVuaWZvcm0gZmxvYXQgdVRpbWU7XG4gICAgICB1bmlmb3JtIGZsb2F0IHVIaWdobGlnaHQ7XG4gICAgICB2YXJ5aW5nIHZlYzIgdlV2O1xuICAgICAgdmFyeWluZyB2ZWMzIHZOb3JtYWxEaXI7XG4gICAgICB2YXJ5aW5nIHZlYzMgdlZpZXdEaXI7XG5cbiAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgZmxvYXQgeSA9IGNsYW1wKHZVdi55LCAwLjAsIDEuMCk7XG4gICAgICAgIGZsb2F0IGZyZXNuZWwgPSBwb3cobWF4KDEuMCAtIGFicyhkb3Qodk5vcm1hbERpciwgdlZpZXdEaXIpKSwgMC4wKSwgMi4yKTtcblxuICAgICAgICAvLyBIb3Jpem9udGFsIGdyYWR1YXRpb24gcmluZ3MgYXQgZWFjaCAxL3VEaXZpc2lvbnMgc3RlcFxuICAgICAgICBmbG9hdCBzdGVwQ29vcmQgPSB5ICogdURpdmlzaW9ucztcbiAgICAgICAgZmxvYXQgZGlzdExpbmUgPSBhYnMoZnJhY3Qoc3RlcENvb3JkICsgMC41KSAtIDAuNSk7XG4gICAgICAgIGZsb2F0IHJpbmcgPSAxLjAgLSBzbW9vdGhzdGVwKDAuMDE1LCAwLjA0NSwgZGlzdExpbmUpO1xuICAgICAgICAvLyBTdXBwcmVzcyB2ZXJ5IGJvdHRvbSAmIHRvcCBlZGdlIGFydGlmYWN0c1xuICAgICAgICByaW5nICo9IHNtb290aHN0ZXAoMC4wMywgMC4wOCwgeSkgKiAoMS4wIC0gc21vb3Roc3RlcCgwLjk1LCAwLjk5NSwgeSkpO1xuXG4gICAgICAgIC8vIFZlcnRpY2FsIG1lYXN1cmVtZW50IHJ1bGVyIHRpY2tzIGFsb25nIGZyb250LWZhY2luZyBtZXJpZGlhblxuICAgICAgICBmbG9hdCBhbmdsZURpc3QgPSBhYnMoZnJhY3QodlV2LnggKiA0LjAgKyAwLjUpIC0gMC41KTtcbiAgICAgICAgZmxvYXQgdlRpY2sgPSAoMS4wIC0gc21vb3Roc3RlcCgwLjAwOCwgMC4wMjIsIGFuZ2xlRGlzdCkpICogMC40MjtcblxuICAgICAgICAvLyBTdWJ0bGUgaGlnaGxpZ2h0IHJpbmcgaWYgdGFyZ2V0RnJhY3Rpb24gPCAwLjk4IChlLmcuIDIvMyBkaXNjb3ZlcnkgbWFyaylcbiAgICAgICAgZmxvYXQgdGFyZ2V0TWFzayA9IDAuMDtcbiAgICAgICAgaWYgKHVUYXJnZXRGcmFjIDwgMC45OCkge1xuICAgICAgICAgIGZsb2F0IHRkID0gYWJzKHkgLSB1VGFyZ2V0RnJhYyk7XG4gICAgICAgICAgdGFyZ2V0TWFzayA9IDEuMCAtIHNtb290aHN0ZXAoMC4wMDgsIDAuMDI2LCB0ZCk7XG4gICAgICAgIH1cblxuICAgICAgICBmbG9hdCBwdWxzZSA9IDAuODUgKyAwLjE1ICogc2luKHVUaW1lICogMy4wKTtcbiAgICAgICAgdmVjMyBjb2wgPSBtaXgodUNvbG9yLCB1VGFyZ2V0Q29sb3IsIGNsYW1wKHRhcmdldE1hc2sgKyB1SGlnaGxpZ2h0ICogMC41NSwgMC4wLCAxLjApKTtcbiAgICAgICAgZmxvYXQgYWxwaGEgPSAocmluZyAqIDAuNTUgKyB2VGljayAqIDAuMjUgKyBmcmVzbmVsICogKDAuMjggKyB1SGlnaGxpZ2h0ICogMC4zNSkgKyB0YXJnZXRNYXNrICogMC44NSkgKiBwdWxzZTtcblxuICAgICAgICBpZiAoYWxwaGEgPCAwLjAyKSBkaXNjYXJkO1xuICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCAqICgxLjEgKyB1SGlnaGxpZ2h0ICogMC41KSwgY2xhbXAoYWxwaGEsIDAuMCwgMC45MikpO1xuICAgICAgfVxuICAgIGAsXG4gIH0pO1xufVxuXG4vKiogR2xvd2luZyBtb2x0ZW4gYW1iZXIgbGlxdWlkIHNoYWRlciB3aXRoIHdhcm0gdXB3YXJkIHNoaW1tZXIgYW5kIGhlaWdodCBjbGlwcGluZyAqL1xuZnVuY3Rpb24gY3JlYXRlTW9sdGVuRmx1aWRNYXRlcmlhbChtYXhMb2NhbFk6IG51bWJlcik6IFRIUkVFLlNoYWRlck1hdGVyaWFsIHtcbiAgcmV0dXJuIG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgdHJhbnNwYXJlbnQ6IGZhbHNlLFxuICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgdW5pZm9ybXM6IHtcbiAgICAgIHVGaWxsWTogeyB2YWx1ZTogMC4wIH0sXG4gICAgICB1TWF4WTogeyB2YWx1ZTogbWF4TG9jYWxZIH0sXG4gICAgICB1VGltZTogeyB2YWx1ZTogMC4wIH0sXG4gICAgICB1SGVhdDogeyB2YWx1ZTogMC41NSB9LFxuICAgICAgdU92ZXJmbG93UHVsc2U6IHsgdmFsdWU6IDAuMCB9LFxuICAgIH0sXG4gICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICB2YXJ5aW5nIGZsb2F0IHZMb2NhbFk7XG4gICAgICB2YXJ5aW5nIHZlYzMgdk5vcm1hbERpcjtcbiAgICAgIHZhcnlpbmcgdmVjMyB2Vmlld0RpcjtcbiAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgIHZMb2NhbFkgPSBwb3NpdGlvbi55O1xuICAgICAgICB2ZWM0IHdwID0gbW9kZWxNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB2V29ybGRQb3MgPSB3cC54eXo7XG4gICAgICAgIHZlYzQgbXZQb3MgPSB2aWV3TWF0cml4ICogd3A7XG4gICAgICAgIHZOb3JtYWxEaXIgPSBub3JtYWxpemUobm9ybWFsTWF0cml4ICogbm9ybWFsKTtcbiAgICAgICAgdlZpZXdEaXIgPSBub3JtYWxpemUoLW12UG9zLnh5eik7XG4gICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG12UG9zO1xuICAgICAgfVxuICAgIGAsXG4gICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgIHVuaWZvcm0gZmxvYXQgdUZpbGxZO1xuICAgICAgdW5pZm9ybSBmbG9hdCB1TWF4WTtcbiAgICAgIHVuaWZvcm0gZmxvYXQgdVRpbWU7XG4gICAgICB1bmlmb3JtIGZsb2F0IHVIZWF0O1xuICAgICAgdW5pZm9ybSBmbG9hdCB1T3ZlcmZsb3dQdWxzZTtcbiAgICAgIHZhcnlpbmcgZmxvYXQgdkxvY2FsWTtcbiAgICAgIHZhcnlpbmcgdmVjMyB2Tm9ybWFsRGlyO1xuICAgICAgdmFyeWluZyB2ZWMzIHZWaWV3RGlyO1xuICAgICAgdmFyeWluZyB2ZWMzIHZXb3JsZFBvcztcblxuICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICBpZiAodkxvY2FsWSA+IHVGaWxsWSB8fCB1RmlsbFkgPD0gMC4wMDIpIGRpc2NhcmQ7XG5cbiAgICAgICAgZmxvYXQgaE5vcm0gPSBjbGFtcCh2TG9jYWxZIC8gbWF4KHVNYXhZLCAwLjAwMSksIDAuMCwgMS4wKTtcbiAgICAgICAgZmxvYXQgZGlzdEZyb21Ub3AgPSBtYXgoMC4wLCB1RmlsbFkgLSB2TG9jYWxZKTtcbiAgICAgICAgZmxvYXQgdG9wR2xvdyA9IGV4cCgtZGlzdEZyb21Ub3AgKiA2LjUpO1xuXG4gICAgICAgIC8vIFN3aXJsaW5nIG1hZ21hIGNvbnZlY3Rpb24gc2hpbW1lclxuICAgICAgICBmbG9hdCB3YXZlID0gMC41ICsgMC41ICogc2luKHZXb3JsZFBvcy54ICogNy41ICsgdVRpbWUgKiAyLjYgKyBzaW4odldvcmxkUG9zLnogKiA2LjAgLSB1VGltZSAqIDEuOSkpO1xuICAgICAgICBmbG9hdCBmcmVzbmVsID0gcG93KG1heCgxLjAgLSBhYnMoZG90KHZOb3JtYWxEaXIsIHZWaWV3RGlyKSksIDAuMCksIDEuOCk7XG5cbiAgICAgICAgdmVjMyBkZWVwQW1iZXIgPSB2ZWMzKDAuNjIsIDAuMTQsIDAuMDEpO1xuICAgICAgICB2ZWMzIG1vbHRlbkdvbGQgPSB2ZWMzKDEuMDgsIDAuNDIsIDAuMDQpO1xuICAgICAgICB2ZWMzIGhvdENvcmUgPSB2ZWMzKDEuMzUsIDAuNzgsIDAuMTgpO1xuXG4gICAgICAgIHZlYzMgYmFzZUNvbCA9IG1peChkZWVwQW1iZXIsIG1vbHRlbkdvbGQsIDAuMzUgKyAwLjQyICogd2F2ZSArIDAuMjMgKiBoTm9ybSk7XG4gICAgICAgIGJhc2VDb2wgPSBtaXgoYmFzZUNvbCwgaG90Q29yZSwgY2xhbXAodG9wR2xvdyAqIDAuNjIgKyB1SGVhdCAqIDAuMjIgKyBmcmVzbmVsICogMC4yMiwgMC4wLCAxLjApKTtcbiAgICAgICAgYmFzZUNvbCArPSB2ZWMzKDAuNDUsIDAuMTAsIDAuMDIpICogdU92ZXJmbG93UHVsc2U7XG5cbiAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChiYXNlQ29sLCAxLjApO1xuICAgICAgICAjaW5jbHVkZSA8dG9uZW1hcHBpbmdfZnJhZ21lbnQ+XG4gICAgICAgICNpbmNsdWRlIDxjb2xvcnNwYWNlX2ZyYWdtZW50PlxuICAgICAgfVxuICAgIGAsXG4gIH0pO1xufVxuXG5leHBvcnQgY2xhc3MgR2xhc3NWZXNzZWwzRCB7XG4gIHJlYWRvbmx5IHNwZWM6IFZlc3NlbFNwZWM7XG4gIHJlYWRvbmx5IGluZGV4OiBudW1iZXI7XG4gIHJlYWRvbmx5IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHJlYWRvbmx5IGhpdE1lc2g6IFRIUkVFLk1lc2g7XG5cbiAgLyoqIFZpc3VhbCBkaW1lbnNpb25zIGluIDNEIHdvcmxkIHVuaXRzICovXG4gIHJlYWRvbmx5IHZpc3VhbFJhZGl1czogbnVtYmVyO1xuICByZWFkb25seSB2aXN1YWxIZWlnaHQ6IG51bWJlcjtcbiAgcmVhZG9ubHkgbW91dGhMb2NhbFk6IG51bWJlcjtcblxuICBwcml2YXRlIGdyaWRNYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICBwcml2YXRlIGZsdWlkTWF0OiBUSFJFRS5TaGFkZXJNYXRlcmlhbDtcbiAgcHJpdmF0ZSBtZW5pc2N1c01lc2g6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgbWVuaXNjdXNNYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIHNlbGVjdGlvblJpbmdNZXNoOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHJpbUdsb3dNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuXG4gIHByaXZhdGUgZmlsbEZyYWN0aW9uID0gMDsgLy8gMC4uMVxuICBwcml2YXRlIHNlbGVjdGVkID0gZmFsc2U7XG4gIHByaXZhdGUgb3ZlcmZsb3dGbGFzaCA9IDA7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc3BlYzogVmVzc2VsU3BlYyxcbiAgICBpbmRleDogbnVtYmVyLFxuICAgIHNjYWxlRmFjdG9yOiBudW1iZXIsXG4gICAgdGFyZ2V0RmlsbFJhdGlvOiBudW1iZXIsXG4gICAgc2hhcmVkOiBWZXNzZWxTaGFyZWRNYXRlcmlhbHNcbiAgKSB7XG4gICAgdGhpcy5zcGVjID0gc3BlYztcbiAgICB0aGlzLmluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5ncm91cC5uYW1lID0gYFZlc3NlbF8ke3NwZWMuaWR9YDtcblxuICAgIC8vIFNjYWxlIG1hdGhlbWF0aWNhbCBjbSBkaW1lbnNpb25zIHByb3BvcnRpb25hbGx5IHNvIGFsbCBtb2xkcyBsb29rIHJpY2ggJiBjbGVhcmx5IGRpZmZlcmVudGlhdGVkIG9uIHRoZSBiZW5jaFxuICAgIHRoaXMudmlzdWFsUmFkaXVzID0gTWF0aC5tYXgoMC4zMiwgTWF0aC5taW4oMC44Niwgc3BlYy5yYWRpdXMgKiBzY2FsZUZhY3RvcikpO1xuICAgIHRoaXMudmlzdWFsSGVpZ2h0ID1cbiAgICAgIHNwZWMuc2hhcGUgPT09ICdzcGhlcmUnXG4gICAgICAgID8gdGhpcy52aXN1YWxSYWRpdXMgKiAyXG4gICAgICAgIDogTWF0aC5tYXgoMC41NSwgTWF0aC5taW4oMi4xNSwgc3BlYy5oZWlnaHQgKiBzY2FsZUZhY3RvcikpO1xuXG4gICAgY29uc3QgcGVkZXN0YWxIID0gMC4xNDtcbiAgICBjb25zdCBiYXNlWSA9IHBlZGVzdGFsSDtcbiAgICB0aGlzLm1vdXRoTG9jYWxZID0gYmFzZVkgKyB0aGlzLnZpc3VhbEhlaWdodDtcblxuICAgIC8vIDEuIFN0b25lICYgQnJhc3MgUGVkZXN0YWxcbiAgICBjb25zdCBwZWRSYWRpdXMgPSBNYXRoLm1heCh0aGlzLnZpc3VhbFJhZGl1cyArIDAuMTYsIDAuNTYpO1xuICAgIGNvbnN0IHBlZEdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KHBlZFJhZGl1cyAqIDAuOTQsIHBlZFJhZGl1cywgcGVkZXN0YWxILCAyOCk7XG4gICAgY29uc3QgcGVkTWVzaCA9IG5ldyBUSFJFRS5NZXNoKHBlZEdlbywgc2hhcmVkLnBlZGVzdGFsU3RvbmUpO1xuICAgIHBlZE1lc2gucG9zaXRpb24ueSA9IHBlZGVzdGFsSCAqIDAuNTtcbiAgICBwZWRNZXNoLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIHBlZE1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQocGVkTWVzaCk7XG5cbiAgICBjb25zdCBicmFzc1RyaW1HZW8gPSBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShwZWRSYWRpdXMgKiAwLjk1LCAwLjAzMiwgMTAsIDMyKTtcbiAgICBicmFzc1RyaW1HZW8ucm90YXRlWChNYXRoLlBJIC8gMik7XG4gICAgY29uc3QgYnJhc3NUcmltID0gbmV3IFRIUkVFLk1lc2goYnJhc3NUcmltR2VvLCBzaGFyZWQuYnJhc3MpO1xuICAgIGJyYXNzVHJpbS5wb3NpdGlvbi55ID0gcGVkZXN0YWxIO1xuICAgIHRoaXMuZ3JvdXAuYWRkKGJyYXNzVHJpbSk7XG5cbiAgICAvLyBTZWxlY3Rpb24gaGFsbyByaW5nIGFyb3VuZCBwZWRlc3RhbFxuICAgIGNvbnN0IGhhbG9HZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KHBlZFJhZGl1cyArIDAuMDUsIHBlZFJhZGl1cyArIDAuMTYsIDM2KTtcbiAgICBoYWxvR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICB0aGlzLnNlbGVjdGlvblJpbmdNZXNoID0gbmV3IFRIUkVFLk1lc2goaGFsb0dlbywgc2hhcmVkLnNlbGVjdGlvblJpbmcuY2xvbmUoKSk7XG4gICAgdGhpcy5zZWxlY3Rpb25SaW5nTWVzaC5wb3NpdGlvbi55ID0gMC4wMTg7XG4gICAgdGhpcy5zZWxlY3Rpb25SaW5nTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5zZWxlY3Rpb25SaW5nTWVzaCk7XG5cbiAgICAvLyAyLiBCdWlsZCBHbGFzcyBTaGVsbCwgRXh0ZXJpb3IgTWVhc3VyZW1lbnQgR3JpZCwgYW5kIElubmVyIE1vbHRlbiBGbHVpZCBHZW9tZXRyeVxuICAgIGxldCBnbGFzc0dlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnk7XG4gICAgbGV0IGdyaWRHZW86IFRIUkVFLkJ1ZmZlckdlb21ldHJ5O1xuICAgIGxldCBmbHVpZEdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnk7XG5cbiAgICBjb25zdCByID0gdGhpcy52aXN1YWxSYWRpdXM7XG4gICAgY29uc3QgaCA9IHRoaXMudmlzdWFsSGVpZ2h0O1xuXG4gICAgaWYgKHNwZWMuc2hhcGUgPT09ICdjeWxpbmRlcicpIHtcbiAgICAgIGdsYXNzR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkociwgciwgaCwgMzYsIDEsIHRydWUpO1xuICAgICAgZ2xhc3NHZW8udHJhbnNsYXRlKDAsIGggKiAwLjUsIDApO1xuXG4gICAgICBncmlkR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkociAqIDEuMDE1LCByICogMS4wMTUsIGgsIDM2LCAxLCB0cnVlKTtcbiAgICAgIGdyaWRHZW8udHJhbnNsYXRlKDAsIGggKiAwLjUsIDApO1xuXG4gICAgICBmbHVpZEdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KHIgKiAwLjkyLCByICogMC45MiwgaCwgMzIsIDEsIGZhbHNlKTtcbiAgICAgIGZsdWlkR2VvLnRyYW5zbGF0ZSgwLCBoICogMC41LCAwKTtcbiAgICB9IGVsc2UgaWYgKHNwZWMuc2hhcGUgPT09ICdjb25lJykge1xuICAgICAgLy8gSW52ZXJ0ZWQgZnVubmVsLXN0eWxlIG9wZW4tdG9wIGNvbmUgKHZlcnRleCBhdCBib3R0b20sIHdpZGUgbW91dGggYXQgdG9wKSBzbyBwb3VyaW5nIGludG8gaXQgaXMgY3J5c3RhbC1jbGVhciFcbiAgICAgIGdsYXNzR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkociwgMC4wMywgaCwgMzYsIDEsIHRydWUpO1xuICAgICAgZ2xhc3NHZW8udHJhbnNsYXRlKDAsIGggKiAwLjUsIDApO1xuXG4gICAgICBncmlkR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkociAqIDEuMDE4LCAwLjAzNSwgaCwgMzYsIDEsIHRydWUpO1xuICAgICAgZ3JpZEdlby50cmFuc2xhdGUoMCwgaCAqIDAuNSwgMCk7XG5cbiAgICAgIGZsdWlkR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkociAqIDAuOTIsIDAuMDI1LCBoLCAzMiwgMSwgZmFsc2UpO1xuICAgICAgZmx1aWRHZW8udHJhbnNsYXRlKDAsIGggKiAwLjUsIDApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTcGhlcmUgdmVzc2VsIHdpdGggYSBzbWFsbCBnbGFzcyBwb3VyaW5nIG5lY2sgcmluZyBhdCB0aGUgdG9wXG4gICAgICBnbGFzc0dlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeShyLCAzNiwgMjQpO1xuICAgICAgZ2xhc3NHZW8udHJhbnNsYXRlKDAsIHIsIDApO1xuXG4gICAgICBncmlkR2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KHIgKiAxLjAxNiwgMzYsIDI0KTtcbiAgICAgIGdyaWRHZW8udHJhbnNsYXRlKDAsIHIsIDApO1xuXG4gICAgICBmbHVpZEdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeShyICogMC45MywgMzIsIDIyKTtcbiAgICAgIGZsdWlkR2VvLnRyYW5zbGF0ZSgwLCByLCAwKTtcbiAgICB9XG5cbiAgICBjb25zdCBnbGFzc01lc2ggPSBuZXcgVEhSRUUuTWVzaChnbGFzc0dlbywgc2hhcmVkLmdsYXNzKTtcbiAgICBnbGFzc01lc2gucG9zaXRpb24ueSA9IGJhc2VZO1xuICAgIGdsYXNzTWVzaC5yZW5kZXJPcmRlciA9IDM7XG4gICAgdGhpcy5ncm91cC5hZGQoZ2xhc3NNZXNoKTtcblxuICAgIC8vIFRvcCBnbGFzcyByaW0gY29sbGFyXG4gICAgY29uc3QgcmltUmFkaXVzID0gc3BlYy5zaGFwZSA9PT0gJ3NwaGVyZScgPyByICogMC4zOCA6IHI7XG4gICAgY29uc3QgcmltWSA9IHNwZWMuc2hhcGUgPT09ICdzcGhlcmUnID8gYmFzZVkgKyBoIC0gMC4wMyA6IGJhc2VZICsgaDtcbiAgICBjb25zdCByaW1HZW8gPSBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShyaW1SYWRpdXMsIDAuMDI4LCAxMCwgMzIpO1xuICAgIHJpbUdlby5yb3RhdGVYKE1hdGguUEkgLyAyKTtcbiAgICB0aGlzLnJpbUdsb3dNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2Q4ZjNmOCcpLFxuICAgICAgZW1pc3NpdmU6IG5ldyBUSFJFRS5Db2xvcignIzQyYjhjNCcpLFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuMzUsXG4gICAgICByb3VnaG5lc3M6IDAuMTUsXG4gICAgICBtZXRhbG5lc3M6IDAuMixcbiAgICB9KTtcbiAgICBjb25zdCByaW1NZXNoID0gbmV3IFRIUkVFLk1lc2gocmltR2VvLCB0aGlzLnJpbUdsb3dNYXQpO1xuICAgIHJpbU1lc2gucG9zaXRpb24ueSA9IHJpbVk7XG4gICAgdGhpcy5ncm91cC5hZGQocmltTWVzaCk7XG5cbiAgICAvLyBFeHRlcmlvciBHbG93aW5nIE1lYXN1cmVtZW50IEdyaWRcbiAgICBjb25zdCBkaXZpc2lvbnMgPSBzcGVjLmdyaWREaXZpc2lvbnMgPz8gKHNwZWMuc2hhcGUgPT09ICdjb25lJyA/IDMgOiA0KTtcbiAgICB0aGlzLmdyaWRNYXQgPSBjcmVhdGVHcmlkU2hhZGVyTWF0ZXJpYWwoZGl2aXNpb25zLCB0YXJnZXRGaWxsUmF0aW8pO1xuICAgIGNvbnN0IGdyaWRNZXNoID0gbmV3IFRIUkVFLk1lc2goZ3JpZEdlbywgdGhpcy5ncmlkTWF0KTtcbiAgICBncmlkTWVzaC5wb3NpdGlvbi55ID0gYmFzZVk7XG4gICAgZ3JpZE1lc2gucmVuZGVyT3JkZXIgPSA0O1xuICAgIHRoaXMuZ3JvdXAuYWRkKGdyaWRNZXNoKTtcblxuICAgIC8vIElubmVyIE1vbHRlbiBBbWJlciBGbHVpZCBNZXNoXG4gICAgdGhpcy5mbHVpZE1hdCA9IGNyZWF0ZU1vbHRlbkZsdWlkTWF0ZXJpYWwoaCk7XG4gICAgY29uc3QgZmx1aWRNZXNoID0gbmV3IFRIUkVFLk1lc2goZmx1aWRHZW8sIHRoaXMuZmx1aWRNYXQpO1xuICAgIGZsdWlkTWVzaC5wb3NpdGlvbi55ID0gYmFzZVk7XG4gICAgZmx1aWRNZXNoLnJlbmRlck9yZGVyID0gMjtcbiAgICB0aGlzLmdyb3VwLmFkZChmbHVpZE1lc2gpO1xuXG4gICAgLy8gQnJpZ2h0IEdsb3dpbmcgVG9wIE1lbmlzY3VzIERpc2tcbiAgICBjb25zdCBtZW5pc2N1c0dlbyA9IG5ldyBUSFJFRS5DaXJjbGVHZW9tZXRyeSgxLCAzMik7XG4gICAgbWVuaXNjdXNHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHRoaXMubWVuaXNjdXNNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2ZmYWEyYicpLFxuICAgIH0pO1xuICAgIHRoaXMubWVuaXNjdXNNZXNoID0gbmV3IFRIUkVFLk1lc2gobWVuaXNjdXNHZW8sIHRoaXMubWVuaXNjdXNNYXQpO1xuICAgIHRoaXMubWVuaXNjdXNNZXNoLnBvc2l0aW9uLnkgPSBiYXNlWSArIDAuMDE7XG4gICAgdGhpcy5tZW5pc2N1c01lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMubWVuaXNjdXNNZXNoLnJlbmRlck9yZGVyID0gMjtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLm1lbmlzY3VzTWVzaCk7XG5cbiAgICAvLyBJbnZpc2libGUgZ2VuZXJvdXMgaGl0LWNvbGxpZGVyIGN5bGluZGVyIGZvciBlZmZvcnRsZXNzIGNsaWNrL3RhcCBzZWxlY3Rpb25cbiAgICBjb25zdCBoaXRIID0gTWF0aC5tYXgoMS4yLCB0aGlzLnZpc3VhbEhlaWdodCArIDAuMzUpO1xuICAgIGNvbnN0IGhpdFIgPSBNYXRoLm1heCgwLjY1LCBwZWRSYWRpdXMpO1xuICAgIGNvbnN0IGhpdEdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KGhpdFIsIGhpdFIsIGhpdEgsIDEyKTtcbiAgICBoaXRHZW8udHJhbnNsYXRlKDAsIGhpdEggKiAwLjUsIDApO1xuICAgIGNvbnN0IGhpdE1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IHZpc2libGU6IGZhbHNlIH0pO1xuICAgIHRoaXMuaGl0TWVzaCA9IG5ldyBUSFJFRS5NZXNoKGhpdEdlbywgaGl0TWF0KTtcbiAgICB0aGlzLmhpdE1lc2gudXNlckRhdGEudmVzc2VsSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLmhpdE1lc2gpO1xuICB9XG5cbiAgc2V0U2VsZWN0ZWQoc2VsZWN0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkID0gc2VsZWN0ZWQ7XG4gICAgdGhpcy5zZWxlY3Rpb25SaW5nTWVzaC52aXNpYmxlID0gc2VsZWN0ZWQ7XG4gICAgdGhpcy5ncmlkTWF0LnVuaWZvcm1zLnVIaWdobGlnaHQudmFsdWUgPSBzZWxlY3RlZCA/IDEuMCA6IDAuMDtcbiAgICB0aGlzLnJpbUdsb3dNYXQuZW1pc3NpdmUuc2V0KHNlbGVjdGVkID8gJyNmZmJlNGQnIDogJyM0MmI4YzQnKTtcbiAgICB0aGlzLnJpbUdsb3dNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSBzZWxlY3RlZCA/IDEuMTUgOiAwLjM1O1xuICB9XG5cbiAgLyoqIFNldCBmaWxsIHZvbHVtZSBmcmFjdGlvbiBbMC4uMV0gdXNpbmcgcGh5c2ljYWxseSBhY2N1cmF0ZSB2b2x1bWUtdG8taGVpZ2h0IG1hcHBpbmcgcGVyIHNoYXBlICovXG4gIHNldEZpbGxGcmFjdGlvbihmcmFjdGlvbjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5maWxsRnJhY3Rpb24gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBmcmFjdGlvbikpO1xuICAgIGNvbnN0IGggPSB0aGlzLnZpc3VhbEhlaWdodDtcbiAgICBjb25zdCByID0gdGhpcy52aXN1YWxSYWRpdXM7XG5cbiAgICBsZXQgaGVpZ2h0Tm9ybSA9IDA7XG4gICAgbGV0IHN1cmZhY2VSYWRpdXMgPSByICogMC45MTtcblxuICAgIGlmICh0aGlzLmZpbGxGcmFjdGlvbiA+IDAuMDAxKSB7XG4gICAgICBpZiAodGhpcy5zcGVjLnNoYXBlID09PSAnY3lsaW5kZXInKSB7XG4gICAgICAgIGhlaWdodE5vcm0gPSB0aGlzLmZpbGxGcmFjdGlvbjtcbiAgICAgICAgc3VyZmFjZVJhZGl1cyA9IHIgKiAwLjkxO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNwZWMuc2hhcGUgPT09ICdjb25lJykge1xuICAgICAgICAvLyBDb25lIHdpdGggYXBleCBhdCBib3R0b206IFYoeSkgXHUyMjFEIHleMyA9PiB5L0ggPSBmXigxLzMpXG4gICAgICAgIGhlaWdodE5vcm0gPSBNYXRoLmNicnQodGhpcy5maWxsRnJhY3Rpb24pO1xuICAgICAgICBzdXJmYWNlUmFkaXVzID0gTWF0aC5tYXgoMC4wMywgciAqIDAuOTEgKiBoZWlnaHROb3JtKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFNwaGVyZTogc29sdmUgM3ReMiAtIDJ0XjMgPSBmXG4gICAgICAgIGhlaWdodE5vcm0gPSBzb2x2ZVNwaGVyZUZpbGxIZWlnaHQodGhpcy5maWxsRnJhY3Rpb24pO1xuICAgICAgICBjb25zdCB5RnJvbUNlbnRlciA9IChoZWlnaHROb3JtIC0gMC41KSAqIDIgKiByO1xuICAgICAgICBjb25zdCByYWRTcSA9IE1hdGgubWF4KDAsIChyICogMC45MikgKiAociAqIDAuOTIpIC0geUZyb21DZW50ZXIgKiB5RnJvbUNlbnRlcik7XG4gICAgICAgIHN1cmZhY2VSYWRpdXMgPSBNYXRoLnNxcnQocmFkU3EpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGZpbGxZID0gaGVpZ2h0Tm9ybSAqIGg7XG4gICAgdGhpcy5mbHVpZE1hdC51bmlmb3Jtcy51RmlsbFkudmFsdWUgPSBmaWxsWTtcblxuICAgIGlmICh0aGlzLmZpbGxGcmFjdGlvbiA+IDAuMDA0ICYmIHN1cmZhY2VSYWRpdXMgPiAwLjAzKSB7XG4gICAgICB0aGlzLm1lbmlzY3VzTWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMubWVuaXNjdXNNZXNoLnBvc2l0aW9uLnkgPSAwLjE0ICsgZmlsbFk7XG4gICAgICB0aGlzLm1lbmlzY3VzTWVzaC5zY2FsZS5zZXQoc3VyZmFjZVJhZGl1cywgMSwgc3VyZmFjZVJhZGl1cyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubWVuaXNjdXNNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBnZXRGaWxsRnJhY3Rpb24oKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5maWxsRnJhY3Rpb247XG4gIH1cblxuICB0cmlnZ2VyT3ZlcmZsb3dGbGFzaCgpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJmbG93Rmxhc2ggPSAxLjA7XG4gIH1cblxuICBnZXRXb3JsZE1vdXRoUG9zaXRpb24ob3V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKSk6IFRIUkVFLlZlY3RvcjMge1xuICAgIG91dC5zZXQoMCwgdGhpcy5tb3V0aExvY2FsWSwgMCk7XG4gICAgcmV0dXJuIHRoaXMuZ3JvdXAubG9jYWxUb1dvcmxkKG91dCk7XG4gIH1cblxuICBnZXRXb3JsZExhYmVsUG9zaXRpb24ob3V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKSk6IFRIUkVFLlZlY3RvcjMge1xuICAgIG91dC5zZXQoMCwgLTAuMTgsIHRoaXMudmlzdWFsUmFkaXVzICsgMC4zNSk7XG4gICAgcmV0dXJuIHRoaXMuZ3JvdXAubG9jYWxUb1dvcmxkKG91dCk7XG4gIH1cblxuICB1cGRhdGUoZHQ6IG51bWJlciwgZWxhcHNlZDogbnVtYmVyLCBoZWF0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmdyaWRNYXQudW5pZm9ybXMudVRpbWUudmFsdWUgPSBlbGFwc2VkO1xuICAgIHRoaXMuZmx1aWRNYXQudW5pZm9ybXMudVRpbWUudmFsdWUgPSBlbGFwc2VkO1xuICAgIHRoaXMuZmx1aWRNYXQudW5pZm9ybXMudUhlYXQudmFsdWUgPSBoZWF0O1xuXG4gICAgaWYgKHRoaXMub3ZlcmZsb3dGbGFzaCA+IDApIHtcbiAgICAgIHRoaXMub3ZlcmZsb3dGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMub3ZlcmZsb3dGbGFzaCAtIGR0ICogMS40KTtcbiAgICAgIHRoaXMuZmx1aWRNYXQudW5pZm9ybXMudU92ZXJmbG93UHVsc2UudmFsdWUgPSB0aGlzLm92ZXJmbG93Rmxhc2g7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWQpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC43MiArIDAuMjggKiBNYXRoLnNpbihlbGFwc2VkICogNC41KTtcbiAgICAgICh0aGlzLnNlbGVjdGlvblJpbmdNZXNoLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKS5vcGFjaXR5ID0gcHVsc2U7XG4gICAgICBjb25zdCBzID0gMS4wICsgMC4wMzUgKiBNYXRoLnNpbihlbGFwc2VkICogNC41KTtcbiAgICAgIHRoaXMuc2VsZWN0aW9uUmluZ01lc2guc2NhbGUuc2V0KHMsIDEsIHMpO1xuICAgIH1cbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5ncm91cC50cmF2ZXJzZSgob2JqKSA9PiB7XG4gICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuTWVzaCkge1xuICAgICAgICBvYmouZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuZ3JpZE1hdC5kaXNwb3NlKCk7XG4gICAgdGhpcy5mbHVpZE1hdC5kaXNwb3NlKCk7XG4gICAgdGhpcy5tZW5pc2N1c01hdC5kaXNwb3NlKCk7XG4gICAgdGhpcy5yaW1HbG93TWF0LmRpc3Bvc2UoKTtcbiAgICAodGhpcy5zZWxlY3Rpb25SaW5nTWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NYXRlcmlhbCkuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUgeyBFZmZlY3RDb21wb3NlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9FZmZlY3RDb21wb3Nlci5qcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2FybXVwT3B0aW9ucyB7XG4gIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIGNhbWVyYTogVEhSRUUuQ2FtZXJhO1xuICBjb21wb3Nlcj86IEVmZmVjdENvbXBvc2VyO1xuICB0ZXh0dXJlcz86IFRIUkVFLlRleHR1cmVbXTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHdhcm11cFNoYWRlcnMoe1xuICByZW5kZXJlcixcbiAgc2NlbmUsXG4gIGNhbWVyYSxcbiAgY29tcG9zZXIsXG4gIHRleHR1cmVzID0gW10sXG59OiBXYXJtdXBPcHRpb25zKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHNhdmVkU3RhdGU6IEFycmF5PHtcbiAgICBvYmo6IFRIUkVFLk9iamVjdDNEO1xuICAgIHZpc2libGU6IGJvb2xlYW47XG4gICAgZnJ1c3R1bUN1bGxlZDogYm9vbGVhbjtcbiAgfT4gPSBbXTtcblxuICBjb25zdCBsaXZlVmlzaWJsZUxpZ2h0cyA9IG5ldyBTZXQ8VEhSRUUuTGlnaHQ+KCk7XG4gIHNjZW5lLnRyYXZlcnNlVmlzaWJsZSgob2JqKSA9PiB7XG4gICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSBsaXZlVmlzaWJsZUxpZ2h0cy5hZGQob2JqKTtcbiAgfSk7XG5cbiAgY29uc3QgcHJldlRhcmdldCA9IHJlbmRlcmVyLmdldFJlbmRlclRhcmdldCgpO1xuICBjb25zdCB1c2VzT2Zmc2NyZWVuUGFzcyA9XG4gICAgY29tcG9zZXIgIT09IHVuZGVmaW5lZCAmJlxuICAgIGNvbXBvc2VyLnBhc3Nlcy5maWx0ZXIoKHBhc3MpID0+IHBhc3MuZW5hYmxlZCkubGVuZ3RoID4gMTtcblxuICB0cnkge1xuICAgIHNjZW5lLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5MaWdodCkge1xuICAgICAgICBpZiAob2JqLnZpc2libGUgJiYgIWxpdmVWaXNpYmxlTGlnaHRzLmhhcyhvYmopKSB7XG4gICAgICAgICAgc2F2ZWRTdGF0ZS5wdXNoKHtcbiAgICAgICAgICAgIG9iaixcbiAgICAgICAgICAgIHZpc2libGU6IG9iai52aXNpYmxlLFxuICAgICAgICAgICAgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQsXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgb2JqLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAob2JqIGluc3RhbmNlb2YgVEhSRUUuQ2FtZXJhKSByZXR1cm47XG4gICAgICBpZiAoIW9iai52aXNpYmxlIHx8IG9iai5mcnVzdHVtQ3VsbGVkKSB7XG4gICAgICAgIHNhdmVkU3RhdGUucHVzaCh7XG4gICAgICAgICAgb2JqLFxuICAgICAgICAgIHZpc2libGU6IG9iai52aXNpYmxlLFxuICAgICAgICAgIGZydXN0dW1DdWxsZWQ6IG9iai5mcnVzdHVtQ3VsbGVkLFxuICAgICAgICB9KTtcbiAgICAgICAgb2JqLnZpc2libGUgPSB0cnVlO1xuICAgICAgICBvYmouZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCB0ZXggb2YgdGV4dHVyZXMpIHJlbmRlcmVyLmluaXRUZXh0dXJlKHRleCk7XG5cbiAgICBpZiAodXNlc09mZnNjcmVlblBhc3MgJiYgY29tcG9zZXIpIHtcbiAgICAgIHJlbmRlcmVyLnNldFJlbmRlclRhcmdldChjb21wb3Nlci5yZWFkQnVmZmVyKTtcbiAgICB9XG4gICAgYXdhaXQgcmVuZGVyZXIuY29tcGlsZUFzeW5jKHNjZW5lLCBjYW1lcmEpO1xuICAgIGlmICh1c2VzT2Zmc2NyZWVuUGFzcykgcmVuZGVyZXIuc2V0UmVuZGVyVGFyZ2V0KHByZXZUYXJnZXQpO1xuXG4gICAgaWYgKGNvbXBvc2VyKSBjb21wb3Nlci5yZW5kZXIoKTtcbiAgICBlbHNlIHJlbmRlcmVyLnJlbmRlcihzY2VuZSwgY2FtZXJhKTtcblxuICAgIGF3YWl0IG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gcmVzb2x2ZSgpKSk7XG4gIH0gZmluYWxseSB7XG4gICAgaWYgKHVzZXNPZmZzY3JlZW5QYXNzKSByZW5kZXJlci5zZXRSZW5kZXJUYXJnZXQocHJldlRhcmdldCk7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBzYXZlZFN0YXRlKSB7XG4gICAgICBlbnRyeS5vYmoudmlzaWJsZSA9IGVudHJ5LnZpc2libGU7XG4gICAgICBlbnRyeS5vYmouZnJ1c3R1bUN1bGxlZCA9IGVudHJ5LmZydXN0dW1DdWxsZWQ7XG4gICAgfVxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgRm91bmRyeUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgcG91ckludGVydmFsOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbW9sdGVuX3ZvbHVtZV9mb3VuZHJ5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9mb3VuZHJ5X2JnbS5tcDMnLFxuICAgICAgICBiZWxsOiAnYXNzZXRzL2F1ZGlvL2JlbGxfbWF0Y2gud2F2JyxcbiAgICAgICAgcG91cjogJ2Fzc2V0cy9hdWRpby9wb3VyX2xvb3Aud2F2JyxcbiAgICAgICAgb3ZlcmZsb3c6ICdhc3NldHMvYXVkaW8vb3ZlcmZsb3dfc2l6emxlLndhdicsXG4gICAgICAgIHVuZGVyZmlsbDogJ2Fzc2V0cy9hdWRpby91bmRlcmZpbGxfdGh1ZC53YXYnLFxuICAgICAgICBzZWxlY3Q6ICdhc3NldHMvYXVkaW8vc2VsZWN0X2NsaW5rLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHMgd2l0aG91dCBhdWRpbyBjb2RlY3NcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2VsZWN0KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3NlbGVjdCcsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC40OCwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUJlbGwoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnYmVsbCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcGxheU92ZXJmbG93KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ292ZXJmbG93JywgeyB2b2x1bWU6IDAuODIgfSk7XG4gIH1cblxuICBwbGF5VW5kZXJmaWxsKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3VuZGVyZmlsbCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gIH1cblxuICBzdGFydFBvdXJTb3VuZCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAodGhpcy5wb3VySW50ZXJ2YWwgIT09IG51bGwpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdwb3VyJywgeyB2b2x1bWU6IDAuNTIsIHJhdGU6IDAuOTUgfSk7XG4gICAgdGhpcy5wb3VySW50ZXJ2YWwgPSB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgdGhpcy5tZ3IucGxheVNmeCgncG91cicsIHsgdm9sdW1lOiAwLjQ1LCByYXRlOiAwLjkyICsgTWF0aC5yYW5kb20oKSAqIDAuMTQgfSk7XG4gICAgfSwgMTE1MCk7XG4gIH1cblxuICBzdG9wUG91clNvdW5kKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBvdXJJbnRlcnZhbCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFySW50ZXJ2YWwodGhpcy5wb3VySW50ZXJ2YWwpO1xuICAgICAgdGhpcy5wb3VySW50ZXJ2YWwgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RvcFBvdXJTb3VuZCgpO1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFBLFlBQVlBLFlBQVc7OztBQzREdkIsSUFBTSwwQkFBMEI7QUFHaEMsSUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsU0FBUyxnQkFBOEM7QUFDckQsU0FBUSxXQUErQztBQUN6RDtBQUVBLFNBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osTUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsV0FBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsRUFDM0Q7QUFDQSxTQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxRQUFJLFVBQVU7QUFDZCxVQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFVBQUksUUFBUztBQUNiLGdCQUFVO0FBQ1YsdUJBQWlCLElBQUksT0FBTztBQUM1QixjQUFRO0FBQUEsUUFDTjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzVDLEdBQUcsdUJBQXVCO0FBRTFCLFlBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsTUFDQyxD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QUMsVUFBa0IsS0FBSyxhQUFhLEtBQUs7QUFBQSxNQUN4RCxhQUFhLE1BQU0sS0FBSyxZQUFZO0FBQUEsTUFDcEMsV0FBVyxNQUFNLEtBQUssVUFBVTtBQUFBLE1BQ2hDLFdBQVcsTUFBTSxLQUFLLFVBQVU7QUFBQSxJQUNsQztBQUFBLEVBQ0Y7QUFDRjtBQUVBLElBQU0sT0FBTyxJQUFJLHdCQUF3QjtBQUN6QyxLQUFLLEtBQUssS0FBSzsiLAogICJuYW1lcyI6IFsiVEhSRUUiLCAiVEhSRUUiLCAiQm94MyIsICJvZmZzZXQiLCAiY291bnQiLCAibm9kZUluZGV4MzIiLCAidWludDE2QXJyYXkiLCAidWludDMyQXJyYXkiLCAibm9kZUluZGV4MTYiLCAidGVtcCIsICJCb3gzIiwgIkJveDMiLCAiQm94MyIsICJCb3gzIiwgIkJveDMiLCAiQnVmZmVyQXR0cmlidXRlIiwgIlZlY3RvcjMiLCAiTWF0cml4NCIsICJWZWN0b3IzIiwgIk1hdHJpeDQiLCAiTGluZTMiLCAiVmVjdG9yMyIsICJWZWN0b3IyIiwgIkxpbmUzIiwgIlBsYW5lIiwgIlZlY3RvcjMiLCAiY2xvc2VzdFBvaW50TGluZVRvTGluZSIsICJ0ZW1wMSIsICJ0ZW1wMiIsICJjbG9zZXN0UG9pbnRzU2VnbWVudFRvU2VnbWVudCIsICJzcGhlcmVJbnRlcnNlY3RUcmlhbmdsZSIsICJ0cmlhbmdsZSIsICJWZWN0b3IzIiwgIlBsYW5lIiwgIkxpbmUzIiwgIlZlY3RvcjIiLCAidHJpYW5nbGUiLCAiVmVjdG9yMyIsICJNYXRyaXg0IiwgInRyaWFuZ2xlIiwgImNsb3Nlc3RQb2ludFRvUG9pbnQiLCAiTGluZTMiLCAiVmVjdG9yMyIsICJWZWN0b3IzIiwgIlZlY3RvcjIiLCAiVHJpYW5nbGUiLCAiVmVjdG9yMiIsICJWZWN0b3IzIiwgIlRyaWFuZ2xlIiwgInRyaWFuZ2xlIiwgIl90cmF2ZXJzZSIsICJieXRlT2Zmc2V0IiwgInRyaWFuZ2xlIiwgIkJveDMiLCAiTWF0cml4NCIsICJCb3gzIiwgIk1hdHJpeDQiLCAiTWF0cml4NCIsICJWZWN0b3IzIiwgIk1hdHJpeDQiLCAib2JiIiwgIm9iYjIiLCAidGVtcDEiLCAiVmVjdG9yMyIsICJ0cmlhbmdsZSIsICJ0cmlhbmdsZTIiLCAiX3RyYXZlcnNlIiwgImJ5dGVPZmZzZXQiLCAiX3JheWNhc3QiLCAiX3h5ekZpZWxkcyIsICJfcmF5Y2FzdEZpcnN0IiwgIkJveDMiLCAiTWF0cml4NCIsICJib3VuZGluZ0JveCIsICJCb3gzIiwgInRyaWFuZ2xlIiwgInRyaWFuZ2xlMiIsICJpbnZlcnRlZE1hdCIsICJNYXRyaXg0IiwgIm9iYiIsICJvYmIyIiwgIl9pbnRlcnNlY3RzR2VvbWV0cnkiLCAiTWF0cml4NCIsICJWZWN0b3IzIiwgInRlbXBNYXRyaXgiLCAiTWF0cml4NCIsICJvYmIiLCAib2JiMiIsICJ0ZW1wMSIsICJWZWN0b3IzIiwgInRlbXAyIiwgInRlbXAzIiwgInRlbXA0IiwgInRyaWFuZ2xlIiwgInRyaWFuZ2xlMiIsICJWZWN0b3IzIiwgIk1hdHJpeDQiLCAiQnVmZmVyQXR0cmlidXRlIiwgInJvb3RzIiwgInRyaWFuZ2xlIiwgInRyaWFuZ2xlMiIsICJib3giLCAiUkVWSVNJT04iLCAiUkVWSVNJT04iLCAibCIsICJUSFJFRSJdCn0K
