import type { BalanceOp, EquationEval, EquationState, ExprNode, LevelSpec, Side, SolutionType } from '../types';

let _uid = 1;
function nextId(prefix = 'n'): string {
  return `${prefix}_${_uid++}`;
}

export function cloneEquation(eq: EquationState): EquationState {
  return {
    left: eq.left.map((n) => ({ ...n })),
    right: eq.right.map((n) => ({ ...n })),
  };
}

export function buildEquationFromSpec(spec: LevelSpec): EquationState {
  return {
    left: spec.initial.left.map((n) => ({ ...n, id: nextId('L') } as ExprNode)),
    right: spec.initial.right.map((n) => ({ ...n, id: nextId('R') } as ExprNode)),
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function formatFraction(num: number, den: number): string {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  const rn = num / g;
  const rd = den / g;
  if (rd === 1) return `${rn}`;
  return `${rn}/${rd}`;
}

export function computeSideTotals(nodes: ExprNode[]): { x: number; c: number } {
  let x = 0;
  let c = 0;
  for (const n of nodes) {
    if (n.kind === 'var') {
      x += n.coeff;
    } else if (n.kind === 'const') {
      c += n.value;
    } else {
      x += n.coeff * n.xCoeff;
      c += n.coeff * n.constant;
    }
  }
  return { x, c };
}

function hasCombinableLikeTerms(nodes: ExprNode[]): boolean {
  let varCount = 0;
  let constCount = 0;
  for (const n of nodes) {
    if (n.kind === 'var') varCount++;
    else if (n.kind === 'const') constCount++;
  }
  return varCount >= 2 || constCount >= 2;
}

function normalizeZeroSide(nodes: ExprNode[], side: Side): ExprNode[] {
  const cleaned = nodes.filter((n) => {
    if (n.kind === 'var') return n.coeff !== 0;
    if (n.kind === 'const') return n.value !== 0;
    return n.coeff !== 0;
  });
  if (cleaned.length === 0) {
    return [{ kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: 0 }];
  }
  return cleaned;
}

export function evaluateEquation(eq: EquationState): EquationEval {
  const leftTot = computeSideTotals(eq.left);
  const rightTot = computeSideTotals(eq.right);
  const netX = leftTot.x - rightTot.x;
  const netC = rightTot.c - leftTot.c;

  let solutionType: SolutionType;
  let uniqueValue: number | null = null;
  let uniqueLabel: string | null = null;

  if (netX !== 0) {
    solutionType = 'unique';
    uniqueValue = netC / netX;
    uniqueLabel = formatFraction(netC, netX);
  } else if (netC === 0) {
    solutionType = 'infinite';
  } else {
    solutionType = 'none';
  }

  const hasGroups = eq.left.some((n) => n.kind === 'group') || eq.right.some((n) => n.kind === 'group');
  const canCombineLeft = hasCombinableLikeTerms(eq.left);
  const canCombineRight = hasCombinableLikeTerms(eq.right);

  const leftOnlyX =
    !hasGroups &&
    eq.left.length === 1 &&
    eq.left[0].kind === 'var' &&
    eq.left[0].coeff === 1 &&
    eq.right.length === 1 &&
    eq.right[0].kind === 'const';

  const rightOnlyX =
    !hasGroups &&
    eq.right.length === 1 &&
    eq.right[0].kind === 'var' &&
    eq.right[0].coeff === 1 &&
    eq.left.length === 1 &&
    eq.left[0].kind === 'const';

  const isSolvedUnique = leftOnlyX || rightOnlyX;

  const noVarsRemaining =
    !hasGroups &&
    !eq.left.some((n) => n.kind === 'var') &&
    !eq.right.some((n) => n.kind === 'var') &&
    !canCombineLeft &&
    !canCombineRight;

  const isCancelledContradiction = noVarsRemaining && leftTot.c !== rightTot.c;
  const isCancelledIdentity = noVarsRemaining && leftTot.c === rightTot.c;

  // Detect ax = b or b = ax ready for division
  let divideFactor: number | null = null;
  if (!hasGroups && !canCombineLeft && !canCombineRight) {
    if (
      eq.left.length === 1 &&
      eq.left[0].kind === 'var' &&
      eq.left[0].coeff !== 1 &&
      eq.left[0].coeff !== 0 &&
      eq.right.length === 1 &&
      eq.right[0].kind === 'const'
    ) {
      divideFactor = eq.left[0].coeff;
    } else if (
      eq.right.length === 1 &&
      eq.right[0].kind === 'var' &&
      eq.right[0].coeff !== 1 &&
      eq.right[0].coeff !== 0 &&
      eq.left.length === 1 &&
      eq.left[0].kind === 'const'
    ) {
      divideFactor = eq.right[0].coeff;
    }
  }

  return {
    solutionType,
    uniqueValue,
    uniqueLabel,
    hasGroups,
    canCombineLeft,
    canCombineRight,
    isSolvedUnique,
    isCancelledContradiction,
    isCancelledIdentity,
    divideFactor,
    leftX: leftTot.x,
    leftC: leftTot.c,
    rightX: rightTot.x,
    rightC: rightTot.c,
  };
}

export function distributeGroup(
  eq: EquationState,
  side: Side,
  nodeId: string
): { next: EquationState; expandedText: string } | null {
  const next = cloneEquation(eq);
  const arr = next[side];
  const idx = arr.findIndex((n) => n.id === nodeId && n.kind === 'group');
  if (idx === -1) return null;

  const g = arr[idx];
  if (g.kind !== 'group') return null;

  const varCoeff = g.coeff * g.xCoeff;
  const constVal = g.coeff * g.constant;
  const replacement: ExprNode[] = [];
  if (varCoeff !== 0) {
    replacement.push({ kind: 'var', id: nextId(side === 'left' ? 'L' : 'R'), coeff: varCoeff });
  }
  if (constVal !== 0 || replacement.length === 0) {
    replacement.push({ kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: constVal });
  }
  arr.splice(idx, 1, ...replacement);
  next[side] = normalizeZeroSide(arr, side);

  const expandedText = `${formatNode(g, true)} → ${formatSide(replacement)}`;
  return { next, expandedText };
}

export function distributeNextGroup(
  eq: EquationState
): { next: EquationState; side: Side; expandedText: string } | null {
  for (const side of ['left', 'right'] as Side[]) {
    const g = eq[side].find((n) => n.kind === 'group');
    if (g) {
      const res = distributeGroup(eq, side, g.id);
      if (res) return { ...res, side };
    }
  }
  return null;
}

export function combineTwoNodes(
  eq: EquationState,
  side: Side,
  idA: string,
  idB: string
): { next: EquationState; summary: string } | null {
  if (idA === idB) return null;
  const next = cloneEquation(eq);
  const arr = next[side];
  const idxA = arr.findIndex((n) => n.id === idA);
  const idxB = arr.findIndex((n) => n.id === idB);
  if (idxA === -1 || idxB === -1) return null;

  const a = arr[idxA];
  const b = arr[idxB];
  if (a.kind === 'group' || b.kind === 'group' || a.kind !== b.kind) return null;

  const firstIdx = Math.min(idxA, idxB);
  const secondIdx = Math.max(idxA, idxB);

  let summary = '';
  if (a.kind === 'var' && b.kind === 'var') {
    const sum = a.coeff + b.coeff;
    summary = `${formatNode(a, true)} ${formatNode(b, false)} → ${sum === 0 ? '0' : formatVar(sum, true)}`;
    arr.splice(secondIdx, 1);
    if (sum === 0) {
      arr.splice(firstIdx, 1);
    } else {
      arr[firstIdx] = { kind: 'var', id: nextId(side === 'left' ? 'L' : 'R'), coeff: sum };
    }
  } else if (a.kind === 'const' && b.kind === 'const') {
    const sum = a.value + b.value;
    summary = `${formatNode(a, true)} ${formatNode(b, false)} → ${sum}`;
    arr.splice(secondIdx, 1);
    if (sum === 0) {
      arr.splice(firstIdx, 1);
    } else {
      arr[firstIdx] = { kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: sum };
    }
  }

  next[side] = normalizeZeroSide(arr, side);
  return { next, summary };
}

export function combineAllLikeTerms(eq: EquationState): { next: EquationState; summary: string } | null {
  const next = cloneEquation(eq);
  let changed = false;

  for (const side of ['left', 'right'] as Side[]) {
    const arr = next[side];
    if (!hasCombinableLikeTerms(arr)) continue;
    changed = true;
    const groups = arr.filter((n) => n.kind === 'group');
    let varSum = 0;
    let hasVar = false;
    let constSum = 0;
    let hasConst = false;

    for (const n of arr) {
      if (n.kind === 'var') {
        varSum += n.coeff;
        hasVar = true;
      } else if (n.kind === 'const') {
        constSum += n.value;
        hasConst = true;
      }
    }

    const rebuilt: ExprNode[] = [...groups];
    if (hasVar && varSum !== 0) {
      rebuilt.push({ kind: 'var', id: nextId(side === 'left' ? 'L' : 'R'), coeff: varSum });
    }
    if (hasConst && constSum !== 0) {
      rebuilt.push({ kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: constSum });
    }
    next[side] = normalizeZeroSide(rebuilt, side);
  }

  if (!changed) return null;
  return { next, summary: 'Combined like terms across chambers' };
}

function addVarToSide(nodes: ExprNode[], delta: number, side: Side): ExprNode[] {
  const arr = nodes.map((n) => ({ ...n }));
  const existingIdx = arr.findIndex((n) => n.kind === 'var');
  if (existingIdx !== -1 && arr[existingIdx].kind === 'var') {
    const updated = arr[existingIdx].coeff + delta;
    if (updated === 0) {
      arr.splice(existingIdx, 1);
    } else {
      arr[existingIdx] = { kind: 'var', id: nextId(side === 'left' ? 'L' : 'R'), coeff: updated };
    }
  } else if (delta !== 0) {
    arr.unshift({ kind: 'var', id: nextId(side === 'left' ? 'L' : 'R'), coeff: delta });
  }
  return normalizeZeroSide(arr, side);
}

function addConstToSide(nodes: ExprNode[], delta: number, side: Side): ExprNode[] {
  const arr = nodes.map((n) => ({ ...n }));
  const existingIdx = arr.findIndex((n) => n.kind === 'const');
  if (existingIdx !== -1 && arr[existingIdx].kind === 'const') {
    const updated = arr[existingIdx].value + delta;
    if (updated === 0) {
      arr.splice(existingIdx, 1);
    } else {
      arr[existingIdx] = { kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: updated };
    }
  } else if (delta !== 0) {
    arr.push({ kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: delta });
  }
  return normalizeZeroSide(arr, side);
}

export function applyBalanceOp(
  eq: EquationState,
  op: BalanceOp
): { next: EquationState; summary: string } | null {
  const next = cloneEquation(eq);

  if (op.kind === 'addVar') {
    next.left = addVarToSide(next.left, op.coeff, 'left');
    next.right = addVarToSide(next.right, op.coeff, 'right');
    return { next, summary: `Applied ${op.label} to both chambers` };
  }

  if (op.kind === 'addConst') {
    next.left = addConstToSide(next.left, op.value, 'left');
    next.right = addConstToSide(next.right, op.value, 'right');
    return { next, summary: `Applied ${op.label} to both chambers` };
  }

  if (op.kind === 'divide') {
    if (op.divisor === 0) return null;
    // Check divisibility for clean integers
    for (const side of ['left', 'right'] as Side[]) {
      for (const n of next[side]) {
        if (n.kind === 'group') return null;
        if (n.kind === 'var' && n.coeff % op.divisor !== 0) return null;
        if (n.kind === 'const' && n.value % op.divisor !== 0) return null;
      }
    }
    for (const side of ['left', 'right'] as Side[]) {
      next[side] = next[side].map((n) => {
        if (n.kind === 'var') {
          return { kind: 'var', id: nextId(side === 'left' ? 'L' : 'R'), coeff: n.coeff / op.divisor };
        }
        if (n.kind === 'const') {
          return { kind: 'const', id: nextId(side === 'left' ? 'L' : 'R'), value: n.value / op.divisor };
        }
        return n;
      });
      next[side] = normalizeZeroSide(next[side], side);
    }
    return { next, summary: `Divided both chambers by ${op.divisor}` };
  }

  return null;
}

export function getSmartValves(eq: EquationState): BalanceOp[] {
  const ev = evaluateEquation(eq);
  if (ev.hasGroups) return [];

  const ops: BalanceOp[] = [];
  const seen = new Set<string>();

  const pushOp = (op: BalanceOp) => {
    const key = op.kind === 'addVar' ? `v:${op.coeff}` : op.kind === 'addConst' ? `c:${op.value}` : `d:${op.divisor}`;
    if (seen.has(key)) return;
    seen.add(key);
    ops.push(op);
  };

  // If ready to divide (ax = b), prioritize divide by a (and a distractor sign if needed)
  if (ev.divideFactor !== null && ev.divideFactor !== 1) {
    pushOp({ kind: 'divide', divisor: ev.divideFactor, label: `÷ ${ev.divideFactor}` });
  }

  // Variable-clearing inverse valves from both sides
  const varCoeffs: number[] = [];
  for (const n of [...eq.left, ...eq.right]) {
    if (n.kind === 'var' && n.coeff !== 0) varCoeffs.push(n.coeff);
  }
  for (const c of varCoeffs) {
    const inv = -c;
    pushOp({
      kind: 'addVar',
      coeff: inv,
      label: `${inv > 0 ? '+' : '−'}${Math.abs(inv) === 1 ? '' : Math.abs(inv)}x`,
    });
  }

  // Constant-clearing inverse valves from both sides
  const constVals: number[] = [];
  for (const n of [...eq.left, ...eq.right]) {
    if (n.kind === 'const' && n.value !== 0) constVals.push(n.value);
  }
  for (const v of constVals) {
    const inv = -v;
    pushOp({
      kind: 'addConst',
      value: inv,
      label: `${inv > 0 ? '+' : '−'}${Math.abs(inv)}`,
    });
  }

  // Add one plausible opposite-sign distractor if we have room and equation isn't solved yet
  if (!ev.isSolvedUnique && !ev.isCancelledContradiction && !ev.isCancelledIdentity && ops.length < 5) {
    if (varCoeffs.length > 0) {
      const d = varCoeffs[0];
      pushOp({
        kind: 'addVar',
        coeff: d,
        label: `${d > 0 ? '+' : '−'}${Math.abs(d) === 1 ? '' : Math.abs(d)}x`,
      });
    } else if (constVals.length > 0) {
      const d = constVals[0];
      pushOp({
        kind: 'addConst',
        value: d,
        label: `${d > 0 ? '+' : '−'}${Math.abs(d)}`,
      });
    }
  }

  return ops.slice(0, 6);
}

export function formatVar(coeff: number, isFirst: boolean): string {
  const abs = Math.abs(coeff);
  const mag = abs === 1 ? 'x' : `${abs}x`;
  if (isFirst) return coeff < 0 ? `−${mag}` : mag;
  return coeff < 0 ? `− ${mag}` : `+ ${mag}`;
}

export function formatConst(val: number, isFirst: boolean): string {
  const abs = Math.abs(val);
  if (isFirst) return val < 0 ? `−${abs}` : `${abs}`;
  return val < 0 ? `− ${abs}` : `+ ${abs}`;
}

export function formatNode(node: ExprNode, isFirst: boolean): string {
  if (node.kind === 'var') return formatVar(node.coeff, isFirst);
  if (node.kind === 'const') return formatConst(node.value, isFirst);

  const innerX = formatVar(node.xCoeff, true);
  const innerC = node.constant === 0 ? '' : ` ${formatConst(node.constant, false)}`;
  const inner = `(${innerX}${innerC})`;
  const abs = Math.abs(node.coeff);
  const coefStr = abs === 1 ? '' : `${abs}`;
  if (isFirst) {
    return node.coeff < 0 ? `−${coefStr}${inner}` : `${coefStr}${inner}`;
  }
  return node.coeff < 0 ? `− ${coefStr}${inner}` : `+ ${coefStr}${inner}`;
}

export function formatSide(nodes: ExprNode[]): string {
  if (nodes.length === 0) return '0';
  return nodes.map((n, i) => formatNode(n, i === 0)).join(' ');
}

export function formatEquation(eq: EquationState): string {
  return `${formatSide(eq.left)} = ${formatSide(eq.right)}`;
}

// Curated Grade 8 Multi-Step Linear Equation Progression (12 Shifts)
export const LEVELS: LevelSpec[] = [
  {
    id: 1,
    title: 'Dual-Chamber Calibration',
    tier: 'CALIBRATION',
    hint: 'Use a Dual-Chamber Valve (−x) to clear x from the right side, then isolate x.',
    initial: {
      left: [{ kind: 'var', coeff: 2 }, { kind: 'const', value: 4 }],
      right: [{ kind: 'var', coeff: 1 }, { kind: 'const', value: 9 }],
    },
  },
  {
    id: 2,
    title: 'Parenthesis Expansion',
    tier: 'DISTRIBUTION',
    hint: 'Tap the purple group 3(x + 2) to distribute it before balancing the chambers.',
    initial: {
      left: [{ kind: 'group', coeff: 3, xCoeff: 1, constant: 2 }],
      right: [{ kind: 'var', coeff: 2 }, { kind: 'const', value: 10 }],
    },
  },
  {
    id: 3,
    title: 'Harmonic Identity Loop',
    tier: 'IDENTITY TEST',
    hint: 'Distribute both sides, combine like terms, and clear 3x to see what remains!',
    initial: {
      left: [{ kind: 'group', coeff: 2, xCoeff: 1, constant: 3 }, { kind: 'var', coeff: 1 }],
      right: [{ kind: 'group', coeff: 3, xCoeff: 1, constant: 2 }],
    },
  },
  {
    id: 4,
    title: 'Negative Constant Valve',
    tier: 'MULTI-STEP',
    hint: 'Expand 4(x − 1), clear 2x from both chambers, add 4, then divide by 2.',
    initial: {
      left: [{ kind: 'group', coeff: 4, xCoeff: 1, constant: -1 }],
      right: [{ kind: 'var', coeff: 2 }, { kind: 'const', value: 6 }],
    },
  },
  {
    id: 5,
    title: 'Contradiction Purge',
    tier: 'NO-SOLUTION VENT',
    hint: 'Expand, combine like terms, then clear 5x from both sides to reveal a contradiction.',
    initial: {
      left: [{ kind: 'group', coeff: 3, xCoeff: 2, constant: 1 }, { kind: 'var', coeff: -1 }],
      right: [{ kind: 'var', coeff: 5 }, { kind: 'const', value: 8 }],
    },
  },
  {
    id: 6,
    title: 'Twin-Side Synthesis',
    tier: 'COMBINE & SOLVE',
    hint: 'Distribute on the right, then combine like terms in both chambers.',
    initial: {
      left: [{ kind: 'var', coeff: 5 }, { kind: 'const', value: -3 }, { kind: 'var', coeff: 2 }],
      right: [{ kind: 'group', coeff: 4, xCoeff: 1, constant: 3 }, { kind: 'const', value: -3 }],
    },
  },
  {
    id: 7,
    title: 'Sub-Zero Resonance',
    tier: 'IDENTITY TEST',
    hint: 'Expand 2(3x − 4), combine constants, and cancel the variable terms.',
    initial: {
      left: [{ kind: 'group', coeff: 2, xCoeff: 3, constant: -4 }, { kind: 'const', value: 5 }],
      right: [{ kind: 'var', coeff: 6 }, { kind: 'const', value: -3 }],
    },
  },
  {
    id: 8,
    title: 'Dual-Pod Contradiction',
    tier: 'NO-SOLUTION VENT',
    hint: 'Distribute both containment pods, combine like terms, then clear 2x.',
    initial: {
      left: [{ kind: 'group', coeff: 4, xCoeff: 1, constant: 2 }, { kind: 'var', coeff: -2 }],
      right: [{ kind: 'group', coeff: 2, xCoeff: 1, constant: -3 }],
    },
  },
  {
    id: 9,
    title: 'High-Yield Refinery',
    tier: 'MULTI-STEP',
    hint: 'Distribute both sides, combine all like terms, and isolate x cleanly.',
    initial: {
      left: [{ kind: 'group', coeff: 3, xCoeff: 1, constant: -2 }, { kind: 'var', coeff: 4 }],
      right: [{ kind: 'group', coeff: 2, xCoeff: 2, constant: 3 }, { kind: 'const', value: 3 }],
    },
  },
  {
    id: 10,
    title: 'Mirror Equilibrium',
    tier: 'IDENTITY TEST',
    hint: 'Watch the signs closely when expanding and combining both chambers!',
    initial: {
      left: [{ kind: 'group', coeff: 5, xCoeff: 1, constant: -1 }, { kind: 'var', coeff: -2 }],
      right: [{ kind: 'group', coeff: 3, xCoeff: 1, constant: 2 }, { kind: 'const', value: -11 }],
    },
  },
  {
    id: 11,
    title: 'Overpressure Fault',
    tier: 'NO-SOLUTION VENT',
    hint: 'Expand both pods and test whether the remaining constants agree.',
    initial: {
      left: [{ kind: 'group', coeff: 2, xCoeff: 4, constant: -3 }, { kind: 'var', coeff: -3 }],
      right: [{ kind: 'group', coeff: 5, xCoeff: 1, constant: 1 }, { kind: 'const', value: 2 }],
    },
  },
  {
    id: 12,
    title: 'Master Reactor Stabilization',
    tier: 'FINAL SHIFT',
    hint: 'Distribute both chambers, simplify constants, balance x, and divide to stabilize!',
    initial: {
      left: [{ kind: 'group', coeff: 4, xCoeff: 2, constant: -3 }, { kind: 'const', value: 6 }],
      right: [{ kind: 'group', coeff: 2, xCoeff: 1, constant: 9 }],
    },
  },
];

export function generateEndlessLevel(shiftNumber: number): LevelSpec {
  const mode = shiftNumber % 3; // 0: unique, 1: none, 2: infinite
  const a = 2 + (shiftNumber % 3); // 2..4
  const b = 1 + ((shiftNumber * 2) % 3); // 1..3
  const c = ((shiftNumber * 3) % 5) - 2 || 2; // non-zero -2..3

  if (mode === 0) {
    // Unique: a(bx + c) = dx + e with integer solution xSol
    const xSol = ((shiftNumber * 5) % 9) - 3 || 4;
    const totalLeftX = a * b;
    const d = totalLeftX - 2; // net x = 2 so ÷2 is always clean!
    const totalLeftC = a * c;
    const e = totalLeftX * xSol + totalLeftC - d * xSol;
    return {
      id: shiftNumber,
      title: `Endless Reactor #${shiftNumber}`,
      tier: 'ENDLESS SHIFT',
      hint: 'Distribute, balance variables and constants, then classify the system.',
      initial: {
        left: [{ kind: 'group', coeff: a, xCoeff: b, constant: c }],
        right: [{ kind: 'var', coeff: d }, { kind: 'const', value: e }],
      },
    };
  }

  if (mode === 1) {
    // No solution: a(x + c) + bx = (a+b)x + (a*c + diff)
    const diff = (shiftNumber % 4) + 3;
    return {
      id: shiftNumber,
      title: `Endless Reactor #${shiftNumber}`,
      tier: 'ENDLESS SHIFT',
      hint: 'Expand, combine like terms, and clear the variable to inspect the result.',
      initial: {
        left: [{ kind: 'group', coeff: a, xCoeff: 1, constant: c }, { kind: 'var', coeff: b }],
        right: [{ kind: 'var', coeff: a + b }, { kind: 'const', value: a * c + diff }],
      },
    };
  }

  // Infinite solutions: a(x + c) + bx = (a+b)x + a*c
  return {
    id: shiftNumber,
    title: `Endless Reactor #${shiftNumber}`,
    tier: 'ENDLESS SHIFT',
    hint: 'Expand, combine like terms, and clear the variable to inspect the result.',
    initial: {
      left: [{ kind: 'group', coeff: a, xCoeff: 1, constant: c }, { kind: 'var', coeff: b }],
      right: [{ kind: 'var', coeff: a + b }, { kind: 'const', value: a * c }],
    },
  };
}
