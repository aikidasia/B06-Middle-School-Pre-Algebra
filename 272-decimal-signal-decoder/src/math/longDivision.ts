import type { DivisionStep, SignalAnalysis } from '../types';

/**
 * Analyzes a positive rational number numerator/denominator via exact integer long division.
 */
export function analyzeFraction(numerator: number, denominator: number): SignalAnalysis {
  const integerPart = Math.floor(numerator / denominator);
  const initialRemainder = numerator % denominator;

  if (initialRemainder === 0) {
    return {
      numerator,
      denominator,
      integerPart,
      initialRemainder: 0,
      isTerminating: true,
      nonRepeating: '',
      repeating: '',
      cycleStartDigitIndex: -1,
      cycleEndDigitIndex: -1,
      minStepsToResolve: 0,
    };
  }

  const seenRemainderAtDigit = new Map<number, number>();
  const digits: string[] = [];
  let rem = initialRemainder;

  while (rem !== 0 && !seenRemainderAtDigit.has(rem)) {
    seenRemainderAtDigit.set(rem, digits.length);
    const dividend = rem * 10;
    const digit = Math.floor(dividend / denominator);
    digits.push(String(digit));
    rem = dividend % denominator;
  }

  if (rem === 0) {
    return {
      numerator,
      denominator,
      integerPart,
      initialRemainder,
      isTerminating: true,
      nonRepeating: digits.join(''),
      repeating: '',
      cycleStartDigitIndex: -1,
      cycleEndDigitIndex: -1,
      minStepsToResolve: digits.length,
    };
  }

  const cycleStart = seenRemainderAtDigit.get(rem)!;
  const nonRepeating = digits.slice(0, cycleStart).join('');
  const repeating = digits.slice(cycleStart).join('');
  const cycleEnd = digits.length - 1;

  return {
    numerator,
    denominator,
    integerPart,
    initialRemainder,
    isTerminating: false,
    nonRepeating,
    repeating,
    cycleStartDigitIndex: cycleStart,
    cycleEndDigitIndex: cycleEnd,
    minStepsToResolve: digits.length,
  };
}

/**
 * Computes the next single step of long division given prior steps.
 */
export function computeNextDivisionStep(
  numerator: number,
  denominator: number,
  priorSteps: DivisionStep[],
): DivisionStep | null {
  const index = priorSteps.length;
  const incomingRemainder =
    index === 0 ? numerator % denominator : priorSteps[index - 1].remainder;

  if (incomingRemainder === 0) {
    return null;
  }

  const dividend = incomingRemainder * 10;
  const digit = Math.floor(dividend / denominator);
  const product = digit * denominator;
  const remainder = dividend - product;

  // Check if this new `remainder` matches any incomingRemainder from steps 0..index
  let matchedStartIndex = -1;
  if (remainder !== 0) {
    // Step 0's incomingRemainder is initialRemainder, step k's incomingRemainder is priorSteps[k].incomingRemainder
    if (remainder === incomingRemainder) {
      matchedStartIndex = index;
    } else {
      for (let i = 0; i < priorSteps.length; i++) {
        if (priorSteps[i].incomingRemainder === remainder) {
          matchedStartIndex = i;
          break;
        }
      }
    }
  }

  return {
    index,
    incomingRemainder,
    dividend,
    digit,
    product,
    remainder,
    isZero: remainder === 0,
    matchedStartIndex,
  };
}

export interface ValidationResult {
  valid: boolean;
  reason: string;
  previewDecimal?: string;
}

/**
 * Validates whether a player's vinculum selection [selStart, selEnd] (0-indexed inclusive over
 * fractional digits) matches the true repeating decimal of the signal.
 */
export function validateVinculumSelection(
  analysis: SignalAnalysis,
  steps: DivisionStep[],
  selStart: number,
  selEnd: number,
): ValidationResult {
  if (analysis.isTerminating) {
    return {
      valid: false,
      reason: 'SIGNAL TERMINATES CLEANLY — NO REPEAT BAR NEEDED',
    };
  }

  if (steps.length < analysis.minStepsToResolve) {
    return {
      valid: false,
      reason: 'STEP FURTHER UNTIL REMAINDER REPEATS',
    };
  }

  const digits = steps.map((s) => String(s.digit)).join('');
  const a = Math.min(selStart, selEnd);
  const b = Math.max(selStart, selEnd);

  if (a < 0 || b >= digits.length) {
    return {
      valid: false,
      reason: 'SELECT THE RECURRING DIGITS ON THE RIBBON',
    };
  }

  // Exact canonical match: starts at cycleStartDigitIndex and ends at cycleEndDigitIndex
  if (a === analysis.cycleStartDigitIndex && b === analysis.cycleEndDigitIndex) {
    return {
      valid: true,
      reason: 'CYCLE LOCKED — EXACT VINCULUM MATCH',
    };
  }

  // Check if the selected block represents the same infinite decimal (e.g. shifted or doubled)
  const chosenPrefix = digits.slice(0, a);
  const chosenBlock = digits.slice(a, b + 1);
  const expandedChosen = buildExpandedDigits(chosenPrefix, chosenBlock, 12);
  const expandedTrue = buildExpandedDigits(analysis.nonRepeating, analysis.repeating, 12);

  if (expandedChosen === expandedTrue) {
    if (a > analysis.cycleStartDigitIndex) {
      return {
        valid: false,
        reason: `START BAR EARLIER — CYCLE BEGINS AT DIGIT ${analysis.cycleStartDigitIndex + 1}`,
      };
    }
    return {
      valid: false,
      reason: 'REDUCE BAR — USE SHORTEST REPEATING BLOCK',
    };
  }

  const preview = `${analysis.integerPart}.${chosenPrefix}${chosenBlock}${chosenBlock.slice(0, Math.min(3, chosenBlock.length))}...`;
  return {
    valid: false,
    reason: `SCRAMBLED — BAR READS ${preview} ≠ ${analysis.numerator}/${analysis.denominator}`,
    previewDecimal: preview,
  };
}

function buildExpandedDigits(prefix: string, block: string, len: number): string {
  let out = prefix;
  while (out.length < len) {
    out += block;
  }
  return out.slice(0, len);
}

/**
 * Formats a signal's verified decimal string with Unicode combining overline for ledger/display.
 */
export function formatDecimalPlain(analysis: SignalAnalysis): string {
  if (analysis.isTerminating) {
    return analysis.nonRepeating.length > 0
      ? `${analysis.integerPart}.${analysis.nonRepeating}`
      : `${analysis.integerPart}`;
  }
  return `${analysis.integerPart}.${analysis.nonRepeating}[${analysis.repeating}]`;
}
