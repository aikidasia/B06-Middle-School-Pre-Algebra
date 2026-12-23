import type { DispatchEvaluation, LevelDef, MedalTier, YardUpgrade } from './types';

export const MAX_BOXES_PER_ROW = 8;
export const MIN_BOXES_PER_ROW = 1;
export const MIN_PER_BOX_TONS = 1;
export const MAX_PER_BOX_TONS = 40;

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    code: 'STN 01',
    name: 'Pine Ridge Pass',
    ratioP: 1,
    ratioF: 2,
    problemType: 'total',
    givenValue: 30,
    orderHtml: 'Passenger to Freight ratio is <strong>1:2</strong>. Total train weight is <strong>30 tons</strong>.',
    orderPlain: 'Passenger to Freight ratio is 1:2. Total train weight is 30 tons.',
    hintText: 'Build 1 Passenger box and 2 Freight boxes (3 boxes total). Divide 30 tons ÷ 3 boxes = 10 t/box.',
    expectedPassTons: 10,
    expectedFreightTons: 20,
  },
  {
    id: 2,
    code: 'STN 02',
    name: 'Copper Creek Trestle',
    ratioP: 2,
    ratioF: 3,
    problemType: 'total',
    givenValue: 40,
    orderHtml: 'Passenger to Freight ratio is <strong>2:3</strong>. Total train weight is <strong>40 tons</strong>.',
    orderPlain: 'Passenger to Freight ratio is 2:3. Total train weight is 40 tons.',
    hintText: 'Build 2 Passenger boxes and 3 Freight boxes (5 boxes total). Divide 40 tons ÷ 5 boxes = 8 t/box.',
    expectedPassTons: 16,
    expectedFreightTons: 24,
  },
  {
    id: 3,
    code: 'STN 03',
    name: 'Timberline Switchback',
    ratioP: 2,
    ratioF: 5,
    problemType: 'difference',
    givenValue: 18,
    heavier: 'freight',
    orderHtml: 'Passenger to Freight ratio is <strong>2:5</strong>. Freight exceeds Passenger by <strong>18 tons</strong>.',
    orderPlain: 'Passenger to Freight ratio is 2:5. Freight exceeds Passenger by 18 tons.',
    hintText: 'With 2 Passenger and 5 Freight boxes, Freight has 3 extra boxes. Divide 18 tons ÷ 3 extra boxes = 6 t/box.',
    expectedPassTons: 12,
    expectedFreightTons: 30,
  },
  {
    id: 4,
    code: 'STN 04',
    name: 'Granite Gorge Viaduct',
    ratioP: 3,
    ratioF: 4,
    problemType: 'total',
    givenValue: 63,
    carCap: 12,
    orderHtml: 'Passenger to Freight ratio is <strong>3:4</strong>. Total weight is <strong>63 tons</strong>. Car cap: <strong>≤ 12 t/box</strong>.',
    orderPlain: 'Passenger to Freight ratio is 3:4. Total weight is 63 tons. Car cap: <= 12 t/box.',
    hintText: 'Build 3 Passenger and 4 Freight boxes (7 boxes total). 63 ÷ 7 = 9 t/box, safely under the 12 t cap.',
    expectedPassTons: 27,
    expectedFreightTons: 36,
  },
  {
    id: 5,
    code: 'STN 05',
    name: 'Silvermist Tunnel',
    ratioP: 5,
    ratioF: 2,
    problemType: 'difference',
    givenValue: 27,
    heavier: 'passenger',
    orderHtml: 'Passenger to Freight ratio is <strong>5:2</strong>. Passenger outweighs Freight by <strong>27 tons</strong>.',
    orderPlain: 'Passenger to Freight ratio is 5:2. Passenger outweighs Freight by 27 tons.',
    hintText: 'With 5 Passenger and 2 Freight boxes, Passenger has 3 extra boxes. Divide 27 tons ÷ 3 = 9 t/box.',
    expectedPassTons: 45,
    expectedFreightTons: 18,
  },
  {
    id: 6,
    code: 'STN 06',
    name: 'Ironclad Summit',
    ratioP: 1,
    ratioF: 2,
    problemType: 'total',
    givenValue: 48,
    carCap: 10,
    orderHtml: 'Ratio is <strong>1:2</strong>. Total weight is <strong>48 tons</strong>. Strict car cap: <strong>max 10 t/box</strong>!',
    orderPlain: 'Ratio is 1:2. Total weight is 48 tons. Strict car cap: max 10 t/box!',
    hintText: '1:2 gives 16 t/box (over the 10 t cap!). Scale up to equivalent ratio 2:4 (6 boxes): 48 ÷ 6 = 8 t/box.',
    expectedPassTons: 16,
    expectedFreightTons: 32,
  },
  {
    id: 7,
    code: 'STN 07',
    name: 'Glacier Spire Crossing',
    ratioP: 3,
    ratioF: 5,
    problemType: 'difference',
    givenValue: 28,
    heavier: 'freight',
    carCap: 16,
    orderHtml: 'Ratio is <strong>3:5</strong>. Freight exceeds Passenger by <strong>28 tons</strong>. Car cap: <strong>≤ 16 t/box</strong>.',
    orderPlain: 'Ratio is 3:5. Freight exceeds Passenger by 28 tons. Car cap: <= 16 t/box.',
    hintText: 'With 3 Passenger and 5 Freight boxes, Freight has 2 extra boxes. Divide 28 ÷ 2 = 14 t/box (≤ 16 t).',
    expectedPassTons: 42,
    expectedFreightTons: 70,
  },
  {
    id: 8,
    code: 'STN 08',
    name: 'Crown Peak Express',
    ratioP: 1,
    ratioF: 3,
    problemType: 'difference',
    givenValue: 48,
    heavier: 'freight',
    carCap: 14,
    orderHtml: 'Ratio is <strong>1:3</strong>. Freight exceeds Passenger by <strong>48 tons</strong>. Car cap: <strong>max 14 t/box</strong>!',
    orderPlain: 'Ratio is 1:3. Freight exceeds Passenger by 48 tons. Car cap: max 14 t/box!',
    hintText: '1:3 gives 24 t/box (too heavy!). Scale up to equivalent ratio 2:6 (4 extra boxes): 48 ÷ 4 = 12 t/box.',
    expectedPassTons: 24,
    expectedFreightTons: 72,
  },
];

export const YARD_UPGRADES: YardUpgrade[] = [
  {
    id: 'brass_key',
    name: 'Brass Telegraph Key',
    desc: 'Clear 1 mountain route to earn your yard telegraph license.',
    requiredClears: 1,
  },
  {
    id: 'alpine_coupler',
    name: 'Heavy Alpine Coupler',
    desc: 'Clear 3 routes including your first difference-ratio dispatch.',
    requiredClears: 3,
  },
  {
    id: 'viaduct_gauge',
    name: 'Viaduct Tonnage Gauge',
    desc: 'Clear 5 routes to unlock certified bridge-load calibration.',
    requiredClears: 5,
  },
  {
    id: 'chief_seal',
    name: 'Chief Dispatcher Seal',
    desc: 'Clear all 8 mountain routes across the Alpine Division!',
    requiredClears: 8,
  },
];

export function evaluateDispatch(
  level: LevelDef,
  passBoxes: number,
  freightBoxes: number,
  perBoxValue: number
): DispatchEvaluation {
  const passTons = passBoxes * perBoxValue;
  const freightTons = freightBoxes * perBoxValue;
  const activeBoxCount =
    level.problemType === 'total'
      ? passBoxes + freightBoxes
      : Math.abs(freightBoxes - passBoxes);

  // 1. Check ratio equivalence: passBoxes / freightBoxes === ratioP / ratioF
  const ratioValid =
    passBoxes > 0 &&
    freightBoxes > 0 &&
    passBoxes * level.ratioF === freightBoxes * level.ratioP;

  if (!ratioValid) {
    return {
      ok: false,
      reason: 'ratio',
      message: `RATIO MISMATCH: Board shows ${passBoxes}:${freightBoxes}, but dispatch order requires ${level.ratioP}:${level.ratioF}.`,
      passTons,
      freightTons,
      activeBoxCount,
    };
  }

  // 2. Check per-car tonnage cap
  if (level.carCap !== undefined && perBoxValue > level.carCap) {
    const neededScale =
      level.problemType === 'total'
        ? Math.ceil(level.givenValue / (level.carCap * (level.ratioP + level.ratioF)))
        : Math.ceil(level.givenValue / (level.carCap * Math.abs(level.ratioF - level.ratioP)));
    const scaleTip =
      neededScale > 1
        ? ` Try scaling ${level.ratioP}:${level.ratioF} up to ${level.ratioP * neededScale}:${level.ratioF * neededScale}!`
        : '';
    return {
      ok: false,
      reason: 'cap',
      message: `TONNAGE CAP EXCEEDED: ${perBoxValue} t/box exceeds the ${level.carCap} t car limit!${scaleTip}`,
      passTons,
      freightTons,
      activeBoxCount,
    };
  }

  // 3. Check total or difference match
  if (level.problemType === 'total') {
    const actualTotal = passTons + freightTons;
    if (actualTotal !== level.givenValue) {
      const exactDiv = level.givenValue / activeBoxCount;
      const divHint = Number.isInteger(exactDiv)
        ? ` (${activeBoxCount} boxes: try ${level.givenValue} ÷ ${activeBoxCount})`
        : '';
      return {
        ok: false,
        reason: 'value',
        message: `WEIGHT OFF BALANCE: Total is ${actualTotal} t (${activeBoxCount} × ${perBoxValue} t), target is ${level.givenValue} t.${divHint}`,
        passTons,
        freightTons,
        activeBoxCount,
      };
    }
  } else {
    const actualDiff =
      level.heavier === 'passenger'
        ? passTons - freightTons
        : freightTons - passTons;
    if (actualDiff !== level.givenValue) {
      const exactDiv = activeBoxCount > 0 ? level.givenValue / activeBoxCount : 0;
      const divHint =
        activeBoxCount > 0 && Number.isInteger(exactDiv)
          ? ` (${activeBoxCount} extra boxes: try ${level.givenValue} ÷ ${activeBoxCount})`
          : '';
      return {
        ok: false,
        reason: 'value',
        message: `DIFFERENCE OFF BALANCE: Difference is ${actualDiff} t (${activeBoxCount} × ${perBoxValue} t), target is ${level.givenValue} t.${divHint}`,
        passTons,
        freightTons,
        activeBoxCount,
      };
    }
  }

  return {
    ok: true,
    reason: 'ok',
    message: `DISPATCHED! Passenger: ${passTons} t (${passBoxes} × ${perBoxValue} t) · Freight: ${freightTons} t (${freightBoxes} × ${perBoxValue} t).`,
    passTons,
    freightTons,
    activeBoxCount,
  };
}

export function computeMedal(attempts: number): MedalTier {
  if (attempts <= 1) return 'gold';
  if (attempts === 2) return 'silver';
  return 'bronze';
}

export function medalRank(tier: MedalTier): number {
  switch (tier) {
    case 'gold':
      return 3;
    case 'silver':
      return 2;
    case 'bronze':
      return 1;
    default:
      return 0;
  }
}

export function medalPoints(tier: MedalTier): number {
  switch (tier) {
    case 'gold':
      return 300;
    case 'silver':
      return 200;
    case 'bronze':
      return 120;
    default:
      return 0;
  }
}
