import type { Beacon, ParsedEquation } from './types';

export const GRID_MIN = -8;
export const GRID_MAX = 8;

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

export function reduceFraction(rise: number, run: number): { rise: number; run: number } {
  if (run === 0) return { rise: 0, run: 1 };
  let n = Math.round(rise);
  let d = Math.round(run);
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) return { rise: 0, run: 1 };
  const g = gcd(n, d);
  return { rise: n / g, run: d / g };
}

export function formatSlope(rise: number, run: number): string {
  const { rise: n, run: d } = reduceFraction(rise, run);
  if (n === 0) return '0';
  if (d === 1) return `${n}`;
  return `${n}/${d}`;
}

export function formatEquation(rise: number, run: number, b: number): string {
  const { rise: n, run: d } = reduceFraction(rise, run);
  const bInt = Math.round(b);

  if (n === 0) {
    return `y = ${bInt}`;
  }

  let slopePart: string;
  if (d === 1) {
    if (n === 1) slopePart = 'x';
    else if (n === -1) slopePart = '-x';
    else slopePart = `${n}x`;
  } else {
    slopePart = `${n}/${d}x`;
  }

  if (bInt === 0) {
    return `y = ${slopePart}`;
  }
  if (bInt > 0) {
    return `y = ${slopePart} + ${bInt}`;
  }
  return `y = ${slopePart} - ${Math.abs(bInt)}`;
}

/**
 * Perpendicular distance from point (px, py) to line y = (rise/run)*x + b.
 * Line in standard form: (rise)*x - (run)*y + (run*b) = 0
 */
export function pointLineDistance(
  px: number,
  py: number,
  rise: number,
  run: number,
  b: number,
): number {
  const A = rise;
  const B = -run;
  const C = run * b;
  const denom = Math.hypot(A, B);
  if (denom < 1e-9) return Infinity;
  return Math.abs(A * px + B * py + C) / denom;
}

export function evaluateLine(x: number, rise: number, run: number, b: number): number {
  return (rise / run) * x + b;
}

function parseNumberOrFraction(token: string): { num: number; den: number } | null {
  const clean = token.trim();
  if (!clean) return null;

  if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length !== 2) return null;
    const n = Number(parts[0]);
    const d = Number(parts[1]);
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
    if (!Number.isInteger(n) || !Number.isInteger(d)) return null;
    const red = reduceFraction(n, d);
    return { num: red.rise, den: red.run };
  }

  const val = Number(clean);
  if (!Number.isFinite(val)) return null;
  if (Number.isInteger(val)) return { num: val, den: 1 };

  // Convert clean decimals (e.g. 0.5, -1.5, 0.25, 0.75) to fraction with denominator up to 8
  for (let d = 1; d <= 8; d++) {
    const n = Math.round(val * d);
    if (Math.abs(n / d - val) < 1e-4) {
      const red = reduceFraction(n, d);
      return { num: red.rise, den: red.run };
    }
  }
  return null;
}

/**
 * Parses a Grade 8 linear equation in slope-intercept form.
 * Accepts: "y = 2/3x - 1", "y = -x + 4", "2x - 3", "y = 3", "y = 4 - 1/2x", etc.
 */
export function parseEquation(raw: string): ParsedEquation {
  const s0 = raw.replace(/\s+/g, '').replace(/−/g, '-').toLowerCase();
  if (!s0) {
    return { valid: false, rise: 0, run: 1, b: 0, error: 'Enter an equation like y = 2x - 1' };
  }

  let rhs = s0;
  if (s0.includes('=')) {
    const halves = s0.split('=');
    if (halves.length !== 2) {
      return { valid: false, rise: 0, run: 1, b: 0, error: 'Use a single "=" sign' };
    }
    if (halves[0] === 'y') {
      rhs = halves[1];
    } else if (halves[1] === 'y') {
      rhs = halves[0];
    } else {
      return { valid: false, rise: 0, run: 1, b: 0, error: 'Start with y = ...' };
    }
  }

  if (!rhs) {
    return { valid: false, rise: 0, run: 1, b: 0, error: 'Incomplete equation after =' };
  }

  // Tokenize additive terms (keeping leading signs)
  const terms: string[] = [];
  let cur = '';
  for (let i = 0; i < rhs.length; i++) {
    const ch = rhs[i];
    if ((ch === '+' || ch === '-') && i > 0 && rhs[i - 1] !== '/') {
      if (cur) terms.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  if (cur) terms.push(cur);

  let hasX = false;
  let slopeNum = 0;
  let slopeDen = 1;
  let bVal = 0;

  for (const term of terms) {
    if (term.includes('x')) {
      if (hasX) {
        return { valid: false, rise: 0, run: 1, b: 0, error: 'Combine x terms into a single mx' };
      }
      hasX = true;
      // Support forms: x, +x, -x, 2x, -2/3x, (2/3)x, 2x/3
      let coefStr = term.replace(/[()]/g, '');
      const fracWithXInNum = coefStr.match(/^([+-]?\d*)x\/(\d+)$/);
      if (fracWithXInNum) {
        const nPart = fracWithXInNum[1];
        const n = nPart === '' || nPart === '+' ? 1 : nPart === '-' ? -1 : Number(nPart);
        const d = Number(fracWithXInNum[2]);
        if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) {
          return { valid: false, rise: 0, run: 1, b: 0, error: 'Invalid slope fraction' };
        }
        const red = reduceFraction(n, d);
        slopeNum = red.rise;
        slopeDen = red.run;
      } else {
        if (!coefStr.endsWith('x')) {
          return { valid: false, rise: 0, run: 1, b: 0, error: 'Write slope before x (e.g. 2/3x)' };
        }
        coefStr = coefStr.slice(0, -1);
        if (coefStr === '' || coefStr === '+') {
          slopeNum = 1;
          slopeDen = 1;
        } else if (coefStr === '-') {
          slopeNum = -1;
          slopeDen = 1;
        } else {
          const parsed = parseNumberOrFraction(coefStr);
          if (!parsed) {
            return { valid: false, rise: 0, run: 1, b: 0, error: 'Use integer or simple fraction slope' };
          }
          slopeNum = parsed.num;
          slopeDen = parsed.den;
        }
      }
    } else {
      const parsed = parseNumberOrFraction(term);
      if (!parsed || parsed.den !== 1) {
        return { valid: false, rise: 0, run: 1, b: 0, error: 'y-intercept (b) must be an integer' };
      }
      bVal += parsed.num;
    }
  }

  if (bVal < GRID_MIN || bVal > GRID_MAX) {
    return {
      valid: false,
      rise: 0,
      run: 1,
      b: 0,
      error: `y-intercept must be between ${GRID_MIN} and ${GRID_MAX}`,
    };
  }
  if (Math.abs(slopeNum) > 12 || slopeDen > 12) {
    return { valid: false, rise: 0, run: 1, b: 0, error: 'Slope values out of array range' };
  }

  const red = reduceFraction(slopeNum, slopeDen);
  return { valid: true, rise: red.rise, run: red.run, b: bVal };
}

export function diagnoseMiss(
  rise: number,
  run: number,
  b: number,
  beacons: Beacon[],
  targetRise: number,
  targetRun: number,
  targetB: number,
): string {
  const playerSlope = rise / run;
  const targetSlope = targetRise / targetRun;
  const hasDrifting = beacons.some((bc) => Boolean(bc.drift));

  const slopeMatch = Math.abs(playerSlope - targetSlope) < 1e-4;
  const signInverted =
    targetSlope !== 0 &&
    Math.abs(playerSlope + targetSlope) < 1e-4;
  const bMatch = b === targetB;

  if (slopeMatch && bMatch && hasDrifting) {
    return 'MISS — Equation locked! Time FIRE as the drifting beacon crosses the beam.';
  }
  if (signInverted && bMatch) {
    return 'MISS — Slope sign inverted! Check + vs − direction.';
  }
  if (slopeMatch && !bMatch) {
    return 'MISS — Parallel beam! Adjust the y-intercept (b).';
  }
  if (!slopeMatch && bMatch) {
    return 'MISS — y-intercept (b) is right; tune slope (rise / run).';
  }
  if (signInverted && !bMatch) {
    return 'MISS — Check slope sign (±) and y-intercept (b).';
  }

  const aligned = beacons.filter((bc) => bc.aligned).length;
  if (aligned > 0) {
    return `MISS — ${aligned}/${beacons.length} beacons threaded. Check slope & intercept.`;
  }
  return 'MISS — Adjust y-intercept (b) and slope (rise / run) to align.';
}
