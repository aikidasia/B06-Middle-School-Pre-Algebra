import { EquationForm, EquationState, OperationAction, OperationResult, ShipWaveConfig } from './types';

export const SHIP_WAVES: ShipWaveConfig[] = [
  {
    id: 'bulk',
    name: 'Bulk Carrier',
    subtitle: 'Standard & grouped two-step cargo loads',
    spriteKey: 'ship_bulk',
    equationsCount: 3,
  },
  {
    id: 'speed',
    name: 'Speed Barge',
    subtitle: 'Beat the harbor clock for speed bonus!',
    spriteKey: 'ship_speed',
    equationsCount: 3,
    timeLimitSec: 60,
  },
  {
    id: 'mystery',
    name: 'Mystery Hulk',
    subtitle: 'Encrypted signs — read the colored ballast crates!',
    spriteKey: 'ship_mystery',
    equationsCount: 3,
    encrypted: true,
  },
];

let nextEqId = 1;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateEquation(form: EquationForm, encrypted: boolean): EquationState {
  const p = pickFrom([2, 3, 4, 5]);
  // Pick a clean non-zero integer x in [-6, 10]
  let x = randInt(-6, 10);
  if (x === 0) x = 4;

  // Pick a non-zero ballast q in [-9, 9]
  // For px + q = r, ensure q is NOT divisible by p so dividing first creates an ugly fraction
  let q = randInt(-9, 9);
  let guard = 0;
  while (
    guard < 40 &&
    (q === 0 || (form === 'px_plus_q' && Math.abs(q) % p === 0))
  ) {
    q = randInt(-9, 9);
    guard++;
  }
  if (q === 0) q = p === 2 ? 3 : 2;

  const r = form === 'px_plus_q' ? p * x + q : p * (x + q);

  return {
    id: nextEqId++,
    form,
    p,
    q,
    r,
    initialP: p,
    initialQ: q,
    initialR: r,
    solutionX: x,
    step: 0,
    encryptedSign: encrypted,
    signRevealed: !encrypted,
    tilted: false,
    tiltDir: 0,
    cleanSolve: true,
  };
}

export function buildWaveEquations(wave: ShipWaveConfig): EquationState[] {
  const forms: EquationForm[] = [];
  for (let i = 0; i < wave.equationsCount; i++) {
    forms.push(i % 2 === 0 ? 'p_group_x_plus_q' : 'px_plus_q');
  }
  // Alternate starting form across waves for variety
  if (wave.id === 'bulk') {
    forms[0] = 'px_plus_q';
    forms[1] = 'p_group_x_plus_q';
    forms[2] = 'px_plus_q';
  }
  return forms.map((f) => generateEquation(f, Boolean(wave.encrypted)));
}

export function formatEquation(eq: EquationState): string {
  if (eq.step === 2) {
    return `x = ${eq.r}`;
  }

  const absQ = Math.abs(eq.q);
  const signStr = eq.encryptedSign && !eq.signRevealed ? '?' : eq.q >= 0 ? '+' : '−';

  if (eq.step === 0) {
    if (eq.form === 'p_group_x_plus_q') {
      return `${eq.p}(x ${signStr} ${absQ}) = ${eq.r}`;
    }
    return `${eq.p}x ${signStr} ${absQ} = ${eq.r}`;
  }

  // step === 1
  if (eq.p > 1) {
    return `${eq.p}x = ${eq.r}`;
  }
  return `x ${signStr} ${absQ} = ${eq.r}`;
}

export function getOperationChoices(eq: EquationState): OperationAction[] {
  const absQ = Math.abs(eq.initialQ);
  const p = eq.initialP;
  return [
    { kind: 'sub', value: absQ, label: `− ${absQ}`, category: 'ballast' },
    { kind: 'add', value: absQ, label: `+ ${absQ}`, category: 'ballast' },
    { kind: 'div', value: p, label: `÷ ${p}`, category: 'factor' },
    { kind: 'mul', value: p, label: `× ${p}`, category: 'factor' },
  ];
}

export function resetEquationState(eq: EquationState): EquationState {
  return {
    ...eq,
    p: eq.initialP,
    q: eq.initialQ,
    r: eq.initialR,
    step: 0,
    signRevealed: !eq.encryptedSign,
    tilted: false,
    tiltDir: 0,
  };
}

export function applyOperation(
  eq: EquationState,
  action: OperationAction,
  bothSides: boolean
): OperationResult {
  if (eq.step === 2) {
    return {
      ok: true,
      solved: true,
      tiltDir: 0,
      message: 'Equation already solved!',
      nextState: eq,
    };
  }

  if (!bothSides) {
    return {
      ok: false,
      solved: false,
      tiltDir: -1,
      message: 'Dock tilted! Unbalanced move — apply the inverse operation to BOTH sides.',
      nextState: {
        ...eq,
        tilted: true,
        tiltDir: -1,
        cleanSolve: false,
      },
    };
  }

  const absQ = Math.abs(eq.q);

  // STEP 0: Two operations remaining
  if (eq.step === 0) {
    if (eq.form === 'px_plus_q') {
      // Must peel constant ballast q first!
      const neededKind: OperationAction['kind'] = eq.q > 0 ? 'sub' : 'add';
      if (action.kind === neededKind && action.value === absQ) {
        const nextR = eq.q > 0 ? eq.r - absQ : eq.r + absQ;
        const next: EquationState = {
          ...eq,
          q: 0,
          r: nextR,
          step: 1,
          signRevealed: true,
          tilted: false,
          tiltDir: 0,
        };
        return {
          ok: true,
          solved: false,
          tiltDir: 0,
          message: `Balanced! Peeled ${eq.q > 0 ? '+' : '−'}${absQ} ballast from both sides.`,
          nextState: next,
        };
      }

      if (action.kind === 'div') {
        return {
          ok: false,
          solved: false,
          tiltDir: 1,
          message: `Dock tilted! Loose ballast (${eq.q > 0 ? '+' : '−'}${absQ}) creates a fraction if you divide by ${eq.p} first. Peel ballast first!`,
          nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false },
        };
      }

      if (action.kind === 'add' || action.kind === 'sub') {
        return {
          ok: false,
          solved: false,
          tiltDir: -1,
          message: `Dock tilted! Wrong sign — use the opposite operation to cancel the ${eq.q > 0 ? 'positive (orange)' : 'negative (teal)'} ballast.`,
          nextState: { ...eq, tilted: true, tiltDir: -1, cleanSolve: false },
        };
      }

      return {
        ok: false,
        solved: false,
        tiltDir: 1,
        message: `Dock tilted! Multiplying makes the load heavier. Undo the loose ballast first.`,
        nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false },
      };
    } else {
      // form === 'p_group_x_plus_q': Must divide outer grouping factor p first!
      if (action.kind === 'div' && action.value === eq.p) {
        const nextR = eq.r / eq.p;
        const next: EquationState = {
          ...eq,
          p: 1,
          r: nextR,
          step: 1,
          tilted: false,
          tiltDir: 0,
        };
        return {
          ok: true,
          solved: false,
          tiltDir: 0,
          message: `Balanced! Divided both sides by ${eq.p} to unstrap the outer group.`,
          nextState: next,
        };
      }

      if (action.kind === 'add' || action.kind === 'sub') {
        return {
          ok: false,
          solved: false,
          tiltDir: 1,
          message: `Dock tilted! Outer strap (${eq.p}×) locks the inner ballast — divide both sides by ${eq.p} first!`,
          nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false },
        };
      }

      return {
        ok: false,
        solved: false,
        tiltDir: -1,
        message: `Dock tilted! Multiplying increases the bundle. Divide both sides by ${eq.p} to unstrap it.`,
        nextState: { ...eq, tilted: true, tiltDir: -1, cleanSolve: false },
      };
    }
  }

  // STEP 1: One operation remaining
  if (eq.p > 1) {
    // Remaining form: p*x = r
    if (action.kind === 'div' && action.value === eq.p) {
      const nextR = eq.r / eq.p;
      const next: EquationState = {
        ...eq,
        p: 1,
        r: nextR,
        step: 2,
        signRevealed: true,
        tilted: false,
        tiltDir: 0,
      };
      return {
        ok: true,
        solved: true,
        tiltDir: 0,
        message: `Solved! x = ${nextR} — Locking cargo into dockyard!`,
        nextState: next,
      };
    }
    return {
      ok: false,
      solved: false,
      tiltDir: 1,
      message: `Dock tilted! ${eq.p} mystery crates remain — divide both sides by ${eq.p} to isolate x.`,
      nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false },
    };
  } else {
    // Remaining form: x + q = r
    const neededKind: OperationAction['kind'] = eq.q > 0 ? 'sub' : 'add';
    if (action.kind === neededKind && action.value === absQ) {
      const nextR = eq.q > 0 ? eq.r - absQ : eq.r + absQ;
      const next: EquationState = {
        ...eq,
        q: 0,
        r: nextR,
        step: 2,
        signRevealed: true,
        tilted: false,
        tiltDir: 0,
      };
      return {
        ok: true,
        solved: true,
        tiltDir: 0,
        message: `Solved! x = ${nextR} — Locking cargo into dockyard!`,
        nextState: next,
      };
    }
    return {
      ok: false,
      solved: false,
      tiltDir: -1,
      message: `Dock tilted! Undo the remaining ${eq.q > 0 ? 'positive (+)' : 'negative (−)'} ballast to isolate x.`,
      nextState: { ...eq, tilted: true, tiltDir: -1, cleanSolve: false },
    };
  }
}
