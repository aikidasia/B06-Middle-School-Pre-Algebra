import type { SignalDef } from '../types';
import { analyzeFraction } from './longDivision';

interface RawSignalSpec {
  n: number;
  d: number;
  mhz: number;
  callsign: string;
}

export interface ShiftConfig {
  shift: number;
  title: string;
  subtitle: string;
  signals: RawSignalSpec[];
}

export const SHIFT_CONFIGS: ShiftConfig[] = [
  {
    shift: 1,
    title: 'SHIFT I — CLEAR BAND',
    subtitle: 'Terminating & 1-Digit Repeaters',
    signals: [
      { n: 1, d: 4, mhz: 42.5, callsign: 'TX-104' },
      { n: 1, d: 3, mhz: 53.2, callsign: 'TX-109' },
      { n: 3, d: 8, mhz: 61.8, callsign: 'TX-115' },
      { n: 2, d: 3, mhz: 74.0, callsign: 'TX-122' },
      { n: 3, d: 5, mhz: 88.4, callsign: 'TX-128' },
    ],
  },
  {
    shift: 2,
    title: 'SHIFT II — DELAYED HARMONICS',
    subtitle: 'Delayed Repeaters vs. Clean Ends',
    signals: [
      { n: 1, d: 6, mhz: 46.1, callsign: 'TX-201' },
      { n: 5, d: 8, mhz: 58.6, callsign: 'TX-207' },
      { n: 5, d: 6, mhz: 69.3, callsign: 'TX-214' },
      { n: 7, d: 20, mhz: 77.9, callsign: 'TX-219' },
      { n: 1, d: 12, mhz: 91.2, callsign: 'TX-225' },
    ],
  },
  {
    shift: 3,
    title: 'SHIFT III — TWIN-CYCLE BAND',
    subtitle: '2-Digit Loops & Mixed Denominators',
    signals: [
      { n: 2, d: 11, mhz: 44.8, callsign: 'TX-302' },
      { n: 5, d: 12, mhz: 55.4, callsign: 'TX-308' },
      { n: 9, d: 16, mhz: 66.7, callsign: 'TX-316' },
      { n: 4, d: 11, mhz: 79.1, callsign: 'TX-321' },
      { n: 7, d: 15, mhz: 93.5, callsign: 'TX-329' },
    ],
  },
  {
    shift: 4,
    title: 'SHIFT IV — DEEP SHORTWAVE',
    subtitle: 'Long Cycles & Precision Signals',
    signals: [
      { n: 1, d: 7, mhz: 48.3, callsign: 'TX-401' },
      { n: 7, d: 12, mhz: 60.2, callsign: 'TX-409' },
      { n: 5, d: 11, mhz: 71.6, callsign: 'TX-417' },
      { n: 11, d: 16, mhz: 83.4, callsign: 'TX-424' },
      { n: 3, d: 7, mhz: 95.8, callsign: 'TX-431' },
    ],
  },
];

const EXTRA_POOL: Array<[number, number]> = [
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
  [7, 24],
];

export function getShiftTitle(shift: number): { title: string; subtitle: string } {
  const found = SHIFT_CONFIGS.find((c) => c.shift === shift);
  if (found) {
    return { title: found.title, subtitle: found.subtitle };
  }
  return {
    title: `SHIFT ${shift} — ENDLESS WATCH`,
    subtitle: 'High-Priority Encrypted Frequencies',
  };
}

export function buildShiftSignals(shift: number): SignalDef[] {
  const found = SHIFT_CONFIGS.find((c) => c.shift === shift);
  if (found) {
    return found.signals.map((spec, idx) => ({
      id: `s${shift}-${idx}`,
      numerator: spec.n,
      denominator: spec.d,
      shift,
      bandMhz: spec.mhz,
      callsign: spec.callsign,
      analysis: analyzeFraction(spec.n, spec.d),
    }));
  }

  // Deterministic procedural shift for shift >= 5
  const out: SignalDef[] = [];
  const offset = (shift * 7) % EXTRA_POOL.length;
  for (let i = 0; i < 5; i++) {
    const [n, d] = EXTRA_POOL[(offset + i * 3) % EXTRA_POOL.length];
    const mhz = Math.round((43 + i * 12.7 + (shift % 5) * 1.3) * 10) / 10;
    out.push({
      id: `s${shift}-${i}`,
      numerator: n,
      denominator: d,
      shift,
      bandMhz: mhz,
      callsign: `TX-${shift}0${i + 1}`,
      analysis: analyzeFraction(n, d),
    });
  }
  return out;
}
