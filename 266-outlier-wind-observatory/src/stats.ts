import type { BoxHandles, HandleErrorMap, HandleKey, StatsSummary } from './types';

function medianOfSorted(arr: number[]): number {
  const n = arr.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) {
    return arr[mid];
  }
  return (arr[mid - 1] + arr[mid]) / 2;
}

/**
 * Computes exact Grade-6 five-number summary (exclusive median method),
 * arithmetic mean, IQR, Range, MAD, and Tukey 1.5xIQR outlier fences.
 */
export function computeStats(values: number[]): StatsSummary {
  if (values.length === 0) {
    return {
      count: 0,
      sorted: [],
      min: 0,
      q1: 0,
      median: 0,
      q3: 0,
      max: 0,
      iqr: 0,
      range: 0,
      mean: 0,
      mad: 0,
      lowerFence: 0,
      upperFence: 0,
      meanPull: 0,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const min = sorted[0];
  const max = sorted[n - 1];
  const median = medianOfSorted(sorted);

  let lowerHalf: number[];
  let upperHalf: number[];
  if (n === 1) {
    lowerHalf = [sorted[0]];
    upperHalf = [sorted[0]];
  } else if (n % 2 === 1) {
    const mid = Math.floor(n / 2);
    lowerHalf = sorted.slice(0, mid);
    upperHalf = sorted.slice(mid + 1);
  } else {
    const mid = n / 2;
    lowerHalf = sorted.slice(0, mid);
    upperHalf = sorted.slice(mid);
  }

  const q1 = medianOfSorted(lowerHalf);
  const q3 = medianOfSorted(upperHalf);
  const iqr = q3 - q1;
  const range = max - min;

  let sum = 0;
  for (let i = 0; i < n; i++) sum += sorted[i];
  const mean = sum / n;

  let absDevSum = 0;
  for (let i = 0; i < n; i++) absDevSum += Math.abs(sorted[i] - mean);
  const mad = absDevSum / n;

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const meanPull = mean - median;

  return {
    count: n,
    sorted,
    min,
    q1,
    median,
    q3,
    max,
    iqr,
    range,
    mean,
    mad,
    lowerFence,
    upperFence,
    meanPull,
  };
}

export function isOutlierValue(value: number, stats: StatsSummary): boolean {
  if (stats.count < 4) return false;
  return value < stats.lowerFence - 1e-6 || value > stats.upperFence + 1e-6;
}

export function roundHalf(val: number): number {
  return Math.round(val * 2) / 2;
}

export function formatStat(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '--';
  const rounded = Math.round(val * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-6) {
    return decimals === 0 ? String(Math.round(rounded)) : rounded.toFixed(1);
  }
  return rounded.toFixed(decimals);
}

export function formatHalf(val: number): string {
  const r = roundHalf(val);
  return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
}

export const HANDLE_ORDER: HandleKey[] = ['min', 'q1', 'med', 'q3', 'max'];

export function compareHandles(
  handles: BoxHandles,
  stats: StatsSummary
): { valid: boolean; errors: HandleErrorMap; errorCount: number } {
  const target: BoxHandles = {
    min: stats.min,
    q1: stats.q1,
    med: stats.median,
    q3: stats.q3,
    max: stats.max,
  };

  const errors: HandleErrorMap = {};
  let errorCount = 0;

  for (const key of HANDLE_ORDER) {
    const diff = handles[key] - target[key];
    if (Math.abs(diff) > 0.05) {
      errors[key] = diff > 0 ? 'high' : 'low';
      errorCount++;
    }
  }

  return {
    valid: errorCount === 0,
    errors,
    errorCount,
  };
}
