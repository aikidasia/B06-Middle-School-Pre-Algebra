import { LoomOrder, TileSpec } from './types';

type Token =
  | { type: 'num'; val: number }
  | { type: 'var'; name: string }
  | { type: 'op'; op: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' };

export interface ParseResult {
  ok: boolean;
  error?: string;
  hasVariable: boolean;
  evaluate?: (varVal: number) => number;
}

function normalizeOp(v: string): '+' | '-' | '*' | '/' | null {
  if (v === '+') return '+';
  if (v === '-' || v === '−') return '-';
  if (v === '*' || v === '×' || v === '·') return '*';
  if (v === '/' || v === '÷') return '/';
  return null;
}

function tokenize(tiles: TileSpec[]): Token[] | null {
  const raw: Token[] = [];
  for (const t of tiles) {
    if (t.kind === 'num') {
      const n = Number(t.value);
      if (!Number.isFinite(n)) return null;
      raw.push({ type: 'num', val: n });
    } else if (t.kind === 'var') {
      raw.push({ type: 'var', name: t.value });
    } else if (t.kind === 'paren') {
      if (t.value === '(') raw.push({ type: 'lparen' });
      else if (t.value === ')') raw.push({ type: 'rparen' });
      else return null;
    } else if (t.kind === 'op') {
      const op = normalizeOp(t.value);
      if (!op) return null;
      raw.push({ type: 'op', op });
    }
  }

  // Insert implicit multiplication for intuitive algebraic notation like "2 w", "2 ( x + 4 )", "( x + 1 ) 3"
  const out: Token[] = [];
  for (let i = 0; i < raw.length; i++) {
    const curr = raw[i];
    if (out.length > 0) {
      const prev = out[out.length - 1];
      const prevIsValue =
        prev.type === 'num' || prev.type === 'var' || prev.type === 'rparen';
      const currStartsValue =
        curr.type === 'var' || curr.type === 'lparen' || (curr.type === 'num' && prev.type !== 'num');
      if (prevIsValue && currStartsValue) {
        out.push({ type: 'op', op: '*' });
      }
    }
    out.push(curr);
  }
  return out;
}

type ExprFn = (v: number) => number;

export function parseBlueprint(tiles: TileSpec[]): ParseResult {
  if (tiles.length === 0) {
    return { ok: false, error: 'Add tiles to the blueprint strip.', hasVariable: false };
  }

  const tokens = tokenize(tiles);
  if (!tokens) {
    return { ok: false, error: 'Unrecognized tile in blueprint.', hasVariable: false };
  }

  const hasVariable = tokens.some((tk) => tk.type === 'var');
  let pos = 0;

  function peek(): Token | undefined {
    return tokens![pos];
  }

  function consume(): Token {
    return tokens![pos++];
  }

  function parseAddSub(): ExprFn {
    let left = parseMulDiv();
    while (true) {
      const tk = peek();
      if (tk && tk.type === 'op' && (tk.op === '+' || tk.op === '-')) {
        consume();
        const right = parseMulDiv();
        const l = left;
        const op = tk.op;
        left = op === '+' ? (v) => l(v) + right(v) : (v) => l(v) - right(v);
      } else {
        break;
      }
    }
    return left;
  }

  function parseMulDiv(): ExprFn {
    let left = parseUnary();
    while (true) {
      const tk = peek();
      if (tk && tk.type === 'op' && (tk.op === '*' || tk.op === '/')) {
        consume();
        const right = parseUnary();
        const l = left;
        const op = tk.op;
        left =
          op === '*'
            ? (v) => l(v) * right(v)
            : (v) => {
                const denom = right(v);
                return denom === 0 ? NaN : l(v) / denom;
              };
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): ExprFn {
    const tk = peek();
    if (tk && tk.type === 'op' && tk.op === '-') {
      consume();
      const inner = parseUnary();
      return (v) => -inner(v);
    }
    return parsePrimary();
  }

  function parsePrimary(): ExprFn {
    const tk = peek();
    if (!tk) {
      throw new Error('Expression ends unexpectedly.');
    }
    if (tk.type === 'num') {
      consume();
      return () => tk.val;
    }
    if (tk.type === 'var') {
      consume();
      return (v) => v;
    }
    if (tk.type === 'lparen') {
      consume();
      const inner = parseAddSub();
      const next = peek();
      if (!next || next.type !== 'rparen') {
        throw new Error('Missing closing parenthesis ")".');
      }
      consume();
      return inner;
    }
    throw new Error('Unexpected operator placement.');
  }

  try {
    const fn = parseAddSub();
    if (pos < tokens.length) {
      return {
        ok: false,
        error: 'Extra tile or unmatched parenthesis at the end.',
        hasVariable,
      };
    }
    return { ok: true, hasVariable, evaluate: fn };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid expression.',
      hasVariable,
    };
  }
}

export function formatBlueprint(tiles: TileSpec[], substitutedValue?: number): string {
  if (tiles.length === 0) return '';
  return tiles
    .map((t) => {
      if (t.kind === 'var' && substitutedValue !== undefined) {
        return `[${substitutedValue}]`;
      }
      return t.label;
    })
    .join(' ');
}

export function areExpressionsEquivalent(fnA: ExprFn, fnB: ExprFn): boolean {
  const probes = [1, 2.5, 4.7, 9, 13.3];
  for (const x of probes) {
    const a = fnA(x);
    const b = fnB(x);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
    if (Math.abs(a - b) > 1e-6) return false;
  }
  return true;
}

export interface LoomEvaluationResult {
  success: boolean;
  expressionCorrect: boolean;
  valueCorrect: boolean;
  failStyle: 'inverted' | 'tangled' | 'short';
  title: string;
  message: string;
  playerEval?: number;
}

export function checkLoomSubmission(
  order: LoomOrder,
  tiles: TileSpec[],
  plugged: boolean,
  submittedAnswer: number
): LoomEvaluationResult {
  const parsed = parseBlueprint(tiles);
  if (!parsed.ok || !parsed.evaluate) {
    return {
      success: false,
      expressionCorrect: false,
      valueCorrect: false,
      failStyle: 'tangled',
      title: 'Blueprint Jammed!',
      message: parsed.error || 'The blueprint strip could not be read by the loom.',
    };
  }

  if (!parsed.hasVariable) {
    return {
      success: false,
      expressionCorrect: false,
      valueCorrect: false,
      failStyle: 'short',
      title: 'Missing Variable Tile',
      message: `Include the variable tile "${order.variable}" in your blueprint expression.`,
    };
  }

  if (!plugged) {
    return {
      success: false,
      expressionCorrect: false,
      valueCorrect: false,
      failStyle: 'short',
      title: 'Variable Not Substituted',
      message: `Plug ${order.variable} = ${order.varValue} into the variable slot before weaving.`,
    };
  }

  const exprMatches = areExpressionsEquivalent(parsed.evaluate, order.expectedFn);
  const playerExprValue = parsed.evaluate(order.varValue);
  const valueMatchesTarget =
    Number.isFinite(submittedAnswer) && Math.abs(submittedAnswer - order.targetValue) < 1e-6;

  if (exprMatches && valueMatchesTarget) {
    return {
      success: true,
      expressionCorrect: true,
      valueCorrect: true,
      failStyle: 'short',
      title: 'Masterpiece Woven!',
      message: `Exact match: ${order.canonicalExpr} = ${order.targetValue} when ${order.variable} = ${order.varValue}.`,
      playerEval: playerExprValue,
    };
  }

  // Expression right, arithmetic wrong
  if (exprMatches && !valueMatchesTarget) {
    return {
      success: false,
      expressionCorrect: true,
      valueCorrect: false,
      failStyle: 'short',
      title: 'Mis-Sized Tapestry!',
      message: `Your blueprint expression is right, but check your arithmetic when ${order.variable} = ${order.varValue}. You entered ${submittedAnswer}.`,
      playerEval: playerExprValue,
    };
  }

  // Check for known inverted / parentheses trap
  if (order.invertedTrapFn && areExpressionsEquivalent(parsed.evaluate, order.invertedTrapFn)) {
    return {
      success: false,
      expressionCorrect: false,
      valueCorrect: false,
      failStyle: 'inverted',
      title: 'Inverted Pattern Woven!',
      message:
        order.trapHint ||
        'The order of operations or subtraction was reversed, weaving a lopsided tapestry!',
      playerEval: playerExprValue,
    };
  }

  // Generic expression mismatch
  return {
    success: false,
    expressionCorrect: false,
    valueCorrect: false,
    failStyle: 'tangled',
    title: 'Loom Check Failed!',
    message: `That blueprint gives ${Math.round(playerExprValue * 100) / 100} for ${order.variable} = ${order.varValue}, which doesn't match the customer's phrase. ${order.hint}`,
    playerEval: playerExprValue,
  };
}
