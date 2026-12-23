import { BoothConfig, CompoundOutcome, StageOutcome, TheoChoice } from './types';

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

export function simplifyFraction(num: number, den: number): [number, number] {
  if (den === 0) return [0, 1];
  const g = gcd(num, den);
  return [num / g, den / g];
}

export function formatPct(prob: number): string {
  return `${(prob * 100).toFixed(1)}%`;
}

export const BOOTHS: BoothConfig[] = [
  {
    id: 'booth_1_spinner_coin',
    index: 0,
    name: 'Booth 1: Crimson Wheel & Golden Coin',
    shortName: '1: Wheel & Coin',
    subtitle: '4-Color Spinner + Fair Vintage Coin',
    stage1: {
      name: '4-Color Spinner',
      type: 'spinner',
      outcomes: [
        { id: 'red', label: 'Red', shortLabel: 'R', color: '#D9383A', advertisedWeight: 1, trueWeight: 1 },
        { id: 'blue', label: 'Blue', shortLabel: 'B', color: '#2B6CB0', advertisedWeight: 1, trueWeight: 1 },
        { id: 'gold', label: 'Gold', shortLabel: 'G', color: '#E0A82E', advertisedWeight: 1, trueWeight: 1 },
        { id: 'teal', label: 'Teal', shortLabel: 'T', color: '#1F8A85', advertisedWeight: 1, trueWeight: 1 },
      ],
    },
    stage2: {
      name: 'Golden Coin',
      type: 'coin',
      outcomes: [
        { id: 'heads', label: 'Heads', shortLabel: 'H', color: '#F2C14E', advertisedWeight: 1, trueWeight: 1 },
        { id: 'tails', label: 'Tails', shortLabel: 'T', color: '#B07D3C', advertisedWeight: 1, trueWeight: 1 },
      ],
    },
    targetLabel: 'Red + Heads',
    isFavorable: (s1, s2) => s1 === 'red' && s2 === 'heads',
    isRigged: false,
    auditExplanation:
      'Every sector on the 4-color spinner (1/4) and both coin faces (1/2) are balanced. Theoretical P(Red + Heads) = 1/4 × 1/2 = 1/8 (12.5%), and by the Law of Large Numbers the experimental bars converge right onto 12.5%!',
  },
  {
    id: 'booth_2_die_marbles',
    index: 1,
    name: 'Booth 2: Ivory Die & Velvet Marble Bag',
    shortName: '2: Die & Bag',
    subtitle: '4-Sided Die + 3-Color Marble Pouch',
    stage1: {
      name: '4-Sided Die',
      type: 'die',
      outcomes: [
        { id: '1', label: 'Roll 1', shortLabel: '1', color: '#C84B31', advertisedWeight: 1, trueWeight: 1 },
        { id: '2', label: 'Roll 2', shortLabel: '2', color: '#2D6A4F', advertisedWeight: 1, trueWeight: 1 },
        { id: '3', label: 'Roll 3', shortLabel: '3', color: '#3A506B', advertisedWeight: 1, trueWeight: 1 },
        { id: '4', label: 'Roll 4', shortLabel: '4', color: '#9C4A8B', advertisedWeight: 1, trueWeight: 1 },
      ],
    },
    stage2: {
      name: 'Velvet Marble Bag',
      type: 'marble_bag',
      outcomes: [
        // Advertised as 1 Ruby, 1 Sapphire, 1 Emerald (1/3 each),
        // but the barker stuffed extra Sapphire marbles inside!
        { id: 'ruby', label: 'Ruby', shortLabel: 'Ru', color: '#D62839', advertisedWeight: 1, trueWeight: 1 },
        { id: 'sapphire', label: 'Sapphire', shortLabel: 'Sa', color: '#2563EB', advertisedWeight: 1, trueWeight: 6 },
        { id: 'emerald', label: 'Emerald', shortLabel: 'Em', color: '#16A34A', advertisedWeight: 1, trueWeight: 2 },
      ],
    },
    targetLabel: 'Even (2 or 4) + Ruby',
    isFavorable: (s1, s2) => (s1 === '2' || s1 === '4') && s2 === 'ruby',
    isRigged: true,
    auditExplanation:
      'Busted! The booth advertised 1 Ruby, 1 Sapphire, and 1 Emerald marble (P = 2/4 × 1/3 = 2/12 = 1/6 ≈ 16.7%). In reality, the velvet bag hid 6 Sapphire marbles and only 1 Ruby, slashing experimental wins to ~5.6%!',
  },
  {
    id: 'booth_3_twin_spinners',
    index: 2,
    name: 'Booth 3: Twin Fortune Spinners',
    shortName: '3: Twin Spinners',
    subtitle: 'Double 3-Sector Spinners (Watch Trial 50!)',
    stage1: {
      name: 'Celestial Spinner',
      type: 'spinner',
      outcomes: [
        { id: 'star', label: 'Star', shortLabel: '★', color: '#E09F3E', advertisedWeight: 1, trueWeight: 1, swappedWeight: 1 },
        { id: 'moon', label: 'Moon', shortLabel: '☾', color: '#335C67', advertisedWeight: 1, trueWeight: 1, swappedWeight: 3 },
        { id: 'sun', label: 'Sun', shortLabel: '☀', color: '#C83E37', advertisedWeight: 1, trueWeight: 1, swappedWeight: 6 },
      ],
    },
    stage2: {
      name: 'Multiplier Wheel',
      type: 'spinner',
      outcomes: [
        { id: '1x', label: '1× Prize', shortLabel: '1×', color: '#5E8C61', advertisedWeight: 1, trueWeight: 1, swappedWeight: 6 },
        { id: '2x', label: '2× Prize', shortLabel: '2×', color: '#3B7EA1', advertisedWeight: 1, trueWeight: 1, swappedWeight: 3 },
        { id: '3x', label: '3× Prize', shortLabel: '3×', color: '#B5384B', advertisedWeight: 1, trueWeight: 1, swappedWeight: 1 },
      ],
    },
    targetLabel: 'Star + 3× Prize',
    isFavorable: (s1, s2) => s1 === 'star' && s2 === '3x',
    isRigged: true,
    twist: {
      triggerTrial: 50,
      title: 'MYSTERY MULTIPLIER SWAP!',
      description: 'At 50 trials, a hidden magnet engaged under the wheels—watch the experimental frequencies!',
      changesProbabilities: true,
    },
    auditExplanation:
      'Sneaky! For the first 49 trials the Twin Spinners ran fair (1/3 × 1/3 = 1/9 ≈ 11.1%). At Trial 50, an automatic probability swap engaged hidden magnets under Sun & 1×, tanking Star + 3× down toward 1%!',
  },
  {
    id: 'booth_4_grand_carousel',
    index: 3,
    name: 'Booth 4: Grand Carousel & Carnival Die',
    shortName: '4: Grand Wheel',
    subtitle: '3-Color Spinner + 4-Sided Die + Mystery Bonus',
    stage1: {
      name: 'Carousel Spinner',
      type: 'spinner',
      outcomes: [
        { id: 'crimson', label: 'Crimson', shortLabel: 'Cr', color: '#C92A3E', advertisedWeight: 1, trueWeight: 1 },
        { id: 'gold', label: 'Gold', shortLabel: 'Go', color: '#E2A62B', advertisedWeight: 1, trueWeight: 1 },
        { id: 'royal', label: 'Royal', shortLabel: 'Ro', color: '#3E54AC', advertisedWeight: 1, trueWeight: 1 },
      ],
    },
    stage2: {
      name: 'Carousel Die',
      type: 'die',
      outcomes: [
        { id: '1', label: 'Die 1', shortLabel: '1', color: '#B85D19', advertisedWeight: 1, trueWeight: 1 },
        { id: '2', label: 'Die 2', shortLabel: '2', color: '#2F7D6A', advertisedWeight: 1, trueWeight: 1 },
        { id: '3', label: 'Die 3', shortLabel: '3', color: '#3B639C', advertisedWeight: 1, trueWeight: 1 },
        { id: '4', label: 'Die 4', shortLabel: '4', color: '#993D6B', advertisedWeight: 1, trueWeight: 1 },
      ],
    },
    targetLabel: 'Gold + Die 4',
    isFavorable: (s1, s2) => s1 === 'gold' && s2 === '4',
    isRigged: false,
    twist: {
      triggerTrial: 50,
      title: 'MYSTERY 2× TICKET BONUS!',
      description: 'Double ticket payout active! Check the frequency bars—did the actual odds change?',
      changesProbabilities: false,
    },
    auditExplanation:
      'Sharp auditing! Even when the flashy 2× Mystery Ticket Bonus popped at Trial 50, the underlying probabilities stayed completely fair: P(Gold + 4) = 1/3 × 1/4 = 1/12 (8.3%), and the experimental bars converged right onto gold!',
  },
];

export function getStage1Weights(booth: BoothConfig, customWeights: number[] | null): number[] {
  if (customWeights && customWeights.length === booth.stage1.outcomes.length) {
    return customWeights;
  }
  return booth.stage1.outcomes.map((o) => o.advertisedWeight);
}

export function buildCompoundOutcomes(
  booth: BoothConfig,
  customStage1Weights: number[] | null = null
): CompoundOutcome[] {
  const s1Weights = getStage1Weights(booth, customStage1Weights);
  const s1Total = s1Weights.reduce((a, b) => a + b, 0);
  const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);
  const totalDen = s1Total * s2Total;

  const list: CompoundOutcome[] = [];
  booth.stage1.outcomes.forEach((s1, idx1) => {
    const w1 = s1Weights[idx1];
    booth.stage2.outcomes.forEach((s2) => {
      const w2 = s2.advertisedWeight;
      const num = w1 * w2;
      const [sn, sd] = simplifyFraction(num, totalDen);
      list.push({
        key: `${s1.id}|${s2.id}`,
        s1Id: s1.id,
        s2Id: s2.id,
        s1Label: s1.label,
        s2Label: s2.label,
        s1Short: s1.shortLabel,
        s2Short: s2.shortLabel,
        s1Color: s1.color,
        s2Color: s2.color,
        isFavorable: booth.isFavorable(s1.id, s2.id),
        theoProb: num / totalDen,
        theoNum: sn,
        theoDen: sd,
      });
    });
  });
  return list;
}

export function getTargetTheoretical(
  booth: BoothConfig,
  customStage1Weights: number[] | null = null
): { num: number; den: number; prob: number } {
  const s1Weights = getStage1Weights(booth, customStage1Weights);
  const s1Total = s1Weights.reduce((a, b) => a + b, 0);
  const s2Total = booth.stage2.outcomes.reduce((a, b) => a + b.advertisedWeight, 0);
  const den = s1Total * s2Total;
  let num = 0;
  booth.stage1.outcomes.forEach((s1, i) => {
    booth.stage2.outcomes.forEach((s2) => {
      if (booth.isFavorable(s1.id, s2.id)) {
        num += s1Weights[i] * s2.advertisedWeight;
      }
    });
  });
  const [sn, sd] = simplifyFraction(num, den);
  return { num: sn, den: sd, prob: num / den };
}

export function generateTheoChoices(
  booth: BoothConfig,
  customStage1Weights: number[] | null = null
): TheoChoice[] {
  const target = getTargetTheoretical(booth, customStage1Weights);
  const candidates: Array<[number, number]> = [
    [target.num, target.den],
    [target.num + 1, target.den],
    [target.num, Math.max(2, target.den - 2)],
    [Math.max(1, target.num), target.den + 2],
    [1, Math.max(2, booth.stage1.outcomes.length)],
    [1, Math.max(2, booth.stage2.outcomes.length)],
  ];

  const unique = new Map<string, TheoChoice>();
  const addChoice = (n: number, d: number, isCorrect: boolean) => {
    if (n <= 0 || d <= 0 || n >= d) return;
    const [sn, sd] = simplifyFraction(n, d);
    const key = `${sn}/${sd}`;
    if (!unique.has(key)) {
      unique.set(key, {
        label: `${sn}/${sd}`,
        num: sn,
        den: sd,
        pct: (sn / sd) * 100,
        isCorrect,
      });
    }
  };

  addChoice(target.num, target.den, true);
  for (let i = 1; i < candidates.length && unique.size < 4; i++) {
    addChoice(candidates[i][0], candidates[i][1], false);
  }
  let fallbackDen = 3;
  while (unique.size < 4) {
    addChoice(1, fallbackDen, false);
    fallbackDen++;
  }

  // Deterministic order by ascending probability so choices never jump around
  return Array.from(unique.values()).sort((a, b) => a.pct - b.pct);
}

export function pickWeightedOutcome(
  outcomes: StageOutcome[],
  useSwapped: boolean,
  customWeights: number[] | null
): StageOutcome {
  const weights = outcomes.map((o, i) => {
    if (customWeights && customWeights.length === outcomes.length) {
      return customWeights[i];
    }
    if (useSwapped && o.swappedWeight !== undefined) {
      return o.swappedWeight;
    }
    return o.trueWeight;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < outcomes.length; i++) {
    r -= weights[i];
    if (r <= 0) return outcomes[i];
  }
  return outcomes[outcomes.length - 1];
}

export interface ConvergenceMetrics {
  trials: number;
  targetHits: number;
  targetExpProb: number;
  targetTheoProb: number;
  targetDrift: number;
  maxOutcomeDrift: number;
  converged: boolean;
  diverged: boolean;
}

export function evaluateConvergence(
  outcomes: CompoundOutcome[],
  counts: Record<string, number>,
  trials: number
): ConvergenceMetrics {
  let targetHits = 0;
  let targetTheoProb = 0;
  let maxOutcomeDrift = 0;

  for (const o of outcomes) {
    const c = counts[o.key] || 0;
    const exp = trials > 0 ? c / trials : 0;
    const drift = Math.abs(exp - o.theoProb);
    if (drift > maxOutcomeDrift) maxOutcomeDrift = drift;
    if (o.isFavorable) {
      targetHits += c;
      targetTheoProb += o.theoProb;
    }
  }

  const targetExpProb = trials > 0 ? targetHits / trials : 0;
  const targetDrift = Math.abs(targetExpProb - targetTheoProb);

  // Law of Large Numbers convergence thresholds:
  // Need at least 40 trials; converged if target drift <= 3.8% AND max drift across outcomes <= 6.5%
  const converged = trials >= 40 && targetDrift <= 0.038 && maxOutcomeDrift <= 0.065;
  // Diverged if >= 50 trials and either target drift >= 5.2% or max outcome drift >= 9.5%
  const diverged = trials >= 50 && (targetDrift >= 0.052 || maxOutcomeDrift >= 0.095);

  return {
    trials,
    targetHits,
    targetExpProb,
    targetTheoProb,
    targetDrift,
    maxOutcomeDrift,
    converged,
    diverged,
  };
}
