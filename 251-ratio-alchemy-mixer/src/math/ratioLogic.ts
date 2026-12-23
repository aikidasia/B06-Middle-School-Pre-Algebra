import { BatchEvaluation, PigmentDef, PigmentId, RatioOrder } from '../types';

export const PIGMENTS: Record<PigmentId, PigmentDef> = {
  indigo: {
    id: 'indigo',
    name: 'Indigo',
    hex: '#283ca8',
    num: 0x283ca8,
    highlightHex: '#6b7ff0',
  },
  saffron: {
    id: 'saffron',
    name: 'Saffron',
    hex: '#f2b305',
    num: 0xf2b305,
    highlightHex: '#ffe073',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson',
    hex: '#c82246',
    num: 0xc82246,
    highlightHex: '#f56e8c',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    hex: '#149456',
    num: 0x149456,
    highlightHex: '#5ce09e',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cobalt',
    hex: '#1668c4',
    num: 0x1668c4,
    highlightHex: '#63afff',
  },
};

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function simplifyRatio(a: number, b: number): [number, number] {
  if (a <= 0 && b <= 0) return [0, 0];
  if (a <= 0) return [0, 1];
  if (b <= 0) return [1, 0];
  const d = gcd(a, b);
  return [a / d, b / d];
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

/**
 * Curated midpoint jewel-toned colors for pigment pairs so physical dye mixing
 * (like Indigo + Saffron -> Luminous Jade/Teal) looks vibrant instead of muddy gray.
 */
function getPairMidpointHex(a: PigmentId, b: PigmentId): string {
  const pair = [a, b].sort().join('+');
  switch (pair) {
    case 'indigo+saffron':
      return '#1a8666'; // Jewel Viridian / Peacock Jade
    case 'crimson+indigo':
      return '#7b257d'; // Royal Amethyst
    case 'crimson+saffron':
      return '#e66712'; // Sunburst Amber
    case 'emerald+indigo':
      return '#156a88'; // Deep Cerulean Teal
    case 'cobalt+emerald':
      return '#12858f'; // Aegean Turquoise
    case 'crimson+emerald':
      return '#8a5228'; // Imperial Bronze-Garnet
    case 'cobalt+saffron':
      return '#22965c'; // Mediterranean Malachite
    case 'cobalt+crimson':
      return '#6d3094'; // Sovereign Violet
    default:
      return '#5c6b73';
  }
}

/**
 * Mixes two pigments by their part quantities (a, b) through a vibrant midpoint
 * so exact ratios yield rich jewel tones and off-spec ratios visibly shift hue.
 */
export function mixPigmentColors(
  pigmentA: PigmentId,
  pigmentB: PigmentId,
  amountA: number,
  amountB: number,
): { hex: string; num: number } {
  const total = amountA + amountB;
  if (total <= 0) {
    return { hex: '#4a3525', num: 0x4a3525 };
  }
  const fracB = Math.max(0, Math.min(1, amountB / total));
  const rgbA = hexToRgb(PIGMENTS[pigmentA].hex);
  const rgbB = hexToRgb(PIGMENTS[pigmentB].hex);
  const rgbMid = hexToRgb(getPairMidpointHex(pigmentA, pigmentB));

  let r: number;
  let g: number;
  let b: number;
  if (fracB <= 0.5) {
    const t = fracB * 2;
    r = rgbA[0] + (rgbMid[0] - rgbA[0]) * t;
    g = rgbA[1] + (rgbMid[1] - rgbA[1]) * t;
    b = rgbA[2] + (rgbMid[2] - rgbA[2]) * t;
  } else {
    const t = (fracB - 0.5) * 2;
    r = rgbMid[0] + (rgbB[0] - rgbMid[0]) * t;
    g = rgbMid[1] + (rgbB[1] - rgbMid[1]) * t;
    b = rgbMid[2] + (rgbB[2] - rgbMid[2]) * t;
  }

  const hex = rgbToHex(r, g, b);
  return { hex, num: hexToNumber(hex) };
}

export function evaluateBatch(
  order: RatioOrder,
  pouredA: number,
  pouredB: number,
  rinsesThisOrder: number,
): BatchEvaluation {
  const nameA = PIGMENTS[order.pigmentA].name;
  const nameB = PIGMENTS[order.pigmentB].name;
  const pouredTotal = pouredA + pouredB;

  const targetColor = mixPigmentColors(
    order.pigmentA,
    order.pigmentB,
    order.baseA,
    order.baseB,
  );
  const pouredColor = mixPigmentColors(
    order.pigmentA,
    order.pigmentB,
    pouredA,
    pouredB,
  );

  const [sBaseA, sBaseB] = simplifyRatio(order.baseA, order.baseB);
  const [sPourA, sPourB] = simplifyRatio(pouredA, pouredB);
  const simplifiedBase = `${sBaseA} : ${sBaseB}`;
  const simplifiedPoured = `${sPourA} : ${sPourB}`;

  const isRatioEquivalent =
    pouredA > 0 &&
    pouredB > 0 &&
    pouredA * order.baseB === pouredB * order.baseA;

  const matchesVolume =
    pouredA === order.expectedA && pouredB === order.expectedB;

  if (isRatioEquivalent && matchesVolume) {
    const baseStars = rinsesThisOrder === 0 ? 3 : rinsesThisOrder === 1 ? 2 : 1;
    const starsEarned = order.isRoyal ? baseStars + 2 : baseStars;
    return {
      status: 'perfect',
      pouredA,
      pouredB,
      pouredTotal,
      expectedA: order.expectedA,
      expectedB: order.expectedB,
      expectedTotal: order.expectedTotal,
      targetColorHex: targetColor.hex,
      pouredColorHex: pouredColor.hex,
      targetColorNum: targetColor.num,
      pouredColorNum: pouredColor.num,
      title: order.isRoyal ? 'Royal Shade Perfected!' : 'Perfect Equivalent Ratio!',
      message: `${pouredA} : ${pouredB} simplifies to ${simplifiedBase} and fills the exact ${order.expectedTotal} L vat.`,
      starsEarned,
      simplifiedBase,
      simplifiedPoured,
    };
  }

  if (isRatioEquivalent && !matchesVolume) {
    const tooSmall = pouredTotal < order.expectedTotal;
    const scaleHint = tooSmall
      ? `Scale both parts UP to reach ${order.expectedTotal} L.`
      : `Scale both parts DOWN to reach ${order.expectedTotal} L.`;
    return {
      status: 'wrong_volume',
      pouredA,
      pouredB,
      pouredTotal,
      expectedA: order.expectedA,
      expectedB: order.expectedB,
      expectedTotal: order.expectedTotal,
      targetColorHex: targetColor.hex,
      pouredColorHex: pouredColor.hex,
      targetColorNum: targetColor.num,
      pouredColorNum: pouredColor.num,
      title: tooSmall ? 'Right Shade, Vat Underfilled!' : 'Right Shade, Too Much Dye!',
      message: `Your ratio ${pouredA}:${pouredB} matches ${simplifiedBase}, but total volume is ${pouredTotal} L instead of ${order.expectedTotal} L. ${scaleHint}`,
      starsEarned: 0,
      simplifiedBase,
      simplifiedPoured,
    };
  }

  // Out-of-proportion batch
  let reason = '';
  if (pouredA === 0 || pouredB === 0) {
    const missing = pouredA === 0 ? nameA : nameB;
    reason = `Missing ${missing}! Both pigments are needed for a ${order.baseA}:${order.baseB} ratio.`;
  } else {
    // Compare pouredA/pouredB vs baseA/baseB
    const crossDiff = pouredA * order.baseB - pouredB * order.baseA;
    if (crossDiff > 0) {
      reason = `Too much ${nameA}! Expected ${simplifiedBase}, poured ${pouredA}:${pouredB} (${simplifiedPoured}). Multiply or divide both parts by the same factor.`;
    } else {
      reason = `Too much ${nameB}! Expected ${simplifiedBase}, poured ${pouredA}:${pouredB} (${simplifiedPoured}). Multiply or divide both parts by the same factor.`;
    }
  }

  return {
    status: 'off_ratio',
    pouredA,
    pouredB,
    pouredTotal,
    expectedA: order.expectedA,
    expectedB: order.expectedB,
    expectedTotal: order.expectedTotal,
    targetColorHex: targetColor.hex,
    pouredColorHex: pouredColor.hex,
    targetColorNum: targetColor.num,
    pouredColorNum: pouredColor.num,
    title: 'Shade Off-Spec — Batch Fizzed!',
    message: reason,
    starsEarned: 0,
    simplifiedBase,
    simplifiedPoured,
  };
}
