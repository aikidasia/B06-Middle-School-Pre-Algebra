import type { MissionDef } from './types';

export const BATTERY_TIER_RANGES = [14, 18, 23, 28] as const;

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    code: 'MED-01',
    title: 'St. Jude Rooftop Run',
    brief: 'Deliver plasma units across Quadrant I.',
    start: { x: 1, y: 1 },
    target: { x: 4, y: 5 },
    isExactInteger: true,
    difficulty: 'CADET',
  },
  {
    id: 2,
    code: 'MED-02',
    title: 'Harbor Bridge Crossing',
    brief: 'Chart a direct vector across the axes.',
    start: { x: -3, y: 2 },
    target: { x: 3, y: -6 },
    isExactInteger: true,
    difficulty: 'CADET',
  },
  {
    id: 3,
    code: 'MED-03',
    title: 'Midtown Express',
    brief: 'Classic long horizontal span — mind the signs.',
    start: { x: -6, y: -2 },
    target: { x: 6, y: 3 },
    isExactInteger: true,
    difficulty: 'CADET',
  },
  {
    id: 4,
    code: 'MED-04',
    title: 'Southside Insulin Drop',
    brief: 'First non-integer diagonal — round to 1 decimal.',
    start: { x: -5, y: 3 },
    target: { x: -1, y: -1 },
    isExactInteger: false,
    difficulty: 'DISPATCH',
  },
  {
    id: 5,
    code: 'MED-05',
    title: 'East Tower Defib',
    brief: 'Short diagonal hop in Quadrant IV.',
    start: { x: 2, y: -5 },
    target: { x: 8, y: -2 },
    isExactInteger: false,
    difficulty: 'DISPATCH',
  },
  {
    id: 6,
    code: 'MED-06',
    title: 'Uptown Trauma Airlift',
    brief: 'Cross the Y-axis with precision.',
    start: { x: -6, y: 5 },
    target: { x: 3, y: 1 },
    isExactInteger: false,
    difficulty: 'DISPATCH',
  },
  {
    id: 7,
    code: 'MED-07',
    title: 'Westgate Antivenom',
    brief: 'Exact diagonal across three quadrants.',
    start: { x: -4, y: -5 },
    target: { x: 4, y: 1 },
    isExactInteger: true,
    difficulty: 'DISPATCH',
  },
  {
    id: 8,
    code: 'MED-08',
    title: 'Cross-Town Organ Relay',
    brief: 'Long-range 8-15-17 vector — check battery cap.',
    start: { x: -8, y: -4 },
    target: { x: 7, y: 4 },
    isExactInteger: true,
    difficulty: 'VETERAN',
  },
  {
    id: 9,
    code: 'MED-09',
    title: 'Civic Center Triage',
    brief: 'Steep diagonal across the origin.',
    start: { x: -7, y: 6 },
    target: { x: 2, y: -5 },
    isExactInteger: false,
    difficulty: 'VETERAN',
  },
  {
    id: 10,
    code: 'MED-10',
    title: 'Skyline Clinic Supply',
    brief: 'Exact 9-12-15 high-altitude vector.',
    start: { x: -9, y: -6 },
    target: { x: 3, y: 3 },
    isExactInteger: true,
    difficulty: 'VETERAN',
  },
  {
    id: 11,
    code: 'MED-11',
    title: 'Stormfront Evac Beacon',
    brief: 'Calculate exact range to 0.1 km.',
    start: { x: -8, y: 7 },
    target: { x: 5, y: -4 },
    isExactInteger: false,
    difficulty: 'VETERAN',
  },
  {
    id: 12,
    code: 'MED-12',
    title: 'Metro-Wide Emergency',
    brief: 'Full-grid diagonal dispatch — maximum precision.',
    start: { x: -9, y: -7 },
    target: { x: 9, y: 7 },
    isExactInteger: false,
    difficulty: 'VETERAN',
  },
];

export function computeDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  return Math.hypot(dx, dy);
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function generateEndlessMission(index: number, maxRange: number): MissionDef {
  const limit = Math.min(24, Math.max(10, maxRange - 1.5));
  let x1 = 0;
  let y1 = 0;
  let x2 = 3;
  let y2 = 4;

  for (let attempt = 0; attempt < 40; attempt++) {
    x1 = Math.floor(Math.random() * 19) - 9;
    y1 = Math.floor(Math.random() * 17) - 8;
    x2 = Math.floor(Math.random() * 19) - 9;
    y2 = Math.floor(Math.random() * 17) - 8;
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const d = Math.hypot(dx, dy);
    if (dx >= 2 && dy >= 2 && d >= 4.5 && d <= limit) {
      break;
    }
  }

  const d = Math.hypot(x2 - x1, y2 - y1);
  const isInt = Math.abs(d - Math.round(d)) < 0.001;
  return {
    id: index + 1,
    code: `END-${String(index - MISSIONS.length + 1).padStart(2, '0')}`,
    title: 'Endless Night Dispatch',
    brief: 'Priority rooftop vector — maintain your precision streak.',
    start: { x: x1, y: y1 },
    target: { x: x2, y: y2 },
    isExactInteger: isInt,
    difficulty: 'ENDLESS',
  };
}
