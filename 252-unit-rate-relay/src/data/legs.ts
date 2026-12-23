import { OfferOption, RelayLeg, LegType } from '../types';

export const RELAY_CITIES: readonly string[] = [
  'PACIFIC HUB',
  'SIERRA PASS',
  'DESERT RELAY',
  'CANYON RIDGE',
  'PLAINS DEPOT',
  'RIVER CROSSING',
  'METRO CORRIDOR',
  'ATLANTIC PORT',
  'COASTAL TERMINAL',
];

export const TOTAL_LEGS = 8;

const PACK_NAMES_A = [
  'Aero-Crate Alpha',
  'Titan-Pod S1',
  'Vanguard Case',
  'Helios Pack',
];
const PACK_NAMES_B = [
  'Bulk-Pack Beta',
  'Strato-Box M2',
  'Meridian Crate',
  'Apex Canister',
];
const DRONE_NAMES_A = [
  'Falcon-X4',
  'Zephyr-Jet',
  'Nova-Wing A1',
  'Pulse-Runner',
];
const DRONE_NAMES_B = [
  'Stratos-V2',
  'Kestrel-GT',
  'Comet-Rig B9',
  'Vortex-Dash',
];

interface RawPair {
  type: LegType;
  tier: 1 | 2 | 3;
  q1: number;
  r1: number;
  q2: number;
  r2: number;
}

/**
 * Curated Grade 6 unit-rate pairs with clean terminating decimals and escalating precision.
 * For 'price': r is $/kg (lower wins).
 * For 'speed': r is km/hr (higher wins).
 */
const PAIR_POOL: RawPair[] = [
  // Tier 1: Clean integers, small denominators (2..5)
  { type: 'price', tier: 1, q1: 3, r1: 6, q2: 4, r2: 7 },
  { type: 'price', tier: 1, q1: 2, r1: 9, q2: 5, r2: 8 },
  { type: 'price', tier: 1, q1: 4, r1: 5, q2: 3, r2: 6 },
  { type: 'price', tier: 1, q1: 5, r1: 4, q2: 3, r2: 5 },
  { type: 'speed', tier: 1, q1: 3, r1: 60, q2: 4, r2: 55 },
  { type: 'speed', tier: 1, q1: 2, r1: 75, q2: 4, r2: 80 },
  { type: 'speed', tier: 1, q1: 5, r1: 50, q2: 3, r2: 60 },
  { type: 'speed', tier: 1, q1: 4, r1: 65, q2: 2, r2: 70 },

  // Tier 2: Halves/quarters & medium denominators (3..8)
  { type: 'price', tier: 2, q1: 4, r1: 4.5, q2: 6, r2: 4.0 },
  { type: 'price', tier: 2, q1: 6, r1: 3.5, q2: 4, r2: 4.25 },
  { type: 'price', tier: 2, q1: 5, r1: 6.4, q2: 8, r2: 5.75 },
  { type: 'price', tier: 2, q1: 4, r1: 7.25, q2: 6, r2: 6.5 },
  { type: 'speed', tier: 2, q1: 4, r1: 68, q2: 5, r2: 64 },
  { type: 'speed', tier: 2, q1: 6, r1: 72, q2: 4, r2: 75 },
  { type: 'speed', tier: 2, q1: 5, r1: 82, q2: 3, r2: 78 },
  { type: 'speed', tier: 2, q1: 8, r1: 58, q2: 6, r2: 62 },

  // Tier 3: Closer margins & larger denominators (5..12)
  { type: 'price', tier: 3, q1: 8, r1: 3.25, q2: 6, r2: 3.5 },
  { type: 'price', tier: 3, q1: 10, r1: 4.6, q2: 8, r2: 4.75 },
  { type: 'price', tier: 3, q1: 12, r1: 2.75, q2: 9, r2: 3.0 },
  { type: 'price', tier: 3, q1: 8, r1: 5.5, q2: 12, r2: 5.25 },
  { type: 'speed', tier: 3, q1: 8, r1: 74, q2: 6, r2: 71 },
  { type: 'speed', tier: 3, q1: 10, r1: 86, q2: 8, r2: 88 },
  { type: 'speed', tier: 3, q1: 9, r1: 64, q2: 7, r2: 66 },
  { type: 'speed', tier: 3, q1: 12, r1: 78, q2: 8, r2: 76 },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRelayLegs(): RelayLeg[] {
  const legs: RelayLeg[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < TOTAL_LEGS; i++) {
    const type: LegType = i % 2 === 0 ? 'price' : 'speed';
    const tier: 1 | 2 | 3 = i < 2 ? 1 : i < 5 ? 2 : 3;

    const candidates = shuffle(
      PAIR_POOL.filter((p) => p.type === type && p.tier === tier)
    );
    let chosen = candidates.find(
      (p) => !usedKeys.has(`${p.type}-${p.q1}-${p.r1}-${p.q2}-${p.r2}`)
    );
    if (!chosen) {
      chosen = candidates[0];
    }
    usedKeys.add(`${chosen.type}-${chosen.q1}-${chosen.r1}-${chosen.q2}-${chosen.r2}`);

    const swap = Math.random() < 0.5;
    const leftQ = swap ? chosen.q2 : chosen.q1;
    const leftR = swap ? chosen.r2 : chosen.r1;
    const rightQ = swap ? chosen.q1 : chosen.q2;
    const rightR = swap ? chosen.r1 : chosen.r2;

    const nameIdx = Math.floor(i / 2) % 4;
    const nameA = type === 'price' ? PACK_NAMES_A[nameIdx] : DRONE_NAMES_A[nameIdx];
    const nameB = type === 'price' ? PACK_NAMES_B[nameIdx] : DRONE_NAMES_B[nameIdx];

    const optionA: OfferOption = {
      id: 'A',
      name: nameA,
      quantity: leftQ,
      unitRate: round2(leftR),
      totalValue: round2(leftQ * leftR),
    };

    const optionB: OfferOption = {
      id: 'B',
      name: nameB,
      quantity: rightQ,
      unitRate: round2(rightR),
      totalValue: round2(rightQ * rightR),
    };

    const winner: 'A' | 'B' =
      type === 'price'
        ? optionA.unitRate < optionB.unitRate
          ? 'A'
          : 'B'
        : optionA.unitRate > optionB.unitRate
          ? 'A'
          : 'B';

    legs.push({
      index: i,
      type,
      fromCity: RELAY_CITIES[i],
      toCity: RELAY_CITIES[i + 1],
      optionA,
      optionB,
      winner,
    });
  }

  return legs;
}

export function formatMoney(amount: number): string {
  const rounded = round2(amount);
  return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
}

export function formatRate(type: LegType, rate: number): string {
  const rounded = round2(rate);
  if (type === 'price') {
    return `$${rounded.toFixed(2)} / kg`;
  }
  const num = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  return `${num} km/hr`;
}

export function formatOffer(type: LegType, totalValue: number, quantity: number): string {
  if (type === 'price') {
    return `${formatMoney(totalValue)} for ${quantity} kg`;
  }
  const dist = Number.isInteger(totalValue) ? `${totalValue}` : totalValue.toFixed(1);
  return `${dist} km in ${quantity} hr`;
}
