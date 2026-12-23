import { InequalityOp, InequalityPuzzle, OperationChoice, PuzzleForm } from '../types';

export const ARTIFACTS = [
  { name: 'Emerald Prism', frame: 0 },
  { name: 'Solar Astrolabe', frame: 1 },
  { name: 'Sapphire Tesseract', frame: 2 },
  { name: 'Obsidian Crown', frame: 3 },
] as const;

export function formatOpSymbol(op: InequalityOp): string {
  switch (op) {
    case '<': return '<';
    case '>': return '>';
    case '<=': return '≤';
    case '>=': return '≥';
  }
}

export function flipOp(op: InequalityOp): InequalityOp {
  switch (op) {
    case '<': return '>';
    case '>': return '<';
    case '<=': return '>=';
    case '>=': return '<=';
  }
}

export function opIsClosed(op: InequalityOp): boolean {
  return op === '<=' || op === '>=';
}

export function opDirection(op: InequalityOp): 'left' | 'right' {
  return op === '<' || op === '<=' ? 'left' : 'right';
}

export function formatLeftStep0(form: PuzzleForm, coeff: number, constant: number): string {
  const varPart =
    form === 'mul'
      ? coeff === -1
        ? '-x'
        : `${coeff}x`
      : coeff < 0
      ? `x / (${coeff})`
      : `x / ${coeff}`;
  const sign = constant >= 0 ? '+' : '−';
  return `${varPart} ${sign} ${Math.abs(constant)}`;
}

export function formatLeftStep1(form: PuzzleForm, coeff: number): string {
  if (form === 'mul') {
    return coeff === -1 ? '-x' : `${coeff}x`;
  }
  return coeff < 0 ? `x / (${coeff})` : `x / ${coeff}`;
}

function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildStep1Choices(
  form: PuzzleForm,
  coeff: number,
  constant: number,
  seed: number,
): OperationChoice[] {
  const absB = Math.abs(constant);
  const absA = Math.abs(coeff);
  const correctLabel = constant > 0 ? `− ${absB}` : `+ ${absB}`;
  const wrongSignLabel = constant > 0 ? `+ ${absB}` : `− ${absB}`;
  const prematureStep2Label =
    form === 'mul'
      ? coeff < 0
        ? `÷ (${coeff})`
        : `÷ ${coeff}`
      : coeff < 0
      ? `× (${coeff})`
      : `× ${coeff}`;

  let fourthLabel = constant > 0 ? `− ${absA}` : `+ ${absA}`;
  if (fourthLabel === correctLabel || fourthLabel === wrongSignLabel) {
    fourthLabel = constant > 0 ? `− ${absB + 2}` : `+ ${absB + 2}`;
  }

  const raw: OperationChoice[] = [
    {
      id: 's1-correct',
      label: correctLabel,
      isCorrect: true,
      hint: '',
    },
    {
      id: 's1-wrong-sign',
      label: wrongSignLabel,
      isCorrect: false,
      hint:
        constant > 0
          ? `Use the inverse of + ${absB}: subtract ${absB} from both sides.`
          : `Use the inverse of − ${absB}: add ${absB} to both sides.`,
    },
    {
      id: 's1-premature',
      label: prematureStep2Label,
      isCorrect: false,
      hint: `Isolate the variable term first by undoing ${constant > 0 ? `+ ${absB}` : `− ${absB}`}.`,
    },
    {
      id: 's1-wrong-num',
      label: fourthLabel,
      isCorrect: false,
      hint: `Cancel the constant term (${constant > 0 ? `+ ${absB}` : `− ${absB}`}) first.`,
    },
  ];

  return shuffleWithSeed(raw, seed);
}

function buildStep2Choices(
  form: PuzzleForm,
  coeff: number,
  seed: number,
): OperationChoice[] {
  const absA = Math.abs(coeff);
  const isNeg = coeff < 0;

  if (form === 'mul') {
    const correctLabel = isNeg ? `÷ (${coeff})` : `÷ ${coeff}`;
    const flippedSignLabel = isNeg ? `÷ ${absA}` : `÷ (-${absA})`;
    const wrongOpLabel = isNeg ? `× (${coeff})` : `× ${coeff}`;
    const addSubLabel = isNeg ? `+ ${absA}` : `− ${absA}`;

    const raw: OperationChoice[] = [
      {
        id: 's2-correct',
        label: correctLabel,
        isCorrect: true,
        isNegativeFactor: isNeg,
        hint: '',
      },
      {
        id: 's2-wrong-sign',
        label: flippedSignLabel,
        isCorrect: false,
        hint: isNeg
          ? `Divide by the full negative coefficient (${coeff}) to get +x.`
          : `The coefficient is positive ${coeff}, so divide by +${coeff}.`,
      },
      {
        id: 's2-wrong-op',
        label: wrongOpLabel,
        isCorrect: false,
        hint: `${coeff}x means ${coeff} times x — divide both sides by ${coeff}.`,
      },
      {
        id: 's2-add-sub',
        label: addSubLabel,
        isCorrect: false,
        hint: `Undo multiplication by ${coeff} with division, not addition/subtraction.`,
      },
    ];
    return shuffleWithSeed(raw, seed + 17);
  } else {
    const correctLabel = isNeg ? `× (${coeff})` : `× ${coeff}`;
    const flippedSignLabel = isNeg ? `× ${absA}` : `× (-${absA})`;
    const wrongOpLabel = isNeg ? `÷ (${coeff})` : `÷ ${coeff}`;
    const addSubLabel = isNeg ? `+ ${absA}` : `− ${absA}`;

    const raw: OperationChoice[] = [
      {
        id: 's2-correct',
        label: correctLabel,
        isCorrect: true,
        isNegativeFactor: isNeg,
        hint: '',
      },
      {
        id: 's2-wrong-sign',
        label: flippedSignLabel,
        isCorrect: false,
        hint: isNeg
          ? `Multiply by the negative denominator (${coeff}) to isolate +x.`
          : `The denominator is positive ${coeff}, so multiply by +${coeff}.`,
      },
      {
        id: 's2-wrong-op',
        label: wrongOpLabel,
        isCorrect: false,
        hint: `x / (${coeff}) is division — multiply both sides by ${coeff}.`,
      },
      {
        id: 's2-add-sub',
        label: addSubLabel,
        isCorrect: false,
        hint: `Undo division by ${coeff} with multiplication, not addition/subtraction.`,
      },
    ];
    return shuffleWithSeed(raw, seed + 29);
  }
}

interface PuzzleSpec {
  form: PuzzleForm;
  coeff: number;
  constant: number;
  solution: number;
  initialOp: InequalityOp;
}

function createPuzzle(
  spec: PuzzleSpec,
  vaultIndex: number,
  isEcho: boolean,
  seed: number,
): InequalityPuzzle {
  const { form, coeff, constant, solution, initialOp } = spec;
  const rhsAfterStep1 = form === 'mul' ? coeff * solution : solution / coeff;
  const rhs = rhsAfterStep1 + constant;
  const needsFlip = coeff < 0;
  const finalOp = needsFlip ? flipOp(initialOp) : initialOp;
  const artifact = ARTIFACTS[Math.floor(vaultIndex / 2) % ARTIFACTS.length];

  return {
    id: `${isEcho ? 'echo' : 'vault'}-${vaultIndex}-${seed}`,
    vaultIndex,
    artifactName: isEcho ? 'Cipher Echo Prism' : artifact.name,
    artifactFrame: artifact.frame,
    isEcho,
    form,
    coeff,
    constant,
    rhs,
    initialOp,
    rhsAfterStep1,
    solution,
    needsFlip,
    finalOp,
    isClosedEndpoint: opIsClosed(finalOp),
    step1Choices: buildStep1Choices(form, coeff, constant, seed),
    step2Choices: buildStep2Choices(form, coeff, seed),
  };
}

const CURATED_FIRST_RUN: PuzzleSpec[] = [
  // Vault 1: Emerald Prism
  { form: 'mul', coeff: -4, constant: 7, solution: -4, initialOp: '<=' },   // -4x + 7 <= 23 -> x >= -4
  { form: 'mul', coeff: 3, constant: -5, solution: 4, initialOp: '>' },     // 3x - 5 > 7 -> x > 4
  // Vault 2: Solar Astrolabe
  { form: 'mul', coeff: -2, constant: -5, solution: -7, initialOp: '>' },   // -2x - 5 > 9 -> x < -7
  { form: 'div', coeff: -2, constant: 3, solution: -6, initialOp: '<=' },   // x/(-2) + 3 <= 6 -> x >= -6
  // Vault 3: Sapphire Tesseract
  { form: 'mul', coeff: 4, constant: 9, solution: -4, initialOp: '>=' },    // 4x + 9 >= -7 -> x >= -4
  { form: 'mul', coeff: -5, constant: 12, solution: 3, initialOp: '<' },    // -5x + 12 < -3 -> x > 3
  // Vault 4: Obsidian Crown
  { form: 'div', coeff: -3, constant: -2, solution: 6, initialOp: '>=' },   // x/(-3) - 2 >= -4 -> x <= 6
  { form: 'mul', coeff: -3, constant: -8, solution: -6, initialOp: '<' },   // -3x - 8 < 10 -> x > -6
];

const OPS: InequalityOp[] = ['<', '>', '<=', '>='];

export function buildHeistDeck(runNumber: number): InequalityPuzzle[] {
  if (runNumber === 1) {
    return CURATED_FIRST_RUN.map((spec, idx) =>
      createPuzzle(spec, idx, false, 100 + idx * 31),
    );
  }

  // Fresh randomized Grade 7 two-step inequality run with guaranteed negative/positive balance
  const deck: InequalityPuzzle[] = [];
  const patternNeg = [true, false, true, true, false, true, true, false];
  const patternDiv = [false, false, false, true, false, false, true, false];

  let s = (runNumber * 7919 + 42) >>> 0;
  const rand = (min: number, max: number) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return min + (s % (max - min + 1));
  };

  for (let i = 0; i < 8; i++) {
    const isNeg = patternNeg[i];
    const isDiv = patternDiv[i];
    const op = OPS[rand(0, 3)];
    let constant = rand(2, 12) * (rand(0, 1) === 0 ? 1 : -1);

    if (isDiv) {
      const dMag = rand(2, 3);
      const coeff = isNeg ? -dMag : dMag;
      const rhs1 = rand(1, 2) * (rand(0, 1) === 0 ? 1 : -1);
      const solution = coeff * rhs1;
      deck.push(
        createPuzzle(
          { form: 'div', coeff, constant, solution, initialOp: op },
          i,
          false,
          s + i * 19,
        ),
      );
    } else {
      const aMag = rand(2, 5);
      const coeff = isNeg ? -aMag : aMag;
      const solution = rand(-7, 7);
      if (Math.abs(constant) === aMag) constant += 2;
      deck.push(
        createPuzzle(
          { form: 'mul', coeff, constant, solution, initialOp: op },
          i,
          false,
          s + i * 23,
        ),
      );
    }
  }
  return deck;
}

export function buildCipherEchoPuzzle(echoCount: number, vaultIndex: number): InequalityPuzzle {
  const pool: PuzzleSpec[] = [
    { form: 'mul', coeff: -6, constant: 5, solution: 2, initialOp: '>=' },   // -6x + 5 >= -7 -> x <= 2
    { form: 'div', coeff: -2, constant: -4, solution: 8, initialOp: '<' },   // x/(-2) - 4 < -8 -> x > 8
    { form: 'mul', coeff: -3, constant: 11, solution: 5, initialOp: '<=' },  // -3x + 11 <= -4 -> x >= 5
    { form: 'div', coeff: -4, constant: 6, solution: -8, initialOp: '>' },   // x/(-4) + 6 > 8 -> x < -8
    { form: 'mul', coeff: -5, constant: -7, solution: -3, initialOp: '<' },  // -5x - 7 < 8 -> x > -3
  ];
  const spec = pool[echoCount % pool.length];
  return createPuzzle(spec, vaultIndex, true, 900 + echoCount * 53);
}

export function diagnoseLaserMiss(
  puzzle: InequalityPuzzle,
  chosenOp: InequalityOp,
  chosenClosed: boolean,
): string {
  const signMatches = chosenOp === puzzle.finalOp;
  const endpointMatches = chosenClosed === puzzle.isClosedEndpoint;

  if (!signMatches) {
    if (puzzle.needsFlip) {
      return puzzle.form === 'mul'
        ? `Divided by a negative (${puzzle.coeff}) — flip the sign!`
        : `Multiplied by a negative (${puzzle.coeff}) — flip the sign!`;
    }
    return puzzle.form === 'mul'
      ? `Divided by a positive (${puzzle.coeff}) — keep the original sign!`
      : `Multiplied by a positive (${puzzle.coeff}) — keep the original sign!`;
  }

  if (!endpointMatches) {
    return puzzle.isClosedEndpoint
      ? `Use a CLOSED dot (●) for ${formatOpSymbol(puzzle.finalOp)}!`
      : `Use an OPEN circle (○) for ${formatOpSymbol(puzzle.finalOp)}!`;
  }

  return 'Optical lock misaligned — check sign and endpoint!';
}
