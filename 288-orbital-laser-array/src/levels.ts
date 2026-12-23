import type { WaveConfig } from './types';
import { reduceFraction } from './math';

export const HANDCRAFTED_WAVES: WaveConfig[] = [
  {
    waveNumber: 1,
    title: 'Calibration Alignment',
    hint: 'Drag the cyan emitter (b) on the y-axis and tune slope (m) to thread both beacons.',
    recommendedMode: 'dial',
    targetRise: 1,
    targetRun: 1,
    targetB: 2,
    beacons: [
      { x: 2, y: 4 },
      { x: 5, y: 7 },
    ],
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 2,
    title: 'Sub-Zero Intercept',
    hint: 'Negative y-intercept! Slide the emitter below the x-axis and increase rise.',
    recommendedMode: 'dial',
    targetRise: 2,
    targetRun: 1,
    targetB: -3,
    beacons: [
      { x: 1, y: -1 },
      { x: 4, y: 5 },
    ],
    startB: 1,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 3,
    title: 'Inverted Orbit',
    hint: 'Line descends left-to-right — use negative slope (tap ± or lower Rise).',
    recommendedMode: 'dial',
    targetRise: -1,
    targetRun: 1,
    targetB: 4,
    beacons: [
      { x: -2, y: 6 },
      { x: 3, y: 1 },
      { x: 6, y: -2 },
    ],
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 4,
    title: 'Fractional Slope Relay',
    hint: 'Tune both RISE and RUN (m = rise/run) to thread a gentle fractional incline.',
    recommendedMode: 'dial',
    targetRise: 1,
    targetRun: 2,
    targetB: -1,
    beacons: [
      { x: -4, y: -3 },
      { x: 2, y: 0 },
      { x: 6, y: 2 },
    ],
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 5,
    title: 'Direct Telemetry Input',
    hint: 'Read the two beacon coordinates and type the exact y = mx + b equation!',
    recommendedMode: 'equation',
    targetRise: -2,
    targetRun: 1,
    targetB: 3,
    beacons: [
      { x: -2, y: 7 },
      { x: 2, y: -1 },
      { x: 4, y: -5 },
    ],
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 6,
    title: 'Descending Fraction',
    hint: 'Find the negative fractional slope connecting all three orbital nodes.',
    recommendedMode: 'dial',
    targetRise: -2,
    targetRun: 3,
    targetB: 2,
    beacons: [
      { x: -6, y: 6 },
      { x: 3, y: 0 },
      { x: 6, y: -2 },
    ],
    startB: 0,
    startRise: -1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 7,
    title: 'Zero-Slope Horizon',
    hint: 'A horizontal relay chain has slope m = 0 (y = b).',
    recommendedMode: 'dial',
    targetRise: 0,
    targetRun: 1,
    targetB: 3,
    beacons: [
      { x: -5, y: 3 },
      { x: 2, y: 3 },
      { x: 6, y: 3 },
    ],
    startB: -1,
    startRise: 1,
    startRun: 2,
    showCoords: true,
  },
  {
    waveNumber: 8,
    title: 'Drifting Relay Intercept',
    hint: 'Align with the magenta beacon’s crossing node and FIRE as it threads the beam!',
    recommendedMode: 'dial',
    targetRise: 1,
    targetRun: 2,
    targetB: 1,
    beacons: [
      { x: -4, y: -1 },
      {
        x: 4,
        y: 3,
        drift: { dx: 0, dy: 2.2, speed: 1.15, phase: 0.4 },
      },
    ],
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 9,
    title: 'Precision Equation Lock',
    hint: 'Calculate m = rise/run and b from the plotted nodes, then type y = mx + b.',
    recommendedMode: 'equation',
    targetRise: 3,
    targetRun: 4,
    targetB: -2,
    beacons: [
      { x: -4, y: -5 },
      { x: 4, y: 1 },
      { x: 8, y: 4 },
    ],
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  },
  {
    waveNumber: 10,
    title: 'Orbital Drift Gauntlet',
    hint: 'Thread the stationary anchors and time your shot as the drifting node crosses!',
    recommendedMode: 'dial',
    targetRise: -3,
    targetRun: 2,
    targetB: 4,
    beacons: [
      { x: -2, y: 7 },
      { x: 4, y: -2 },
      {
        x: 2,
        y: 1,
        drift: { dx: 2.4, dy: 0, speed: 1.3, phase: 1.2 },
      },
    ],
    startB: 0,
    startRise: -1,
    startRun: 1,
    showCoords: true,
  },
];

/** Deterministic PRNG for procedural waves 11+ */
function seededRandom(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getWaveConfig(waveNumber: number): WaveConfig {
  if (waveNumber >= 1 && waveNumber <= HANDCRAFTED_WAVES.length) {
    return HANDCRAFTED_WAVES[waveNumber - 1];
  }

  // Procedural deep-space sector wave
  const rng = seededRandom(waveNumber * 7919 + 31);
  const candidateSlopes: Array<[number, number]> = [
    [1, 2], [-1, 2], [2, 3], [-2, 3], [3, 2], [-3, 2],
    [3, 4], [-3, 4], [1, 3], [-1, 3], [2, 1], [-2, 1],
    [1, 1], [-1, 1], [4, 3], [-4, 3],
  ];

  let targetRise = 1;
  let targetRun = 2;
  let targetB = 0;
  let latticePoints: Array<{ x: number; y: number }> = [];

  for (let attempt = 0; attempt < 25; attempt++) {
    const [r, d] = candidateSlopes[Math.floor(rng() * candidateSlopes.length)];
    const red = reduceFraction(r, d);
    const b = Math.floor(rng() * 11) - 5; // -5..5
    const pts: Array<{ x: number; y: number }> = [];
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

  // Pick 3 well-spaced points
  const picked: Array<{ x: number; y: number; drift?: { dx: number; dy: number; speed: number; phase: number } }> = [
    latticePoints[0],
    latticePoints[Math.floor(latticePoints.length / 2)],
    latticePoints[latticePoints.length - 1],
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
        phase: rng() * Math.PI * 2,
      },
    };
  }

  return {
    waveNumber,
    title: `Deep-Space Sector ${waveNumber}`,
    hint: isEquationWave
      ? 'Equation Challenge: Type y = mx + b to lock all relay nodes!'
      : hasDrift
        ? 'Align the beam and time FIRE when the drifting beacon crosses!'
        : 'Tune y-intercept (b) and slope (m = rise/run) to lock the relay chain.',
    recommendedMode: isEquationWave ? 'equation' : 'dial',
    targetRise,
    targetRun,
    targetB,
    beacons: picked,
    startB: 0,
    startRise: 1,
    startRun: 1,
    showCoords: true,
  };
}
