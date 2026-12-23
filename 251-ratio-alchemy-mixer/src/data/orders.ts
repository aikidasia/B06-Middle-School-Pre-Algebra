import { PigmentId, RatioOrder, ShiftDef } from '../types';

export const SHIFTS: ShiftDef[] = [
  {
    shiftNumber: 1,
    title: 'Apprentice Dye-Maker',
    unlockPigment: 'crimson',
    orders: [
      {
        id: 's1_o1',
        textileName: 'Ceremonial Sash',
        pigmentA: 'indigo',
        pigmentB: 'saffron',
        baseA: 2,
        baseB: 3,
        targetType: 'total',
        targetValue: 15,
        expectedA: 6,
        expectedB: 9,
        expectedTotal: 15,
        guideRows: [{ label: '×2', a: 4, b: 6 }],
      },
      {
        id: 's1_o2',
        textileName: 'Guild Tunic',
        pigmentA: 'indigo',
        pigmentB: 'saffron',
        baseA: 3,
        baseB: 5,
        targetType: 'pigmentA',
        targetValue: 9,
        expectedA: 9,
        expectedB: 15,
        expectedTotal: 24,
        guideRows: [{ label: '×2', a: 6, b: 10 }],
      },
      {
        id: 's1_o3',
        textileName: 'Festival Drape',
        pigmentA: 'indigo',
        pigmentB: 'saffron',
        baseA: 4,
        baseB: 3,
        targetType: 'pigmentB',
        targetValue: 12,
        expectedA: 16,
        expectedB: 12,
        expectedTotal: 28,
        guideRows: [{ label: '×2', a: 8, b: 6 }],
      },
    ],
    royalCommission: {
      id: 's1_royal',
      textileName: 'Royal Velvet Mantle',
      pigmentA: 'indigo',
      pigmentB: 'saffron',
      baseA: 3,
      baseB: 5,
      targetType: 'total',
      targetValue: 32,
      expectedA: 12,
      expectedB: 20,
      expectedTotal: 32,
      guideRows: [{ label: '×2', a: 6, b: 10 }],
      isRoyal: true,
    },
  },
  {
    shiftNumber: 2,
    title: 'Journeyman Colorist',
    unlockPigment: 'emerald',
    orders: [
      {
        id: 's2_o1',
        textileName: 'Amethyst Shawl',
        pigmentA: 'indigo',
        pigmentB: 'crimson',
        baseA: 3,
        baseB: 4,
        targetType: 'total',
        targetValue: 21,
        expectedA: 9,
        expectedB: 12,
        expectedTotal: 21,
        guideRows: [{ label: '×2', a: 6, b: 8 }],
      },
      {
        id: 's2_o2',
        textileName: 'Noble Ribbon',
        pigmentA: 'indigo',
        pigmentB: 'crimson',
        baseA: 12,
        baseB: 18,
        targetType: 'total',
        targetValue: 10,
        expectedA: 4,
        expectedB: 6,
        expectedTotal: 10,
        guideRows: [{ label: '÷2', a: 6, b: 9 }],
      },
      {
        id: 's2_o3',
        textileName: 'Courtyard Canopy',
        pigmentA: 'indigo',
        pigmentB: 'crimson',
        baseA: 5,
        baseB: 2,
        targetType: 'pigmentB',
        targetValue: 8,
        expectedA: 20,
        expectedB: 8,
        expectedTotal: 28,
        guideRows: [{ label: '×2', a: 10, b: 4 }],
      },
    ],
    royalCommission: {
      id: 's2_royal',
      textileName: 'Imperial Silk Banner',
      pigmentA: 'indigo',
      pigmentB: 'crimson',
      baseA: 15,
      baseB: 25,
      targetType: 'pigmentA',
      targetValue: 9,
      expectedA: 9,
      expectedB: 15,
      expectedTotal: 24,
      guideRows: [{ label: '÷5', a: 3, b: 5 }],
      isRoyal: true,
    },
  },
  {
    shiftNumber: 3,
    title: 'Master Alchemist',
    unlockPigment: 'cobalt',
    orders: [
      {
        id: 's3_o1',
        textileName: 'Sunburst Tapestry',
        pigmentA: 'saffron',
        pigmentB: 'crimson',
        baseA: 4,
        baseB: 5,
        targetType: 'total',
        targetValue: 27,
        expectedA: 12,
        expectedB: 15,
        expectedTotal: 27,
        guideRows: [{ label: '×2', a: 8, b: 10 }],
      },
      {
        id: 's3_o2',
        textileName: 'Hearthside Cloak',
        pigmentA: 'saffron',
        pigmentB: 'crimson',
        baseA: 16,
        baseB: 24,
        targetType: 'pigmentB',
        targetValue: 6,
        expectedA: 4,
        expectedB: 6,
        expectedTotal: 10,
        guideRows: [{ label: '÷2', a: 8, b: 12 }],
      },
      {
        id: 's3_o3',
        textileName: 'Verdant Altar Cloth',
        pigmentA: 'indigo',
        pigmentB: 'emerald',
        baseA: 2,
        baseB: 5,
        targetType: 'total',
        targetValue: 28,
        expectedA: 8,
        expectedB: 20,
        expectedTotal: 28,
        guideRows: [{ label: '×2', a: 4, b: 10 }],
      },
    ],
    royalCommission: {
      id: 's3_royal',
      textileName: 'Sovereign Coronation Robe',
      pigmentA: 'saffron',
      pigmentB: 'crimson',
      baseA: 14,
      baseB: 21,
      targetType: 'total',
      targetValue: 25,
      expectedA: 10,
      expectedB: 15,
      expectedTotal: 25,
      guideRows: [{ label: '÷7', a: 2, b: 3 }],
      isRoyal: true,
    },
  },
  {
    shiftNumber: 4,
    title: 'Grand Guildmaster',
    orders: [
      {
        id: 's4_o1',
        textileName: 'Peacock Pavilion',
        pigmentA: 'cobalt',
        pigmentB: 'emerald',
        baseA: 3,
        baseB: 7,
        targetType: 'total',
        targetValue: 30,
        expectedA: 9,
        expectedB: 21,
        expectedTotal: 30,
        guideRows: [{ label: '×2', a: 6, b: 14 }],
      },
      {
        id: 's4_o2',
        textileName: 'Gilded Brocade',
        pigmentA: 'cobalt',
        pigmentB: 'saffron',
        baseA: 18,
        baseB: 12,
        targetType: 'pigmentA',
        targetValue: 9,
        expectedA: 9,
        expectedB: 6,
        expectedTotal: 15,
        guideRows: [{ label: '÷3', a: 6, b: 4 }],
      },
      {
        id: 's4_o3',
        textileName: 'Ceremonial Standard',
        pigmentA: 'crimson',
        pigmentB: 'emerald',
        baseA: 5,
        baseB: 3,
        targetType: 'total',
        targetValue: 32,
        expectedA: 20,
        expectedB: 12,
        expectedTotal: 32,
        guideRows: [{ label: '×2', a: 10, b: 6 }],
      },
    ],
    royalCommission: {
      id: 's4_royal',
      textileName: 'Crown Jewel Tapestry',
      pigmentA: 'cobalt',
      pigmentB: 'crimson',
      baseA: 20,
      baseB: 15,
      targetType: 'total',
      targetValue: 28,
      expectedA: 16,
      expectedB: 12,
      expectedTotal: 28,
      guideRows: [{ label: '÷5', a: 4, b: 3 }],
      isRoyal: true,
    },
  },
];

const MASTER_TEXTILES = [
  'Palace Curtain',
  'Gilded Tapestry',
  'Artisan Mantle',
  'Imperial Banner',
  'Ceremonial Silk',
  'Royal Velvet Trim',
];

const MASTER_PAIRS: [PigmentId, PigmentId][] = [
  ['indigo', 'saffron'],
  ['indigo', 'crimson'],
  ['saffron', 'crimson'],
  ['cobalt', 'emerald'],
  ['cobalt', 'saffron'],
  ['indigo', 'emerald'],
];

const BASE_RATIOS: [number, number][] = [
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 5],
  [2, 5],
  [5, 3],
  [3, 7],
];

export function getShiftDef(shiftNumber: number): ShiftDef {
  if (shiftNumber <= SHIFTS.length) {
    return SHIFTS[shiftNumber - 1];
  }
  // Procedural Grandmaster Shifts for endless replayability
  const seed = shiftNumber * 17;
  const makeOrder = (idx: number, isRoyal = false): RatioOrder => {
    const pair = MASTER_PAIRS[(seed + idx) % MASTER_PAIRS.length];
    const [unitA, unitB] = BASE_RATIOS[(seed + idx * 3) % BASE_RATIOS.length];
    const scaleDown = (idx % 2 === 1) || isRoyal;
    const baseMult = scaleDown ? 3 + ((seed + idx) % 3) : 1;
    const targetMult = scaleDown ? 2 + ((seed + idx) % 2) : 3 + ((seed + idx) % 2);
    const baseA = unitA * baseMult;
    const baseB = unitB * baseMult;
    const expectedA = unitA * targetMult;
    const expectedB = unitB * targetMult;
    const expectedTotal = expectedA + expectedB;
    const targetTypes: ('total' | 'pigmentA' | 'pigmentB')[] = ['total', 'pigmentA', 'pigmentB'];
    const targetType = isRoyal ? 'total' : targetTypes[(seed + idx) % 3];
    const targetValue =
      targetType === 'total'
        ? expectedTotal
        : targetType === 'pigmentA'
          ? expectedA
          : expectedB;

    return {
      id: `s${shiftNumber}_${isRoyal ? 'royal' : 'o' + (idx + 1)}`,
      textileName: isRoyal
        ? `Royal ${MASTER_TEXTILES[(seed + idx) % MASTER_TEXTILES.length]}`
        : MASTER_TEXTILES[(seed + idx) % MASTER_TEXTILES.length],
      pigmentA: pair[0],
      pigmentB: pair[1],
      baseA,
      baseB,
      targetType,
      targetValue,
      expectedA,
      expectedB,
      expectedTotal,
      guideRows: scaleDown
        ? [{ label: `÷${baseMult}`, a: unitA, b: unitB }]
        : [{ label: '×2', a: unitA * 2, b: unitB * 2 }],
      isRoyal,
    };
  };

  return {
    shiftNumber,
    title: `Grand Guildmaster ${shiftNumber - SHIFTS.length + 1}`,
    orders: [makeOrder(0), makeOrder(1), makeOrder(2)],
    royalCommission: makeOrder(3, true),
  };
}
