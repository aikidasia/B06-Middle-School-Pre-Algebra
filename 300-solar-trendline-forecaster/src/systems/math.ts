import type { ResidualStats, ScatterPoint } from '../types';

export function computeLineFromHandles(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { slope: number; intercept: number } {
  const dx = Math.abs(x2 - x1) < 1e-4 ? 1e-4 : x2 - x1;
  const slope = (y2 - y1) / dx;
  const intercept = y1 - slope * x1;
  return { slope, intercept };
}

export function computeOLS(points: ScatterPoint[]): { slope: number; intercept: number } {
  const clean = points.filter((p) => !p.isOutlier);
  const n = clean.length;
  if (n < 2) return { slope: 0, intercept: 0 };
  let sumX = 0;
  let sumY = 0;
  for (const p of clean) {
    sumX += p.x;
    sumY += p.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let den = 0;
  for (const p of clean) {
    const dx = p.x - meanX;
    num += dx * (p.y - meanY);
    den += dx * dx;
  }
  const slope = den < 1e-6 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  return { slope, intercept };
}

export function evaluateResiduals(
  points: ScatterPoint[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  yRange: number
): ResidualStats {
  const { slope, intercept } = computeLineFromHandles(x1, y1, x2, y2);
  const ols = computeOLS(points);
  const clean = points.filter((p) => !p.isOutlier);

  let aboveCount = 0;
  let belowCount = 0;
  let onLineCount = 0;
  let sumSigned = 0;
  let sumSq = 0;
  let optSumSq = 0;
  const onLineEps = yRange * 0.012;

  for (const p of clean) {
    const pred = slope * p.x + intercept;
    const res = p.y - pred;
    sumSigned += res;
    sumSq += res * res;
    if (res > onLineEps) aboveCount++;
    else if (res < -onLineEps) belowCount++;
    else onLineCount++;

    const optPred = ols.slope * p.x + ols.intercept;
    const optRes = p.y - optPred;
    optSumSq += optRes * optRes;
  }

  const n = Math.max(1, clean.length);
  const rmse = Math.sqrt(sumSq / n);
  const optimalRmse = Math.sqrt(optSumSq / n);
  const meanSignedResidual = sumSigned / n;

  // Score 0..100 based on how close player's RMSE is to optimal OLS RMSE
  const excessRmse = Math.max(0, rmse - optimalRmse);
  const normError = excessRmse / (yRange * 0.22);
  const fitScore = Math.max(0, Math.min(100, Math.round(100 * Math.exp(-normError * normError * 2.2))));

  // Balanced when residuals are reasonably split above/below AND RMSE is close to optimal
  const splitDiff = Math.abs(aboveCount - belowCount);
  const isBalanced =
    fitScore >= 78 &&
    splitDiff <= Math.max(3, Math.ceil(n * 0.35)) &&
    Math.abs(meanSignedResidual) <= yRange * 0.065;

  return {
    slope,
    intercept,
    aboveCount,
    belowCount,
    onLineCount,
    meanSignedResidual,
    rmse,
    optimalSlope: ols.slope,
    optimalIntercept: ols.intercept,
    optimalRmse,
    fitScore,
    isBalanced,
  };
}

export function formatEquation(slope: number, intercept: number): string {
  const m = Math.abs(slope) < 0.005 ? 0 : slope;
  const b = Math.abs(intercept) < 0.05 ? 0 : intercept;
  const mStr = Math.abs(m) >= 10 ? m.toFixed(1) : m.toFixed(2);
  const bAbs = Math.abs(b).toFixed(1);
  const sign = b >= 0 ? '+' : '−';
  return `y = ${mStr}x ${sign} ${bAbs}`;
}
