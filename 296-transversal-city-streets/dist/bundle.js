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

  // src/districts.ts
  var WORLD_WIDTH = 1200;
  var WORLD_HEIGHT = 700;
  var ANGLE_RULES = {
    corresponding: {
      id: "corresponding",
      label: "Corresponding (=)",
      shortLabel: "Corresponding",
      relationTag: "Congruent",
      explanation: "Corresponding angles sit in the same matching corner at parallel intersections and are equal."
    },
    alternate_interior: {
      id: "alternate_interior",
      label: "Alternate Interior (=)",
      shortLabel: "Alt. Interior",
      relationTag: "Congruent",
      explanation: "Alternate interior angles lie between parallel lines on opposite sides of the transversal and are equal."
    },
    co_interior: {
      id: "co_interior",
      label: "Co-Interior (180\xB0)",
      shortLabel: "Co-Interior",
      relationTag: "Supplementary",
      explanation: "Co-interior (same-side interior) angles between parallel lines are supplementary and add to 180\xB0."
    },
    triangle_sum: {
      id: "triangle_sum",
      label: "Triangle Sum (180\xB0)",
      shortLabel: "Triangle 180\xB0",
      relationTag: "Interior Sum",
      explanation: "The three interior angles of any triangle always sum to 180\xB0."
    },
    exterior_angle: {
      id: "exterior_angle",
      label: "Exterior Angle (= Sum)",
      shortLabel: "Exterior Angle",
      relationTag: "Remote Sum",
      explanation: "An exterior angle of a triangle equals the sum of the two non-adjacent (remote) interior angles."
    }
  };
  function degToRad(deg) {
    return deg * Math.PI / 180;
  }
  function lineXAtY(x0, y0, thetaDeg, y) {
    return x0 + (y - y0) / Math.tan(degToRad(thetaDeg));
  }
  function buildDistrict1() {
    const theta = 64;
    const y1 = 175;
    const y2 = 345;
    const y3 = 515;
    const xCenter = 600;
    const x1 = lineXAtY(xCenter, y2, theta, y1);
    const x2 = xCenter;
    const x3 = lineXAtY(xCenter, y2, theta, y3);
    const xTop = lineXAtY(xCenter, y2, theta, 40);
    const xBot = lineXAtY(xCenter, y2, theta, 660);
    return {
      id: 0,
      code: "DISTRICT 1",
      name: "Midtown Parallel",
      subtitle: "Parallel Boulevards & Single Transversal",
      parks: [
        { x: 140, y: 215, w: 155, h: 90 },
        { x: 905, y: 385, w: 165, h: 90 }
      ],
      roads: [
        {
          id: "d1_b1",
          name: "1ST BLVD",
          p1: { x: 80, y: y1 },
          p2: { x: 1120, y: y1 },
          kind: "parallel",
          parallelMarkers: [0.16, 0.84],
          flowDir: 1
        },
        {
          id: "d1_b2",
          name: "2ND BLVD",
          p1: { x: 80, y: y2 },
          p2: { x: 1120, y: y2 },
          kind: "parallel",
          parallelMarkers: [0.16, 0.84],
          flowDir: -1
        },
        {
          id: "d1_b3",
          name: "3RD BLVD",
          p1: { x: 80, y: y3 },
          p2: { x: 1120, y: y3 },
          kind: "parallel",
          parallelMarkers: [0.16, 0.84],
          flowDir: 1
        },
        {
          id: "d1_t1",
          name: "MIDTOWN WAY",
          p1: { x: xTop, y: 40 },
          p2: { x: xBot, y: 660 },
          kind: "transversal",
          flowDir: 1
        }
      ],
      challenges: [
        {
          id: "d1_s1",
          code: "SIGNAL 1A",
          intersection: { x: x2, y: y2 },
          prompt: "1st Blvd \u2225 2nd Blvd. The top-left angle at 1st Blvd is <code>64\xB0</code>. Tag the relationship and find the matching angle at 2nd Blvd.",
          givenArcs: [
            { cx: x1, cy: y1, startDeg: 180, endDeg: 180 + theta, radius: 52, label: "64\xB0", role: "given" }
          ],
          targetArc: {
            cx: x2,
            cy: y2,
            startDeg: 180,
            endDeg: 180 + theta,
            radius: 54,
            label: "?",
            role: "target"
          },
          pairConnector: [
            { x: x1 - 44, y: y1 - 24 },
            { x: x2 - 44, y: y2 - 24 }
          ],
          correctRule: "corresponding",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "angle",
          correctValue: 64,
          valueChoices: [64, 116, 26, 90],
          jamHint: "Gridlock! Both angles occupy the exact same top-left corner of parallel boulevards \u2014 they are Corresponding (Congruent = 64\xB0).",
          solvedLabel: "64\xB0"
        },
        {
          id: "d1_s2",
          code: "SIGNAL 1B",
          intersection: { x: x3, y: y3 },
          prompt: "2nd Blvd \u2225 3rd Blvd. The bottom-left interior angle at 2nd Blvd is <code>116\xB0</code>. Find the Alternate Interior angle at 3rd Blvd.",
          givenArcs: [
            { cx: x2, cy: y2, startDeg: theta, endDeg: 180, radius: 50, label: "116\xB0", role: "given" }
          ],
          targetArc: {
            cx: x3,
            cy: y3,
            startDeg: 180 + theta,
            endDeg: 360,
            radius: 52,
            label: "?",
            role: "target"
          },
          pairConnector: [
            { x: x2 - 26, y: y2 + 40 },
            { x: x3 + 26, y: y3 - 40 }
          ],
          correctRule: "alternate_interior",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "angle",
          correctValue: 116,
          valueChoices: [64, 116, 126, 58],
          jamHint: "Gridlock! Alternate interior angles sit on opposite sides of Midtown Way between parallel boulevards \u2014 they are Congruent (116\xB0).",
          solvedLabel: "116\xB0"
        },
        {
          id: "d1_s3",
          code: "SIGNAL 1C",
          intersection: { x: x1, y: y1 },
          prompt: "1st Blvd \u2225 2nd Blvd. The top-right interior angle at 2nd Blvd is <code>116\xB0</code>. Find the Co-Interior (same-side) angle at 1st Blvd.",
          givenArcs: [
            { cx: x2, cy: y2, startDeg: 180 + theta, endDeg: 360, radius: 50, label: "116\xB0", role: "given" }
          ],
          targetArc: {
            cx: x1,
            cy: y1,
            startDeg: 0,
            endDeg: theta,
            radius: 54,
            label: "?",
            role: "target"
          },
          pairConnector: [
            { x: x2 + 32, y: y2 - 36 },
            { x: x1 + 42, y: y1 + 26 }
          ],
          correctRule: "co_interior",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "angle",
          correctValue: 64,
          valueChoices: [116, 64, 54, 74],
          jamHint: "Gridlock! Co-Interior angles on the same side of a transversal are Supplementary: 180\xB0 \u2212 116\xB0 = 64\xB0.",
          solvedLabel: "64\xB0"
        }
      ]
    };
  }
  function buildDistrict2() {
    const theta = 58;
    const y1 = 170;
    const y2 = 345;
    const y3 = 520;
    const xCenter = 600;
    const x1 = lineXAtY(xCenter, y2, theta, y1);
    const x2 = xCenter;
    const x3 = lineXAtY(xCenter, y2, theta, y3);
    const xTop = lineXAtY(xCenter, y2, theta, 40);
    const xBot = lineXAtY(xCenter, y2, theta, 660);
    return {
      id: 1,
      code: "DISTRICT 2",
      name: "Diagonal Crossing",
      subtitle: "Algebraic Transversal Expressions (Solve for x)",
      parks: [
        { x: 880, y: 205, w: 180, h: 100 },
        { x: 150, y: 390, w: 175, h: 90 }
      ],
      roads: [
        {
          id: "d2_b1",
          name: "OAK BLVD",
          p1: { x: 80, y: y1 },
          p2: { x: 1120, y: y1 },
          kind: "parallel",
          parallelMarkers: [0.15, 0.85],
          flowDir: 1
        },
        {
          id: "d2_b2",
          name: "PINE BLVD",
          p1: { x: 80, y: y2 },
          p2: { x: 1120, y: y2 },
          kind: "parallel",
          parallelMarkers: [0.15, 0.85],
          flowDir: -1
        },
        {
          id: "d2_b3",
          name: "ELM BLVD",
          p1: { x: 80, y: y3 },
          p2: { x: 1120, y: y3 },
          kind: "parallel",
          parallelMarkers: [0.15, 0.85],
          flowDir: 1
        },
        {
          id: "d2_t1",
          name: "DIAGONAL PKWY",
          p1: { x: xTop, y: 40 },
          p2: { x: xBot, y: 660 },
          kind: "transversal",
          flowDir: 1
        }
      ],
      challenges: [
        {
          id: "d2_s1",
          code: "SIGNAL 2A",
          intersection: { x: x2, y: y2 },
          prompt: "Oak Blvd \u2225 Pine Blvd. Corresponding angles measure <code>58\xB0</code> and <code>2x + 14\xB0</code>. Tag the rule and solve for <code>x</code>.",
          givenArcs: [
            { cx: x1, cy: y1, startDeg: 180, endDeg: 180 + theta, radius: 52, label: "58\xB0", role: "given" }
          ],
          targetArc: {
            cx: x2,
            cy: y2,
            startDeg: 180,
            endDeg: 180 + theta,
            radius: 56,
            label: "2x+14\xB0",
            role: "target"
          },
          pairConnector: [
            { x: x1 - 46, y: y1 - 24 },
            { x: x2 - 46, y: y2 - 24 }
          ],
          correctRule: "corresponding",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "x",
          correctValue: 22,
          valueChoices: [22, 36, 54, 18],
          jamHint: "Gridlock! Corresponding angles are equal: 2x + 14 = 58 \u2192 2x = 44 \u2192 x = 22.",
          solvedLabel: "x=22 (58\xB0)"
        },
        {
          id: "d2_s2",
          code: "SIGNAL 2B",
          intersection: { x: x3, y: y3 },
          prompt: "Pine Blvd \u2225 Elm Blvd. Alternate interior angles are <code>3x \u2212 10\xB0</code> and <code>2x + 34\xB0</code>. Tag the rule and solve for <code>x</code>.",
          givenArcs: [
            { cx: x2, cy: y2, startDeg: theta, endDeg: 180, radius: 52, label: "3x\u221210\xB0", role: "given" }
          ],
          targetArc: {
            cx: x3,
            cy: y3,
            startDeg: 180 + theta,
            endDeg: 360,
            radius: 54,
            label: "2x+34\xB0",
            role: "target"
          },
          pairConnector: [
            { x: x2 - 28, y: y2 + 40 },
            { x: x3 + 28, y: y3 - 40 }
          ],
          correctRule: "alternate_interior",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "x",
          correctValue: 44,
          valueChoices: [44, 24, 31, 52],
          jamHint: "Gridlock! Alternate interior angles are equal: 3x \u2212 10 = 2x + 34 \u2192 x = 44 (both angles = 122\xB0).",
          solvedLabel: "x=44 (122\xB0)"
        },
        {
          id: "d2_s3",
          code: "SIGNAL 2C",
          intersection: { x: x1, y: y1 },
          prompt: "Oak Blvd \u2225 Pine Blvd. Co-interior angles measure <code>58\xB0</code> and <code>4x + 6\xB0</code>. Tag the rule and solve for <code>x</code>.",
          givenArcs: [
            { cx: x1, cy: y1, startDeg: 0, endDeg: theta, radius: 50, label: "58\xB0", role: "given" }
          ],
          targetArc: {
            cx: x2,
            cy: y2,
            startDeg: 180 + theta,
            endDeg: 360,
            radius: 54,
            label: "4x+6\xB0",
            role: "target"
          },
          pairConnector: [
            { x: x1 + 42, y: y1 + 26 },
            { x: x2 + 34, y: y2 - 36 }
          ],
          correctRule: "co_interior",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "x",
          correctValue: 29,
          valueChoices: [29, 13, 32, 24],
          jamHint: "Gridlock! Co-Interior angles add to 180\xB0: 58 + (4x + 6) = 180 \u2192 4x = 116 \u2192 x = 29.",
          solvedLabel: "x=29 (122\xB0)"
        }
      ]
    };
  }
  function buildDistrict3() {
    const yBase = 510;
    const Ax = 380;
    const Bx = 760;
    const AB = Bx - Ax;
    const AC = AB * Math.sin(degToRad(65)) / Math.sin(degToRad(60));
    const Cx = Ax + AC * Math.cos(degToRad(55));
    const Cy = yBase - AC * Math.sin(degToRad(55));
    const westDirX = Math.cos(degToRad(-55));
    const westDirY = Math.sin(degToRad(-55));
    const eastDirX = Math.cos(degToRad(-115));
    const eastDirY = Math.sin(degToRad(-115));
    const tri = [
      { x: Ax, y: yBase },
      { x: Bx, y: yBase },
      { x: Cx, y: Cy }
    ];
    return {
      id: 2,
      code: "DISTRICT 3",
      name: "Triangle Plaza",
      subtitle: "Triangle Interior Sum (180\xB0) & Exterior Angle Theorem",
      parks: [
        { x: 120, y: 175, w: 160, h: 135 },
        { x: 920, y: 185, w: 165, h: 125 }
      ],
      roads: [
        {
          id: "d3_base",
          name: "PLAZA AVE",
          p1: { x: 80, y: yBase },
          p2: { x: 1120, y: yBase },
          kind: "base",
          flowDir: 1
        },
        {
          id: "d3_west",
          name: "WEST APEX",
          p1: { x: Ax - westDirX * 150, y: yBase - westDirY * 150 },
          p2: { x: Cx + westDirX * 145, y: Cy + westDirY * 145 },
          kind: "transversal",
          flowDir: 1
        },
        {
          id: "d3_east",
          name: "EAST APEX",
          p1: { x: Bx - eastDirX * 150, y: yBase - eastDirY * 150 },
          p2: { x: Cx + eastDirX * 145, y: Cy + eastDirY * 145 },
          kind: "transversal",
          flowDir: -1
        }
      ],
      challenges: [
        {
          id: "d3_s1",
          code: "SIGNAL 3A",
          intersection: { x: Cx, y: Cy },
          prompt: "Inside Triangle Plaza, the base interior angles are <code>55\xB0</code> and <code>65\xB0</code>. Find the top interior angle <code>\u2220C</code>.",
          highlightTriangle: tri,
          givenArcs: [
            { cx: Ax, cy: yBase, startDeg: 305, endDeg: 360, radius: 56, label: "55\xB0", role: "given" },
            { cx: Bx, cy: yBase, startDeg: 180, endDeg: 245, radius: 56, label: "65\xB0", role: "given" }
          ],
          targetArc: {
            cx: Cx,
            cy: Cy,
            startDeg: 65,
            endDeg: 125,
            radius: 58,
            label: "?",
            role: "target"
          },
          correctRule: "triangle_sum",
          ruleChoices: ["triangle_sum", "exterior_angle", "co_interior"],
          answerKind: "angle",
          correctValue: 60,
          valueChoices: [60, 120, 50, 70],
          jamHint: "Gridlock! The three interior angles of a triangle sum to 180\xB0: 180\xB0 \u2212 (55\xB0 + 65\xB0) = 60\xB0.",
          solvedLabel: "60\xB0"
        },
        {
          id: "d3_s2",
          code: "SIGNAL 3B",
          intersection: { x: Bx, y: yBase },
          prompt: "Remote interior angles are <code>55\xB0</code> and <code>60\xB0</code>. Apply the Exterior Angle Theorem to calibrate the eastern exterior angle.",
          highlightTriangle: tri,
          givenArcs: [
            { cx: Ax, cy: yBase, startDeg: 305, endDeg: 360, radius: 54, label: "55\xB0", role: "given" },
            { cx: Cx, cy: Cy, startDeg: 65, endDeg: 125, radius: 54, label: "60\xB0", role: "given" }
          ],
          targetArc: {
            cx: Bx,
            cy: yBase,
            startDeg: 245,
            endDeg: 360,
            radius: 60,
            label: "?",
            role: "target"
          },
          correctRule: "exterior_angle",
          ruleChoices: ["triangle_sum", "exterior_angle", "corresponding"],
          answerKind: "angle",
          correctValue: 115,
          valueChoices: [115, 65, 125, 105],
          jamHint: "Gridlock! By the Exterior Angle Theorem, the exterior angle equals the sum of the two remote interior angles: 55\xB0 + 60\xB0 = 115\xB0.",
          solvedLabel: "115\xB0"
        },
        {
          id: "d3_s3",
          code: "SIGNAL 3C",
          intersection: { x: Ax, y: yBase },
          prompt: "The western exterior angle is <code>125\xB0</code>, and remote interior angles are <code>60\xB0</code> and <code>3x + 5\xB0</code>. Solve for <code>x</code>.",
          highlightTriangle: tri,
          givenArcs: [
            { cx: Ax, cy: yBase, startDeg: 180, endDeg: 305, radius: 60, label: "125\xB0", role: "given" },
            { cx: Cx, cy: Cy, startDeg: 65, endDeg: 125, radius: 52, label: "60\xB0", role: "given" }
          ],
          targetArc: {
            cx: Bx,
            cy: yBase,
            startDeg: 180,
            endDeg: 245,
            radius: 58,
            label: "3x+5\xB0",
            role: "target"
          },
          correctRule: "exterior_angle",
          ruleChoices: ["triangle_sum", "exterior_angle", "alternate_interior"],
          answerKind: "x",
          correctValue: 20,
          valueChoices: [20, 40, 25, 15],
          jamHint: "Gridlock! Exterior Angle Theorem: 60 + (3x + 5) = 125 \u2192 3x + 65 = 125 \u2192 3x = 60 \u2192 x = 20.",
          solvedLabel: "x=20 (65\xB0)"
        }
      ]
    };
  }
  function buildDistrict4() {
    const y1 = 165;
    const y2 = 410;
    const y3 = 565;
    const Px = 570;
    const Py = y1;
    const Qx = lineXAtY(Px, Py, 130, y2);
    const Rx = lineXAtY(Px, Py, 60, y2);
    const Sx = lineXAtY(Px, Py, 60, y3);
    const alphaTopX = lineXAtY(Px, Py, 130, 50);
    const alphaBotX = lineXAtY(Px, Py, 130, 650);
    const betaTopX = lineXAtY(Px, Py, 60, 50);
    const betaBotX = lineXAtY(Px, Py, 60, 650);
    const tri = [
      { x: Px, y: Py },
      { x: Qx, y: y2 },
      { x: Rx, y: y2 }
    ];
    return {
      id: 3,
      code: "DISTRICT 4",
      name: "Grand Central Grid",
      subtitle: "Master Challenge: Parallel Laws + Triangle Exterior Theorem",
      parks: [
        { x: 120, y: 215, w: 145, h: 145 },
        { x: 925, y: 215, w: 155, h: 145 }
      ],
      roads: [
        {
          id: "d4_b1",
          name: "NORTH GRAND",
          p1: { x: 80, y: y1 },
          p2: { x: 1120, y: y1 },
          kind: "parallel",
          parallelMarkers: [0.16, 0.84],
          flowDir: 1
        },
        {
          id: "d4_b2",
          name: "SOUTH GRAND",
          p1: { x: 80, y: y2 },
          p2: { x: 1120, y: y2 },
          kind: "parallel",
          parallelMarkers: [0.16, 0.84],
          flowDir: -1
        },
        {
          id: "d4_b3",
          name: "TERMINAL BLVD",
          p1: { x: 80, y: y3 },
          p2: { x: 1120, y: y3 },
          kind: "parallel",
          parallelMarkers: [0.16, 0.84],
          flowDir: 1
        },
        {
          id: "d4_alpha",
          name: "ALPHA WAY",
          p1: { x: alphaTopX, y: 50 },
          p2: { x: alphaBotX, y: 650 },
          kind: "transversal",
          flowDir: 1
        },
        {
          id: "d4_beta",
          name: "BETA WAY",
          p1: { x: betaTopX, y: 50 },
          p2: { x: betaBotX, y: 650 },
          kind: "transversal",
          flowDir: 1
        }
      ],
      challenges: [
        {
          id: "d4_s1",
          code: "SIGNAL 4A",
          intersection: { x: Qx, y: y2 },
          prompt: "North Grand \u2225 South Grand. Along Alpha Way, the top-left interior angle at North Grand is <code>50\xB0</code>. Find <code>\u2220Q</code>.",
          givenArcs: [
            { cx: Px, cy: Py, startDeg: 130, endDeg: 180, radius: 54, label: "50\xB0", role: "given" }
          ],
          targetArc: {
            cx: Qx,
            cy: y2,
            startDeg: 310,
            endDeg: 360,
            radius: 56,
            label: "?",
            role: "target"
          },
          pairConnector: [
            { x: Px - 44, y: Py + 18 },
            { x: Qx + 44, y: y2 - 20 }
          ],
          correctRule: "alternate_interior",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "angle",
          correctValue: 50,
          valueChoices: [50, 130, 60, 70],
          jamHint: "Gridlock! North Grand \u2225 South Grand makes those Alternate Interior angles \u2014 they are Congruent (50\xB0).",
          solvedLabel: "50\xB0"
        },
        {
          id: "d4_s2",
          code: "SIGNAL 4B",
          intersection: { x: Px, y: Py },
          prompt: "Inside the central triangle, base angles are <code>50\xB0</code> and <code>60\xB0</code>. Top interior angle is <code>2x + 10\xB0</code>. Solve for <code>x</code>.",
          highlightTriangle: tri,
          givenArcs: [
            { cx: Qx, cy: y2, startDeg: 310, endDeg: 360, radius: 52, label: "50\xB0", role: "given" },
            { cx: Rx, cy: y2, startDeg: 180, endDeg: 240, radius: 52, label: "60\xB0", role: "given" }
          ],
          targetArc: {
            cx: Px,
            cy: Py,
            startDeg: 60,
            endDeg: 130,
            radius: 58,
            label: "2x+10\xB0",
            role: "target"
          },
          correctRule: "triangle_sum",
          ruleChoices: ["triangle_sum", "exterior_angle", "corresponding"],
          answerKind: "x",
          correctValue: 30,
          valueChoices: [30, 35, 50, 25],
          jamHint: "Gridlock! Triangle interior angles sum to 180\xB0: 50 + 60 + (2x + 10) = 180 \u2192 2x = 60 \u2192 x = 30.",
          solvedLabel: "x=30 (70\xB0)"
        },
        {
          id: "d4_s3",
          code: "SIGNAL 4C",
          intersection: { x: Rx, y: y2 },
          prompt: "Remote interior angles of the triangle are <code>50\xB0</code> and <code>70\xB0</code>. The exterior angle at South Grand is <code>4x\xB0</code>. Solve for <code>x</code>.",
          highlightTriangle: tri,
          givenArcs: [
            { cx: Qx, cy: y2, startDeg: 310, endDeg: 360, radius: 50, label: "50\xB0", role: "given" },
            { cx: Px, cy: Py, startDeg: 60, endDeg: 130, radius: 52, label: "70\xB0", role: "given" }
          ],
          targetArc: {
            cx: Rx,
            cy: y2,
            startDeg: 240,
            endDeg: 360,
            radius: 58,
            label: "4x\xB0",
            role: "target"
          },
          correctRule: "exterior_angle",
          ruleChoices: ["triangle_sum", "exterior_angle", "co_interior"],
          answerKind: "x",
          correctValue: 30,
          valueChoices: [30, 15, 25, 45],
          jamHint: "Gridlock! Exterior Angle Theorem: 4x = 50 + 70 = 120 \u2192 x = 30.",
          solvedLabel: "x=30 (120\xB0)"
        },
        {
          id: "d4_s4",
          code: "SIGNAL 4D",
          intersection: { x: Sx, y: y3 },
          prompt: "South Grand \u2225 Terminal Blvd. Co-interior angles along Beta Way are <code>60\xB0</code> and <code>5x \u2212 5\xB0</code>. Solve for <code>x</code>.",
          givenArcs: [
            { cx: Rx, cy: y2, startDeg: 0, endDeg: 60, radius: 48, label: "60\xB0", role: "given" }
          ],
          targetArc: {
            cx: Sx,
            cy: y3,
            startDeg: 240,
            endDeg: 360,
            radius: 56,
            label: "5x\u22125\xB0",
            role: "target"
          },
          pairConnector: [
            { x: Rx + 40, y: y2 + 24 },
            { x: Sx + 28, y: y3 - 38 }
          ],
          correctRule: "co_interior",
          ruleChoices: ["corresponding", "alternate_interior", "co_interior"],
          answerKind: "x",
          correctValue: 25,
          valueChoices: [25, 13, 23, 30],
          jamHint: "Gridlock! Co-Interior angles add to 180\xB0: 60 + (5x \u2212 5) = 180 \u2192 5x = 125 \u2192 x = 25.",
          solvedLabel: "x=25 (120\xB0)"
        }
      ]
    };
  }
  var DISTRICTS = [
    buildDistrict1(),
    buildDistrict2(),
    buildDistrict3(),
    buildDistrict4()
  ];

  // src/renderer.ts
  function degToRad2(deg) {
    return deg * Math.PI / 180;
  }
  var CityRenderer = class {
    canvas;
    ctx;
    transform = {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      cssWidth: 1280,
      cssHeight: 720
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(240, window.innerHeight);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.transform.cssWidth = w;
      this.transform.cssHeight = h;
    }
    updateTransform(dockVisible) {
      const w = this.transform.cssWidth;
      const h = this.transform.cssHeight;
      const topSafe = h < 500 ? 60 : 78;
      const bottomSafe = dockVisible ? h < 500 ? 150 : 186 : 72;
      const sideSafe = 16;
      const availW = Math.max(240, w - sideSafe * 2);
      const availH = Math.max(180, h - topSafe - bottomSafe);
      const scale = Math.min(availW / WORLD_WIDTH, availH / WORLD_HEIGHT);
      this.transform.scale = scale;
      this.transform.offsetX = (w - WORLD_WIDTH * scale) * 0.5;
      this.transform.offsetY = topSafe + (availH - WORLD_HEIGHT * scale) * 0.5;
    }
    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.transform.offsetX) / this.transform.scale,
        y: (sy - this.transform.offsetY) / this.transform.scale
      };
    }
    hitTestChallenge(sim, clientX, clientY) {
      const pt = this.screenToWorld(clientX, clientY);
      let best = null;
      let bestDist = 74;
      for (const ch of sim.district.challenges) {
        if (sim.statuses.get(ch.id) === "synced") continue;
        const dHub = Math.hypot(pt.x - ch.intersection.x, pt.y - ch.intersection.y);
        const midRad = degToRad2((ch.targetArc.startDeg + ch.targetArc.endDeg) * 0.5);
        const bx = ch.targetArc.cx + Math.cos(midRad) * (ch.targetArc.radius + 26);
        const by = ch.targetArc.cy + Math.sin(midRad) * (ch.targetArc.radius + 26);
        const dBadge = Math.hypot(pt.x - bx, pt.y - by);
        const d = Math.min(dHub, dBadge);
        if (d < bestDist) {
          bestDist = d;
          best = ch;
        }
      }
      return best;
    }
    render(sim, dockVisible) {
      this.updateTransform(dockVisible);
      const ctx = this.ctx;
      const { cssWidth: w, cssHeight: h, scale, offsetX, offsetY } = this.transform;
      ctx.fillStyle = "#090e18";
      ctx.fillRect(0, 0, w, h);
      this.drawBlueprintGrid(ctx, w, h);
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      this.drawCityBlocks(ctx, sim);
      const active = sim.activeChallenge;
      if (active?.highlightTriangle) {
        this.drawTriangleHighlight(ctx, active.highlightTriangle, sim.elapsed);
      }
      for (const road of sim.district.roads) {
        this.drawRoad(ctx, road, sim.elapsed);
      }
      if (active?.pairConnector) {
        this.drawPairConnector(ctx, active.pairConnector[0], active.pairConnector[1], sim.elapsed);
      }
      for (const p of sim.pulses) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = p.alpha * 0.85;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
      this.drawStreetcars(ctx, sim);
      for (const ch of sim.district.challenges) {
        const status = sim.statuses.get(ch.id) ?? "pending";
        const isSelected = sim.activeChallengeId === ch.id;
        const isHovered = sim.hoveredChallengeId === ch.id;
        this.drawIntersectionSignal(ctx, ch, status, isSelected, isHovered, sim.elapsed);
      }
      const activeArcs = active ? [...active.givenArcs, active.targetArc] : [];
      const overlapsActive = (arc) => activeArcs.some(
        (a) => Math.hypot(a.cx - arc.cx, a.cy - arc.cy) < 12 && a.startDeg < arc.endDeg && arc.startDeg < a.endDeg
      );
      for (const ch of sim.district.challenges) {
        if (sim.activeChallengeId === ch.id) continue;
        const status = sim.statuses.get(ch.id) ?? "pending";
        if (overlapsActive(ch.targetArc)) continue;
        if (status === "synced") {
          this.drawAngleArc(
            ctx,
            { ...ch.targetArc, label: ch.solvedLabel },
            "synced",
            false,
            sim.elapsed
          );
        } else {
          this.drawAngleArc(
            ctx,
            ch.targetArc,
            status === "jammed" ? "jammed" : "target",
            false,
            sim.elapsed
          );
        }
      }
      if (active) {
        const status = sim.statuses.get(active.id) ?? "pending";
        for (const arc of active.givenArcs) {
          this.drawAngleArc(ctx, arc, "given", true, sim.elapsed);
        }
        this.drawAngleArc(
          ctx,
          active.targetArc,
          status === "jammed" ? "jammed" : "target",
          true,
          sim.elapsed
        );
      }
      for (const c of sim.callouts) {
        ctx.save();
        ctx.globalAlpha = c.alpha;
        ctx.font = '700 18px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }
      ctx.restore();
    }
    drawBlueprintGrid(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.045)";
      ctx.lineWidth = 1;
      const step = 44;
      ctx.beginPath();
      for (let x = 0; x < w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(9, 14, 24, 0)");
      grad.addColorStop(1, "rgba(4, 7, 13, 0.62)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    drawCityBlocks(ctx, sim) {
      ctx.save();
      ctx.fillStyle = "rgba(14, 22, 38, 0.72)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, 44, 24, WORLD_WIDTH - 88, WORLD_HEIGHT - 48, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(20, 31, 52, 0.55)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      const blocks = [
        { x: 96, y: 58, w: 180, h: 74 },
        { x: 924, y: 58, w: 175, h: 74 },
        { x: 96, y: 564, w: 195, h: 76 },
        { x: 908, y: 564, w: 190, h: 76 }
      ];
      for (const b of blocks) {
        this.roundRect(ctx, b.x, b.y, b.w, b.h, 8);
        ctx.fill();
        ctx.stroke();
      }
      for (const park of sim.district.parks) {
        ctx.fillStyle = "rgba(16, 185, 129, 0.09)";
        ctx.strokeStyle = "rgba(45, 212, 191, 0.25)";
        ctx.lineWidth = 1.25;
        this.roundRect(ctx, park.x, park.y, park.w, park.h, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
        const cols = 3;
        const rows = 2;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const tx = park.x + (c + 1) / (cols + 1) * park.w;
            const ty = park.y + (r + 1) / (rows + 1) * park.h;
            ctx.beginPath();
            ctx.arc(tx, ty, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
    drawTriangleHighlight(ctx, pts, elapsed) {
      if (pts.length < 3) return;
      ctx.save();
      const pulse = 0.09 + 0.04 * Math.sin(elapsed * 3.2);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(167, 139, 250, ${pulse})`;
      ctx.fill();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.42)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    }
    drawRoad(ctx, road, elapsed) {
      const isParallel = road.kind === "parallel";
      const isTransversal = road.kind === "transversal";
      const roadWidth = isParallel ? 32 : 28;
      const edgeColor = isTransversal ? "#f59e0b" : "#38bdf8";
      const glowColor = isTransversal ? "rgba(245, 158, 11, 0.25)" : "rgba(56, 189, 248, 0.28)";
      const dx = road.p2.x - road.p1.x;
      const dy = road.p2.y - road.p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const angle = Math.atan2(dy, dx);
      ctx.save();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = roadWidth + 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(road.p1.x, road.p1.y);
      ctx.lineTo(road.p2.x, road.p2.y);
      ctx.stroke();
      ctx.strokeStyle = "#151f32";
      ctx.lineWidth = roadWidth;
      ctx.beginPath();
      ctx.moveTo(road.p1.x, road.p1.y);
      ctx.lineTo(road.p2.x, road.p2.y);
      ctx.stroke();
      const half = roadWidth * 0.5 - 1;
      ctx.strokeStyle = edgeColor;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(road.p1.x + nx * half, road.p1.y + ny * half);
      ctx.lineTo(road.p2.x + nx * half, road.p2.y + ny * half);
      ctx.moveTo(road.p1.x - nx * half, road.p1.y - ny * half);
      ctx.lineTo(road.p2.x - nx * half, road.p2.y - ny * half);
      ctx.stroke();
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = isTransversal ? "#fde68a" : "#bae6fd";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -elapsed * 18 * (road.flowDir ?? 1);
      ctx.beginPath();
      ctx.moveTo(road.p1.x, road.p1.y);
      ctx.lineTo(road.p2.x, road.p2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isParallel && road.parallelMarkers) {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = "#2dd4bf";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const t of road.parallelMarkers) {
          const mx = road.p1.x + dx * t;
          const my = road.p1.y + dy * t;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(angle);
          for (const shift of [-5, 4]) {
            ctx.beginPath();
            ctx.moveTo(shift - 5, -7);
            ctx.lineTo(shift + 3, 0);
            ctx.lineTo(shift - 5, 7);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      ctx.globalAlpha = 0.92;
      const labelT = isTransversal ? 0.09 : 0.07;
      const lx = road.p1.x + dx * labelT;
      const ly = road.p1.y + dy * labelT;
      let textAngle = isTransversal ? angle : 0;
      if (textAngle > Math.PI * 0.5) textAngle -= Math.PI;
      if (textAngle < -Math.PI * 0.5) textAngle += Math.PI;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(textAngle);
      ctx.font = '700 12px "Chakra Petch", sans-serif';
      const textW = ctx.measureText(road.name).width;
      ctx.fillStyle = "rgba(9, 14, 24, 0.88)";
      ctx.strokeStyle = isTransversal ? "rgba(245, 158, 11, 0.55)" : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, -textW * 0.5 - 8, -28, textW + 16, 19, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isTransversal ? "#fde68a" : "#bae6fd";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(road.name, 0, -18.5);
      ctx.restore();
      ctx.restore();
    }
    drawPairConnector(ctx, a, b, elapsed) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -elapsed * 24;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
    drawStreetcars(ctx, sim) {
      for (const car of sim.streetcars) {
        const road = sim.district.roads.find((r) => r.id === car.roadId);
        if (!road) continue;
        const dx = road.p2.x - road.p1.x;
        const dy = road.p2.y - road.p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len * car.dir;
        const uy = dy / len * car.dir;
        const rx = -uy * 6.5;
        const ry = ux * 6.5;
        const x = road.p1.x + dx * car.t + rx;
        const y = road.p1.y + dy * car.t + ry;
        const angle = Math.atan2(uy, ux);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        if (car.boostTimer > 0 && !car.stopped) {
          const trailGrad = ctx.createLinearGradient(-car.length * 0.5, 0, -car.length * 1.9, 0);
          trailGrad.addColorStop(0, "rgba(16, 185, 129, 0.65)");
          trailGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
          ctx.fillStyle = trailGrad;
          ctx.fillRect(-car.length * 1.9, -4, car.length * 1.4, 8);
        }
        const headGrad = ctx.createLinearGradient(car.length * 0.5, 0, car.length * 0.5 + 32, 0);
        headGrad.addColorStop(0, "rgba(254, 249, 195, 0.45)");
        headGrad.addColorStop(1, "rgba(254, 249, 195, 0)");
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.moveTo(car.length * 0.45, -4);
        ctx.lineTo(car.length * 0.5 + 32, -11);
        ctx.lineTo(car.length * 0.5 + 32, 11);
        ctx.lineTo(car.length * 0.45, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = car.color;
        ctx.strokeStyle = "#090e18";
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, -car.length * 0.5, -5.5, car.length, 11, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(9, 14, 24, 0.55)";
        ctx.fillRect(-car.length * 0.28, -3, car.length * 0.56, 6);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(car.length * 0.44, -4, 2.5, 2.5);
        ctx.fillRect(car.length * 0.44, 1.5, 2.5, 2.5);
        ctx.fillStyle = car.braking ? "#ff2d55" : "#ef4444";
        if (car.braking) {
          ctx.shadowColor = "#f43f5e";
          ctx.shadowBlur = 10;
        }
        ctx.fillRect(-car.length * 0.52, -4, 2.5, 2.5);
        ctx.fillRect(-car.length * 0.52, 1.5, 2.5, 2.5);
        ctx.restore();
      }
    }
    drawIntersectionSignal(ctx, ch, status, isSelected, isHovered, elapsed) {
      const { x, y } = ch.intersection;
      ctx.save();
      const color = status === "synced" ? "#10b981" : status === "jammed" ? "#f43f5e" : "#f59e0b";
      if (status !== "synced" || isSelected) {
        const pulseSpeed = status === "jammed" ? 7 : 3.2;
        const r = 18 + Math.sin(elapsed * pulseSpeed) * 4.5 + (isHovered ? 3 : 0);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? "#38bdf8" : color;
        ctx.globalAlpha = status === "jammed" ? 0.9 : 0.65;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1322";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isSelected ? "#38bdf8" : color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();
    }
    drawAngleArc(ctx, arc, mode, emphasized, elapsed) {
      const startRad = degToRad2(arc.startDeg);
      const endRad = degToRad2(arc.endDeg);
      const midRad = degToRad2((arc.startDeg + arc.endDeg) * 0.5);
      const strokeColor = mode === "given" ? "#38bdf8" : mode === "synced" ? "#10b981" : mode === "jammed" ? "#f43f5e" : "#a78bfa";
      const fillAlpha = mode === "target" ? emphasized ? 0.28 + 0.08 * Math.sin(elapsed * 4.5) : 0.16 : mode === "jammed" ? 0.3 + 0.12 * Math.sin(elapsed * 8) : mode === "synced" ? 0.18 : 0.2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(arc.cx, arc.cy);
      ctx.arc(arc.cx, arc.cy, arc.radius, startRad, endRad, false);
      ctx.closePath();
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = fillAlpha;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(arc.cx, arc.cy, arc.radius, startRad, endRad, false);
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = emphasized ? 1 : 0.72;
      ctx.lineWidth = emphasized ? 3.5 : 2.5;
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = emphasized ? 12 : 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const badgeDist = arc.radius + (arc.label.length > 4 ? 32 : 24);
      const bx = arc.cx + Math.cos(midRad) * badgeDist;
      const by = arc.cy + Math.sin(midRad) * badgeDist;
      ctx.globalAlpha = emphasized ? 1 : 0.88;
      ctx.font = '700 14px "Space Mono", monospace';
      const textW = ctx.measureText(arc.label).width;
      const pillW = Math.max(36, textW + 16);
      const pillH = 26;
      ctx.fillStyle = mode === "jammed" ? "rgba(136, 19, 55, 0.95)" : "rgba(9, 14, 24, 0.94)";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = emphasized ? 2 : 1.5;
      this.roundRect(ctx, bx - pillW * 0.5, by - pillH * 0.5, pillW, pillH, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mode === "given" ? "#e0f2fe" : mode === "synced" ? "#a7f3d0" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(arc.label, bx, by + 0.5);
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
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

  // src/sfx.ts
  var CityAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "transversal_city_muted"
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/bgm_city_pulse.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const next = this.audio.toggleMute();
      if (!next && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    synthTone(freq, duration, type, gainPeak, delay = 0, endFreq) {
      if (this.audio.isMuted()) return;
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== void 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.audio.unlock();
      this.synthTone(680, 0.055, "triangle", 0.14, 0, 520);
    }
    playSelect() {
      this.audio.unlock();
      this.synthTone(523.25, 0.12, "sine", 0.2, 0);
      this.synthTone(783.99, 0.16, "triangle", 0.18, 0.055);
    }
    playGreenWave() {
      this.audio.unlock();
      this.synthTone(523.25, 0.22, "sine", 0.22, 0);
      this.synthTone(659.25, 0.25, "sine", 0.22, 0.06);
      this.synthTone(783.99, 0.3, "triangle", 0.2, 0.12);
      this.synthTone(1046.5, 0.36, "sine", 0.18, 0.18);
      this.synthTone(1567.98, 0.22, "sine", 0.15, 0.24);
      this.synthTone(1567.98, 0.28, "sine", 0.12, 0.37);
    }
    playGridlock() {
      this.audio.unlock();
      this.synthTone(233.08, 0.2, "sawtooth", 0.16, 0, 215);
      this.synthTone(277.18, 0.2, "sawtooth", 0.14, 0, 260);
      this.synthTone(220, 0.28, "sawtooth", 0.17, 0.22, 196);
      this.synthTone(261.63, 0.28, "sawtooth", 0.15, 0.22, 238);
    }
    playClearJam() {
      this.audio.unlock();
      this.synthTone(340, 0.1, "triangle", 0.18, 0, 580);
      this.synthTone(580, 0.12, "sine", 0.16, 0.06, 740);
    }
    playDistrictUnlock() {
      this.audio.unlock();
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        this.synthTone(n, 0.34, idx === notes.length - 1 ? "sine" : "triangle", 0.2, idx * 0.085);
      });
    }
  };

  // src/simulation.ts
  var STREETCAR_COLORS = ["#38bdf8", "#2dd4bf", "#fbbf24", "#a78bfa", "#f472b6"];
  var CitySimulation = class {
    screen = "title";
    districtIndex = 0;
    score = 0;
    combo = 1;
    maxCombo = 1;
    attempts = 0;
    correctCount = 0;
    elapsed = 0;
    paused = false;
    progress = {
      unlockedDistrict: 0,
      clearedDistricts: [],
      bestScore: 0
    };
    statuses = /* @__PURE__ */ new Map();
    activeChallengeId = null;
    hoveredChallengeId = null;
    lastJamReason = "";
    streetcars = [];
    pulses = [];
    callouts = [];
    nextCarId = 1;
    districtClearDelay = -1;
    onStateChange;
    onDistrictCleared;
    constructor() {
      this.loadDistrict(0, false);
    }
    get district() {
      return DISTRICTS[this.districtIndex] ?? DISTRICTS[0];
    }
    get activeChallenge() {
      if (!this.activeChallengeId) return null;
      return this.district.challenges.find((c) => c.id === this.activeChallengeId) ?? null;
    }
    hydrateProgress(saved) {
      this.progress = {
        unlockedDistrict: Math.max(0, Math.min(DISTRICTS.length - 1, saved.unlockedDistrict ?? 0)),
        clearedDistricts: Array.isArray(saved.clearedDistricts) ? saved.clearedDistricts : [],
        bestScore: Math.max(0, saved.bestScore ?? 0)
      };
      this.onStateChange?.();
    }
    startPlay(districtIdx = this.districtIndex) {
      this.screen = "playing";
      this.loadDistrict(districtIdx, true);
      this.onStateChange?.();
    }
    loadDistrict(index, autoSelectFirst) {
      this.districtIndex = Math.max(0, Math.min(DISTRICTS.length - 1, index));
      this.statuses.clear();
      this.pulses = [];
      this.callouts = [];
      this.districtClearDelay = -1;
      this.attempts = 0;
      this.correctCount = 0;
      this.combo = 1;
      this.maxCombo = 1;
      this.lastJamReason = "";
      for (const ch of this.district.challenges) {
        this.statuses.set(ch.id, "pending");
      }
      this.activeChallengeId = autoSelectFirst ? this.district.challenges[0]?.id ?? null : null;
      this.spawnStreetcars();
      this.onStateChange?.();
    }
    spawnStreetcars() {
      this.streetcars = [];
      const d = this.district;
      d.roads.forEach((road, rIdx) => {
        const count = road.kind === "transversal" ? 2 : 3;
        const dir = road.flowDir ?? (rIdx % 2 === 0 ? 1 : -1);
        for (let i = 0; i < count; i++) {
          const t = (i + 0.25 + rIdx % 2 * 0.12) / count;
          this.streetcars.push({
            id: this.nextCarId++,
            roadId: road.id,
            t: t % 1,
            dir,
            baseSpeed: 0.085 + (rIdx + i) % 3 * 0.012,
            speed: 0.085,
            boostTimer: 0,
            stopped: false,
            braking: false,
            color: STREETCAR_COLORS[(rIdx * 2 + i) % STREETCAR_COLORS.length],
            length: 28
          });
        }
      });
    }
    selectChallenge(id) {
      if (id === null) {
        this.activeChallengeId = null;
        this.onStateChange?.();
        return;
      }
      const ch = this.district.challenges.find((c) => c.id === id);
      if (!ch) return;
      if (this.statuses.get(ch.id) === "synced") return;
      this.activeChallengeId = ch.id;
      this.pulses.push({
        x: ch.intersection.x,
        y: ch.intersection.y,
        radius: 16,
        maxRadius: 92,
        alpha: 0.75,
        color: "#38bdf8"
      });
      this.onStateChange?.();
    }
    focusNextPending() {
      const jammed = this.district.challenges.find((c) => this.statuses.get(c.id) === "jammed");
      if (jammed) {
        this.selectChallenge(jammed.id);
        return jammed;
      }
      const pending = this.district.challenges.find((c) => this.statuses.get(c.id) === "pending");
      if (pending) {
        this.selectChallenge(pending.id);
        return pending;
      }
      return null;
    }
    hasAnyJam() {
      for (const status of this.statuses.values()) {
        if (status === "jammed") return true;
      }
      return false;
    }
    clearJam(challengeId) {
      const id = challengeId ?? this.activeChallengeId;
      if (!id) return;
      if (this.statuses.get(id) === "jammed") {
        this.statuses.set(id, "pending");
        this.lastJamReason = "";
        const ch = this.district.challenges.find((c) => c.id === id);
        if (ch) {
          this.pulses.push({
            x: ch.intersection.x,
            y: ch.intersection.y,
            radius: 18,
            maxRadius: 96,
            alpha: 0.8,
            color: "#38bdf8"
          });
        }
        this.onStateChange?.();
      }
    }
    submitCalibration(rule, value) {
      const ch = this.activeChallenge;
      if (!ch) {
        return { ok: false, reason: "Select an intersection signal first.", districtCleared: false, pointsAwarded: 0 };
      }
      if (this.statuses.get(ch.id) === "jammed") {
        return {
          ok: false,
          reason: "Clear the Gridlock Jam first before re-calibrating.",
          districtCleared: false,
          pointsAwarded: 0
        };
      }
      this.attempts += 1;
      const ruleOk = rule === ch.correctRule;
      const valOk = Math.round(value) === ch.correctValue;
      if (ruleOk && valOk) {
        this.statuses.set(ch.id, "synced");
        this.correctCount += 1;
        const pts = 150 * this.combo;
        this.score += pts;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        if (this.score > this.progress.bestScore) {
          this.progress.bestScore = this.score;
        }
        this.pulses.push(
          {
            x: ch.intersection.x,
            y: ch.intersection.y,
            radius: 14,
            maxRadius: 190,
            alpha: 0.95,
            color: "#10b981"
          },
          {
            x: ch.intersection.x,
            y: ch.intersection.y,
            radius: 8,
            maxRadius: 120,
            alpha: 0.85,
            color: "#34d399"
          }
        );
        this.callouts.push({
          x: ch.intersection.x,
          y: ch.intersection.y - 34,
          vy: -38,
          text: `GREEN WAVE +${pts}`,
          color: "#34d399",
          alpha: 1,
          life: 0,
          maxLife: 1.5
        });
        for (const car of this.streetcars) {
          car.boostTimer = 2.6;
          car.stopped = false;
          car.braking = false;
        }
        const allSynced = this.district.challenges.every((c) => this.statuses.get(c.id) === "synced");
        if (allSynced) {
          this.activeChallengeId = null;
          if (!this.progress.clearedDistricts.includes(this.districtIndex)) {
            this.progress.clearedDistricts.push(this.districtIndex);
          }
          if (this.districtIndex + 1 < DISTRICTS.length) {
            this.progress.unlockedDistrict = Math.max(this.progress.unlockedDistrict, this.districtIndex + 1);
          }
          this.districtClearDelay = 1.05;
        } else {
          const nextPending = this.district.challenges.find((c) => this.statuses.get(c.id) === "pending");
          this.activeChallengeId = nextPending?.id ?? null;
        }
        this.onStateChange?.();
        return {
          ok: true,
          reason: `${ch.code} synchronized! Green-Wave Corridor open (+${pts} Upgrade Pts).`,
          districtCleared: allSynced,
          pointsAwarded: pts
        };
      } else {
        this.statuses.set(ch.id, "jammed");
        this.combo = 1;
        let prefix = "";
        if (!ruleOk && !valOk) {
          prefix = "Both the angle rule and value need adjustment. ";
        } else if (!ruleOk) {
          prefix = "Value is right, but check the angle relationship tag! ";
        } else {
          prefix = "Angle rule is right, but check the arithmetic! ";
        }
        this.lastJamReason = prefix + ch.jamHint;
        this.pulses.push({
          x: ch.intersection.x,
          y: ch.intersection.y,
          radius: 16,
          maxRadius: 150,
          alpha: 0.95,
          color: "#f43f5e"
        });
        this.callouts.push({
          x: ch.intersection.x,
          y: ch.intersection.y - 34,
          vy: -26,
          text: "GRIDLOCK JAM!",
          color: "#fb7185",
          alpha: 1,
          life: 0,
          maxLife: 1.6
        });
        this.onStateChange?.();
        return {
          ok: false,
          reason: this.lastJamReason,
          districtCleared: false,
          pointsAwarded: 0
        };
      }
    }
    get accuracyPercent() {
      if (this.attempts === 0) return 100;
      return Math.round(this.correctCount / this.attempts * 100);
    }
    get syncedCount() {
      let n = 0;
      for (const st of this.statuses.values()) {
        if (st === "synced") n += 1;
      }
      return n;
    }
    getRoadById(id) {
      return this.district.roads.find((r) => r.id === id);
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clampedDt;
      if (this.districtClearDelay > 0) {
        this.districtClearDelay -= clampedDt;
        if (this.districtClearDelay <= 0) {
          this.districtClearDelay = -1;
          this.screen = "district_complete";
          this.onDistrictCleared?.();
          this.onStateChange?.();
        }
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.radius += (p.maxRadius - p.radius) * Math.min(1, clampedDt * 4.2) + clampedDt * 55;
        p.alpha = Math.max(0, 1 - p.radius / p.maxRadius);
        if (p.radius >= p.maxRadius) {
          this.pulses.splice(i, 1);
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life += clampedDt;
        c.y += c.vy * clampedDt;
        c.alpha = Math.max(0, 1 - c.life / c.maxLife);
        if (c.life >= c.maxLife) {
          this.callouts.splice(i, 1);
        }
      }
      const challenges = this.district.challenges;
      for (const car of this.streetcars) {
        const road = this.getRoadById(car.roadId);
        if (!road) continue;
        if (car.boostTimer > 0) {
          car.boostTimer = Math.max(0, car.boostTimer - clampedDt);
        }
        const cx = road.p1.x + (road.p2.x - road.p1.x) * car.t;
        const cy = road.p1.y + (road.p2.y - road.p1.y) * car.t;
        const dx = (road.p2.x - road.p1.x) * car.dir;
        const dy = (road.p2.y - road.p1.y) * car.dir;
        const roadLen = Math.hypot(dx, dy) || 1;
        const ux = dx / roadLen;
        const uy = dy / roadLen;
        let shouldStop = false;
        let shouldSlow = false;
        if (this.screen === "playing") {
          for (const ch of challenges) {
            const st = this.statuses.get(ch.id);
            if (st === "synced") continue;
            const vx = ch.intersection.x - cx;
            const vy = ch.intersection.y - cy;
            const forwardDist = vx * ux + vy * uy;
            const perpDist = Math.abs(-vx * uy + vy * ux);
            if (perpDist < 26) {
              if (st === "jammed" && forwardDist > 22 && forwardDist < 120) {
                shouldStop = true;
                break;
              }
              if (st === "pending" && forwardDist > 26 && forwardDist < 82) {
                shouldSlow = true;
              }
            }
          }
        }
        for (const other of this.streetcars) {
          if (other.id === car.id || other.roadId !== car.roadId || other.dir !== car.dir) continue;
          let diff = (other.t - car.t) * car.dir;
          if (diff < 0) diff += 1;
          if (diff > 1e-3 && diff < 0.09) {
            shouldStop = true;
            break;
          }
        }
        car.stopped = shouldStop;
        car.braking = shouldStop || shouldSlow;
        const targetSpeed = shouldStop ? 0 : shouldSlow ? car.baseSpeed * 0.35 : car.boostTimer > 0 ? car.baseSpeed * 2.15 : car.baseSpeed;
        car.speed += (targetSpeed - car.speed) * Math.min(1, clampedDt * 6.5);
        car.t += car.speed * car.dir * clampedDt;
        if (car.t > 1) car.t -= 1;
        if (car.t < 0) car.t += 1;
      }
    }
    getPublicState() {
      const jammed = [];
      for (const [id, st] of this.statuses.entries()) {
        if (st === "jammed") jammed.push(id);
      }
      const active = this.activeChallenge;
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        combo: this.combo,
        maxCombo: this.maxCombo,
        districtIndex: this.districtIndex,
        districtName: this.district.name,
        syncedCount: this.syncedCount,
        totalSignals: this.district.challenges.length,
        activeChallengeId: this.activeChallengeId,
        jammedSignals: jammed,
        player: active ? { x: Math.round(active.intersection.x), y: Math.round(active.intersection.y) } : { x: 600, y: 350 }
      };
    }
  };

  // src/ui.ts
  var CityUI = class {
    sim;
    audio;
    onSaveProgress;
    hudTop = document.getElementById("hud-top");
    bottomArea = document.getElementById("bottom-area");
    titleOverlay = document.getElementById("title-overlay");
    guideOverlay = document.getElementById("guide-overlay");
    completeOverlay = document.getElementById("district-complete-overlay");
    toastBanner = document.getElementById("toast-banner");
    hudDistrictCode = document.getElementById("hud-district-code");
    hudDistrictName = document.getElementById("hud-district-name");
    districtTabs = document.getElementById("district-tabs");
    hudSignals = document.getElementById("hud-signals");
    hudScore = document.getElementById("hud-score");
    hudCombo = document.getElementById("hud-combo");
    btnMute = document.getElementById("btn-mute");
    idleHintBar = document.getElementById("idle-hint-bar");
    calibrationDock = document.getElementById("calibration-dock");
    dockSignalTitle = document.getElementById("dock-signal-title");
    dockPromptText = document.getElementById("dock-prompt-text");
    dockCalibrateControls = document.getElementById("dock-calibrate-controls");
    dockJamControls = document.getElementById("dock-jam-controls");
    jamReasonText = document.getElementById("jam-reason-text");
    ruleChoicesEl = document.getElementById("rule-choices");
    valueChoicesEl = document.getElementById("value-choices");
    valStepLabel = document.getElementById("val-step-label");
    manualValInput = document.getElementById("manual-val-input");
    completeEyebrow = document.getElementById("complete-eyebrow");
    completeTitle = document.getElementById("complete-title");
    completeDesc = document.getElementById("complete-desc");
    completeScore = document.getElementById("complete-score");
    completeCombo = document.getElementById("complete-combo");
    completeAccuracy = document.getElementById("complete-accuracy");
    btnNextDistrict = document.getElementById("btn-next-district");
    selectedRule = null;
    selectedValue = null;
    lastRenderedChallengeId = null;
    toastTimer = null;
    constructor(sim, audio, onSaveProgress) {
      this.sim = sim;
      this.audio = audio;
      this.onSaveProgress = onSaveProgress;
      this.bindEvents();
      this.sync();
    }
    get isDockVisible() {
      return this.sim.screen === "playing" && this.sim.activeChallenge !== null;
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start-game");
      startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.sim.startPlay(0);
      });
      document.getElementById("btn-title-guide").addEventListener("click", () => {
        this.audio.playClick();
        this.guideOverlay.classList.remove("hidden");
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        this.audio.playClick();
        this.guideOverlay.classList.toggle("hidden");
      });
      document.getElementById("btn-close-guide").addEventListener("click", () => {
        this.audio.playClick();
        this.guideOverlay.classList.add("hidden");
      });
      this.guideOverlay.addEventListener("click", (e) => {
        if (e.target === this.guideOverlay) {
          this.audio.playClick();
          this.guideOverlay.classList.add("hidden");
        }
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      document.getElementById("btn-next-signal").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSelect();
        this.sim.focusNextPending();
      });
      document.getElementById("btn-close-dock").addEventListener("click", () => {
        this.audio.playClick();
        this.sim.selectChallenge(null);
      });
      document.getElementById("btn-submit-signal").addEventListener("click", () => {
        this.handleSubmit();
      });
      this.manualValInput.addEventListener("input", () => {
        const parsed = Number(this.manualValInput.value);
        if (this.manualValInput.value.trim() !== "" && Number.isFinite(parsed)) {
          this.selectedValue = parsed;
          this.highlightSelectedValueButtons();
        }
      });
      this.manualValInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.handleSubmit();
        }
      });
      document.getElementById("btn-clear-jam").addEventListener("click", () => {
        this.audio.playClearJam();
        this.sim.clearJam();
        this.showToast("Intersection cleared! Re-calibrate the angle law and value.", "info");
      });
      this.btnNextDistrict.addEventListener("click", () => {
        this.audio.playSelect();
        const nextIdx = this.sim.districtIndex + 1 < DISTRICTS.length ? this.sim.districtIndex + 1 : 0;
        this.sim.startPlay(nextIdx);
      });
      document.getElementById("btn-replay-district").addEventListener("click", () => {
        this.audio.playClick();
        this.sim.startPlay(this.sim.districtIndex);
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (!this.guideOverlay.classList.contains("hidden")) {
            this.guideOverlay.classList.add("hidden");
            return;
          }
          if (this.sim.screen === "playing" && this.sim.activeChallengeId) {
            this.sim.selectChallenge(null);
          }
        } else if (e.key === "Tab" && this.sim.screen === "playing") {
          e.preventDefault();
          this.audio.playSelect();
          this.sim.focusNextPending();
        }
      });
    }
    handleSubmit() {
      this.audio.unlockAndStartBgm();
      if (!this.selectedRule) {
        this.showToast("Step 1: Select the matching angle rule first.", "info");
        this.audio.playClick();
        return;
      }
      const rawTyped = this.manualValInput.value.trim();
      const finalVal = rawTyped !== "" ? Number(rawTyped) : this.selectedValue;
      if (finalVal === null || !Number.isFinite(finalVal)) {
        this.showToast("Step 2: Choose or type the angle / x value.", "info");
        this.audio.playClick();
        return;
      }
      const res = this.sim.submitCalibration(this.selectedRule, finalVal);
      if (res.ok) {
        this.audio.playGreenWave();
        this.showToast(res.reason, "success");
        this.onSaveProgress();
        if (res.districtCleared) {
          setTimeout(() => this.audio.playDistrictUnlock(), 350);
        }
      } else {
        this.audio.playGridlock();
        this.showToast(res.reason, "error");
      }
    }
    showToast(message, kind) {
      this.toastBanner.textContent = message;
      this.toastBanner.className = `visible ${kind}`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("visible");
      }, kind === "error" ? 4800 : 3200);
    }
    updateMuteButton() {
      this.btnMute.textContent = this.audio.isMuted() ? "Sound: OFF" : "Sound: ON";
    }
    sync() {
      const screen = this.sim.screen;
      this.titleOverlay.classList.toggle("hidden", screen !== "title");
      this.hudTop.classList.toggle("hidden", screen === "title");
      this.bottomArea.classList.toggle("hidden", screen !== "playing");
      this.completeOverlay.classList.toggle("hidden", screen !== "district_complete");
      this.updateMuteButton();
      const d = this.sim.district;
      this.hudDistrictCode.textContent = d.code;
      this.hudDistrictName.textContent = d.name;
      this.hudSignals.textContent = `${this.sim.syncedCount} / ${d.challenges.length}`;
      this.hudScore.textContent = `${this.sim.score}`;
      this.hudCombo.textContent = `\xD7${this.sim.combo}`;
      this.districtTabs.innerHTML = "";
      DISTRICTS.forEach((dist, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "district-tab";
        btn.textContent = `D${idx + 1}`;
        btn.title = dist.name;
        const unlocked = idx <= this.sim.progress.unlockedDistrict || this.sim.progress.clearedDistricts.includes(idx);
        if (idx === this.sim.districtIndex) btn.classList.add("active");
        if (this.sim.progress.clearedDistricts.includes(idx)) btn.classList.add("cleared");
        btn.disabled = !unlocked;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.sim.startPlay(idx);
        });
        this.districtTabs.appendChild(btn);
      });
      if (screen === "district_complete") {
        const isFinal = this.sim.districtIndex >= DISTRICTS.length - 1;
        this.completeEyebrow.textContent = isFinal ? "ALL DISTRICTS SYNCHRONIZED" : "GREEN-WAVE CORRIDOR OPEN";
        this.completeTitle.textContent = isFinal ? "City Master Engineer!" : `${d.name} Cleared!`;
        this.completeDesc.textContent = isFinal ? "You synchronized every parallel boulevard, diagonal transversal, and triangle crossing across the entire city grid." : "All intersection signals are locked in harmony and streetcars are flowing smoothly at boost speed.";
        this.completeScore.textContent = `${this.sim.score}`;
        this.completeCombo.textContent = `\xD7${this.sim.maxCombo}`;
        this.completeAccuracy.textContent = `${this.sim.accuracyPercent}%`;
        this.btnNextDistrict.textContent = isFinal ? "Play From District 1" : `Enter ${DISTRICTS[this.sim.districtIndex + 1].name}`;
      }
      const active = this.sim.activeChallenge;
      if (screen !== "playing" || !active) {
        this.calibrationDock.classList.add("hidden");
        this.idleHintBar.classList.toggle("hidden", screen !== "playing");
        this.lastRenderedChallengeId = null;
        return;
      }
      this.idleHintBar.classList.add("hidden");
      this.calibrationDock.classList.remove("hidden");
      const status = this.sim.statuses.get(active.id) ?? "pending";
      const isJammed = status === "jammed";
      this.calibrationDock.classList.toggle("jammed", isJammed);
      this.dockCalibrateControls.classList.toggle("hidden", isJammed);
      this.dockJamControls.classList.toggle("hidden", !isJammed);
      this.dockSignalTitle.textContent = isJammed ? `${active.code} \u2014 GRIDLOCK JAM DETECTED` : `${active.code} \u2014 INTERSECTION CALIBRATION`;
      this.dockPromptText.innerHTML = active.prompt;
      this.jamReasonText.textContent = this.sim.lastJamReason || active.jamHint;
      this.valStepLabel.textContent = active.answerKind === "x" ? "2. Solve x" : "2. Angle \xB0";
      if (this.lastRenderedChallengeId !== active.id) {
        this.lastRenderedChallengeId = active.id;
        this.selectedRule = null;
        this.selectedValue = null;
        this.manualValInput.value = "";
        this.manualValInput.placeholder = active.answerKind === "x" ? "x =" : "deg";
        this.ruleChoicesEl.innerHTML = "";
        for (const ruleId of active.ruleChoices) {
          const meta = ANGLE_RULES[ruleId];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "rule-btn";
          btn.dataset.rule = ruleId;
          btn.textContent = meta.label;
          btn.addEventListener("click", () => {
            this.audio.playClick();
            this.selectedRule = ruleId;
            this.highlightSelectedRuleButtons();
          });
          this.ruleChoicesEl.appendChild(btn);
        }
        this.valueChoicesEl.innerHTML = "";
        for (const val of active.valueChoices) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "val-btn";
          btn.dataset.val = String(val);
          btn.textContent = active.answerKind === "x" ? `x = ${val}` : `${val}\xB0`;
          btn.addEventListener("click", () => {
            this.audio.playClick();
            this.selectedValue = val;
            this.manualValInput.value = "";
            this.highlightSelectedValueButtons();
          });
          this.valueChoicesEl.appendChild(btn);
        }
      }
    }
    highlightSelectedRuleButtons() {
      this.ruleChoicesEl.querySelectorAll(".rule-btn").forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.rule === this.selectedRule);
      });
    }
    highlightSelectedValueButtons() {
      this.valueChoicesEl.querySelectorAll(".val-btn").forEach((btn) => {
        btn.classList.toggle("selected", Number(btn.dataset.val) === this.selectedValue);
      });
    }
  };

  // src/main.ts
  var SAVE_KEY = "transversal_city_progress_v1";
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {
      });
    }
    const canvas = document.getElementById("game-canvas");
    const renderer = new CityRenderer(canvas);
    const sim = new CitySimulation();
    const audio = new CityAudio();
    const persistProgress = () => {
      void saveState(SAVE_KEY, sim.progress);
    };
    const ui = new CityUI(sim, audio, persistProgress);
    sim.onStateChange = () => ui.sync();
    sim.onDistrictCleared = () => {
      persistProgress();
      ui.sync();
    };
    void audio.preload();
    void loadState(SAVE_KEY, {
      unlockedDistrict: 0,
      clearedDistricts: [],
      bestScore: 0
    }).then((saved) => {
      sim.hydrateProgress(saved);
    });
    const onResize = () => renderer.resize();
    window.addEventListener("resize", onResize);
    onResize();
    canvas.addEventListener("pointermove", (e) => {
      if (sim.screen !== "playing") {
        sim.hoveredChallengeId = null;
        canvas.style.cursor = "default";
        return;
      }
      const hit = renderer.hitTestChallenge(sim, e.clientX, e.clientY);
      sim.hoveredChallengeId = hit?.id ?? null;
      canvas.style.cursor = hit ? "pointer" : "crosshair";
    });
    canvas.addEventListener("pointerdown", (e) => {
      audio.unlockAndStartBgm();
      if (sim.screen !== "playing") return;
      const hit = renderer.hitTestChallenge(sim, e.clientX, e.clientY);
      if (hit) {
        audio.playSelect();
        sim.selectChallenge(hit.id);
      }
    });
    const gameHandle = {
      get state() {
        return sim.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        renderer.render(sim, ui.isDockVisible);
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      selectDistrict(index) {
        sim.startPlay(index);
        renderer.render(sim, ui.isDockVisible);
      },
      selectChallenge(id) {
        sim.selectChallenge(id);
        renderer.render(sim, ui.isDockVisible);
      },
      submitCalibration(rule, value) {
        const res = sim.submitCalibration(rule, value);
        renderer.render(sim, ui.isDockVisible);
        return res.ok;
      },
      clearJam(id) {
        sim.clearJam(id);
        renderer.render(sim, ui.isDockVisible);
      }
    };
    window.game = gameHandle;
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = (now - lastTime) / 1e3;
      lastTime = now;
      sim.step(dt);
      renderer.render(sim, ui.isDockVisible);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGlzdHJpY3RzLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zZngudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEFuZ2xlUnVsZUlkLCBBbmdsZVJ1bGVNZXRhLCBEaXN0cmljdERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgV09STERfV0lEVEggPSAxMjAwO1xuZXhwb3J0IGNvbnN0IFdPUkxEX0hFSUdIVCA9IDcwMDtcblxuZXhwb3J0IGNvbnN0IEFOR0xFX1JVTEVTOiBSZWNvcmQ8QW5nbGVSdWxlSWQsIEFuZ2xlUnVsZU1ldGE+ID0ge1xuICBjb3JyZXNwb25kaW5nOiB7XG4gICAgaWQ6ICdjb3JyZXNwb25kaW5nJyxcbiAgICBsYWJlbDogJ0NvcnJlc3BvbmRpbmcgKD0pJyxcbiAgICBzaG9ydExhYmVsOiAnQ29ycmVzcG9uZGluZycsXG4gICAgcmVsYXRpb25UYWc6ICdDb25ncnVlbnQnLFxuICAgIGV4cGxhbmF0aW9uOiAnQ29ycmVzcG9uZGluZyBhbmdsZXMgc2l0IGluIHRoZSBzYW1lIG1hdGNoaW5nIGNvcm5lciBhdCBwYXJhbGxlbCBpbnRlcnNlY3Rpb25zIGFuZCBhcmUgZXF1YWwuJyxcbiAgfSxcbiAgYWx0ZXJuYXRlX2ludGVyaW9yOiB7XG4gICAgaWQ6ICdhbHRlcm5hdGVfaW50ZXJpb3InLFxuICAgIGxhYmVsOiAnQWx0ZXJuYXRlIEludGVyaW9yICg9KScsXG4gICAgc2hvcnRMYWJlbDogJ0FsdC4gSW50ZXJpb3InLFxuICAgIHJlbGF0aW9uVGFnOiAnQ29uZ3J1ZW50JyxcbiAgICBleHBsYW5hdGlvbjogJ0FsdGVybmF0ZSBpbnRlcmlvciBhbmdsZXMgbGllIGJldHdlZW4gcGFyYWxsZWwgbGluZXMgb24gb3Bwb3NpdGUgc2lkZXMgb2YgdGhlIHRyYW5zdmVyc2FsIGFuZCBhcmUgZXF1YWwuJyxcbiAgfSxcbiAgY29faW50ZXJpb3I6IHtcbiAgICBpZDogJ2NvX2ludGVyaW9yJyxcbiAgICBsYWJlbDogJ0NvLUludGVyaW9yICgxODBcdTAwQjApJyxcbiAgICBzaG9ydExhYmVsOiAnQ28tSW50ZXJpb3InLFxuICAgIHJlbGF0aW9uVGFnOiAnU3VwcGxlbWVudGFyeScsXG4gICAgZXhwbGFuYXRpb246ICdDby1pbnRlcmlvciAoc2FtZS1zaWRlIGludGVyaW9yKSBhbmdsZXMgYmV0d2VlbiBwYXJhbGxlbCBsaW5lcyBhcmUgc3VwcGxlbWVudGFyeSBhbmQgYWRkIHRvIDE4MFx1MDBCMC4nLFxuICB9LFxuICB0cmlhbmdsZV9zdW06IHtcbiAgICBpZDogJ3RyaWFuZ2xlX3N1bScsXG4gICAgbGFiZWw6ICdUcmlhbmdsZSBTdW0gKDE4MFx1MDBCMCknLFxuICAgIHNob3J0TGFiZWw6ICdUcmlhbmdsZSAxODBcdTAwQjAnLFxuICAgIHJlbGF0aW9uVGFnOiAnSW50ZXJpb3IgU3VtJyxcbiAgICBleHBsYW5hdGlvbjogJ1RoZSB0aHJlZSBpbnRlcmlvciBhbmdsZXMgb2YgYW55IHRyaWFuZ2xlIGFsd2F5cyBzdW0gdG8gMTgwXHUwMEIwLicsXG4gIH0sXG4gIGV4dGVyaW9yX2FuZ2xlOiB7XG4gICAgaWQ6ICdleHRlcmlvcl9hbmdsZScsXG4gICAgbGFiZWw6ICdFeHRlcmlvciBBbmdsZSAoPSBTdW0pJyxcbiAgICBzaG9ydExhYmVsOiAnRXh0ZXJpb3IgQW5nbGUnLFxuICAgIHJlbGF0aW9uVGFnOiAnUmVtb3RlIFN1bScsXG4gICAgZXhwbGFuYXRpb246ICdBbiBleHRlcmlvciBhbmdsZSBvZiBhIHRyaWFuZ2xlIGVxdWFscyB0aGUgc3VtIG9mIHRoZSB0d28gbm9uLWFkamFjZW50IChyZW1vdGUpIGludGVyaW9yIGFuZ2xlcy4nLFxuICB9LFxufTtcblxuZnVuY3Rpb24gZGVnVG9SYWQoZGVnOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gKGRlZyAqIE1hdGguUEkpIC8gMTgwO1xufVxuXG4vKiogQ29tcHV0ZSB4IG9uIGEgbGluZSB0aHJvdWdoICh4MCwgeTApIGF0IGNhbnZhcyBhbmdsZSB0aGV0YURlZyBmb3IgYSBnaXZlbiB5ICovXG5mdW5jdGlvbiBsaW5lWEF0WSh4MDogbnVtYmVyLCB5MDogbnVtYmVyLCB0aGV0YURlZzogbnVtYmVyLCB5OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4geDAgKyAoeSAtIHkwKSAvIE1hdGgudGFuKGRlZ1RvUmFkKHRoZXRhRGVnKSk7XG59XG5cbmZ1bmN0aW9uIGJ1aWxkRGlzdHJpY3QxKCk6IERpc3RyaWN0RGVmIHtcbiAgLy8gMyBwYXJhbGxlbCBob3Jpem9udGFsIGJvdWxldmFyZHMgY3V0IGJ5IE1JRFRPV04gV0FZIGF0IDY0IGRlZ3JlZXMgKGFjdXRlID0gNjRcdTAwQjAsIG9idHVzZSA9IDExNlx1MDBCMClcbiAgY29uc3QgdGhldGEgPSA2NDtcbiAgY29uc3QgeTEgPSAxNzU7XG4gIGNvbnN0IHkyID0gMzQ1O1xuICBjb25zdCB5MyA9IDUxNTtcbiAgY29uc3QgeENlbnRlciA9IDYwMDtcbiAgY29uc3QgeDEgPSBsaW5lWEF0WSh4Q2VudGVyLCB5MiwgdGhldGEsIHkxKTtcbiAgY29uc3QgeDIgPSB4Q2VudGVyO1xuICBjb25zdCB4MyA9IGxpbmVYQXRZKHhDZW50ZXIsIHkyLCB0aGV0YSwgeTMpO1xuICBjb25zdCB4VG9wID0gbGluZVhBdFkoeENlbnRlciwgeTIsIHRoZXRhLCA0MCk7XG4gIGNvbnN0IHhCb3QgPSBsaW5lWEF0WSh4Q2VudGVyLCB5MiwgdGhldGEsIDY2MCk7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogMCxcbiAgICBjb2RlOiAnRElTVFJJQ1QgMScsXG4gICAgbmFtZTogJ01pZHRvd24gUGFyYWxsZWwnLFxuICAgIHN1YnRpdGxlOiAnUGFyYWxsZWwgQm91bGV2YXJkcyAmIFNpbmdsZSBUcmFuc3ZlcnNhbCcsXG4gICAgcGFya3M6IFtcbiAgICAgIHsgeDogMTQwLCB5OiAyMTUsIHc6IDE1NSwgaDogOTAgfSxcbiAgICAgIHsgeDogOTA1LCB5OiAzODUsIHc6IDE2NSwgaDogOTAgfSxcbiAgICBdLFxuICAgIHJvYWRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDFfYjEnLFxuICAgICAgICBuYW1lOiAnMVNUIEJMVkQnLFxuICAgICAgICBwMTogeyB4OiA4MCwgeTogeTEgfSxcbiAgICAgICAgcDI6IHsgeDogMTEyMCwgeTogeTEgfSxcbiAgICAgICAga2luZDogJ3BhcmFsbGVsJyxcbiAgICAgICAgcGFyYWxsZWxNYXJrZXJzOiBbMC4xNiwgMC44NF0sXG4gICAgICAgIGZsb3dEaXI6IDEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QxX2IyJyxcbiAgICAgICAgbmFtZTogJzJORCBCTFZEJyxcbiAgICAgICAgcDE6IHsgeDogODAsIHk6IHkyIH0sXG4gICAgICAgIHAyOiB7IHg6IDExMjAsIHk6IHkyIH0sXG4gICAgICAgIGtpbmQ6ICdwYXJhbGxlbCcsXG4gICAgICAgIHBhcmFsbGVsTWFya2VyczogWzAuMTYsIDAuODRdLFxuICAgICAgICBmbG93RGlyOiAtMSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDFfYjMnLFxuICAgICAgICBuYW1lOiAnM1JEIEJMVkQnLFxuICAgICAgICBwMTogeyB4OiA4MCwgeTogeTMgfSxcbiAgICAgICAgcDI6IHsgeDogMTEyMCwgeTogeTMgfSxcbiAgICAgICAga2luZDogJ3BhcmFsbGVsJyxcbiAgICAgICAgcGFyYWxsZWxNYXJrZXJzOiBbMC4xNiwgMC44NF0sXG4gICAgICAgIGZsb3dEaXI6IDEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QxX3QxJyxcbiAgICAgICAgbmFtZTogJ01JRFRPV04gV0FZJyxcbiAgICAgICAgcDE6IHsgeDogeFRvcCwgeTogNDAgfSxcbiAgICAgICAgcDI6IHsgeDogeEJvdCwgeTogNjYwIH0sXG4gICAgICAgIGtpbmQ6ICd0cmFuc3ZlcnNhbCcsXG4gICAgICAgIGZsb3dEaXI6IDEsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2hhbGxlbmdlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2QxX3MxJyxcbiAgICAgICAgY29kZTogJ1NJR05BTCAxQScsXG4gICAgICAgIGludGVyc2VjdGlvbjogeyB4OiB4MiwgeTogeTIgfSxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICcxc3QgQmx2ZCBcdTIyMjUgMm5kIEJsdmQuIFRoZSB0b3AtbGVmdCBhbmdsZSBhdCAxc3QgQmx2ZCBpcyA8Y29kZT42NFx1MDBCMDwvY29kZT4uIFRhZyB0aGUgcmVsYXRpb25zaGlwIGFuZCBmaW5kIHRoZSBtYXRjaGluZyBhbmdsZSBhdCAybmQgQmx2ZC4nLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiB4MSwgY3k6IHkxLCBzdGFydERlZzogMTgwLCBlbmREZWc6IDE4MCArIHRoZXRhLCByYWRpdXM6IDUyLCBsYWJlbDogJzY0XHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICBdLFxuICAgICAgICB0YXJnZXRBcmM6IHtcbiAgICAgICAgICBjeDogeDIsXG4gICAgICAgICAgY3k6IHkyLFxuICAgICAgICAgIHN0YXJ0RGVnOiAxODAsXG4gICAgICAgICAgZW5kRGVnOiAxODAgKyB0aGV0YSxcbiAgICAgICAgICByYWRpdXM6IDU0LFxuICAgICAgICAgIGxhYmVsOiAnPycsXG4gICAgICAgICAgcm9sZTogJ3RhcmdldCcsXG4gICAgICAgIH0sXG4gICAgICAgIHBhaXJDb25uZWN0b3I6IFtcbiAgICAgICAgICB7IHg6IHgxIC0gNDQsIHk6IHkxIC0gMjQgfSxcbiAgICAgICAgICB7IHg6IHgyIC0gNDQsIHk6IHkyIC0gMjQgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdFJ1bGU6ICdjb3JyZXNwb25kaW5nJyxcbiAgICAgICAgcnVsZUNob2ljZXM6IFsnY29ycmVzcG9uZGluZycsICdhbHRlcm5hdGVfaW50ZXJpb3InLCAnY29faW50ZXJpb3InXSxcbiAgICAgICAgYW5zd2VyS2luZDogJ2FuZ2xlJyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiA2NCxcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbNjQsIDExNiwgMjYsIDkwXSxcbiAgICAgICAgamFtSGludDogJ0dyaWRsb2NrISBCb3RoIGFuZ2xlcyBvY2N1cHkgdGhlIGV4YWN0IHNhbWUgdG9wLWxlZnQgY29ybmVyIG9mIHBhcmFsbGVsIGJvdWxldmFyZHMgXHUyMDE0IHRoZXkgYXJlIENvcnJlc3BvbmRpbmcgKENvbmdydWVudCA9IDY0XHUwMEIwKS4nLFxuICAgICAgICBzb2x2ZWRMYWJlbDogJzY0XHUwMEIwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDFfczInLFxuICAgICAgICBjb2RlOiAnU0lHTkFMIDFCJyxcbiAgICAgICAgaW50ZXJzZWN0aW9uOiB7IHg6IHgzLCB5OiB5MyB9LFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJzJuZCBCbHZkIFx1MjIyNSAzcmQgQmx2ZC4gVGhlIGJvdHRvbS1sZWZ0IGludGVyaW9yIGFuZ2xlIGF0IDJuZCBCbHZkIGlzIDxjb2RlPjExNlx1MDBCMDwvY29kZT4uIEZpbmQgdGhlIEFsdGVybmF0ZSBJbnRlcmlvciBhbmdsZSBhdCAzcmQgQmx2ZC4nLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiB4MiwgY3k6IHkyLCBzdGFydERlZzogdGhldGEsIGVuZERlZzogMTgwLCByYWRpdXM6IDUwLCBsYWJlbDogJzExNlx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdGFyZ2V0QXJjOiB7XG4gICAgICAgICAgY3g6IHgzLFxuICAgICAgICAgIGN5OiB5MyxcbiAgICAgICAgICBzdGFydERlZzogMTgwICsgdGhldGEsXG4gICAgICAgICAgZW5kRGVnOiAzNjAsXG4gICAgICAgICAgcmFkaXVzOiA1MixcbiAgICAgICAgICBsYWJlbDogJz8nLFxuICAgICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICB9LFxuICAgICAgICBwYWlyQ29ubmVjdG9yOiBbXG4gICAgICAgICAgeyB4OiB4MiAtIDI2LCB5OiB5MiArIDQwIH0sXG4gICAgICAgICAgeyB4OiB4MyArIDI2LCB5OiB5MyAtIDQwIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RSdWxlOiAnYWx0ZXJuYXRlX2ludGVyaW9yJyxcbiAgICAgICAgcnVsZUNob2ljZXM6IFsnY29ycmVzcG9uZGluZycsICdhbHRlcm5hdGVfaW50ZXJpb3InLCAnY29faW50ZXJpb3InXSxcbiAgICAgICAgYW5zd2VyS2luZDogJ2FuZ2xlJyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiAxMTYsXG4gICAgICAgIHZhbHVlQ2hvaWNlczogWzY0LCAxMTYsIDEyNiwgNThdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIEFsdGVybmF0ZSBpbnRlcmlvciBhbmdsZXMgc2l0IG9uIG9wcG9zaXRlIHNpZGVzIG9mIE1pZHRvd24gV2F5IGJldHdlZW4gcGFyYWxsZWwgYm91bGV2YXJkcyBcdTIwMTQgdGhleSBhcmUgQ29uZ3J1ZW50ICgxMTZcdTAwQjApLicsXG4gICAgICAgIHNvbHZlZExhYmVsOiAnMTE2XHUwMEIwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDFfczMnLFxuICAgICAgICBjb2RlOiAnU0lHTkFMIDFDJyxcbiAgICAgICAgaW50ZXJzZWN0aW9uOiB7IHg6IHgxLCB5OiB5MSB9LFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJzFzdCBCbHZkIFx1MjIyNSAybmQgQmx2ZC4gVGhlIHRvcC1yaWdodCBpbnRlcmlvciBhbmdsZSBhdCAybmQgQmx2ZCBpcyA8Y29kZT4xMTZcdTAwQjA8L2NvZGU+LiBGaW5kIHRoZSBDby1JbnRlcmlvciAoc2FtZS1zaWRlKSBhbmdsZSBhdCAxc3QgQmx2ZC4nLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiB4MiwgY3k6IHkyLCBzdGFydERlZzogMTgwICsgdGhldGEsIGVuZERlZzogMzYwLCByYWRpdXM6IDUwLCBsYWJlbDogJzExNlx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdGFyZ2V0QXJjOiB7XG4gICAgICAgICAgY3g6IHgxLFxuICAgICAgICAgIGN5OiB5MSxcbiAgICAgICAgICBzdGFydERlZzogMCxcbiAgICAgICAgICBlbmREZWc6IHRoZXRhLFxuICAgICAgICAgIHJhZGl1czogNTQsXG4gICAgICAgICAgbGFiZWw6ICc/JyxcbiAgICAgICAgICByb2xlOiAndGFyZ2V0JyxcbiAgICAgICAgfSxcbiAgICAgICAgcGFpckNvbm5lY3RvcjogW1xuICAgICAgICAgIHsgeDogeDIgKyAzMiwgeTogeTIgLSAzNiB9LFxuICAgICAgICAgIHsgeDogeDEgKyA0MiwgeTogeTEgKyAyNiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0UnVsZTogJ2NvX2ludGVyaW9yJyxcbiAgICAgICAgcnVsZUNob2ljZXM6IFsnY29ycmVzcG9uZGluZycsICdhbHRlcm5hdGVfaW50ZXJpb3InLCAnY29faW50ZXJpb3InXSxcbiAgICAgICAgYW5zd2VyS2luZDogJ2FuZ2xlJyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiA2NCxcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbMTE2LCA2NCwgNTQsIDc0XSxcbiAgICAgICAgamFtSGludDogJ0dyaWRsb2NrISBDby1JbnRlcmlvciBhbmdsZXMgb24gdGhlIHNhbWUgc2lkZSBvZiBhIHRyYW5zdmVyc2FsIGFyZSBTdXBwbGVtZW50YXJ5OiAxODBcdTAwQjAgXHUyMjEyIDExNlx1MDBCMCA9IDY0XHUwMEIwLicsXG4gICAgICAgIHNvbHZlZExhYmVsOiAnNjRcdTAwQjAnLFxuICAgICAgfSxcbiAgICBdLFxuICB9O1xufVxuXG5mdW5jdGlvbiBidWlsZERpc3RyaWN0MigpOiBEaXN0cmljdERlZiB7XG4gIC8vIDMgcGFyYWxsZWwgYm91bGV2YXJkcyBjdXQgYnkgRElBR09OQUwgUEtXWSBhdCA1OCBkZWdyZWVzIChhY3V0ZSA9IDU4XHUwMEIwLCBvYnR1c2UgPSAxMjJcdTAwQjApXG4gIGNvbnN0IHRoZXRhID0gNTg7XG4gIGNvbnN0IHkxID0gMTcwO1xuICBjb25zdCB5MiA9IDM0NTtcbiAgY29uc3QgeTMgPSA1MjA7XG4gIGNvbnN0IHhDZW50ZXIgPSA2MDA7XG4gIGNvbnN0IHgxID0gbGluZVhBdFkoeENlbnRlciwgeTIsIHRoZXRhLCB5MSk7XG4gIGNvbnN0IHgyID0geENlbnRlcjtcbiAgY29uc3QgeDMgPSBsaW5lWEF0WSh4Q2VudGVyLCB5MiwgdGhldGEsIHkzKTtcbiAgY29uc3QgeFRvcCA9IGxpbmVYQXRZKHhDZW50ZXIsIHkyLCB0aGV0YSwgNDApO1xuICBjb25zdCB4Qm90ID0gbGluZVhBdFkoeENlbnRlciwgeTIsIHRoZXRhLCA2NjApO1xuXG4gIHJldHVybiB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ0RJU1RSSUNUIDInLFxuICAgIG5hbWU6ICdEaWFnb25hbCBDcm9zc2luZycsXG4gICAgc3VidGl0bGU6ICdBbGdlYnJhaWMgVHJhbnN2ZXJzYWwgRXhwcmVzc2lvbnMgKFNvbHZlIGZvciB4KScsXG4gICAgcGFya3M6IFtcbiAgICAgIHsgeDogODgwLCB5OiAyMDUsIHc6IDE4MCwgaDogMTAwIH0sXG4gICAgICB7IHg6IDE1MCwgeTogMzkwLCB3OiAxNzUsIGg6IDkwIH0sXG4gICAgXSxcbiAgICByb2FkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2QyX2IxJyxcbiAgICAgICAgbmFtZTogJ09BSyBCTFZEJyxcbiAgICAgICAgcDE6IHsgeDogODAsIHk6IHkxIH0sXG4gICAgICAgIHAyOiB7IHg6IDExMjAsIHk6IHkxIH0sXG4gICAgICAgIGtpbmQ6ICdwYXJhbGxlbCcsXG4gICAgICAgIHBhcmFsbGVsTWFya2VyczogWzAuMTUsIDAuODVdLFxuICAgICAgICBmbG93RGlyOiAxLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMl9iMicsXG4gICAgICAgIG5hbWU6ICdQSU5FIEJMVkQnLFxuICAgICAgICBwMTogeyB4OiA4MCwgeTogeTIgfSxcbiAgICAgICAgcDI6IHsgeDogMTEyMCwgeTogeTIgfSxcbiAgICAgICAga2luZDogJ3BhcmFsbGVsJyxcbiAgICAgICAgcGFyYWxsZWxNYXJrZXJzOiBbMC4xNSwgMC44NV0sXG4gICAgICAgIGZsb3dEaXI6IC0xLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMl9iMycsXG4gICAgICAgIG5hbWU6ICdFTE0gQkxWRCcsXG4gICAgICAgIHAxOiB7IHg6IDgwLCB5OiB5MyB9LFxuICAgICAgICBwMjogeyB4OiAxMTIwLCB5OiB5MyB9LFxuICAgICAgICBraW5kOiAncGFyYWxsZWwnLFxuICAgICAgICBwYXJhbGxlbE1hcmtlcnM6IFswLjE1LCAwLjg1XSxcbiAgICAgICAgZmxvd0RpcjogMSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDJfdDEnLFxuICAgICAgICBuYW1lOiAnRElBR09OQUwgUEtXWScsXG4gICAgICAgIHAxOiB7IHg6IHhUb3AsIHk6IDQwIH0sXG4gICAgICAgIHAyOiB7IHg6IHhCb3QsIHk6IDY2MCB9LFxuICAgICAgICBraW5kOiAndHJhbnN2ZXJzYWwnLFxuICAgICAgICBmbG93RGlyOiAxLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoYWxsZW5nZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMl9zMScsXG4gICAgICAgIGNvZGU6ICdTSUdOQUwgMkEnLFxuICAgICAgICBpbnRlcnNlY3Rpb246IHsgeDogeDIsIHk6IHkyIH0sXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnT2FrIEJsdmQgXHUyMjI1IFBpbmUgQmx2ZC4gQ29ycmVzcG9uZGluZyBhbmdsZXMgbWVhc3VyZSA8Y29kZT41OFx1MDBCMDwvY29kZT4gYW5kIDxjb2RlPjJ4ICsgMTRcdTAwQjA8L2NvZGU+LiBUYWcgdGhlIHJ1bGUgYW5kIHNvbHZlIGZvciA8Y29kZT54PC9jb2RlPi4nLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiB4MSwgY3k6IHkxLCBzdGFydERlZzogMTgwLCBlbmREZWc6IDE4MCArIHRoZXRhLCByYWRpdXM6IDUyLCBsYWJlbDogJzU4XHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICBdLFxuICAgICAgICB0YXJnZXRBcmM6IHtcbiAgICAgICAgICBjeDogeDIsXG4gICAgICAgICAgY3k6IHkyLFxuICAgICAgICAgIHN0YXJ0RGVnOiAxODAsXG4gICAgICAgICAgZW5kRGVnOiAxODAgKyB0aGV0YSxcbiAgICAgICAgICByYWRpdXM6IDU2LFxuICAgICAgICAgIGxhYmVsOiAnMngrMTRcdTAwQjAnLFxuICAgICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICB9LFxuICAgICAgICBwYWlyQ29ubmVjdG9yOiBbXG4gICAgICAgICAgeyB4OiB4MSAtIDQ2LCB5OiB5MSAtIDI0IH0sXG4gICAgICAgICAgeyB4OiB4MiAtIDQ2LCB5OiB5MiAtIDI0IH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RSdWxlOiAnY29ycmVzcG9uZGluZycsXG4gICAgICAgIHJ1bGVDaG9pY2VzOiBbJ2NvcnJlc3BvbmRpbmcnLCAnYWx0ZXJuYXRlX2ludGVyaW9yJywgJ2NvX2ludGVyaW9yJ10sXG4gICAgICAgIGFuc3dlcktpbmQ6ICd4JyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiAyMixcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbMjIsIDM2LCA1NCwgMThdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIENvcnJlc3BvbmRpbmcgYW5nbGVzIGFyZSBlcXVhbDogMnggKyAxNCA9IDU4IFx1MjE5MiAyeCA9IDQ0IFx1MjE5MiB4ID0gMjIuJyxcbiAgICAgICAgc29sdmVkTGFiZWw6ICd4PTIyICg1OFx1MDBCMCknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMl9zMicsXG4gICAgICAgIGNvZGU6ICdTSUdOQUwgMkInLFxuICAgICAgICBpbnRlcnNlY3Rpb246IHsgeDogeDMsIHk6IHkzIH0sXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnUGluZSBCbHZkIFx1MjIyNSBFbG0gQmx2ZC4gQWx0ZXJuYXRlIGludGVyaW9yIGFuZ2xlcyBhcmUgPGNvZGU+M3ggXHUyMjEyIDEwXHUwMEIwPC9jb2RlPiBhbmQgPGNvZGU+MnggKyAzNFx1MDBCMDwvY29kZT4uIFRhZyB0aGUgcnVsZSBhbmQgc29sdmUgZm9yIDxjb2RlPng8L2NvZGU+LicsXG4gICAgICAgIGdpdmVuQXJjczogW1xuICAgICAgICAgIHsgY3g6IHgyLCBjeTogeTIsIHN0YXJ0RGVnOiB0aGV0YSwgZW5kRGVnOiAxODAsIHJhZGl1czogNTIsIGxhYmVsOiAnM3hcdTIyMTIxMFx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdGFyZ2V0QXJjOiB7XG4gICAgICAgICAgY3g6IHgzLFxuICAgICAgICAgIGN5OiB5MyxcbiAgICAgICAgICBzdGFydERlZzogMTgwICsgdGhldGEsXG4gICAgICAgICAgZW5kRGVnOiAzNjAsXG4gICAgICAgICAgcmFkaXVzOiA1NCxcbiAgICAgICAgICBsYWJlbDogJzJ4KzM0XHUwMEIwJyxcbiAgICAgICAgICByb2xlOiAndGFyZ2V0JyxcbiAgICAgICAgfSxcbiAgICAgICAgcGFpckNvbm5lY3RvcjogW1xuICAgICAgICAgIHsgeDogeDIgLSAyOCwgeTogeTIgKyA0MCB9LFxuICAgICAgICAgIHsgeDogeDMgKyAyOCwgeTogeTMgLSA0MCB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0UnVsZTogJ2FsdGVybmF0ZV9pbnRlcmlvcicsXG4gICAgICAgIHJ1bGVDaG9pY2VzOiBbJ2NvcnJlc3BvbmRpbmcnLCAnYWx0ZXJuYXRlX2ludGVyaW9yJywgJ2NvX2ludGVyaW9yJ10sXG4gICAgICAgIGFuc3dlcktpbmQ6ICd4JyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiA0NCxcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbNDQsIDI0LCAzMSwgNTJdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIEFsdGVybmF0ZSBpbnRlcmlvciBhbmdsZXMgYXJlIGVxdWFsOiAzeCBcdTIyMTIgMTAgPSAyeCArIDM0IFx1MjE5MiB4ID0gNDQgKGJvdGggYW5nbGVzID0gMTIyXHUwMEIwKS4nLFxuICAgICAgICBzb2x2ZWRMYWJlbDogJ3g9NDQgKDEyMlx1MDBCMCknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMl9zMycsXG4gICAgICAgIGNvZGU6ICdTSUdOQUwgMkMnLFxuICAgICAgICBpbnRlcnNlY3Rpb246IHsgeDogeDEsIHk6IHkxIH0sXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnT2FrIEJsdmQgXHUyMjI1IFBpbmUgQmx2ZC4gQ28taW50ZXJpb3IgYW5nbGVzIG1lYXN1cmUgPGNvZGU+NThcdTAwQjA8L2NvZGU+IGFuZCA8Y29kZT40eCArIDZcdTAwQjA8L2NvZGU+LiBUYWcgdGhlIHJ1bGUgYW5kIHNvbHZlIGZvciA8Y29kZT54PC9jb2RlPi4nLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiB4MSwgY3k6IHkxLCBzdGFydERlZzogMCwgZW5kRGVnOiB0aGV0YSwgcmFkaXVzOiA1MCwgbGFiZWw6ICc1OFx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdGFyZ2V0QXJjOiB7XG4gICAgICAgICAgY3g6IHgyLFxuICAgICAgICAgIGN5OiB5MixcbiAgICAgICAgICBzdGFydERlZzogMTgwICsgdGhldGEsXG4gICAgICAgICAgZW5kRGVnOiAzNjAsXG4gICAgICAgICAgcmFkaXVzOiA1NCxcbiAgICAgICAgICBsYWJlbDogJzR4KzZcdTAwQjAnLFxuICAgICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICB9LFxuICAgICAgICBwYWlyQ29ubmVjdG9yOiBbXG4gICAgICAgICAgeyB4OiB4MSArIDQyLCB5OiB5MSArIDI2IH0sXG4gICAgICAgICAgeyB4OiB4MiArIDM0LCB5OiB5MiAtIDM2IH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RSdWxlOiAnY29faW50ZXJpb3InLFxuICAgICAgICBydWxlQ2hvaWNlczogWydjb3JyZXNwb25kaW5nJywgJ2FsdGVybmF0ZV9pbnRlcmlvcicsICdjb19pbnRlcmlvciddLFxuICAgICAgICBhbnN3ZXJLaW5kOiAneCcsXG4gICAgICAgIGNvcnJlY3RWYWx1ZTogMjksXG4gICAgICAgIHZhbHVlQ2hvaWNlczogWzI5LCAxMywgMzIsIDI0XSxcbiAgICAgICAgamFtSGludDogJ0dyaWRsb2NrISBDby1JbnRlcmlvciBhbmdsZXMgYWRkIHRvIDE4MFx1MDBCMDogNTggKyAoNHggKyA2KSA9IDE4MCBcdTIxOTIgNHggPSAxMTYgXHUyMTkyIHggPSAyOS4nLFxuICAgICAgICBzb2x2ZWRMYWJlbDogJ3g9MjkgKDEyMlx1MDBCMCknLFxuICAgICAgfSxcbiAgICBdLFxuICB9O1xufVxuXG5mdW5jdGlvbiBidWlsZERpc3RyaWN0MygpOiBEaXN0cmljdERlZiB7XG4gIC8vIFRyaWFuZ2xlIFBsYXphOiBCYXNlIFBMQVpBIEFWRSBhdCB5ID0gNTEwOyBBPSgzODAsNTEwKSwgQj0oNzYwLDUxMClcbiAgLy8gSW50ZXJpb3IgYW5nbGVzOiBBID0gNTVcdTAwQjAsIEIgPSA2NVx1MDBCMCwgQyA9IDYwXHUwMEIwIChzdW0gPSAxODBcdTAwQjApXG4gIGNvbnN0IHlCYXNlID0gNTEwO1xuICBjb25zdCBBeCA9IDM4MDtcbiAgY29uc3QgQnggPSA3NjA7XG4gIGNvbnN0IEFCID0gQnggLSBBeDsgLy8gMzgwXG4gIGNvbnN0IEFDID0gKEFCICogTWF0aC5zaW4oZGVnVG9SYWQoNjUpKSkgLyBNYXRoLnNpbihkZWdUb1JhZCg2MCkpO1xuICBjb25zdCBDeCA9IEF4ICsgQUMgKiBNYXRoLmNvcyhkZWdUb1JhZCg1NSkpO1xuICBjb25zdCBDeSA9IHlCYXNlIC0gQUMgKiBNYXRoLnNpbihkZWdUb1JhZCg1NSkpO1xuXG4gIC8vIEV4dGVuZCBXZXN0IEFwZXggKEEgLT4gQykgYW5kIEVhc3QgQXBleCAoQiAtPiBDKSBjbGVhbmx5IGFjcm9zcyB0aGUgbWFwXG4gIGNvbnN0IHdlc3REaXJYID0gTWF0aC5jb3MoZGVnVG9SYWQoLTU1KSk7XG4gIGNvbnN0IHdlc3REaXJZID0gTWF0aC5zaW4oZGVnVG9SYWQoLTU1KSk7XG4gIGNvbnN0IGVhc3REaXJYID0gTWF0aC5jb3MoZGVnVG9SYWQoLTExNSkpO1xuICBjb25zdCBlYXN0RGlyWSA9IE1hdGguc2luKGRlZ1RvUmFkKC0xMTUpKTtcblxuICBjb25zdCB0cmkgPSBbXG4gICAgeyB4OiBBeCwgeTogeUJhc2UgfSxcbiAgICB7IHg6IEJ4LCB5OiB5QmFzZSB9LFxuICAgIHsgeDogQ3gsIHk6IEN5IH0sXG4gIF07XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogMixcbiAgICBjb2RlOiAnRElTVFJJQ1QgMycsXG4gICAgbmFtZTogJ1RyaWFuZ2xlIFBsYXphJyxcbiAgICBzdWJ0aXRsZTogJ1RyaWFuZ2xlIEludGVyaW9yIFN1bSAoMTgwXHUwMEIwKSAmIEV4dGVyaW9yIEFuZ2xlIFRoZW9yZW0nLFxuICAgIHBhcmtzOiBbXG4gICAgICB7IHg6IDEyMCwgeTogMTc1LCB3OiAxNjAsIGg6IDEzNSB9LFxuICAgICAgeyB4OiA5MjAsIHk6IDE4NSwgdzogMTY1LCBoOiAxMjUgfSxcbiAgICBdLFxuICAgIHJvYWRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDNfYmFzZScsXG4gICAgICAgIG5hbWU6ICdQTEFaQSBBVkUnLFxuICAgICAgICBwMTogeyB4OiA4MCwgeTogeUJhc2UgfSxcbiAgICAgICAgcDI6IHsgeDogMTEyMCwgeTogeUJhc2UgfSxcbiAgICAgICAga2luZDogJ2Jhc2UnLFxuICAgICAgICBmbG93RGlyOiAxLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkM193ZXN0JyxcbiAgICAgICAgbmFtZTogJ1dFU1QgQVBFWCcsXG4gICAgICAgIHAxOiB7IHg6IEF4IC0gd2VzdERpclggKiAxNTAsIHk6IHlCYXNlIC0gd2VzdERpclkgKiAxNTAgfSxcbiAgICAgICAgcDI6IHsgeDogQ3ggKyB3ZXN0RGlyWCAqIDE0NSwgeTogQ3kgKyB3ZXN0RGlyWSAqIDE0NSB9LFxuICAgICAgICBraW5kOiAndHJhbnN2ZXJzYWwnLFxuICAgICAgICBmbG93RGlyOiAxLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkM19lYXN0JyxcbiAgICAgICAgbmFtZTogJ0VBU1QgQVBFWCcsXG4gICAgICAgIHAxOiB7IHg6IEJ4IC0gZWFzdERpclggKiAxNTAsIHk6IHlCYXNlIC0gZWFzdERpclkgKiAxNTAgfSxcbiAgICAgICAgcDI6IHsgeDogQ3ggKyBlYXN0RGlyWCAqIDE0NSwgeTogQ3kgKyBlYXN0RGlyWSAqIDE0NSB9LFxuICAgICAgICBraW5kOiAndHJhbnN2ZXJzYWwnLFxuICAgICAgICBmbG93RGlyOiAtMSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaGFsbGVuZ2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDNfczEnLFxuICAgICAgICBjb2RlOiAnU0lHTkFMIDNBJyxcbiAgICAgICAgaW50ZXJzZWN0aW9uOiB7IHg6IEN4LCB5OiBDeSB9LFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ0luc2lkZSBUcmlhbmdsZSBQbGF6YSwgdGhlIGJhc2UgaW50ZXJpb3IgYW5nbGVzIGFyZSA8Y29kZT41NVx1MDBCMDwvY29kZT4gYW5kIDxjb2RlPjY1XHUwMEIwPC9jb2RlPi4gRmluZCB0aGUgdG9wIGludGVyaW9yIGFuZ2xlIDxjb2RlPlx1MjIyMEM8L2NvZGU+LicsXG4gICAgICAgIGhpZ2hsaWdodFRyaWFuZ2xlOiB0cmksXG4gICAgICAgIGdpdmVuQXJjczogW1xuICAgICAgICAgIHsgY3g6IEF4LCBjeTogeUJhc2UsIHN0YXJ0RGVnOiAzMDUsIGVuZERlZzogMzYwLCByYWRpdXM6IDU2LCBsYWJlbDogJzU1XHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICAgIHsgY3g6IEJ4LCBjeTogeUJhc2UsIHN0YXJ0RGVnOiAxODAsIGVuZERlZzogMjQ1LCByYWRpdXM6IDU2LCBsYWJlbDogJzY1XHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICBdLFxuICAgICAgICB0YXJnZXRBcmM6IHtcbiAgICAgICAgICBjeDogQ3gsXG4gICAgICAgICAgY3k6IEN5LFxuICAgICAgICAgIHN0YXJ0RGVnOiA2NSxcbiAgICAgICAgICBlbmREZWc6IDEyNSxcbiAgICAgICAgICByYWRpdXM6IDU4LFxuICAgICAgICAgIGxhYmVsOiAnPycsXG4gICAgICAgICAgcm9sZTogJ3RhcmdldCcsXG4gICAgICAgIH0sXG4gICAgICAgIGNvcnJlY3RSdWxlOiAndHJpYW5nbGVfc3VtJyxcbiAgICAgICAgcnVsZUNob2ljZXM6IFsndHJpYW5nbGVfc3VtJywgJ2V4dGVyaW9yX2FuZ2xlJywgJ2NvX2ludGVyaW9yJ10sXG4gICAgICAgIGFuc3dlcktpbmQ6ICdhbmdsZScsXG4gICAgICAgIGNvcnJlY3RWYWx1ZTogNjAsXG4gICAgICAgIHZhbHVlQ2hvaWNlczogWzYwLCAxMjAsIDUwLCA3MF0sXG4gICAgICAgIGphbUhpbnQ6ICdHcmlkbG9jayEgVGhlIHRocmVlIGludGVyaW9yIGFuZ2xlcyBvZiBhIHRyaWFuZ2xlIHN1bSB0byAxODBcdTAwQjA6IDE4MFx1MDBCMCBcdTIyMTIgKDU1XHUwMEIwICsgNjVcdTAwQjApID0gNjBcdTAwQjAuJyxcbiAgICAgICAgc29sdmVkTGFiZWw6ICc2MFx1MDBCMCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QzX3MyJyxcbiAgICAgICAgY29kZTogJ1NJR05BTCAzQicsXG4gICAgICAgIGludGVyc2VjdGlvbjogeyB4OiBCeCwgeTogeUJhc2UgfSxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdSZW1vdGUgaW50ZXJpb3IgYW5nbGVzIGFyZSA8Y29kZT41NVx1MDBCMDwvY29kZT4gYW5kIDxjb2RlPjYwXHUwMEIwPC9jb2RlPi4gQXBwbHkgdGhlIEV4dGVyaW9yIEFuZ2xlIFRoZW9yZW0gdG8gY2FsaWJyYXRlIHRoZSBlYXN0ZXJuIGV4dGVyaW9yIGFuZ2xlLicsXG4gICAgICAgIGhpZ2hsaWdodFRyaWFuZ2xlOiB0cmksXG4gICAgICAgIGdpdmVuQXJjczogW1xuICAgICAgICAgIHsgY3g6IEF4LCBjeTogeUJhc2UsIHN0YXJ0RGVnOiAzMDUsIGVuZERlZzogMzYwLCByYWRpdXM6IDU0LCBsYWJlbDogJzU1XHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICAgIHsgY3g6IEN4LCBjeTogQ3ksIHN0YXJ0RGVnOiA2NSwgZW5kRGVnOiAxMjUsIHJhZGl1czogNTQsIGxhYmVsOiAnNjBcdTAwQjAnLCByb2xlOiAnZ2l2ZW4nIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRhcmdldEFyYzoge1xuICAgICAgICAgIGN4OiBCeCxcbiAgICAgICAgICBjeTogeUJhc2UsXG4gICAgICAgICAgc3RhcnREZWc6IDI0NSxcbiAgICAgICAgICBlbmREZWc6IDM2MCxcbiAgICAgICAgICByYWRpdXM6IDYwLFxuICAgICAgICAgIGxhYmVsOiAnPycsXG4gICAgICAgICAgcm9sZTogJ3RhcmdldCcsXG4gICAgICAgIH0sXG4gICAgICAgIGNvcnJlY3RSdWxlOiAnZXh0ZXJpb3JfYW5nbGUnLFxuICAgICAgICBydWxlQ2hvaWNlczogWyd0cmlhbmdsZV9zdW0nLCAnZXh0ZXJpb3JfYW5nbGUnLCAnY29ycmVzcG9uZGluZyddLFxuICAgICAgICBhbnN3ZXJLaW5kOiAnYW5nbGUnLFxuICAgICAgICBjb3JyZWN0VmFsdWU6IDExNSxcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbMTE1LCA2NSwgMTI1LCAxMDVdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIEJ5IHRoZSBFeHRlcmlvciBBbmdsZSBUaGVvcmVtLCB0aGUgZXh0ZXJpb3IgYW5nbGUgZXF1YWxzIHRoZSBzdW0gb2YgdGhlIHR3byByZW1vdGUgaW50ZXJpb3IgYW5nbGVzOiA1NVx1MDBCMCArIDYwXHUwMEIwID0gMTE1XHUwMEIwLicsXG4gICAgICAgIHNvbHZlZExhYmVsOiAnMTE1XHUwMEIwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDNfczMnLFxuICAgICAgICBjb2RlOiAnU0lHTkFMIDNDJyxcbiAgICAgICAgaW50ZXJzZWN0aW9uOiB7IHg6IEF4LCB5OiB5QmFzZSB9LFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ1RoZSB3ZXN0ZXJuIGV4dGVyaW9yIGFuZ2xlIGlzIDxjb2RlPjEyNVx1MDBCMDwvY29kZT4sIGFuZCByZW1vdGUgaW50ZXJpb3IgYW5nbGVzIGFyZSA8Y29kZT42MFx1MDBCMDwvY29kZT4gYW5kIDxjb2RlPjN4ICsgNVx1MDBCMDwvY29kZT4uIFNvbHZlIGZvciA8Y29kZT54PC9jb2RlPi4nLFxuICAgICAgICBoaWdobGlnaHRUcmlhbmdsZTogdHJpLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiBBeCwgY3k6IHlCYXNlLCBzdGFydERlZzogMTgwLCBlbmREZWc6IDMwNSwgcmFkaXVzOiA2MCwgbGFiZWw6ICcxMjVcdTAwQjAnLCByb2xlOiAnZ2l2ZW4nIH0sXG4gICAgICAgICAgeyBjeDogQ3gsIGN5OiBDeSwgc3RhcnREZWc6IDY1LCBlbmREZWc6IDEyNSwgcmFkaXVzOiA1MiwgbGFiZWw6ICc2MFx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdGFyZ2V0QXJjOiB7XG4gICAgICAgICAgY3g6IEJ4LFxuICAgICAgICAgIGN5OiB5QmFzZSxcbiAgICAgICAgICBzdGFydERlZzogMTgwLFxuICAgICAgICAgIGVuZERlZzogMjQ1LFxuICAgICAgICAgIHJhZGl1czogNTgsXG4gICAgICAgICAgbGFiZWw6ICczeCs1XHUwMEIwJyxcbiAgICAgICAgICByb2xlOiAndGFyZ2V0JyxcbiAgICAgICAgfSxcbiAgICAgICAgY29ycmVjdFJ1bGU6ICdleHRlcmlvcl9hbmdsZScsXG4gICAgICAgIHJ1bGVDaG9pY2VzOiBbJ3RyaWFuZ2xlX3N1bScsICdleHRlcmlvcl9hbmdsZScsICdhbHRlcm5hdGVfaW50ZXJpb3InXSxcbiAgICAgICAgYW5zd2VyS2luZDogJ3gnLFxuICAgICAgICBjb3JyZWN0VmFsdWU6IDIwLFxuICAgICAgICB2YWx1ZUNob2ljZXM6IFsyMCwgNDAsIDI1LCAxNV0sXG4gICAgICAgIGphbUhpbnQ6ICdHcmlkbG9jayEgRXh0ZXJpb3IgQW5nbGUgVGhlb3JlbTogNjAgKyAoM3ggKyA1KSA9IDEyNSBcdTIxOTIgM3ggKyA2NSA9IDEyNSBcdTIxOTIgM3ggPSA2MCBcdTIxOTIgeCA9IDIwLicsXG4gICAgICAgIHNvbHZlZExhYmVsOiAneD0yMCAoNjVcdTAwQjApJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGREaXN0cmljdDQoKTogRGlzdHJpY3REZWYge1xuICAvLyBHcmFuZCBDZW50cmFsIEdyaWQ6IENvbWJpbmVkIFBhcmFsbGVsIEJvdWxldmFyZHMgKyBDb252ZXJnaW5nIFRyYW5zdmVyc2FscyBmb3JtaW5nIFRyaWFuZ2xlIFBRUlxuICBjb25zdCB5MSA9IDE2NTtcbiAgY29uc3QgeTIgPSA0MTA7XG4gIGNvbnN0IHkzID0gNTY1O1xuICBjb25zdCBQeCA9IDU3MDtcbiAgY29uc3QgUHkgPSB5MTtcbiAgLy8gQWxwaGEgV2F5IGdvZXMgZG93bi1sZWZ0IGF0IGNhbnZhcyBhbmdsZSAxMzBcdTAwQjAgKDUwXHUwMEIwIHdpdGggaG9yaXpvbnRhbClcbiAgY29uc3QgUXggPSBsaW5lWEF0WShQeCwgUHksIDEzMCwgeTIpO1xuICAvLyBCZXRhIFdheSBnb2VzIGRvd24tcmlnaHQgYXQgY2FudmFzIGFuZ2xlIDYwXHUwMEIwICg2MFx1MDBCMCB3aXRoIGhvcml6b250YWwpXG4gIGNvbnN0IFJ4ID0gbGluZVhBdFkoUHgsIFB5LCA2MCwgeTIpO1xuICBjb25zdCBTeCA9IGxpbmVYQXRZKFB4LCBQeSwgNjAsIHkzKTtcblxuICBjb25zdCBhbHBoYVRvcFggPSBsaW5lWEF0WShQeCwgUHksIDEzMCwgNTApO1xuICBjb25zdCBhbHBoYUJvdFggPSBsaW5lWEF0WShQeCwgUHksIDEzMCwgNjUwKTtcbiAgY29uc3QgYmV0YVRvcFggPSBsaW5lWEF0WShQeCwgUHksIDYwLCA1MCk7XG4gIGNvbnN0IGJldGFCb3RYID0gbGluZVhBdFkoUHgsIFB5LCA2MCwgNjUwKTtcblxuICBjb25zdCB0cmkgPSBbXG4gICAgeyB4OiBQeCwgeTogUHkgfSxcbiAgICB7IHg6IFF4LCB5OiB5MiB9LFxuICAgIHsgeDogUngsIHk6IHkyIH0sXG4gIF07XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogMyxcbiAgICBjb2RlOiAnRElTVFJJQ1QgNCcsXG4gICAgbmFtZTogJ0dyYW5kIENlbnRyYWwgR3JpZCcsXG4gICAgc3VidGl0bGU6ICdNYXN0ZXIgQ2hhbGxlbmdlOiBQYXJhbGxlbCBMYXdzICsgVHJpYW5nbGUgRXh0ZXJpb3IgVGhlb3JlbScsXG4gICAgcGFya3M6IFtcbiAgICAgIHsgeDogMTIwLCB5OiAyMTUsIHc6IDE0NSwgaDogMTQ1IH0sXG4gICAgICB7IHg6IDkyNSwgeTogMjE1LCB3OiAxNTUsIGg6IDE0NSB9LFxuICAgIF0sXG4gICAgcm9hZHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNF9iMScsXG4gICAgICAgIG5hbWU6ICdOT1JUSCBHUkFORCcsXG4gICAgICAgIHAxOiB7IHg6IDgwLCB5OiB5MSB9LFxuICAgICAgICBwMjogeyB4OiAxMTIwLCB5OiB5MSB9LFxuICAgICAgICBraW5kOiAncGFyYWxsZWwnLFxuICAgICAgICBwYXJhbGxlbE1hcmtlcnM6IFswLjE2LCAwLjg0XSxcbiAgICAgICAgZmxvd0RpcjogMSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDRfYjInLFxuICAgICAgICBuYW1lOiAnU09VVEggR1JBTkQnLFxuICAgICAgICBwMTogeyB4OiA4MCwgeTogeTIgfSxcbiAgICAgICAgcDI6IHsgeDogMTEyMCwgeTogeTIgfSxcbiAgICAgICAga2luZDogJ3BhcmFsbGVsJyxcbiAgICAgICAgcGFyYWxsZWxNYXJrZXJzOiBbMC4xNiwgMC44NF0sXG4gICAgICAgIGZsb3dEaXI6IC0xLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNF9iMycsXG4gICAgICAgIG5hbWU6ICdURVJNSU5BTCBCTFZEJyxcbiAgICAgICAgcDE6IHsgeDogODAsIHk6IHkzIH0sXG4gICAgICAgIHAyOiB7IHg6IDExMjAsIHk6IHkzIH0sXG4gICAgICAgIGtpbmQ6ICdwYXJhbGxlbCcsXG4gICAgICAgIHBhcmFsbGVsTWFya2VyczogWzAuMTYsIDAuODRdLFxuICAgICAgICBmbG93RGlyOiAxLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNF9hbHBoYScsXG4gICAgICAgIG5hbWU6ICdBTFBIQSBXQVknLFxuICAgICAgICBwMTogeyB4OiBhbHBoYVRvcFgsIHk6IDUwIH0sXG4gICAgICAgIHAyOiB7IHg6IGFscGhhQm90WCwgeTogNjUwIH0sXG4gICAgICAgIGtpbmQ6ICd0cmFuc3ZlcnNhbCcsXG4gICAgICAgIGZsb3dEaXI6IDEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Q0X2JldGEnLFxuICAgICAgICBuYW1lOiAnQkVUQSBXQVknLFxuICAgICAgICBwMTogeyB4OiBiZXRhVG9wWCwgeTogNTAgfSxcbiAgICAgICAgcDI6IHsgeDogYmV0YUJvdFgsIHk6IDY1MCB9LFxuICAgICAgICBraW5kOiAndHJhbnN2ZXJzYWwnLFxuICAgICAgICBmbG93RGlyOiAxLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoYWxsZW5nZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNF9zMScsXG4gICAgICAgIGNvZGU6ICdTSUdOQUwgNEEnLFxuICAgICAgICBpbnRlcnNlY3Rpb246IHsgeDogUXgsIHk6IHkyIH0sXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnTm9ydGggR3JhbmQgXHUyMjI1IFNvdXRoIEdyYW5kLiBBbG9uZyBBbHBoYSBXYXksIHRoZSB0b3AtbGVmdCBpbnRlcmlvciBhbmdsZSBhdCBOb3J0aCBHcmFuZCBpcyA8Y29kZT41MFx1MDBCMDwvY29kZT4uIEZpbmQgPGNvZGU+XHUyMjIwUTwvY29kZT4uJyxcbiAgICAgICAgZ2l2ZW5BcmNzOiBbXG4gICAgICAgICAgeyBjeDogUHgsIGN5OiBQeSwgc3RhcnREZWc6IDEzMCwgZW5kRGVnOiAxODAsIHJhZGl1czogNTQsIGxhYmVsOiAnNTBcdTAwQjAnLCByb2xlOiAnZ2l2ZW4nIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRhcmdldEFyYzoge1xuICAgICAgICAgIGN4OiBReCxcbiAgICAgICAgICBjeTogeTIsXG4gICAgICAgICAgc3RhcnREZWc6IDMxMCxcbiAgICAgICAgICBlbmREZWc6IDM2MCxcbiAgICAgICAgICByYWRpdXM6IDU2LFxuICAgICAgICAgIGxhYmVsOiAnPycsXG4gICAgICAgICAgcm9sZTogJ3RhcmdldCcsXG4gICAgICAgIH0sXG4gICAgICAgIHBhaXJDb25uZWN0b3I6IFtcbiAgICAgICAgICB7IHg6IFB4IC0gNDQsIHk6IFB5ICsgMTggfSxcbiAgICAgICAgICB7IHg6IFF4ICsgNDQsIHk6IHkyIC0gMjAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdFJ1bGU6ICdhbHRlcm5hdGVfaW50ZXJpb3InLFxuICAgICAgICBydWxlQ2hvaWNlczogWydjb3JyZXNwb25kaW5nJywgJ2FsdGVybmF0ZV9pbnRlcmlvcicsICdjb19pbnRlcmlvciddLFxuICAgICAgICBhbnN3ZXJLaW5kOiAnYW5nbGUnLFxuICAgICAgICBjb3JyZWN0VmFsdWU6IDUwLFxuICAgICAgICB2YWx1ZUNob2ljZXM6IFs1MCwgMTMwLCA2MCwgNzBdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIE5vcnRoIEdyYW5kIFx1MjIyNSBTb3V0aCBHcmFuZCBtYWtlcyB0aG9zZSBBbHRlcm5hdGUgSW50ZXJpb3IgYW5nbGVzIFx1MjAxNCB0aGV5IGFyZSBDb25ncnVlbnQgKDUwXHUwMEIwKS4nLFxuICAgICAgICBzb2x2ZWRMYWJlbDogJzUwXHUwMEIwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDRfczInLFxuICAgICAgICBjb2RlOiAnU0lHTkFMIDRCJyxcbiAgICAgICAgaW50ZXJzZWN0aW9uOiB7IHg6IFB4LCB5OiBQeSB9LFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ0luc2lkZSB0aGUgY2VudHJhbCB0cmlhbmdsZSwgYmFzZSBhbmdsZXMgYXJlIDxjb2RlPjUwXHUwMEIwPC9jb2RlPiBhbmQgPGNvZGU+NjBcdTAwQjA8L2NvZGU+LiBUb3AgaW50ZXJpb3IgYW5nbGUgaXMgPGNvZGU+MnggKyAxMFx1MDBCMDwvY29kZT4uIFNvbHZlIGZvciA8Y29kZT54PC9jb2RlPi4nLFxuICAgICAgICBoaWdobGlnaHRUcmlhbmdsZTogdHJpLFxuICAgICAgICBnaXZlbkFyY3M6IFtcbiAgICAgICAgICB7IGN4OiBReCwgY3k6IHkyLCBzdGFydERlZzogMzEwLCBlbmREZWc6IDM2MCwgcmFkaXVzOiA1MiwgbGFiZWw6ICc1MFx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgICB7IGN4OiBSeCwgY3k6IHkyLCBzdGFydERlZzogMTgwLCBlbmREZWc6IDI0MCwgcmFkaXVzOiA1MiwgbGFiZWw6ICc2MFx1MDBCMCcsIHJvbGU6ICdnaXZlbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgdGFyZ2V0QXJjOiB7XG4gICAgICAgICAgY3g6IFB4LFxuICAgICAgICAgIGN5OiBQeSxcbiAgICAgICAgICBzdGFydERlZzogNjAsXG4gICAgICAgICAgZW5kRGVnOiAxMzAsXG4gICAgICAgICAgcmFkaXVzOiA1OCxcbiAgICAgICAgICBsYWJlbDogJzJ4KzEwXHUwMEIwJyxcbiAgICAgICAgICByb2xlOiAndGFyZ2V0JyxcbiAgICAgICAgfSxcbiAgICAgICAgY29ycmVjdFJ1bGU6ICd0cmlhbmdsZV9zdW0nLFxuICAgICAgICBydWxlQ2hvaWNlczogWyd0cmlhbmdsZV9zdW0nLCAnZXh0ZXJpb3JfYW5nbGUnLCAnY29ycmVzcG9uZGluZyddLFxuICAgICAgICBhbnN3ZXJLaW5kOiAneCcsXG4gICAgICAgIGNvcnJlY3RWYWx1ZTogMzAsXG4gICAgICAgIHZhbHVlQ2hvaWNlczogWzMwLCAzNSwgNTAsIDI1XSxcbiAgICAgICAgamFtSGludDogJ0dyaWRsb2NrISBUcmlhbmdsZSBpbnRlcmlvciBhbmdsZXMgc3VtIHRvIDE4MFx1MDBCMDogNTAgKyA2MCArICgyeCArIDEwKSA9IDE4MCBcdTIxOTIgMnggPSA2MCBcdTIxOTIgeCA9IDMwLicsXG4gICAgICAgIHNvbHZlZExhYmVsOiAneD0zMCAoNzBcdTAwQjApJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDRfczMnLFxuICAgICAgICBjb2RlOiAnU0lHTkFMIDRDJyxcbiAgICAgICAgaW50ZXJzZWN0aW9uOiB7IHg6IFJ4LCB5OiB5MiB9LFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ1JlbW90ZSBpbnRlcmlvciBhbmdsZXMgb2YgdGhlIHRyaWFuZ2xlIGFyZSA8Y29kZT41MFx1MDBCMDwvY29kZT4gYW5kIDxjb2RlPjcwXHUwMEIwPC9jb2RlPi4gVGhlIGV4dGVyaW9yIGFuZ2xlIGF0IFNvdXRoIEdyYW5kIGlzIDxjb2RlPjR4XHUwMEIwPC9jb2RlPi4gU29sdmUgZm9yIDxjb2RlPng8L2NvZGU+LicsXG4gICAgICAgIGhpZ2hsaWdodFRyaWFuZ2xlOiB0cmksXG4gICAgICAgIGdpdmVuQXJjczogW1xuICAgICAgICAgIHsgY3g6IFF4LCBjeTogeTIsIHN0YXJ0RGVnOiAzMTAsIGVuZERlZzogMzYwLCByYWRpdXM6IDUwLCBsYWJlbDogJzUwXHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICAgIHsgY3g6IFB4LCBjeTogUHksIHN0YXJ0RGVnOiA2MCwgZW5kRGVnOiAxMzAsIHJhZGl1czogNTIsIGxhYmVsOiAnNzBcdTAwQjAnLCByb2xlOiAnZ2l2ZW4nIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHRhcmdldEFyYzoge1xuICAgICAgICAgIGN4OiBSeCxcbiAgICAgICAgICBjeTogeTIsXG4gICAgICAgICAgc3RhcnREZWc6IDI0MCxcbiAgICAgICAgICBlbmREZWc6IDM2MCxcbiAgICAgICAgICByYWRpdXM6IDU4LFxuICAgICAgICAgIGxhYmVsOiAnNHhcdTAwQjAnLFxuICAgICAgICAgIHJvbGU6ICd0YXJnZXQnLFxuICAgICAgICB9LFxuICAgICAgICBjb3JyZWN0UnVsZTogJ2V4dGVyaW9yX2FuZ2xlJyxcbiAgICAgICAgcnVsZUNob2ljZXM6IFsndHJpYW5nbGVfc3VtJywgJ2V4dGVyaW9yX2FuZ2xlJywgJ2NvX2ludGVyaW9yJ10sXG4gICAgICAgIGFuc3dlcktpbmQ6ICd4JyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiAzMCxcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbMzAsIDE1LCAyNSwgNDVdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIEV4dGVyaW9yIEFuZ2xlIFRoZW9yZW06IDR4ID0gNTAgKyA3MCA9IDEyMCBcdTIxOTIgeCA9IDMwLicsXG4gICAgICAgIHNvbHZlZExhYmVsOiAneD0zMCAoMTIwXHUwMEIwKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Q0X3M0JyxcbiAgICAgICAgY29kZTogJ1NJR05BTCA0RCcsXG4gICAgICAgIGludGVyc2VjdGlvbjogeyB4OiBTeCwgeTogeTMgfSxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdTb3V0aCBHcmFuZCBcdTIyMjUgVGVybWluYWwgQmx2ZC4gQ28taW50ZXJpb3IgYW5nbGVzIGFsb25nIEJldGEgV2F5IGFyZSA8Y29kZT42MFx1MDBCMDwvY29kZT4gYW5kIDxjb2RlPjV4IFx1MjIxMiA1XHUwMEIwPC9jb2RlPi4gU29sdmUgZm9yIDxjb2RlPng8L2NvZGU+LicsXG4gICAgICAgIGdpdmVuQXJjczogW1xuICAgICAgICAgIHsgY3g6IFJ4LCBjeTogeTIsIHN0YXJ0RGVnOiAwLCBlbmREZWc6IDYwLCByYWRpdXM6IDQ4LCBsYWJlbDogJzYwXHUwMEIwJywgcm9sZTogJ2dpdmVuJyB9LFxuICAgICAgICBdLFxuICAgICAgICB0YXJnZXRBcmM6IHtcbiAgICAgICAgICBjeDogU3gsXG4gICAgICAgICAgY3k6IHkzLFxuICAgICAgICAgIHN0YXJ0RGVnOiAyNDAsXG4gICAgICAgICAgZW5kRGVnOiAzNjAsXG4gICAgICAgICAgcmFkaXVzOiA1NixcbiAgICAgICAgICBsYWJlbDogJzV4XHUyMjEyNVx1MDBCMCcsXG4gICAgICAgICAgcm9sZTogJ3RhcmdldCcsXG4gICAgICAgIH0sXG4gICAgICAgIHBhaXJDb25uZWN0b3I6IFtcbiAgICAgICAgICB7IHg6IFJ4ICsgNDAsIHk6IHkyICsgMjQgfSxcbiAgICAgICAgICB7IHg6IFN4ICsgMjgsIHk6IHkzIC0gMzggfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdFJ1bGU6ICdjb19pbnRlcmlvcicsXG4gICAgICAgIHJ1bGVDaG9pY2VzOiBbJ2NvcnJlc3BvbmRpbmcnLCAnYWx0ZXJuYXRlX2ludGVyaW9yJywgJ2NvX2ludGVyaW9yJ10sXG4gICAgICAgIGFuc3dlcktpbmQ6ICd4JyxcbiAgICAgICAgY29ycmVjdFZhbHVlOiAyNSxcbiAgICAgICAgdmFsdWVDaG9pY2VzOiBbMjUsIDEzLCAyMywgMzBdLFxuICAgICAgICBqYW1IaW50OiAnR3JpZGxvY2shIENvLUludGVyaW9yIGFuZ2xlcyBhZGQgdG8gMTgwXHUwMEIwOiA2MCArICg1eCBcdTIyMTIgNSkgPSAxODAgXHUyMTkyIDV4ID0gMTI1IFx1MjE5MiB4ID0gMjUuJyxcbiAgICAgICAgc29sdmVkTGFiZWw6ICd4PTI1ICgxMjBcdTAwQjApJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfTtcbn1cblxuZXhwb3J0IGNvbnN0IERJU1RSSUNUUzogRGlzdHJpY3REZWZbXSA9IFtcbiAgYnVpbGREaXN0cmljdDEoKSxcbiAgYnVpbGREaXN0cmljdDIoKSxcbiAgYnVpbGREaXN0cmljdDMoKSxcbiAgYnVpbGREaXN0cmljdDQoKSxcbl07XG4iLCAiaW1wb3J0IHsgV09STERfSEVJR0hULCBXT1JMRF9XSURUSCB9IGZyb20gJy4vZGlzdHJpY3RzJztcbmltcG9ydCB0eXBlIHsgQ2l0eVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBBbmdsZUFyY0RlZiwgUG9pbnQyRCwgUm9hZERlZiwgU2lnbmFsQ2hhbGxlbmdlLCBTaWduYWxTdGF0dXMgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBWaWV3cG9ydFRyYW5zZm9ybSB7XG4gIHNjYWxlOiBudW1iZXI7XG4gIG9mZnNldFg6IG51bWJlcjtcbiAgb2Zmc2V0WTogbnVtYmVyO1xuICBjc3NXaWR0aDogbnVtYmVyO1xuICBjc3NIZWlnaHQ6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gZGVnVG9SYWQoZGVnOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gKGRlZyAqIE1hdGguUEkpIC8gMTgwO1xufVxuXG5leHBvcnQgY2xhc3MgQ2l0eVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICB0cmFuc2Zvcm06IFZpZXdwb3J0VHJhbnNmb3JtID0ge1xuICAgIHNjYWxlOiAxLFxuICAgIG9mZnNldFg6IDAsXG4gICAgb2Zmc2V0WTogMCxcbiAgICBjc3NXaWR0aDogMTI4MCxcbiAgICBjc3NIZWlnaHQ6IDcyMCxcbiAgfTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDI0MCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3d9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2h9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgdGhpcy50cmFuc2Zvcm0uY3NzV2lkdGggPSB3O1xuICAgIHRoaXMudHJhbnNmb3JtLmNzc0hlaWdodCA9IGg7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRyYW5zZm9ybShkb2NrVmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnRyYW5zZm9ybS5jc3NXaWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy50cmFuc2Zvcm0uY3NzSGVpZ2h0O1xuICAgIGNvbnN0IHRvcFNhZmUgPSBoIDwgNTAwID8gNjAgOiA3ODtcbiAgICBjb25zdCBib3R0b21TYWZlID0gZG9ja1Zpc2libGUgPyAoaCA8IDUwMCA/IDE1MCA6IDE4NikgOiA3MjtcbiAgICBjb25zdCBzaWRlU2FmZSA9IDE2O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjQwLCB3IC0gc2lkZVNhZmUgKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxODAsIGggLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWluKGF2YWlsVyAvIFdPUkxEX1dJRFRILCBhdmFpbEggLyBXT1JMRF9IRUlHSFQpO1xuICAgIHRoaXMudHJhbnNmb3JtLnNjYWxlID0gc2NhbGU7XG4gICAgdGhpcy50cmFuc2Zvcm0ub2Zmc2V0WCA9ICh3IC0gV09STERfV0lEVEggKiBzY2FsZSkgKiAwLjU7XG4gICAgdGhpcy50cmFuc2Zvcm0ub2Zmc2V0WSA9IHRvcFNhZmUgKyAoYXZhaWxIIC0gV09STERfSEVJR0hUICogc2NhbGUpICogMC41O1xuICB9XG5cbiAgc2NyZWVuVG9Xb3JsZChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IFBvaW50MkQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBzeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3Qgc3kgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IChzeCAtIHRoaXMudHJhbnNmb3JtLm9mZnNldFgpIC8gdGhpcy50cmFuc2Zvcm0uc2NhbGUsXG4gICAgICB5OiAoc3kgLSB0aGlzLnRyYW5zZm9ybS5vZmZzZXRZKSAvIHRoaXMudHJhbnNmb3JtLnNjYWxlLFxuICAgIH07XG4gIH1cblxuICBoaXRUZXN0Q2hhbGxlbmdlKHNpbTogQ2l0eVNpbXVsYXRpb24sIGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogU2lnbmFsQ2hhbGxlbmdlIHwgbnVsbCB7XG4gICAgY29uc3QgcHQgPSB0aGlzLnNjcmVlblRvV29ybGQoY2xpZW50WCwgY2xpZW50WSk7XG4gICAgbGV0IGJlc3Q6IFNpZ25hbENoYWxsZW5nZSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IDc0OyAvLyBHZW5lcm91cyB0YXAgcmFkaXVzIGluIHdvcmxkIHVuaXRzXG5cbiAgICBmb3IgKGNvbnN0IGNoIG9mIHNpbS5kaXN0cmljdC5jaGFsbGVuZ2VzKSB7XG4gICAgICBpZiAoc2ltLnN0YXR1c2VzLmdldChjaC5pZCkgPT09ICdzeW5jZWQnKSBjb250aW51ZTtcbiAgICAgIC8vIFRlc3QgYm90aCBpbnRlcnNlY3Rpb24gaHViIGFuZCB0YXJnZXQgYXJjIGJpc2VjdG9yIGJhZGdlIGNlbnRlclxuICAgICAgY29uc3QgZEh1YiA9IE1hdGguaHlwb3QocHQueCAtIGNoLmludGVyc2VjdGlvbi54LCBwdC55IC0gY2guaW50ZXJzZWN0aW9uLnkpO1xuICAgICAgY29uc3QgbWlkUmFkID0gZGVnVG9SYWQoKGNoLnRhcmdldEFyYy5zdGFydERlZyArIGNoLnRhcmdldEFyYy5lbmREZWcpICogMC41KTtcbiAgICAgIGNvbnN0IGJ4ID0gY2gudGFyZ2V0QXJjLmN4ICsgTWF0aC5jb3MobWlkUmFkKSAqIChjaC50YXJnZXRBcmMucmFkaXVzICsgMjYpO1xuICAgICAgY29uc3QgYnkgPSBjaC50YXJnZXRBcmMuY3kgKyBNYXRoLnNpbihtaWRSYWQpICogKGNoLnRhcmdldEFyYy5yYWRpdXMgKyAyNik7XG4gICAgICBjb25zdCBkQmFkZ2UgPSBNYXRoLmh5cG90KHB0LnggLSBieCwgcHQueSAtIGJ5KTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLm1pbihkSHViLCBkQmFkZ2UpO1xuICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3QgPSBjaDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICByZW5kZXIoc2ltOiBDaXR5U2ltdWxhdGlvbiwgZG9ja1Zpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnVwZGF0ZVRyYW5zZm9ybShkb2NrVmlzaWJsZSk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgeyBjc3NXaWR0aDogdywgY3NzSGVpZ2h0OiBoLCBzY2FsZSwgb2Zmc2V0WCwgb2Zmc2V0WSB9ID0gdGhpcy50cmFuc2Zvcm07XG5cbiAgICAvLyAxLiBEZWVwIHNsYXRlIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwOTBlMTgnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBmdWxsLXNjcmVlbiBhcmNoaXRlY3R1cmFsIGJsdWVwcmludCBncmlkXG4gICAgdGhpcy5kcmF3Qmx1ZXByaW50R3JpZChjdHgsIHcsIGgpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKG9mZnNldFgsIG9mZnNldFkpO1xuICAgIGN0eC5zY2FsZShzY2FsZSwgc2NhbGUpO1xuXG4gICAgLy8gMi4gRGVjb3JhdGl2ZSBjaXR5IGJsb2NrcyAmIHBhcmsgcGxhemFzXG4gICAgdGhpcy5kcmF3Q2l0eUJsb2NrcyhjdHgsIHNpbSk7XG5cbiAgICAvLyAzLiBIaWdobGlnaHRlZCB0cmlhbmdsZSBpbnRlcmlvciAoaWYgYWN0aXZlIGNoYWxsZW5nZSBoYXMgb25lKVxuICAgIGNvbnN0IGFjdGl2ZSA9IHNpbS5hY3RpdmVDaGFsbGVuZ2U7XG4gICAgaWYgKGFjdGl2ZT8uaGlnaGxpZ2h0VHJpYW5nbGUpIHtcbiAgICAgIHRoaXMuZHJhd1RyaWFuZ2xlSGlnaGxpZ2h0KGN0eCwgYWN0aXZlLmhpZ2hsaWdodFRyaWFuZ2xlLCBzaW0uZWxhcHNlZCk7XG4gICAgfVxuXG4gICAgLy8gNC4gUm9hZHMgKHBhcmFsbGVsIGJvdWxldmFyZHMsIGJhc2UgYXZlbnVlcywgZGlhZ29uYWwgdHJhbnN2ZXJzYWxzKVxuICAgIGZvciAoY29uc3Qgcm9hZCBvZiBzaW0uZGlzdHJpY3Qucm9hZHMpIHtcbiAgICAgIHRoaXMuZHJhd1JvYWQoY3R4LCByb2FkLCBzaW0uZWxhcHNlZCk7XG4gICAgfVxuXG4gICAgLy8gNS4gRGFzaGVkIHZpc3VhbC1wcm9vZiBjb25uZWN0b3IgZm9yIGFjdGl2ZSBjaGFsbGVuZ2VcbiAgICBpZiAoYWN0aXZlPy5wYWlyQ29ubmVjdG9yKSB7XG4gICAgICB0aGlzLmRyYXdQYWlyQ29ubmVjdG9yKGN0eCwgYWN0aXZlLnBhaXJDb25uZWN0b3JbMF0sIGFjdGl2ZS5wYWlyQ29ubmVjdG9yWzFdLCBzaW0uZWxhcHNlZCk7XG4gICAgfVxuXG4gICAgLy8gNi4gRXhwYW5kaW5nIEdyZWVuLVdhdmUgLyBHcmlkbG9jayBwdWxzZSB3YXZlc1xuICAgIGZvciAoY29uc3QgcCBvZiBzaW0ucHVsc2VzKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBwLmFscGhhICogMC44NTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIFRpbnkgYW5pbWF0ZWQgc3RyZWV0Y2Fyc1xuICAgIHRoaXMuZHJhd1N0cmVldGNhcnMoY3R4LCBzaW0pO1xuXG4gICAgLy8gOC4gSW50ZXJzZWN0aW9uIHNpZ25hbCBodWJzXG4gICAgZm9yIChjb25zdCBjaCBvZiBzaW0uZGlzdHJpY3QuY2hhbGxlbmdlcykge1xuICAgICAgY29uc3Qgc3RhdHVzID0gc2ltLnN0YXR1c2VzLmdldChjaC5pZCkgPz8gJ3BlbmRpbmcnO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNpbS5hY3RpdmVDaGFsbGVuZ2VJZCA9PT0gY2guaWQ7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzaW0uaG92ZXJlZENoYWxsZW5nZUlkID09PSBjaC5pZDtcbiAgICAgIHRoaXMuZHJhd0ludGVyc2VjdGlvblNpZ25hbChjdHgsIGNoLCBzdGF0dXMsIGlzU2VsZWN0ZWQsIGlzSG92ZXJlZCwgc2ltLmVsYXBzZWQpO1xuICAgIH1cblxuICAgIC8vIDkuIEdsb3dpbmcgYW5nbGUgYXJjcyAoaW5hY3RpdmUgZGltbWVkIHNsaWdodGx5LCBhY3RpdmUgY3Jpc3AgJiB2aXZpZCBvbiB0b3ApXG4gICAgY29uc3QgYWN0aXZlQXJjczogQW5nbGVBcmNEZWZbXSA9IGFjdGl2ZSA/IFsuLi5hY3RpdmUuZ2l2ZW5BcmNzLCBhY3RpdmUudGFyZ2V0QXJjXSA6IFtdO1xuICAgIGNvbnN0IG92ZXJsYXBzQWN0aXZlID0gKGFyYzogQW5nbGVBcmNEZWYpOiBib29sZWFuID0+XG4gICAgICBhY3RpdmVBcmNzLnNvbWUoXG4gICAgICAgIChhKSA9PlxuICAgICAgICAgIE1hdGguaHlwb3QoYS5jeCAtIGFyYy5jeCwgYS5jeSAtIGFyYy5jeSkgPCAxMiAmJlxuICAgICAgICAgIGEuc3RhcnREZWcgPCBhcmMuZW5kRGVnICYmXG4gICAgICAgICAgYXJjLnN0YXJ0RGVnIDwgYS5lbmREZWdcbiAgICAgICk7XG5cbiAgICBmb3IgKGNvbnN0IGNoIG9mIHNpbS5kaXN0cmljdC5jaGFsbGVuZ2VzKSB7XG4gICAgICBpZiAoc2ltLmFjdGl2ZUNoYWxsZW5nZUlkID09PSBjaC5pZCkgY29udGludWU7XG4gICAgICBjb25zdCBzdGF0dXMgPSBzaW0uc3RhdHVzZXMuZ2V0KGNoLmlkKSA/PyAncGVuZGluZyc7XG4gICAgICBpZiAob3ZlcmxhcHNBY3RpdmUoY2gudGFyZ2V0QXJjKSkgY29udGludWU7XG4gICAgICBpZiAoc3RhdHVzID09PSAnc3luY2VkJykge1xuICAgICAgICB0aGlzLmRyYXdBbmdsZUFyYyhcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgeyAuLi5jaC50YXJnZXRBcmMsIGxhYmVsOiBjaC5zb2x2ZWRMYWJlbCB9LFxuICAgICAgICAgICdzeW5jZWQnLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgIHNpbS5lbGFwc2VkXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmRyYXdBbmdsZUFyYyhcbiAgICAgICAgICBjdHgsXG4gICAgICAgICAgY2gudGFyZ2V0QXJjLFxuICAgICAgICAgIHN0YXR1cyA9PT0gJ2phbW1lZCcgPyAnamFtbWVkJyA6ICd0YXJnZXQnLFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgIHNpbS5lbGFwc2VkXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGFjdGl2ZSkge1xuICAgICAgY29uc3Qgc3RhdHVzID0gc2ltLnN0YXR1c2VzLmdldChhY3RpdmUuaWQpID8/ICdwZW5kaW5nJztcbiAgICAgIGZvciAoY29uc3QgYXJjIG9mIGFjdGl2ZS5naXZlbkFyY3MpIHtcbiAgICAgICAgdGhpcy5kcmF3QW5nbGVBcmMoY3R4LCBhcmMsICdnaXZlbicsIHRydWUsIHNpbS5lbGFwc2VkKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZHJhd0FuZ2xlQXJjKFxuICAgICAgICBjdHgsXG4gICAgICAgIGFjdGl2ZS50YXJnZXRBcmMsXG4gICAgICAgIHN0YXR1cyA9PT0gJ2phbW1lZCcgPyAnamFtbWVkJyA6ICd0YXJnZXQnLFxuICAgICAgICB0cnVlLFxuICAgICAgICBzaW0uZWxhcHNlZFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyAxMC4gRmxvYXRpbmcgY2FsbG91dHMgKCtwb2ludHMgLyBHUklETE9DSyBKQU0hKVxuICAgIGZvciAoY29uc3QgYyBvZiBzaW0uY2FsbG91dHMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBjLmFscGhhO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDE4cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgwLDAsMCwwLjkpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gODtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KGMudGV4dCwgYy54LCBjLnkpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmx1ZXByaW50R3JpZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwID0gNDQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgdzsgeCArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBoOyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSArIDAuNSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTb2Z0IGVkZ2UgdmlnbmV0dGVcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWluKHcsIGgpICogMC4yOCwgdyAqIDAuNSwgaCAqIDAuNSwgTWF0aC5tYXgodywgaCkgKiAwLjcyKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg5LCAxNCwgMjQsIDApJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgNywgMTMsIDAuNjIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDaXR5QmxvY2tzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IENpdHlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTdWJ0bGUgb3V0ZXIgY2l0eS1tYXAgYm9yZGVyIGZyYW1lXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0LCAyMiwgMzgsIDAuNzIpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgNDQsIDI0LCBXT1JMRF9XSURUSCAtIDg4LCBXT1JMRF9IRUlHSFQgLSA0OCwgMTgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTWluaW1hbGlzdCBhcmNoaXRlY3R1cmFsIGJsb2NrIHBhcmNlbHNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjAsIDMxLCA1MiwgMC41NSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMDgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBibG9ja3MgPSBbXG4gICAgICB7IHg6IDk2LCB5OiA1OCwgdzogMTgwLCBoOiA3NCB9LFxuICAgICAgeyB4OiA5MjQsIHk6IDU4LCB3OiAxNzUsIGg6IDc0IH0sXG4gICAgICB7IHg6IDk2LCB5OiA1NjQsIHc6IDE5NSwgaDogNzYgfSxcbiAgICAgIHsgeDogOTA4LCB5OiA1NjQsIHc6IDE5MCwgaDogNzYgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgYiBvZiBibG9ja3MpIHtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYi54LCBiLnksIGIudywgYi5oLCA4KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gTWluaW1hbGlzdCBlbWVyYWxkIHBhcmsgcGxhemFzXG4gICAgZm9yIChjb25zdCBwYXJrIG9mIHNpbS5kaXN0cmljdC5wYXJrcykge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4wOSknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNDUsIDIxMiwgMTkxLCAwLjI1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcGFyay54LCBwYXJrLnksIHBhcmsudywgcGFyay5oLCAxMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBUaW55IG1pbmltYWxpc3QgdHJlZSBjaXJjbGVzIGluc2lkZSB0aGUgcGFya1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yOCknO1xuICAgICAgY29uc3QgY29scyA9IDM7XG4gICAgICBjb25zdCByb3dzID0gMjtcbiAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY29sczsgYysrKSB7XG4gICAgICAgICAgY29uc3QgdHggPSBwYXJrLnggKyAoKGMgKyAxKSAvIChjb2xzICsgMSkpICogcGFyay53O1xuICAgICAgICAgIGNvbnN0IHR5ID0gcGFyay55ICsgKChyICsgMSkgLyAocm93cyArIDEpKSAqIHBhcmsuaDtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyh0eCwgdHksIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUcmlhbmdsZUhpZ2hsaWdodChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcHRzOiBQb2ludDJEW10sIGVsYXBzZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChwdHMubGVuZ3RoIDwgMykgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgcHVsc2UgPSAwLjA5ICsgMC4wNCAqIE1hdGguc2luKGVsYXBzZWQgKiAzLjIpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHB0c1swXS54LCBwdHNbMF0ueSk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGN0eC5saW5lVG8ocHRzW2ldLngsIHB0c1tpXS55KTtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxNjcsIDEzOSwgMjUwLCAke3B1bHNlfSlgO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTY3LCAxMzksIDI1MCwgMC40MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Um9hZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcm9hZDogUm9hZERlZiwgZWxhcHNlZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNQYXJhbGxlbCA9IHJvYWQua2luZCA9PT0gJ3BhcmFsbGVsJztcbiAgICBjb25zdCBpc1RyYW5zdmVyc2FsID0gcm9hZC5raW5kID09PSAndHJhbnN2ZXJzYWwnO1xuICAgIGNvbnN0IHJvYWRXaWR0aCA9IGlzUGFyYWxsZWwgPyAzMiA6IDI4O1xuICAgIGNvbnN0IGVkZ2VDb2xvciA9IGlzVHJhbnN2ZXJzYWwgPyAnI2Y1OWUwYicgOiAnIzM4YmRmOCc7XG4gICAgY29uc3QgZ2xvd0NvbG9yID0gaXNUcmFuc3ZlcnNhbCA/ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4yNSknIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjI4KSc7XG5cbiAgICBjb25zdCBkeCA9IHJvYWQucDIueCAtIHJvYWQucDEueDtcbiAgICBjb25zdCBkeSA9IHJvYWQucDIueSAtIHJvYWQucDEueTtcbiAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICBjb25zdCBueCA9IC1keSAvIGxlbjtcbiAgICBjb25zdCBueSA9IGR4IC8gbGVuO1xuICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5hdGFuMihkeSwgZHgpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTb2Z0IG91dGVyIHJvYWQgZ2xvd1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGdsb3dDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gcm9hZFdpZHRoICsgMTA7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHJvYWQucDEueCwgcm9hZC5wMS55KTtcbiAgICBjdHgubGluZVRvKHJvYWQucDIueCwgcm9hZC5wMi55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBc3BoYWx0IGJlZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMTUxZjMyJztcbiAgICBjdHgubGluZVdpZHRoID0gcm9hZFdpZHRoO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHJvYWQucDEueCwgcm9hZC5wMS55KTtcbiAgICBjdHgubGluZVRvKHJvYWQucDIueCwgcm9hZC5wMi55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBHbG93aW5nIGxhbmUgcmFpbHMgb24gYm90aCBlZGdlc1xuICAgIGNvbnN0IGhhbGYgPSByb2FkV2lkdGggKiAwLjUgLSAxO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGVkZ2VDb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjcyO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHJvYWQucDEueCArIG54ICogaGFsZiwgcm9hZC5wMS55ICsgbnkgKiBoYWxmKTtcbiAgICBjdHgubGluZVRvKHJvYWQucDIueCArIG54ICogaGFsZiwgcm9hZC5wMi55ICsgbnkgKiBoYWxmKTtcbiAgICBjdHgubW92ZVRvKHJvYWQucDEueCAtIG54ICogaGFsZiwgcm9hZC5wMS55IC0gbnkgKiBoYWxmKTtcbiAgICBjdHgubGluZVRvKHJvYWQucDIueCAtIG54ICogaGFsZiwgcm9hZC5wMi55IC0gbnkgKiBoYWxmKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEYXNoZWQgY2VudGVyIGxhbmUgbWFya2luZ1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNDU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNUcmFuc3ZlcnNhbCA/ICcjZmRlNjhhJyA6ICcjYmFlNmZkJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbMTIsIDEyXSk7XG4gICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLWVsYXBzZWQgKiAxOCAqIChyb2FkLmZsb3dEaXIgPz8gMSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocm9hZC5wMS54LCByb2FkLnAxLnkpO1xuICAgIGN0eC5saW5lVG8ocm9hZC5wMi54LCByb2FkLnAyLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gUGFyYWxsZWwtbGluZSBjaGV2cm9uIG1hcmtlcnMgKD4+KSBzbyBHcmFkZSA4IHN0dWRlbnRzIHNlZSBsMSB8fCBsMiBpbW1lZGlhdGVseVxuICAgIGlmIChpc1BhcmFsbGVsICYmIHJvYWQucGFyYWxsZWxNYXJrZXJzKSB7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjk1O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyZGQ0YmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgICBmb3IgKGNvbnN0IHQgb2Ygcm9hZC5wYXJhbGxlbE1hcmtlcnMpIHtcbiAgICAgICAgY29uc3QgbXggPSByb2FkLnAxLnggKyBkeCAqIHQ7XG4gICAgICAgIGNvbnN0IG15ID0gcm9hZC5wMS55ICsgZHkgKiB0O1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHgudHJhbnNsYXRlKG14LCBteSk7XG4gICAgICAgIGN0eC5yb3RhdGUoYW5nbGUpO1xuICAgICAgICBmb3IgKGNvbnN0IHNoaWZ0IG9mIFstNSwgNF0pIHtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4Lm1vdmVUbyhzaGlmdCAtIDUsIC03KTtcbiAgICAgICAgICBjdHgubGluZVRvKHNoaWZ0ICsgMywgMCk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhzaGlmdCAtIDUsIDcpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyaXNwIHN0cmVldCBuYW1lIGxhYmVsIG5lYXIgcm9hZCBzdGFydCAoYWx3YXlzIG9yaWVudGVkIHJpZ2h0LXNpZGUgdXApXG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC45MjtcbiAgICBjb25zdCBsYWJlbFQgPSBpc1RyYW5zdmVyc2FsID8gMC4wOSA6IDAuMDc7XG4gICAgY29uc3QgbHggPSByb2FkLnAxLnggKyBkeCAqIGxhYmVsVDtcbiAgICBjb25zdCBseSA9IHJvYWQucDEueSArIGR5ICogbGFiZWxUO1xuICAgIGxldCB0ZXh0QW5nbGUgPSBpc1RyYW5zdmVyc2FsID8gYW5nbGUgOiAwO1xuICAgIGlmICh0ZXh0QW5nbGUgPiBNYXRoLlBJICogMC41KSB0ZXh0QW5nbGUgLT0gTWF0aC5QSTtcbiAgICBpZiAodGV4dEFuZ2xlIDwgLU1hdGguUEkgKiAwLjUpIHRleHRBbmdsZSArPSBNYXRoLlBJO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShseCwgbHkpO1xuICAgIGN0eC5yb3RhdGUodGV4dEFuZ2xlKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjb25zdCB0ZXh0VyA9IGN0eC5tZWFzdXJlVGV4dChyb2FkLm5hbWUpLndpZHRoO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAxNCwgMjQsIDAuODgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc1RyYW5zdmVyc2FsID8gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjU1KScgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIC10ZXh0VyAqIDAuNSAtIDgsIC0yOCwgdGV4dFcgKyAxNiwgMTksIDUpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBpc1RyYW5zdmVyc2FsID8gJyNmZGU2OGEnIDogJyNiYWU2ZmQnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHJvYWQubmFtZSwgMCwgLTE4LjUpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFpckNvbm5lY3RvcihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgYTogUG9pbnQyRCwgYjogUG9pbnQyRCwgZWxhcHNlZDogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDZdKTtcbiAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtZWxhcHNlZCAqIDI0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0cmVldGNhcnMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogQ2l0eVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGNhciBvZiBzaW0uc3RyZWV0Y2Fycykge1xuICAgICAgY29uc3Qgcm9hZCA9IHNpbS5kaXN0cmljdC5yb2Fkcy5maW5kKChyKSA9PiByLmlkID09PSBjYXIucm9hZElkKTtcbiAgICAgIGlmICghcm9hZCkgY29udGludWU7XG4gICAgICBjb25zdCBkeCA9IHJvYWQucDIueCAtIHJvYWQucDEueDtcbiAgICAgIGNvbnN0IGR5ID0gcm9hZC5wMi55IC0gcm9hZC5wMS55O1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICBjb25zdCB1eCA9IChkeCAvIGxlbikgKiBjYXIuZGlyO1xuICAgICAgY29uc3QgdXkgPSAoZHkgLyBsZW4pICogY2FyLmRpcjtcbiAgICAgIC8vIE9mZnNldCBjYXIgc2xpZ2h0bHkgdG8gcmlnaHQtaGFuZCBsYW5lXG4gICAgICBjb25zdCByeCA9IC11eSAqIDYuNTtcbiAgICAgIGNvbnN0IHJ5ID0gdXggKiA2LjU7XG5cbiAgICAgIGNvbnN0IHggPSByb2FkLnAxLnggKyBkeCAqIGNhci50ICsgcng7XG4gICAgICBjb25zdCB5ID0gcm9hZC5wMS55ICsgZHkgKiBjYXIudCArIHJ5O1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKHV5LCB1eCk7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHgsIHkpO1xuICAgICAgY3R4LnJvdGF0ZShhbmdsZSk7XG5cbiAgICAgIC8vIEVtZXJhbGQgc3BlZWQtYm9vc3QgdHJhaWwgZHVyaW5nIEdyZWVuLVdhdmUgQ29ycmlkb3JcbiAgICAgIGlmIChjYXIuYm9vc3RUaW1lciA+IDAgJiYgIWNhci5zdG9wcGVkKSB7XG4gICAgICAgIGNvbnN0IHRyYWlsR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgtY2FyLmxlbmd0aCAqIDAuNSwgMCwgLWNhci5sZW5ndGggKiAxLjksIDApO1xuICAgICAgICB0cmFpbEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE2LCAxODUsIDEyOSwgMC42NSknKTtcbiAgICAgICAgdHJhaWxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNiwgMTg1LCAxMjksIDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSB0cmFpbEdyYWQ7XG4gICAgICAgIGN0eC5maWxsUmVjdCgtY2FyLmxlbmd0aCAqIDEuOSwgLTQsIGNhci5sZW5ndGggKiAxLjQsIDgpO1xuICAgICAgfVxuXG4gICAgICAvLyBXYXJtIGhlYWRsaWdodCBjb25lIGFoZWFkXG4gICAgICBjb25zdCBoZWFkR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChjYXIubGVuZ3RoICogMC41LCAwLCBjYXIubGVuZ3RoICogMC41ICsgMzIsIDApO1xuICAgICAgaGVhZEdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NCwgMjQ5LCAxOTUsIDAuNDUpJyk7XG4gICAgICBoZWFkR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU0LCAyNDksIDE5NSwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBoZWFkR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY2FyLmxlbmd0aCAqIDAuNDUsIC00KTtcbiAgICAgIGN0eC5saW5lVG8oY2FyLmxlbmd0aCAqIDAuNSArIDMyLCAtMTEpO1xuICAgICAgY3R4LmxpbmVUbyhjYXIubGVuZ3RoICogMC41ICsgMzIsIDExKTtcbiAgICAgIGN0eC5saW5lVG8oY2FyLmxlbmd0aCAqIDAuNDUsIDQpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gU3RyZWV0Y2FyIGJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjYXIuY29sb3I7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzA5MGUxOCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAtY2FyLmxlbmd0aCAqIDAuNSwgLTUuNSwgY2FyLmxlbmd0aCwgMTEsIDQpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUm9vZiB3aW5kb3cgLyBwYW50b2dyYXBoIGRldGFpbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDksIDE0LCAyNCwgMC41NSknO1xuICAgICAgY3R4LmZpbGxSZWN0KC1jYXIubGVuZ3RoICogMC4yOCwgLTMsIGNhci5sZW5ndGggKiAwLjU2LCA2KTtcblxuICAgICAgLy8gSGVhZGxpZ2h0c1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmVmMDhhJztcbiAgICAgIGN0eC5maWxsUmVjdChjYXIubGVuZ3RoICogMC40NCwgLTQsIDIuNSwgMi41KTtcbiAgICAgIGN0eC5maWxsUmVjdChjYXIubGVuZ3RoICogMC40NCwgMS41LCAyLjUsIDIuNSk7XG5cbiAgICAgIC8vIFRhaWxsaWdodHMgLyBicmlnaHQgYnJha2UgZ2xvdyB3aGVuIHF1ZXVpbmcgb3IgamFtbWVkXG4gICAgICBjdHguZmlsbFN0eWxlID0gY2FyLmJyYWtpbmcgPyAnI2ZmMmQ1NScgOiAnI2VmNDQ0NCc7XG4gICAgICBpZiAoY2FyLmJyYWtpbmcpIHtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmNDNmNWUnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgfVxuICAgICAgY3R4LmZpbGxSZWN0KC1jYXIubGVuZ3RoICogMC41MiwgLTQsIDIuNSwgMi41KTtcbiAgICAgIGN0eC5maWxsUmVjdCgtY2FyLmxlbmd0aCAqIDAuNTIsIDEuNSwgMi41LCAyLjUpO1xuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ludGVyc2VjdGlvblNpZ25hbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjaDogU2lnbmFsQ2hhbGxlbmdlLFxuICAgIHN0YXR1czogU2lnbmFsU3RhdHVzLFxuICAgIGlzU2VsZWN0ZWQ6IGJvb2xlYW4sXG4gICAgaXNIb3ZlcmVkOiBib29sZWFuLFxuICAgIGVsYXBzZWQ6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IHgsIHkgfSA9IGNoLmludGVyc2VjdGlvbjtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgY29uc3QgY29sb3IgPVxuICAgICAgc3RhdHVzID09PSAnc3luY2VkJyA/ICcjMTBiOTgxJyA6IHN0YXR1cyA9PT0gJ2phbW1lZCcgPyAnI2Y0M2Y1ZScgOiAnI2Y1OWUwYic7XG5cbiAgICAvLyBQdWxzaW5nIGJlYWNvbiByaW5nIGZvciBwZW5kaW5nL2phbW1lZC9zZWxlY3RlZCBzaWduYWxzXG4gICAgaWYgKHN0YXR1cyAhPT0gJ3N5bmNlZCcgfHwgaXNTZWxlY3RlZCkge1xuICAgICAgY29uc3QgcHVsc2VTcGVlZCA9IHN0YXR1cyA9PT0gJ2phbW1lZCcgPyA3IDogMy4yO1xuICAgICAgY29uc3QgciA9IDE4ICsgTWF0aC5zaW4oZWxhcHNlZCAqIHB1bHNlU3BlZWQpICogNC41ICsgKGlzSG92ZXJlZCA/IDMgOiAwKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjMzhiZGY4JyA6IGNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gc3RhdHVzID09PSAnamFtbWVkJyA/IDAuOSA6IDAuNjU7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNTZWxlY3RlZCA/IDMgOiAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENlbnRlciB0cmFmZmljIHNpZ25hbCBkaXNjXG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCAxMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBiMTMyMic7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU2VsZWN0ZWQgPyAnIzM4YmRmOCcgOiBjb2xvcjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciBnbG93aW5nIHNpZ25hbCBsYW1wXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeCwgeSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QW5nbGVBcmMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgYXJjOiBBbmdsZUFyY0RlZixcbiAgICBtb2RlOiAnZ2l2ZW4nIHwgJ3RhcmdldCcgfCAnc3luY2VkJyB8ICdqYW1tZWQnLFxuICAgIGVtcGhhc2l6ZWQ6IGJvb2xlYW4sXG4gICAgZWxhcHNlZDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0UmFkID0gZGVnVG9SYWQoYXJjLnN0YXJ0RGVnKTtcbiAgICBjb25zdCBlbmRSYWQgPSBkZWdUb1JhZChhcmMuZW5kRGVnKTtcbiAgICBjb25zdCBtaWRSYWQgPSBkZWdUb1JhZCgoYXJjLnN0YXJ0RGVnICsgYXJjLmVuZERlZykgKiAwLjUpO1xuXG4gICAgY29uc3Qgc3Ryb2tlQ29sb3IgPVxuICAgICAgbW9kZSA9PT0gJ2dpdmVuJ1xuICAgICAgICA/ICcjMzhiZGY4J1xuICAgICAgICA6IG1vZGUgPT09ICdzeW5jZWQnXG4gICAgICAgICAgPyAnIzEwYjk4MSdcbiAgICAgICAgICA6IG1vZGUgPT09ICdqYW1tZWQnXG4gICAgICAgICAgICA/ICcjZjQzZjVlJ1xuICAgICAgICAgICAgOiAnI2E3OGJmYSc7XG5cbiAgICBjb25zdCBmaWxsQWxwaGEgPVxuICAgICAgbW9kZSA9PT0gJ3RhcmdldCdcbiAgICAgICAgPyBlbXBoYXNpemVkXG4gICAgICAgICAgPyAwLjI4ICsgMC4wOCAqIE1hdGguc2luKGVsYXBzZWQgKiA0LjUpXG4gICAgICAgICAgOiAwLjE2XG4gICAgICAgIDogbW9kZSA9PT0gJ2phbW1lZCdcbiAgICAgICAgICA/IDAuMyArIDAuMTIgKiBNYXRoLnNpbihlbGFwc2VkICogOClcbiAgICAgICAgICA6IG1vZGUgPT09ICdzeW5jZWQnXG4gICAgICAgICAgICA/IDAuMThcbiAgICAgICAgICAgIDogMC4yO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBXZWRnZSBmaWxsXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oYXJjLmN4LCBhcmMuY3kpO1xuICAgIGN0eC5hcmMoYXJjLmN4LCBhcmMuY3ksIGFyYy5yYWRpdXMsIHN0YXJ0UmFkLCBlbmRSYWQsIGZhbHNlKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IGZpbGxBbHBoYTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gR2xvd2luZyBvdXRlciBhcmMgc3Ryb2tlXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYXJjLmN4LCBhcmMuY3ksIGFyYy5yYWRpdXMsIHN0YXJ0UmFkLCBlbmRSYWQsIGZhbHNlKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2VDb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBlbXBoYXNpemVkID8gMSA6IDAuNzI7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGVtcGhhc2l6ZWQgPyAzLjUgOiAyLjU7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gc3Ryb2tlQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBlbXBoYXNpemVkID8gMTIgOiA2O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBDcmlzcCBkZWdyZWUvZXhwcmVzc2lvbiBwaWxsIGJhZGdlIGFsb25nIGJpc2VjdG9yXG4gICAgY29uc3QgYmFkZ2VEaXN0ID0gYXJjLnJhZGl1cyArIChhcmMubGFiZWwubGVuZ3RoID4gNCA/IDMyIDogMjQpO1xuICAgIGNvbnN0IGJ4ID0gYXJjLmN4ICsgTWF0aC5jb3MobWlkUmFkKSAqIGJhZGdlRGlzdDtcbiAgICBjb25zdCBieSA9IGFyYy5jeSArIE1hdGguc2luKG1pZFJhZCkgKiBiYWRnZURpc3Q7XG5cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBlbXBoYXNpemVkID8gMSA6IDAuODg7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDE0cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY29uc3QgdGV4dFcgPSBjdHgubWVhc3VyZVRleHQoYXJjLmxhYmVsKS53aWR0aDtcbiAgICBjb25zdCBwaWxsVyA9IE1hdGgubWF4KDM2LCB0ZXh0VyArIDE2KTtcbiAgICBjb25zdCBwaWxsSCA9IDI2O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IG1vZGUgPT09ICdqYW1tZWQnID8gJ3JnYmEoMTM2LCAxOSwgNTUsIDAuOTUpJyA6ICdyZ2JhKDksIDE0LCAyNCwgMC45NCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBlbXBoYXNpemVkID8gMiA6IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGJ4IC0gcGlsbFcgKiAwLjUsIGJ5IC0gcGlsbEggKiAwLjUsIHBpbGxXLCBwaWxsSCwgNyk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gbW9kZSA9PT0gJ2dpdmVuJyA/ICcjZTBmMmZlJyA6IG1vZGUgPT09ICdzeW5jZWQnID8gJyNhN2YzZDAnIDogJyNmZmZmZmYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGFyYy5sYWJlbCwgYngsIGJ5ICsgMC41KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJhZCA9IE1hdGgubWluKHIsIHcgKiAwLjUsIGggKiAwLjUpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByYWQsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByYWQpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByYWQpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJhZCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgQ2l0eUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0cmFuc3ZlcnNhbF9jaXR5X211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2l0eV9wdWxzZS5tcDMnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW5leHQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW50aFRvbmUoXG4gICAgZnJlcTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgZ2FpblBlYWs6IG51bWJlcixcbiAgICBkZWxheSA9IDAsXG4gICAgZW5kRnJlcT86IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgIGlmIChlbmRGcmVxICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShNYXRoLm1heCgyMCwgZW5kRnJlcSksIG5vdyArIGR1cmF0aW9uKTtcbiAgICB9XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShnYWluUGVhaywgbm93ICsgMC4wMTIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIGR1cmF0aW9uICsgMC4wMik7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLnN5bnRoVG9uZSg2ODAsIDAuMDU1LCAndHJpYW5nbGUnLCAwLjE0LCAwLCA1MjApO1xuICB9XG5cbiAgcGxheVNlbGVjdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuc3ludGhUb25lKDUyMy4yNSwgMC4xMiwgJ3NpbmUnLCAwLjIsIDApO1xuICAgIHRoaXMuc3ludGhUb25lKDc4My45OSwgMC4xNiwgJ3RyaWFuZ2xlJywgMC4xOCwgMC4wNTUpO1xuICB9XG5cbiAgcGxheUdyZWVuV2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIC8vIENyaXNwIGhhcm1vbmljIGNoaW1lICsgc3RyZWV0Y2FyIGJlbGwgb3ZlcnRvbmVcbiAgICB0aGlzLnN5bnRoVG9uZSg1MjMuMjUsIDAuMjIsICdzaW5lJywgMC4yMiwgMCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNjU5LjI1LCAwLjI1LCAnc2luZScsIDAuMjIsIDAuMDYpO1xuICAgIHRoaXMuc3ludGhUb25lKDc4My45OSwgMC4zLCAndHJpYW5nbGUnLCAwLjIsIDAuMTIpO1xuICAgIHRoaXMuc3ludGhUb25lKDEwNDYuNSwgMC4zNiwgJ3NpbmUnLCAwLjE4LCAwLjE4KTtcbiAgICAvLyBTdHJlZXRjYXIgYmVsbCBkaW5nLWRpbmdcbiAgICB0aGlzLnN5bnRoVG9uZSgxNTY3Ljk4LCAwLjIyLCAnc2luZScsIDAuMTUsIDAuMjQpO1xuICAgIHRoaXMuc3ludGhUb25lKDE1NjcuOTgsIDAuMjgsICdzaW5lJywgMC4xMiwgMC4zNyk7XG4gIH1cblxuICBwbGF5R3JpZGxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAvLyBEaXNzb25hbnQgZG91YmxlIGNpdHktaG9ybiBhbGVydFxuICAgIHRoaXMuc3ludGhUb25lKDIzMy4wOCwgMC4yLCAnc2F3dG9vdGgnLCAwLjE2LCAwLCAyMTUpO1xuICAgIHRoaXMuc3ludGhUb25lKDI3Ny4xOCwgMC4yLCAnc2F3dG9vdGgnLCAwLjE0LCAwLCAyNjApO1xuICAgIHRoaXMuc3ludGhUb25lKDIyMC4wLCAwLjI4LCAnc2F3dG9vdGgnLCAwLjE3LCAwLjIyLCAxOTYpO1xuICAgIHRoaXMuc3ludGhUb25lKDI2MS42MywgMC4yOCwgJ3Nhd3Rvb3RoJywgMC4xNSwgMC4yMiwgMjM4KTtcbiAgfVxuXG4gIHBsYXlDbGVhckphbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuc3ludGhUb25lKDM0MCwgMC4xLCAndHJpYW5nbGUnLCAwLjE4LCAwLCA1ODApO1xuICAgIHRoaXMuc3ludGhUb25lKDU4MCwgMC4xMiwgJ3NpbmUnLCAwLjE2LCAwLjA2LCA3NDApO1xuICB9XG5cbiAgcGxheURpc3RyaWN0VW5sb2NrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41LCAxMzE4LjVdO1xuICAgIG5vdGVzLmZvckVhY2goKG4sIGlkeCkgPT4ge1xuICAgICAgdGhpcy5zeW50aFRvbmUobiwgMC4zNCwgaWR4ID09PSBub3Rlcy5sZW5ndGggLSAxID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJywgMC4yLCBpZHggKiAwLjA4NSk7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBESVNUUklDVFMgfSBmcm9tICcuL2Rpc3RyaWN0cyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFuZ2xlUnVsZUlkLFxuICBEaXN0cmljdERlZixcbiAgRmxvYXRpbmdDYWxsb3V0LFxuICBQZXJzaXN0ZWRQcm9ncmVzcyxcbiAgUHVibGljR2FtZVN0YXRlLFxuICBQdWxzZVdhdmUsXG4gIFJvYWREZWYsXG4gIFNjcmVlbk1vZGUsXG4gIFNpZ25hbENoYWxsZW5nZSxcbiAgU2lnbmFsU3RhdHVzLFxuICBTdHJlZXRjYXIsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENhbGlicmF0aW9uUmVzdWx0IHtcbiAgb2s6IGJvb2xlYW47XG4gIHJlYXNvbjogc3RyaW5nO1xuICBkaXN0cmljdENsZWFyZWQ6IGJvb2xlYW47XG4gIHBvaW50c0F3YXJkZWQ6IG51bWJlcjtcbn1cblxuY29uc3QgU1RSRUVUQ0FSX0NPTE9SUyA9IFsnIzM4YmRmOCcsICcjMmRkNGJmJywgJyNmYmJmMjQnLCAnI2E3OGJmYScsICcjZjQ3MmI2J107XG5cbmV4cG9ydCBjbGFzcyBDaXR5U2ltdWxhdGlvbiB7XG4gIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIGRpc3RyaWN0SW5kZXggPSAwO1xuICBzY29yZSA9IDA7XG4gIGNvbWJvID0gMTtcbiAgbWF4Q29tYm8gPSAxO1xuICBhdHRlbXB0cyA9IDA7XG4gIGNvcnJlY3RDb3VudCA9IDA7XG4gIGVsYXBzZWQgPSAwO1xuICBwYXVzZWQgPSBmYWxzZTtcblxuICBwcm9ncmVzczogUGVyc2lzdGVkUHJvZ3Jlc3MgPSB7XG4gICAgdW5sb2NrZWREaXN0cmljdDogMCxcbiAgICBjbGVhcmVkRGlzdHJpY3RzOiBbXSxcbiAgICBiZXN0U2NvcmU6IDAsXG4gIH07XG5cbiAgc3RhdHVzZXM6IE1hcDxzdHJpbmcsIFNpZ25hbFN0YXR1cz4gPSBuZXcgTWFwKCk7XG4gIGFjdGl2ZUNoYWxsZW5nZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgaG92ZXJlZENoYWxsZW5nZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGFzdEphbVJlYXNvbiA9ICcnO1xuXG4gIHN0cmVldGNhcnM6IFN0cmVldGNhcltdID0gW107XG4gIHB1bHNlczogUHVsc2VXYXZlW10gPSBbXTtcbiAgY2FsbG91dHM6IEZsb2F0aW5nQ2FsbG91dFtdID0gW107XG4gIHByaXZhdGUgbmV4dENhcklkID0gMTtcbiAgcHJpdmF0ZSBkaXN0cmljdENsZWFyRGVsYXkgPSAtMTtcblxuICBvblN0YXRlQ2hhbmdlPzogKCkgPT4gdm9pZDtcbiAgb25EaXN0cmljdENsZWFyZWQ/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubG9hZERpc3RyaWN0KDAsIGZhbHNlKTtcbiAgfVxuXG4gIGdldCBkaXN0cmljdCgpOiBEaXN0cmljdERlZiB7XG4gICAgcmV0dXJuIERJU1RSSUNUU1t0aGlzLmRpc3RyaWN0SW5kZXhdID8/IERJU1RSSUNUU1swXTtcbiAgfVxuXG4gIGdldCBhY3RpdmVDaGFsbGVuZ2UoKTogU2lnbmFsQ2hhbGxlbmdlIHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUNoYWxsZW5nZUlkKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5kaXN0cmljdC5jaGFsbGVuZ2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IHRoaXMuYWN0aXZlQ2hhbGxlbmdlSWQpID8/IG51bGw7XG4gIH1cblxuICBoeWRyYXRlUHJvZ3Jlc3Moc2F2ZWQ6IFBlcnNpc3RlZFByb2dyZXNzKTogdm9pZCB7XG4gICAgdGhpcy5wcm9ncmVzcyA9IHtcbiAgICAgIHVubG9ja2VkRGlzdHJpY3Q6IE1hdGgubWF4KDAsIE1hdGgubWluKERJU1RSSUNUUy5sZW5ndGggLSAxLCBzYXZlZC51bmxvY2tlZERpc3RyaWN0ID8/IDApKSxcbiAgICAgIGNsZWFyZWREaXN0cmljdHM6IEFycmF5LmlzQXJyYXkoc2F2ZWQuY2xlYXJlZERpc3RyaWN0cykgPyBzYXZlZC5jbGVhcmVkRGlzdHJpY3RzIDogW10sXG4gICAgICBiZXN0U2NvcmU6IE1hdGgubWF4KDAsIHNhdmVkLmJlc3RTY29yZSA/PyAwKSxcbiAgICB9O1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZT8uKCk7XG4gIH1cblxuICBzdGFydFBsYXkoZGlzdHJpY3RJZHggPSB0aGlzLmRpc3RyaWN0SW5kZXgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWREaXN0cmljdChkaXN0cmljdElkeCwgdHJ1ZSk7XG4gICAgdGhpcy5vblN0YXRlQ2hhbmdlPy4oKTtcbiAgfVxuXG4gIGxvYWREaXN0cmljdChpbmRleDogbnVtYmVyLCBhdXRvU2VsZWN0Rmlyc3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmRpc3RyaWN0SW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihESVNUUklDVFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLnN0YXR1c2VzLmNsZWFyKCk7XG4gICAgdGhpcy5wdWxzZXMgPSBbXTtcbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgdGhpcy5kaXN0cmljdENsZWFyRGVsYXkgPSAtMTtcbiAgICB0aGlzLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy5jb21ibyA9IDE7XG4gICAgdGhpcy5tYXhDb21ibyA9IDE7XG4gICAgdGhpcy5sYXN0SmFtUmVhc29uID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IGNoIG9mIHRoaXMuZGlzdHJpY3QuY2hhbGxlbmdlcykge1xuICAgICAgdGhpcy5zdGF0dXNlcy5zZXQoY2guaWQsICdwZW5kaW5nJyk7XG4gICAgfVxuXG4gICAgdGhpcy5hY3RpdmVDaGFsbGVuZ2VJZCA9IGF1dG9TZWxlY3RGaXJzdCA/ICh0aGlzLmRpc3RyaWN0LmNoYWxsZW5nZXNbMF0/LmlkID8/IG51bGwpIDogbnVsbDtcbiAgICB0aGlzLnNwYXduU3RyZWV0Y2FycygpO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZT8uKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3RyZWV0Y2FycygpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVldGNhcnMgPSBbXTtcbiAgICBjb25zdCBkID0gdGhpcy5kaXN0cmljdDtcbiAgICBkLnJvYWRzLmZvckVhY2goKHJvYWQsIHJJZHgpID0+IHtcbiAgICAgIGNvbnN0IGNvdW50ID0gcm9hZC5raW5kID09PSAndHJhbnN2ZXJzYWwnID8gMiA6IDM7XG4gICAgICBjb25zdCBkaXI6IDEgfCAtMSA9IHJvYWQuZmxvd0RpciA/PyAocklkeCAlIDIgPT09IDAgPyAxIDogLTEpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSAoaSArIDAuMjUgKyAocklkeCAlIDIpICogMC4xMikgLyBjb3VudDtcbiAgICAgICAgdGhpcy5zdHJlZXRjYXJzLnB1c2goe1xuICAgICAgICAgIGlkOiB0aGlzLm5leHRDYXJJZCsrLFxuICAgICAgICAgIHJvYWRJZDogcm9hZC5pZCxcbiAgICAgICAgICB0OiB0ICUgMSxcbiAgICAgICAgICBkaXIsXG4gICAgICAgICAgYmFzZVNwZWVkOiAwLjA4NSArICgocklkeCArIGkpICUgMykgKiAwLjAxMixcbiAgICAgICAgICBzcGVlZDogMC4wODUsXG4gICAgICAgICAgYm9vc3RUaW1lcjogMCxcbiAgICAgICAgICBzdG9wcGVkOiBmYWxzZSxcbiAgICAgICAgICBicmFraW5nOiBmYWxzZSxcbiAgICAgICAgICBjb2xvcjogU1RSRUVUQ0FSX0NPTE9SU1socklkeCAqIDIgKyBpKSAlIFNUUkVFVENBUl9DT0xPUlMubGVuZ3RoXSxcbiAgICAgICAgICBsZW5ndGg6IDI4LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHNlbGVjdENoYWxsZW5nZShpZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIGlmIChpZCA9PT0gbnVsbCkge1xuICAgICAgdGhpcy5hY3RpdmVDaGFsbGVuZ2VJZCA9IG51bGw7XG4gICAgICB0aGlzLm9uU3RhdGVDaGFuZ2U/LigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBjaCA9IHRoaXMuZGlzdHJpY3QuY2hhbGxlbmdlcy5maW5kKChjKSA9PiBjLmlkID09PSBpZCk7XG4gICAgaWYgKCFjaCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXR1c2VzLmdldChjaC5pZCkgPT09ICdzeW5jZWQnKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVDaGFsbGVuZ2VJZCA9IGNoLmlkO1xuICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgeDogY2guaW50ZXJzZWN0aW9uLngsXG4gICAgICB5OiBjaC5pbnRlcnNlY3Rpb24ueSxcbiAgICAgIHJhZGl1czogMTYsXG4gICAgICBtYXhSYWRpdXM6IDkyLFxuICAgICAgYWxwaGE6IDAuNzUsXG4gICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgIH0pO1xuICAgIHRoaXMub25TdGF0ZUNoYW5nZT8uKCk7XG4gIH1cblxuICBmb2N1c05leHRQZW5kaW5nKCk6IFNpZ25hbENoYWxsZW5nZSB8IG51bGwge1xuICAgIGNvbnN0IGphbW1lZCA9IHRoaXMuZGlzdHJpY3QuY2hhbGxlbmdlcy5maW5kKChjKSA9PiB0aGlzLnN0YXR1c2VzLmdldChjLmlkKSA9PT0gJ2phbW1lZCcpO1xuICAgIGlmIChqYW1tZWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0Q2hhbGxlbmdlKGphbW1lZC5pZCk7XG4gICAgICByZXR1cm4gamFtbWVkO1xuICAgIH1cbiAgICBjb25zdCBwZW5kaW5nID0gdGhpcy5kaXN0cmljdC5jaGFsbGVuZ2VzLmZpbmQoKGMpID0+IHRoaXMuc3RhdHVzZXMuZ2V0KGMuaWQpID09PSAncGVuZGluZycpO1xuICAgIGlmIChwZW5kaW5nKSB7XG4gICAgICB0aGlzLnNlbGVjdENoYWxsZW5nZShwZW5kaW5nLmlkKTtcbiAgICAgIHJldHVybiBwZW5kaW5nO1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIGhhc0FueUphbSgpOiBib29sZWFuIHtcbiAgICBmb3IgKGNvbnN0IHN0YXR1cyBvZiB0aGlzLnN0YXR1c2VzLnZhbHVlcygpKSB7XG4gICAgICBpZiAoc3RhdHVzID09PSAnamFtbWVkJykgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIGNsZWFySmFtKGNoYWxsZW5nZUlkPzogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSBjaGFsbGVuZ2VJZCA/PyB0aGlzLmFjdGl2ZUNoYWxsZW5nZUlkO1xuICAgIGlmICghaWQpIHJldHVybjtcbiAgICBpZiAodGhpcy5zdGF0dXNlcy5nZXQoaWQpID09PSAnamFtbWVkJykge1xuICAgICAgdGhpcy5zdGF0dXNlcy5zZXQoaWQsICdwZW5kaW5nJyk7XG4gICAgICB0aGlzLmxhc3RKYW1SZWFzb24gPSAnJztcbiAgICAgIGNvbnN0IGNoID0gdGhpcy5kaXN0cmljdC5jaGFsbGVuZ2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGlkKTtcbiAgICAgIGlmIChjaCkge1xuICAgICAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgICAgICB4OiBjaC5pbnRlcnNlY3Rpb24ueCxcbiAgICAgICAgICB5OiBjaC5pbnRlcnNlY3Rpb24ueSxcbiAgICAgICAgICByYWRpdXM6IDE4LFxuICAgICAgICAgIG1heFJhZGl1czogOTYsXG4gICAgICAgICAgYWxwaGE6IDAuOCxcbiAgICAgICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMub25TdGF0ZUNoYW5nZT8uKCk7XG4gICAgfVxuICB9XG5cbiAgc3VibWl0Q2FsaWJyYXRpb24ocnVsZTogQW5nbGVSdWxlSWQsIHZhbHVlOiBudW1iZXIpOiBDYWxpYnJhdGlvblJlc3VsdCB7XG4gICAgY29uc3QgY2ggPSB0aGlzLmFjdGl2ZUNoYWxsZW5nZTtcbiAgICBpZiAoIWNoKSB7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogJ1NlbGVjdCBhbiBpbnRlcnNlY3Rpb24gc2lnbmFsIGZpcnN0LicsIGRpc3RyaWN0Q2xlYXJlZDogZmFsc2UsIHBvaW50c0F3YXJkZWQ6IDAgfTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdHVzZXMuZ2V0KGNoLmlkKSA9PT0gJ2phbW1lZCcpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgcmVhc29uOiAnQ2xlYXIgdGhlIEdyaWRsb2NrIEphbSBmaXJzdCBiZWZvcmUgcmUtY2FsaWJyYXRpbmcuJyxcbiAgICAgICAgZGlzdHJpY3RDbGVhcmVkOiBmYWxzZSxcbiAgICAgICAgcG9pbnRzQXdhcmRlZDogMCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgdGhpcy5hdHRlbXB0cyArPSAxO1xuICAgIGNvbnN0IHJ1bGVPayA9IHJ1bGUgPT09IGNoLmNvcnJlY3RSdWxlO1xuICAgIGNvbnN0IHZhbE9rID0gTWF0aC5yb3VuZCh2YWx1ZSkgPT09IGNoLmNvcnJlY3RWYWx1ZTtcblxuICAgIGlmIChydWxlT2sgJiYgdmFsT2spIHtcbiAgICAgIHRoaXMuc3RhdHVzZXMuc2V0KGNoLmlkLCAnc3luY2VkJyk7XG4gICAgICB0aGlzLmNvcnJlY3RDb3VudCArPSAxO1xuICAgICAgY29uc3QgcHRzID0gMTUwICogdGhpcy5jb21ibztcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgdGhpcy5jb21ibyArPSAxO1xuICAgICAgdGhpcy5tYXhDb21ibyA9IE1hdGgubWF4KHRoaXMubWF4Q29tYm8sIHRoaXMuY29tYm8pO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnByb2dyZXNzLmJlc3RTY29yZSkge1xuICAgICAgICB0aGlzLnByb2dyZXNzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB9XG5cbiAgICAgIC8vIExhdW5jaCBHcmVlbi1XYXZlIGNvcnJpZG9yIGJ1cnN0IVxuICAgICAgdGhpcy5wdWxzZXMucHVzaChcbiAgICAgICAge1xuICAgICAgICAgIHg6IGNoLmludGVyc2VjdGlvbi54LFxuICAgICAgICAgIHk6IGNoLmludGVyc2VjdGlvbi55LFxuICAgICAgICAgIHJhZGl1czogMTQsXG4gICAgICAgICAgbWF4UmFkaXVzOiAxOTAsXG4gICAgICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICAgICAgY29sb3I6ICcjMTBiOTgxJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHg6IGNoLmludGVyc2VjdGlvbi54LFxuICAgICAgICAgIHk6IGNoLmludGVyc2VjdGlvbi55LFxuICAgICAgICAgIHJhZGl1czogOCxcbiAgICAgICAgICBtYXhSYWRpdXM6IDEyMCxcbiAgICAgICAgICBhbHBoYTogMC44NSxcbiAgICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICB9XG4gICAgICApO1xuXG4gICAgICB0aGlzLmNhbGxvdXRzLnB1c2goe1xuICAgICAgICB4OiBjaC5pbnRlcnNlY3Rpb24ueCxcbiAgICAgICAgeTogY2guaW50ZXJzZWN0aW9uLnkgLSAzNCxcbiAgICAgICAgdnk6IC0zOCxcbiAgICAgICAgdGV4dDogYEdSRUVOIFdBVkUgKyR7cHRzfWAsXG4gICAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjUsXG4gICAgICB9KTtcblxuICAgICAgLy8gU3BlZWQgYm9vc3QgYWxsIHN0cmVldGNhcnMgZm9yIGEgc25hcHB5IGdyZWVuLXdhdmUgY29ycmlkb3IgZmVlbFxuICAgICAgZm9yIChjb25zdCBjYXIgb2YgdGhpcy5zdHJlZXRjYXJzKSB7XG4gICAgICAgIGNhci5ib29zdFRpbWVyID0gMi42O1xuICAgICAgICBjYXIuc3RvcHBlZCA9IGZhbHNlO1xuICAgICAgICBjYXIuYnJha2luZyA9IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBhbGxTeW5jZWQgPSB0aGlzLmRpc3RyaWN0LmNoYWxsZW5nZXMuZXZlcnkoKGMpID0+IHRoaXMuc3RhdHVzZXMuZ2V0KGMuaWQpID09PSAnc3luY2VkJyk7XG4gICAgICBpZiAoYWxsU3luY2VkKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlQ2hhbGxlbmdlSWQgPSBudWxsO1xuICAgICAgICBpZiAoIXRoaXMucHJvZ3Jlc3MuY2xlYXJlZERpc3RyaWN0cy5pbmNsdWRlcyh0aGlzLmRpc3RyaWN0SW5kZXgpKSB7XG4gICAgICAgICAgdGhpcy5wcm9ncmVzcy5jbGVhcmVkRGlzdHJpY3RzLnB1c2godGhpcy5kaXN0cmljdEluZGV4KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5kaXN0cmljdEluZGV4ICsgMSA8IERJU1RSSUNUUy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLnByb2dyZXNzLnVubG9ja2VkRGlzdHJpY3QgPSBNYXRoLm1heCh0aGlzLnByb2dyZXNzLnVubG9ja2VkRGlzdHJpY3QsIHRoaXMuZGlzdHJpY3RJbmRleCArIDEpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZGlzdHJpY3RDbGVhckRlbGF5ID0gMS4wNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IG5leHRQZW5kaW5nID0gdGhpcy5kaXN0cmljdC5jaGFsbGVuZ2VzLmZpbmQoKGMpID0+IHRoaXMuc3RhdHVzZXMuZ2V0KGMuaWQpID09PSAncGVuZGluZycpO1xuICAgICAgICB0aGlzLmFjdGl2ZUNoYWxsZW5nZUlkID0gbmV4dFBlbmRpbmc/LmlkID8/IG51bGw7XG4gICAgICB9XG5cbiAgICAgIHRoaXMub25TdGF0ZUNoYW5nZT8uKCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogdHJ1ZSxcbiAgICAgICAgcmVhc29uOiBgJHtjaC5jb2RlfSBzeW5jaHJvbml6ZWQhIEdyZWVuLVdhdmUgQ29ycmlkb3Igb3BlbiAoKyR7cHRzfSBVcGdyYWRlIFB0cykuYCxcbiAgICAgICAgZGlzdHJpY3RDbGVhcmVkOiBhbGxTeW5jZWQsXG4gICAgICAgIHBvaW50c0F3YXJkZWQ6IHB0cyxcbiAgICAgIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEdyaWRsb2NrIEphbSFcbiAgICAgIHRoaXMuc3RhdHVzZXMuc2V0KGNoLmlkLCAnamFtbWVkJyk7XG4gICAgICB0aGlzLmNvbWJvID0gMTtcbiAgICAgIGxldCBwcmVmaXggPSAnJztcbiAgICAgIGlmICghcnVsZU9rICYmICF2YWxPaykge1xuICAgICAgICBwcmVmaXggPSAnQm90aCB0aGUgYW5nbGUgcnVsZSBhbmQgdmFsdWUgbmVlZCBhZGp1c3RtZW50LiAnO1xuICAgICAgfSBlbHNlIGlmICghcnVsZU9rKSB7XG4gICAgICAgIHByZWZpeCA9ICdWYWx1ZSBpcyByaWdodCwgYnV0IGNoZWNrIHRoZSBhbmdsZSByZWxhdGlvbnNoaXAgdGFnISAnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcHJlZml4ID0gJ0FuZ2xlIHJ1bGUgaXMgcmlnaHQsIGJ1dCBjaGVjayB0aGUgYXJpdGhtZXRpYyEgJztcbiAgICAgIH1cbiAgICAgIHRoaXMubGFzdEphbVJlYXNvbiA9IHByZWZpeCArIGNoLmphbUhpbnQ7XG5cbiAgICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgICB4OiBjaC5pbnRlcnNlY3Rpb24ueCxcbiAgICAgICAgeTogY2guaW50ZXJzZWN0aW9uLnksXG4gICAgICAgIHJhZGl1czogMTYsXG4gICAgICAgIG1heFJhZGl1czogMTUwLFxuICAgICAgICBhbHBoYTogMC45NSxcbiAgICAgICAgY29sb3I6ICcjZjQzZjVlJyxcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmNhbGxvdXRzLnB1c2goe1xuICAgICAgICB4OiBjaC5pbnRlcnNlY3Rpb24ueCxcbiAgICAgICAgeTogY2guaW50ZXJzZWN0aW9uLnkgLSAzNCxcbiAgICAgICAgdnk6IC0yNixcbiAgICAgICAgdGV4dDogJ0dSSURMT0NLIEpBTSEnLFxuICAgICAgICBjb2xvcjogJyNmYjcxODUnLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS42LFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMub25TdGF0ZUNoYW5nZT8uKCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogZmFsc2UsXG4gICAgICAgIHJlYXNvbjogdGhpcy5sYXN0SmFtUmVhc29uLFxuICAgICAgICBkaXN0cmljdENsZWFyZWQ6IGZhbHNlLFxuICAgICAgICBwb2ludHNBd2FyZGVkOiAwLFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICBnZXQgYWNjdXJhY3lQZXJjZW50KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuYXR0ZW1wdHMgPT09IDApIHJldHVybiAxMDA7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoKHRoaXMuY29ycmVjdENvdW50IC8gdGhpcy5hdHRlbXB0cykgKiAxMDApO1xuICB9XG5cbiAgZ2V0IHN5bmNlZENvdW50KCk6IG51bWJlciB7XG4gICAgbGV0IG4gPSAwO1xuICAgIGZvciAoY29uc3Qgc3Qgb2YgdGhpcy5zdGF0dXNlcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKHN0ID09PSAnc3luY2VkJykgbiArPSAxO1xuICAgIH1cbiAgICByZXR1cm4gbjtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Um9hZEJ5SWQoaWQ6IHN0cmluZyk6IFJvYWREZWYgfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0aGlzLmRpc3RyaWN0LnJvYWRzLmZpbmQoKHIpID0+IHIuaWQgPT09IGlkKTtcbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gY2xhbXBlZER0O1xuXG4gICAgaWYgKHRoaXMuZGlzdHJpY3RDbGVhckRlbGF5ID4gMCkge1xuICAgICAgdGhpcy5kaXN0cmljdENsZWFyRGVsYXkgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuZGlzdHJpY3RDbGVhckRlbGF5IDw9IDApIHtcbiAgICAgICAgdGhpcy5kaXN0cmljdENsZWFyRGVsYXkgPSAtMTtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZGlzdHJpY3RfY29tcGxldGUnO1xuICAgICAgICB0aGlzLm9uRGlzdHJpY3RDbGVhcmVkPy4oKTtcbiAgICAgICAgdGhpcy5vblN0YXRlQ2hhbmdlPy4oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcHVsc2VzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHVsc2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wdWxzZXNbaV07XG4gICAgICBwLnJhZGl1cyArPSAocC5tYXhSYWRpdXMgLSBwLnJhZGl1cykgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA0LjIpICsgY2xhbXBlZER0ICogNTU7XG4gICAgICBwLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAucmFkaXVzIC8gcC5tYXhSYWRpdXMpO1xuICAgICAgaWYgKHAucmFkaXVzID49IHAubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRpbmcgY2FsbG91dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYWxsb3V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2FsbG91dHNbaV07XG4gICAgICBjLmxpZmUgKz0gY2xhbXBlZER0O1xuICAgICAgYy55ICs9IGMudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBjLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIGMubGlmZSAvIGMubWF4TGlmZSk7XG4gICAgICBpZiAoYy5saWZlID49IGMubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmNhbGxvdXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3RyZWV0Y2Fyc1xuICAgIGNvbnN0IGNoYWxsZW5nZXMgPSB0aGlzLmRpc3RyaWN0LmNoYWxsZW5nZXM7XG4gICAgZm9yIChjb25zdCBjYXIgb2YgdGhpcy5zdHJlZXRjYXJzKSB7XG4gICAgICBjb25zdCByb2FkID0gdGhpcy5nZXRSb2FkQnlJZChjYXIucm9hZElkKTtcbiAgICAgIGlmICghcm9hZCkgY29udGludWU7XG5cbiAgICAgIGlmIChjYXIuYm9vc3RUaW1lciA+IDApIHtcbiAgICAgICAgY2FyLmJvb3N0VGltZXIgPSBNYXRoLm1heCgwLCBjYXIuYm9vc3RUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGN4ID0gcm9hZC5wMS54ICsgKHJvYWQucDIueCAtIHJvYWQucDEueCkgKiBjYXIudDtcbiAgICAgIGNvbnN0IGN5ID0gcm9hZC5wMS55ICsgKHJvYWQucDIueSAtIHJvYWQucDEueSkgKiBjYXIudDtcbiAgICAgIGNvbnN0IGR4ID0gKHJvYWQucDIueCAtIHJvYWQucDEueCkgKiBjYXIuZGlyO1xuICAgICAgY29uc3QgZHkgPSAocm9hZC5wMi55IC0gcm9hZC5wMS55KSAqIGNhci5kaXI7XG4gICAgICBjb25zdCByb2FkTGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICBjb25zdCB1eCA9IGR4IC8gcm9hZExlbjtcbiAgICAgIGNvbnN0IHV5ID0gZHkgLyByb2FkTGVuO1xuXG4gICAgICAvLyBDaGVjayBpZiBhcHByb2FjaGluZyBhIGphbW1lZCBvciBwZW5kaW5nIGludGVyc2VjdGlvblxuICAgICAgbGV0IHNob3VsZFN0b3AgPSBmYWxzZTtcbiAgICAgIGxldCBzaG91bGRTbG93ID0gZmFsc2U7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGZvciAoY29uc3QgY2ggb2YgY2hhbGxlbmdlcykge1xuICAgICAgICAgIGNvbnN0IHN0ID0gdGhpcy5zdGF0dXNlcy5nZXQoY2guaWQpO1xuICAgICAgICAgIGlmIChzdCA9PT0gJ3N5bmNlZCcpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IHZ4ID0gY2guaW50ZXJzZWN0aW9uLnggLSBjeDtcbiAgICAgICAgICBjb25zdCB2eSA9IGNoLmludGVyc2VjdGlvbi55IC0gY3k7XG4gICAgICAgICAgY29uc3QgZm9yd2FyZERpc3QgPSB2eCAqIHV4ICsgdnkgKiB1eTtcbiAgICAgICAgICBjb25zdCBwZXJwRGlzdCA9IE1hdGguYWJzKC12eCAqIHV5ICsgdnkgKiB1eCk7XG4gICAgICAgICAgaWYgKHBlcnBEaXN0IDwgMjYpIHtcbiAgICAgICAgICAgIGlmIChzdCA9PT0gJ2phbW1lZCcgJiYgZm9yd2FyZERpc3QgPiAyMiAmJiBmb3J3YXJkRGlzdCA8IDEyMCkge1xuICAgICAgICAgICAgICBzaG91bGRTdG9wID0gdHJ1ZTtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoc3QgPT09ICdwZW5kaW5nJyAmJiBmb3J3YXJkRGlzdCA+IDI2ICYmIGZvcndhcmREaXN0IDwgODIpIHtcbiAgICAgICAgICAgICAgc2hvdWxkU2xvdyA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEFsc28gYXZvaWQgb3ZlcmxhcHBpbmcgYW5vdGhlciBzdHJlZXRjYXIgb24gdGhlIHNhbWUgcm9hZCBhaGVhZFxuICAgICAgZm9yIChjb25zdCBvdGhlciBvZiB0aGlzLnN0cmVldGNhcnMpIHtcbiAgICAgICAgaWYgKG90aGVyLmlkID09PSBjYXIuaWQgfHwgb3RoZXIucm9hZElkICE9PSBjYXIucm9hZElkIHx8IG90aGVyLmRpciAhPT0gY2FyLmRpcikgY29udGludWU7XG4gICAgICAgIGxldCBkaWZmID0gKG90aGVyLnQgLSBjYXIudCkgKiBjYXIuZGlyO1xuICAgICAgICBpZiAoZGlmZiA8IDApIGRpZmYgKz0gMTtcbiAgICAgICAgaWYgKGRpZmYgPiAwLjAwMSAmJiBkaWZmIDwgMC4wOSkge1xuICAgICAgICAgIHNob3VsZFN0b3AgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNhci5zdG9wcGVkID0gc2hvdWxkU3RvcDtcbiAgICAgIGNhci5icmFraW5nID0gc2hvdWxkU3RvcCB8fCBzaG91bGRTbG93O1xuXG4gICAgICBjb25zdCB0YXJnZXRTcGVlZCA9IHNob3VsZFN0b3BcbiAgICAgICAgPyAwXG4gICAgICAgIDogc2hvdWxkU2xvd1xuICAgICAgICAgID8gY2FyLmJhc2VTcGVlZCAqIDAuMzVcbiAgICAgICAgICA6IGNhci5ib29zdFRpbWVyID4gMFxuICAgICAgICAgICAgPyBjYXIuYmFzZVNwZWVkICogMi4xNVxuICAgICAgICAgICAgOiBjYXIuYmFzZVNwZWVkO1xuXG4gICAgICBjYXIuc3BlZWQgKz0gKHRhcmdldFNwZWVkIC0gY2FyLnNwZWVkKSAqIE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDYuNSk7XG4gICAgICBjYXIudCArPSBjYXIuc3BlZWQgKiBjYXIuZGlyICogY2xhbXBlZER0O1xuICAgICAgaWYgKGNhci50ID4gMSkgY2FyLnQgLT0gMTtcbiAgICAgIGlmIChjYXIudCA8IDApIGNhci50ICs9IDE7XG4gICAgfVxuICB9XG5cbiAgZ2V0UHVibGljU3RhdGUoKTogUHVibGljR2FtZVN0YXRlIHtcbiAgICBjb25zdCBqYW1tZWQ6IHN0cmluZ1tdID0gW107XG4gICAgZm9yIChjb25zdCBbaWQsIHN0XSBvZiB0aGlzLnN0YXR1c2VzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKHN0ID09PSAnamFtbWVkJykgamFtbWVkLnB1c2goaWQpO1xuICAgIH1cbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmFjdGl2ZUNoYWxsZW5nZTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBjb21ibzogdGhpcy5jb21ibyxcbiAgICAgIG1heENvbWJvOiB0aGlzLm1heENvbWJvLFxuICAgICAgZGlzdHJpY3RJbmRleDogdGhpcy5kaXN0cmljdEluZGV4LFxuICAgICAgZGlzdHJpY3ROYW1lOiB0aGlzLmRpc3RyaWN0Lm5hbWUsXG4gICAgICBzeW5jZWRDb3VudDogdGhpcy5zeW5jZWRDb3VudCxcbiAgICAgIHRvdGFsU2lnbmFsczogdGhpcy5kaXN0cmljdC5jaGFsbGVuZ2VzLmxlbmd0aCxcbiAgICAgIGFjdGl2ZUNoYWxsZW5nZUlkOiB0aGlzLmFjdGl2ZUNoYWxsZW5nZUlkLFxuICAgICAgamFtbWVkU2lnbmFsczogamFtbWVkLFxuICAgICAgcGxheWVyOiBhY3RpdmVcbiAgICAgICAgPyB7IHg6IE1hdGgucm91bmQoYWN0aXZlLmludGVyc2VjdGlvbi54KSwgeTogTWF0aC5yb3VuZChhY3RpdmUuaW50ZXJzZWN0aW9uLnkpIH1cbiAgICAgICAgOiB7IHg6IDYwMCwgeTogMzUwIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEFOR0xFX1JVTEVTLCBESVNUUklDVFMgfSBmcm9tICcuL2Rpc3RyaWN0cyc7XG5pbXBvcnQgdHlwZSB7IENpdHlBdWRpbyB9IGZyb20gJy4vc2Z4JztcbmltcG9ydCB0eXBlIHsgQ2l0eVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBBbmdsZVJ1bGVJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgQ2l0eVVJIHtcbiAgcHJpdmF0ZSBzaW06IENpdHlTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBDaXR5QXVkaW87XG4gIHByaXZhdGUgb25TYXZlUHJvZ3Jlc3M6ICgpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBib3R0b21BcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1hcmVhJykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGd1aWRlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdndWlkZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGNvbXBsZXRlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXN0cmljdC1jb21wbGV0ZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHRvYXN0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpITtcblxuICBwcml2YXRlIGh1ZERpc3RyaWN0Q29kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGlzdHJpY3QtY29kZScpITtcbiAgcHJpdmF0ZSBodWREaXN0cmljdE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRpc3RyaWN0LW5hbWUnKSE7XG4gIHByaXZhdGUgZGlzdHJpY3RUYWJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rpc3RyaWN0LXRhYnMnKSE7XG4gIHByaXZhdGUgaHVkU2lnbmFscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2lnbmFscycpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkQ29tYm8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbWJvJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGlkbGVIaW50QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2lkbGUtaGludC1iYXInKSE7XG4gIHByaXZhdGUgY2FsaWJyYXRpb25Eb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbGlicmF0aW9uLWRvY2snKSE7XG4gIHByaXZhdGUgZG9ja1NpZ25hbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvY2stc2lnbmFsLXRpdGxlJykhO1xuICBwcml2YXRlIGRvY2tQcm9tcHRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvY2stcHJvbXB0LXRleHQnKSE7XG4gIHByaXZhdGUgZG9ja0NhbGlicmF0ZUNvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvY2stY2FsaWJyYXRlLWNvbnRyb2xzJykhO1xuICBwcml2YXRlIGRvY2tKYW1Db250cm9scyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb2NrLWphbS1jb250cm9scycpITtcbiAgcHJpdmF0ZSBqYW1SZWFzb25UZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2phbS1yZWFzb24tdGV4dCcpITtcbiAgcHJpdmF0ZSBydWxlQ2hvaWNlc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bGUtY2hvaWNlcycpITtcbiAgcHJpdmF0ZSB2YWx1ZUNob2ljZXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWx1ZS1jaG9pY2VzJykhO1xuICBwcml2YXRlIHZhbFN0ZXBMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtc3RlcC1sYWJlbCcpITtcbiAgcHJpdmF0ZSBtYW51YWxWYWxJbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYW51YWwtdmFsLWlucHV0JykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICBwcml2YXRlIGNvbXBsZXRlRXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1leWVicm93JykhO1xuICBwcml2YXRlIGNvbXBsZXRlVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29tcGxldGVEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWRlc2MnKSE7XG4gIHByaXZhdGUgY29tcGxldGVTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1zY29yZScpITtcbiAgcHJpdmF0ZSBjb21wbGV0ZUNvbWJvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWNvbWJvJykhO1xuICBwcml2YXRlIGNvbXBsZXRlQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtYWNjdXJhY3knKSE7XG4gIHByaXZhdGUgYnRuTmV4dERpc3RyaWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWRpc3RyaWN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZFJ1bGU6IEFuZ2xlUnVsZUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWRWYWx1ZTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFJlbmRlcmVkQ2hhbGxlbmdlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogQ2l0eVNpbXVsYXRpb24sIGF1ZGlvOiBDaXR5QXVkaW8sIG9uU2F2ZVByb2dyZXNzOiAoKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25TYXZlUHJvZ3Jlc3MgPSBvblNhdmVQcm9ncmVzcztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN5bmMoKTtcbiAgfVxuXG4gIGdldCBpc0RvY2tWaXNpYmxlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnNpbS5hY3RpdmVDaGFsbGVuZ2UgIT09IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKSE7XG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0UGxheSgwKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ3VpZGUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5ndWlkZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZ3VpZGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ndWlkZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmd1aWRlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZ3VpZGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5ndWlkZU92ZXJsYXkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5ndWlkZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXNpZ25hbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgdGhpcy5zaW0uZm9jdXNOZXh0UGVuZGluZygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1kb2NrJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnNlbGVjdENoYWxsZW5nZShudWxsKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VibWl0LXNpZ25hbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlU3VibWl0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1hbnVhbFZhbElucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgcGFyc2VkID0gTnVtYmVyKHRoaXMubWFudWFsVmFsSW5wdXQudmFsdWUpO1xuICAgICAgaWYgKHRoaXMubWFudWFsVmFsSW5wdXQudmFsdWUudHJpbSgpICE9PSAnJyAmJiBOdW1iZXIuaXNGaW5pdGUocGFyc2VkKSkge1xuICAgICAgICB0aGlzLnNlbGVjdGVkVmFsdWUgPSBwYXJzZWQ7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0U2VsZWN0ZWRWYWx1ZUJ1dHRvbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubWFudWFsVmFsSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmhhbmRsZVN1Ym1pdCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhci1qYW0nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGVhckphbSgpO1xuICAgICAgdGhpcy5zaW0uY2xlYXJKYW0oKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdJbnRlcnNlY3Rpb24gY2xlYXJlZCEgUmUtY2FsaWJyYXRlIHRoZSBhbmdsZSBsYXcgYW5kIHZhbHVlLicsICdpbmZvJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHREaXN0cmljdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgY29uc3QgbmV4dElkeCA9XG4gICAgICAgIHRoaXMuc2ltLmRpc3RyaWN0SW5kZXggKyAxIDwgRElTVFJJQ1RTLmxlbmd0aCA/IHRoaXMuc2ltLmRpc3RyaWN0SW5kZXggKyAxIDogMDtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0UGxheShuZXh0SWR4KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5LWRpc3RyaWN0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0UGxheSh0aGlzLnNpbS5kaXN0cmljdEluZGV4KTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKCF0aGlzLmd1aWRlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5ndWlkZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnNpbS5hY3RpdmVDaGFsbGVuZ2VJZCkge1xuICAgICAgICAgIHRoaXMuc2ltLnNlbGVjdENoYWxsZW5nZShudWxsKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ1RhYicgJiYgdGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICAgICAgdGhpcy5zaW0uZm9jdXNOZXh0UGVuZGluZygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdWJtaXQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmICghdGhpcy5zZWxlY3RlZFJ1bGUpIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdTdGVwIDE6IFNlbGVjdCB0aGUgbWF0Y2hpbmcgYW5nbGUgcnVsZSBmaXJzdC4nLCAnaW5mbycpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcmF3VHlwZWQgPSB0aGlzLm1hbnVhbFZhbElucHV0LnZhbHVlLnRyaW0oKTtcbiAgICBjb25zdCBmaW5hbFZhbCA9IHJhd1R5cGVkICE9PSAnJyA/IE51bWJlcihyYXdUeXBlZCkgOiB0aGlzLnNlbGVjdGVkVmFsdWU7XG4gICAgaWYgKGZpbmFsVmFsID09PSBudWxsIHx8ICFOdW1iZXIuaXNGaW5pdGUoZmluYWxWYWwpKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnU3RlcCAyOiBDaG9vc2Ugb3IgdHlwZSB0aGUgYW5nbGUgLyB4IHZhbHVlLicsICdpbmZvJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHJlcyA9IHRoaXMuc2ltLnN1Ym1pdENhbGlicmF0aW9uKHRoaXMuc2VsZWN0ZWRSdWxlLCBmaW5hbFZhbCk7XG4gICAgaWYgKHJlcy5vaykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5R3JlZW5XYXZlKCk7XG4gICAgICB0aGlzLnNob3dUb2FzdChyZXMucmVhc29uLCAnc3VjY2VzcycpO1xuICAgICAgdGhpcy5vblNhdmVQcm9ncmVzcygpO1xuICAgICAgaWYgKHJlcy5kaXN0cmljdENsZWFyZWQpIHtcbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlEaXN0cmljdFVubG9jaygpLCAzNTApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHcmlkbG9jaygpO1xuICAgICAgdGhpcy5zaG93VG9hc3QocmVzLnJlYXNvbiwgJ2Vycm9yJyk7XG4gICAgfVxuICB9XG5cbiAgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywga2luZDogJ3N1Y2Nlc3MnIHwgJ2Vycm9yJyB8ICdpbmZvJyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RCYW5uZXIudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NOYW1lID0gYHZpc2libGUgJHtraW5kfWA7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9LCBraW5kID09PSAnZXJyb3InID8gNDgwMCA6IDMyMDApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gIH1cblxuICBzeW5jKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMuc2ltLnNjcmVlbjtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5ib3R0b21BcmVhLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmNvbXBsZXRlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdkaXN0cmljdF9jb21wbGV0ZScpO1xuXG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG5cbiAgICBjb25zdCBkID0gdGhpcy5zaW0uZGlzdHJpY3Q7XG4gICAgdGhpcy5odWREaXN0cmljdENvZGUudGV4dENvbnRlbnQgPSBkLmNvZGU7XG4gICAgdGhpcy5odWREaXN0cmljdE5hbWUudGV4dENvbnRlbnQgPSBkLm5hbWU7XG4gICAgdGhpcy5odWRTaWduYWxzLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uc3luY2VkQ291bnR9IC8gJHtkLmNoYWxsZW5nZXMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLnNjb3JlfWA7XG4gICAgdGhpcy5odWRDb21iby50ZXh0Q29udGVudCA9IGBcdTAwRDcke3RoaXMuc2ltLmNvbWJvfWA7XG5cbiAgICAvLyBSZW5kZXIgRGlzdHJpY3QgVGFic1xuICAgIHRoaXMuZGlzdHJpY3RUYWJzLmlubmVySFRNTCA9ICcnO1xuICAgIERJU1RSSUNUUy5mb3JFYWNoKChkaXN0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnZGlzdHJpY3QtdGFiJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGBEJHtpZHggKyAxfWA7XG4gICAgICBidG4udGl0bGUgPSBkaXN0Lm5hbWU7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGlkeCA8PSB0aGlzLnNpbS5wcm9ncmVzcy51bmxvY2tlZERpc3RyaWN0IHx8IHRoaXMuc2ltLnByb2dyZXNzLmNsZWFyZWREaXN0cmljdHMuaW5jbHVkZXMoaWR4KTtcbiAgICAgIGlmIChpZHggPT09IHRoaXMuc2ltLmRpc3RyaWN0SW5kZXgpIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIGlmICh0aGlzLnNpbS5wcm9ncmVzcy5jbGVhcmVkRGlzdHJpY3RzLmluY2x1ZGVzKGlkeCkpIGJ0bi5jbGFzc0xpc3QuYWRkKCdjbGVhcmVkJyk7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdW5sb2NrZWQ7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zaW0uc3RhcnRQbGF5KGlkeCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZGlzdHJpY3RUYWJzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICAvLyBEaXN0cmljdCBDb21wbGV0ZSBtb2RhbCBzdGF0c1xuICAgIGlmIChzY3JlZW4gPT09ICdkaXN0cmljdF9jb21wbGV0ZScpIHtcbiAgICAgIGNvbnN0IGlzRmluYWwgPSB0aGlzLnNpbS5kaXN0cmljdEluZGV4ID49IERJU1RSSUNUUy5sZW5ndGggLSAxO1xuICAgICAgdGhpcy5jb21wbGV0ZUV5ZWJyb3cudGV4dENvbnRlbnQgPSBpc0ZpbmFsID8gJ0FMTCBESVNUUklDVFMgU1lOQ0hST05JWkVEJyA6ICdHUkVFTi1XQVZFIENPUlJJRE9SIE9QRU4nO1xuICAgICAgdGhpcy5jb21wbGV0ZVRpdGxlLnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdDaXR5IE1hc3RlciBFbmdpbmVlciEnIDogYCR7ZC5uYW1lfSBDbGVhcmVkIWA7XG4gICAgICB0aGlzLmNvbXBsZXRlRGVzYy50ZXh0Q29udGVudCA9IGlzRmluYWxcbiAgICAgICAgPyAnWW91IHN5bmNocm9uaXplZCBldmVyeSBwYXJhbGxlbCBib3VsZXZhcmQsIGRpYWdvbmFsIHRyYW5zdmVyc2FsLCBhbmQgdHJpYW5nbGUgY3Jvc3NpbmcgYWNyb3NzIHRoZSBlbnRpcmUgY2l0eSBncmlkLidcbiAgICAgICAgOiAnQWxsIGludGVyc2VjdGlvbiBzaWduYWxzIGFyZSBsb2NrZWQgaW4gaGFybW9ueSBhbmQgc3RyZWV0Y2FycyBhcmUgZmxvd2luZyBzbW9vdGhseSBhdCBib29zdCBzcGVlZC4nO1xuICAgICAgdGhpcy5jb21wbGV0ZVNjb3JlLnRleHRDb250ZW50ID0gYCR7dGhpcy5zaW0uc2NvcmV9YDtcbiAgICAgIHRoaXMuY29tcGxldGVDb21iby50ZXh0Q29udGVudCA9IGBcdTAwRDcke3RoaXMuc2ltLm1heENvbWJvfWA7XG4gICAgICB0aGlzLmNvbXBsZXRlQWNjdXJhY3kudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS5hY2N1cmFjeVBlcmNlbnR9JWA7XG4gICAgICB0aGlzLmJ0bk5leHREaXN0cmljdC50ZXh0Q29udGVudCA9IGlzRmluYWwgPyAnUGxheSBGcm9tIERpc3RyaWN0IDEnIDogYEVudGVyICR7RElTVFJJQ1RTW3RoaXMuc2ltLmRpc3RyaWN0SW5kZXggKyAxXS5uYW1lfWA7XG4gICAgfVxuXG4gICAgLy8gQ2FsaWJyYXRpb24gRG9ja1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc2ltLmFjdGl2ZUNoYWxsZW5nZTtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgIWFjdGl2ZSkge1xuICAgICAgdGhpcy5jYWxpYnJhdGlvbkRvY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmlkbGVIaW50QmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ3BsYXlpbmcnKTtcbiAgICAgIHRoaXMubGFzdFJlbmRlcmVkQ2hhbGxlbmdlSWQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuaWRsZUhpbnRCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYWxpYnJhdGlvbkRvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBzdGF0dXMgPSB0aGlzLnNpbS5zdGF0dXNlcy5nZXQoYWN0aXZlLmlkKSA/PyAncGVuZGluZyc7XG4gICAgY29uc3QgaXNKYW1tZWQgPSBzdGF0dXMgPT09ICdqYW1tZWQnO1xuICAgIHRoaXMuY2FsaWJyYXRpb25Eb2NrLmNsYXNzTGlzdC50b2dnbGUoJ2phbW1lZCcsIGlzSmFtbWVkKTtcbiAgICB0aGlzLmRvY2tDYWxpYnJhdGVDb250cm9scy5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc0phbW1lZCk7XG4gICAgdGhpcy5kb2NrSmFtQ29udHJvbHMuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzSmFtbWVkKTtcblxuICAgIHRoaXMuZG9ja1NpZ25hbFRpdGxlLnRleHRDb250ZW50ID0gaXNKYW1tZWRcbiAgICAgID8gYCR7YWN0aXZlLmNvZGV9IFx1MjAxNCBHUklETE9DSyBKQU0gREVURUNURURgXG4gICAgICA6IGAke2FjdGl2ZS5jb2RlfSBcdTIwMTQgSU5URVJTRUNUSU9OIENBTElCUkFUSU9OYDtcbiAgICB0aGlzLmRvY2tQcm9tcHRUZXh0LmlubmVySFRNTCA9IGFjdGl2ZS5wcm9tcHQ7XG4gICAgdGhpcy5qYW1SZWFzb25UZXh0LnRleHRDb250ZW50ID0gdGhpcy5zaW0ubGFzdEphbVJlYXNvbiB8fCBhY3RpdmUuamFtSGludDtcbiAgICB0aGlzLnZhbFN0ZXBMYWJlbC50ZXh0Q29udGVudCA9IGFjdGl2ZS5hbnN3ZXJLaW5kID09PSAneCcgPyAnMi4gU29sdmUgeCcgOiAnMi4gQW5nbGUgXHUwMEIwJztcblxuICAgIGlmICh0aGlzLmxhc3RSZW5kZXJlZENoYWxsZW5nZUlkICE9PSBhY3RpdmUuaWQpIHtcbiAgICAgIHRoaXMubGFzdFJlbmRlcmVkQ2hhbGxlbmdlSWQgPSBhY3RpdmUuaWQ7XG4gICAgICB0aGlzLnNlbGVjdGVkUnVsZSA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkVmFsdWUgPSBudWxsO1xuICAgICAgdGhpcy5tYW51YWxWYWxJbnB1dC52YWx1ZSA9ICcnO1xuICAgICAgdGhpcy5tYW51YWxWYWxJbnB1dC5wbGFjZWhvbGRlciA9IGFjdGl2ZS5hbnN3ZXJLaW5kID09PSAneCcgPyAneCA9JyA6ICdkZWcnO1xuXG4gICAgICAvLyBCdWlsZCBSdWxlIGJ1dHRvbnNcbiAgICAgIHRoaXMucnVsZUNob2ljZXNFbC5pbm5lckhUTUwgPSAnJztcbiAgICAgIGZvciAoY29uc3QgcnVsZUlkIG9mIGFjdGl2ZS5ydWxlQ2hvaWNlcykge1xuICAgICAgICBjb25zdCBtZXRhID0gQU5HTEVfUlVMRVNbcnVsZUlkXTtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAncnVsZS1idG4nO1xuICAgICAgICBidG4uZGF0YXNldC5ydWxlID0gcnVsZUlkO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBtZXRhLmxhYmVsO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkUnVsZSA9IHJ1bGVJZDtcbiAgICAgICAgICB0aGlzLmhpZ2hsaWdodFNlbGVjdGVkUnVsZUJ1dHRvbnMoKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMucnVsZUNob2ljZXNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuXG4gICAgICAvLyBCdWlsZCBWYWx1ZSBxdWljay10YXAgYnV0dG9uc1xuICAgICAgdGhpcy52YWx1ZUNob2ljZXNFbC5pbm5lckhUTUwgPSAnJztcbiAgICAgIGZvciAoY29uc3QgdmFsIG9mIGFjdGl2ZS52YWx1ZUNob2ljZXMpIHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAndmFsLWJ0bic7XG4gICAgICAgIGJ0bi5kYXRhc2V0LnZhbCA9IFN0cmluZyh2YWwpO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBhY3RpdmUuYW5zd2VyS2luZCA9PT0gJ3gnID8gYHggPSAke3ZhbH1gIDogYCR7dmFsfVx1MDBCMGA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRWYWx1ZSA9IHZhbDtcbiAgICAgICAgICB0aGlzLm1hbnVhbFZhbElucHV0LnZhbHVlID0gJyc7XG4gICAgICAgICAgdGhpcy5oaWdobGlnaHRTZWxlY3RlZFZhbHVlQnV0dG9ucygpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy52YWx1ZUNob2ljZXNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGlnaGxpZ2h0U2VsZWN0ZWRSdWxlQnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnJ1bGVDaG9pY2VzRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5ydWxlLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmRhdGFzZXQucnVsZSA9PT0gdGhpcy5zZWxlY3RlZFJ1bGUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHRTZWxlY3RlZFZhbHVlQnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnZhbHVlQ2hvaWNlc0VsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudmFsLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgTnVtYmVyKGJ0bi5kYXRhc2V0LnZhbCkgPT09IHRoaXMuc2VsZWN0ZWRWYWx1ZSk7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ2l0eVJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBDaXR5QXVkaW8gfSBmcm9tICcuL3NmeCc7XG5pbXBvcnQgeyBDaXR5U2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IEFuZ2xlUnVsZUlkLCBHYW1lSGFuZGxlLCBQZXJzaXN0ZWRQcm9ncmVzcyB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQ2l0eVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3RyYW5zdmVyc2FsX2NpdHlfcHJvZ3Jlc3NfdjEnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIE9GTCBmb250cyBzbyBDYW52YXMgMkQgbGFiZWxzIHJlbmRlciBjcmlzcGx5XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBjb25zdCByZW5kZXJlciA9IG5ldyBDaXR5UmVuZGVyZXIoY2FudmFzKTtcbiAgY29uc3Qgc2ltID0gbmV3IENpdHlTaW11bGF0aW9uKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IENpdHlBdWRpbygpO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9ICgpOiB2b2lkID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZTxQZXJzaXN0ZWRQcm9ncmVzcz4oU0FWRV9LRVksIHNpbS5wcm9ncmVzcyk7XG4gIH07XG5cbiAgY29uc3QgdWkgPSBuZXcgQ2l0eVVJKHNpbSwgYXVkaW8sIHBlcnNpc3RQcm9ncmVzcyk7XG5cbiAgc2ltLm9uU3RhdGVDaGFuZ2UgPSAoKSA9PiB1aS5zeW5jKCk7XG4gIHNpbS5vbkRpc3RyaWN0Q2xlYXJlZCA9ICgpID0+IHtcbiAgICBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICB1aS5zeW5jKCk7XG4gIH07XG5cbiAgLy8gTG9hZCBhdWRpbyAmIHNhdmVkIHByb2dyZXNzIGFzeW5jaHJvbm91c2x5IHdpdGhvdXQgYmxvY2tpbmcgZmlyc3QgZnJhbWVcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG4gIHZvaWQgbG9hZFN0YXRlPFBlcnNpc3RlZFByb2dyZXNzPihTQVZFX0tFWSwge1xuICAgIHVubG9ja2VkRGlzdHJpY3Q6IDAsXG4gICAgY2xlYXJlZERpc3RyaWN0czogW10sXG4gICAgYmVzdFNjb3JlOiAwLFxuICB9KS50aGVuKChzYXZlZCkgPT4ge1xuICAgIHNpbS5oeWRyYXRlUHJvZ3Jlc3Moc2F2ZWQpO1xuICB9KTtcblxuICAvLyBSZXNwb25zaXZlIGNhbnZhcyBzaXppbmdcbiAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiByZW5kZXJlci5yZXNpemUoKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgb25SZXNpemUoKTtcblxuICAvLyBEaXJlY3QgQ2FudmFzIHBvaW50ZXIgaW50ZXJhY3Rpb25zIChjbGljayAvIHRhcCBhbmdsZSBhcmNzKVxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHNpbS5ob3ZlcmVkQ2hhbGxlbmdlSWQgPSBudWxsO1xuICAgICAgY2FudmFzLnN0eWxlLmN1cnNvciA9ICdkZWZhdWx0JztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgaGl0ID0gcmVuZGVyZXIuaGl0VGVzdENoYWxsZW5nZShzaW0sIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICBzaW0uaG92ZXJlZENoYWxsZW5nZUlkID0gaGl0Py5pZCA/PyBudWxsO1xuICAgIGNhbnZhcy5zdHlsZS5jdXJzb3IgPSBoaXQgPyAncG9pbnRlcicgOiAnY3Jvc3NoYWlyJztcbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmIChzaW0uc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBoaXQgPSByZW5kZXJlci5oaXRUZXN0Q2hhbGxlbmdlKHNpbSwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIGlmIChoaXQpIHtcbiAgICAgIGF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICAgIHNpbS5zZWxlY3RDaGFsbGVuZ2UoaGl0LmlkKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgaW5zcGVjdGlvbiAmIGF1dG9tYXRlZCBwbGF5dGVzdGluZ1xuICBjb25zdCBnYW1lSGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzaW0uZ2V0UHVibGljU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSwgdWkuaXNEb2NrVmlzaWJsZSk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc2VsZWN0RGlzdHJpY3QoaW5kZXg6IG51bWJlcikge1xuICAgICAgc2ltLnN0YXJ0UGxheShpbmRleCk7XG4gICAgICByZW5kZXJlci5yZW5kZXIoc2ltLCB1aS5pc0RvY2tWaXNpYmxlKTtcbiAgICB9LFxuICAgIHNlbGVjdENoYWxsZW5nZShpZDogc3RyaW5nKSB7XG4gICAgICBzaW0uc2VsZWN0Q2hhbGxlbmdlKGlkKTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0sIHVpLmlzRG9ja1Zpc2libGUpO1xuICAgIH0sXG4gICAgc3VibWl0Q2FsaWJyYXRpb24ocnVsZTogQW5nbGVSdWxlSWQsIHZhbHVlOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHJlcyA9IHNpbS5zdWJtaXRDYWxpYnJhdGlvbihydWxlLCB2YWx1ZSk7XG4gICAgICByZW5kZXJlci5yZW5kZXIoc2ltLCB1aS5pc0RvY2tWaXNpYmxlKTtcbiAgICAgIHJldHVybiByZXMub2s7XG4gICAgfSxcbiAgICBjbGVhckphbShpZDogc3RyaW5nKSB7XG4gICAgICBzaW0uY2xlYXJKYW0oaWQpO1xuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSwgdWkuaXNEb2NrVmlzaWJsZSk7XG4gICAgfSxcbiAgfTtcbiAgd2luZG93LmdhbWUgPSBnYW1lSGFuZGxlO1xuXG4gIC8vIE1haW4gYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGxvb3AgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IChub3cgLSBsYXN0VGltZSkgLyAxMDAwO1xuICAgIGxhc3RUaW1lID0gbm93O1xuICAgIHNpbS5zdGVwKGR0KTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2ltLCB1aS5pc0RvY2tWaXNpYmxlKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FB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Q1AsY0FBTSxXQUFXO0FBQ2pCLFlBQUksZ0JBQWdCLElBQUksRUFBRTtBQUFBLE1BQzVCO0FBQUEsSUFDRixDQUFDO0FBR0QsVUFBTSxhQUF5QjtBQUFBLE1BQzdCLElBQUksUUFBUTtBQUNWLGVBQU8sSUFBSSxlQUFlO0FBQUEsTUFDNUI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEVBQUUsQ0FBQztBQUNqRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQ0EsaUJBQVMsT0FBTyxLQUFLLEdBQUcsYUFBYTtBQUFBLE1BQ3ZDO0FBQUEsTUFDQSxRQUFRO0FBQ04sWUFBSSxTQUFTO0FBQUEsTUFDZjtBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksU0FBUztBQUFBLE1BQ2Y7QUFBQSxNQUNBLGVBQWUsT0FBZTtBQUM1QixZQUFJLFVBQVUsS0FBSztBQUNuQixpQkFBUyxPQUFPLEtBQUssR0FBRyxhQUFhO0FBQUEsTUFDdkM7QUFBQSxNQUNBLGdCQUFnQixJQUFZO0FBQzFCLFlBQUksZ0JBQWdCLEVBQUU7QUFDdEIsaUJBQVMsT0FBTyxLQUFLLEdBQUcsYUFBYTtBQUFBLE1BQ3ZDO0FBQUEsTUFDQSxrQkFBa0IsTUFBbUIsT0FBZTtBQUNsRCxjQUFNLE1BQU0sSUFBSSxrQkFBa0IsTUFBTSxLQUFLO0FBQzdDLGlCQUFTLE9BQU8sS0FBSyxHQUFHLGFBQWE7QUFDckMsZUFBTyxJQUFJO0FBQUEsTUFDYjtBQUFBLE1BQ0EsU0FBUyxJQUFZO0FBQ25CLFlBQUksU0FBUyxFQUFFO0FBQ2YsaUJBQVMsT0FBTyxLQUFLLEdBQUcsYUFBYTtBQUFBLE1BQ3ZDO0FBQUEsSUFDRjtBQUNBLFdBQU8sT0FBTztBQUdkLFFBQUksV0FBVyxZQUFZLElBQUk7QUFDL0IsVUFBTSxPQUFPLENBQUMsUUFBZ0I7QUFDNUIsWUFBTSxNQUFNLE1BQU0sWUFBWTtBQUM5QixpQkFBVztBQUNYLFVBQUksS0FBSyxFQUFFO0FBQ1gsZUFBUyxPQUFPLEtBQUssR0FBRyxhQUFhO0FBQ3JDLDRCQUFzQixJQUFJO0FBQUEsSUFDNUI7QUFDQSwwQkFBc0IsSUFBSTtBQUFBLEVBQzVCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJkZWdUb1JhZCJdCn0K
