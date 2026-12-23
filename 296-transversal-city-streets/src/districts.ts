import type { AngleRuleId, AngleRuleMeta, DistrictDef } from './types';

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 700;

export const ANGLE_RULES: Record<AngleRuleId, AngleRuleMeta> = {
  corresponding: {
    id: 'corresponding',
    label: 'Corresponding (=)',
    shortLabel: 'Corresponding',
    relationTag: 'Congruent',
    explanation: 'Corresponding angles sit in the same matching corner at parallel intersections and are equal.',
  },
  alternate_interior: {
    id: 'alternate_interior',
    label: 'Alternate Interior (=)',
    shortLabel: 'Alt. Interior',
    relationTag: 'Congruent',
    explanation: 'Alternate interior angles lie between parallel lines on opposite sides of the transversal and are equal.',
  },
  co_interior: {
    id: 'co_interior',
    label: 'Co-Interior (180°)',
    shortLabel: 'Co-Interior',
    relationTag: 'Supplementary',
    explanation: 'Co-interior (same-side interior) angles between parallel lines are supplementary and add to 180°.',
  },
  triangle_sum: {
    id: 'triangle_sum',
    label: 'Triangle Sum (180°)',
    shortLabel: 'Triangle 180°',
    relationTag: 'Interior Sum',
    explanation: 'The three interior angles of any triangle always sum to 180°.',
  },
  exterior_angle: {
    id: 'exterior_angle',
    label: 'Exterior Angle (= Sum)',
    shortLabel: 'Exterior Angle',
    relationTag: 'Remote Sum',
    explanation: 'An exterior angle of a triangle equals the sum of the two non-adjacent (remote) interior angles.',
  },
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Compute x on a line through (x0, y0) at canvas angle thetaDeg for a given y */
function lineXAtY(x0: number, y0: number, thetaDeg: number, y: number): number {
  return x0 + (y - y0) / Math.tan(degToRad(thetaDeg));
}

function buildDistrict1(): DistrictDef {
  // 3 parallel horizontal boulevards cut by MIDTOWN WAY at 64 degrees (acute = 64°, obtuse = 116°)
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
    code: 'DISTRICT 1',
    name: 'Midtown Parallel',
    subtitle: 'Parallel Boulevards & Single Transversal',
    parks: [
      { x: 140, y: 215, w: 155, h: 90 },
      { x: 905, y: 385, w: 165, h: 90 },
    ],
    roads: [
      {
        id: 'd1_b1',
        name: '1ST BLVD',
        p1: { x: 80, y: y1 },
        p2: { x: 1120, y: y1 },
        kind: 'parallel',
        parallelMarkers: [0.16, 0.84],
        flowDir: 1,
      },
      {
        id: 'd1_b2',
        name: '2ND BLVD',
        p1: { x: 80, y: y2 },
        p2: { x: 1120, y: y2 },
        kind: 'parallel',
        parallelMarkers: [0.16, 0.84],
        flowDir: -1,
      },
      {
        id: 'd1_b3',
        name: '3RD BLVD',
        p1: { x: 80, y: y3 },
        p2: { x: 1120, y: y3 },
        kind: 'parallel',
        parallelMarkers: [0.16, 0.84],
        flowDir: 1,
      },
      {
        id: 'd1_t1',
        name: 'MIDTOWN WAY',
        p1: { x: xTop, y: 40 },
        p2: { x: xBot, y: 660 },
        kind: 'transversal',
        flowDir: 1,
      },
    ],
    challenges: [
      {
        id: 'd1_s1',
        code: 'SIGNAL 1A',
        intersection: { x: x2, y: y2 },
        prompt:
          '1st Blvd ∥ 2nd Blvd. The top-left angle at 1st Blvd is <code>64°</code>. Tag the relationship and find the matching angle at 2nd Blvd.',
        givenArcs: [
          { cx: x1, cy: y1, startDeg: 180, endDeg: 180 + theta, radius: 52, label: '64°', role: 'given' },
        ],
        targetArc: {
          cx: x2,
          cy: y2,
          startDeg: 180,
          endDeg: 180 + theta,
          radius: 54,
          label: '?',
          role: 'target',
        },
        pairConnector: [
          { x: x1 - 44, y: y1 - 24 },
          { x: x2 - 44, y: y2 - 24 },
        ],
        correctRule: 'corresponding',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'angle',
        correctValue: 64,
        valueChoices: [64, 116, 26, 90],
        jamHint: 'Gridlock! Both angles occupy the exact same top-left corner of parallel boulevards — they are Corresponding (Congruent = 64°).',
        solvedLabel: '64°',
      },
      {
        id: 'd1_s2',
        code: 'SIGNAL 1B',
        intersection: { x: x3, y: y3 },
        prompt:
          '2nd Blvd ∥ 3rd Blvd. The bottom-left interior angle at 2nd Blvd is <code>116°</code>. Find the Alternate Interior angle at 3rd Blvd.',
        givenArcs: [
          { cx: x2, cy: y2, startDeg: theta, endDeg: 180, radius: 50, label: '116°', role: 'given' },
        ],
        targetArc: {
          cx: x3,
          cy: y3,
          startDeg: 180 + theta,
          endDeg: 360,
          radius: 52,
          label: '?',
          role: 'target',
        },
        pairConnector: [
          { x: x2 - 26, y: y2 + 40 },
          { x: x3 + 26, y: y3 - 40 },
        ],
        correctRule: 'alternate_interior',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'angle',
        correctValue: 116,
        valueChoices: [64, 116, 126, 58],
        jamHint: 'Gridlock! Alternate interior angles sit on opposite sides of Midtown Way between parallel boulevards — they are Congruent (116°).',
        solvedLabel: '116°',
      },
      {
        id: 'd1_s3',
        code: 'SIGNAL 1C',
        intersection: { x: x1, y: y1 },
        prompt:
          '1st Blvd ∥ 2nd Blvd. The top-right interior angle at 2nd Blvd is <code>116°</code>. Find the Co-Interior (same-side) angle at 1st Blvd.',
        givenArcs: [
          { cx: x2, cy: y2, startDeg: 180 + theta, endDeg: 360, radius: 50, label: '116°', role: 'given' },
        ],
        targetArc: {
          cx: x1,
          cy: y1,
          startDeg: 0,
          endDeg: theta,
          radius: 54,
          label: '?',
          role: 'target',
        },
        pairConnector: [
          { x: x2 + 32, y: y2 - 36 },
          { x: x1 + 42, y: y1 + 26 },
        ],
        correctRule: 'co_interior',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'angle',
        correctValue: 64,
        valueChoices: [116, 64, 54, 74],
        jamHint: 'Gridlock! Co-Interior angles on the same side of a transversal are Supplementary: 180° − 116° = 64°.',
        solvedLabel: '64°',
      },
    ],
  };
}

function buildDistrict2(): DistrictDef {
  // 3 parallel boulevards cut by DIAGONAL PKWY at 58 degrees (acute = 58°, obtuse = 122°)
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
    code: 'DISTRICT 2',
    name: 'Diagonal Crossing',
    subtitle: 'Algebraic Transversal Expressions (Solve for x)',
    parks: [
      { x: 880, y: 205, w: 180, h: 100 },
      { x: 150, y: 390, w: 175, h: 90 },
    ],
    roads: [
      {
        id: 'd2_b1',
        name: 'OAK BLVD',
        p1: { x: 80, y: y1 },
        p2: { x: 1120, y: y1 },
        kind: 'parallel',
        parallelMarkers: [0.15, 0.85],
        flowDir: 1,
      },
      {
        id: 'd2_b2',
        name: 'PINE BLVD',
        p1: { x: 80, y: y2 },
        p2: { x: 1120, y: y2 },
        kind: 'parallel',
        parallelMarkers: [0.15, 0.85],
        flowDir: -1,
      },
      {
        id: 'd2_b3',
        name: 'ELM BLVD',
        p1: { x: 80, y: y3 },
        p2: { x: 1120, y: y3 },
        kind: 'parallel',
        parallelMarkers: [0.15, 0.85],
        flowDir: 1,
      },
      {
        id: 'd2_t1',
        name: 'DIAGONAL PKWY',
        p1: { x: xTop, y: 40 },
        p2: { x: xBot, y: 660 },
        kind: 'transversal',
        flowDir: 1,
      },
    ],
    challenges: [
      {
        id: 'd2_s1',
        code: 'SIGNAL 2A',
        intersection: { x: x2, y: y2 },
        prompt:
          'Oak Blvd ∥ Pine Blvd. Corresponding angles measure <code>58°</code> and <code>2x + 14°</code>. Tag the rule and solve for <code>x</code>.',
        givenArcs: [
          { cx: x1, cy: y1, startDeg: 180, endDeg: 180 + theta, radius: 52, label: '58°', role: 'given' },
        ],
        targetArc: {
          cx: x2,
          cy: y2,
          startDeg: 180,
          endDeg: 180 + theta,
          radius: 56,
          label: '2x+14°',
          role: 'target',
        },
        pairConnector: [
          { x: x1 - 46, y: y1 - 24 },
          { x: x2 - 46, y: y2 - 24 },
        ],
        correctRule: 'corresponding',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'x',
        correctValue: 22,
        valueChoices: [22, 36, 54, 18],
        jamHint: 'Gridlock! Corresponding angles are equal: 2x + 14 = 58 → 2x = 44 → x = 22.',
        solvedLabel: 'x=22 (58°)',
      },
      {
        id: 'd2_s2',
        code: 'SIGNAL 2B',
        intersection: { x: x3, y: y3 },
        prompt:
          'Pine Blvd ∥ Elm Blvd. Alternate interior angles are <code>3x − 10°</code> and <code>2x + 34°</code>. Tag the rule and solve for <code>x</code>.',
        givenArcs: [
          { cx: x2, cy: y2, startDeg: theta, endDeg: 180, radius: 52, label: '3x−10°', role: 'given' },
        ],
        targetArc: {
          cx: x3,
          cy: y3,
          startDeg: 180 + theta,
          endDeg: 360,
          radius: 54,
          label: '2x+34°',
          role: 'target',
        },
        pairConnector: [
          { x: x2 - 28, y: y2 + 40 },
          { x: x3 + 28, y: y3 - 40 },
        ],
        correctRule: 'alternate_interior',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'x',
        correctValue: 44,
        valueChoices: [44, 24, 31, 52],
        jamHint: 'Gridlock! Alternate interior angles are equal: 3x − 10 = 2x + 34 → x = 44 (both angles = 122°).',
        solvedLabel: 'x=44 (122°)',
      },
      {
        id: 'd2_s3',
        code: 'SIGNAL 2C',
        intersection: { x: x1, y: y1 },
        prompt:
          'Oak Blvd ∥ Pine Blvd. Co-interior angles measure <code>58°</code> and <code>4x + 6°</code>. Tag the rule and solve for <code>x</code>.',
        givenArcs: [
          { cx: x1, cy: y1, startDeg: 0, endDeg: theta, radius: 50, label: '58°', role: 'given' },
        ],
        targetArc: {
          cx: x2,
          cy: y2,
          startDeg: 180 + theta,
          endDeg: 360,
          radius: 54,
          label: '4x+6°',
          role: 'target',
        },
        pairConnector: [
          { x: x1 + 42, y: y1 + 26 },
          { x: x2 + 34, y: y2 - 36 },
        ],
        correctRule: 'co_interior',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'x',
        correctValue: 29,
        valueChoices: [29, 13, 32, 24],
        jamHint: 'Gridlock! Co-Interior angles add to 180°: 58 + (4x + 6) = 180 → 4x = 116 → x = 29.',
        solvedLabel: 'x=29 (122°)',
      },
    ],
  };
}

function buildDistrict3(): DistrictDef {
  // Triangle Plaza: Base PLAZA AVE at y = 510; A=(380,510), B=(760,510)
  // Interior angles: A = 55°, B = 65°, C = 60° (sum = 180°)
  const yBase = 510;
  const Ax = 380;
  const Bx = 760;
  const AB = Bx - Ax; // 380
  const AC = (AB * Math.sin(degToRad(65))) / Math.sin(degToRad(60));
  const Cx = Ax + AC * Math.cos(degToRad(55));
  const Cy = yBase - AC * Math.sin(degToRad(55));

  // Extend West Apex (A -> C) and East Apex (B -> C) cleanly across the map
  const westDirX = Math.cos(degToRad(-55));
  const westDirY = Math.sin(degToRad(-55));
  const eastDirX = Math.cos(degToRad(-115));
  const eastDirY = Math.sin(degToRad(-115));

  const tri = [
    { x: Ax, y: yBase },
    { x: Bx, y: yBase },
    { x: Cx, y: Cy },
  ];

  return {
    id: 2,
    code: 'DISTRICT 3',
    name: 'Triangle Plaza',
    subtitle: 'Triangle Interior Sum (180°) & Exterior Angle Theorem',
    parks: [
      { x: 120, y: 175, w: 160, h: 135 },
      { x: 920, y: 185, w: 165, h: 125 },
    ],
    roads: [
      {
        id: 'd3_base',
        name: 'PLAZA AVE',
        p1: { x: 80, y: yBase },
        p2: { x: 1120, y: yBase },
        kind: 'base',
        flowDir: 1,
      },
      {
        id: 'd3_west',
        name: 'WEST APEX',
        p1: { x: Ax - westDirX * 150, y: yBase - westDirY * 150 },
        p2: { x: Cx + westDirX * 145, y: Cy + westDirY * 145 },
        kind: 'transversal',
        flowDir: 1,
      },
      {
        id: 'd3_east',
        name: 'EAST APEX',
        p1: { x: Bx - eastDirX * 150, y: yBase - eastDirY * 150 },
        p2: { x: Cx + eastDirX * 145, y: Cy + eastDirY * 145 },
        kind: 'transversal',
        flowDir: -1,
      },
    ],
    challenges: [
      {
        id: 'd3_s1',
        code: 'SIGNAL 3A',
        intersection: { x: Cx, y: Cy },
        prompt:
          'Inside Triangle Plaza, the base interior angles are <code>55°</code> and <code>65°</code>. Find the top interior angle <code>∠C</code>.',
        highlightTriangle: tri,
        givenArcs: [
          { cx: Ax, cy: yBase, startDeg: 305, endDeg: 360, radius: 56, label: '55°', role: 'given' },
          { cx: Bx, cy: yBase, startDeg: 180, endDeg: 245, radius: 56, label: '65°', role: 'given' },
        ],
        targetArc: {
          cx: Cx,
          cy: Cy,
          startDeg: 65,
          endDeg: 125,
          radius: 58,
          label: '?',
          role: 'target',
        },
        correctRule: 'triangle_sum',
        ruleChoices: ['triangle_sum', 'exterior_angle', 'co_interior'],
        answerKind: 'angle',
        correctValue: 60,
        valueChoices: [60, 120, 50, 70],
        jamHint: 'Gridlock! The three interior angles of a triangle sum to 180°: 180° − (55° + 65°) = 60°.',
        solvedLabel: '60°',
      },
      {
        id: 'd3_s2',
        code: 'SIGNAL 3B',
        intersection: { x: Bx, y: yBase },
        prompt:
          'Remote interior angles are <code>55°</code> and <code>60°</code>. Apply the Exterior Angle Theorem to calibrate the eastern exterior angle.',
        highlightTriangle: tri,
        givenArcs: [
          { cx: Ax, cy: yBase, startDeg: 305, endDeg: 360, radius: 54, label: '55°', role: 'given' },
          { cx: Cx, cy: Cy, startDeg: 65, endDeg: 125, radius: 54, label: '60°', role: 'given' },
        ],
        targetArc: {
          cx: Bx,
          cy: yBase,
          startDeg: 245,
          endDeg: 360,
          radius: 60,
          label: '?',
          role: 'target',
        },
        correctRule: 'exterior_angle',
        ruleChoices: ['triangle_sum', 'exterior_angle', 'corresponding'],
        answerKind: 'angle',
        correctValue: 115,
        valueChoices: [115, 65, 125, 105],
        jamHint: 'Gridlock! By the Exterior Angle Theorem, the exterior angle equals the sum of the two remote interior angles: 55° + 60° = 115°.',
        solvedLabel: '115°',
      },
      {
        id: 'd3_s3',
        code: 'SIGNAL 3C',
        intersection: { x: Ax, y: yBase },
        prompt:
          'The western exterior angle is <code>125°</code>, and remote interior angles are <code>60°</code> and <code>3x + 5°</code>. Solve for <code>x</code>.',
        highlightTriangle: tri,
        givenArcs: [
          { cx: Ax, cy: yBase, startDeg: 180, endDeg: 305, radius: 60, label: '125°', role: 'given' },
          { cx: Cx, cy: Cy, startDeg: 65, endDeg: 125, radius: 52, label: '60°', role: 'given' },
        ],
        targetArc: {
          cx: Bx,
          cy: yBase,
          startDeg: 180,
          endDeg: 245,
          radius: 58,
          label: '3x+5°',
          role: 'target',
        },
        correctRule: 'exterior_angle',
        ruleChoices: ['triangle_sum', 'exterior_angle', 'alternate_interior'],
        answerKind: 'x',
        correctValue: 20,
        valueChoices: [20, 40, 25, 15],
        jamHint: 'Gridlock! Exterior Angle Theorem: 60 + (3x + 5) = 125 → 3x + 65 = 125 → 3x = 60 → x = 20.',
        solvedLabel: 'x=20 (65°)',
      },
    ],
  };
}

function buildDistrict4(): DistrictDef {
  // Grand Central Grid: Combined Parallel Boulevards + Converging Transversals forming Triangle PQR
  const y1 = 165;
  const y2 = 410;
  const y3 = 565;
  const Px = 570;
  const Py = y1;
  // Alpha Way goes down-left at canvas angle 130° (50° with horizontal)
  const Qx = lineXAtY(Px, Py, 130, y2);
  // Beta Way goes down-right at canvas angle 60° (60° with horizontal)
  const Rx = lineXAtY(Px, Py, 60, y2);
  const Sx = lineXAtY(Px, Py, 60, y3);

  const alphaTopX = lineXAtY(Px, Py, 130, 50);
  const alphaBotX = lineXAtY(Px, Py, 130, 650);
  const betaTopX = lineXAtY(Px, Py, 60, 50);
  const betaBotX = lineXAtY(Px, Py, 60, 650);

  const tri = [
    { x: Px, y: Py },
    { x: Qx, y: y2 },
    { x: Rx, y: y2 },
  ];

  return {
    id: 3,
    code: 'DISTRICT 4',
    name: 'Grand Central Grid',
    subtitle: 'Master Challenge: Parallel Laws + Triangle Exterior Theorem',
    parks: [
      { x: 120, y: 215, w: 145, h: 145 },
      { x: 925, y: 215, w: 155, h: 145 },
    ],
    roads: [
      {
        id: 'd4_b1',
        name: 'NORTH GRAND',
        p1: { x: 80, y: y1 },
        p2: { x: 1120, y: y1 },
        kind: 'parallel',
        parallelMarkers: [0.16, 0.84],
        flowDir: 1,
      },
      {
        id: 'd4_b2',
        name: 'SOUTH GRAND',
        p1: { x: 80, y: y2 },
        p2: { x: 1120, y: y2 },
        kind: 'parallel',
        parallelMarkers: [0.16, 0.84],
        flowDir: -1,
      },
      {
        id: 'd4_b3',
        name: 'TERMINAL BLVD',
        p1: { x: 80, y: y3 },
        p2: { x: 1120, y: y3 },
        kind: 'parallel',
        parallelMarkers: [0.16, 0.84],
        flowDir: 1,
      },
      {
        id: 'd4_alpha',
        name: 'ALPHA WAY',
        p1: { x: alphaTopX, y: 50 },
        p2: { x: alphaBotX, y: 650 },
        kind: 'transversal',
        flowDir: 1,
      },
      {
        id: 'd4_beta',
        name: 'BETA WAY',
        p1: { x: betaTopX, y: 50 },
        p2: { x: betaBotX, y: 650 },
        kind: 'transversal',
        flowDir: 1,
      },
    ],
    challenges: [
      {
        id: 'd4_s1',
        code: 'SIGNAL 4A',
        intersection: { x: Qx, y: y2 },
        prompt:
          'North Grand ∥ South Grand. Along Alpha Way, the top-left interior angle at North Grand is <code>50°</code>. Find <code>∠Q</code>.',
        givenArcs: [
          { cx: Px, cy: Py, startDeg: 130, endDeg: 180, radius: 54, label: '50°', role: 'given' },
        ],
        targetArc: {
          cx: Qx,
          cy: y2,
          startDeg: 310,
          endDeg: 360,
          radius: 56,
          label: '?',
          role: 'target',
        },
        pairConnector: [
          { x: Px - 44, y: Py + 18 },
          { x: Qx + 44, y: y2 - 20 },
        ],
        correctRule: 'alternate_interior',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'angle',
        correctValue: 50,
        valueChoices: [50, 130, 60, 70],
        jamHint: 'Gridlock! North Grand ∥ South Grand makes those Alternate Interior angles — they are Congruent (50°).',
        solvedLabel: '50°',
      },
      {
        id: 'd4_s2',
        code: 'SIGNAL 4B',
        intersection: { x: Px, y: Py },
        prompt:
          'Inside the central triangle, base angles are <code>50°</code> and <code>60°</code>. Top interior angle is <code>2x + 10°</code>. Solve for <code>x</code>.',
        highlightTriangle: tri,
        givenArcs: [
          { cx: Qx, cy: y2, startDeg: 310, endDeg: 360, radius: 52, label: '50°', role: 'given' },
          { cx: Rx, cy: y2, startDeg: 180, endDeg: 240, radius: 52, label: '60°', role: 'given' },
        ],
        targetArc: {
          cx: Px,
          cy: Py,
          startDeg: 60,
          endDeg: 130,
          radius: 58,
          label: '2x+10°',
          role: 'target',
        },
        correctRule: 'triangle_sum',
        ruleChoices: ['triangle_sum', 'exterior_angle', 'corresponding'],
        answerKind: 'x',
        correctValue: 30,
        valueChoices: [30, 35, 50, 25],
        jamHint: 'Gridlock! Triangle interior angles sum to 180°: 50 + 60 + (2x + 10) = 180 → 2x = 60 → x = 30.',
        solvedLabel: 'x=30 (70°)',
      },
      {
        id: 'd4_s3',
        code: 'SIGNAL 4C',
        intersection: { x: Rx, y: y2 },
        prompt:
          'Remote interior angles of the triangle are <code>50°</code> and <code>70°</code>. The exterior angle at South Grand is <code>4x°</code>. Solve for <code>x</code>.',
        highlightTriangle: tri,
        givenArcs: [
          { cx: Qx, cy: y2, startDeg: 310, endDeg: 360, radius: 50, label: '50°', role: 'given' },
          { cx: Px, cy: Py, startDeg: 60, endDeg: 130, radius: 52, label: '70°', role: 'given' },
        ],
        targetArc: {
          cx: Rx,
          cy: y2,
          startDeg: 240,
          endDeg: 360,
          radius: 58,
          label: '4x°',
          role: 'target',
        },
        correctRule: 'exterior_angle',
        ruleChoices: ['triangle_sum', 'exterior_angle', 'co_interior'],
        answerKind: 'x',
        correctValue: 30,
        valueChoices: [30, 15, 25, 45],
        jamHint: 'Gridlock! Exterior Angle Theorem: 4x = 50 + 70 = 120 → x = 30.',
        solvedLabel: 'x=30 (120°)',
      },
      {
        id: 'd4_s4',
        code: 'SIGNAL 4D',
        intersection: { x: Sx, y: y3 },
        prompt:
          'South Grand ∥ Terminal Blvd. Co-interior angles along Beta Way are <code>60°</code> and <code>5x − 5°</code>. Solve for <code>x</code>.',
        givenArcs: [
          { cx: Rx, cy: y2, startDeg: 0, endDeg: 60, radius: 48, label: '60°', role: 'given' },
        ],
        targetArc: {
          cx: Sx,
          cy: y3,
          startDeg: 240,
          endDeg: 360,
          radius: 56,
          label: '5x−5°',
          role: 'target',
        },
        pairConnector: [
          { x: Rx + 40, y: y2 + 24 },
          { x: Sx + 28, y: y3 - 38 },
        ],
        correctRule: 'co_interior',
        ruleChoices: ['corresponding', 'alternate_interior', 'co_interior'],
        answerKind: 'x',
        correctValue: 25,
        valueChoices: [25, 13, 23, 30],
        jamHint: 'Gridlock! Co-Interior angles add to 180°: 60 + (5x − 5) = 180 → 5x = 125 → x = 25.',
        solvedLabel: 'x=25 (120°)',
      },
    ],
  };
}

export const DISTRICTS: DistrictDef[] = [
  buildDistrict1(),
  buildDistrict2(),
  buildDistrict3(),
  buildDistrict4(),
];
