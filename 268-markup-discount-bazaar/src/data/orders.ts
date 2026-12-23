import { DayConfig, MultiplierCard, OrderSpec } from '../types';

export const CUSTOMER_NAMES = [
  'Clara',
  'Arthur',
  'Mateo',
  'Eleanor',
] as const;

export const DAYS: DayConfig[] = [
  {
    day: 1,
    title: 'Grand Opening',
    subtitle: 'Single-Step Markups & Discounts',
    orders: [
      {
        id: 'd1-o1',
        day: 1,
        customerIndex: 0,
        customerName: 'Clara',
        itemIndex: 0,
        itemName: 'Leather Satchel',
        baseCents: 5000,
        wholesaleCents: 3400,
        steps: [
          { label: '+20% Markup', percent: 20, multiplier: 1.20, kind: 'markup' },
        ],
        distractors: [0.20, 0.80, 1.02, 1.25, 0.90],
        mathInsight: 'A +20% markup means paying 100% + 20% = 120%, which is × 1.20.',
      },
      {
        id: 'd1-o2',
        day: 1,
        customerIndex: 1,
        customerName: 'Arthur',
        itemIndex: 2,
        itemName: 'Silk Scarf',
        baseCents: 4000,
        wholesaleCents: 2000,
        steps: [
          { label: '-25% Flash Sale', percent: -25, multiplier: 0.75, kind: 'discount' },
        ],
        distractors: [0.25, 1.25, 0.85, 0.80, 0.70],
        mathInsight: 'A -25% discount leaves 100% - 25% = 75% of the price, so multiply by × 0.75.',
      },
      {
        id: 'd1-o3',
        day: 1,
        customerIndex: 2,
        customerName: 'Mateo',
        itemIndex: 3,
        itemName: 'Ceramic Teapot',
        baseCents: 6000,
        wholesaleCents: 4000,
        steps: [
          { label: '+15% Markup', percent: 15, multiplier: 1.15, kind: 'markup' },
        ],
        distractors: [0.15, 0.85, 1.50, 1.05, 1.20],
        mathInsight: 'A +15% markup adds 15 hundredths: 1 + 0.15 = × 1.15.',
      },
      {
        id: 'd1-o4',
        day: 1,
        customerIndex: 3,
        customerName: 'Eleanor',
        itemIndex: 4,
        itemName: 'Velvet Hat',
        baseCents: 8000,
        wholesaleCents: 4200,
        steps: [
          { label: '-30% Seasonal Off', percent: -30, multiplier: 0.70, kind: 'discount' },
        ],
        distractors: [0.30, 1.30, 0.80, 0.75, 0.60],
        mathInsight: 'Taking 30% off means keeping 70% of the base price (× 0.70).',
      },
    ],
  },
  {
    day: 2,
    title: 'Boutique Rush',
    subtitle: 'Chained Markups, Discounts, Tax & Tip',
    orders: [
      {
        id: 'd2-o1',
        day: 2,
        customerIndex: 1,
        customerName: 'Arthur',
        itemIndex: 1,
        itemName: 'Brass Pocket Watch',
        baseCents: 5000,
        wholesaleCents: 3400,
        steps: [
          { label: '+20% Markup', percent: 20, multiplier: 1.20, kind: 'markup' },
          { label: '-20% Discount', percent: -20, multiplier: 0.80, kind: 'discount' },
        ],
        distractors: [1.00, 0.20, 1.02, 0.90],
        mathInsight: 'Notice! +20% then -20% gives × 1.20 × 0.80 = × 0.96 ($48.00), NOT back to $50.00!',
      },
      {
        id: 'd2-o2',
        day: 2,
        customerIndex: 0,
        customerName: 'Clara',
        itemIndex: 7,
        itemName: 'Artisan Perfume',
        baseCents: 6000,
        wholesaleCents: 3200,
        steps: [
          { label: '-25% Sale', percent: -25, multiplier: 0.75, kind: 'discount' },
          { label: '+8% Sales Tax', percent: 8, multiplier: 1.08, kind: 'tax' },
        ],
        distractors: [1.80, 0.25, 0.92, 1.25],
        mathInsight: '+8% sales tax is × 1.08 (not × 1.80!). Chained: $60 × 0.75 × 1.08 = $48.60.',
      },
      {
        id: 'd2-o3',
        day: 2,
        customerIndex: 3,
        customerName: 'Eleanor',
        itemIndex: 5,
        itemName: 'Brass Lantern',
        baseCents: 8000,
        wholesaleCents: 5000,
        steps: [
          { label: '+25% Markup', percent: 25, multiplier: 1.25, kind: 'markup' },
          { label: '-20% Coupon', percent: -20, multiplier: 0.80, kind: 'discount' },
        ],
        distractors: [0.75, 1.20, 1.05, 0.20],
        mathInsight: 'Fun fact: +25% (× 1.25) followed by -20% (× 0.80) equals × 1.00 — right back to $80.00!',
      },
      {
        id: 'd2-o4',
        day: 2,
        customerIndex: 2,
        customerName: 'Mateo',
        itemIndex: 6,
        itemName: 'Wool Coat',
        baseCents: 10000,
        wholesaleCents: 6200,
        steps: [
          { label: '-15% Member Off', percent: -15, multiplier: 0.85, kind: 'discount' },
          { label: '+10% Sales Tax', percent: 10, multiplier: 1.10, kind: 'tax' },
        ],
        distractors: [0.15, 0.95, 1.01, 0.90],
        mathInsight: 'Sequential changes multiply: × 0.85 × 1.10 = × 0.935 ($93.50), not -5% ($95.00).',
      },
      {
        id: 'd2-o5',
        day: 2,
        customerIndex: 0,
        customerName: 'Clara',
        itemIndex: 0,
        itemName: 'Leather Satchel',
        baseCents: 4000,
        wholesaleCents: 2400,
        steps: [
          { label: '+25% Gift Wrap', percent: 25, multiplier: 1.25, kind: 'markup' },
          { label: '+15% Service Tip', percent: 15, multiplier: 1.15, kind: 'tip' },
        ],
        distractors: [1.40, 0.85, 0.75, 1.05],
        mathInsight: 'Tip applies to the new subtotal: $40 × 1.25 = $50, then $50 × 1.15 = $57.50 (not +40% = $56).',
      },
    ],
  },
  {
    day: 3,
    title: 'Clearance Madness!',
    subtitle: 'Stacked Coupons, Tax & Tight Margins',
    orders: [
      {
        id: 'd3-o1',
        day: 3,
        customerIndex: 3,
        customerName: 'Eleanor',
        itemIndex: 4,
        itemName: 'Velvet Hat',
        baseCents: 8000,
        wholesaleCents: 4200,
        clearanceEvent: true,
        steps: [
          { label: '-25% Clearance', percent: -25, multiplier: 0.75, kind: 'discount' },
          { label: '-20% Extra Coupon', percent: -20, multiplier: 0.80, kind: 'discount' },
          { label: '+8% Sales Tax', percent: 8, multiplier: 1.08, kind: 'tax' },
        ],
        distractors: [0.55, 1.80, 0.45],
        mathInsight: 'Stacked coupons multiply! -25% then -20% is × 0.75 × 0.80 = × 0.60 (40% off, NOT 45% off!).',
      },
      {
        id: 'd3-o2',
        day: 3,
        customerIndex: 2,
        customerName: 'Mateo',
        itemIndex: 6,
        itemName: 'Wool Coat',
        baseCents: 10000,
        wholesaleCents: 6000,
        clearanceEvent: true,
        steps: [
          { label: '+20% Boutique Markup', percent: 20, multiplier: 1.20, kind: 'markup' },
          { label: '-25% Flash Sale', percent: -25, multiplier: 0.75, kind: 'discount' },
          { label: '+5% Local Tax', percent: 5, multiplier: 1.05, kind: 'tax' },
        ],
        distractors: [1.50, 0.25, 1.00],
        mathInsight: '+5% tax is × 1.05 (not × 1.50). Full chain: $100 × 1.20 × 0.75 × 1.05 = $94.50.',
      },
      {
        id: 'd3-o3',
        day: 3,
        customerIndex: 1,
        customerName: 'Arthur',
        itemIndex: 1,
        itemName: 'Brass Pocket Watch',
        baseCents: 12000,
        wholesaleCents: 6800,
        clearanceEvent: true,
        steps: [
          { label: '-30% Clearance', percent: -30, multiplier: 0.70, kind: 'discount' },
          { label: '-10% VIP Coupon', percent: -10, multiplier: 0.90, kind: 'discount' },
          { label: '+10% Sales Tax', percent: 10, multiplier: 1.10, kind: 'tax' },
        ],
        distractors: [0.60, 0.30, 1.00],
        mathInsight: '-10% then +10% does not cancel out! × 0.70 × 0.90 × 1.10 = × 0.693 → $83.16.',
      },
      {
        id: 'd3-o4',
        day: 3,
        customerIndex: 0,
        customerName: 'Clara',
        itemIndex: 3,
        itemName: 'Ceramic Teapot',
        baseCents: 5000,
        wholesaleCents: 2600,
        clearanceEvent: true,
        steps: [
          { label: '-20% Clearance', percent: -20, multiplier: 0.80, kind: 'discount' },
          { label: '-20% Doorbuster', percent: -20, multiplier: 0.80, kind: 'discount' },
          { label: '+15% Gift Tip', percent: 15, multiplier: 1.15, kind: 'tip' },
        ],
        distractors: [0.60, 0.40, 1.05],
        mathInsight: 'Two -20% coupons multiply to × 0.64 (36% off, not 40% off). Then × 1.15 = $36.80!',
      },
      {
        id: 'd3-o5',
        day: 3,
        customerIndex: 3,
        customerName: 'Eleanor',
        itemIndex: 7,
        itemName: 'Artisan Perfume',
        baseCents: 8000,
        wholesaleCents: 4600,
        clearanceEvent: true,
        steps: [
          { label: '+25% Limited Ed.', percent: 25, multiplier: 1.25, kind: 'markup' },
          { label: '-20% Flash Sale', percent: -20, multiplier: 0.80, kind: 'discount' },
          { label: '+8% Sales Tax', percent: 8, multiplier: 1.08, kind: 'tax' },
        ],
        distractors: [1.13, 0.75, 1.80],
        mathInsight: '× 1.25 × 0.80 = × 1.00, leaving $80.00 before tax — then × 1.08 gives $86.40!',
      },
    ],
  },
];

export function formatCents(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${neg ? '-' : ''}$${dollars}.${rem.toString().padStart(2, '0')}`;
}

export function formatMultiplier(m: number): string {
  return `× ${m.toFixed(2)}`;
}

export function computeExpectedCents(order: OrderSpec): number {
  let val = order.baseCents;
  for (const step of order.steps) {
    val = val * step.multiplier;
  }
  return Math.round(val);
}

/** Deterministic seeded shuffle so card positions feel varied yet reproducible */
function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  const out = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildMultiplierDeck(order: OrderSpec): MultiplierCard[] {
  const raw: number[] = [
    ...order.steps.map((s) => s.multiplier),
    ...order.distractors,
  ].slice(0, 6);

  const shuffled = seededShuffle(raw, order.id);
  return shuffled.map((m, idx) => {
    const pct = Math.round((m - 1) * 100);
    const hint = pct === 0 ? 'no change' : pct > 0 ? `+${pct}%` : `${pct}%`;
    return {
      id: `${order.id}-c${idx}`,
      multiplier: m,
      label: formatMultiplier(m),
      hint,
      used: false,
    };
  });
}
