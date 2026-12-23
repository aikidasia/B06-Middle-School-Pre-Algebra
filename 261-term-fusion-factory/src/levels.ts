import type { ShiftConfig, TermSpec, TermType } from './types';

export const SHIFTS: ShiftConfig[] = [
  {
    id: 1,
    title: 'Shift 1: Basic Sorting',
    subtitle: 'Combine x rods together and unit cubes together',
    terms: [
      { type: 'x', coeff: 2 },
      { type: 'const', coeff: 3 },
      { type: 'x', coeff: 4 },
      { type: 'const', coeff: 1 },
    ],
    speed: 44,
    activeGates: 1,
    hint: 'Drag matching shapes together! Keep x rods and unit cubes separate.',
  },
  {
    id: 2,
    title: 'Shift 2: Dual Variables',
    subtitle: 'Separate amber x rods from violet y hexes',
    terms: [
      { type: 'x', coeff: 3 },
      { type: 'y', coeff: 2 },
      { type: 'x', coeff: 1 },
      { type: 'y', coeff: 4 },
      { type: 'x', coeff: 2 },
    ],
    speed: 50,
    activeGates: 2,
    hint: 'Click diverter gates to split tracks, then fuse x with x and y with y.',
  },
  {
    id: 3,
    title: 'Shift 3: Power Plates',
    subtitle: 'x² plates cannot fuse with x rods!',
    terms: [
      { type: 'x2', coeff: 1 },
      { type: 'x', coeff: 3 },
      { type: 'x2', coeff: 2 },
      { type: 'const', coeff: 5 },
      { type: 'x', coeff: 1 },
      { type: 'const', coeff: 2 },
    ],
    speed: 54,
    activeGates: 2,
    hint: 'Teal x² plates only fuse with other x² plates — never with x rods.',
  },
  {
    id: 4,
    title: 'Shift 4: Negative Flow',
    subtitle: 'Add positive and negative coefficients carefully',
    terms: [
      { type: 'x', coeff: 5 },
      { type: 'x', coeff: -2 },
      { type: 'const', coeff: 6 },
      { type: 'const', coeff: -4 },
      { type: 'y', coeff: 3 },
      { type: 'y', coeff: -1 },
    ],
    speed: 58,
    activeGates: 2,
    hint: 'Combining a positive and negative like term subtracts! (e.g. 5x + -2x = 3x)',
  },
  {
    id: 5,
    title: 'Shift 5: Zero Cancellation',
    subtitle: 'Opposites cancel out completely to 0!',
    terms: [
      { type: 'x2', coeff: 4 },
      { type: 'x2', coeff: -4 },
      { type: 'x', coeff: 3 },
      { type: 'y', coeff: 5 },
      { type: 'x', coeff: -2 },
      { type: 'y', coeff: -5 },
      { type: 'const', coeff: 7 },
    ],
    speed: 62,
    activeGates: 3,
    hint: 'Opposite like terms (like 4x² and -4x²) cancel out to 0 and vanish!',
  },
  {
    id: 6,
    title: 'Shift 6: Master Compactor',
    subtitle: 'Full factory mix — simplify all four term types',
    terms: [
      { type: 'x2', coeff: 2 },
      { type: 'x', coeff: 4 },
      { type: 'y', coeff: -3 },
      { type: 'x2', coeff: 1 },
      { type: 'x', coeff: -1 },
      { type: 'y', coeff: 5 },
      { type: 'const', coeff: -6 },
      { type: 'const', coeff: 2 },
      { type: 'x2', coeff: -1 },
    ],
    speed: 68,
    activeGates: 3,
    hint: 'Route matching shapes into the center Compactor Zone for +50 bonus!',
  },
];

export function generateEndlessShift(shiftNumber: number): ShiftConfig {
  const types: TermType[] = ['x2', 'x', 'y', 'const'];
  const terms: TermSpec[] = [];
  // Seeded pseudo-random based on shiftNumber for reproducibility
  let seed = shiftNumber * 2654435761;
  const rand = (): number => {
    seed = (seed ^ (seed << 13)) >>> 0;
    seed = (seed ^ (seed >>> 17)) >>> 0;
    seed = (seed ^ (seed << 5)) >>> 0;
    return (seed % 10000) / 10000;
  };

  for (const type of types) {
    const count = 2 + (rand() > 0.55 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      let coeff = Math.floor(rand() * 6) + 1;
      if (rand() < 0.35) coeff = -coeff;
      terms.push({ type, coeff });
    }
  }

  // Deterministic shuffle
  for (let i = terms.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [terms[i], terms[j]] = [terms[j], terms[i]];
  }

  return {
    id: shiftNumber,
    title: `Overtime Shift ${shiftNumber}`,
    subtitle: 'Endless recycling line — simplify all like terms',
    terms,
    speed: Math.min(84, 66 + (shiftNumber - 6) * 3),
    activeGates: 3,
    hint: 'Fuse matching terms in the Compactor Zone for bonus points!',
  };
}
