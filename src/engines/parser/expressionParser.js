/**
 * MathForge expression parser.
 *
 * Turns a user-typed expression into a typed, safely-evaluable structure.
 * A real mathematical parser (mathjs) does the parsing and evaluation —
 * there is no eval() and no evaluation-by-string-replacement.
 *
 * Supported kinds:
 *   - explicit     y = f(x)            → y(x)
 *   - vertical     x = c               → xValue
 *   - implicit     f(x, y) = g(x, y)   → fxy(x, y) = f − g
 *   - parametric   (px(t), py(t))      → px(t), py(t)
 *   - polar        r = r(theta)        → converted to a parametric curve
 */
import { compile, parse } from 'mathjs';
import {
  normalizeExpression,
  splitTopLevelEquals,
  splitTopLevelCommas,
  unwrapParens,
} from '../../utils/expressionUtils.js';

/* Variables that are never treated as free parameters. */
const RESERVED = new Set([
  'x',
  'y',
  't',
  'theta',
  'e',
  'pi',
  'i',
  'phi',
  'Infinity',
  'NaN',
  'true',
  'false',
  'undefined',
]);

/* Function names mathjs knows (never treated as parameters). */
const KNOWN_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'asin',
  'acos',
  'atan',
  'acot',
  'sinh',
  'cosh',
  'tanh',
  'abs',
  'sqrt',
  'cbrt',
  'exp',
  'log',
  'log10',
  'floor',
  'ceil',
  'round',
  'sign',
  'min',
  'max',
  'mod',
  'nthRoot',
  'factorial',
  'combinations',
  'permutations',
  'atan2',
  're',
  'im',
  'pow',
  'hypot',
]);

/* Extra helper functions available to every expression. */
export const EXPRESSION_SCOPE = {
  cot: (x) => 1 / Math.tan(x),
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  acot: (x) => Math.atan2(1, x),
  logb: (x, b) => Math.log(x) / Math.log(b),
};

const DEFAULT_PARAM_VALUE = 1;

function makeError(kind) {
  return { kind };
}

/** Collect free parameter names from a mathjs node tree. */
function collectSymbols(node, out) {
  if (!node) return out;
  if (node.isSymbolNode) {
    const name = node.name;
    if (!RESERVED.has(name) && !KNOWN_FUNCTIONS.has(name)) out.add(name);
  }
  if (node.isFunctionNode) {
    // The callable name (e.g. "sin") is not a free variable.
    // Do not visit FunctionNode.fn as a normal SymbolNode.
    node.forEach((child) => {
      if (child !== node.fn) collectSymbols(child, out);
    });
    return out;
  }
  if (typeof node.forEach === 'function') {
    node.forEach((child) => collectSymbols(child, out));
  }
  return out;
}

/** Compile a mathjs expression; returns { evalFn, node } or { error }. */
function compilePart(source) {
  try {
    const node = parse(source);
    const compiled = compile(source);
    const evalFn = (scope) => compiled.evaluate({ ...EXPRESSION_SCOPE, ...scope });
    return { evalFn, node };
  } catch (err) {
    return { error: makeError('parse') };
  }
}

const safe = (fn) => {
  try {
    const v = fn();
    return typeof v === 'number' && Number.isFinite(v) ? v : Number.NaN;
  } catch {
    return Number.NaN;
  }
};

/**
 * Detect and parse a piecewise definition:
 *   `x^2 (x < 0), -x (x >= 0)`
 * Each branch is `expression (condition)`; branches are tried in order.
 * Returns a full expression object, or null when the source is not piecewise.
 */
function parsePiecewise(source) {
  const parts = splitTopLevelCommas(unwrapParens(source));
  if (parts.length < 2) return null;

  const branchMatches = parts.map((part) => {
    const m = part.match(/^(.+?)\s*\((.+)\)$/s);
    if (!m) return null;
    const cond = m[2].trim();
    if (!/[<>]=?|!=|==/.test(cond)) return null;
    return { exprSource: m[1].trim(), condSource: cond };
  });
  if (branchMatches.some((m) => m === null)) return null;

  const branches = [];
  for (const { exprSource, condSource } of branchMatches) {
    const exprPart = compilePart(exprSource);
    const condPart = compilePart(condSource);
    if (exprPart.error || condPart.error) return { error: makeError('parse') };
    branches.push({ expr: exprPart, cond: condPart });
  }

  const symbols = new Set();
  for (const b of branches) {
    collectSymbols(b.expr.node, symbols);
    collectSymbols(b.cond.node, symbols);
  }
  symbols.delete('x');
  const params = [...symbols];

  return {
    kind: 'piecewise',
    normalized: source,
    params,
    paramDefaults: Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE])),
    branches: branches.map((b) => ({ source: b.expr.node.toString() })),
    y: (x, p) => {
      for (const b of branches) {
        let ok = false;
        try {
          ok = b.cond.evalFn({ x, ...p }) === true;
        } catch {
          return Number.NaN;
        }
        if (ok) return safe(() => Number(b.expr.evalFn({ x, ...p })));
      }
      return Number.NaN;
    },
  };
}

/**
 * Parse a raw expression string into a structured expression object.
 * Never throws — errors are reported via `expr.error`.
 */
export function parseExpression(rawSource) {
  const raw = String(rawSource ?? '').trim();
  const normalized = normalizeExpression(raw);

  const base = {
    raw,
    normalized,
    error: null,
    kind: 'explicit',
    params: [],
    paramDefaults: {},
    tRange: null,
    xValue: null,
  };

  if (normalized === '') {
    return { ...base, error: makeError('empty') };
  }

  // Parametric form: ( px(t), py(t) ) — a top-level comma with parameter t.
  const commaSource = unwrapParens(normalized);
  const commaParts = commaSource.includes(',') ? splitTopLevelCommas(commaSource) : [];
  const hasTopComma = commaParts.length === 2;
  const eqParts = splitTopLevelEquals(normalized);

  // r = … (polar) or r(theta) = …
  if (eqParts) {
    const lhsRaw = eqParts[0].trim();
    const rhsRaw = eqParts[1].trim();
    const polarMatch = lhsRaw.match(/^r(\s*\(\s*(theta)?\s*\))?$/i);

    if (polarMatch) {
      const rPart = compilePart(rhsRaw);
      if (rPart.error) return { ...base, error: rPart.error, kind: 'polar' };
      const symbols = collectSymbols(rPart.node, new Set());
      symbols.delete('theta');
      const params = [...symbols];
      const paramDefaults = Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE]));

      return {
        ...base,
        kind: 'polar',
        node: rPart.node,
        params,
        paramDefaults,
        tRange: [0, Math.PI * 2],
        px: (theta, p) =>
          safe(() => {
            const r = Number(rPart.evalFn({ theta, ...p }));
            return r * Math.cos(theta);
          }),
        py: (theta, p) =>
          safe(() => {
            const r = Number(rPart.evalFn({ theta, ...p }));
            return r * Math.sin(theta);
          }),
      };
    }

    // y = … or f(x) = …  → explicit (or piecewise branches)
    const explicitMatch = lhsRaw.match(/^(y|f\s*\(\s*x\s*\))$/i);
    if (explicitMatch) {
      const piecewise = parsePiecewise(rhsRaw);
      if (piecewise && !piecewise.error) {
        return { ...base, ...piecewise, raw, normalized };
      }
      const part = compilePart(rhsRaw);
      if (part.error) return { ...base, error: part.error };
      const symbols = collectSymbols(part.node, new Set());
      symbols.delete('x');
      const params = [...symbols];
      return {
        ...base,
        kind: 'explicit',
        node: part.node,
        params,
        paramDefaults: Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE])),
        y: (x, p) => safe(() => Number(part.evalFn({ x, ...p }))),
      };
    }

    // x = c (no y) → vertical line
    if (/^x$/i.test(lhsRaw) && !/y/.test(rhsRaw)) {
      const part = compilePart(rhsRaw);
      if (part.error) return { ...base, error: part.error };
      const symbols = collectSymbols(part.node, new Set());
      const params = [...symbols];
      const value = safe(() => Number(part.evalFn({})));
      return {
        ...base,
        kind: 'vertical',
        node: part.node,
        params,
        paramDefaults: Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE])),
        xValue: value,
      };
    }

    // Everything else with '=' → implicit curve F(x, y) = 0.
    const left = compilePart(lhsRaw);
    const right = compilePart(rhsRaw);
    if (left.error) return { ...base, error: left.error, kind: 'implicit' };
    if (right.error) return { ...base, error: right.error, kind: 'implicit' };
    const symbols = new Set();
    collectSymbols(left.node, symbols);
    collectSymbols(right.node, symbols);
    symbols.delete('x');
    symbols.delete('y');
    const params = [...symbols];
    return {
      ...base,
      kind: 'implicit',
      nodes: [left.node, right.node],
      params,
      paramDefaults: Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE])),
      fxy: (x, y, p) =>
        safe(() => Number(left.evalFn({ x, y, ...p })) - Number(right.evalFn({ x, y, ...p }))),
    };
  }

  // Piecewise definition without a leading "y ="
  const piecewise = parsePiecewise(commaSource);
  if (piecewise && !piecewise.error) {
    return { ...base, ...piecewise, raw, normalized };
  }

  // ( px(t), py(t) ) → parametric
  if (hasTopComma) {
    const parts = commaParts;
    const pxPart = compilePart(parts[0]);
    const pyPart = compilePart(parts[1]);
    if (pxPart.error) return { ...base, error: pxPart.error, kind: 'parametric' };
    if (pyPart.error) return { ...base, error: pyPart.error, kind: 'parametric' };
    const symbols = new Set();
    collectSymbols(pxPart.node, symbols);
    collectSymbols(pyPart.node, symbols);
    symbols.delete('t');
    const params = [...symbols];
    return {
      ...base,
      kind: 'parametric',
      nodes: [pxPart.node, pyPart.node],
      params,
      paramDefaults: Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE])),
      tRange: [-10, 10],
      px: (t, p) => safe(() => Number(pxPart.evalFn({ t, ...p }))),
      py: (t, p) => safe(() => Number(pyPart.evalFn({ t, ...p }))),
    };
  }

  // Plain expression → explicit function y = f(x).
  const part = compilePart(normalized);
  if (part.error) return { ...base, error: part.error };
  const symbols = collectSymbols(part.node, new Set());
  symbols.delete('x');
  const params = [...symbols];
  return {
    ...base,
    kind: 'explicit',
    node: part.node,
    params,
    paramDefaults: Object.fromEntries(params.map((p) => [p, DEFAULT_PARAM_VALUE])),
    y: (x, p) => safe(() => Number(part.evalFn({ x, ...p }))),
  };
}

/** Sample an explicit expression on [a, b]; returns array of {x, y} (y may be NaN). */
export function sampleExplicit(expr, a, b, samples = 240, params = {}) {
  const out = [];
  if (b <= a) return out;
  const step = (b - a) / samples;
  for (let i = 0; i <= samples; i += 1) {
    const x = a + i * step;
    out.push({ x, y: expr.y(x, params) });
  }
  return out;
}
