import type { ExpressionPart, RationalFactor, EvaluationResult, SignStep } from '../types';

export function makeFactor(label: string, value: number): RationalFactor {
  return {
    label,
    value,
    isNegative: value < 0,
  };
}

export function formatCoord(val: number): string {
  const rounded = Math.abs(val) < 1e-9 ? 0 : Math.round(val * 100) / 100;
  if (rounded === 0) return '0';
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded}`;
}

/**
 * Evaluates the level's expression with the player's currently selected slot factors.
 * Handles left-to-right multiplication & division (and parenthesized first pairs)
 * and builds the step-by-step sign-flip cascade for visual & educational feedback.
 */
export function evaluateExpression(
  parts: ExpressionPart[],
  slotValues: (RationalFactor | null)[],
): EvaluationResult {
  const steps: SignStep[] = [];
  let heading: 1 | -1 = 1;
  let negativeCount = 0;
  let complete = true;

  // First pass: collect sign-flip cascade for all filled factors
  for (const part of parts) {
    let f: RationalFactor | null = null;
    if (part.kind === 'fixed' && part.factor) {
      f = part.factor;
    } else if (part.kind === 'slot' && part.slotIndex !== undefined) {
      f = slotValues[part.slotIndex] ?? null;
      if (!f) complete = false;
    }

    if (f) {
      const flipped = f.isNegative;
      if (flipped) {
        negativeCount += 1;
        heading = heading === 1 ? -1 : 1;
      }
      steps.push({
        label: f.label,
        value: f.value,
        isNegative: f.isNegative,
        flipped,
        headingAfter: heading,
      });
    }
  }

  let value: number | null = null;
  let valid = true;

  if (complete) {
    // Evaluate left-to-right (all our levels use standard left-associative mul/div or explicit parens on first pair)
    let acc: number | null = null;
    let pendingOp: 'mul' | 'div' = 'mul';

    for (const part of parts) {
      if (part.kind === 'op' && part.op) {
        pendingOp = part.op;
        continue;
      }
      let f: RationalFactor | null = null;
      if (part.kind === 'fixed' && part.factor) {
        f = part.factor;
      } else if (part.kind === 'slot' && part.slotIndex !== undefined) {
        f = slotValues[part.slotIndex] ?? null;
      }
      if (!f) continue;

      if (acc === null) {
        acc = f.value;
      } else if (pendingOp === 'mul') {
        acc = acc * f.value;
      } else {
        if (Math.abs(f.value) < 1e-9) {
          valid = false;
          acc = null;
          break;
        }
        acc = acc / f.value;
      }
    }

    if (acc !== null && valid) {
      // Snap tiny floating-point noise
      value = Math.round(acc * 10000) / 10000;
    }
  }

  const parityText =
    negativeCount === 0
      ? '0 negatives → +Forward'
      : negativeCount % 2 === 1
        ? `${negativeCount} negative${negativeCount > 1 ? 's' : ''} (odd) → 180° Reverse (-)`
        : `${negativeCount} negatives (even) → +Forward`;

  const summaryText = complete ? parityText : `Preview: ${parityText}`;

  return {
    complete,
    valid,
    value,
    negativeCount,
    finalHeading: heading,
    steps,
    summaryText,
  };
}
