import type { Mission, ScaleMode, SciNum, SpecimenKey } from '../types';

/** Round floating point noise to 8 significant digits so 4.500000000000001 becomes 4.5 */
export function cleanFloat(n: number): number {
  if (!Number.isFinite(n) || Math.abs(n) < 1e-12) return 0;
  return Number(n.toPrecision(8));
}

/** Check if a coefficient sits strictly in [1, 10) */
export function isNormalizedCoeff(coeff: number): boolean {
  const a = Math.abs(cleanFloat(coeff));
  return a >= 1 - 1e-9 && a < 10 - 1e-9;
}

/** Normalize any non-zero (coeff, exp) pair into 1 <= |coeff| < 10 */
export function normalizeSci(coeff: number, exp: number): SciNum {
  let c = cleanFloat(coeff);
  let e = Math.round(exp);
  if (c === 0) return { coeff: 0, exp: 0 };
  while (Math.abs(c) >= 10 - 1e-9) {
    c = cleanFloat(c / 10);
    e += 1;
  }
  while (Math.abs(c) < 1 - 1e-9) {
    c = cleanFloat(c * 10);
    e -= 1;
  }
  return { coeff: cleanFloat(c), exp: e };
}

/** Shift decimal point while preserving exact mathematical value:
 * dir = +1 -> divide coeff by 10, exponent + 1 (e.g. 45 x 10^6 -> 4.5 x 10^7)
 * dir = -1 -> multiply coeff by 10, exponent - 1 (e.g. 0.45 x 10^8 -> 4.5 x 10^7)
 */
export function shiftSci(coeff: number, exp: number, dir: 1 | -1): SciNum {
  if (dir === 1) {
    return { coeff: cleanFloat(coeff / 10), exp: exp + 1 };
  }
  return { coeff: cleanFloat(coeff * 10), exp: exp - 1 };
}

/** Format a coefficient cleanly without scientific e-notation unless extreme */
export function formatCoeff(n: number): string {
  const c = cleanFloat(n);
  if (c === 0) return '0';
  if (Math.abs(c) >= 1e9 || Math.abs(c) < 1e-6) {
    return c.toPrecision(4);
  }
  // Convert without trailing zeros
  const str = c.toFixed(6).replace(/\.?0+$/, '');
  return str === '-0' ? '0' : str;
}

export function formatExpanded(n: number): string {
  const c = cleanFloat(n);
  if (Math.abs(c) >= 1000) {
    return c.toLocaleString('en-US', { maximumFractionDigits: 4 });
  }
  return formatCoeff(c);
}

/** Compare two scientific notation numbers for numerical equivalence within tolerance */
export function isEquivalentSci(a: SciNum, b: SciNum, relTol = 1e-3): boolean {
  const na = normalizeSci(a.coeff, a.exp);
  const nb = normalizeSci(b.coeff, b.exp);
  if (na.coeff === 0 && nb.coeff === 0) return true;
  if (na.exp !== nb.exp) return false;
  return Math.abs(na.coeff - nb.coeff) <= Math.max(relTol * Math.abs(nb.coeff), 1e-4);
}

export const EXPEDITION_MISSIONS: Mission[] = [
  // TIER 1: NORMALIZATION
  {
    id: 1,
    tier: 1,
    type: 'normalize',
    scale: 'telescope',
    specimen: 'spec_exoplanet',
    title: 'Orbital Relay Calibration',
    description: 'Shift the decimal so the leading coefficient sits in [1, 10) to sharpen the radio telescope.',
    unit: 'm',
    termA: { coeff: 45, exp: 6 },
    target: { coeff: 4.5, exp: 7 },
  },
  {
    id: 2,
    tier: 1,
    type: 'normalize',
    scale: 'microscope',
    specimen: 'spec_virus',
    title: 'Viral Capsid Focus',
    description: 'The electron microscope lens is blurred. Re-index the capsid diameter into [1, 10).',
    unit: 'm',
    termA: { coeff: 0.032, exp: -5 },
    target: { coeff: 3.2, exp: -7 },
  },
  {
    id: 3,
    tier: 1,
    type: 'normalize',
    scale: 'telescope',
    specimen: 'spec_pulsar',
    title: 'Lunar Laser Telemetry',
    description: 'Convert this raw standard-form range into normalized scientific notation.',
    unit: 'm',
    termA: { coeff: 3840000, exp: 0 },
    showExpandedA: true,
    target: { coeff: 3.84, exp: 6 },
  },
  // TIER 2: MULTIPLY & DIVIDE ACROSS EXTREME SCALES
  {
    id: 4,
    tier: 2,
    type: 'multiply',
    scale: 'microscope',
    specimen: 'spec_dna',
    title: 'Nanotube Array Span',
    description: 'Multiply the strand count by a single viral diameter, then normalize the result into [1, 10).',
    unit: 'm',
    termA: { coeff: 4, exp: 3 },
    termB: { coeff: 3.5, exp: -8 },
    target: { coeff: 1.4, exp: -4 },
  },
  {
    id: 5,
    tier: 2,
    type: 'multiply',
    scale: 'telescope',
    specimen: 'spec_pulsar',
    title: 'Pulsar Signal Reach',
    description: 'Multiply signal duration by light speed to find total distance. Re-index if coefficient ≥ 10.',
    unit: 'm',
    termA: { coeff: 6, exp: 4 },
    termB: { coeff: 3, exp: 8 },
    target: { coeff: 1.8, exp: 13 },
  },
  {
    id: 6,
    tier: 2,
    type: 'divide',
    scale: 'microscope',
    specimen: 'spec_virus',
    title: 'Capillary Virus Count',
    description: 'Divide the capillary diameter by one viral diameter to find how many fit side-by-side.',
    unit: '×',
    termA: { coeff: 8.4, exp: -5 },
    termB: { coeff: 2.1, exp: -8 },
    target: { coeff: 4, exp: 3 },
  },
  {
    id: 7,
    tier: 2,
    type: 'divide',
    scale: 'telescope',
    specimen: 'spec_exoplanet',
    title: 'Cosmic-to-Nano Scale Ratio',
    description: 'Compare a planetary orbit (10¹¹ m) against a viral diameter (10⁻⁸ m) by dividing.',
    unit: '×',
    termA: { coeff: 9.6, exp: 11 },
    termB: { coeff: 3.2, exp: -8 },
    target: { coeff: 3, exp: 19 },
  },
  // TIER 3: ADD & SUBTRACT WITH EXPONENT ALIGNMENT
  {
    id: 8,
    tier: 3,
    type: 'add',
    scale: 'telescope',
    specimen: 'spec_exoplanet',
    title: 'Twin Probe Trajectory',
    description: 'Align Term B to match 10⁷ first, then add the two orbital legs together.',
    unit: 'm',
    termA: { coeff: 4.2, exp: 7 },
    termB: { coeff: 3.5, exp: 6 },
    target: { coeff: 4.55, exp: 7 },
  },
  {
    id: 9,
    tier: 3,
    type: 'add',
    scale: 'microscope',
    specimen: 'spec_dna',
    title: 'DNA-Nanotube Bridge',
    description: 'Align exponents to 10⁻⁷, add the segments, then re-index the sum into [1, 10).',
    unit: 'm',
    termA: { coeff: 9.4, exp: -7 },
    termB: { coeff: 8, exp: -8 },
    target: { coeff: 1.02, exp: -6 },
  },
  {
    id: 10,
    tier: 3,
    type: 'subtract',
    scale: 'telescope',
    specimen: 'spec_pulsar',
    title: 'Perihelion Orbit Delta',
    description: 'Align Term B to 10¹¹, then subtract to find the exoplanet orbit correction.',
    unit: 'm',
    termA: { coeff: 6.2, exp: 11 },
    termB: { coeff: 8, exp: 10 },
    target: { coeff: 5.4, exp: 11 },
  },
];

const ENDLESS_COSMIC_SPECIMENS: SpecimenKey[] = ['spec_exoplanet', 'spec_pulsar'];
const ENDLESS_NANO_SPECIMENS: SpecimenKey[] = ['spec_virus', 'spec_dna'];

export function generateEndlessMission(missionNumber: number): Mission {
  const scale: ScaleMode = missionNumber % 2 === 1 ? 'telescope' : 'microscope';
  const specimenPool = scale === 'telescope' ? ENDLESS_COSMIC_SPECIMENS : ENDLESS_NANO_SPECIMENS;
  const specimen = specimenPool[missionNumber % specimenPool.length];
  const kinds: Array<'normalize' | 'multiply' | 'divide' | 'add' | 'subtract'> = [
    'normalize',
    'multiply',
    'divide',
    'add',
    'subtract',
  ];
  const type = kinds[(missionNumber - 1) % kinds.length];
  const baseExp = scale === 'telescope' ? 6 + ((missionNumber * 3) % 9) : -9 + ((missionNumber * 2) % 4);

  if (type === 'normalize') {
    const baseCoeff = cleanFloat(1.2 + ((missionNumber * 1.7) % 7.5));
    const shiftSteps = missionNumber % 3 === 0 ? -2 : 2;
    const rawCoeff = cleanFloat(baseCoeff * Math.pow(10, shiftSteps));
    const rawExp = baseExp - shiftSteps;
    return {
      id: missionNumber,
      tier: 1,
      type: 'normalize',
      scale,
      specimen,
      title: scale === 'telescope' ? `Deep-Space Sweep #${missionNumber}` : `Nano Scan #${missionNumber}`,
      description: 'Re-index the blurred measurement so the leading coefficient lies in [1, 10).',
      unit: 'm',
      termA: { coeff: rawCoeff, exp: rawExp },
      target: normalizeSci(rawCoeff, rawExp),
    };
  }

  if (type === 'multiply') {
    const a1 = [2, 2.5, 3, 4, 5, 6, 8][missionNumber % 7];
    const a2 = [1.5, 2, 2.5, 3, 4, 4.5][(missionNumber + 2) % 6];
    const e1 = baseExp;
    const e2 = scale === 'telescope' ? 3 + (missionNumber % 4) : -3 - (missionNumber % 3);
    const target = normalizeSci(a1 * a2, e1 + e2);
    return {
      id: missionNumber,
      tier: 2,
      type: 'multiply',
      scale,
      specimen,
      title: scale === 'telescope' ? `Orbital Array #${missionNumber}` : `Molecular Cluster #${missionNumber}`,
      description: 'Multiply the measurements and normalize the product into [1, 10).',
      unit: 'm',
      termA: { coeff: a1, exp: e1 },
      termB: { coeff: a2, exp: e2 },
      target,
    };
  }

  if (type === 'divide') {
    const quotient = [2, 2.5, 3, 4, 5, 6][missionNumber % 6];
    const divisor = [1.2, 1.5, 2, 2.4, 3][(missionNumber + 1) % 5];
    const rawA = normalizeSci(quotient * divisor, baseExp);
    const eB = scale === 'telescope' ? baseExp - 5 : baseExp - 3;
    const target = normalizeSci(rawA.coeff / divisor, rawA.exp - eB);
    return {
      id: missionNumber,
      tier: 2,
      type: 'divide',
      scale,
      specimen,
      title: `Scale Ratio Check #${missionNumber}`,
      description: 'Divide Term A by Term B and normalize the quotient into [1, 10).',
      unit: '×',
      termA: rawA,
      termB: { coeff: divisor, exp: eB },
      target,
    };
  }

  if (type === 'add') {
    const a1 = [3.5, 5.4, 7.8, 8.6, 9.2][missionNumber % 5];
    const a2 = [4, 6, 8, 5, 9][(missionNumber + 1) % 5];
    const e1 = baseExp;
    const e2 = baseExp - 1;
    const target = normalizeSci(a1 + a2 / 10, e1);
    return {
      id: missionNumber,
      tier: 3,
      type: 'add',
      scale,
      specimen,
      title: `Aligned Sum #${missionNumber}`,
      description: 'Align Term B to match Term A’s power of 10, then add and normalize.',
      unit: 'm',
      termA: { coeff: a1, exp: e1 },
      termB: { coeff: a2, exp: e2 },
      target,
    };
  }

  // subtract
  const a1 = [5.2, 6.4, 7.5, 8.2, 9.1][missionNumber % 5];
  const a2 = [4, 6, 5, 7, 8][(missionNumber + 2) % 5];
  const e1 = baseExp;
  const e2 = baseExp - 1;
  const target = normalizeSci(a1 - a2 / 10, e1);
  return {
    id: missionNumber,
    tier: 3,
    type: 'subtract',
    scale,
    specimen,
    title: `Aligned Delta #${missionNumber}`,
    description: 'Align Term B to match Term A’s power of 10, then subtract and normalize.',
    unit: 'm',
    termA: { coeff: a1, exp: e1 },
    termB: { coeff: a2, exp: e2 },
    target,
  };
}
