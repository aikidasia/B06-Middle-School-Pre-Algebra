import type {
  ConservationQuestion,
  GridCell,
  ReserveData,
  RoundConfig,
  SampleRecord,
  SampleStats,
  TileTerrain,
} from '../types';

export const GRID_SIZE = 8;
export const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export const ROUND_CONFIGS: RoundConfig[] = [
  {
    roundNumber: 1,
    missionTitle: 'Mission 1: North Marsh vs. South Marsh',
    baseSampleTarget: 5,
    reserveA: {
      name: 'North Marsh',
      subtitle: 'Cool Sedge Basin · 64 Quadrats',
      targetMean: 4.1,
      spread: 1.5,
      biasBoost: 5,
      shorelineRows: [7],
    },
    reserveB: {
      name: 'South Marsh',
      subtitle: 'Sunlit Lily Basin · 64 Quadrats',
      targetMean: 7.4,
      spread: 1.6,
      biasBoost: 5,
      shorelineRows: [7],
    },
    questionType: 'higher_center',
  },
  {
    roundNumber: 2,
    missionTitle: 'Mission 2: Cypress Bayou vs. Lily Fen',
    baseSampleTarget: 5,
    reserveA: {
      name: 'Cypress Bayou',
      subtitle: 'Sheltered Canal · 64 Quadrats',
      targetMean: 5.5,
      spread: 0.85,
      biasBoost: 5,
      shorelineRows: [7],
    },
    reserveB: {
      name: 'Lily Fen',
      subtitle: 'Patchy Floodplain · 64 Quadrats',
      targetMean: 5.6,
      spread: 3.3,
      biasBoost: 6,
      shorelineRows: [7],
    },
    questionType: 'lower_spread',
  },
  {
    roundNumber: 3,
    missionTitle: 'Mission 3: Emerald Slough vs. Heron Delta',
    baseSampleTarget: 6,
    reserveA: {
      name: 'Emerald Slough',
      subtitle: 'Shallow Peat Marsh · 64 Quadrats',
      targetMean: 3.6,
      spread: 1.3,
      biasBoost: 6,
      shorelineRows: [7],
    },
    reserveB: {
      name: 'Heron Delta',
      subtitle: 'Deep River Delta · 64 Quadrats',
      targetMean: 6.9,
      spread: 1.6,
      biasBoost: 5,
      shorelineRows: [7],
    },
    questionType: 'conservation_grant',
  },
];

// Simple deterministic-friendly PRNG so each reserve has clean, reproducible ecology
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function generateReserve(
  id: 'A' | 'B',
  cfg: RoundConfig['reserveA'],
  seed: number,
): ReserveData {
  const rand = mulberry32(seed);
  const cells: GridCell[][] = [];
  let interiorSum = 0;
  let interiorCount = 0;

  // Decide a couple of side-edge boardwalk piers on col 0 or col 7 in row 5-6 for variety
  const sideTrapLeftRow = 5 + Math.floor(rand() * 2);
  const sideTrapRightRow = 5 + Math.floor(rand() * 2);

  for (let row = 0; row < GRID_SIZE; row++) {
    const rowArr: GridCell[] = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      const isBottomShore = cfg.shorelineRows.includes(row);
      const isSidePier =
        (col === 0 && row === sideTrapLeftRow) ||
        (col === GRID_SIZE - 1 && row === sideTrapRightRow);
      const isBiasTrap = isBottomShore || isSidePier;
      const isDeepInterior = row <= 1;

      let terrain: TileTerrain;
      if (isBiasTrap) {
        terrain = 'shoreline_bias';
      } else {
        const r = rand();
        if (r < 0.36) terrain = 'lilypad';
        else if (r < 0.66) terrain = 'cattail';
        else terrain = 'water';
      }

      // Generate frog count: interior uses targetMean ± spread; bias traps inflate count!
      const u1 = rand();
      const u2 = rand();
      const centered = (u1 + u2 - 1); // triangular distribution in [-1, 1]
      let frogCount: number;
      if (isBiasTrap) {
        frogCount = clampInt(cfg.targetMean + cfg.biasBoost + centered * 1.8, 7, 15);
      } else {
        // For high-spread reserves (Lily Fen), bimodal / wider spread makes IQR clearly larger
        const wideFactor = cfg.spread > 2.5 ? (rand() < 0.5 ? -1 : 1) * (0.45 + rand() * 0.65) : centered;
        frogCount = clampInt(cfg.targetMean + wideFactor * cfg.spread * 1.45, 1, 11);
        interiorSum += frogCount;
        interiorCount += 1;
      }

      rowArr.push({
        col,
        row,
        coordLabel: `${COL_LABELS[col]}${row + 1}`,
        terrain,
        frogCount,
        isBiasTrap,
        sampled: false,
        isDeepInterior,
      });
    }
    cells.push(rowArr);
  }

  // True reserve population is based on the unbiased interior ecology scaled to all 64 quadrats
  const trueMean = interiorCount > 0 ? interiorSum / interiorCount : cfg.targetMean;
  const truePopulation = Math.round(trueMean * GRID_SIZE * GRID_SIZE);

  return {
    id,
    name: cfg.name,
    subtitle: cfg.subtitle,
    accentColor: id === 'A' ? '#34d399' : '#38bdf8',
    gridSize: GRID_SIZE,
    totalQuadrats: GRID_SIZE * GRID_SIZE,
    cells,
    truePopulation,
    trueMean: Number(trueMean.toFixed(2)),
    samples: [],
    estimatedPopulation: null,
    scalingAccuracyPct: 0,
  };
}

function medianOfSorted(sorted: number[]): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeSampleStats(samples: SampleRecord[]): SampleStats {
  if (samples.length === 0) {
    return {
      count: 0,
      sum: 0,
      mean: 0,
      median: 0,
      min: 0,
      max: 0,
      range: 0,
      q1: 0,
      q3: 0,
      iqr: 0,
      biasCount: 0,
    };
  }
  const vals = samples.map((s) => s.frogCount).sort((a, b) => a - b);
  const sum = vals.reduce((acc, v) => acc + v, 0);
  const mean = sum / vals.length;
  const median = medianOfSorted(vals);
  const mid = Math.floor(vals.length / 2);
  const lower = vals.slice(0, mid);
  const upper = vals.length % 2 === 1 ? vals.slice(mid + 1) : vals.slice(mid);
  const q1 = lower.length > 0 ? medianOfSorted(lower) : vals[0];
  const q3 = upper.length > 0 ? medianOfSorted(upper) : vals[vals.length - 1];
  const min = vals[0];
  const max = vals[vals.length - 1];
  const biasCount = samples.filter((s) => s.isBiasTrap).length;

  return {
    count: vals.length,
    sum,
    mean: Number(mean.toFixed(2)),
    median: Number(median.toFixed(1)),
    min,
    max,
    range: max - min,
    q1: Number(q1.toFixed(1)),
    q3: Number(q3.toFixed(1)),
    iqr: Number((q3 - q1).toFixed(1)),
    biasCount,
  };
}

export function buildConservationQuestion(
  round: RoundConfig,
  reserveA: ReserveData,
  reserveB: ReserveData,
): ConservationQuestion {
  const statsA = computeSampleStats(reserveA.samples);
  const statsB = computeSampleStats(reserveB.samples);

  if (round.questionType === 'lower_spread') {
    const spreadDiff = Math.abs(statsA.range - statsB.range);
    let correctId = 'similar';
    let reason = '';
    if (spreadDiff <= 1 && Math.abs(statsA.iqr - statsB.iqr) <= 0.5) {
      correctId = 'similar';
      reason = `Both reserves show nearly identical spread (${reserveA.name} range ${statsA.range}, ${reserveB.name} range ${statsB.range}).`;
    } else if (statsA.range < statsB.range || (statsA.range === statsB.range && statsA.iqr <= statsB.iqr)) {
      correctId = 'A';
      reason = `${reserveA.name} has a tighter cluster on the dot plot (Range ${statsA.range}, IQR ${statsA.iqr}) compared to ${reserveB.name} (Range ${statsB.range}, IQR ${statsB.iqr}).`;
    } else {
      correctId = 'B';
      reason = `${reserveB.name} has a tighter cluster on the dot plot (Range ${statsB.range}, IQR ${statsB.iqr}) compared to ${reserveA.name} (Range ${statsA.range}, IQR ${statsA.iqr}).`;
    }

    return {
      focusLabel: 'Comparing Spread (Range & IQR)',
      prompt: `Look at the spread of both dot plots. Which reserve has MORE CONSISTENT (less spread-out) frog counts across quadrats?`,
      choices: [
        { id: 'A', label: `${reserveA.name} (tighter cluster)` },
        { id: 'B', label: `${reserveB.name} (tighter cluster)` },
        { id: 'similar', label: 'Both have nearly identical spread' },
      ],
      correctChoiceId: correctId,
      explanation: reason,
    };
  }

  if (round.questionType === 'conservation_grant') {
    const diff = statsB.mean - statsA.mean;
    let correctId = 'split';
    let reason = '';
    if (Math.abs(diff) < 0.7) {
      correctId = 'split';
      reason = `Both reserves have very close sample centers (${reserveA.name} mean ${statsA.mean} vs. ${reserveB.name} mean ${statsB.mean}), so splitting the grant is evidence-backed.`;
    } else if (diff > 0) {
      correctId = 'B';
      reason = `${reserveB.name} has a higher center (Mean ${statsB.mean}, Median ${statsB.median}) than ${reserveA.name} (Mean ${statsA.mean}, Median ${statsA.median}), supporting a larger frog population.`;
    } else {
      correctId = 'A';
      reason = `${reserveA.name} has a higher center (Mean ${statsA.mean}, Median ${statsA.median}) than ${reserveB.name} (Mean ${statsB.mean}, Median ${statsB.median}), supporting a larger frog population.`;
    }

    return {
      focusLabel: 'Evidence-Backed Conservation Call',
      prompt: `Based on the center and overlap of the two dot plots, which reserve supports a larger frog population and should receive the primary habitat protection grant?`,
      choices: [
        { id: 'A', label: `Award primary grant to ${reserveA.name}` },
        { id: 'B', label: `Award primary grant to ${reserveB.name}` },
        { id: 'split', label: 'Split grant equally (centers overlap closely)' },
      ],
      correctChoiceId: correctId,
      explanation: reason,
    };
  }

  // Default: higher_center
  const centerDiff = statsB.mean - statsA.mean;
  let correctId = 'similar';
  let reason = '';
  if (Math.abs(centerDiff) < 0.6) {
    correctId = 'similar';
    reason = `Their dot-plot centers are very close (${reserveA.name} mean ${statsA.mean} vs. ${reserveB.name} mean ${statsB.mean}).`;
  } else if (centerDiff > 0) {
    correctId = 'B';
    reason = `${reserveB.name} sits farther right on the number line (Mean ${statsB.mean}, Median ${statsB.median}) than ${reserveA.name} (Mean ${statsA.mean}, Median ${statsA.median}).`;
  } else {
    correctId = 'A';
    reason = `${reserveA.name} sits farther right on the number line (Mean ${statsA.mean}, Median ${statsA.median}) than ${reserveB.name} (Mean ${statsB.mean}, Median ${statsB.median}).`;
  }

  return {
    focusLabel: 'Comparing Center (Mean & Median)',
    prompt: `Compare the centers of the two dot plots. Which reserve has a HIGHER typical frog density per quadrat?`,
    choices: [
      { id: 'A', label: `${reserveA.name} (higher center)` },
      { id: 'B', label: `${reserveB.name} (higher center)` },
      { id: 'similar', label: 'Both have nearly the same typical density' },
    ],
    correctChoiceId: correctId,
    explanation: reason,
  };
}
